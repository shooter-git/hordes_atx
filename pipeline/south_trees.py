"""Tree sites south of Lady Bird Lake, read from the 2017 USGS flight.

The City tree inventory stops at the south bank, so South Congress, Travis
Heights and Bouldin had no recorded trees. Find crown tops in the class 5
returns and keep the ones clear of today's buildings, roads and mapped trees.
Output is decimetres: x, z, height and crown radius, four numbers a tree.

A crown top is not a trunk: positions are good to a couple of metres, and
trees felled or planted since January 2017 are not corrected.
"""

import json

import numpy as np
import shapely as sh
from city_scan import cell, empty, root, scan
from scipy.ndimage import distance_transform_edt, gaussian_filter, maximum_filter

x0, z0, x1, z1 = -1300, 1690, 400, 3130
world = json.loads((root / "public/data/world.json").read_bytes())
sources = json.loads((root / "pipeline/sources.json").read_bytes())


def tops():
    cols, rows = int((x1 - x0) / cell), int((z1 - z0) / cell)
    planes = {k: np.full((rows, cols), empty, dtype=np.int16) for k in (2, 5)}
    for tile in ("3097424d4", "3097433c3", "3097502b2", "3097511a1"):
        name = tile + ".laz"
        scan(root / "raw" / name, sources["surveyFiles"][name], (x0, z0, cols, rows), planes)
    soil, crown = (planes[k].astype(float) / 100 for k in (2, 5))
    near = distance_transform_edt(
        planes[2] == empty, return_distances=False, return_indices=True
    )
    height = np.where(planes[5] == empty, 0, crown - soil[tuple(near)])
    height[(height < 0) | (height > 26)] = 0
    smooth = gaussian_filter(height, 1.6)
    peak = (smooth == maximum_filter(smooth, 9)) & (smooth > 3.1)
    for j, i in zip(*np.nonzero(peak)):
        h = np.percentile(height[max(0, j - 3) : j + 4, max(0, i - 3) : i + 4], 90)
        if h < 3:  # a wire or a pole, not a crown
            continue
        reach = []
        for a in np.linspace(0, 2 * np.pi, 16, endpoint=False):
            r = 1.0
            while r < 9:
                u, v = int(i + r / cell * np.cos(a)), int(j + r / cell * np.sin(a))
                if not (0 <= u < cols and 0 <= v < rows) or smooth[v, u] < 0.45 * h:
                    break
                r += 0.5
            reach.append(r)
        radius = float(np.clip(np.median(reach), 0.26 * h, 0.62 * h))
        yield x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell, float(h), radius


def select(points):
    edge = sh.Polygon(world["boundary"]).buffer(120)
    sh.prepare(edge)
    solid = sh.STRtree(
        [sh.Polygon(b["p"]) for b in world["buildings"]]
        + [sh.LineString(r["p"]).buffer(r["w"] / 2) for r in world["roads"] if len(r["p"]) > 1]
    )
    mapped = sh.STRtree([sh.Point(*p) for p in world["trees"]])
    water = sh.Polygon(world["water"][0]).buffer(3)
    site = sh.box(-1360, 1430, -925, 1760)  # The Long Center has its own planting.
    kept = {}
    for x, z, h, r in sorted(points, key=lambda p: -p[2]):
        p = sh.Point(x, z)
        if not edge.contains(p) or water.contains(p) or site.contains(p):
            continue
        if len(solid.query(p, predicate="dwithin", distance=1.6)):
            continue
        if len(mapped.query(p, predicate="dwithin", distance=5)):
            continue
        k = int(x // 8), int(z // 8)
        close = (
            q
            for a in (-1, 0, 1)
            for b in (-1, 0, 1)
            for q in kept.get((k[0] + a, k[1] + b), [])
        )
        if any((x - q[0]) ** 2 + (z - q[1]) ** 2 < min(7.5, 0.8 * (r + q[3])) ** 2 for q in close):
            continue
        kept.setdefault(k, []).append((x, z, h, r))
    return sorted(q for row in kept.values() for q in row)


if __name__ == "__main__":
    trees = select(tops())
    print(len(trees), "trees")
    flat = [round(10 * n) for t in trees for n in t]
    (root / "src/data/southTrees.json").write_text(json.dumps(flat, separators=(",", ":")) + "\n")
