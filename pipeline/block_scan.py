"""Index every primary footprint by street enclosure and compare road grades.

Use the same eleven pinned 3DEP tiles and projection as city_scan.py.
Keep incomplete rings, grade-separated crossings and coverage gaps visible.
"""
import argparse
import csv
import io
import json
import math
import subprocess
from collections import defaultdict

import numpy as np
import shapely as sh
from jacinto_inventory import jacinto
from guadalupe_inventory import guadalupe
from nueces_inventory import nueces
from rio_inventory import rio
from city_scan import base, cell, empty, lake, root, surfaces


def assignment(world):
    shapes = [sh.Polygon(b["p"]) for b in world["buildings"]]
    roads = {i: sh.LineString(r["p"]) for i, r in enumerate(world["roads"])
             if not r.get("foot") and "bridge" not in r}
    cells = list(sh.get_parts(sh.polygonize(sh.get_parts(sh.union_all(list(roads.values()))))))
    cells.sort(key=lambda p: (p.centroid.y, p.centroid.x))
    blocks = sh.STRtree(cells)
    links = sh.STRtree(list(roads.values()))
    ids = list(roads)
    members = defaultdict(list)
    for b, shape in zip(world["buildings"], shapes):
        # Assign once, including concave outlines and buildings at the edge
        # of the exported street graph. Never turn a nearest edge into a block.
        anchor = shape.representative_point()
        hits = blocks.query(anchor, predicate="within")
        if len(hits):
            key = int(hits.min())
        else:
            candidates = links.query_nearest(anchor)
            key = -1 - ids[int(candidates.min())]
        members[key].append(b["id"])
    scope = sh.Polygon(world["boundary"])
    play = {b["id"] for b, p in zip(world["buildings"], shapes) if p.intersects(scope)}
    paired = {row["building_id"] for row in csv.DictReader((root / "docs/flight.csv").read_text().splitlines())
              if row["mesh_medae"]}
    investigated = {"527903", "588427", "654878", "566651", "697223", "677777",
                    "612995", "716578", "590770", "512794", "465188", "657311",
                    "613254", "654648", "675955", "676151", "653216", "569034",
                    "626371", "507924", "570316", "527540", "654017", "726444",
                    "732706", "734968",
                    "463431", "528939", "612472", "733321", "570947", "550157",
                    "527469", "528250", "624210", "530183", "699336", "623539", "675735", "593096",
                    "osm-55932516", "osm-231125471", "osm-1032979883", "718665", "652515", "612572",
                    "548575", "505265", "734453", "593966", "698845", "488208", "615189",
                    "622577", "720433", "526399", "613025", "593895", "626468",
                    "465443", "466471", "464701", "591121", "700443", "733184",
                    "733229", "655370", "508060", "588848", "697547", "613259", "651841",
                    "528638", "594752", "548940", "633923", "466764", "569077",
                    "503010", "505100", "569132", "699591", "622486", "653992", "527480", "589044", "462758", "507616", "504193", "549930", "677863", "715379", "655110", "548286", "624367", "570352", "610792", "593735", "554736", "osm-328631279"}
    investigated.update({
        "525659", "530392", "550197", "571037", "675979", "696587", "717130",
        "719137", "502652", "697943", "463982", "503402", "570544", "590321",
        "591340", "612248", "718789", "732956", "484179", "506710", "570361",
        "571499", "594417", "677592", "697151",
    })
    investigated.update(jacinto)
    investigated.update(guadalupe)
    investigated.update(nueces)
    investigated.update({"484770", "655319", "592634", "485552", "675400", "623370", "548475", "570153", "714028", "653380", "653657"})
    investigated.update({"569514", "503625", "624295", "698772", "714503", "501857", "533823", "512961", "677493", "502986", "512859", "663096"})
    investigated.update({"507397", "696422", "485447", "733119", "696653", "548422", "734783", "654890", "549899", "507407", "613590", "697018", "549823", "622909", "548389", "675644", "653305"})
    investigated.update({"466199", "656609", "614091", "677960", "733650", "554703", "675864", "623983", "486149", "567170", "611644", "623281"})
    investigated.update({"718092", "1328995", "525784", "714215"})
    investigated.update(rio)
    investigated.update({"502964", "674970", "568435", "591686", "528401", "485237"})
    investigated.update({"507697", "551727", "569734", "588672", "592609", "593943",
                         "653326", "655063", "661156", "676753", "718140", "732931"})
    investigated.update({"506126", "590374", "622559", "677951", "734780"})
    investigated.update({"486760", "502450", "506281", "507823", "551856", "552344", "588678",
                         "614706", "624005", "654672", "656262", "699100", "700214"})
    investigated.update({"462804", "507295", "507730", "508033", "529730", "550196",
                         "550488", "568182", "568565", "596897", "696837", "699893"})
    investigated.update({"567624", "589406", "590676", "657123", "700362", "732323"})
    investigated.update({"465780", "547879", "611501", "732497"})
    investigated.update({"490474", "597128", "651650", "683590"})
    yield ["area", "play", "backdrop", "street_segments", "boundaries", "building_ids", "roof_compared_ids", "review"]
    for key, items in sorted(members.items(), key=lambda pair: (not play.intersection(pair[1]), pair[0] < 0, abs(pair[0]))):
        if key >= 0:
            ring = cells[key].boundary
            # A small tolerance accounts for rounding at newly noded intersections.
            edge = ring.buffer(0.01)
            sides = sorted(ids[j] for j in links.query(ring)
                           if roads[ids[j]].intersection(edge).length > 0.5)
            label = f"block-{key:04d}"
        else:
            sides = [-key - 1]
            label = f"open-{sides[0]:04d}"
        names = sorted({world["roads"][i]["name"] for i in sides})
        n = len(play.intersection(items))
        reviewed = investigated.intersection(items)
        state = "open"
        if reviewed:
            state = "exteriors modeled - review open" if len(reviewed) == len(items) else "partial - review open"
        if label == "block-0187":
            state = "four modeled and one retired - review open"
        if label == "block-0218":
            state = "eleven roofs compared and one shed estimated - review open"
        if label == "block-0223":
            state = "six roofs compared - review open"
        if label == "block-0238":
            state = "eleven roofs compared - review open"
        if label == "block-0234":
            state = "eleven roofs compared - sparse rear store and renovation open"
        if label == "block-0251":
            state = "fifteen roofs compared - two unobserved outbuildings open"
        if label == "block-0266":
            state = "nine roofs compared - two outbuildings and 704 under trees open"
        if label == "block-0283":
            state = "four roofs compared - patio partitions estimated"
        yield [label, n, len(items)-n, " ".join(map(str, sides)), " / ".join(names),
               " ".join(sorted(items)), " ".join(sorted(paired.intersection(items))), state]


def survey(world, terrain):
    x0, z0, grid = terrain
    ground = grid[2]
    def observed(x, z):
        col, row = (x-x0)/cell, (z-z0)/cell
        i, j = math.floor(col), math.floor(row)
        if i < 3 or j < 3 or i+3 >= ground.shape[1] or j+3 >= ground.shape[0]:
            return None
        window = ground[j-3:j+4, i-3:i+4]
        distance = (np.arange(i-3, i+4)+0.5-col)**2 + (np.arange(j-3, j+4)[:, None]+0.5-row)**2
        hits = window[(window != empty) & (distance <= (1.25 / cell)**2)]
        return np.median(hits)*0.01 + base - lake if len(hits) >= 4 else None

    samples = {}
    for i, road in enumerate(world["roads"]):
        line = sh.LineString(road["p"])
        n = max(1, math.ceil(line.length / 5))
        samples[i] = [list(line.interpolate(j/n, normalized=True).coords[0]) for j in range(n+1)]
    script = """
import {readFileSync} from 'node:fs'
import {City} from './src/city.ts'
const city=new City(JSON.parse(readFileSync('public/data/world.json')))
const rows=JSON.parse(readFileSync(0))
console.log(JSON.stringify(rows.map(points=>points.map(([x,z])=>city.ground(x,z)))))
"""
    heights = json.loads(subprocess.check_output(
        ["node", "--import", "tsx", "--input-type=module", "-e", script], cwd=root,
        input=json.dumps(list(samples.values())).encode()))
    yield ["segment", "street", "kind", "x_start", "z_start", "x_end", "z_end", "game_start_m",
           "game_end_m", "ground_start_m", "ground_end_m", "samples", "paired", "median_abs_m", "p90_abs_m",
           "max_abs_m", "worst_x", "worst_z"]
    for i, points in samples.items():
        r, h = world["roads"][i], heights[i]
        deck = "bridge" in r
        values = [None if deck else observed(*p) for p in points]
        pairs = [(abs(h[j]-v), j) for j, v in enumerate(values) if v is not None]
        def fmt(v):
            return "" if v is None else round(float(v), 3)
        stats = [""]*5
        if pairs:
            err, j = max(pairs)
            stats = [fmt(t) for t in [*np.percentile([e for e, _ in pairs], [50, 90]), err, *points[j]]]
        yield [i, r.get("name", ""), "deck" if deck else "path" if r.get("foot") else "street",
               *points[0], *points[-1], fmt(h[0]), fmt(h[-1]), fmt(values[0]), fmt(values[-1]),
               len(points), len(pairs), *stats]


def report(name, rows, check):
    out = io.StringIO()
    csv.writer(out, lineterminator="\n").writerows(rows)
    path = root / "docs" / name
    if check:
        if out.getvalue() != path.read_text():
            raise ValueError(f"Rerun block_scan.py to review {name}")
    else:
        path.write_text(out.getvalue())


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    world = json.loads((root / "public/data/world.json").read_bytes())
    report("blocks.csv", assignment(world), args.check)
    report("grades.csv", survey(world, surfaces(world)), args.check)
