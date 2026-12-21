#!/bin/bash
# Rebuild public/models/fleet from the scripts. Needs Python 3 with numpy and
# the repository's node_modules; about two minutes.
set -e
cd "$(dirname "$0")"
raw=$(mktemp -d)
trap 'rm -rf "$raw"' EXIT
for script in sedan police pickup bus fire small kits cockpit; do python3 $script.py "$raw"; done
cd ../..
node pipeline/fleet/pack.mjs "$raw" public/models/fleet
