"""Historical street canopy estimates at the original City tree sites.

Use the same pinned tiles and grid as the building comparison. Read
class 5 independently of the roof surface. Avoid inferring tree height
from building returns, road grade or neighboring gardens.
"""

import json

import numpy as np

from city_scan import cell, empty, root, scan


def estimates(trees, x0, z0, terrain, vegetation):
    # Decimetres, in City site order. Zero means there isn't a credible
    # match. Radius is an estimate from lateral support, not a crown survey.
    sizes = []
    offsets = np.arange(-10, 11) * cell + cell / 2
    for x, z in trees:
        u, v = x - x0, z - z0
        i, j = round(u / cell), round(v / cell)
        sizes.append(0)
        if min(i, j, terrain.shape[1] - i, terrain.shape[0] - j) < 11:
            continue
        d = np.hypot(offsets + i * cell - u, offsets[:, None] + j * cell - v)
        ground = terrain[j-10:j+11, i-10:i+11]
        crown = vegetation[j-10:j+11, i-10:i+11]
        samples = ground[(d < 3.8) & (ground != empty)]
        if samples.size < 8:
            continue
        h = (crown - float(np.median(samples))) / 100
        core = h[(d <= 2.25) & (h >= 3.5)]
        if core.size < 9 or (h[d < 1.2] >= 3.5).sum() < 2:
            continue
        top = np.percentile(core, 92)
        if top < 4.2 or top > 20:
            continue
        reach = d[(h > top * .59) & (h <= top + .65) & (d < min(4.6, top * .48))]
        if reach.size < 6:
            continue
        r = np.clip(np.percentile(reach, 80) * .84, top * .19, min(4.1, top * .36))
        sizes[-1] = int(round(top * 10) * 100 + round(r * 10))
    return sizes


def save(trees, sizes):
    dest = root / "src/data/canopy.json"
    fields = dict(first=trees[0], last=trees[-1], size=sizes)
    dest.write_text(json.dumps(fields, separators=(",", ":")) + "\n")
    print("Historical crown estimates", len(sizes) - sizes.count(0), "of", len(trees))


if __name__ == "__main__":
    world = json.loads((root / "public/data/world.json").read_bytes())
    points = np.vstack([b["p"] for b in world["buildings"]])
    x0, z0 = np.floor(points.min(axis=0)) - 8
    cols, rows = ((np.ceil(points.max(axis=0)) + 8 - [x0, z0]) / cell).astype(int)
    planes = {k: np.full((rows, cols), empty, dtype=np.int16) for k in (2, 5)}
    sources = json.loads((root / "pipeline/sources.json").read_bytes())
    for name, row in (sources["files"] | sources["surveyFiles"]).items():
        if name.endswith(".laz"):
            scan(root / "raw" / name, row, (x0, z0, cols, rows), planes)
    sites = world["trees"]
    save(sites, estimates(sites, x0, z0, planes[2], planes[5]))
