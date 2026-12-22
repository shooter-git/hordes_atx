#!/bin/bash
# pipeline/creatures/make.sh <spire|howler>   forge, paint and pack one creature from its samples
# (sculpt.py wrote them to ../work/raw). Run from the repository root.
set -o pipefail
mkdir -p ../work/forged ../work/arrays ../work/sheets ../work/models
timeout 1500 blender -b --factory-startup -P pipeline/creatures/forge.py -- $1 ../work/raw ../work/forged > ../work/forge-$1.log 2>&1; echo forge $?
grep -E "FORGE|Error|line" ../work/forge-$1.log | tail -60
timeout 900 python3 pipeline/creatures/paint.py $1 ../work/forged ../work/arrays ../work/sheets 2>&1 | tail -8
( cd pipeline; [ -d node_modules/meshoptimizer ] || npm ci --no-audit --no-fund >/dev/null 2>&1 )
NEAR=${NEAR:-34000} MID=${MID:-12000} FAR=${FAR:-4000} COLOR_Q=${COLOR_Q:-90} NORMAL_Q=${NORMAL_Q:-120} timeout 900 node pipeline/creatures/pack.mjs ../work/arrays ../work/sheets $1 body ../work/models 2>&1 | tail -8
