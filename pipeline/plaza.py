"""Produce the terrain inset around the lower library windows."""

from pathlib import Path
import json, math, sys
from basin import cut_faces
from shapely import Polygon


def project(u, v):
    c, s = math.cos(0.0815), math.sin(0.0815)
    return [round(96.97 + c * u - s * v, 6), round(-973.55 + s * u + c * v, 6)]


ring = [project(u, u - t) for u, t in [(70, 50), (70, 61.5), (94.8, 61.5), (94.8, 50)]]
mask = Polygon(ring)
pieces = cut_faces(mask, 150, -960, 200, -910)
assert abs(mask.area - 285.2) < 0.001
dest = Path(__file__).resolve().parents[1] / "src/data/plaza.json"
data = json.dumps(dict(ring=ring, pieces=pieces), separators=(",", ":")) + "\n"
if "--check" in sys.argv:
    assert dest.read_text() == data
else:
    dest.write_text(data)
print(len(pieces), "triangles around the library light well", mask.bounds)
