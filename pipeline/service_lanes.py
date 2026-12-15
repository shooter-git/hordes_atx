"""Clip Congress parking and service surfaces to Third through Eleventh."""
import math
import hashlib
import json
from pathlib import Path

import shapely as sh

root = Path(__file__).resolve().parents[1]
ways = {27398035: 16, 134566740: 11, 436612055: 3, 818448574: 2, 818449052: 3, 1042538995: 2, 733008662: 3,
        733008663: 2, 733008664: 2, 1317011689: 2, 1317011690: 2, 1317011691: 2, 1316929336: 1}


south = {240456362: 3, 231123164: 5, 1317862963: 1, 1317862964: 1,
         1195535134: 1, 1195535135: 1, 1195535136: 3, 1195551464: 2, 240456366: 10, 818449053: 1, 1505491832: 1, 818437865: 6, 1505491833: 1, 818448574: 2, 818448575: 1, 37783070: 7, 37783068: 15, 818449052: 3}


def source(name):
    raw = (root / "raw" / name).read_bytes()
    spec = json.loads((root / "pipeline/sources.json").read_bytes())
    if hashlib.sha256(raw).hexdigest() != spec["files"][name]["sha256"]:
        raise ValueError(f"Review changes in the OSM extract {name}")
    data = json.loads(raw)["elements"]
    nodes = {row["id"]: ((row["lon"] + 97.74)*96200, (30.2747-row["lat"])*110980)
             for row in data if row["type"] == "node"}
    return data, nodes


def lower_alleys():
    data, nodes = source("towers.json")
    paths = {w["id"]: [nodes[n] for n in w["nodes"]] for w in data
             if w["type"] == "way" and w["id"] in south and south[w["id"]] == w["version"]}
    if paths.keys() != south.keys():
        raise ValueError("Review missing or updated lower Congress alley lines")
    # Upper slabs already cover the segment from Ninth northwards. The
    # eastern way continues between the two hotels to Sixth.
    west = paths[37783070] + paths[818448575][1:] + paths[818448574][1:3]
    east = paths[818449052][3:-3]
    lines = {"nw": west, "sw": paths[37783068], "ne": east[3:], "se": east[:4], "hotel": paths[818449052][:4]}

    # Pinned node order runs south through Scarbrough and north past the lofts.
    lines["westFifth"] = paths[818437865][2:6]
    lines["eastFifth"] = paths[1505491833]
    lines["westFourth"] = paths[818437865][5:11]
    lines["eastFourth"] = paths[240456366] + paths[818449053][1:] + paths[1505491832][1:]
    lines["fourthLot"] = paths[1195551464]

    lines["westThird"] = paths[818437865][10:]
    lines["eastThird"] = paths[240456362]

    # Clip to the City walls except in the covered passage at 816 Congress.
    # The measured centreline bends east inside the old roof perimeter.
    c, s = math.cos(.306), math.sin(.306)
    passage = sh.Polygon([(c*u-s*v, s*u+c*v) for u, v in
                          [(-106.6, 468), (-101.1, 468), (-101.1, 508.4), (-106.6, 508.4)]])
    world = json.loads((root / "public/data/world.json").read_bytes())
    blocks = {"548286", "624367", "610792", "554736", "osm-328631279", "733229", "655370", "508060", "588848", "697547", "613259", "651841", "548940", "569077",
              "505100", "503010", "699591", "569132"}
    walls = sh.union_all([sh.Polygon(b["p"]) for b in world["buildings"] if b["id"] in blocks])
    walls = walls.difference(passage)
    # Tuck the apron 20 cm under each road edge, including shifted widths
    # at Ninth. Keeping concrete out of the junction prevents flashes on slopes.
    crossings = []
    streets = {f"{side} {n}TH ST" for side in "EW" for n in (7, 8, 9)}
    for r in world["roads"]:
        if r.get("name") not in streets or r.get("foot") or r.get("bridge") is not None:
            continue
        width = 15 if "9TH" in r["name"] else r["w"]
        crossings.append(sh.LineString(r["p"]).buffer(width/2 - .2, cap_style="flat"))
    # The fitted north curb at the west alley is 3.6 m north of the
    # nominal strip. Carry the slab 20 cm below it across the entry.
    crossings.append(sh.Polygon([(c*u-s*v, s*u+c*v) for u,v in
                      [(-110,665.37), (-102,665.43), (-102,676), (-110,676)]]))
    # Actual east curb edges at the north and south alley mouths.
    for a, b in [(667.32, 684.35), (778.1, 792.55)]:
        crossings.append(sh.Polygon([(c*u-s*v, s*u+c*v) for u,v in
                          [(31,a), (40,a+.12), (40,b+.06), (31,b)]]))
    for left, right, v in [(-111,-101,789.2), (-111,-101,883.2), (29,39,886.3)]:
        inner = 783 if v < 800 else 892
        crossings.append(sh.Polygon([(c*u-s*v, s*u+c*v) for u,v in
                          [(left,v), (right,v), (right,inner), (left,inner)]]))
    def band(l, r, start, end):
        return sh.Polygon([(c*u-s*v, s*u+c*v) for u,v in
                           [(l,start), (r,start), (r,end), (l,end)]])
    crossings.extend([band(-112,-100,890,901.97), band(29,40,890,901.39),
                      band(-112,-100,991.5,1004), band(29,40,994.88,1004)])
    crossings.extend([band(-114,-100,1000,1009.62), band(29,40,1000,1007.48),
                      band(-114,-100,1102.15,1117),band(-47.15,-37.2,1071,1085)])
    apron = sh.union_all(crossings)
    mask = apron.union(walls)
    slabs = {}
    for k, path in lines.items():
        strip = sh.LineString(path).buffer(2.66, cap_style="flat", join_style="bevel")
        if k in ("westFifth", "eastFifth"):
            # The centreline buffer leaves strips of lawn against the
            # walls. Fill between the buildings behind each curb ramp.
            l,r = (-111,-101.8) if k == "westFifth" else (29.8,37.65)
            strip = strip.union(sh.Polygon([(c*u-s*v, s*u+c*v) for u,v in
                               [(l,794.2), (r,794.2), (r,881), (l,881)]]))
        if k == "eastThird":
            # This alley stops under the canopy, well before Third.
            strip = band(29.15, 46, 1007.3, 1064.6)
            strip = strip.difference(band(42, 46.2, 1047, 1065))
            strip = strip.union(band(41.81,45.3,1061.5,1064.52))
            strip = strip.union(band(78.6,90,1055.9,1064.45))
        if k == "westThird":
            strip = strip.union(band(-113.8,-103.87,1009.52,1041.15))
            strip = strip.union(band(-112.4,-104.02,1041,1102.4))
            strip = strip.intersection(band(-115,-101,1009.5,1102.4))
        if k == "eastFourth":
            strip = strip.union(band(31.08,37.52,902.3,992))
        if k == "westFourth":
            strip = strip.union(band(-111.23,-101.88,903,990))
        if k == "fourthLot":
            # Continue the asphalt under the lot edge and the lowered
            # Congress driveway. Keep it below the separate walk slab.
            strip = strip.union(band(-104.12,-53.4,960.01,990.11))
            strip = strip.union(band(-53.6,-46.45,966.43,972.37))
            strip = strip.difference(band(-111.23,-104.12,960,991))
        if k == "nw":
            # Fill the recessed floor to the inside of both passage walls.
            strip = strip.union(passage)
        # The east City rings include upper projections. The slab meets
        # the recessed ground walls in fifthEastPlan.ts instead.
        slabs[k] = strip.difference(apron if k == "eastFifth" else mask)
    # OSM parking and spur aisles. Continue to the walk and seat
    # the exposed edges just beneath the two rear returns.
    lots = [sh.Polygon(paths[key]) for key in (231123164,1317862963,1317862964)]
    lots.extend(sh.LineString(paths[k]).buffer(2.94,cap_style="flat")
                for k in (1195535134,1195535135,1195535136))
    lots.extend([band(-104.44,-62,1040.67,1069.48),band(-104.55,-55,1069.3,1097.65),band(-55.8,-46.71,1074.05,1082.04)])
    slabs["thirdLot"] = sh.union_all(lots).difference(mask).difference(slabs["westThird"])
    # Narrow graded reveal at the joint of the two separate Colorado
    # parcels. Extend just below both walls so the lawn cannot show through.
    slabs["coloradoJoint"] = band(-159.6,-110.22,953.08,954.02)
    slabs["lobbyCorner"] = band(-158.42,-149.65,1089.7,1096.98)
    return slabs, apron


def extract():
    data, nodes = source("north.json")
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
    def mesh(g, step=4):
        indices, vertices = [], {}
        a, b, c, d = g.bounds
        for i in range(math.floor(a/step), math.ceil(c/step)):
            for j in range(math.floor(b/step), math.ceil(d/step)):
                patch = sh.clip_by_rect(g, step*i, step*j, step*(i+1), step*(j+1))
                if patch.is_empty:
                    continue
                for tri in sh.get_parts(sh.constrained_delaunay_triangles(patch)):
                    p, q, r = [(round(x*100), round(z*100)) for x, z in list(tri.exterior.coords)[:-1]]
                    cross = (q[0]-p[0])*(r[1]-p[1])-(r[0]-p[0])*(q[1]-p[1])
                    if cross:
                        for point in ((p,q,r) if cross<0 else (p,r,q)):
                            indices.append(vertices.setdefault(point,len(vertices)))
        return dict(p=list(vertices), i=indices)

    meshes = {k: mesh(g) for k,g in groups.items()}
    alleys, apron = lower_alleys()
    for k, g in alleys.items():
        slab = mesh(g, 2)
        # Blend from 6 to 56 mm over the first 1.5 m. Do the road distance
        # calculation offline against the same polygon used to clip the mesh.
        slab["p"] = [(x, z, round(6 + 50*min(1, apron.distance(sh.Point(x/100, z/100))/1.5)))
                     for x, z in slab["p"]]
        meshes[k] = slab
    return meshes


if __name__ == "__main__":
    (root / "src/data/serviceLanes.json").write_text(json.dumps(extract(), separators=(",", ":"))+"\n")
