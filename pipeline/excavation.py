"""Resolve the worksite retaining wall against the two terrain index buffers."""

import json
import sys
from pathlib import Path

import shapely as sh
from shapely.affinity import rotate, translate

root = Path(__file__).resolve().parents[1]
output = root / "src/data/excavation.json"
world = json.loads((root / "public/data/world.json").read_bytes())
lot = sh.Polygon(next(b["p"] for b in world["buildings"] if b["id"] == "655736"))
floor = translate(
    rotate(
        sh.Polygon(
            [
                (-60, -119),
                (71, -119),
                (71, -78),
                (14, -78),
                (14, 35),
                (39, 35),
                (39, 120),
                (-60, 120),
            ]
        ),
        0.312,
        origin=(0, 0),
        use_radians=True,
    ),
    51,
    1228,
)
triangles = []
keys = []
# The 10 m grid uses a diagonal between northeast and southwest.
# Identify triangles by sums of X and Z, independent of the tile origin.
for x in range(-130, 220, 10):
    for z in range(980, 1420, 10):
        for i in [0, 1]:
            triangle = sh.Polygon([(x + i * 10, z + i * 10), (x + 10, z), (x, z + 10)])
            if not floor.intersects(triangle):
                continue
            keys.append((3 * x + 10 * (i + 1)) * 10000 + 3 * z + 10 * (i + 1))
            triangles.append(triangle)
apron = sh.union_all(triangles)
if not lot.contains(apron) or not apron.contains(floor) or apron.interiors:
    raise ValueError("Terrain cut must stay inside closed perimeter")
data = {
    "keys": keys,
    "apron": list(apron.exterior.coords)[:-1],
    "floor": [[round(x, 5), round(z, 5)] for x, z in list(floor.exterior.coords)[:-1]],
}
text = json.dumps(data, separators=(",", ":")) + "\n"
if "--check" in sys.argv:
    if output.read_text() != text:
        raise ValueError("Worksite changed")
else:
    output.write_text(text)
print(len(keys), "triangles inside closed worksite")
