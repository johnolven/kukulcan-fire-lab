#!/usr/bin/env bash
# Rebuilds vendor/swarmprotocol/*.tgz from a clone of hiveflowai/swarm-protocol.
# Usage: scripts/vendor-swarm.sh /path/to/swarm-protocol
# Drop this (and the tarballs) once @swarmprotocol/* is published on npm.
set -euo pipefail
SRC="${1:?path to a swarm-protocol clone}"
APP="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$APP/vendor/swarmprotocol"
rm -f "$OUT"/*.tgz
mkdir -p "$OUT"
(cd "$SRC" && npm install --no-audit --no-fund >/dev/null && for d in packages/*; do
  [ "$(basename "$d")" = brain ] && continue
  npm pack -w "./$d" --pack-destination "$OUT" >/dev/null
done)
echo "packed from $(git -C "$SRC" rev-parse --short HEAD):"; ls "$OUT"
