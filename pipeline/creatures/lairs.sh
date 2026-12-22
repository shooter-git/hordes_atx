#!/bin/bash
# The Brood, its crawlers and the Drowned, from sculpt to public/models/creatures:
#   bash pipeline/creatures/lairs.sh <work dir> [brood broodling drowned]
# Blender 4.5 bakes on the graphics card; numpy paints. About fifteen minutes.
set -e
work=$(realpath -m "$1"); shift
mkdir -p "$work/raw" "$work/sheets" "$work/arrays"
for name in "${@:-brood broodling drowned}"; do for n in $name; do
  size=2048; near=36000; mid=12000; far=3500
  [ "$n" = broodling ] && size=1024 near=9800 mid=4000 far=1600
  [ "$n" = brood ] && near=46000 mid=16000 far=5000
  [ -n "$SKIP_BAKE" ] || blender -b --factory-startup -P pipeline/creatures/build.py -- "$n" "$work/raw" $size | grep -E 'BUILT|Error|error:|File'
  [ -n "$SKIP_PAINT" ] || python3 pipeline/creatures/paint.py "$work/raw" "$n" "$work/sheets" "$work/arrays"
  NEAR=$near MID=$mid FAR=$far COLOR_Q=${COLOR_Q:-110} NORMAL_Q=${NORMAL_Q:-140} node pipeline/creatures/pack.mjs "$work/arrays" "$work/sheets" "$n" whole
done; done
