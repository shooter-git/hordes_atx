"""Determine candidate frontages with a short ray from each exterior wall."""

import json, math
from pathlib import Path
import shapely as sh

root = Path(__file__).resolve().parents[1]
city = json.loads((root / "public/data/world.json").read_bytes())
roads = [r for r in city["roads"] if not r.get("foot") and r["w"] >= 7]
paving = sh.STRtree([sh.LineString(r["p"]) for r in roads])
buildings = city["buildings"]
blocks = sh.STRtree([sh.Polygon(b["p"]) for b in buildings])
fronts = {}
for index, b in enumerate(buildings):
    if b.get("landmark") or b["h"] < 4.5:
        continue
    wall = []
    p = b["p"]
    sign = -1 if sh.is_ccw(blocks.geometries[index].exterior) else 1
    for j, ((x, z), (X, Z)) in enumerate(zip(p, p[1:] + p[:1])):
        length = math.hypot(X - x, Z - z)
        if length < 5.75:
            continue
        dx, dz = sign * (z - Z) / length, sign * (X - x) / length
        mx, mz = (x + X) / 2, (z + Z) / 2
        origin = sh.Point(mx, mz)
        sight = sh.LineString(
            [(mx + 0.1 * dx, mz + 0.1 * dz), (mx + 32 * dx, mz + 32 * dz)]
        )
        intersections = paving.query(sight, predicate="intersects")
        if not len(intersections):
            continue
        reach = min(
            origin.distance(sight.intersection(paving.geometries[i]))
            - roads[i]["w"] / 2
            for i in intersections
        )
        if reach < 0.67 or reach > 22:
            continue
        clear = sh.LineString(
            [(mx + 0.1 * dx, mz + 0.1 * dz), (mx + reach * dx, mz + reach * dz)]
        )
        if len(blocks.query(clear, predicate="intersects")):
            continue
        wall.append([j, round(reach, 1)])
    if wall:
        fronts[b["id"]] = wall
target = root / "src/data/frontage.json"
target.parent.mkdir(exist_ok=True, parents=True)
target.write_text(json.dumps(fronts, separators=(",", ":")) + "\n")
print(len(fronts), "buildings,", sum(map(len, fronts.values())), "street-facing edges")
