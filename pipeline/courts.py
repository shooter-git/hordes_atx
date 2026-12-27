"""Cut the light courts and the missing notches out of the fitted roofs.

The rows of uptown.json, eastAvenue.json and buildingsNow.json nest flat
levels in one another and cannot say that a level has a hole. This compares
each with the half metre grid of the 2017 USGS flight, and writes to
src/data/courts.json, for every building where a level covers a place that
lies more than 3.6 m lower:

  t  the levels that change: [number of the level, new outline or 0, holes...].
     A number alone is a level that has gone.
     A pitched roof has one level, the wall top under its wings.
  own  all the levels of a building measured by hand: [height, outline or 0,
     holes...]
  r  the wings of a hall measured again
  f  the floors of the courts, where no lower level is one: [height, outline]

A building whose row the photograph of January 2025 no longer bears out is
left alone (SKIP), and those built since the flight have their courts from
that photograph by hand (HAND).

    python pipeline/courts.py --grid .cache/grid-all.npz [--sheets .cache/courts]
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from shapely import affinity
from shapely.geometry import Polygon
from shapely.ops import unary_union
from skimage import measure

from city_scan import base, cell, empty, lake

LEFT, NORTH = -3150, -2150
SKIP = {"551631", "487482", "504340", "486246", "568564", "696525", "507893"}
# Read off the photograph of January 2025 in metres from a middle, along the
# building: levels above the street, each [height, outline or 0, holes...],
# and the height of the floor in those holes.
# The street to the podium is an estimate in all of them.
HAND = {
    "656537": ([-788.97, -1536.53, 1.6527], [
        [4.5, 0],
        [20.5, [[7.3, -31], [13.6, -31], [13.6, -13.7], [7.3, -13.7]]],
        [23.4, [[15.6, -31], [29.6, -31], [29.6, -19.3], [15.6, -19.3]]],
        [29.77, [[-30, -30.5], [3.6, -30.5], [3.6, -5], [15.6, -5], [15.6, -19.3], [24.5, -19.3], [24.5, 29.4], [-30, 29.4], [-30, 12.5], [-18.6, 12.5], [-18.6, 6.5], [-30, 6.5], [-30, -8.4], [-18.6, -8.4], [-18.6, -14.6], [-30, -14.6]],
            [[-2.3, 2], [7.5, 2], [7.5, 6.3], [10.7, 6.3], [10.7, 10], [7.5, 10], [7.5, 12.9], [-2.3, 12.9], [-2.3, 10], [-5.4, 10], [-5.4, 6.3], [-2.3, 6.3]]],
    ]),
    "726333": ([-556.17, -1360.01, -3.0578], [
        [20.7, 0],
        [58.24, [[-34, -25.6], [45.5, -25.6], [45.5, 9.5], [29.2, 9.5], [29.2, -7.3], [10.8, -7.3], [10.8, 8.7], [-6, 8.7], [-6, -7.3], [-24, -7.3], [-24, 8.7], [-41, 8.7], [-41, -18.5], [-34, -18.5]]],
    ]),
    "548590": ([-519.45, -1073.21, 1.6592], [[25.1, 0, [[-4.6, -8], [6.4, -8], [6.4, 5.9], [-4.6, 5.9]]]], 4.3),
    "681615": ([-916.19, -139.51, -1.2732], [[28.24, 0, [[-7.2, -5], [7.4, -5], [7.4, 4.7], [-7.2, 4.7], [-9.2, 3], [-9.2, -3.2]]]], 4.0),
    "613461": ([-345.81, -1205.65, -1.4844], [[29.25, 0, [[9.5, -9.3], [16, -9.3], [16, -5.4], [19, -5.4], [19, -1.2], [7, -1.2], [7, -5.4], [9.5, -5.4]]]], 4.2),
    "465277": ([0, 0, 0], [[23.3, 0, [[692.8, 1206.3], [716.4, 1215.8], [706.9, 1240.5], [683.5, 1230.3]], [[734.1, 1223.8], [741.8, 1227], [730.3, 1257.8], [721.9, 1254.6]]]], 4.5),
    "550397": ([-339.84, -1277.23, 1.642], [[68.03, 0, [[-18.6, -0.3], [-8.1, -0.3], [-8.1, 5.3], [-18.6, 5.3]], [[2.6, 0.5], [13.8, 0.5], [13.8, 6], [2.6, 6]]]], 14.0),
    # Courts of older blocks that trees hide from the laser.
    "464117": ([-647.18, -835.8, 1.8858], [[5.6, 0, [[-11.3, -17], [14, -17], [14, 23.4], [-11.3, 23.4]]]], 0.2),
}
# Pitched halls whose first fit lost a wing, from the same flight: the middle
# and direction, wings as [u, v, half length, half width, 1 across, eave,
# ridge], and the court between them with its floor.
WINGS = {
    "734456": ([-110.07, -1189.42, 1.6597], [
        [7.5, 18, 25.7, 9, 0, 61, 64.4],
        [-24.2, 16.1, 7.6, 7.2, 0, 65.4, 68.5],
        [-22.7, -7, 18, 5.8, 1, 60.4, 62.8],
        [8, -7, 18, 6.2, 1, 60.4, 62.6],
        [18.2, -7, 18, 4.2, 1, 60.4, 62.1],
    ], [[-16.9, -15.5], [1.9, -15.5], [1.9, 8.9], [-16.9, 8.9]], 47.9),
}


def load(name):
    return json.loads(Path("src/data", name).read_bytes())


def turn(p):
    """Direction of the outline: the angle most of its length agrees on."""
    sums = np.zeros(180)
    ring = list(p.exterior.coords)
    for (a, b), (c, d) in zip(ring, ring[1:]):
        sums[int(math.degrees(math.atan2(d - b, c - a)) * 2) % 180] += math.hypot(c - a, d - b)
    k = int(nd.uniform_filter1d(sums, 5, mode="wrap").argmax())
    return math.radians(k / 2)


def square(g, angle):
    """The outline with its long edges laid along the building, corners kept."""
    c, s = math.cos(angle), math.sin(angle)
    ring = [(x * c + z * s, z * c - x * s) for x, z in g.simplify(0.9).exterior.coords[:-1]]
    lines = []
    for (a, b), (d, e) in zip(ring, ring[1:] + ring[:1]):
        long, way = math.hypot(d - a, e - b), math.degrees(math.atan2(e - b, d - a)) % 180
        if min(way, 180 - way) < 22:
            line = ("v", (b + e) / 2, long)
        elif abs(way - 90) < 22:
            line = ("u", (a + d) / 2, long)
        else:
            line = ((a, b), (d, e), long)
        if lines and lines[-1][0] == line[0] and line[0] in ("u", "v"):
            o = lines.pop()
            line = (line[0], (o[1] * o[2] + line[1] * long) / (o[2] + long), o[2] + long)
        lines.append(line)
    if len(lines) > 1 and lines[0][0] == lines[-1][0] and lines[0][0] in ("u", "v"):
        o = lines.pop()
        lines[0] = (o[0], (o[1] * o[2] + lines[0][1] * lines[0][2]) / (o[2] + lines[0][2]), o[2] + lines[0][2])

    def form(line):
        if line[0] == "u":
            return 1, 0, line[1]
        if line[0] == "v":
            return 0, 1, line[1]
        (a, b), (d, e) = line[0], line[1]
        return e - b, a - d, (e - b) * a + (a - d) * b

    out = []
    for p, q in zip(lines, lines[1:] + lines[:1]):
        (a, b, m), (d, e, n) = form(p), form(q)
        w = a * e - b * d
        if abs(w) < 1e-6:
            return g.simplify(0.6)
        out.append(((m * e - b * n) / w, (a * n - m * d) / w))
    r = Polygon([(u * c - v * s, u * s + v * c) for u, v in out]) if len(out) > 2 else g
    us, vs = zip(*[(x * c + z * s, z * c - x * s) for x, z in g.exterior.coords])
    us, vs = np.array(us), np.array(vs)
    box = [(min(us), min(vs)), (max(us), min(vs)), (max(us), max(vs)), (min(us), max(vs))]
    box = Polygon([(u * c - v * s, u * s + v * c) for u, v in box])
    if g.area > 0.8 * box.area:
        return affinity.scale(box, *[math.sqrt(g.area / box.area)] * 2)
    fits = r.is_valid and abs(r.area - g.area) < 0.16 * g.area and r.symmetric_difference(g).area < 0.3 * g.area
    return r if fits else g.simplify(0.6)


def parts(g):
    return [q for q in getattr(g, "geoms", [g]) if q.geom_type == "Polygon" and q.area > 6]


def ring(p):
    return [[round(x, 1), round(z, 1)] for x, z in list(p.coords)[:-1]]


def street(world):
    """The ground of the game at a place, from its grid of ten metres."""
    t = world["terrain"]
    h = np.asarray(t["heights"], float).reshape(t["rows"], t["cols"])

    def at(x, z):
        u, v = (x - t["x"]) / t["step"], (z - t["z"]) / t["step"]
        i, j = int(u), int(v)
        u, v = u - i, v - j
        return float((h[j, i] * (1 - u) + h[j, i + 1] * u) * (1 - v) + (h[j + 1, i] * (1 - u) + h[j + 1, i + 1] * u) * v)

    return at


def decks():
    """The garages of src/data/parkingSites.json: the ground each takes and what lies clear of its top deck."""
    out = {}
    for q in json.loads(Path("src/data/parkingSites.json").read_text()):
        x, z, a, b, w, l = (q[k] for k in ("x", "z", "dx", "dz", "width", "length"))
        p = [(x + a * t - b * u, z + b * t + a * u) for t, u in ((0, -w / 2), (l, -w / 2), (l, w / 2), (0, w / 2))]
        out.setdefault(q.get("building", q["id"]), []).append((Polygon(p), round(q["base"] + q["rise"] * q["levels"] + 0.4, 2)))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--grid", required=True)
    ap.add_argument("--sheets")
    ap.add_argument("--out", default="src/data/courts.json")
    o = ap.parse_args()
    garages = decks()
    raw = np.load(o.grid)
    ground, roofs = (np.where(raw[k] > empty, raw[k] * 0.01 + base - lake, np.nan).astype(np.float32) for k in ("c2", "c6"))
    now = load("buildingsNow.json")
    rows = {**load("uptown.json"), **load("eastAvenue.json")["rows"], **now["rows"]}
    world = json.loads(Path("public/data/world.json").read_bytes())
    land = street(world)
    out, seen = {}, []
    for b in world["buildings"]:
        id = b["id"]
        row = rows.get(id)
        if not row or id in now["gone"] or id in SKIP:
            continue
        p = Polygon(now["outlines"].get(id, b["p"])).buffer(0)
        if p.geom_type != "Polygon" or p.area < 250:
            continue
        if id in HAND:
            (x, z, a), own, *deep = HAND[id]
            c, n = math.cos(a), math.sin(a)
            place = lambda q: q and [[round(x + u * c - v * n, 1), round(z + u * n + v * c, 1)] for u, v in q]
            out[id] = {"own": [[round(row["y"] + h, 2), *map(place, q)] for h, *q in own]}
            if deep:
                out[id]["f"] = [[round(row["y"] + deep[0], 2), q] for q in out[id]["own"][0][2:]]
            seen.append((id, p, [[h, q or ring(p.exterior), *r] for h, q, *r in out[id]["own"]], 0, 999))
            continue
        if id in WINGS:
            (x, z, a), own, hole, deep = WINGS[id]
            c, n = math.cos(a), math.sin(a)
            place = lambda u, v: [round(x + u * c - v * n, 2), round(z + u * n + v * c, 2)]
            hole = [place(*q) for q in hole]
            out[id] = {
                "r": [[*place(u, v), l, w, round(a + (math.pi / 2 if across else 0), 4), e, h, 0] for u, v, l, w, across, e, h in own],
                "t": [[0, 0, hole]],
                "f": [[deep, hole]],
            }
            continue
        wings = row.get("r")
        if wings:
            size = max(w[2] * w[3] for w in wings)
            levels = [(max(row["y"] + 2.3, min(w[5] for w in wings if w[2] * w[3] > size * 0.3)), None)]
        else:
            levels = [(h, q and Polygon(q).buffer(0)) for h, q in row.get("t") or [[row["y"] + b["h"], None]]]
        low = []
        if levels:
            x0, z0, x1, z1 = p.bounds
            i, j = int((x0 - LEFT) / cell) - 3, int((z0 - NORTH) / cell) - 3
            w, d = int((x1 - x0) / cell) + 7, int((z1 - z0) / cell) + 7
            if i < 0 or j < 0 or j + d > ground.shape[0] or i + w > ground.shape[1]:
                continue

            def mask(g, edge=0):
                m = Image.new("L", (w, d))
                for q in parts(g.buffer(-edge) if edge else g):
                    ImageDraw.Draw(m).polygon([((x - LEFT) / cell - i - 0.5, (z - NORTH) / cell - j - 0.5) for x, z in q.exterior.coords], fill=1)
                return np.asarray(m) > 0

            inside, box = mask(p), np.s_[j : j + d, i : i + w]
            roof, soil = roofs[box], ground[box]
            if np.isfinite(roof[inside]).mean() < 0.45:
                continue
            model = np.full((d, w), -99.0)
            for h, q in levels:
                m = inside if q is None else mask(q)
                model[m] = np.maximum(model[m], h)
            for x, z, l, v, a, *_ in wings or []:
                g = Polygon([(-l, -v), (l, -v), (l, v), (-l, v)])
                # What a wing covers is not open, whatever lies under its eaves.
                model[mask(affinity.translate(affinity.rotate(g, a, origin=(0, 0), use_radians=True), x, z))] = -99
            found = np.where(np.isfinite(roof), roof, np.where(np.isfinite(soil), soil, -99))
            # A cell without a return takes the highest beside it.
            found = np.where(found > -99, found, nd.maximum_filter(found, 3))
            hole = inside & (found < model - 3.6)
            hole = nd.binary_opening(hole, np.ones((6, 6)))
            marks, n = nd.label(hole)
            for k in range(1, n + 1):
                c = marks == k
                if c.sum() * cell**2 < 34:
                    continue
                known = found[c & (found > -99)]
                if len(known) < 0.25 * c.sum():
                    continue
                # Two floors in one gap: the lower one, where it is a third or more of it.
                floor = float(np.percentile(known, 25))
                lines = measure.find_contours(np.pad(c, 1).astype(float), 0.5)
                g = max((Polygon([((x - 0.5 + i) * cell + LEFT, (z - 0.5 + j) * cell + NORTH) for z, x in q]) for q in lines if len(q) > 3), key=lambda q: q.area)
                low.append((floor, square(g.buffer(0), turn(p))))
        # A garage that can be walked keeps its top deck under a roof or the floor of the court.
        for site in garages.get(id, []):
            low = [(max(f, site[1]) if site[0].intersection(g).area > 1 else f, g) for f, g in low]
        if not low:
            continue
        cuts, floors, new = 0, [], []
        shapes = [q or p for _, q in levels]
        for f, g in low:
            # Up to the outline where it is open to the side, else inside a wall.
            open_ = not p.buffer(-1.3).contains(g)
            if open_ and (wings or g.area < 90):
                continue
            if open_:
                g = unary_union([g, g.buffer(1.6, join_style=2).difference(p.buffer(-1.6, join_style=2))]).buffer(0.01).intersection(p)
                g = max(parts(g), key=lambda q: q.area, default=None)
                if g is None:
                    continue
            hit = False
            for n, (h, q) in enumerate(levels):
                if h - f < 3 or shapes[n] is None or shapes[n].intersection(g).area < min(20, 0.3 * g.area):
                    continue
                if q is None and open_:
                    continue  # The outline itself keeps its edges, which the fronts count.
                shapes[n] = shapes[n].difference(g.buffer(0.02, join_style=2))
                hit = True
            if hit:
                cuts += 1
                floors.append((f, g, open_))
        if not cuts:
            continue
        for n, (h, q) in enumerate(levels):
            whole = q or p
            if shapes[n].symmetric_difference(whole).area < 1:
                continue
            if shapes[n].area < 9:
                new.append([n])
                continue
            clean = shapes[n].buffer(-0.35, join_style=2).buffer(0.35, join_style=2)
            for s in sorted(parts(clean), key=lambda s: -s.area):
                s = s.simplify(0.12)
                if s.area < 9:
                    continue
                holes = [ring(r) for r in s.interiors if Polygon(r).area > 12]
                same = Polygon(s.exterior).symmetric_difference(whole).area < 1.5
                if q is None and not same:
                    raise SystemExit(f"{id}: the outline itself would change")
                new.append([n, 0 if same else ring(s.exterior), *holes])
        # A floor lies over the lower levels: only where it is above them does it need a level of its own.
        floor_levels = []
        for f, g, open_ in floors:
            under = max((h for h, s in zip((h for h, _ in levels), shapes) if s and s.intersection(g).area > 0.5 * g.area), default=-99)
            if under < -90:
                # On a slope the middle of the floor stays clear of the ground.
                q = g.representative_point()
                f = max(f, land(q.x, q.y) + 0.1)
            if f > under + 0.4 or under < -90:
                floor_levels.append([round(f, 2), ring(g.simplify(0.12).exterior)])
        out[id] = {"t": new, **({"f": floor_levels} if floor_levels else {})}
        seen.append((id, p, [[h, ring(s.exterior), *map(ring, s.interiors)] for (h, _), t in zip(levels, shapes) for s in parts(t)] + floor_levels, len(floor_levels), sum(g.area for _, g, _ in floors)))
    Path(o.out).write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(len(out), "buildings", sum(len(v.get("f", [])) for v in out.values()), "floors", Path(o.out).stat().st_size, "bytes")
    if o.sheets:
        json.dump([(id, ring(p.exterior), new, c, a) for id, p, new, c, a in seen], open(o.sheets + ".json", "w"))


main()
