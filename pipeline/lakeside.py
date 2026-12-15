"""Rail alignment and additional synthetic lakeside vegetation on dry ground."""

import json, random
from pathlib import Path
import shapely as sh

root = Path(__file__).resolve().parents[1]
city = json.loads((root / "public/data/world.json").read_bytes())
elements = json.loads((root / "raw/train.json").read_bytes())["elements"]
nodes = {n["id"]: n for n in elements if n["type"] == "node"}
rail = next(e for e in elements if e["type"] == "way" and e["id"] == 170833594)
track = [
    [
        round((nodes[i]["lon"] + 97.74) * 96200, 2),
        round((30.2747 - nodes[i]["lat"]) * 110980, 2),
    ]
    for i in rail["nodes"]
]
lake = sh.Polygon(city["water"][0])
mask = lake.buffer(4)
avoid = sh.STRtree(
    [sh.Polygon(b["p"]) for b in city["buildings"]]
    + [sh.Point(*p) for p in city["trees"]]
    + [sh.LineString(track).buffer(3)]
    + [sh.LineString(r["p"]).buffer(r["w"] * 0.5) for r in city["roads"]]
)
sh.prepare(mask)
t = city["terrain"]


def grade(x, z):
    return t["heights"][
        round((z - t["z"]) / t["step"]) * t["cols"] + round((x - t["x"]) / t["step"])
    ]


rng = random.Random(1886)
trees = []
bins = {}
for i in range(0, round(lake.exterior.length), 3):
    p = lake.exterior.interpolate(i)
    if p.x < -2275 or p.x > 558 or not 525 < p.y < 2825:
        continue
    for _ in range(5):
        x, z = (
            round(p.x + rng.uniform(-22, 22), 1),
            round(p.y + rng.uniform(-22, 22), 1),
        )
        k = (x // 10, z // 10)
        if k in bins or sh.contains_xy(mask, x, z):
            continue
        if len(avoid.query(sh.Point(x, z), predicate="dwithin", distance=3)):
            continue
        if min(grade(x + a, z + b) for a in [-5, 5] for b in [-5, 5]) < 0:
            continue
        bins[k] = 1
        trees.append([x, z])
        break
target = root / "src/data/lakeside.json"
target.parent.mkdir(exist_ok=True, parents=True)
target.write_text(
    json.dumps(dict(track=track, trees=trees), separators=(",", ":")) + "\n"
)
print(len(trees), "bank trees")
