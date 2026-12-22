#!/bin/bash
# The Brood, its crawlers and the Drowned, from sculpt to public/models/creatures:
#   bash pipeline/creatures/lairs.sh <work dir> [brood broodling drowned]
# Blender 4.5 bakes on the graphics card; numpy paints. About fifteen minutes.
set -e
work=$(realpath -m "$1"); shift
mkdir -p "$work/raw" "$work/sheets" "$work/arrays"
for name in "${@:-brood broodling drowned}"; do for n in $name; do
  size=2048; sheet=1024; relief=640; near=26000; mid=8000; far=2500
  [ "$n" = broodling ] && size=1024 sheet=512 relief=320 near=9000 mid=3000 far=1100
  [ "$n" = brood ] && near=42000 mid=12000 far=4000
  [ -n "$SKIP_BAKE" ] || blender -b --factory-startup -P pipeline/creatures/build.py -- "$n" "$work/raw" $size | grep -E 'BUILT|Error|error:|File'
  [ -n "$SKIP_PAINT" ] || python3 pipeline/creatures/lair_paint.py "$work/raw" "$n" "$work/sheets" "$work/arrays"
  TIGHT=1 GRAIN=3 RDO=${RDO:-2} SHEET=$sheet RELIEF=$relief NEAR=$near MID=$mid FAR=$far COLOR_Q=${COLOR_Q:-60} NORMAL_Q=${NORMAL_Q:-90} node pipeline/creatures/pack.mjs "$work/arrays" "$work/sheets" "$n" whole
done; done
