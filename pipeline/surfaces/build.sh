#!/usr/bin/env bash
# Draws the street surfaces and packs them for the game. Nothing is downloaded.
#   bash pipeline/surfaces/build.sh [working directory]
set -eu
work=${1:-.cache/surfaces}
python3 pipeline/surfaces/make.py "$work"
for f in asphalt_diff asphalt_nor turf_diff turf_nor weather leaves; do
  case $f in
    *_diff) flags=(-q 190) ;;
    *_nor) flags=(-normal_map -uastc -uastc_level 1 -uastc_rdo_l 1.5) ;;
    # Three unrelated masks: block colours would smear one into another.
    weather) flags=(-linear -uastc -uastc_level 1 -uastc_rdo_l 2) ;;
    leaves) flags=(-uastc -uastc_level 1 -uastc_rdo_l 1.5) ;;
  esac
  node_modules/@gpu-tex-enc/basis/bin/linux-x64/basisu -file "$work/$f.png" -ktx2 -mipmap "${flags[@]}" -output_file "public/surfaces/$f.ktx2" >/dev/null
done
ls -l public/surfaces
