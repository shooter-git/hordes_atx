"""Export the Tower parts in the local frame of City ring 720180."""
from pathlib import Path
from math import sin, cos
import json

root = Path(__file__).resolve().parents[1]
buildings = json.loads((root / "public/data/world.json").read_text())["buildings"]
main = next(b for b in buildings if b["id"] == "720180")
x, z = [(min(a)+max(a))/2 for a in zip(*main["p"])]
angle = .086
u, v = cos(angle), sin(angle)
ways = {"base": 516187631, "hall": 516187635, "shaft": 1547914109,
        "clock": 1547914110, "ledge": 1547914111, "crown": 1547914112,
        "plaza": 129733864, "stairs": 129733836}
elements = json.loads((root / "raw/north.json").read_text())["elements"]
points = {i["id"]: [(i["lon"]+97.74)*96200-x, (30.2747-i["lat"])*110980-z]
          for i in elements if i["type"] == "node"}
records = {i["id"]: i for i in elements if i["type"] == "way" and i["id"] in ways.values()}
result = {"angle": angle, "origin": [round(x,3),round(z,3)]}
for name, key in ways.items():
    rec = records[key]
    nodes = rec["nodes"]
    if nodes[0] == nodes[-1]:
        nodes = nodes[:-1]
    p = [[round(a*u+b*v,3),round(b*u-a*v,3)] for a,b in (points[k] for k in nodes)]
    result[name] = {"id": key, "version": rec["version"], "p": p}
    if "height" in rec["tags"]:
        result[name]["h"] = float(rec["tags"]["height"])
# The primary exterior register omits two interior rings. Read their
# unsimplified vertices from the same City feature used for the exterior.
for path in sorted((root / "raw").glob("buildings-[0-9]*.geojson")):
    source = next((f for f in json.loads(path.read_bytes())["features"]
                   if f["properties"]["OBJECTID"] == int(main["id"])), None)
    if source:
        break
else:
    raise ValueError("Missing Main Building in City features")
result["courts"] = []
for ring in source["geometry"]["coordinates"][1:]:
    local = []
    for lon, lat in ring[:-1]:
        a, b = (lon+97.74)*96200-x, (30.2747-lat)*110980-z
        local.append([round(a*u+b*v,3),round(b*u-a*v,3)])
    result["courts"].append(local)
assert len(result["courts"]) == 2
(root / "src/data/university.json").write_text(json.dumps(result,separators=(",",":"))+"\n")
