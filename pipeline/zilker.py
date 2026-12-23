"""Build the Zilker extension: ground, shore, pavement, trees and buildings.

    python pipeline/zilker_fetch.py      the City, OpenStreetMap and USGS files
    python pipeline/zilker_scan.py       one metre grids of the 2017 lidar
    python pipeline/zilker.py            public/data/zilker.bin

Everything is in the game's metres, x east and z south, heights above the lake.
The binary is one gzip stream: the length of a JSON header, the header, then
the arrays it lists. docs/zilker.md describes the place and the measured errors.
"""

import argparse
import gzip
import json
import struct
from pathlib import Path

import numpy as np
import shapely as sh
from PIL import Image, ImageDraw
from scipy.ndimage import (binary_dilation, binary_erosion, distance_transform_edt, gaussian_filter,
                           map_coordinates, maximum_filter, median_filter)
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import linemerge, unary_union

from zilker_scan import NX, NZ, X0, X1, Z0, Z1

root = Path(__file__).resolve().parents[1]
cache = root / "raw/zilker"
STEP, UNIT = 2.5, 0.02
GX, GZ = -3720, -320
COLS, ROWS = 861, 841
TEX = dict(x=-3560, z=130, step=1.25, cols=1524, rows=1320)
LAKE = 0.064

# Where the new ground takes over from the first map's ten metre terrain. The
# line follows the middle of the lake and then runs just outside the old edge.
SEAM = Polygon([(-2500, 575), (-2300, 685), (-2100, 780), (-1900, 850), (-1700, 925), (-1606, 930),
                (-1682, 1129), (-1832, 1560), (-1835, 1790), (-2500, 1790)])
# The new edge of play, from the old one at Lamar round the park and back
# along the north shore, which is filled in from the lake's own outline.
SOUTH = [(-1820, 1560), (-1882, 1536), (-1960, 1512), (-2050, 1474), (-2128, 1416), (-2210, 1330), (-2290, 1262),
         (-2352, 1196), (-2412, 1140), (-2440, 1128), (-2520, 1148), (-2640, 1190), (-2760, 1216), (-2838, 1206),
         (-2850, 1168), (-2930, 1150), (-3060, 1150), (-3150, 1140), (-3196, 1090), (-3300, 1092), (-3440, 1066),
         (-3530, 1000), (-3560, 860), (-3535, 775), (-3440, 672), (-3360, 575), (-3290, 520), (-3205, 440),
         (-3158, 350), (-3118, 262), (-3090, 175), (-3085, 95)]

# South of the edge of play by Lamar, where the houses are near enough to be
# seen between: the streets there have kerbs and lines too.
SOUTHEAST = sh.box(-2060, 1500, -1800, 1780)

local = lambda lon, lat: ((lon + 97.74) * 96200, (30.2747 - lat) * 110980)


def rings(geometry):
    if geometry is None:
        return []
    parts = [geometry["coordinates"]] if geometry["type"] == "Polygon" else geometry["coordinates"]
    out = []
    for part in parts:
        shell, *holes = [[local(*p[:2]) for p in ring] for ring in part]
        if len(shell) > 3:
            out.append(Polygon(shell, holes).buffer(0))
    return out


def layer(name):
    for f in json.loads((cache / (name + ".geojson")).read_bytes())["features"]:
        yield f["properties"], f["geometry"]


def streets():
    nodes, ways = {}, {}
    for i in range(4):
        for e in json.loads((cache / f"osm-{i}.json").read_bytes())["elements"]:
            if e["type"] == "node":
                nodes[e["id"]] = local(e["lon"], e["lat"])
            elif e["type"] == "way":
                ways[e["id"]] = e
    for w in ways.values():
        p = [nodes[n] for n in w["nodes"] if n in nodes]
        if len(p) > 1:
            yield w.get("tags", {}), p


def fill(grid, known):
    """Carry a grid across its gaps, smoothly, from the nearest known values."""
    levels = [(np.where(known, grid, 0).astype("f8"), known.astype("f8"))]
    while min(levels[-1][0].shape) > 2:
        v, w = levels[-1]
        h, k = (v.shape[0] + 1) // 2 * 2, (v.shape[1] + 1) // 2 * 2
        v, w = (np.pad(a, ((0, h - a.shape[0]), (0, k - a.shape[1]))) for a in (v * w if len(levels) > 1 else v, w))
        s = w.reshape(h // 2, 2, k // 2, 2).sum((1, 3))
        t = v.reshape(h // 2, 2, k // 2, 2).sum((1, 3)) / np.maximum(s, 1e-9)
        levels.append((t, np.minimum(s, 1)))
    up = levels[-1][0]
    for v, w in reversed(levels[:-1]):
        z, x = np.indices(v.shape)
        rough = map_coordinates(up, [(z - 0.5) / 2, (x - 0.5) / 2], order=1, mode="nearest")
        value = v if v is levels[0][0] else v
        up = value * w + rough * (1 - w) if v is not levels[0][0] else np.where(known, grid, rough)
    return up


def raster(polygons, x, z, step, cols, rows, over=2):
    im = Image.new("L", (cols * over, rows * over))
    d = ImageDraw.Draw(im)
    for p in polygons:
        for q in getattr(p, "geoms", [p]):
            if q.is_empty or q.geom_type != "Polygon":
                continue
            to = lambda ring: [((a - x) / step * over, (b - z) / step * over) for a, b in ring.coords]
            if q.interiors:
                x0, z0, x1, z1 = q.bounds
                box = (int((x0 - x) / step * over) - 2, int((z0 - z) / step * over) - 2)
                size = (int((x1 - x0) / step * over) + 5, int((z1 - z0) / step * over) + 5)
                part = Image.new("L", size)
                e = ImageDraw.Draw(part)
                move = lambda ring: [(a - box[0], b - box[1]) for a, b in to(ring)]
                e.polygon(move(q.exterior), fill=1)
                for h in q.interiors:
                    e.polygon(move(h), fill=0)
                im.paste(1, box, part.point(lambda v: v * 255))
            else:
                d.polygon(to(q.exterior), fill=1)
    return np.asarray(im) > 0


def sample(grid, x, z):
    z, x = np.broadcast_arrays(np.atleast_1d(z), np.atleast_1d(x))
    return map_coordinates(grid, [z - Z0 - 0.5, x - X0 - 0.5], order=1, mode="nearest")


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--preview", type=Path)
    a.add_argument("--quick", action="store_true", help="keep the trees found last time")
    a = a.parse_args()
    scan = np.load(cache / "scan.npz")
    world = json.loads((root / "public/data/world.json").read_bytes())
    terrain = world["terrain"]
    old = np.array(terrain["heights"]).reshape(terrain["rows"], terrain["cols"])

    def first(x, z):
        """The first map's terrain, held level past its edge."""
        return map_coordinates(old, [(np.asarray(z) + 2400) / 10, (np.asarray(x) + 2500) / 10], order=1, mode="nearest")

    # ---- Ground ----
    known = scan["count"] > 0
    bare = scan["ground"]
    # A stray low or high return under dense leaves is not a hole or a mound.
    level = fill(bare, known)
    calm = median_filter(level, 5)
    known &= np.abs(level - calm) < 0.9
    level = fill(bare, known)
    np.save(cache / "ground.npy", level.astype("f4"))

    # ---- The lake ----
    lake = unary_union([p for _, g in layer("lakes") for p in rings(g)])
    west = lake.intersection(sh.box(-3900, -500, -2490, 1790))
    before = Polygon(world["water"][0])
    water = unary_union([before, west]).buffer(0)
    water = max(getattr(water, "geoms", [water]), key=lambda p: p.area)
    kept = {tuple(p) for p in world["water"][0]}
    ring = [p for p in water.exterior.coords[:-1]]
    slim = list(LineString([p for p in ring + ring[:1]]).simplify(0.35).coords)[:-1]
    keep = set(slim)
    outline = [[round(x, 2), round(z, 2)] for x, z in ring if (x, z) in kept or (x, z) in keep or x > -2380]
    # The same start and direction as before, so that what is placed along the
    # old shore stays where it was.
    was = [list(p) for p in world["water"][0]]
    if Polygon(outline).exterior.is_ccw != Polygon(was).exterior.is_ccw:
        outline.reverse()
    start = next(outline.index(p) for p in was if p in outline)
    outline = outline[start:] + outline[:start]
    water = Polygon(outline, [h.coords for h in water.interiors])
    assert water.is_valid
    print("lake outline", len(world["water"][0]), "->", len(outline))

    gx = GX + np.arange(COLS) * STEP
    gz = GZ + np.arange(ROWS) * STEP
    XX, ZZ = np.meshgrid(gx, gz)
    smooth = gaussian_filter(level, 0.9)
    ground = sample(smooth, XX, ZZ)
    # Bed the shore: a hand's breadth of bank inside the outline, then down.
    over = 4
    wet = raster([Polygon(water.exterior)], GX - STEP / 2, GZ - STEP / 2, STEP, COLS, ROWS, over)
    out = distance_transform_edt(~wet) * STEP / over
    into = distance_transform_edt(wet) * STEP / over
    pick = lambda g: g[over // 2::over, over // 2::over]
    out, into = pick(out), pick(into)
    ground = np.where(into > 0, np.minimum(ground, 0.45 - 0.42 * into) - 0, np.maximum(ground, 0.16 + 0.05 * np.minimum(out, 4)))
    ground = np.where(into > 0, np.maximum(ground, -2.4), ground)

    # ---- The seam ----
    inside = raster([SEAM], -3720, -320, 10, 216, 210, 4)[2::4, 2::4]
    cx = -3720 + 10 * np.arange(216) + 5
    inside |= np.broadcast_to(cx < -2500, inside.shape)
    # Distance to the nearest square that still belongs to the first map.
    fine = np.repeat(np.repeat(inside, 4, 0), 4, 1)
    edge = np.zeros((ROWS, COLS), bool)
    edge[: fine.shape[0], : fine.shape[1]] = fine[:ROWS, :COLS]
    edge[-1] = edge[-2]
    corner = edge.copy()
    corner[1:] &= edge[:-1]
    corner[:, 1:] &= edge[:, :-1]
    corner[1:, 1:] &= edge[:-1, :-1]
    # Nothing joins at the outer rim of the sheet, but the first map goes on
    # south of its last row.
    rim = np.pad(corner, 1, mode="edge")
    rim[-1, 1:-1] &= gx < -2500
    away = distance_transform_edt(rim)[1:-1, 1:-1] * STEP
    t = np.clip((away - STEP) / 17.5, 0, 1)
    t = t * t * (3 - 2 * t)
    ground = np.where(edge | corner, first(XX, ZZ) * (1 - t) + ground * t, first(XX, ZZ))
    coarse = np.round(ground / UNIT).astype(np.int32)

    # ---- What the new edge takes in ----
    shore = [p for p in outline]
    north = north_bank(shore, water)
    boundary = [tuple(p) for p in world["boundary"]]
    i, j = boundary.index((-1820, 1560)), boundary.index((-1430, 485))
    assert j == i + 2
    # Up the north shore only as far as the old edge, so that no ground that was
    # in play is cut off behind it.
    old_area, old_edge = Polygon(boundary), LineString([boundary[i + 1], boundary[j]])
    meet = next(k for k in range(1, len(north)) if LineString(north[k - 1:k + 1]).intersects(old_edge))
    join = LineString(north[meet - 1:meet + 1]).intersection(old_edge)
    play = boundary[:i] + SOUTH + north[:meet] + [(join.x, join.y)] + boundary[j:]
    area = Polygon(play)
    assert area.is_valid, sh.is_valid_reason(area)
    assert old_area.difference(area).area < 1, "ground in play was lost"
    print("playable area", round(old_area.area / 1e6, 2), "->", round(area.area / 1e6, 2), "km2; edge", len(play), "points")
    fresh = area.difference(old_area.buffer(1))
    sheet = unary_union([SEAM, sh.box(-3720, -320, -2500, 1780)])
    sh.prepare(area), sh.prepare(sheet), sh.prepare(water)

    # ---- Pavement ----
    hard = {"Paved Road", "Paved Parking", "Paved Driveway", "Paved Alley", "Recreation Court/Ball Field"}
    pale = {"Pavement", "Sidewalk", "Trail", "Unpaved Parking", "Unpaved Road", "Unpaved Driveway", "Compacted Soil",
            "Railroad Ballast", "Gravel/Sandpit", "Patio", "Courtyard", "Uncovered Deck"}
    cover = {}
    for k, g in layer("cover"):
        cover.setdefault(k["FEATURE"], []).extend(rings(g))
    tx = TEX
    args = (tx["x"] - tx["step"] / 2, tx["z"] - tx["step"] / 2, tx["step"], tx["cols"], tx["rows"])
    road = raster([p for k in hard for p in cover.get(k, [])], *args, 4)
    walk = raster([p for k in pale for p in cover.get(k, [])], *args, 4)
    # The trail along the lake is a mapped line where the survey drew no edge.
    trails = [LineString(p).buffer(1.7) for t, p in streets()
              if t.get("highway") in ("footway", "path", "cycleway") and "Butler" in t.get("name", "")]
    # By the seam it takes the City's line, on which the first map has laid it.
    old = next(LineString(r["p"]) for r in world["roads"] if r.get("foot") and r["p"][-1][0] < -1800 and r["p"][-1][1] > 900)
    turn = sh.box(-1692, 1040, -1560, 1100)
    trails = [t.difference(turn) for t in trails] + [old.intersection(turn.buffer(1)).buffer(1.75, cap_style="flat")]
    walk |= raster(trails, *args, 4)
    road &= ~raster([p for p in cover.get("Median > 10 Feet", [])], *args, 4)

    leaf = np.where(scan["leaves"] > 0, scan["leaf"] - level, 0)
    leaf[scan["roofs"] > 0] = 0
    # The game paints these outlines into the picture its ground is shaded from.
    frame = sh.box(tx["x"], tx["z"], tx["x"] + tx["cols"] * tx["step"], tx["z"] + tx["rows"] * tx["step"])
    # Past the first map's own streets in the south-east there is none of it to see.
    hard_frame = frame.difference(sh.box(-1800, 1570, -1600, 1800))
    paved = outlines([p for k in hard for p in cover.get(k, [])], cover.get("Median > 10 Feet", []), hard_frame)
    light = outlines([p for k in pale for p in cover.get(k, [])] + trails, [], frame.intersection(area.buffer(40).union(SOUTHEAST)))
    # The survey files the Great Lawn under athletic fields.
    lawn = outlines(cover.get("Unpaved Athletic Field", []), [], frame.intersection(area.buffer(40)))
    print("pavement points", *(sum(map(len, k)) for k in (paved, light, lawn)))

    # ---- Trees ----
    store = cache / "crowns.npy"
    if a.quick and store.exists():
        trees = np.load(store)
    else:
        trees = crowns(leaf, level, scan, area, sheet, water, road, walk, world)
        np.save(store, trees)
    # By the seam no trunk stands on the trail.
    for t in trees:
        d = trails[-1].centroid.distance(Point(t[0], t[1]))
        if d < 60 and trails[-1].distance(Point(t[0], t[1])) < 0.6:
            q = next(q for k in np.arange(0.5, 5, 0.25) for a in np.arange(0, 6.3, 0.35)
                     if (q := Point(t[0] + k * np.cos(a), t[1] + k * np.sin(a))) and trails[-1].distance(q) >= 0.6 and not water.contains(q.buffer(1)))
            print("tree off the trail", t[:2], "to", (q.x, q.y))
            t[:2] = q.x, q.y
    # The moonlight tower and its wires are not trees.
    r = np.hypot(trees[:, 0] + 2999.1, trees[:, 1] - 923.2)
    trees = trees[(r > 6) & ((r > 34) | (trees[:, 2] < 15))]
    print("trees", len(trees), "in play", int(sh.contains_xy(area, trees[:, 0], trees[:, 1]).sum()))

    # ---- Buildings ----
    have = {b["id"] for b in world["buildings"]}
    near, far, taken = [], [], []
    for k, g in layer("buildings"):
        for n, p in enumerate(rings(g)):
            if not sheet.contains(p.representative_point()):
                continue
            ident = str(k["OBJECTID"]) if g["type"] == "Polygon" else f"{k['OBJECTID']}-{n}"
            if ident in have:
                continue
            c = p.representative_point()
            box = p.buffer(-0.6)
            top = roof_height(box if not box.is_empty else p, scan["roof"], scan["roofs"], level)
            high = round((k["MAX_HEIGHT"] or 0) * 0.3048, 2)
            h = round(top if top else (high if 1.8 < high < 60 else 3.5), 2)
            shell = p.simplify(0.25)
            shell = [[round(x, 1), round(z, 1)] for x, z in shell.exterior.coords[:-1]]
            if area.intersects(p):
                taken.append(ident)
                if p.area >= 9 and h >= 2 and len(shell) > 2:
                    near.append(dict(id=ident, p=shell, h=h, pitch=ridge(p, scan, level)))
            elif c.x < -2500 and p.area > 35:
                taken.append(ident)
                r = p.minimum_rotated_rectangle
                q = np.array(r.exterior.coords)[:4]
                u, v = q[1] - q[0], q[2] - q[1]
                far.append([c.x, c.y, np.hypot(*u), np.hypot(*v), np.arctan2(u[1], u[0]), h, int(k["OBJECTID"]) % 7])
    print("buildings", len(near), "in play,", len(far), "beyond")

    # ---- Streets and walks for the map, the infected and the traffic ----
    lines = roads(area, road, tx, world)
    print("streets", sum(not r.get("foot") for r in lines), "walks", sum(bool(r.get("foot")) for r in lines))

    # ---- Bridges ----
    decks = [deck(name, line, width, scan, level) for name, line, width in DECKS]

    # ---- The rock ----
    rock = outcrop(level)

    meets = joins(cover, lines, world, inside)
    kerbs = edges(cover, area, meets)

    # ---- Pack ----
    header = dict(
        version=1,
        grid=dict(x=GX, z=GZ, step=STEP, cols=COLS, rows=ROWS, unit=UNIT),
        squares=dict(x=-3720, z=-320, step=10, cols=216, rows=210),
        picture=tx, boundary=[[round(x, 1), round(z, 1)] for x, z in play], water=outline,
        buildings=near, roads=lines, joins=meets, decks=decks, rock=rock["at"], taken=len(taken),
    )
    planes = lambda v: np.concatenate([(v & 255), (v >> 8) & 255]).astype("u1").tobytes()
    zig = lambda v: np.where(v < 0, -2 * v - 1, 2 * v).astype(np.int64)

    def predicted(v):
        p = np.zeros_like(v)
        p[1:, 1:] = v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1]
        p[0, 1:] = v[0, :-1]
        p[1:, 0] = v[:-1, 0]
        return zig(v - p)

    order = np.lexsort((trees[:, 1], np.floor(trees[:, 0] / 40)))
    trees = trees[order]
    ints = np.round(np.column_stack([(trees[:, 0] - GX) * 4, (trees[:, 1] - GZ) * 4, trees[:, 2] * 5, trees[:, 3] * 10])).astype(int)
    far = np.array(sorted(far))
    fars = np.round(np.column_stack([(far[:, 0] - GX) * 2, (far[:, 1] - GZ) * 2, far[:, 2] * 4, far[:, 3] * 4,
                                     (far[:, 4] % np.pi) / np.pi * 255, far[:, 5] * 10, far[:, 6]])).astype(int)

    def strung(lines):
        rows = [np.round((np.array(k) - [GX, GZ]) * 10).astype(int) for k in lines]
        flat = np.concatenate([np.diff(k, axis=0, prepend=[[0, 0]]) for k in rows])
        return b"".join(planes(zig(flat[:, i])) for i in range(2)), planes(np.array([len(k) for k in rows]))

    lines_of = dict(kerbs=strung(kerbs), paved=strung(paved), light=strung(light), lawn=strung(lawn))
    arrays = dict(
        heights=planes(predicted(coarse)), squares=np.packbits(inside).tobytes(),
        rock=planes(predicted(np.round(rock["grid"] / UNIT).astype(int))),
        trees=b"".join(planes(zig(np.diff(ints[:, i], prepend=0) if i < 2 else ints[:, i])) for i in range(4)),
        far=b"".join(planes(fars[:, i]) for i in range(7)),
        **{k: v[0] for k, v in lines_of.items()}, **{k + "Runs": v[1] for k, v in lines_of.items()},
    )
    header["arrays"] = {k: len(v) for k, v in arrays.items()}
    header["counts"] = dict(trees=len(ints), far=len(fars))
    text = json.dumps(header, separators=(",", ":")).encode()
    text += b" " * (-len(text) % 4)
    blob = struct.pack("<I", len(text)) + text + b"".join(arrays.values())
    packed = gzip.compress(blob, 9, mtime=0)
    (root / "public/data/zilker.bin").write_bytes(packed)
    (root / "pipeline/zilker_taken.json").write_text(json.dumps(sorted(taken), separators=(",", ":")) + "\n")
    print("data", len(packed), "of", len(blob), {k: len(gzip.compress(v, 9)) for k, v in dict(arrays, header=text).items()})
    if a.preview:
        preview(a.preview, ground, trees, near, far, lines, area, sheet, road, walk, tx, decks)


def outlines(parts, without, frame):
    """The joined outlines of a kind of surface, holes as rings of their own."""
    whole = unary_union([p.buffer(0.1) for p in parts if p.intersects(frame)]).buffer(-0.1)
    if without:
        whole = whole.difference(unary_union(without))
    whole = whole.simplify(0.18).intersection(frame)
    rings = []
    for g in sorted(getattr(whole, "geoms", [whole]), key=lambda g: g.bounds):
        if g.geom_type == "Polygon" and g.area > 3:
            rings.append(list(g.exterior.coords)[:-1])
            rings += [list(h.coords)[:-1] for h in g.interiors if Polygon(h).area > 2]
    return rings


def north_bank(shore, water):
    """Along the lake's north shore from MoPac to the old edge."""
    ring = LineString(shore + shore[:1])
    want = [(x, z) for x, z in shore]
    # Walk the outline from the point nearest MoPac's north end to the old edge.
    p = np.array(want)
    a = int(np.argmin(np.hypot(p[:, 0] + 3012, p[:, 1] - 10)))
    b = int(np.argmin(np.hypot(p[:, 0] + 1478, p[:, 1] - 822)))
    one = want[a:b + 1] if a < b else want[a:] + want[:b + 1]
    two = (want[b:a + 1] if b < a else want[b:] + want[:a + 1])[::-1]
    run = min((one, two), key=lambda r: LineString(r).length)
    line = LineString(run).simplify(3)
    return [(round(x, 1), round(z, 1)) for x, z in line.coords]


def crowns(leaf, level, scan, area, sheet, water, road, walk, world):
    """The tops of the canopy, each with its height and a crown radius."""
    top = gaussian_filter(np.where(leaf > 2.4, leaf, 0), 1.1)
    size = np.clip(1.5 + 0.17 * top, 2, 5.5)
    peak = np.zeros_like(top, bool)
    for r in (2, 3, 4, 5):
        near = maximum_filter(top, footprint=disc(r))
        peak |= (top >= near - 1e-6) & (np.round(size) == r)
    peak &= top > 2.6
    j, i = np.nonzero(peak)
    x, z, h = i + X0 + 0.5, j + Z0 + 0.5, np.maximum(leaf[j, i], top[j, i])
    m = sh.contains_xy(sheet, x, z) & ~sh.contains_xy(water, x, z)
    x, z, h = x[m], z[m], h[m]
    play = sh.contains_xy(area.buffer(25), x, z)
    # Beyond the edge a stand keeps its height and mass with fewer trunks.
    order = np.argsort(-h, kind="stable")
    taken, out = {}, []
    for k in order:
        gap = (0.42 if play[k] else 0.75) * min(9.0, 1.6 + 0.5 * h[k])
        gap = max(gap, 1.6)
        c = (int(x[k] // 8), int(z[k] // 8))
        if any(np.hypot(x[k] - u, z[k] - v) < gap for a in (-1, 0, 1) for b in (-1, 0, 1) for u, v in taken.get((c[0] + a, c[1] + b), [])):
            continue
        taken.setdefault(c, []).append((x[k], z[k]))
        out.append((x[k], z[k], h[k], play[k]))
    out = np.array(out)
    # Crown radius: half the distance to the neighbours, within what suits the height.
    tree = cKDTree(out[:, :2])
    d = tree.query(out[:, :2], 4)[0][:, 1:].mean(1)
    r = np.clip(d * 0.62, 0.16 * out[:, 2] + 0.6, 0.36 * out[:, 2] + 0.8).clip(1, 6.5)
    # A trunk never stands in a road, on a walk or in a building.
    tx = TEX
    solid = road | walk
    roofs = binary_dilation(scan["roofs"] > 0, iterations=1)

    def clear(u, v):
        a, b = int((u - tx["x"]) / tx["step"] * 4 + 2), int((v - tx["z"]) / tx["step"] * 4 + 2)
        if 0 <= a < solid.shape[1] and 0 <= b < solid.shape[0] and solid[max(0, b - 2):b + 3, max(0, a - 2):a + 3].any():
            return False
        a, b = int(u - X0), int(v - Z0)
        if not (0 <= a < NX and 0 <= b < NZ):
            return False
        return not roofs[b, a] and not water.contains(Point(u, v)) and sheet.contains(Point(u, v))

    sh.prepare(water)
    done = []
    for (u, v, h, p), w in zip(out, r):
        if not clear(u, v):
            spot = None
            for step in np.arange(1, 4.6, 0.7):
                spot = next(((u + step * np.cos(t), v + step * np.sin(t)) for t in np.arange(0, 6.3, 0.7)
                             if clear(u + step * np.cos(t), v + step * np.sin(t))), None)
                if spot:
                    break
            if not spot:
                continue
            u, v = spot
        done.append((u, v, h, w))
    return np.array(done)


def disc(r):
    y, x = np.ogrid[-r:r + 1, -r:r + 1]
    return x * x + y * y <= r * r + 0.5


def roof_height(p, roof, roofs, level):
    x0, z0, x1, z1 = [int(np.floor(v)) for v in p.bounds]
    xs, zs = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(z0, z1 + 1) + 0.5)
    m = sh.contains_xy(p, xs, zs)
    i, j = (xs[m] - X0).astype(int), (zs[m] - Z0).astype(int)
    k = (i >= 0) & (i < NX) & (j >= 0) & (j < NZ)
    i, j = i[k], j[k]
    seen = roofs[j, i] > 0
    if seen.sum() < 4:
        return None
    # The game stands a building on the ground at the middle of its bounds.
    base = level[min(NZ - 1, int((z0 + z1) / 2) - Z0), max(0, int((x0 + x1) / 2) - X0)]
    return float(np.percentile(roof[j, i][seen], 88) - base)


def ridge(p, scan, level):
    """How far the roof rises from its eaves, 0 for a flat one."""
    x0, z0, x1, z1 = [int(np.floor(v)) for v in p.bounds]
    xs, zs = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(z0, z1 + 1) + 0.5)
    core, rim = p.buffer(-2.2), p.buffer(-0.4)
    if core.is_empty:
        return 0
    if x0 < X0 or z1 >= Z1 - 1:
        return 0
    y = scan["roof"][(zs - Z0).astype(int), (xs - X0).astype(int)]
    ok = scan["roofs"][(zs - Z0).astype(int), (xs - X0).astype(int)] > 0
    inner = sh.contains_xy(core, xs, zs) & ok
    outer = sh.contains_xy(rim, xs, zs) & ~sh.contains_xy(p.buffer(-1.6), xs, zs) & ok
    if inner.sum() < 5 or outer.sum() < 5:
        return 0
    rise = float(np.percentile(y[inner], 90) - np.median(y[outer]))
    return round(rise, 1) if 0.9 < rise < 6 else 0


NAMES = {
    "Barton Springs Road": "BARTON SPRINGS RD", "Toomey Road": "TOOMEY RD", "Jessie Street": "JESSIE ST",
    "Sterzing Street": "STERZING ST", "Lou Neff Road": "LOU NEFF RD", "Stratford Drive": "STRATFORD DR",
    "Andrew Zilker Road": "ANDREW ZILKER RD", "William Barton Drive": "WILLIAM BARTON DR",
    "Azie Morton Road": "AZIE MORTON RD", "Columbus Drive": "COLUMBUS DR", "Josephine Street": "JOSEPHINE ST",
    "Kinney Avenue": "KINNEY AVE", "Sunset View Road": "SUNSET VIEW RD", "Butler Road": "BUTLER RD",
    "Hillmont Street": "HILLMONT ST",
}


def roads(area, road, tx, world):
    """Named drives and the trails, joined end to end and cut at the seam."""
    d = distance_transform_edt(road) * tx["step"] / 4
    groups = {}
    for t, p in streets():
        kind, name = t.get("highway"), t.get("name", "")
        if kind in ("footway", "path", "cycleway", "pedestrian", "steps"):
            if "Butler" in name or "Zilker Metro Loop" in name or (kind == "cycleway" and not name):
                groups.setdefault(("LAKE TRAIL" if "Butler" in name else "", True), []).append(p)
        elif name in NAMES:
            groups.setdefault((NAMES[name], False), []).append(p)
    out = []
    zone = area.buffer(30).union(SOUTHEAST).intersection(unary_union([SEAM.buffer(-2), sh.box(-3720, -320, -2500, 1780)]))
    for (name, foot), parts in sorted(groups.items()):
        merged = linemerge([LineString(p) for p in parts]) if len(parts) > 1 else LineString(parts[0])
        merged = merged.intersection(zone)
        for g in getattr(merged, "geoms", [merged]):
            if g.geom_type != "LineString" or g.length < (12 if foot else 8):
                continue
            g = g.simplify(0.5 if foot else 0.3)
            if foot:
                w = 3.4 if name else 2.4
            else:
                s = [g.interpolate(v, normalized=True) for v in np.linspace(0.05, 0.95, 19)]
                half = []
                for q in s:
                    a, b = int((q.x - tx["x"]) / tx["step"] * 4 + 2), int((q.y - tx["z"]) / tx["step"] * 4 + 2)
                    if 0 <= a < d.shape[1] and 0 <= b < d.shape[0]:
                        half.append(d[max(0, b - 8):b + 9, max(0, a - 8):a + 9].max())
                w = float(np.clip(2 * np.median(half) if half else 8, 6, 17))
            row = dict(p=[[round(x, 1), round(z, 1)] for x, z in g.coords], w=round(w, 1))
            if name:
                row["name"] = name
            if foot:
                row["foot"] = True
            out.append(row)
    # Lamar is the first map's as far as the seam.
    old = next(r for r in world["roads"] if r.get("name") == "S LAMAR BLVD" and r["p"][0] == LAMAR)
    out.append(dict(p=[[-1830.1, 1723.1], [-1831.3, 1732.1]] + SOUTHWARD[:4], w=old["w"], name="S LAMAR BLVD"))
    return out


# The City's line for Lamar where the first map's list of streets ends.
LAMAR = [-1782.9, 1535.1]
SOUTHWARD = [[-1835.0, 1749.7], [-1837.2, 1758.5], [-1840.4, 1768.9], [-1844.6, 1779.9], [-1849.4, 1791.5], [-1854.4, 1802.0]]
# The first map's streets that run on into the park: a name, the junction each
# starts from, the street in OpenStreetMap whose line it follows, how far from
# the junction its own width holds, and how far past the seam it is laid.
MEETS = [
    ("TOOMEY RD", [-1707.5, 1305.6], "Toomey Road", 23, 9),
    ("BUTLER RD", [-1736.3, 1393.5], "Butler Road", 23, 3),
    ("BARTON SPRINGS RD", LAMAR, "Barton Springs Road", 24, 9),
    ("S LAMAR BLVD", LAMAR, None, 150, None),
]


def joins(cover, lines, world, squares):
    """The streets cut at the seam, as wide as the City's survey has them there.

    The first map draws a street at its nominal width along a drawn line. The
    park shows the paving as surveyed. A street that crosses the seam is given
    the surveyed kerbs and middle line from the last junction on."""
    street = unary_union([p for k in ("Paved Road", "Bridge") for p in cover[k]])
    drives = unary_union([p for k in ("Paved Driveway", "Paved Parking", "Unpaved Driveway", "Unpaved Parking")
                          for p in cover.get(k, []) if p.distance(Point(-1790, 1500)) < 400]).buffer(0.8)
    named = {}
    for t, p in streets():
        if t.get("highway"):
            named.setdefault(t.get("name"), []).append(LineString(p))
    has = lambda x, z: bool(squares[int((z + 320) // 10), int((x + 3720) // 10)]) if z < 1780 else True
    out = []
    for name, start, other, settled, lap in MEETS:
        parts = [r for r in world["roads"] if r.get("name") == name]
        first = next(r for r in parts if r["p"][0] == start and any(has(*p) for p in r["p"]))
        p = [list(q) for q in first["p"]]
        if other:
            more = next((r for r in parts if r["p"][0] == p[-1]), None)
            p += more["p"][1:] if more else []
        else:
            p = p[:-1] + SOUTHWARD
        line, half = LineString(p), first["w"] / 2
        steps = np.arange(0, line.length, 0.5)
        end = next(s for s in steps if has(*line.interpolate(s).coords[0])) + lap if other else line.length
        middle = unary_union(named[other]) if other else None

        def across(s, shape):
            """Where a line across the street meets a shape, to its left and right."""
            a, b, q = line.interpolate(max(0, s - 1)), line.interpolate(min(line.length, s + 1)), line.interpolate(s)
            u, v = np.array([b.x - a.x, b.y - a.y]) / a.distance(b)
            met = LineString([(q.x - v * 25, q.y + u * 25), (q.x + v * 25, q.y - u * 25)]).intersection(shape)
            off = lambda c: (c[0] - q.x) * v - (c[1] - q.y) * u
            return [sorted((off(g.coords[0]), off(g.coords[-1]))) for g in getattr(met, "geoms", [met]) if not g.is_empty]

        rows, gaps = [], {(side, open_): [] for side in (-1, 1) for open_ in (0, 1)}
        was = None
        width = lambda s: next(k for k in across(s, street) if k[0] - 0.5 <= 0 <= k[1] + 0.5)
        for s in np.unique(np.append(np.arange(settled, end, 1.0), end)):
            l, r = width(s)
            soon = [width(min(line.length, s + k)) for k in (0, 1.5, 3, 4.5)]
            c = across(s, middle)[0][0] if other else 0
            for i, (side, d) in enumerate(((-1, l), (1, r))):
                # The mouth of a side street, with its corners, is not a wider street.
                mouth = was is not None and abs(d) > abs(was[i]) + 0.12 and max(abs(k[i]) for k in soon) > abs(was[i]) + 6
                if mouth:
                    d = was[i]
                    l, r = (d, r) if side < 0 else (l, d)
                x, z = place(line, s, d)
                if mouth or sh.contains_xy(drives, x, z):
                    gaps[side, int(mouth)].append(s)
            was = (l, r)
            rows.append([s, l, c, r])
        # Kept to a hand's breadth.
        keep = [0]
        while keep[-1] < len(rows) - 1:
            i = keep[-1]
            j = i + 1
            while j + 1 < len(rows) and all(
                abs(rows[i][n] + (rows[j + 1][n] - rows[i][n]) * (rows[k][0] - rows[i][0]) / (rows[j + 1][0] - rows[i][0]) - rows[k][n]) < 0.12
                for k in range(i + 1, j + 1) for n in (1, 2, 3)):
                j += 1
            keep.append(j)
        rows = [rows[i] for i in keep]
        # Up to the last junction as the first map has it, or as wide as the arm is.
        rows = [[0, *rows[0][1:]]] + rows if other else [[0, -half, 0, half], [settled - 30, -half, 0, half]] + rows
        mouths = []
        for (side, open_), at in gaps.items():
            for s in at:
                if mouths and mouths[-1][0] == side and mouths[-1][3] == open_ and s - mouths[-1][2] < 2.5:
                    mouths[-1][2] = s + 1
                else:
                    mouths.append([side, s - 1, s + 1, open_])
        cut = [list(q) for q in p if line.project(Point(q)) < end - 0.5] + [list(line.interpolate(end).coords[0])]
        row = dict(name=name, p=[[round(x, 2), round(z, 2)] for x, z in cut],
                   rows=[[round(float(v), 2) for v in k] for k in rows],
                   gaps=[[side, round(float(a), 1), round(float(b), 1), open_] for side, a, b, open_ in mouths])
        if other:
            on = min((r for r in lines if r.get("name") == name), key=lambda r: LineString(r["p"]).distance(Point(cut[-1])))
            row["lanes"] = round(on["w"] / 4, 2) if on["w"] > 11 else 0
        out.append(row)
        print("join", name, "length", round(end, 1), "rows", len(rows), "gaps", row["gaps"], "ends", row["p"][-1], rows[-1])
    return out


def place(line, s, d):
    a, b, q = line.interpolate(max(0, s - 1)), line.interpolate(min(line.length, s + 1)), line.interpolate(s)
    u, v = np.array([b.x - a.x, b.y - a.y]) / a.distance(b)
    return q.x + v * d, q.y - u * d


# The walked bridges: a line from bank to bank and a width, from the lidar's
# bridge deck returns and the City's outlines.
DECKS = [
    # Lapped onto the banks, which the creek cuts at a slant.
    ("Barton Springs Road", [(-2466.9, 1049.35), (-2399.7, 1103.8)], 21.0),
    ("creek mouth footbridge", [(-2341.5, 999.5), (-2319.5, 1043.5)], 3.2),
    ("north underpass", [(-2481, 1072.5), (-2463, 1069), (-2451, 1056.5), (-2437, 1041.5)], 3.2),
    # The highway over the lake, west of the park, is only looked at.
    ("MoPac south", [(-2899, -162), (-2943, -94), (-2986, -26), (-3014, 13), (-3033, 41), (-3074, 109), (-3117, 177),
                     (-3161, 245), (-3206, 312)], 19.0),
    ("MoPac north", [(-2874, -150), (-2917, -82), (-2961, -13), (-2982, 23), (-3002, 54), (-3047, 122), (-3091, 189),
                     (-3134, 257), (-3178, 325)], 19.0),
]


def deck(name, line, width, scan, level):
    g = LineString(line)
    n = int(np.ceil(g.length / (2.5 if g.length < 100 else 12)))
    rows = []
    for v in np.linspace(0, 1, n + 1):
        q = g.interpolate(v, normalized=True)
        x0, z0 = int(q.x - X0), int(q.y - Z0)
        r = 2
        k = scan["decks"][z0 - r:z0 + r + 1, x0 - r:x0 + r + 1] > 0
        y = scan["deck"][z0 - r:z0 + r + 1, x0 - r:x0 + r + 1][k]
        rows.append((round(q.x, 2), round(q.y, 2), float(np.median(y)) if len(y) > 3 else np.nan))
    y = np.array([r[2] for r in rows])
    ok = ~np.isnan(y)
    s = np.arange(len(y))
    # Ends land on the bank they meet.
    ends = [float(sample(level, rows[e][0], rows[e][1])[0]) for e in (0, -1)]
    if not ok[0]:
        y[0], ok[0] = ends[0], True
    if not ok[-1]:
        y[-1], ok[-1] = ends[1], True
    y = np.interp(s, s[ok], y[ok])
    y[1:-1] = gaussian_filter(y, 1.2, mode="nearest")[1:-1]
    print("deck", name, "length", round(g.length, 1), "from", round(y[0], 2), "to", round(y[-1], 2), "banks", [round(e, 2) for e in ends])
    return dict(name=name, w=width, p=[[r[0], r[1], round(float(h), 2)] for r, h in zip(rows, y)])


def outcrop(level):
    """Half metre heights over the limestone ledge on the Great Lawn."""
    p = np.load(cache / "rock.npy")
    x0, z0, x1, z1, c = -2736, 740, -2660, 786, 0.5
    cols, rows = int((x1 - x0) / c) + 1, int((z1 - z0) / c) + 1
    i, j = np.round((p[:, 0] - x0) / c).astype(int), np.round((p[:, 1] - z0) / c).astype(int)
    m = (i >= 0) & (i < cols) & (j >= 0) & (j < rows)
    top = np.full(cols * rows, -99.0)
    np.maximum.at(top, (j * cols + i)[m], p[m, 2])
    top = top.reshape(rows, cols)
    grid = fill(top, top > -90)
    grid = median_filter(grid, 3)
    xs, zs = np.meshgrid(x0 + c * np.arange(cols), z0 + c * np.arange(rows))
    base = sample(gaussian_filter(level, 0.9), xs, zs)
    edge = np.minimum(np.minimum(xs - x0, x1 - xs), np.minimum(zs - z0, z1 - zs))
    t = np.clip(edge / 4, 0, 1)
    return dict(at=dict(x=x0, z=z0, step=c, cols=cols, rows=rows), grid=base * (1 - t) + grid * t)


def edges(cover, area, meets):
    """Kerb lines of the streets: the pavement's outline without its driveways."""
    street = unary_union([p for p in cover["Paved Road"] if p.intersects(area.union(SOUTHEAST))])
    other = unary_union([p for k in ("Paved Driveway", "Paved Parking", "Unpaved Driveway", "Unpaved Parking", "Bridge")
                         for p in cover.get(k, []) if p.intersects(area.union(SOUTHEAST))]).buffer(0.8)
    zone = area.union(SOUTHEAST).intersection(unary_union([SEAM.buffer(-3), sh.box(-3720, -320, -2500, 1780)]))
    # A street that is laid across the seam brings its own as far as it goes,
    # and the park's begin there.
    for m in meets:
        line, end = LineString(m["p"]), Point(m["p"][-1])
        if m["name"] != "S LAMAR BLVD":
            zone = zone.union(end.buffer(16))
        zone = zone.difference(line.buffer(15, cap_style="flat"))
    lines = street.boundary.intersection(zone).difference(other)
    merged = linemerge([g for g in getattr(lines, "geoms", [lines]) if g.geom_type == "LineString"])
    out = []
    for g in getattr(merged, "geoms", [merged]):
        if g.length > 6:
            out.append(list(g.simplify(0.12).coords))
    print("kerbs", len(out), "runs", round(sum(LineString(k).length for k in out)), "m", sum(map(len, out)), "points")
    return out


def preview(path, ground, trees, near, far, lines, area, sheet, road, walk, tx, decks):
    dy, dx = np.gradient(ground)
    g = np.clip(0.6 + 0.5 * (dx + dy), 0, 1)
    im = Image.fromarray(np.stack([(120 + 110 * g), (140 + 100 * g), (110 + 100 * g)], -1).astype("u1")).resize((COLS * 2, ROWS * 2))
    big = np.asarray(im).copy()
    u, v = int((tx["x"] - GX) / STEP * 2), int((tx["z"] - GZ) / STEP * 2)
    k = [np.arange(int(n * tx["step"] / STEP * 2)) * STEP / 2 / tx["step"] * 4 for n in (tx["rows"], tx["cols"])]
    pick = lambda m: m[np.ix_(k[0].astype(int), k[1].astype(int))]
    part = big[v:v + len(k[0]), u:u + len(k[1])]
    part[pick(walk)] = [225, 205, 165]
    part[pick(road)] = [70, 70, 75]
    im = Image.fromarray(big)
    d = ImageDraw.Draw(im)
    q = lambda x, z: ((x - GX) / STEP * 2, (z - GZ) / STEP * 2)
    for x, z, h, r in trees:
        a, b = q(x, z)
        r = r / STEP * 2
        d.ellipse((a - r, b - r, a + r, b + r), outline=(20, 110, 30))
    for b in near:
        d.polygon([q(*p) for p in b["p"]], fill=(170, 90, 60))
    for f in far:
        a, b = q(f[0], f[1])
        d.rectangle((a - 3, b - 3, a + 3, b + 3), fill=(150, 120, 110))
    for r in lines:
        d.line([q(*p) for p in r["p"]], fill=(200, 0, 0) if r.get("foot") else (0, 0, 200))
    for k in decks:
        d.line([q(*p[:2]) for p in k["p"]], fill=(255, 0, 255), width=3)
    d.line([q(*p) for p in list(area.exterior.coords)], fill=(0, 0, 0), width=2)
    for p in getattr(sheet, "geoms", [sheet]):
        d.line([q(*c) for c in p.exterior.coords], fill=(255, 160, 0), width=1)
    im.save(path)


if __name__ == "__main__":
    main()
