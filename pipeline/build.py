"""Bake deterministic, metre-space gameplay data (from the project root)."""

from pathlib import Path
from brazos_pair import additions
import json
import shapely as sh
from shapely.ops import substring
import numpy as np
import rasterio
from rasterio.enums import Resampling
from rasterio.windows import from_bounds
from scipy.ndimage import gaussian_filter

root = Path(__file__).resolve().parents[1]
cache = root / "raw"
out = root / "public/data"
out.mkdir(exist_ok=True, parents=True)
bounds = [
    [-1250, -1560],
    [-760, -1510],
    [610, -1390],
    [1430, -1250],
    [1230, -830],
    [960, -200],
    [745, 520],
    [322, 1790],
    [461, 2750],
    [452, 2960],
    [28, 2760],
    # Continue along South Congress past Elizabeth to the Monroe intersection.
    [-554, 2128],
    [-876, 3060],
    [-1130, 2977],
    [-821, 1970],
    [-825, 1810],
    [-990, 1840],
    [-1820, 1560],
    [-1668, 1129],
    [-1430, 485],
    [-1045, -455],
    [-1040, -715],
    [-1110, -890],
    [-1270, -1120],
    [-1285, -1370],
]
play = sh.Polygon(bounds)
buffer = play.buffer(180)
frame = sh.box(-2500, -2400, 2500, 3350)
sh.prepare(play)
sh.prepare(buffer)


def lon(x):
    return x / 96200 - 97.74


def lat(z):
    return 30.2747 - z / 110980


def xy(points):
    return (points + [97.74, -30.2747]) * [96200, -110980]


def world(geo):
    return sh.transform(sh.geometry.shape(geo), xy)


def coords(line, precision=1):
    return np.round(sh.get_coordinates(line), precision).tolist()


def ring(poly, margin=0.25):
    return coords(sh.set_precision(poly.simplify(margin), 0.01).exterior, 2)[:-1]


def parts(geom, kind):
    for a in sh.get_parts(geom):
        if isinstance(a, kind) and not a.is_empty:
            yield a


def features(layer):
    ids = set(json.loads((cache / f"{layer}-ids.geojson").read_bytes())["objectIds"])
    for f in sorted(cache.glob(layer + "-[0-9]*.geojson")):
        for item in json.loads(f.read_bytes())["features"]:
            record = item["properties"]
            key = record["OBJECTID"]
            if key in ids:
                ids.remove(key)
                yield record, world(item["geometry"])
    if ids:
        raise ValueError(f"{layer} missing {len(ids)} rows")


lake = next(
    g for k, g in features("lakes") if k["NAME"] == "Lady Bird Lake"
).intersection(frame)
water = [ring(p, 0.45) for p in parts(lake, sh.Polygon)]
sh.prepare(lake)


def terrain(links):
    step = 10
    rows, cols = 576, 501
    with rasterio.open(cache / "dem.tif") as d:
        w = from_bounds(lon(-2505), lat(3355), lon(2505), lat(-2405), d.transform)
        dem = d.read(
            1, window=w, out_shape=(rows, cols), resampling=Resampling.bilinear
        )
    x, z = np.meshgrid(np.arange(cols) * step - 2500, np.arange(rows) * step - 2400)
    # The survey leaves islets out of the lake. Two by the railway bridge are
    # narrower than three posts of this grid and would come out as zigzag strips,
    # in water that `water` above has whole. Keep those under it.
    bed = sh.union_all([sh.Polygon(p.exterior, [r for r in p.interiors if sh.Polygon(r).area > 1000])
                        for p in parts(lake, sh.Polygon)])
    # The frame ends on the outer columns, and what is on an outline is not in it.
    wet = sh.contains_xy(bed, np.clip(x, -2499.9, 2499.9), z)
    heights = gaussian_filter(dem - float(np.median(dem[wet])), sigma=0.65)
    heights = np.where(wet, -1.6, np.maximum(0.3, heights))
    # The DEM omits decks. Feather their landings into the street grade.
    # Keep the channel open below each bridge and the lake surface at datum.
    for r in links:
        if "bridge" not in r or r["bridge"] < 5:
            continue
        level = r["bridge"]
        line = sh.LineString(r["p"])
        x0, z0, x1, z1 = line.bounds
        pad = 103 if r.get("name") == "S CONGRESS AVE" else 48
        local = (x > x0 - pad) & (x < x1 + pad) & (z > z0 - pad) & (z < z1 + pad)
        xx = x[local]
        zz = z[local]
        h = heights[local]
        side = sh.distance(line, sh.points(xx, zz))
        mask = np.clip((r["w"] / 2 + 17 - side) / 8, 0, 1)
        h -= mask * np.maximum(0, h - level)
        for a, b in [r["p"][0], r["p"][-1]]:
            if sh.contains_xy(lake, a, b):
                continue
            distance = np.hypot(xx - a, zz - b)
            if r.get("name") == "S CONGRESS AVE":
                # Transition over the full downhill approach. A short radial
                # blend creates a false dip at the first dry intersection.
                start, end = np.array(r["p"][-2:])
                ux, uz = (end - start) / np.linalg.norm(end - start)
                run = (xx - a) * ux + (zz - b) * uz
                offset = abs((xx - a) * uz - (zz - b) * ux)
                target = level - 0.053 * np.maximum(run - 12, 0)
                f = np.clip((35 - offset) / 16, 0, 1) * np.clip((101 - run) / 15, 0, 1)
                f *= np.clip((run + 24) / 12, 0, 1)
                h += np.where(wet[local], 0, np.maximum(target - h, 0) * f)
                continue
            else:
                f = np.clip((42 - distance) / 26, 0, 1)
            f[wet[local]] = 0
            h += (level - h) * f
        heights[local] = h
    # On steep banks a 10 m DEM triangle can hide even the railings of
    # the 3.5 m trail. Cut a shelf beneath each mapped Boardwalk segment.
    # Include every grid corner supporting the walking surface. Preserve
    # underwater samples, and taper into the hillside beyond that shelf.
    for r in links:
        if r.get("name") != "Boardwalk Trail" or "bridge" not in r:
            continue
        line = sh.LineString(r["p"])
        x0, z0, x1, z1 = line.bounds
        local = (x > x0 - 32) & (x < x1 + 32) & (z > z0 - 32) & (z < z1 + 32)
        side = sh.distance(line, sh.points(x[local], z[local]))
        clearance = r["bridge"] - 0.12 + np.maximum(0, side - 16) * 1.1
        heights[local] = np.minimum(heights[local], clearance)
    # At the open-air Capitol rotunda, the 10 m DEM conflates the
    # sunken courtyard and its rim. Preserve a level plaza around the
    # opening. The visible lower floor has its own geometry in extension.ts.
    radial = np.hypot(x - 10.06, z + 132.18)
    heights += np.maximum(37.2 - heights, 0) * np.clip((30 - radial) / 8, 0, 1)
    return dict(
        x=-2500,
        z=-2400,
        step=step,
        rows=rows,
        cols=cols,
        heights=(np.rint(heights * 10).astype(int) / 10).ravel().tolist(),
    )


def roads():
    widths = {
        1: 13,
        2: 16,
        4: 16,
        5: 13,
        6: 9,
        8: 11,
        9: 7,
        10: 6,
        11: 4,
        12: 4,
        14: 4,
        15: 6,
        16: 6,
    }
    known = {
        "CONGRESS AVE": 20,
        "S CONGRESS AVE": 19,
        "S 1ST ST": 18,
        "N LAMAR BLVD": 19,
        "S LAMAR BLVD": 19,
    }
    for k, g in features("streets"):
        if (
            not k["BUILT_STATUS"]
            or k["ROAD_CLASS"] in (13, 17)
            or not buffer.intersects(g)
        ):
            continue
        name = k["FULL_STREET_NAME"]
        for line in parts(g.intersection(buffer), sh.LineString):
            if line.length < 1:
                continue
            r = dict(
                p=coords(line.simplify(0.2)),
                w=known.get(name, widths.get(k["ROAD_CLASS"], 8)),
                name=name,
            )
            if line.intersection(lake).length > 20:
                # Trim long approach segments before assigning a constant deck.
                # End the elevated part at the dry 13 m contour. The last
                # 95 m descend to Barton Springs on the DEM, not a flat deck.
                if name == "S CONGRESS AVE":
                    landing = line.length - 95
                    yield dict(r, p=coords(substring(line, landing, line.length)))
                    r.update(p=coords(substring(line, 0, landing)))
                if name == "E RIVERSIDE DR":
                    yield dict(r, p=coords(substring(line, 0, 399)))
                    yield dict(r, p=coords(substring(line, 528, line.length)))
                    r.update(p=coords(substring(line, 399, 528)))
                if name == "S 1ST ST":
                    yield dict(r, p=coords(substring(line, 254, line.length)))
                    r.update(p=coords(substring(line, 0, 254)))
                r["bridge"] = (
                    13.1
                    if "CONGRESS" in name
                    else 10
                    if "35" in name
                    else 8.5
                    if name in ("S 1ST ST", "E RIVERSIDE DR")
                    else 8
                )
            yield r
    for k, g in features("trails"):
        if k["PHASE_SIMPLE"] != "EXISTING" or not buffer.intersects(g):
            continue
        name = k["SYSTEM_NAME"]
        for line in parts(g.intersection(buffer), sh.LineString):
            if line.length < 1:
                continue
            r = dict(p=coords(line.simplify(0.2)), w=3.5, name=name, foot=True)
            if k["OBJECTID"] == 1065:
                r.update(name="Pfluger Bridge", bridge=7.8, w=8)
            elif name == "Boardwalk Trail":
                r["bridge"] = 2
            elif line.intersection(lake).length > 5:
                r["bridge"] = 2
            yield r


def sidewalks():
    for k, g in features("sidewalks"):
        if k["PEDESTRIAN_FACILITY_TYPE"] not in (
            "EXISTING_SIDEWALK",
            "DRIVEWAY",
        ) or not play.intersects(g):
            continue
        for line in parts(g, sh.LineString):
            if line.length > 0.5:
                yield dict(
                    p=coords(line.simplify(0.2)),
                    w=round(max(1.25, float(k["WIDTH_SIDEWALK"] or 5) * 0.3048), 1),
                )


def trees():
    for row in json.loads((cache / "trees.json").read_bytes()):
        x, z = xy(np.array(row["geometry"]["coordinates"]))
        if sh.contains_xy(buffer, x, z):
            yield [round(x, 1), round(z, 1)]


def parks():
    for row in json.loads((cache / "parks.json").read_bytes())["features"]:
        for g in parts(world(row["geometry"]).intersection(buffer), sh.Polygon):
            if g.area > 40:
                yield ring(g, 0.5)


def creeks():
    for k, g in features("creeks"):
        if k["STREAM_NAME"] in ("SHOAL CREEK", "WALLER CREEK"):
            for line in parts(g.intersection(buffer), sh.LineString):
                yield coords(line.simplify(0.5))


hero = {
    533822: ("capitol", 302.6),
    720180: ("ut", 307),
    529634: ("bullock", None),
    677681: ("jail", None),
    568150: ("garage", None),
    1329200: ("block185", 594),
    593735: ("frost", 516),
    548904: ("sixth", 875),
    124279: ("independent", 690),
    504193: ("austonian", 683),
}
updates = {
    1195809570: 312.42,
    1120921408: 216,
    55932534: 205.74,
    328631279: 195.072,
    1124723253: 200.558,
    55932516: 156.362,
}


def towers():
    osm = json.loads((cache / "towers.json").read_bytes())["elements"]
    nodes = {e["id"]: (e["lon"], e["lat"]) for e in osm if e["type"] == "node"}
    for e in osm:
        if e["type"] == "way" and e["id"] in updates:
            yield e["id"], sh.Polygon(xy(np.array([nodes[n] for n in e["nodes"]])))


def buildings():
    revisions = json.loads((root / "pipeline/sources.json").read_text())["towerUpdates"]
    replacement = []
    for i, g in towers():
        replacement.append(g)
        b = dict(id="osm-" + str(i), p=ring(g), h=updates[i])
        if i == 1195809570:
            b["landmark"] = "waterline"
        yield b
    new = sh.union_all(replacement)
    sh.prepare(new)
    for k, geom in features("buildings"):
        oid = k["OBJECTID"]
        if not frame.intersects(geom):
            continue
        landmark, ft = hero.get(oid, (None, None))
        h = round((ft or k["MAX_HEIGHT"] or 0) * 0.3048, 2)
        if str(oid) in revisions:
            h = revisions[str(oid)]["heightM"]
        for i, g in enumerate(parts(geom, sh.Polygon)):
            if not g.is_valid:
                g = g.buffer(0)
            if (g.area < 5 and not play.intersects(g)) or (
                h < 30 and not buffer.intersects(g)
            ):
                continue
            if new.intersects(g) and g.intersection(new).area > 0.1 * g.area:
                continue
            b = dict(
                id=str(oid) if isinstance(geom, sh.Polygon) else f"{oid}-{i}",
                p=ring(g),
                h=h if 1.8 <= h < 400 else 4,
            )
            if landmark:
                b["landmark"] = landmark
            if len(b["p"]) >= 3:
                yield b


if __name__ == "__main__":
    links = list(roads())
    city = dict(boundary=bounds, water=water, terrain=terrain(links), roads=links)
    for f in (creeks, trees, parks, buildings, sidewalks):
        city[f.__name__] = list(f())
        print(f.__name__, len(city[f.__name__]), flush=True)
    city["buildings"].extend(additions(cache, city["buildings"]))
    # West Third Street on its bridge over North Lamar, 5 m north of the street
    # file, and the two walks in the dip: 2017 USGS returns and OpenStreetMap of
    # December 2026. See docs/lamar-underpass.md.
    ends = {(-1444.0, 629.3): [-1441.4, 624.1], (-1470.8, 616.7): [-1469.5, 611.0]}
    for r in city["roads"]:
        r["p"] = [ends.get(tuple(p), p) for p in r["p"]]
    moved = json.loads((root / "pipeline/lamar-walks.json").read_bytes())
    for r in city["sidewalks"]:
        r["p"] = next((new for old, new in moved if old == [list(p) for p in r["p"]]), r["p"])
    (out / "world.json").write_text(
        json.dumps(city, separators=(",", ":"), allow_nan=False) + "\n"
    )
