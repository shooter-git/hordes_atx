#!/bin/bash
# Rebuild public/models/fleet from the scripts. Needs Python 3 with numpy and
# the repository's node_modules; a few minutes.
set -e
cd "$(dirname "$0")"
raw=$(mktemp -d)
trap 'rm -rf "$raw"' EXIT
jobs=()
for script in sedan police pickup bus fire small tesla cybertruck waymo zoox trooper kits cockpit; do
  python3 $script.py "$raw" &
  jobs+=($!)
done
for job in "${jobs[@]}"; do wait "$job"; done
cd ../..
node pipeline/fleet/pack.mjs "$raw" public/models/fleet
