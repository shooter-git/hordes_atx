"""Reconstruct the grade in Wooldridge Square from the verified 2017 ground cloud."""

import json, sys
from pathlib import Path
import numpy as np
from scipy.spatial import cKDTree
from city_scan import scan, base, empty, lake

root = Path(__file__).resolve().parents[1]


def survey():
    resources = json.loads((root / "pipeline/sources.json").read_bytes())
    key = "3097433c1.laz"
    source = (resources["files"] | resources["surveyFiles"])[key]
    x0, z0, cols, rows = -620, 170, 348, 320
    grids = {code: np.full((rows, cols), empty, dtype=np.int16) for code in (2, 6)}
    scan(root / "raw" / key, source, (x0, z0, cols, rows), grids)
    j, i = np.nonzero(grids[2] != empty)
    x, z = x0 + i * 0.5 + 0.25, z0 + j * 0.5 + 0.25
    h = grids[2][j, i] * 0.01 + base - lake
    c, s = np.cos(0.306), np.sin(0.306)
    u = c * (x + 569.91) + s * (z - 120.065)
    v = c * (z - 120.065) - s * (x + 569.91)
    a, b = np.meshgrid(np.arange(16, 119, 2), np.arange(62, 167, 2))
    dist, ids = cKDTree(np.c_[u, v]).query(np.c_[a.ravel(), b.ravel()], k=17)
    # A median suppresses residual low branches, posts and drain edges.
    height = np.median(h[ids], axis=1).reshape(a.shape)
    return dict(
        origin=[16, 62], step=2, heights=np.rint(height * 100).astype(int).tolist()
    )


if __name__ == "__main__":
    block = survey()
    dest = root / "src/data/wooldridge.json"
    data = json.dumps(block, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        assert dest.read_text() == data
    else:
        dest.write_text(data)
    print("Wooldridge Square", np.shape(block["heights"]))
