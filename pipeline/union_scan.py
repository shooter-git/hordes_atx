"""Bin the 2017 USGS lidar along the Union Pacific line into half metre squares.

    python pipeline/union_scan.py --raw raw

Writes raw/union/ground.f32 for pipeline/union-ground.mjs: the mean height of the
ground returns (class 2) of each square, as 32 bit floats, NaN where there are
none. Heights are metres above the lake, x east and z south, as in the rest of
the game. Source: USGS 3DEP, Texas Central 2017 (public domain).
"""

import argparse
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

import numpy as np

lake = 130.42039489746094
X0, Z0, W, H, STEP = -1760, 580, 1040, 2320, 0.5


def tile(path):
    import laspy
    from pyproj import Transformer

    total, count = np.zeros(H * W), np.zeros(H * W, np.int64)
    with laspy.open(path) as r:
        crs = r.header.parse_crs()
        geo = Transformer.from_crs(crs.sub_crs_list[0] if crs.is_compound else crs, 6318, always_xy=True)
        x, z = there(*geo.transform([r.header.mins[0], r.header.maxs[0]], [r.header.mins[1], r.header.maxs[1]]))
        if min(x) > X0 + W * STEP + 60 or max(x) < X0 - 60 or min(z) > Z0 + H * STEP + 60 or max(z) < Z0 - 60:
            return total, count
        for p in r.chunk_iterator(3_000_000):
            keep = (np.asarray(p.classification) == 2) & (np.asarray(p.withheld) == 0)
            x, z = there(*geo.transform(np.asarray(p.x)[keep], np.asarray(p.y)[keep]))
            i, j = np.floor((x - X0) / STEP).astype(int), np.floor((z - Z0) / STEP).astype(int)
            inside = (i >= 0) & (j >= 0) & (i < W) & (j < H)
            at, y = (j * W + i)[inside], (np.asarray(p.z)[keep] - lake)[inside]
            total += np.bincount(at, y, H * W)
            count += np.bincount(at, minlength=H * W)
    return total, count


def there(lon, lat):
    return (np.asarray(lon) + 97.74) * 96200, (30.2747 - np.asarray(lat)) * 110980


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", type=Path, default=Path("raw"))
    ap.add_argument("--out", type=Path, default=Path("raw/union"))
    args = ap.parse_args()
    total, count = np.zeros(H * W), np.zeros(H * W, np.int64)
    with ProcessPoolExecutor(3) as pool:
        for t, n in pool.map(tile, sorted(args.raw.glob("*.laz"))):
            total += t
            count += n
    args.out.mkdir(parents=True, exist_ok=True)
    with np.errstate(invalid="ignore"):
        (total / count).astype("<f4").tofile(args.out / "ground.f32")
    print(count.sum(), "returns of ground,", round(float((count > 0).mean()), 3), "of the squares")


if __name__ == "__main__":
    main()
