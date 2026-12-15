"""Simplify City river structures in metres and pin trail observations."""

import json
from pathlib import Path

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[1]
survey = json.loads((root / "raw/landings.geojson").read_bytes())
data = json.loads((root / "pipeline/sources.json").read_bytes())
ids = sorted(row["id"] for row in survey["features"])
if ids != data["files"]["landings.geojson"]["objectIDs"]:
    raise ValueError("Review the changed landing survey")
decks = []
for row in survey["features"]:
    kind = row["properties"]["FEATURE"]
    if kind != "Dock":
        continue
    p = sh.transform(
        sh.geometry.shape(row["geometry"]),
        lambda a: (a + [97.74, -30.2747]) * [96200, -110980],
    )
    q = p.simplify(0.08)
    if not q.is_valid or q.interiors or p.hausdorff_distance(q) > 0.1:
        raise ValueError(row["id"])
    decks.append({"id": row["id"], "p": np.round(q.exterior.coords, 2).tolist()[:-1]})
decks.sort(key=lambda v: v["id"])
raw = json.loads((root / "raw/towers.json").read_bytes())["elements"]
nodes = {
    n["id"]: [
        round((n["lon"] + 97.74) * 96200, 2),
        round((30.2747 - n["lat"]) * 110980, 2),
    ]
    for n in raw
    if n["type"] == "node"
}
ways = {w["id"]: w for w in raw if w["type"] == "way"}


def path(key):
    return [nodes[i] for i in ways[key]["nodes"]]


woods = [979665854, 1519092027, 970256292, 1526656990, 969955632]
walks = [
    849962549,
    849962551,
    849962552,
    1525221887,
    1525221888,
    1525865921,
    1355259850,
    1518521971,
    1355259849,
    1503654938,
    1503654935,
    1503654940,
]
# Where the 10 m grid interpolates lakebed onto land, keep a thin
# apron strictly on the land side of the City water polygon.
world = json.loads((root / "public/data/world.json").read_bytes())
bank = sh.box(-280, 1540, -151, 1658)
for ring in world["water"]:
    bank = bank.difference(sh.Polygon(ring))
if bank.geom_type != "Polygon" or bank.interiors:
    raise ValueError("Landing apron needs a revised boundary")
out = {
    "bank": np.round(bank.exterior.coords, 4).tolist()[:-1],
    "docks": decks,
    "woods": [path(i)[:-1] for i in woods],
    "walks": {str(i): path(i) for i in walks},
}
(root / "src/data/landings.json").write_text(
    json.dumps(out, separators=(",", ":")) + "\n"
)
print({str(i): ways[i].get("version") for i in woods + walks + [1518521972]})
