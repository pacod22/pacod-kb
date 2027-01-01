# syntax=docker/dockerfile:1@sha256:572cebbc2b15e6f84c077742952674889cb63cd5e9b80abdffcbe587b6f19183
FROM python:3.13-slim@sha256:8ecf205d1da0963036b80808e1d91b2a92c6eb305ecf9e663b5b4934e33d0f1f

ARG INSTALL_POSTGRES_EXTRA=1

# git: autocommit; pandoc: DOCX conversion; curl: health checks / compose wait
# libxcb1 libx11-6 libgl1 libglib2.0-0: required by OpenCV (docling OCR)
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        curl git pandoc \
        libxcb1 libx11-6 libxext6 libxrender1 libgl1 libglib2.0-0 libsm6 \
    && rm -rf /var/lib/apt/lists/*

COPY --from=ghcr.io/astral-sh/uv:0.11.8@sha256:3b7b60a81d3c57ef471703e5c83fd4aaa33abcd403596fb22ab07db85ae91347 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy

WORKDIR /app

# 1. Deps-only layer (cacheable; no project source needed)
COPY pyproject.toml uv.lock ./
# pacod-id's Python package, vendored (scripts/vendor-pacod-id.sh; [tool.uv.sources]).
COPY vendor/wheels/ vendor/wheels/
RUN --mount=type=cache,target=/root/.cache/uv \
    if [ "$INSTALL_POSTGRES_EXTRA" = "1" ]; then \
      uv sync --frozen --no-dev --extra postgres --no-install-project; \
    else \
      uv sync --frozen --no-dev --no-install-project; \
    fi

# 2. Source (after deps so this layer doesn't bust the deps cache)
COPY pipeline/ ./pipeline/
# The log set-up both images share (kblog: pacod-stack/docs/LOGGING.md)
COPY kblog/ ./kblog/
COPY eval/ ./eval/
# hatchling validates pyproject's `readme` when building the project
COPY README.md ./

# 3. Install the project itself (generates .venv/bin/kb console script)
RUN --mount=type=cache,target=/root/.cache/uv \
    if [ "$INSTALL_POSTGRES_EXTRA" = "1" ]; then \
      uv sync --frozen --no-dev --extra postgres; \
    else \
      uv sync --frozen --no-dev; \
    fi

# Put the venv on PATH so `kb` is available as a bare command
ENV PATH="/app/.venv/bin:$PATH"

# HuggingFace cache backed by a named volume — downloaded once, not on every start
ENV HF_HOME=/model-cache

# The pipeline's own user, kb-api's id (Dockerfile.api) and the one pacod-ap's embeddings service has,
# which shares the model cache in the full stack; compose's kb-volumes gives them the volumes. The code
# stays root's, and readable whatever modes the checkout had. RapidOCR is the exception: it downloads
# its models into its own package at the first scanned page.
RUN useradd --create-home --uid 10001 app \
    && chmod -R a+rX /app/pipeline /app/kblog /app/eval \
    && chown -R app:app /app/.venv/lib/python*/site-packages/rapidocr/models \
    && mkdir -p /data/kb /model-cache && chown app:app /data/kb /model-cache
USER app

CMD ["kb", "--help"]
