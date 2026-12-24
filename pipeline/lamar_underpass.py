"""Levels of the North Lamar underpass at the railway and West Third Street.

Fits the 2017 USGS flight along and across the street. The dip has walls on
both sides that a 10 m terrain grid can only draw as a soft valley, so the
road in the dip and the ground above it on each side are kept apart.

  python pipeline/lamar_underpass.py [folder with the .laz tiles]
"""

import json
import sys
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer
from scipy.spatial import cKDTree

from city_scan import lake, root

# The street's own frame: metres north along it from below Third Street, and
# metres east of the northbound lanes' middle. The same as src/lamarPlan.ts.
ORIGIN = np.array([-1510.1, 770.1])
ALONG = np.array([0.36335, -0.93165])
ACROSS = np.array([0.93165, 0.36335])
FROM, STEP, ROWS = -8, 4, 78
WEST = np.arange(-44, -15, 4)
EAST = np.arange(8, 45, 4)
FACE = 125.2  # south end of the railway's bank, a wall across the lots


def ground(folder):
    out = []
    for name in ("3097424d2.laz", "3097424d4.laz"):
        with laspy.open(folder / name) as f:
            crs = f.header.parse_crs()
            crs = crs.sub_crs_list[0] if crs.is_compound else crs
            back = Transformer.from_crs(crs, 4326, always_xy=True)
            there = Transformer.from_crs(4326, crs, always_xy=True)
            X, Y = there.transform(
                [-1680 / 96200 - 97.74, -1230 / 96200 - 97.74],
                [30.2747 - 860 / 110980, 30.2747 - 440 / 110980],
            )
            for p in f.chunk_iterator(4_000_000):
                x, y = np.asarray(p.x), np.asarray(p.y)
                k = (np.asarray(p.classification) == 2) & (x > X[0]) & (x < X[1]) & (y > Y[0]) & (y < Y[1])
                if not k.any():
                    continue
                lon, lat = back.transform(x[k], y[k])
                out.append(np.c_[(lon + 97.74) * 96200, (30.2747 - lat) * 110980, np.asarray(p.z)[k] - lake])
    a = np.concatenate(out)
    q = a[:, :2] - ORIGIN
    return np.c_[q @ ALONG, q @ ACROSS, a[:, 2]]


def column(points, d, rows, half=1.6):
    """Median height round each station at one offset; gaps are drawn straight."""
    s, b, h = points.T
    near = points[np.abs(b - d) < half]
    y = np.full(len(rows), np.nan)
    for i, t in enumerate(rows):
        k = np.abs(near[:, 0] - t) < 1.6
        if k.sum() > 3:
            y[i] = np.median(near[k, 2])
    known = ~np.isnan(y)
    if known.sum() < 2:
        raise SystemExit(f"no ground at {d}")
    return np.interp(rows, rows[known], y[known])


def main():
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "raw"
    points = ground(folder)
    rows = FROM + STEP * np.arange(ROWS)
    lanes = points[((points[:, 1] > -11.4) & (points[:, 1] < -5.2)) | ((points[:, 1] > -2.4) & (points[:, 1] < 4))]
    dip = column(lanes, -4, rows, 9)
    # Under the bridges only the gap between them was seen from the air.
    west = np.array([column(points, d, rows) for d in WEST])
    low, high = rows < FACE, rows > FACE
    east = np.empty((len(EAST), ROWS))
    for i, d in enumerate(EAST):
        for part, side in ((low, points[:, 0] < FACE - 0.6), (high, points[:, 0] > FACE + 0.6)):
            east[i, part] = column(points[side], d, rows[part])
    cm = lambda a: np.rint(a * 100).astype(int).tolist()
    data = {"from": FROM, "step": STEP, "dip": cm(dip), "west": cm(west), "east": cm(east)}
    (root / "src/data/lamarGrade.json").write_text(json.dumps(data, separators=(",", ":")) + "\n")
    tree = cKDTree(points[:, :2])
    print(len(points), "ground returns;", "dip", min(data["dip"]) / 100, "m; density", len(tree.data) / (308 * 90))


main()
