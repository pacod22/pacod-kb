#!/usr/bin/env bash
# Vendors pacod-id's Python package and its npm packages from a pacod-id checkout:
#
#   vendor/wheels/pacod_id-<version>-py3-none-any.whl
#                                    pacod-id's Python package (pacod_id: token checks, the
#                                    authorization feed, the rules engine, the internal-API client)
#   ui/vendor/pacod-*.tgz            pacod-id's npm packages (@pacod/ui, @pacod/id-client,
#                                    @pacod/id-sveltekit, @pacod/id-authz), packed for the
#                                    SvelteKit UI in ui/ (its package.json takes them as file:)
#   vendor/PACOD_ID_VERSION          the commit both were built from, and that commit's date
#
#   scripts/vendor-pacod-id.sh [<pacod-id checkout>]        (default: $PACOD_ID_SRC or ../pacod-id)
#   scripts/vendor-pacod-id.sh --npm [<pacod-id checkout>]  only the npm packages, from the recorded
#                                                           commit (the wheel and uv.lock stay)
#
# Both are built from the checkout's committed tree (git archive), never from its working copy,
# so the recorded commit is exactly what was packaged. The pacod-id image kb runs (`make
# images`) is built from the same checkout. pyproject.toml points uv at the wheel file
# ([tool.uv.sources]), so it is never resolved through an index: a package of the same name on
# PyPI cannot replace it. After vendoring, uv.lock is updated for the new file's hash. The npm
# packages need node and npm; the tarballs are committed, so the UI image takes them from
# ui/vendor.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ONLY=""
if [ "${1:-}" = "--npm" ]; then
  ONLY="${1#--}"
  shift
fi
SRC="${1:-${PACOD_ID_SRC:-$(dirname "$ROOT")/pacod-id}}"

fail() { echo "vendor-pacod-id: $*" >&2; exit 1; }
git -C "$SRC" rev-parse --verify --quiet HEAD >/dev/null || fail "$SRC is not a git checkout of pacod-id"
NPM_PACKAGES=(ui client sveltekit authz)

BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT

# Builds pacod-id's npm packages at commit $1 (its npm workspace) and packs them into ui/vendor/.
# npm pack's tarballs carry fixed timestamps: the same commit packs the same bytes.
vendor_npm() {
  local commit="$1" p
  command -v npm >/dev/null || fail "npm is needed (for the UI's packages)"
  mkdir -p "$BUILD/npm"
  git -C "$SRC" archive "$commit" | tar -x -C "$BUILD/npm"
  (
    cd "$BUILD/npm"
    npm ci --no-audit --no-fund >/dev/null
    for p in "${NPM_PACKAGES[@]}"; do npm run build -w "packages/$p" >/dev/null; done
  )
  mkdir -p "$ROOT/ui/vendor"
  rm -f "$ROOT"/ui/vendor/pacod-*.tgz
  for p in "${NPM_PACKAGES[@]}"; do
    (cd "$BUILD/npm/packages/$p" && npm pack --silent --pack-destination "$ROOT/ui/vendor" >/dev/null)
  done
}

if [ -n "$ONLY" ]; then
  COMMIT="$(awk '$1 == "commit" { print $2 }' "$ROOT/vendor/PACOD_ID_VERSION")"
  [ -n "$COMMIT" ] || fail "vendor/PACOD_ID_VERSION records no commit"
  vendor_npm "$COMMIT"
  echo "vendored pacod-id's npm packages from $(git -C "$SRC" rev-parse --short "$COMMIT"): $(cd "$ROOT/ui/vendor" && ls pacod-*.tgz | tr '\n' ' ')"
  exit 0
fi

git -C "$SRC" cat-file -e HEAD:python/pyproject.toml 2>/dev/null || fail "$SRC has no python/ package at HEAD"
command -v uv >/dev/null || fail "uv is needed"

COMMIT="$(git -C "$SRC" rev-parse HEAD)"
git -C "$SRC" archive "$COMMIT" python | tar -x -C "$BUILD"
uv build --quiet --wheel --out-dir "$BUILD/dist" "$BUILD/python"

WHEELS="$ROOT/vendor/wheels"
mkdir -p "$WHEELS"
rm -f "$WHEELS"/pacod_id-*.whl
cp "$BUILD"/dist/pacod_id-*.whl "$WHEELS/"
vendor_npm "$COMMIT"
{
  echo "commit $COMMIT"
  echo "date $(git -C "$SRC" log -1 --format=%cI "$COMMIT")"
} > "$ROOT/vendor/PACOD_ID_VERSION"

(cd "$ROOT" && uv lock --quiet --upgrade-package pacod-id)
echo "vendored pacod-id $(git -C "$SRC" rev-parse --short "$COMMIT"): $(cd "$WHEELS" && ls pacod_id-*.whl), npm packages"
