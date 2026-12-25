"""Bin the 2017 USGS lidar round Barton Springs Pool into half metre squares.

    python pipeline/springs_scan.py --raw raw/zilker

Writes raw/springs/ground.f32 for pipeline/springs-ground.mjs: the mean height of
the ground returns (class 2) of each square, then that of the water's (class 9),
as 32 bit floats, NaN where there are none. The flight found the pool drawn down
by a metre for its winter cleaning, so its shallow west end lay dry. Heights are
metres above the lake, x east and z south, as in the rest of the game.
Source: USGS 3DEP, Texas Central 2017, tile 3097424d3 (public domain).
"""

import argparse
from pathlib import Path

import numpy as np

lake = 130.42039489746094
X0, Z0, W, H, STEP = -3200, 1140, 1120, 360, 0.5


def main():
    import laspy
    from pyproj import Transformer

    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", type=Path, default=Path("raw/zilker"))
    ap.add_argument("--out", type=Path, default=Path("raw/springs"))
    args = ap.parse_args()
    total, count = np.zeros((2, H * W)), np.zeros((2, H * W), np.int64)
    with laspy.open(args.raw / "3097424d3.laz") as r:
        geo = Transformer.from_crs(r.header.parse_crs().sub_crs_list[0], 6318, always_xy=True)
        for p in r.chunk_iterator(4_000_000):
            kind = np.asarray(p.classification)
            keep = ((kind == 2) | (kind == 9)) & (np.asarray(p.withheld) == 0)
            lon, lat = geo.transform(np.asarray(p.x)[keep], np.asarray(p.y)[keep])
            i = np.floor(((lon + 97.74) * 96200 - X0) / STEP).astype(int)
            j = np.floor(((30.2747 - lat) * 110980 - Z0) / STEP).astype(int)
            inside = (i >= 0) & (j >= 0) & (i < W) & (j < H)
            at, y, water = (j * W + i)[inside], (np.asarray(p.z)[keep] - lake)[inside], (kind[keep] == 9)[inside]
            for k in (0, 1):
                m = water == bool(k)
                total[k] += np.bincount(at[m], y[m], H * W)
                count[k] += np.bincount(at[m], minlength=H * W)
    args.out.mkdir(parents=True, exist_ok=True)
    with np.errstate(invalid="ignore"):
        (total / count).astype("<f4").tofile(args.out / "ground.f32")
    print(count.sum(axis=1), "returns of ground and water")


main()
