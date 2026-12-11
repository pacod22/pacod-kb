#!/usr/bin/env bash
# Vendors the parts of D3 (https://d3js.org, ISC licence) that draw the pictures under Explore
# (web/static/explore.js) into web/static/d3/, so the UI loads no script from a third party:
#
#   d3-hierarchy (the map), d3-force (the links) and what d3-force needs
#
#   scripts/vendor-d3.sh        (needs npm and the npm registry)
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$ROOT/web/static/d3"
PACKAGES=(d3-dispatch@3.0.1 d3-quadtree@3.0.1 d3-timer@3.0.1 d3-force@3.0.0 d3-hierarchy@3.1.2)

command -v npm >/dev/null || { echo "vendor-d3: npm is needed" >&2; exit 1; }
BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT

rm -rf "$OUT"
mkdir -p "$OUT"
for spec in "${PACKAGES[@]}"; do
  name="${spec%@*}"
  mkdir -p "$BUILD/$name"
  (cd "$BUILD/$name" && npm pack --silent "$spec" >/dev/null && tar -xzf ./*.tgz)
  cp "$BUILD/$name/package/dist/$name.min.js" "$OUT/"
  { echo "$spec"; echo; cat "$BUILD/$name/package/LICENSE"; echo; } >> "$OUT/LICENSE"
done

echo "vendored D3 into web/static/d3:"
(cd "$OUT" && ls && du -sh .)
