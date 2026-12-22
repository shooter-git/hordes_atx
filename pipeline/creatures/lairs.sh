#!/bin/bash
# The Brood, its crawlers and the Drowned, from sculpt to public/models/creatures:
#   bash pipeline/creatures/lairs.sh <work dir> [brood broodling drowned]
# Blender 4.5 bakes on the graphics card; numpy paints. About fifteen minutes.
set -e
work=$(realpath -m "$1"); shift
mkdir -p "$work/raw" "$work/sheets" "$work/arrays"
for name in "${@:-brood broodling drowned}"; do for n in $name; do
  size=2048; sheet=1024; relief=512; near=19000; mid=6000; far=2000
  [ "$n" = broodling ] && size=1024 sheet=512 relief=256 near=7000 mid=2400 far=900
  [ "$n" = brood ] && near=26000 mid=8000 far=2600
  [ -n "$SKIP_BAKE" ] || blender -b --factory-startup -P pipeline/creatures/build.py -- "$n" "$work/raw" $size | grep -E 'BUILT|Error|error:|File'
  [ -n "$SKIP_PAINT" ] || python3 pipeline/creatures/lair_paint.py "$work/raw" "$n" "$work/sheets" "$work/arrays"
  TIGHT=1 GRAIN=3 RDO=${RDO:-2.5} SHEET=$sheet RELIEF=$relief NEAR=$near MID=$mid FAR=$far COLOR_Q=${COLOR_Q:-50} NORMAL_Q=${NORMAL_Q:-70} node pipeline/creatures/pack.mjs "$work/arrays" "$work/sheets" "$n" whole
done; done
