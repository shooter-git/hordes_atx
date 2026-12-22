"""Campus and medical district paths missing from the City sidewalk layer.

Reads an OpenStreetMap extract (an Overpass JSON of highway ways and their
nodes over 30.27722,-97.73844,30.28966,-97.72711) and writes the footways that
no City sidewalk already covers, simplified, in game coordinates.

OpenStreetMap data © OpenStreetMap contributors, ODbL.
"""

import argparse
import json
from pathlib import Path

import shapely as sh
from shapely.geometry import LineString, Polygon

root = Path(__file__).resolve().parents[1]
KINDS = {"footway", "pedestrian", "steps", "path", "cycleway"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("extract")
    args = parser.parse_args()
    world = json.loads((root / "public/data/world.json").read_text())
    elements = json.loads(Path(args.extract).read_text())["elements"]
    node = {e["id"]: ((e["lon"] + 97.74) * 96200, (30.2747 - e["lat"]) * 110980) for e in elements if e["type"] == "node"}
    known = sh.union_all([LineString(r["p"]).buffer(r["w"] / 2 + 1.4) for r in world["sidewalks"] if len(r["p"]) > 1])
    lanes = sh.union_all([LineString(r["p"]).buffer(r["w"] / 2 + 0.4) for r in world["roads"] if len(r["p"]) > 1])
    walls = sh.union_all([Polygon(b["p"]).buffer(0) for b in world["buildings"]]).buffer(0.4)
    rows = []
    for e in elements:
        tags = e.get("tags") or {}
        if e["type"] != "way" or tags.get("highway") not in KINDS or tags.get("name") == "Speedway":
            continue
        if tags.get("area") == "yes" or tags.get("footway") == "crossing" or tags.get("tunnel") or tags.get("bridge") or tags.get("layer", "0") != "0":
            continue
        points = [node[n] for n in e["nodes"] if n in node]
        if len(points) < 2:
            continue
        rest = LineString(points).difference(known).difference(lanes).difference(walls)
        width = {"pedestrian": 4.2, "steps": 2.6}.get(tags["highway"], 2.2)
        for part in getattr(rest, "geoms", [rest]):
            if part.length < 4 or part.geom_type != "LineString" or part.coords[0][1] > -285:
                continue
            line = [[round(x, 1), round(z, 1)] for x, z in part.simplify(0.25).coords]
            rows.append([width, line])
    rows.sort(key=lambda r: (r[1][0][1], r[1][0][0]))
    path = root / "src/data/uptownWalks.json"
    path.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
    print(len(rows), "paths,", round(sum(LineString(r[1]).length for r in rows)), "m,", path.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
