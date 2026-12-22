#!/bin/bash
# pipeline/creatures/make.sh <spire|howler>   forge, paint and pack one creature from its samples
# PAINT_ONLY=1 keeps the last forging. (sculpt.py wrote them to ../work/raw). Run from the repository root.
set -o pipefail
mkdir -p ../work/forged ../work/arrays ../work/sheets ../work/models
[ "$PAINT_ONLY" ] || timeout 1500 blender -b --factory-startup -P pipeline/creatures/forge.py -- $1 ../work/raw ../work/forged > ../work/forge-$1.log 2>&1; echo forge $?
grep -E "FORGE|Error|line" ../work/forge-$1.log | tail -60
SHEET=${SHEET:-1280} RELIEF=${RELIEF:-1024} timeout 900 python3 pipeline/creatures/paint.py $1 ../work/forged ../work/arrays ../work/sheets 2>&1 | tail -8
( cd pipeline; [ -d node_modules/meshoptimizer ] || npm ci --no-audit --no-fund >/dev/null 2>&1 )
NEAR=${NEAR:-22000} MID=${MID:-7000} FAR=${FAR:-2400} GRAIN=${GRAIN:-3} RDO=${RDO:-2} COLOR_Q=${COLOR_Q:-60} NORMAL_Q=${NORMAL_Q:-60} timeout 900 node pipeline/creatures/pack.mjs ../work/arrays ../work/sheets $1 body ../work/models 2>&1 | tail -8
