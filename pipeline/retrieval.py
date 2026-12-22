"""Hybrid retrieval: Qdrant vector search + keyword search fused via RRF (k=60)."""

from __future__ import annotations

import logging
import time
from dataclasses import dataclass, field
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from collections.abc import Sequence

    from pipeline.indexer import Embedder, FtsStore
    from pipeline.reranker import Reranker
    from pipeline.vectorstore import VectorStore

logger = logging.getLogger(__name__)


_RRF_K = 60
# as_of is pushed into both searches as "valid_until IS NULL OR IN (dates after as_of)"
# while there are at most this many distinct later dates; else post-filter (over-fetch).
_AS_OF_PUSHDOWN_MAX = 1000


@dataclass
class SearchResult:
    chunk_id: str
    source_id: str
    heading_path: list[str]
    text: str
    score: float
    byte_start: int
    byte_end: int
    valid_until: str | None
    # score is the ordering score: rerank_score when reranked, else rrf_score.
    rrf_score: float = 0.0
    rerank_score: float | None = None
    # The project the chunk belongs to (None: an index row from before projects).
    project: str | None = None


@dataclass(frozen=True)
class SearchScope:
    """One project a search reads: its collection, whole or only the listed documents."""

    project: str
    vector_store: VectorStore
    doc_ids: frozenset[str] | None = None

    def holds(self, project: str | None, doc_id: str) -> bool:
        return project == self.project and (self.doc_ids is None or doc_id in self.doc_ids)


@dataclass
class SearchTrace:
    """Per-stage timings (ms) and the fused candidate order of one search.

    Filled only when passed to search(); the eval harness and latency probes read it.
    """

    timings_ms: dict[str, float] = field(default_factory=dict)
    candidates: list[str] = field(default_factory=list)
    reranked: bool = False


@dataclass(frozen=True)
class SearchOptions:
    """How a search runs.

    keyword_mode / keyword_weight: KEYWORD_QUERY_MODE, RRF_KEYWORD_WEIGHT.
    candidate_k: per-leg depth when reranking (RETRIEVAL_CANDIDATE_K).
    rerank_top_n: fused candidates the reranker scores (RERANK_TOP_N).
    min_score: drop reranked results below this relevance (only when reranked).
    keyword: False searches the vector store alone: no keyword search, no fusion and no
    reranking; each result's score is its similarity to the query. A document indexed without
    vectors (pipeline/indexer.py) is then never found.
    """

    keyword_mode: str = "legacy"
    keyword_weight: float = 1.0
    candidate_k: int = 50
    rerank_top_n: int = 10
    min_score: float | None = None
    keyword: bool = True


def _rrf(
    vector_hits: list[tuple[str, int]],
    fts_hits: list[tuple[str, int]],
    k: int = _RRF_K,
    *,
    keyword_weight: float = 1.0,
) -> list[tuple[str, float]]:
    """Reciprocal Rank Fusion over two ranked lists (keyword list weighted)."""
    scores: dict[str, float] = {}
    for chunk_id, rank in vector_hits:
        scores[chunk_id] = scores.get(chunk_id, 0.0) + 1.0 / (k + rank)
    for chunk_id, rank in fts_hits:
        scores[chunk_id] = scores.get(chunk_id, 0.0) + keyword_weight / (k + rank)
    return sorted(scores.items(), key=lambda x: x[1], reverse=True)


def _scoped_vector_scores(
    scopes: Sequence[SearchScope], vector: list[float], top_k: int, **validity: Any
) -> list[tuple[str, float]]:
    """The nearest chunks over every scope's collection, with their similarity, best first."""
    best: dict[str, float] = {}
    for scope in scopes:
        doc_ids = sorted(scope.doc_ids) if scope.doc_ids is not None else None
        for chunk_id, score in scope.vector_store.query_scored(
            vector, top_k, doc_ids=doc_ids, **validity
        ):
            best[chunk_id] = max(score, best.get(chunk_id, score))
    return sorted(best.items(), key=lambda hit: (-hit[1], hit[0]))[:top_k]


def _scoped_vector_hits(
    scopes: Sequence[SearchScope], vector: list[float], top_k: int, **validity: Any
) -> list[tuple[str, int]]:
    """The nearest chunks over every scope's collection, ranked together by similarity."""
    ordered = _scoped_vector_scores(scopes, vector, top_k, **validity)
    return [(chunk_id, rank) for rank, (chunk_id, _) in enumerate(ordered, start=1)]


def search(
    query: str,
    embedder: Embedder,
    vector_store: VectorStore | None,
    fts_db: FtsStore,
    top_k: int = 5,
    *,
    include_historical: bool = False,
    as_of: str | None = None,
    project: str | None = None,
    as_of_pushdown: bool = True,
    options: SearchOptions | None = None,
    reranker: Reranker | None = None,
    trace: SearchTrace | None = None,
    scopes: Sequence[SearchScope] | None = None,
) -> list[SearchResult]:
    """Hybrid semantic + keyword search with RRF fusion, optionally reranked.

    By default only returns chunks whose valid_until is null (current versions).
    Set include_historical=True to include all superseded document chunks.
    Set as_of to an ISO date string (YYYY-MM-DD) to return chunks valid at that
    date: a chunk is valid at D iff valid_until is null OR valid_until > as_of.
    as_of is pushed down into both searches (as_of_pushdown, the default) so
    superseded chunks never crowd out valid ones; valid_until <= as_of is also
    post-filtered as a safety net. Pass as_of_pushdown=False when the keyword store
    does not cover the vector collection (its dates would be incomplete).
    Set project to a project slug to scope FTS5 results to that project (vector
    results are already scoped by the active Qdrant collection).
    With a *reranker*, each leg fetches options.candidate_k candidates and the first
    options.rerank_top_n fused ones are rescored; a failing reranker keeps the fused
    order. Without one the candidate depth stays max(top_k*3, 20): deeper lists
    change RRF's order even before any reranking.
    With *scopes*, the search reads exactly those projects and documents, as one index:
    one vector and one keyword ranking over all of them. *vector_store* and *project* are
    then unused, and no scope at all (or only empty ones) finds nothing.
    """
    import json

    if scopes is not None:
        scopes = [s for s in scopes if s.doc_ids is None or s.doc_ids]
        if not scopes:
            return []
    elif vector_store is None:
        raise ValueError("search needs a vector store or scopes")

    opts = options or SearchOptions()
    if not opts.keyword:
        reranker = None  # the vector store's own similarity is what is asked for
    # Older keyword stores (and test doubles) take no mode argument.
    mode_kw: dict[str, Any] = (
        {"mode": opts.keyword_mode} if opts.keyword_mode != "legacy" else {}
    )
    use_historical = include_historical or (as_of is not None)
    fetch_k = max(top_k * 3, 20)  # over-fetch before fusion
    if reranker is not None:
        fetch_k = max(opts.candidate_k, top_k * 3)

    later_dates: list[str] | None = None
    if as_of is not None and as_of_pushdown:
        dates = fts_db.valid_until_values_after(as_of, limit=_AS_OF_PUSHDOWN_MAX + 1)
        if len(dates) <= _AS_OF_PUSHDOWN_MAX:
            later_dates = dates
    if as_of is not None and later_dates is None:
        # Post-filter only: superseded chunks are discarded after fusion, so fetch
        # deeper to keep them from starving the result list below top_k.
        fetch_k *= 3

    t0 = time.perf_counter()
    # encode_query (both pipeline embedders) is cached; in process it overtakes ingest batches.
    encode_query = getattr(embedder, "encode_query", None)
    query_vector = encode_query(query) if encode_query is not None else embedder.encode([query])[0]
    t1 = time.perf_counter()
    validity: dict[str, Any] = (
        {"valid_until_in": later_dates}
        if later_dates is not None
        else {"include_historical": use_historical}
    )
    similar: list[tuple[str, float]] = []  # the vector store alone: chunks with similarity
    if not opts.keyword:
        if scopes is not None:
            similar = _scoped_vector_scores(scopes, query_vector, fetch_k, **validity)
        else:
            assert vector_store is not None
            similar = vector_store.query_scored(query_vector, fetch_k, **validity)
        vector_hits = [(chunk_id, rank) for rank, (chunk_id, _) in enumerate(similar, start=1)]
    elif scopes is not None:
        vector_hits = _scoped_vector_hits(scopes, query_vector, fetch_k, **validity)
    else:
        assert vector_store is not None
        vector_hits = vector_store.query(query_vector, fetch_k, **validity)
    t2 = time.perf_counter()
    scope_kw: dict[str, Any] = {"project": project}
    if scopes is not None:
        scope_kw = {
            "scopes": [
                (s.project, sorted(s.doc_ids) if s.doc_ids is not None else None) for s in scopes
            ]
        }
    fts_hits: list[tuple[str, int]] = []
    if opts.keyword and later_dates is not None:
        fts_hits = fts_db.search(
            query, fetch_k, include_historical=True, as_of=as_of, **scope_kw, **mode_kw
        )
    elif opts.keyword:
        fts_hits = fts_db.search(
            query, fetch_k, include_historical=use_historical, **scope_kw, **mode_kw
        )
    t3 = time.perf_counter()

    fused: list[tuple[str, float]] = (
        _rrf(vector_hits, fts_hits, keyword_weight=opts.keyword_weight)
        if opts.keyword
        else similar
    )
    # One round-trip for all candidates (was two queries per fused hit).
    rows = fts_db.get_chunks_bulk([chunk_id for chunk_id, _ in fused])

    # Hydrated candidates in fused order: top_k, or the reranker's head.
    limit = max(opts.rerank_top_n, top_k) if reranker is not None else top_k
    candidates: list[SearchResult] = []
    for chunk_id, score in fused:
        hit = rows.get(chunk_id)
        if hit is None:
            continue
        meta, et = hit
        row_project: str | None = meta.get("project")
        # The index row decides, not the collection the hit came from: a chunk id can be
        # in two collections, its text belongs to one project.
        if scopes is not None and not any(s.holds(row_project, meta["doc_id"]) for s in scopes):
            continue

        valid_until: str | None = meta["valid_until"]

        # as_of post-filter: chunk valid at D iff valid_until is None OR valid_until > as_of.
        # (retrieved_at is deliberately ignored: it is the fetch date, not the date
        # the content took effect — an old version imported today is still valid at D.)
        if as_of is not None and valid_until is not None and valid_until <= as_of:
            continue

        candidates.append(
            SearchResult(
                chunk_id=chunk_id,
                source_id=meta["doc_id"],
                heading_path=json.loads(meta["heading_path"]),
                text=et,
                score=score,
                byte_start=meta["byte_start"],
                byte_end=meta["byte_end"],
                valid_until=valid_until,
                rrf_score=score if opts.keyword else 0.0,
                project=row_project,
            )
        )
        if len(candidates) == limit:
            break
    t5 = time.perf_counter()

    reranked = False
    if reranker is not None and candidates:
        try:
            # Versions of a document often repeat a chunk verbatim: score each text once.
            texts = list(dict.fromkeys(c.text for c in candidates))
            by_text = dict(zip(texts, reranker.score(query, texts), strict=True))
            for c in candidates:
                c.rerank_score = c.score = by_text[c.text]
            candidates.sort(key=lambda c: (c.score, c.rrf_score), reverse=True)
            reranked = True
        except Exception as exc:  # noqa: BLE001 — fail open: keep the fused order
            logger.warning("Reranking skipped, fused order kept: %s", type(exc).__name__)
    t6 = time.perf_counter()

    results = candidates
    if reranked and opts.min_score is not None:
        results = [c for c in results if c.score >= opts.min_score]
    results = results[:top_k]

    if trace is not None:
        trace.candidates = [chunk_id for chunk_id, _ in fused]
        trace.reranked = reranked
        trace.timings_ms.update(
            embed=(t1 - t0) * 1000,
            vector=(t2 - t1) * 1000,
            keyword=(t3 - t2) * 1000,
            fuse_hydrate=(t5 - t3) * 1000,
            total=(time.perf_counter() - t0) * 1000,
        )
        if reranker is not None:
            trace.timings_ms["rerank"] = (t6 - t5) * 1000
    return results
