"""Fit the Long Center, Palmer Events Center, their garage and Butler Park.

Run from the repository root with the pipeline environment:

    python pipeline/long_center.py

Reads USGS 2017 TX Central B1 tiles 3097424d4 and 3097433c3 (both verified
against pipeline/sources.json), the tracked world database and an Overpass
extract of OpenStreetMap ways around the site (raw/long-center-osm.json,
fetched once with --fetch). Writes src/data/longCenter.json.

Heights are NAVD88 metres minus the game lake reference 130.42039489746094.
x increases east and z south in the game's metre frame. The fitted shapes
describe the 2017 flight; later changes on the site are not captured.
"""

import base64
import hashlib
import json
import sys
from pathlib import Path

import laspy
import numpy as np
import shapely as sh
from pyproj import Transformer
from scipy.ndimage import binary_opening, distance_transform_edt, median_filter
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import unary_union
from skimage import measure

root = Path(__file__).resolve().parents[1]
lake = 130.42039489746094
x0, z0, nx, nz = -1470, 1290, 700, 580
tiles = ["3097424d4.laz", "3097433c3.laz"]
osm_file = root / "raw/long-center-osm.json"
bbox = (30.2540, -97.7590, 30.2660, -97.7450)
LC, PALMER, GARAGE = "1329477", "27978", "1329594"


def to_game(lon, lat):
    return (lon + 97.74) * 96200, (30.2747 - lat) * 110980


def fetch_osm():
    import requests

    query = (
        "[out:json][timeout:120];(way(%f,%f,%f,%f);relation(%f,%f,%f,%f);"
        "node(%f,%f,%f,%f)[name];);out body geom;" % (bbox * 3)
    )
    r = requests.post(
        "https://overpass.kumi.systems/api/interpreter",
        data={"data": query},
        headers={"User-Agent": "hordes-atx-map-build"},
        timeout=180,
    )
    r.raise_for_status()
    osm_file.parent.mkdir(parents=True, exist_ok=True)
    osm_file.write_bytes(r.content)


def rasters():
    catalog = json.loads((root / "pipeline/sources.json").read_bytes())["surveyFiles"]
    roof = np.full((nz, nx), -np.inf)
    top = np.full((nz, nx), -np.inf)
    gsum = np.zeros((nz, nx))
    gcnt = np.zeros((nz, nx))
    for name in tiles:
        tile = root / "raw" / name
        with tile.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != catalog[name]["sha256"]:
                raise ValueError("Unexpected lidar tile " + name)
        with laspy.open(tile) as las:
            horiz, vert = las.header.parse_crs().sub_crs_list
            if horiz.to_epsg() != 6343 or "NAVD88" not in vert.name:
                raise ValueError("Unexpected horizontal or vertical datum")
            geographic = Transformer.from_crs(horiz, 6318, always_xy=True)
            for p in las.chunk_iterator(2_000_000):
                c = np.asarray(p.classification)
                lon, lat = geographic.transform(np.asarray(p.x), np.asarray(p.y))
                X, Z = to_game(lon, lat)
                i = np.floor(Z - z0).astype(int)
                j = np.floor(X - x0).astype(int)
                ok = (np.asarray(p.withheld) == 0) & (i >= 0) & (i < nz) & (j >= 0) & (j < nx)
                ok &= ~np.isin(c, [7, 18])
                y = np.asarray(p.z) - lake
                m = ok & (c == 6)
                np.maximum.at(roof, (i[m], j[m]), y[m])
                np.maximum.at(top, (i[ok], j[ok]), y[ok])
                m = ok & (c == 2)
                np.add.at(gsum, (i[m], j[m]), y[m])
                np.add.at(gcnt, (i[m], j[m]), 1)
    ground = np.where(gcnt > 0, gsum / np.maximum(gcnt, 1), np.nan)
    holes = ~np.isfinite(ground)
    filled = ground[tuple(distance_transform_edt(holes, return_distances=False, return_indices=True))]
    roof[~np.isfinite(roof)] = np.nan
    top[~np.isfinite(top)] = np.nan
    return filled, holes, roof, top


def polygon(mask, simplify=0.6, minimum=12):
    padded = np.pad(mask.astype(float), 1)
    parts = []
    for c in measure.find_contours(padded, 0.5):
        pts = [(x0 + cc - 0.5, z0 + rr - 0.5) for rr, cc in c]
        if len(pts) > 3:
            p = Polygon(pts).buffer(0)
            if p.area > minimum:
                parts.append(p)
    return unary_union(parts).simplify(simplify) if parts else None


def ring_points(g):
    if g is None or g.is_empty:
        return []
    geoms = list(g.geoms) if hasattr(g, "geoms") else [g]
    out = []
    for p in geoms:
        if p.geom_type != "Polygon" or p.area < 12:
            continue
        coords = list(p.exterior.coords)[:-1]
        if not p.exterior.is_ccw:
            coords.reverse()
        out.append([[round(x, 2), round(z, 2)] for x, z in coords])
    return out


def band(roof, lo, hi, within=None, opening=1):
    mask = np.isfinite(roof) & (roof >= lo) & (roof < hi)
    if opening:
        mask = binary_opening(mask, iterations=opening)
    p = polygon(mask)
    if p is not None and within is not None:
        p = p.intersection(within)
    values = roof[mask]
    return p, float(np.median(values)) if values.size else None


def lsq_circle(P):
    A = np.c_[2 * P[:, 0], 2 * P[:, 1], np.ones(len(P))]
    sol = np.linalg.lstsq(A, P[:, 0] ** 2 + P[:, 1] ** 2, rcond=None)[0]
    return sol[0], sol[1], float(np.sqrt(sol[2] + sol[0] ** 2 + sol[1] ** 2))


def circle_fit(top, building):
    # Trace both edges of the free-standing north-east arc (bearings -10 to
    # 107 degrees, where nothing else stands at canopy height) and fit a
    # circle to each. Start from the OSM ring centre and iterate.
    cx, cz = to_game(-97.75102, 30.26035)
    for _ in range(6):
        inner, outer, tops = [], [], []
        for brg in np.arange(-8, 105, 1.0):
            b = np.radians(brg)
            on = []
            for rr in np.arange(34, 52, 0.25):
                x, z = cx + rr * np.sin(b), cz - rr * np.cos(b)
                v = top[int(z - z0), int(x - x0)]
                if 18.8 < v < 21.4:
                    on.append((rr, v))
            if len(on) > 8:
                r0, r1 = on[0][0], on[-1][0]
                inner.append((cx + r0 * np.sin(b), cz - r0 * np.cos(b)))
                outer.append((cx + r1 * np.sin(b), cz - r1 * np.cos(b)))
                tops.extend(v for _, v in on)
        ix, iz, ri = lsq_circle(np.array(inner))
        ox, oz, ro = lsq_circle(np.array(outer))
        cx, cz = (ix + ox) / 2, (iz + oz) / 2
    # Metre cells keep any return, widening a thin slab by most of a cell per side.
    return {
        "cx": round(float(cx), 2),
        "cz": round(float(cz), 2),
        "inner": round(ri + 0.75, 2),
        "outer": round(ro - 0.75, 2),
        "top": round(float(np.median(tops)), 2),
    }


def heights(filled, box, step=1):
    a, b, c, d = box
    patch = median_filter(filled, size=3)[b - z0 : d - z0 + 1 : step, a - x0 : c - x0 + 1 : step]
    cm = np.round(patch * 100).astype("<i2")
    return {
        "x": a,
        "z": b,
        "step": step,
        "cols": patch.shape[1],
        "rows": patch.shape[0],
        "cm": base64.b64encode(cm.tobytes()).decode(),
    }


def main():
    if "--fetch" in sys.argv or not osm_file.exists():
        fetch_osm()
    world = json.loads((root / "public/data/world.json").read_bytes())
    B = {b["id"]: b for b in world["buildings"]}
    filled, holes, roof, top = rasters()

    ring = circle_fit(top, B[LC])
    disk = Point(ring["cx"], ring["cz"]).buffer(ring["inner"] + 0.3, 128)
    # Ground is visible under the canopy. Meter-wide raster cells
    # containing the beam also reach just inside the disk. Treat that
    # arc as overhead structure only, between the two lobby returns.
    a = np.radians(np.linspace(-7.5, 104.5, 48))
    arc = Polygon([(ring["cx"], ring["cz"]), *zip(
        ring["cx"] + 48 * np.sin(a), ring["cz"] - 48 * np.cos(a))])
    site = Polygon(B[LC]["p"]).buffer(6)
    out = {"ring": ring}
    terrace = [
        filled[int(z - z0), int(x - x0)]
        for x in range(int(ring["cx"] - 40), int(ring["cx"] + 40))
        for z in range(int(ring["cz"] - 40), int(ring["cz"] + 40))
        if np.hypot(x - ring["cx"], z - ring["cz"]) < ring["inner"] - 3 and not np.isfinite(roof[int(z - z0), int(x - x0)])
    ]
    out["terrace"] = round(float(np.median(terrace)), 2)

    lc = {}
    for name, lo, hi, clip in [
        ("fly", 35.3, 40, site),
        ("hall", 30.5, 35.3, site),
        ("wing", 24, 30.5, site),
        ("lobby", 17.2, 24, disk.difference(arc)),
        ("annex", 10.4, 17.2, site.difference(disk)),
    ]:
        p, h = band(roof, lo, hi, clip)
        lc[name] = {"top": round(h, 2), "p": ring_points(p)}
    # The ring is overhead structure. The old inner disk clipped two
    # lower service roofs, while extending it all around would enclose
    # the terrace. Stop behind the two lobby returns at the hall front.
    front = LineString([(-1074, 1565.3), (-1034, 1609.7)])
    rear = sh.affinity.scale(front, 5, 5).buffer(160, single_sided=True)
    annex = unary_union([Polygon(a) for a in lc["annex"]["p"]])
    service = Polygon(B[LC]["p"]).intersection(rear).difference(annex.buffer(-0.15, join_style="mitre"))
    dock, _ = band(roof, 21.2, 24, service, 1)
    # Restrict heights to each roof instead of taking a citywide band median.
    rows, cols = np.indices(roof.shape)
    for name, part, low, high in [("service", service, 17.2, 21.2), ("dock", dock, 21.2, 24)]:
        samples = roof[sh.contains_xy(part, cols + x0 + 0.5, rows + z0 + 0.5)]
        height = np.median(samples[(samples >= low) & (samples < high)])
        lc[name] = {"top": round(float(height), 2), "p": ring_points(part.simplify(0.12))}
    out["longCenter"] = lc

    pb = Polygon(B[PALMER]["p"])
    center = Point(pb.centroid.x, pb.centroid.y)
    flat = np.isfinite(roof) & (roof > 20.8) & (roof < 22.7)
    labels = measure.label(binary_opening(flat, iterations=2))
    lab = labels[int(center.y - z0), int(center.x - x0)]
    inner = polygon(labels == lab, simplify=1.0)
    # The high edge follows the recess, with asymmetric slopes to the
    # four corners. Measure the skin separately from the lower membrane.
    row, col = np.indices(roof.shape)
    mask = sh.contains_xy(pb.difference(inner.buffer(0.65)), col + x0 + 0.5, row + z0 + 0.5)
    mask &= (roof > 12) & (roof < 30)
    filled_skin = roof[tuple(distance_transform_edt(~mask, return_distances=False, return_indices=True))]
    # A two-metre sample grid with a one-cell border. Quantization
    # contributes at most 4 cm. Store unsigned decimetre fractions.
    x, z, east, south = np.floor(pb.bounds).astype(int)
    surface = median_filter(filled_skin, size=3)[z-z0-2:south-z0+5:2, x-x0-2:east-x0+5:2]
    samples = np.rint((surface - 12) / 0.08).astype(np.uint8)
    eave = [roof[int(z - z0), int(x - x0)] for x, z in list(pb.buffer(-1.5).exterior.coords) if np.isfinite(roof[int(z - z0), int(x - x0)])]
    out["palmer"] = {
        "center": ring_points(inner)[0],
        "skin": dict(x=x.item()-1.5, z=z.item()-1.5, step=2, cols=surface.shape[1], rows=surface.shape[0],
                     samples=base64.b64encode(samples.tobytes()).decode()),
        "flat": round(float(np.median(roof[labels == lab])), 2),
        "rim": round(float(np.max(samples)*0.08 + 12), 2),
        "eave": round(float(np.median(eave)), 2),
    }

    gb = Polygon(B[GARAGE]["p"])
    deck, deck_top = band(roof, 16.8, 20.6, gb.buffer(1))
    towers, tower_top = band(roof, 21.6, 26, gb.buffer(1), opening=0)
    out["garage"] = {"deck": round(deck_top, 2), "towers": ring_points(towers), "towerTop": round(tower_top, 2)}

    # Ground: the terrace, its retaining walls and the north lawn at 1 m.
    out["ground"] = heights(filled, (-1125, 1500, -990, 1665))

    osm = json.loads(osm_file.read_bytes())["elements"]
    paths, ponds, fountains = [], [], []
    for e in osm:
        t = e.get("tags", {})
        g = e.get("geometry")
        if not g:
            continue
        pts = [to_game(p["lon"], p["lat"]) for p in g]
        if not any(-1460 < x < -985 and 1300 < z < 1690 for x, z in pts):
            continue
        if t.get("highway") in ("footway", "path", "pedestrian") and t.get("area") != "yes":
            if t.get("name", "").startswith("Ann & Roy Butler"):
                continue
            paths.append({"w": 3.0 if t.get("surface") == "concrete" else 2.4, "p": [[round(x, 2), round(z, 2)] for x, z in pts]})
        elif t.get("natural") == "water" and t.get("water") == "pond":
            ponds.append([[round(x, 2), round(z, 2)] for x, z in pts[:-1]])
        elif t.get("amenity") == "fountain":
            fountains.append([[round(x, 2), round(z, 2)] for x, z in pts[:-1]])
    out["paths"] = paths
    out["ponds"] = ponds
    out["fountains"] = fountains
    # Pond surfaces sit at the lowest bank sample around each outline.
    out["pondLevels"] = [
        round(float(min(filled[int(z - z0), int(x - x0)] for x, z in Polygon(p).buffer(1.5).exterior.coords)), 2)
        for p in ponds
    ]
    hill = osm_hill(osm)
    out["hill"] = hill
    (root / "src/data/longCenter.json").write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(json.dumps({k: v for k, v in out.items() if k not in ("ground", "paths")}, indent=1)[:3000])
    print("paths", len(paths), "ground", out["ground"]["cols"], "x", out["ground"]["rows"])


def osm_hill(osm):
    for e in osm:
        if e.get("tags", {}).get("name") == "Doug Sahm Hill" and e["type"] == "node":
            x, z = to_game(e["lon"], e["lat"])
            return {"x": round(x, 2), "z": round(z, 2)}


if __name__ == "__main__":
    main()
