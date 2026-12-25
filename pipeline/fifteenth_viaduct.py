"""Fit West Fifteenth Street's viaduct over Parkway, Shoal Creek and North Lamar.

    python pipeline/fifteenth_viaduct.py [folder with the .laz tiles]

The 2017 USGS flight has the deck as a class of its own: one straight slab, 157
metres long, between two banks of earth. The City's aerial of early 2025 shows
it unchanged, but leans it two to three metres to the north, as aerials do with
whatever stands high, so the line is the flight's. Writes src/data/viaduct.json,
a row like those of src/data/creekStreets.json. The banks come with the creek
beds: see pipeline/creek_beds.py. Where the piers stand is estimated from street
photographs of 2017 and 2019, clear of the streets, the trail and the creek.
"""

import json
import re
import sys
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer

from city_scan import lake, root

BOX = (-1175, -950, -625, -550)
GROUND, DECK = 2, 13
STEP = 4
PIERS = [-61.5, -43.5, -20, 5, 31.2, 48.6, 67.5]


def returns(folder):
    x0, x1, z0, z1 = BOX
    out = []
    for path in sorted(folder.glob("*.laz")):
        with laspy.open(path) as f:
            crs = f.header.parse_crs()
            crs = crs.sub_crs_list[0] if crs.is_compound else crs
            there = Transformer.from_crs(4326, crs, always_xy=True)
            back = Transformer.from_crs(crs, 4326, always_xy=True)
            X, Y = there.transform([v / 96200 - 97.74 for v in (x0, x1)], [30.2747 - v / 110980 for v in (z1, z0)])
            lo, hi = f.header.mins, f.header.maxs
            if X[1] < lo[0] or X[0] > hi[0] or Y[1] < lo[1] or Y[0] > hi[1]:
                continue
            for p in f.chunk_iterator(4_000_000):
                x, y, c = np.asarray(p.x), np.asarray(p.y), np.asarray(p.classification)
                k = np.isin(c, (GROUND, DECK)) & (np.asarray(p.withheld) == 0) & (x > X[0]) & (x < X[1]) & (y > Y[0]) & (y < Y[1])
                if k.any():
                    lon, lat = back.transform(x[k], y[k])
                    out.append(np.c_[(np.array(lon) + 97.74) * 96200, (30.2747 - np.array(lat)) * 110980, np.asarray(p.z)[k] - lake, c[k]])
    return np.concatenate(out)


def main():
    p = returns(Path(sys.argv[1]) if len(sys.argv) > 1 else root / "raw")
    deck = p[:, 3] == DECK
    o = p[deck, :2].mean(0)
    u = np.linalg.svd(p[deck, :2] - o, full_matrices=False)[2][0]
    u *= np.sign(u[0])
    s, d = (p[:, :2] - o) @ u, (p[:, :2] - o) @ [u[1], -u[0]]
    # The slab is as wide all the way; its middle is the line.
    edge = np.median([np.percentile(d[deck & (abs(s - a) < 5)], [0.7, 99.3]) for a in range(-65, 76, 10)], axis=0)
    mid = edge.mean()
    o, d = o + mid * np.array([u[1], -u[0]]), d - mid
    half = float(np.ptp(edge) / 2)
    ends = []
    for q in (0.3, 99.7):
        rows = [(a + 1.5, np.percentile(s[deck & (d >= a) & (d < a + 3)], q)) for a in np.arange(-7.5, 6, 3)]
        k, a = np.polyfit(*np.array(rows).T, 1)
        ends += [a, k]
    start, stop = ends[0] - STEP, ends[2] + STEP
    where = np.linspace(start, stop, round((stop - start) / STEP) + 1)

    def level(at, line, wide):
        k = (abs(s - at) < 2) & (abs(d - line) < wide) & (deck | (at < ends[0] + 1) | (at > ends[2] - 1))
        return round(float(np.median(p[k, 2])), 2)

    y = [[level(a, line, wide) for a in where] for line, wide in ((-half + 0.9, 0.8), (0, 2), (half - 0.9, 0.8))]
    beneath = p[~deck & (s > ends[0] + 12) & (s < ends[2] - 12) & (abs(d) < half + 4), 2]
    row = dict(
        name="W 15TH ST", road=522, o=[round(v, 1) for v in o.tolist()], u=[round(v, 5) for v in u.tolist()],
        open=[round(v, 2) for v in ends], edge=[round(-half, 1), round(half, 1)], kerb=round(half - 0.4, 1),
        span=[round(start, 1), round(stop, 1)], y=y, walls=[[round(ends[0], 1), round(ends[2], 1)]] * 2,
        clear=round(float(np.median(y[1]) - np.median(beneath)), 1), rails=[1, 1], piers=PIERS,
    )
    print({k: v for k, v in row.items() if k != "y"}, "crown", y[1][0], y[1][len(where) // 2], y[1][-1])
    line = [[round(float(v), 1) for v in o + u * a] for a in (start, -30, 30, stop)]
    print("the street's middle on it", line)
    (root / "src/data/viaduct.json").write_text(re.sub(r"-0\.0(?=[,\]])", "0.0", json.dumps([row], separators=(",", ":"))) + "\n")


if __name__ == "__main__":
    main()
