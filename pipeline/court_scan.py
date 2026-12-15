"""Check the three visible Capitol court surfaces against 2017 lidar."""

import hashlib
import json
import sys
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer

root = Path(__file__).resolve().parents[1]
tile = root / "raw/3097433c1.laz"
catalog = json.loads((root / "pipeline/sources.json").read_bytes())["files"][tile.name]
with tile.open("rb") as fd:
    if hashlib.file_digest(fd, "sha256").hexdigest() != catalog["sha256"]:
        raise ValueError("Survey changed")
to_map = Transformer.from_crs(6343, 6318, always_xy=True)
cx, cz = 10.06, -132.18
u, v = to_map.transform(cx / 96200 - 97.74, 30.2747 - cz / 110980, direction="INVERSE")
groups = []
with laspy.open(tile) as f:
    for p in f.chunk_iterator(500000):
        select = (
            (np.abs(p.x - u) < 15)
            & (np.abs(p.y - v) < 15)
            & (np.asarray(p.withheld) == 0)
            & ~np.isin(p.classification, [7, 18])
        )
        if not select.any():
            continue
        lon, lat = to_map.transform(np.asarray(p.x)[select], np.asarray(p.y)[select])
        x, z = (lon + 97.74) * 96200, (30.2747 - lat) * 110980
        groups.append(
            np.column_stack([x, z, np.asarray(p.z)[select] - 130.42039489746094])
        )
x, z, y = np.concatenate(groups).T
r = np.hypot(x - cx, z - cz)
data = {}
for name, lo, hi in [("floor", 0, 6.6), ("gallery", 7.5, 8.8), ("walk", 11, 12)]:
    mask = (r >= lo) & (r < hi)
    q = np.percentile(y[mask], [10, 50, 90])
    print(name, int(mask.sum()), q)
    data[name] = {
        "returns": int(mask.sum()),
        "p10": round(q[0], 3),
        "median": round(q[1], 3),
        "p90": round(q[2], 3),
    }
if "--check" in sys.argv:
    assert json.loads((root / "docs/court-survey.json").read_text()) == data
else:
    (root / "docs/court-survey.json").write_text(json.dumps(data, indent=2) + "\n")
