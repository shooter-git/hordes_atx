"""Clip Congress parking and service surfaces to the four active review areas."""
import math
import hashlib
import json
from pathlib import Path

import shapely as sh

root = Path(__file__).resolve().parents[1]
ways = {27398035: 16, 134566740: 11, 436612055: 3, 818448574: 2, 818449052: 3, 1042538995: 2, 733008662: 3,
        733008663: 2, 733008664: 2, 1317011689: 2, 1317011690: 2, 1317011691: 2, 1316929336: 1}


def extract():
    raw = (root / "raw/north.json").read_bytes()
    spec = json.loads((root / "pipeline/sources.json").read_bytes())
    if hashlib.sha256(raw).hexdigest() != spec["files"]["north.json"]["sha256"]:
        raise ValueError("Review changes in the OSM northern extract")
    data = json.loads(raw)["elements"]
    nodes = {row["id"]: ((row["lon"] + 97.74)*96200, (30.2747-row["lat"])*110980)
             for row in data if row["type"] == "node"}
    groups = {}
    colorado = {}
    found = {}
    for w in data:
        if w["type"] != "way" or w["id"] not in ways:
            continue
        key = w["id"]
        found[key] = w["version"]
        path = [nodes[n] for n in w["nodes"]]
        if key in (27398035,134566740,436612055):
            colorado[key] = path
            continue
        if key == 818448574:
            path = path[2:]
        elif key == 818449052:
            path = path[-4:]
        if w["tags"].get("amenity") == "parking":
            k, geom = "lots", sh.Polygon(path)
        else:
            k = "concrete" if w["tags"].get("service") == "alley" else "drive"
            geom = sh.LineString(path).buffer(2.66 if k == "concrete" else 3, cap_style="flat", join_style="bevel")
        groups.setdefault(k, []).append(geom)
    if found != ways:
        raise ValueError("Review missing or updated alley lines")
    # A narrow service drive south of Eleventh and a two-way street north.
    north = colorado[134566740] + colorado[436612055][1:]
    groups["drive"].append(sh.LineString(north).buffer(3.5, cap_style="flat"))
    groups["drive"].append(sh.LineString(colorado[27398035]).buffer(2.93,cap_style="flat"))
    groups = {k: sh.union_all(rings) for k, rings in groups.items()}
    groups["drive"] = groups["drive"].difference(groups["lots"])
    # Split before triangulation so even long narrow slabs hug the grade.
    # Store centimetres in the local projection. No raw feature metadata.
    def mesh(g):
        indices, vertices = [], {}
        a, b, c, d = g.bounds
        for i in range(math.floor(a/4), math.ceil(c/4)):
            for j in range(math.floor(b/4), math.ceil(d/4)):
                patch = sh.clip_by_rect(g, 4*i, 4*j, 4*i+4, 4*j+4)
                if patch.is_empty:
                    continue
                for tri in sh.get_parts(sh.constrained_delaunay_triangles(patch)):
                    p, q, r = [(round(x*100), round(z*100)) for x, z in list(tri.exterior.coords)[:-1]]
                    cross = (q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])
                    if cross:
                        for point in ((p,q,r) if cross<0 else (p,r,q)):
                            indices.append(vertices.setdefault(point,len(vertices)))
        return dict(p=list(vertices), i=indices)

    return {k: mesh(g) for k,g in groups.items()}


if __name__ == "__main__":
    (root / "src/data/serviceLanes.json").write_text(json.dumps(extract(), separators=(",", ":"))+"\n")
