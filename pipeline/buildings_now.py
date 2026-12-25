"""Bring the building register up to December 2026 and give plain blocks their roofs.

public/data/world.json keeps the City's 2023 outlines with one height each.
This writes src/data/buildingsNow.json beside it:

  gone  outlines with nothing on them in the City's early 2025 survey, or
        demolished since then by a City permit
  new   buildings put up after the register, with their outlines
  rows  roof levels (t), pitched wings (r) and towers above wings (u), in the
        form of src/data/uptown.json, for every building that no other module
        draws and for those whose earlier fit had lost a part

Roofs come from the pinned 2017 USGS flight, and only where the City's 2025
height agrees with it, so nothing rebuilt since is drawn from the old scan.
The three working files are not in the repository:

  --cover   GeoJSON of the City's PlanimetricsSurvey_1 for 2025, layer 1,
            with FEATURE, SOURCE, ELEVATION and MAX_HEIGHT
  --osm     buildings from OpenStreetMap (Overpass "out geom") for their kinds
  --points  bench/roof-tops.ts, the roofs as the game has them

    python pipeline/buildings_now.py --cover cover25.json --osm buildings.json --points roof-points.json --grid grid.npz
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
import shapely as sh
from affine import Affine
from rasterio import features
from scipy import ndimage as nd
from shapely import affinity
from shapely.geometry import Polygon, box

import uptown
from city_scan import base, cell, empty, lake, root, scan
from east_avenue import dem

left, north, right, south = -3150, -2150, 2500, 3450
uptown.left, uptown.north = left, north

# Still standing in 2025, or handled by a module of its own.
KEEP = {"531637", "502069", "718615", "596899"}
# Demolished after the City's flight of early 2025.
SINCE = {
    "549502",  # 812 West 11th Street, permit closed September 2026
}
# Put up in place of an outline, or the outline has changed: the City's 2025 one.
REDRAWN = ["591884", "657487", "548704"]
# pipeline/buildings-now.json holds what was read off photographs and the
# aerial by hand: outlines and levels of the new towers in metres above the
# street, the ids other modules draw (own), and the older fits that had lost a
# part (refit).


def grid(path):
    """Highest return in each half metre for ground, trees and buildings."""
    if not Path(path).exists():
        rows, cols = int((south - north) / cell), int((right - left) / cell)
        planes = {k: np.full((rows, cols), empty, dtype=np.int16) for k in (2, 5, 6)}
        sources = json.loads((root / "pipeline/sources.json").read_bytes())
        for name, row in (sources["files"] | sources["surveyFiles"]).items():
            if name.endswith(".laz"):
                scan(root / "raw" / name, row, (left, north, cols, rows), planes)
        np.savez_compressed(path, **{f"c{k}": v for k, v in planes.items()})
    g = np.load(path)
    return {k: np.where(g[f"c{k}"] > empty, g[f"c{k}"] * 0.01 + base - lake, np.nan).astype(np.float32) for k in (2, 6)}


def metres(ring):
    return [((x + 97.74) * 96200, (30.2747 - z) * 110980) for x, z in ring]


def outlines(path):
    for f in json.loads(Path(path).read_bytes()):
        if f["properties"]["FEATURE"] != "Structure":
            continue
        g = f["geometry"]
        for p in [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]:
            shape = Polygon(metres(p[0]), [metres(h) for h in p[1:]]).buffer(0)
            if shape.area > 12:
                yield shape, f["properties"]


def names_by(paths):
    for path in paths:
        for e in json.loads(Path(path).read_bytes())["elements"]:
            if e["type"] == "way" and len(e.get("geometry", [])) > 3:
                yield Polygon(metres([(q["lon"], q["lat"]) for q in e["geometry"]])).buffer(0), e.get("tags", {}), f"w{e['id']}"


def mapped(paths):
    for path in paths:
        for e in json.loads(Path(path).read_bytes())["elements"]:
            parts = [e] if e["type"] == "way" else [m for m in e.get("members", []) if m.get("role") == "outer"]
            for part in parts:
                if len(part.get("geometry", [])) > 3:
                    yield Polygon(metres([(q["lon"], q["lat"]) for q in part["geometry"]])).buffer(0), e.get("tags", {})


KINDS = ["", "house", "flats", "office", "store", "garage", "church", "hall", "shed", "hotel"]


def kind(tags):
    """The kind of building OpenStreetMap names, or none."""
    b, a = tags.get("building", ""), tags.get("amenity", "")
    if a == "parking" or b in ("parking", "garages"):
        return 5
    if a == "place_of_worship" or b in ("church", "chapel", "cathedral"):
        return 6
    if tags.get("tourism") in ("hotel", "motel") or b == "hotel":
        return 9
    if b in ("house", "detached", "residential") or tags.get("tourism") == "guest_house":
        return 1
    if b in ("apartments", "dormitory", "terrace"):
        return 2
    if b in ("university", "college", "school", "library") or a in ("school", "college", "library", "theatre", "community_centre"):
        return 7
    if b in ("retail", "supermarket", "commercial") or "shop" in tags or a in ("restaurant", "bar", "cafe", "fast_food", "pub", "nightclub"):
        return 4
    if b in ("office", "government", "public") or "office" in tags:
        return 3
    if b in ("shed", "garage", "roof", "service", "warehouse", "industrial"):
        return 8
    return 0


def raster(rings, shape, x, z):
    """Highest of the given (top, ring or None) over the sample's cells."""
    out = np.full(x.shape, -np.inf)
    for top, ring in rings:
        mask = sh.contains_xy(shape if ring is None else Polygon(ring).buffer(0), x, z)
        out[mask] = np.maximum(out[mask], top if np.isscalar(top) else top[mask])
    return out


def slopes(wing, x, z):
    X, Z, l, w, a, eave, ridge, gables = wing
    u = (x - X) * math.cos(a) + (z - Z) * math.sin(a)
    v = -(x - X) * math.sin(a) + (z - Z) * math.cos(a)
    side = np.clip(1 - np.abs(v) / max(w, 0.1), 0, 1)
    for bit, end in ((1, u + l), (2, l - u)):
        if not gables & bit:
            side = np.minimum(side, np.clip(end / max(w, 0.1), 0, 1))
    return eave + (ridge - eave) * side


def pitched(row, outline, x, z):
    """The surface src/uptownPlan.ts and src/uptown.ts make of a row of wings."""
    wings = row["r"]
    size = max(w[2] * w[3] for w in wings)
    wall = max(row["y"] + 2.3, min(w[5] for w in wings if w[2] * w[3] > size * 0.3))
    rings = [(wall, None)]
    for w in wings:
        ring = [
            (w[0] + u * math.cos(w[4]) - v * math.sin(w[4]), w[1] + u * math.sin(w[4]) + v * math.cos(w[4]))
            for u, v in ((-w[2], -w[3]), (-w[2], w[3]), (w[2], w[3]), (w[2], -w[3]))
        ]
        if w[6] > wall + 0.3:
            rings.append((slopes(w, x, z), ring))
    return raster(rings, outline, x, z)


def turrets(outline, sample, model, angle):
    """Flat parts standing clear above fitted wings, as levels of their own."""
    x, z, inside, _, full, _ = sample
    zones, n = nd.label(nd.binary_opening(inside & (full - model > 2.6), iterations=3))
    rows = []
    for t in range(1, n + 1):
        zone = zones == t
        if zone.sum() * cell**2 < 26:
            continue
        from affine import Affine
        from rasterio import features

        ring = max(
            (
                Polygon(s["coordinates"][0])
                for s, _ in features.shapes(
                    zone.astype(np.uint8), mask=zone, transform=Affine(cell, 0, x[0, 0] - cell / 2, 0, cell, z[0, 0] - cell / 2)
                )
            ),
            key=lambda p: p.area,
        )
        own = uptown.square(sh.affinity.rotate(ring, -angle, origin=outline.centroid, use_radians=True), 1.4)
        own = sh.affinity.rotate(own, angle, origin=outline.centroid, use_radians=True).intersection(outline)
        pieces = uptown.polygons(own)
        if not pieces:
            continue
        own = max(pieces, key=lambda p: p.area).simplify(0.3)
        part = (x, z, sh.contains_xy(own, x, z), *sample[3:])
        for top, inner in uptown.levels(own, part, angle):
            rows.append([top, inner or [[round(a, 2), round(b, 2)] for a, b in own.exterior.coords[:-1]]])
    return rows


def halves(shape):
    """A shape without its holes: cut in two through each one."""
    for part in uptown.polygons(shape):
        if not part.interiors:
            yield part
            continue
        a, b, c, d = part.bounds
        x = Polygon(part.interiors[0]).centroid.x
        yield from halves(part.intersection(box(a - 1, b - 1, x, d + 1)))
        yield from halves(part.intersection(box(x, b - 1, c + 1, d + 1)))


def courts(outline, sample, angle):
    """Flat levels as uptown.levels has them, but with courtyards left open and
    roofs that stop short of the outer wall left there."""
    x, z, inside, _, full, _ = sample
    values = full[inside]
    count, edges = np.histogram(values, np.arange(np.floor(values.min()) - 1, values.max() + 2, 0.5))
    count = np.convolve(count, [0.5, 1, 0.5], "same")
    peaks = []
    for i in np.argsort(-count):
        if count[i] < max(60, 0.02 * inside.sum()):
            break
        if all(abs(edges[i] + 0.25 - p) > 2.2 for p in peaks):
            peaks.append(edges[i] + 0.25)
    peaks = np.array(sorted(peaks) or [float(np.median(values))])
    label = nd.median_filter(np.abs(full[..., None] - peaks).argmin(-1), 9)
    pivot = outline.centroid
    turn = lambda shape, by: affinity.rotate(shape, by, origin=pivot, use_radians=True)
    local = turn(outline, -angle)
    outside = box(*local.buffer(20).bounds).difference(local)
    first = inside & (label == 0)
    rows = [[float(np.median(full[first])) if first.any() else float(peaks[0]), None]]
    grid = Affine(cell, 0, x[0, 0] - cell / 2, 0, cell, z[0, 0] - cell / 2)
    for k in range(1, len(peaks)):
        zones, n = nd.label(nd.binary_opening(inside & (label >= k), iterations=2))
        for t in range(1, n + 1):
            zone = zones == t
            own = zone & (label == k)
            if zone.sum() * cell**2 < 22 or own.sum() * cell**2 < 12:
                continue
            shapes = [s["coordinates"] for s, _ in features.shapes(zone.astype(np.uint8), mask=zone, transform=grid)]
            edge, *holes = max(shapes, key=lambda c: Polygon(c[0]).area)
            ring = uptown.square(turn(Polygon(edge), -angle))
            for hole in holes:
                if Polygon(hole).area > 25:
                    ring = ring.difference(uptown.square(turn(Polygon(hole), -angle)))
            ring = ring.union(outside).buffer(0.6, join_style=2).buffer(-0.6, join_style=2).intersection(local)
            for part in halves(ring):
                rows.append([float(np.median(full[own])), list(turn(part.simplify(0.25), angle).exterior.coords)[:-1]])
    return rows


def tidy(levels, outline):
    """Outlines that do not cross themselves, without spikes, slivers or specks."""
    least = max(20, 0.006 * outline.area)
    whole = sh.set_precision(outline, 0.01).buffer(0)
    fine = min(0.9, max(0.45, math.sqrt(outline.area) / 110))
    out = []
    for h, ring in levels:
        if ring is None:
            out.append([h, None])
            continue
        shape = sh.make_valid(Polygon(ring)).buffer(-0.7, join_style="mitre").buffer(0.7, join_style="mitre")
        shape = sh.intersection(sh.union_all(uptown.polygons(sh.make_valid(shape))), whole, grid_size=0.01).simplify(fine)
        for part in getattr(shape, "geoms", [shape]):
            if part.geom_type != "Polygon" or part.area < least:
                continue
            points = [[round(a, 1), round(b, 1)] for a, b in part.exterior.coords[:-1]]
            points = [p for i, p in enumerate(points) if p != points[i - 1]]
            if len(points) > 2 and Polygon(points).is_valid:
                out.append([h, points])
    return out


def fewer(levels, outline, spare=0.12):
    """Leave out the steps that change the roof's mean height by a few centimetres."""
    levels = [[h, ring, Polygon(ring) if ring else outline] for h, ring in levels]
    while len(levels) > 1:
        costs = []
        for i, (h, ring, shape) in enumerate(levels):
            if ring is None:
                continue
            seen = shape.difference(sh.unary_union([q for k, _, q in levels if k > h]))
            below = [k for k, _, q in levels if k < h and q.contains(seen.representative_point())] if seen.area > 1 else [h]
            costs.append((seen.area * (h - max(below, default=h - 9)) / outline.area, i))
        if not costs or min(costs)[0] > spare:
            break
        del levels[min(costs)[1]]
    return [[h, ring] for h, ring, _ in levels]


def fit(outline, sample, y):
    """The simplest of flat levels, wings, and wings with towers that suits the scan."""
    x, z, inside, _, full, _ = sample
    angle = uptown.heading(outline)
    worst = lambda model: float(np.minimum(np.abs(model - full)[inside], 40).mean())
    price = lambda flat: worst(raster(flat, outline, x, z)) + 0.02 * len(flat)
    corners = lambda flat: sum(len(ring) for _, ring in flat if ring)
    flat = min((read(outline, sample, angle) for read in (uptown.levels, courts)), key=lambda flat: price(flat) + 0.002 * corners(flat))
    best = ({"t": flat}, price(flat))
    dz, dx = np.gradient(nd.uniform_filter(full, 5), cell)
    slope = np.hypot(dx, dz)
    inner = nd.binary_erosion(inside, iterations=3)
    steep = ((slope > 0.16) & (slope < 1.7) & inner).sum() / max(1, inner.sum())
    if steep > 0.3:
        wings = uptown.ridges(outline, sample, angle)
        if wings and max(w[6] - w[5] for w in wings) > 0.7:
            row = {"y": y, "r": [uptown.lifted(w, y) for w in wings]}
            model = pitched(row, outline, x, z)
            score = worst(model) + 0.03 * len(wings) - (0.25 if steep > 0.45 else 0)
            if score < best[1]:
                best = ({"r": row["r"]}, score)
            if (towers := turrets(outline, sample, model, angle)):
                tall = np.maximum(model, raster(towers, Polygon(), x, z))
                score = worst(tall) + 0.03 * (len(wings) + len(towers)) - (0.25 if steep > 0.45 else 0)
                if score < best[1] - 0.1:
                    best = ({"r": row["r"], "u": towers}, score)
    return best


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--cover", required=True)
    parser.add_argument("--osm", required=True, nargs="+")
    parser.add_argument("--points", required=True)
    parser.add_argument("--grid", required=True)
    args = parser.parse_args()
    world = json.loads((root / "public/data/world.json").read_bytes())
    planes, grade = grid(args.grid), dem(world)
    points = json.loads(Path(args.points).read_bytes())
    city = list(outlines(args.cover))
    lookup = sh.STRtree([s for s, _ in city])
    names = list(mapped(args.osm))
    known = sh.STRtree([s for s, _ in names])
    edge = Polygon(world["boundary"]).buffer(60)
    seen = Polygon(world["boundary"]).buffer(400)
    hand = json.loads((root / "pipeline/buildings-now.json").read_bytes())
    gone, rows, distant, notes = [], {}, {}, []
    redrawn = dict(hand["outlines"])
    for b in world["buildings"]:
        if len(b["p"]) < 3 or b.get("landmark") or b["id"] not in points:
            continue
        outline = Polygon(b["p"]).buffer(0)
        if not seen.intersects(outline):
            continue
        far = not edge.intersects(outline)
        if outline.geom_type != "Polygon":
            outline = max(outline.geoms, key=lambda p: p.area)
        over = [city[i] for i in lookup.query(outline, "intersects")]
        cover = sh.union_all([s for s, _ in over]).intersection(outline).area / outline.area if over else 0
        key = b["id"]
        if key in redrawn:
            continue
        if key in REDRAWN:
            ring = max((s.intersection(outline.buffer(0.6)) for s, _ in over), key=lambda s: s.area)
            ring = max(uptown.polygons(ring), key=lambda p: p.area).simplify(0.2)
            redrawn[key] = [[round(x, 2), round(z, 2)] for x, z in ring.exterior.coords[:-1]]
            outline = ring
        elif not far and key not in KEEP and outline.area > 18 and (cover < 0.45 or key in SINCE) or key in hand["gone"]:
            gone.append(key)
            continue
        how = points[key]["how"]
        if key in hand["own"] or how not in ("plain", "plan") or key in hand["rows"] or outline.area < 25:
            continue
        a, c, d, e = outline.bounds
        middle = grade((a + d) / 2, (c + e) / 2)
        y = round(middle, 2)
        sample = uptown.observed(outline, planes, middle)
        mine = [p for s, p in over if s.intersection(outline).area > 0.25 * min(s.area, outline.area)]
        now = max(((p["ELEVATION"] or 0) * 0.3048 - lake for p in mine), default=None)
        same = False
        if sample is not None and sample[5] > 0.55 and now:
            peak = float(np.nanpercentile(sample[3], 98))
            same = abs(now - peak) < max(4, 0.2 * (peak - middle))
        if key in hand["low"]:
            same = True
        if far and not (how == "plain" and same and abs(float(np.median(sample[4][sample[2]])) - middle - b["h"]) > 4):
            continue
        if far:
            # Only seen from a distance: one height, put right where it is far off.
            distant[key] = round(float(np.median(sample[4][sample[2]])) - middle, 1)
            continue
        if how == "plan":
            # Only where the module's own fit has gone wrong, and only its kit's rows.
            if not same or key not in hand["refit"]:
                continue
        row = {"y": y}
        if same:
            made, off = fit(outline, sample, y)
            row |= made
            if how == "plan":
                notes.append((key, round(off, 2)))
        elif how == "plain" and sample is not None and sample[5] > 0.55:
            notes.append((key, "changed since 2017?", round(outline.area), round(b["h"], 1), now and round(now - middle, 1)))
        for part in ("t", "u"):
            if part in row:
                row[part] = tidy(row[part], outline)
        if "t" in row:
            row["t"] = fewer(row["t"], outline)
        if "r" not in row and not row.get("t"):
            row["t"] = [[round(y + b["h"], 2), None]]
        near = [t for s, t in (names[i] for i in known.query(outline, "intersects")) if s.intersection(outline).area > 0.4 * max(s.area, outline.area)]
        if near:
            if k := kind(near[0]):
                row["k"] = k
            floors = near[0].get("building:levels", "")
            if floors.isdigit() and 0 < int(floors) < 60:
                row["f"] = int(floors)
        rows[key] = row
    for row in rows.values():
        for part in ("t", "u"):
            row[part] = [[round(h, 1), ring and [[round(a, 1) + 0.0, round(b, 1) + 0.0] for a, b in ring]] for h, ring in row.get(part, [])]
            if not row[part]:
                del row[part]
        if "r" in row:
            row["r"] = [[*(round(v, 1) for v in w[:4]), round(w[4], 3), *(round(v, 1) for v in w[5:7]), w[7]] for w in row["r"]]
    street = lambda ring: round(grade(*[sum(sorted(v)[k] for k in (0, -1)) / 2 for v in zip(*ring)]), 2)
    outline = {b["id"]: b["p"] for b in world["buildings"]} | redrawn | {n["id"]: n["p"] for n in hand["new"]}
    for key, row in hand["rows"].items():
        y = street(outline[key])
        rows[key] = {**row, "y": y, "t": [[round(y + h, 2), ring] for h, ring in row["t"]]}
    # No roof may cut through a garage that can be driven: raise what lies over one.
    for site in json.loads((root / "src/data/parkingSites.json").read_text()):
        key = site.get("building", site["id"])
        if key not in rows or "t" not in rows[key]:
            continue
        x, z, dx, dz, half = (site[k] for k in ("x", "z", "dx", "dz", "width"))
        n = math.hypot(dx, dz)
        dx, dz, half, long = dx / n, dz / n, half / 2, site["length"]
        bay = Polygon([(x + s * half * dz + v * dx, z - s * half * dx + v * dz) for s, v in ((-1, 0), (1, 0), (1, long), (-1, long))])
        top = round(site["base"] + site["rise"] * site["levels"] + 0.13, 1)
        shape = [(h, Polygon(ring or outline[key]).buffer(0)) for h, ring in rows[key]["t"]]
        for level, (h, ring) in zip(rows[key]["t"], shape):
            above = sh.unary_union([q for k, q in shape if k > h])
            if h < top and ring.intersection(bay).difference(above).area > 5:
                notes.append((key, "raised over its garage", level[0], top))
                level[0] = top
    new = list(hand["new"])
    for key, x, z, h in hand["small"]:
        shape = city[min(lookup.query(sh.Point(x, z).buffer(12), "intersects"), key=lambda i: city[i][0].centroid.distance(sh.Point(x, z)))][0]
        ring = [[round(a, 2), round(b, 2)] for a, b in shape.simplify(0.25).exterior.coords[:-1]]
        new.append({"id": key, "p": ring, "h": h})
        rows[key] = {"y": street(ring), "t": [[round(street(ring) + h, 2), None]]}
    ways = {i: s for s, t, i in names_by(args.osm)}
    for key, way in hand["mapped"]:
        ring = [[round(a, 2), round(b, 2)] for a, b in ways[way].simplify(0.15).exterior.coords[:-1]]
        y = street(ring)
        sample = uptown.observed(Polygon(ring), planes, y)
        top = round(float(np.median(sample[4][sample[2]])), 2) if sample else y + 8
        new.append({"id": key, "p": ring, "h": round(top - y, 2)})
        rows[key] = {"y": y, "t": [[top, None]]}
        notes.append((key, "from the flight", round(top - y, 1), "cover", sample and round(sample[5], 2)))
    assert not redrawn.keys() - rows.keys(), redrawn.keys() - rows.keys()
    out = {"gone": sorted(gone), "outlines": redrawn, "new": new, "rows": rows, "far": distant}
    path = root / "src/data/buildingsNow.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(len(gone), "gone,", len(new), "new,", len(rows), "rows,", path.stat().st_size, "bytes")
    for n in notes:
        print(" ", *n)


if __name__ == "__main__":
    main()
