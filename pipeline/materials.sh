#!/usr/bin/env bash
set -eu
mkdir -p raw/materials public/surfaces
for material in grass_path_2 asphalt_02; do
  for map in diff nor_gl; do
    name="${material}_${map}"
    src="raw/materials/$name.jpg"
    test -f "$src" || curl -fsSL "https://dl.polyhaven.org/file/ph-assets/Textures/jpg/1k/$material/${name}_1k.jpg" -o "$src"
    flags=(-q 170)
    if [ "$map" = nor_gl ]; then flags=(-normal_map -uastc -uastc_level 1 -uastc_rdo_l 1); fi
    node_modules/.bin/basisu-linux-x64 -file "$src" -ktx2 -mipmap "${flags[@]}" -output_file "public/surfaces/$name.ktx2"
  done
done
