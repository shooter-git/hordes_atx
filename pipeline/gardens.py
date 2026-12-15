"""Export public paths from the pinned ODbL extract without contributor metadata."""
import json
from pathlib import Path
from basin import pool_cut
from math import sin, cos
import shapely as sh
from shapely.affinity import rotate

root = Path(__file__).resolve().parents[1]
source = json.loads((root / "raw/north.json").read_text())["elements"]
nodes = {
    i["id"]: [round((i["lon"] + 97.74) * 96200, 2), round((30.2747 - i["lat"]) * 110980, 2)]
    for i in source if i["type"] == "node"
}
# Bound the selection by the surrounding streets. Exclude service roads
# and indoor, underground or restricted circulation.
park = rotate(sh.box(-185, -182, 185, 215), 0.32, origin=(0, 0), use_radians=True)
campus = rotate(sh.box(-18, -1212, 106, -993), 0.09, origin=(44, -1100), use_radians=True)
area = sh.union(park, campus)
result = {"paths": [], "fountains": [nodes[k] for k in (2167146210, 2167146219)]}
for way in source:
    if way["type"] != "way":
        continue
    tags = way.get("tags", {})
    points = [nodes[n] for n in way["nodes"]]
    if way["id"] in (201514442, 31961471, 1266812900):
        key = {201514442: "basin", 31961471: "main", 1266812900: "lawn"}[way["id"]]
        result[key] = points[:-1]
        continue
    if (tags.get("highway") not in ("footway", "steps") or tags.get("area") == "yes"
            or tags.get("access") in ("private", "no") or tags.get("indoor") == "yes"
            or tags.get("tunnel") or tags.get("layer", "0") != "0"):
        continue
    line = sh.LineString(points)
    if not area.intersects(line):
        continue
    for part in sh.get_parts(area.intersection(line)):
        if part.length < 0.5:
            continue
        width = 3.6 if tags.get("name") == "South Mall" else 2.6 if tags.get("highway") == "steps" else 2.05
        result["paths"].append({
            "id": way["id"], "v": way["version"], "w": width,
            "p": [[round(x, 2), round(z, 2)] for x, z in part.coords]
        })
# Public plan of the Capitol Extension. The six lateral ways contain a
# pavilion at the inner end. Retain only the glass rectangle spreading out
# from it, leaving those six buildings to the City's detailed outlines.
wells = {
    93135618: (0, 1, 2, 7), 93135675: (0, 1, 2, 8), 93135761: (3, 4, 5, 2),
    269078411: (0, 1, 7, 8), 269078413: (0, 7, 6, 1), 269078415: (0, 7, 6, 1),
    93135773: (0, 1, 2, 3), 269078410: (0, 1, 2, 3)
}
result["courts"] = []
for way in source:
    if way["type"] != "way":
        continue
    key = way["id"]
    if key not in wells and key != 649213699:
        continue
    p = [nodes[n] for n in way["nodes"]]
    entry = {"id": key, "v": way["version"]}
    if key == 649213699:
        x0, z0, x1, z1 = sh.Polygon(p).bounds
        entry["center"] = [round((x0+x1)/2, 3), round((z0+z1)/2, 3)]
        result["rotunda"] = entry
    else:
        entry["p"] = [p[i] for i in wells[key]]
        if key not in (93135773, 269078410):
            # Leave room for the separate City pavilion, the walk and the
            # granite edging. Express the inset in the Capitol axes.
            u, v = cos(.32), sin(.32)
            sign = 1 if key in (93135618, 93135675, 93135761) else -1
            a, b, c, d = entry["p"]
            row = sum(-(x-10.625)*v + (z+132.625)*u for x,z in (a,b,c,d))/4
            def corner(x,z):
                return [round(10.625+x*u-z*v,2),round(-132.625+x*v+z*u,2)]
            entry["p"] = [corner(sign*x,row+z) for x,z in (
                (60,-2.54), (60,2.54), (35,2.54), (35,-2.54))]
        poly = sh.Polygon(entry["p"])
        assert poly.is_valid and poly.area > 70
        result["courts"].append(entry)
assert len(result["courts"]) == 8 and "rotunda" in result

# Retain every original path point. Offset the visible strips where
# City pavilion walls extend past their OSM edges. Shared corners receive
# identical adjustments, and short entrance paths stop at the wall.
u, v = cos(.32), sin(.32)
def paving(a, b):
    x, z = (a+33)*u+(b-2)*v, -(a+33)*v+(b-2)*u
    if 20.6 < x < 21 and -178 < z < -171:
        return [round(a-.2*u, 2), round(b-.2*v, 2)]
    if not (17 < abs(x) < 26 and -150 < z < -133):
        return [a, b]
    if x > 0:
        x = 19.0 if x > 22 else 17.9 if x > 20 else 17.2
    else:
        x = x + .22 if -23.4 < x < -23 else max(x, -23.96)
    if z < -145:
        z = -149.59 if x > 0 else -149.35
    elif z > -138:
        z = -133.52
    return [round(-33+x*u-z*v, 2), round(2+x*v+z*u, 2)]
for path in result["paths"]:
    line = [paving(*p) for p in path["p"]]
    if line != path["p"]:
        path["paving"] = line

# Join public path ribbons on the South Mall before draping them. Clip
# brick borders against the whole crossing so they never run across it.
mall_join = sh.box(7, -1049, 70, -995)
concrete, border, used = [], [], []
for j, path in enumerate(result["paths"]):
    line = sh.LineString(path["p"])
    if not mall_join.intersects(line) or path["id"] in (1316959572, 1316959575):
        continue
    used.append(j)
    def ribbon(width):
        return sh.buffer(line, width, cap_style="flat", join_style="mitre", mitre_limit=1.6)
    concrete.append(ribbon(path["w"]/2))
    if path["w"] > 3:
        border.append(ribbon(path["w"]/2+.19))

def facets(poly):
    surface = sh.set_precision(poly, .001)
    faces = sh.constrained_delaunay_triangles(surface).geoms
    assert abs(sum(f.area for f in faces) - surface.area) < .001
    return [[[round(x,3),round(z,3)] for x,z in list(f.exterior.coords)[:-1]] for f in faces]

paving_surface = sh.union_all(concrete, grid_size=.001)
inlay = sh.union_all(border, grid_size=.001).difference(paving_surface)
result["junction"] = {"used": used, "stone": facets(paving_surface), "brick": facets(inlay)}

# Keep circulation at the University Avenue junction distinct from the
# ordinary two-metre path strips. These have stairs, barriers and islands.
approach = {516187628, 1512783792, 1512783793, 1556641653, 1556641654,
            1316959572, 1316959575, 1206014001, 1317394768, 1358127172,
            *range(1567792020, 1567792027)}
result["approach"] = {str(w["id"]): {"v": w["version"], "p": [nodes[n] for n in w["nodes"]]}
                      for w in source if w["type"] == "way" and w["id"] in approach}
assert len(result["approach"]) == len(approach)
result["poolCut"] = pool_cut(result["basin"])
(root / "src/data/gardens.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
print(len(result["paths"]), "path pieces from", len({i["id"] for i in result["paths"]}), "ways")
