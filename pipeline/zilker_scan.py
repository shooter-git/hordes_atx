"""Bin the 2017 USGS lidar over Zilker Park into one metre grids.

    python pipeline/zilker_scan.py --raw raw/zilker --more <folder with 3097424d2 and d4>

Writes raw/zilker/scan.npz: the mean and count of the ground returns (class 2),
the mean of the bridge deck returns (class 13), the highest vegetation return
and how many there are, and the highest roof return (class 6). The rock on the
Great Lawn is finer than that, so its ground returns are kept as they are in
raw/zilker/rock.npy. Heights are
metres above the lake datum, like the rest of the game, x east and z south.
"""

import argparse
from pathlib import Path

import numpy as np

root = Path(__file__).resolve().parents[1]
lake = 130.42039489746094
X0, Z0, X1, Z1 = -3720, -320, -1420, 1780
NX, NZ = X1 - X0, Z1 - Z0
ROCK = (-2745, 735, -2655, 790)
TILES = ["3097424d1", "3097424d2", "3097424d3", "3097424d4"]


def returns(folders):
    """x, z, height, class and intensity of every kept return in the area."""
    import laspy
    from pyproj import Transformer

    for name in TILES:
        path = next(f / f"{name}.laz" for f in folders if (f / f"{name}.laz").exists())
        with laspy.open(path) as r:
            geo = Transformer.from_crs(r.header.parse_crs().sub_crs_list[0], 6318, always_xy=True)
            for p in r.chunk_iterator(2_000_000):
                lon, lat = geo.transform(np.asarray(p.x), np.asarray(p.y))
                x, z = (lon + 97.74) * 96200, (30.2747 - lat) * 110980
                m = (np.asarray(p.withheld) == 0) & (x >= X0) & (x < X1) & (z >= Z0) & (z < Z1)
                if m.any():
                    yield (x[m], z[m], np.asarray(p.z)[m] - lake,
                           np.asarray(p.classification)[m], np.asarray(p.intensity)[m], np.asarray(p.return_number)[m])


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--raw", type=Path, default=root / "raw/zilker")
    a.add_argument("--more", type=Path, default=root / "raw")
    a = a.parse_args()
    n = NX * NZ
    low, count = np.zeros(n), np.zeros(n, np.int32)
    deck, decks = np.zeros(n), np.zeros(n, np.int32)
    leaf, leaves = np.full(n, -99.0), np.zeros(n, np.int32)
    roof, roofs = np.full(n, -99.0), np.zeros(n, np.int32)
    bright, seen = np.zeros(n), np.zeros(n, np.int32)
    kinds, ledge = {}, []
    for x, z, y, c, i, first in returns([a.raw, a.more]):
        k = (z - Z0).astype(np.int64) * NX + (x - X0).astype(np.int64)
        for v, q in zip(*np.unique(c, return_counts=True)):
            kinds[int(v)] = kinds.get(int(v), 0) + int(q)
        m = (c == 2) & (x > ROCK[0]) & (z > ROCK[1]) & (x < ROCK[2]) & (z < ROCK[3])
        ledge.append(np.column_stack([x[m], z[m], y[m]]).astype("f4"))
        for cls, total, number in ((2, low, count), (13, deck, decks)):
            m = c == cls
            np.add.at(total, k[m], y[m])
            np.add.at(number, k[m], 1)
        m = (c == 2) & (first == 1)
        np.add.at(bright, k[m], i[m])
        np.add.at(seen, k[m], 1)
        for wanted, top, number in (((3, 4, 5), leaf, leaves), ((6,), roof, roofs)):
            m = np.isin(c, wanted)
            np.maximum.at(top, k[m], y[m])
            np.add.at(number, k[m], 1)
    print("returns by class", kinds)
    np.save(root / "raw/zilker/rock.npy", np.concatenate(ledge))
    shape = (NZ, NX)
    np.savez_compressed(
        root / "raw/zilker/scan.npz",
        ground=(low / np.maximum(count, 1)).reshape(shape).astype("f4"), count=count.reshape(shape).astype("u2"),
        deck=(deck / np.maximum(decks, 1)).reshape(shape).astype("f4"), decks=decks.reshape(shape).astype("u2"),
        leaf=leaf.reshape(shape).astype("f4"), leaves=leaves.reshape(shape).astype("u2"),
        roof=roof.reshape(shape).astype("f4"), roofs=roofs.reshape(shape).astype("u2"),
        bright=(bright / np.maximum(seen, 1)).reshape(shape).astype("f4"),
    )


if __name__ == "__main__":
    main()
