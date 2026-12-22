"""Fit roofs, find trees and cut the paved lots beside Interstate 35.

The strip runs from 32nd Street to the hill south of Riverside Drive, about
150 m either side of the frontage roads. Roof fitting is shared with
uptown.py; the elevations are the 2017 USGS flight on the lake datum and the
paving is the City's 2023 impervious cover, saved as GeoJSON from
PlanimetricsSurvey_1/MapServer/1.

    python pipeline/east_avenue.py roofs --grid grid.npz --skyline raw/skyline.json
    python pipeline/east_avenue.py trees --grid grid.npz
    python pipeline/east_avenue.py ground --grid grid.npz
    python pipeline/east_avenue.py lots --cover impervious.geojson
    python pipeline/east_avenue.py paint --cover impervious.geojson
    python pipeline/east_avenue.py site --cover impervious.geojson --osm overpass.json --grid grid.npz
"""

import argparse
import base64
import json
import math
import struct

import numpy as np
import shapely as sh
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from shapely.geometry import LineString, Point, Polygon, shape

import uptown
from city_scan import base, cell, empty, lake, root

left, north = 60, -1700
uptown.left, uptown.north = left, north
reach = 150
# Fitted, cleared or drawn by the modules named here, or by the base game.
taken = set("""
465553 468019 468166 485700 486594 486829 490411 490581 490606 502069 502500 503354 503486 504311 505140
510459 512683 512710 531641 531778 533744 548152 554750 570997 573890 596831 596889 596939 612499 617603
621769 622792 625640 634480 652429 654535 676016 683606 696673 698949 700306 702890 704796 714006 716378
716989 717630 718847 720551 724656 726108 726170 735605 osm-1124723253 463535 463549 465039 485164 485242
464270 464587 485226 487578 490474 502881 503864 507225 554622 567913 611629 633570 651650 656694 677173
700023 716988 726134 611055 718540
462806 463422 465426 465981 486121 486602 486623 486710 487080 487644 487664 503487 504515 504872
505253 505891 506057 506315 525668 526742 528971 548197 548660 549767 550152 554722 569975 570823
571068 571254 587162 588063 588128 588919 591487 594669 622757 626481 633459 634144 634533 652526
654647 656104 656359 656741 676233 676333 676630 677374 698880 699957 714493 718761 719105 719636
724719 732644 735074
""".split())
# Put up after the flight, on ground the flight saw empty or with another
# building on it. The City height stands.
newer = set()


def freeway(world):
    return [LineString(r["p"]) for r in world["roads"] if "35" in (r.get("name") or "") and len(r["p"]) > 1]


def load(path):
    g = np.load(path)
    return {k: np.where(g[f"c{k}"] > empty, g[f"c{k}"] * 0.01 + base - lake, np.nan) for k in (2, 5, 6)}


def dem(world):
    t = world["terrain"]
    h = np.array(t["heights"]).reshape(t["rows"], t["cols"])
    return lambda x, z: float(
        nd.map_coordinates(h, [[(z - t["z"]) / t["step"]], [(x - t["x"]) / t["step"]]], order=1)[0]
    )


def later(row, outline, grade, h):
    """A building newer than the flight: City height, and a guessed house roof."""
    row["n"] = 1
    if outline.area > 330 or outline.area < 45 or h > 13:
        return
    box = np.array(sh.minimum_rotated_rectangle(outline).exterior.coords)[:4]
    a, b = box[1] - box[0], box[2] - box[1]
    if np.hypot(*a) < np.hypot(*b):
        a, b = b, a
    l, w = np.hypot(*a) / 2, np.hypot(*b) / 2
    if outline.area < 0.62 * 4 * l * w:
        return
    x, z = box.mean(0)
    rise = min(w * 0.55, h * 0.4)
    row["r"] = [[round(float(v), 2) for v in (x, z, l, w, math.atan2(a[1], a[0]), grade + h - rise, grade + h)] + [3]]


def roofs(args, world):
    planes, grade = load(args.grid), dem(world)
    strip = sh.union_all([line.buffer(reach) for line in freeway(world)])
    sh.prepare(strip)
    result, outer = {}, []
    sky = [b for b in json.loads(open(args.skyline).read()) if Polygon(b["p"]).area > 14] if args.skyline else []
    for source, rows in ((0, world["buildings"]), (1, sky)):
        for b in rows:
            outline = Polygon(b["p"]).buffer(0)
            if b["id"] in taken or not strip.intersects(outline):
                continue
            if outline.geom_type != "Polygon":
                outline = max(outline.geoms, key=lambda p: p.area)
            a, c, d, e = outline.bounds
            middle = grade((a + d) / 2, (c + e) / 2)
            row = result[b["id"]] = {"y": round(middle, 2)}
            if source:
                outer.append({"id": b["id"], "h": b["h"], "p": [[round(x, 2), round(z, 2)] for x, z in b["p"]]})
            rows_, cols = planes[2].shape
            if not (left + 9 < a and d < left + cols * cell - 9 and north + 9 < c and e < north + rows_ * cell - 9):
                continue
            # The ground the walls stand on, from returns just outside them.
            i, j = int((a - 6 - left) / cell), int((c - 6 - north) / cell)
            k, l = int((d + 6 - left) / cell), int((e + 6 - north) / cell)
            soil = planes[2][j:l, i:k]
            x, z = np.meshgrid(left + cell * (np.arange(i, k) + 0.5), north + cell * (np.arange(j, l) + 0.5))
            ring = sh.contains_xy(outline.buffer(4.5).difference(outline.buffer(0.7)), x, z) & np.isfinite(soil)
            if ring.sum() > 12:
                row["g"] = [round(float(v), 2) for v in np.percentile(soil[ring], [4, 50, 96])]
            sample = uptown.observed(outline, planes, middle)
            if sample is None or sample[5] < 0.5:
                later(row, outline, middle, b["h"])
                continue
            peak = float(np.nanpercentile(sample[3], 99.5))
            if b["id"] in newer or abs(peak - middle - b["h"]) > max(4.5, 0.34 * b["h"]) and sample[5] < 0.93:
                later(row, outline, middle, b["h"])
                continue
            angle = uptown.heading(outline)
            dz, dx = np.gradient(nd.uniform_filter(sample[4], 5), cell)
            slope = np.hypot(dx, dz)
            inner = nd.binary_erosion(sample[2], iterations=3)
            pitched = ((slope > 0.16) & (slope < 1.7) & inner).sum() / max(1, inner.sum())
            if pitched > (0.45 if outline.area < 900 else 0.5):
                wings = uptown.ridges(outline, sample, angle)
                if wings and max(w[6] - w[5] for w in wings) > 0.7:
                    row["r"] = wings
            if "r" not in row:
                row["t"] = uptown.levels(outline, sample, angle)
    path = root / "src/data/eastAvenue.json"
    path.write_text(json.dumps({"rows": result, "outer": outer}, separators=(",", ":")) + "\n")
    print(len(result), "outlines,", sum("r" in r for r in result.values()), "pitched,",
          sum("t" in r for r in result.values()), "flat,", sum("n" in r for r in result.values()), "newer,",
          len(outer), "beyond the boundary,", path.stat().st_size, "bytes")


def strip_of(world, by):
    area = sh.union_all([line.buffer(by) for line in freeway(world)])
    sh.prepare(area)
    return area


def others(world):
    """Ground of a finished block: police headquarters, Rainey Street, the arena site."""
    near = [Polygon(b["p"]).buffer(9) for b in world["buildings"] if b["id"] in taken and min(q[1] for q in b["p"]) < 2740]
    return sh.union_all(near + [sh.box(486, 725, 610, 832), sh.box(330, 60, 470, 540), sh.box(90, 1480, 235, 1960)])


def standing(world):
    """Every building the game draws near, inside the play boundary and beyond it."""
    return world["buildings"] + json.loads((root / "src/data/eastAvenue.json").read_text())["outer"]


def trees(args, world):
    """Crowns in the 2017 flight that the City inventory has no row for."""
    planes = load(args.grid)
    ground = planes[2]
    fill = nd.distance_transform_edt(~np.isfinite(ground), return_distances=False, return_indices=True)
    soil = nd.minimum_filter(ground[tuple(fill)], 9)
    leaf = np.nan_to_num(planes[5] - soil, nan=0)
    leaf[(leaf > 26) | (leaf < 0)] = 0
    full = nd.grey_closing(leaf, 5)
    smooth = nd.gaussian_filter(full, 2.6)
    top = (smooth == nd.maximum_filter(smooth, 9)) & (smooth > 3.2)
    marks, n = nd.label(top)
    spots = np.array(nd.center_of_mass(top, marks, range(1, n + 1)))
    j, i = np.nonzero(full > 3)
    d, owner = cKDTree(spots).query(np.c_[j, i])
    size = np.bincount(owner[d < 18], minlength=n) * cell**2
    area = strip_of(world, 165)
    walls = sh.union_all([Polygon(b["p"]).buffer(1.3) for b in standing(world)])
    lanes = sh.union_all([
        LineString(r["p"]).buffer(r["w"] / 2 + (0.35 if r.get("foot") else 1.1))
        for r in world["roads"] + world["sidewalks"] if len(r["p"]) > 1
    ])
    # Nothing grows in the roadway, nor between the frontage roads north of its survey.
    lanes = sh.union_all([lanes, roadway([1, 2, 4])[0].buffer(1.2), sh.clip_by_rect(between(world).buffer(1), 60, -1700, 1800, -1400)])
    gone = others(world)
    for g in (walls, lanes, gone):
        sh.prepare(g)
    known = [t[:2] for t in world["trees"]] + [t[:2] for t in json.loads((root / "src/data/uptownTrees.json").read_text())]
    known = cKDTree(known)
    rows = []
    for (b, a), s in zip(spots, size):
        x, z = left + (a + 0.5) * cell, north + (b + 0.5) * cell
        if not sh.contains_xy(area, x, z) or z > 2760:
            continue
        h = float(np.percentile(full[max(0, int(b) - 5) : int(b) + 6, max(0, int(a) - 5) : int(a) + 6], 88))
        r = math.sqrt(s / math.pi)
        if h < 3.8 or r < 1.3:
            continue
        spot = None
        for step in (0, 1, 1.8, 2.6):
            for turn in range(8 if step else 1):
                u, v = x + step * math.cos(turn * math.pi / 4), z + step * math.sin(turn * math.pi / 4)
                if not any(sh.contains_xy(g, u, v) for g in (walls, lanes, gone)):
                    spot = u, v
                    break
            if spot:
                break
        if not spot or known.query(spot)[0] < 4.2 or any(math.hypot(spot[0] - q[0], spot[1] - q[1]) < 3.6 for q in rows[-500:]):
            continue
        rows.append([round(spot[0], 1), round(spot[1], 1), round(h, 1), round(min(r, 8.5) / 1.5, 1)])
    path = root / "src/data/eastAvenueTrees.json"
    rows.sort(key=lambda r: r[1])
    x0, last, out = math.floor(min(r[0] for r in rows)), math.floor(rows[0][1]) * 10, bytearray()
    first = last / 10
    for x, z, h, r in rows:
        out += struct.pack("<HBBB", round((x - x0) * 10), round(z * 10) - last, round(h * 5), round(r * 10))
        last = round(z * 10)
    path.write_text(json.dumps({"x": x0, "z": first, "data": base64.b64encode(out).decode()}, separators=(",", ":")) + "\n")
    print(len(rows), "crowns", path.stat().st_size, "bytes")


kinds = {
    "Paved Parking": 0, "Paved Alley": 0, "Open Storage": 0,
    "Paved Driveway": 1, "Patio": 1, "Courtyard": 1, "Pavement": 1, "Uncovered Deck": 1, "Miscellaneous": 1,
    "Unpaved Parking": 2, "Unpaved Driveway": 2, "Compacted Soil": 2, "Gravel/Sandpit": 2, "Railroad Ballast": 2,
    "In Ground Pool": 3,
}


def parts(g, least=1.5):
    return [p for p in (g.geoms if hasattr(g, "geoms") else [g]) if p.geom_type == "Polygon" and p.area > least]


def lines_(rows, corner):
    """Decimetre lines from the corner: a count and a start, then byte steps; -128 leads a long one."""
    out = bytearray()
    for row in rows:
        q = [(int(x) - corner[0], int(z) - corner[1]) for x, z in row]
        out += struct.pack("<Hhh", len(q), *q[0])
        for (a, b), (c, d) in zip(q, q[1:]):
            out += struct.pack("<bb", c - a, d - b) if max(abs(c - a), abs(d - b)) < 128 else struct.pack("<bhh", -128, c - a, d - b)
    return base64.b64encode(out).decode()


def outline(polygon):
    """The rings of one lot in decimetres, without repeats; a line of one point ends it."""
    out = []
    for ring in [polygon.exterior, *polygon.interiors]:
        q = [(round(u * 10), round(v * 10)) for u, v in ring.coords[:-1]]
        q = [v for i, v in enumerate(q) if v != q[i - 1]]
        # Points on a straight run add nothing to a flat sheet.
        keep = [v for i, v in enumerate(q) if (v[0] - q[i - 1][0]) * (q[(i + 1) % len(q)][1] - v[1]) != (v[1] - q[i - 1][1]) * (q[(i + 1) % len(q)][0] - v[0])]
        if len(keep) > 2:
            out.append(keep)
        elif not out:
            return []
    return [*out, [out[0][0]]]


letters = [chr(c) for c in range(35, 127) if c != 92]


def raster_(code, cells, cols, n):
    """Whole numbers as misses from the median guess, two to a character; see eastAvenuePack.ts."""
    known, miss = np.zeros((code.shape[0] + 1, code.shape[1] + 1), int), []
    for c in cells:
        for y in range(c // cols * n, c // cols * n + n):
            for x in range(c % cols * n, c % cols * n + n):
                l, u, d = known[y + 1, x], known[y, x + 1], known[y, x]
                v = int(code[y, x])
                miss.append(int(v - max(min(l, u), min(max(l, u), l + u - d))))
                known[y + 1, x + 1] = v
    out, i = [], 0
    while i < len(miss):
        if abs(miss[i]) < 5 and i + 1 < len(miss) and abs(miss[i + 1]) < 5:
            out.append(letters[(miss[i] + 4) * 9 + miss[i + 1] + 4])
            i += 2
        else:
            v = miss[i] + 4096
            out += [letters[81], letters[v // 91], letters[v % 91]]
            i += 1
    return "".join(out)


def stalls(lot):
    """Rows of stall lines inside one lot: x, z, heading, line count and side."""
    if lot.area < 260:
        return []
    box = np.array(sh.minimum_rotated_rectangle(lot).exterior.coords)[:4]
    o, a, b = box[0], box[1] - box[0], box[3] - box[0]
    if np.hypot(*a) < np.hypot(*b):
        a, b = b, a
    A, B = np.hypot(*a), np.hypot(*b)
    u, v = a / A, b / B
    inner = lot.buffer(-0.35)
    sh.prepare(inner)
    if B < 13:
        starts = [0.5]
    else:
        n = max(1, round(B / 18.6))
        starts = [t for k in range(n) for t in (B * k / n + 0.35, B * (k + 1) / n - 5.55)]
    rows, count = [], int(A / 2.7)
    for at in starts:
        run = 0
        for k in range(count + 2):
            p = o + u * (0.6 + k * 2.7) + v * at
            q = p + v * 5.2
            if k <= count and sh.contains_xy(inner, *p) and sh.contains_xy(inner, *q):
                run += 1
                continue
            if run > 3:
                s = o + u * (0.6 + (k - run) * 2.7) + v * at
                rows.append([round(float(s[0]), 1), round(float(s[1]), 1), round(math.atan2(u[1], u[0]), 3), run,
                             1 if u[0] * v[1] - u[1] * v[0] > 0 else -1])
            run = 0
    return rows


def roadway(kinds_):
    """The freeway sheet's triangles of the given kinds, and the 10 m cells it owns."""
    d = json.loads((root / "src/data/freeway.json").read_text())
    words = lambda v: np.frombuffer(base64.b64decode(v), "<u2")
    g = d["ground"]
    xz = np.c_[words(g["x"]) * d["unit"][0] + d["origin"][0], words(g["z"]) * d["unit"][0] + d["origin"][1]]
    tri = words(g["index"]).reshape(-1, 3)[np.isin(np.frombuffer(base64.b64decode(g["kind"]), np.uint8), kinds_)]
    return sh.union_all(sh.make_valid(sh.polygons(xz[tri]))).buffer(0.01), words(d["cells"]).reshape(-1, 2).astype(int)


def between(world, reach=38):
    """The ground between the two frontage roads."""
    return sh.union_all([l.buffer(5.5) for l in freeway(world)]).buffer(reach).buffer(-reach)


def lots(args, world):
    cover = json.loads(open(args.cover).read())
    to_local = lambda q: np.c_[(q[:, 0] + 97.74) * 96200, (30.2747 - q[:, 1]) * 110980]
    area, keep = strip_of(world, 140), others(world)
    walls = sh.union_all([Polygon(b["p"]).buffer(0.02) for b in standing(world) if area.intersects(Polygon(b["p"]))])
    lanes = sh.union_all([LineString(r["p"]).buffer(r["w"] / 2 + 0.02, cap_style="flat")
                          for r in world["roads"] if len(r["p"]) > 1 and area.intersects(LineString(r["p"]))])
    walks = sh.union_all([LineString(r["p"]).buffer(r["w"] / 2, cap_style="flat")
                          for r in world["sidewalks"] if len(r["p"]) > 1 and area.intersects(LineString(r["p"]))])
    layers, whole = {k: [] for k in range(4)}, []
    for f in cover:
        g = sh.transform(shape(f["geometry"]), to_local).buffer(0)
        kind = f["properties"]["FEATURE"]
        if kind not in ("Structure", "Bridge"):
            whole.append(g)
        if kind in kinds and area.intersects(g) and g.representative_point().y < 2740:
            layers[kinds[kind]].append(g)
    solid = sh.union_all(whole + [walls, lanes, walks]).buffer(0.35)
    out, used = {}, sh.union_all([walls, lanes, keep, roadway([1, 2, 4, 5])[0], between(world)])
    for kind in (3, 0, 1, 2):
        pad = sh.union_all(layers[kind]).buffer(0.06).simplify(0.14)
        if kind:
            pad = pad - walks
        pad = pad - used
        used = sh.union_all([used, pad.buffer(-0.02)])
        for p in parts(pad.buffer(-0.12).buffer(0.12, join_style="mitre"), 2.2):
            c = p.representative_point()
            row = out.setdefault(f"{math.floor(c.x / 240)},{math.floor(c.y / 240)}", {})
            row.setdefault(str(kind), []).extend(outline(p.simplify(0.15)))
            if kind:
                continue
            row.setdefault("s", []).extend(stalls(p))
            # A raised kerb only where the lot meets planting.
            q = p.buffer(0.3)
            beyond = sh.clip_by_rect(solid, *q.buffer(1).bounds) - q
            for ring in [p.exterior, *p.interiors]:
                line = LineString(ring.coords).simplify(0.2) - beyond
                for l in getattr(line, "geoms", [line]):
                    if l.geom_type == "LineString" and l.length > 2:
                        row.setdefault("k", []).append([[round(v * 10) for v in q] for q in l.coords])
    count = {k: sum(len(q) == 1 for r in out.values() for q in r.get(k, [])) for k in "0123"}
    for key, row in out.items():
        # Decimetres from the cell's corner.
        corner = [int(v) * 2400 for v in key.split(",")]
        for kind in "0123k":
            if kind in row:
                row[kind] = lines_(row[kind], corner)
    path = root / "src/data/eastAvenueLots.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print(len(out), "cells", path.stat().st_size, "bytes", count,
          sum(s[3] for r in out.values() for s in r.get("s", [])), "stall lines")


def ground(args, world):
    """Correct the 10 m terrain beside the freeway to the flight's bare ground.

    Nodes stand 2.5 m apart in the 10 m cells that miss by a quarter metre or
    more. The roadway between the frontage roads has its own elevation data."""
    planes = load(args.grid)
    t = world["terrain"]
    h = np.array(t["heights"]).reshape(t["rows"], t["cols"])
    pitch, n = 2.5, 4
    soil = planes[2]
    known = np.isfinite(soil)
    # Mean of the returns within a metre, then the nearest known value.
    k = 5
    mean = nd.uniform_filter(np.where(known, soil, 0), k) / np.maximum(nd.uniform_filter(known.astype(float), k), 1e-6)
    seen = nd.uniform_filter(known.astype(float), k) > 0.05
    away, near = nd.distance_transform_edt(~seen, return_indices=True)
    smooth = nd.gaussian_filter(mean[tuple(near)], 3)
    level = np.where(seen, mean, smooth)
    area = strip_of(world, 128)
    # The freeway's own sheet meets the plain 10 m terrain at its border.
    own = roadway([1])[1]
    zone = sh.union_all([sh.box(t["x"] + c * 10, t["z"] + r * 10, t["x"] + c * 10 + 10, t["z"] + r * 10 + 10) for c, r in own])
    keep = others(world)
    x0, z0 = 60 + 10, -1700 + 50
    cols, rows_ = 170, 436
    gx, gz = x0 + pitch * np.arange(cols * n + 1), z0 + pitch * np.arange(rows_ * n + 1)
    X, Z = np.meshgrid(gx, gz)
    u, v = (X - t["x"]) / t["step"], (Z - t["z"]) / t["step"]
    dem_ = nd.map_coordinates(h, [v, u], order=1)
    j, i = np.rint((Z - north) / cell - 0.5).astype(int), np.rint((X - left) / cell - 0.5).astype(int)
    delta = level[j, i] - dem_
    pts = sh.points(X, Z)
    inside_ = sh.contains(area, pts) & (Z < 2690)
    weight = np.clip(sh.distance(pts, zone) / 7, 0, 1) * inside_ * np.clip(sh.distance(pts, keep) / 8, 0, 1)
    weight *= np.clip(sh.distance(pts, area.boundary) / 14, 0, 1) * np.clip(1 - away[j, i] * cell / 40, 0, 1)
    delta = np.clip(delta * weight, -5, 5)
    big = np.zeros((rows_, cols), bool)
    for a in range(rows_):
        for b in range(cols):
            q = delta[a * n : a * n + n + 1, b * n : b * n + n + 1]
            big[a, b] = np.percentile(np.abs(q), 88) > 0.3
    big = nd.binary_dilation(big) & (np.abs(nd.maximum_filter(np.abs(delta)[:-1:n, :-1:n], 3)) > 0.1)
    # Fade to nothing where refined cells end, so the coarse edges still meet.
    fine = np.zeros_like(delta, bool)
    for a, b in zip(*np.nonzero(big)):
        fine[a * n : a * n + n + 1, b * n : b * n + n + 1] = True
    outside = np.zeros_like(fine)
    for a, b in zip(*np.nonzero(~big)):
        outside[a * n : a * n + n + 1, b * n : b * n + n + 1] = True
    fade = np.clip(nd.distance_transform_edt(~outside) * pitch / 6, 0, 1)
    delta *= np.where(fine, fade, 0)
    code = np.rint(delta * 20).astype(np.int8)
    cells = [(int(a) * cols + int(b)) for a, b in zip(*np.nonzero(big))]
    # Cells as run lengths over the raster.
    runs, last = [], -1
    for c in cells:
        if c == last + 1 and runs:
            runs[-1][1] += 1
        else:
            runs.append([c - last - 1, 1])
        last = c
    out = {"x": x0, "z": z0, "cols": cols, "rows": rows_, "runs": [v for r in runs for v in r], "data": raster_(code, cells, cols, n)}
    path = root / "src/data/eastAvenueLevel.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    left_ = np.abs((level[j, i] - dem_ - delta))[weight > 0.99]
    print(len(cells), "cells", path.stat().st_size, "bytes; error left p50 p90 p99", np.percentile(left_, [50, 90, 99]).round(2),
          "before", np.percentile(np.abs(level[j, i] - dem_)[weight > 0.99], [50, 90, 99]).round(2))


def paint(args, world):
    """Repaint the banks beside the freeway in the two ground pictures.

    Both pictures predate the surveyed sheet, so lanes, lots and medians showed
    through the grass. Only the concrete slopes that the City mapped stay, with
    clean edges that reach the roadway."""
    from rasterio import open as raster
    from rasterio.features import rasterize
    from rasterio.transform import Affine

    sheet = sh.union_all([roadway([k])[0] for k in range(6)]).buffer(0.8)
    solid = roadway([1, 2, 3, 4, 5])[0]
    to_local = lambda q: np.c_[(q[:, 0] + 97.74) * 96200, (30.2747 - q[:, 1]) * 110980]
    concrete = [sh.transform(shape(f["geometry"]), to_local).buffer(0) for f in json.loads(open(args.cover).read())
                if f["properties"]["FEATURE"] == "Pavement"]
    concrete = [g for g in concrete if g.intersects(sheet)]
    # Drop slivers, then close the narrow gaps left along the road's edge.
    concrete = sh.union_all(concrete).intersection(sheet).buffer(-1.2).buffer(1.2)
    near_ = solid.intersection(concrete.buffer(8))
    concrete = sh.union_all([concrete, near_]).buffer(1.5).buffer(-1.5).difference(solid)
    concrete = sh.union_all(parts(concrete.buffer(-0.5).buffer(0.5), 40)).simplify(0.3)
    # Reach a little under the asphalt and the walls.
    concrete = concrete.union(concrete.buffer(1.2).intersection(solid)).intersection(sheet)
    grass = roadway([0])[0].difference(concrete)
    path = root / "public/surfaces/pavement.webp"
    def read(path):
        with raster(path) as src:
            return np.moveaxis(src.read(), 0, -1)

    def write(path, img):
        if path.suffix == ".webp":
            return Image.fromarray(img).save(path, "WEBP", lossless=True, quality=100, method=6)
        with raster(path, "w", driver="PNG", width=img.shape[1], height=img.shape[0], count=3, dtype="uint8", zlevel=9) as out:
            out.write(np.moveaxis(img, -1, 0))

    bands = read(path)
    inside_ = rasterize([sheet], out_shape=(4096, 3488), transform=Affine(1.05, 0, -2096.8, 0, 1.05, -1680), dtype="uint8")
    # Sixteen samples to a pixel smooth the edges.
    fine = rasterize([concrete], out_shape=(4096 * 4, 3488 * 4), transform=Affine(1.05 / 4, 0, -2096.8, 0, 1.05 / 4, -1680), dtype="uint8")
    slab = np.rint(fine.reshape(4096, 4, 3488, 4).mean((1, 3)) * 186).astype(np.uint8)
    for k, at in enumerate((0, 1152, 2304)):
        band, here = bands[..., k], inside_[:, at : at + 1184] > 0
        band[here] = slab[:, at : at + 1184][here]
    write(path, bands)
    path = root / "public/surfaces/cover.png"
    img = read(path)
    size = Affine(5000 / img.shape[1], 0, -2500, 0, 5750 / img.shape[0], -2400)
    zone, near, bank = (rasterize([g], out_shape=img.shape[:2], transform=size, dtype="uint8", all_touched=t) > 0
                        for g, t in ((sheet, False), (strip_of(world, 140), False), (grass, True)))
    green = int(np.median(img[near & ~zone & (img[..., 0] < 20)][:, 1]))
    img[zone & bank] = (0, green, 0)
    img[zone & ~bank, 0] = 0
    write(path, img)
    print("grass", green, "concrete m2", round(concrete.area), "cover pixels", int((zone & bank).sum()))


# Businesses with a sign on a pole beside the freeway.
pylons = """486605 508206 591998 652720 652563 611797 527841 657371 622591 676568 591536 551262 699620 549475 594279
718635 592812 614707""".split()


def l_name(world, line):
    return next(r["name"] for r in world["roads"] if len(r["p"]) == len(line.coords) and tuple(r["p"][0]) == line.coords[0])


def walls_(args, world):
    """Retaining walls: narrow steps of a metre or more in the bare ground.

    Each is a line of [x, z, foot, crown] every few metres with the low side on its right."""
    soil = load(args.grid)[2]
    known = np.isfinite(soil)
    count = nd.uniform_filter(known.astype(float), 3)
    mean = nd.uniform_filter(np.where(known, soil, 0), 3) / np.maximum(count, 1e-6)
    away, near = nd.distance_transform_edt(count < 0.05, return_indices=True)
    level = mean[tuple(near)]
    gz, gx = np.gradient(level)
    high, low = nd.maximum_filter(level, 5), nd.minimum_filter(level, 5)
    marks, _ = nd.label((high - low > 1.15) & (away * cell < 2), np.ones((3, 3)))
    t = world["terrain"]
    own = [sh.box(t["x"] + c * 10, t["z"] + r * 10, t["x"] + c * 10 + 10, t["z"] + r * 10 + 10) for c, r in roadway([1])[1]]
    off = sh.union_all([Polygon(b["p"]).buffer(1.4) for b in standing(world)] + own + [others(world), between(world)]
                       # The creek has banks of its own.
                       + [LineString(c["p"] if isinstance(c, dict) else c).buffer(16) for c in world["creeks"]]
                       + [LineString(r["p"]).buffer(r["w"] / 2 + 0.6) for r in world["roads"] + world["sidewalks"] if len(r["p"]) > 1])
    area = strip_of(world, 125)
    sh.prepare(off), sh.prepare(area)
    out = []
    for n, part in enumerate(nd.find_objects(marks), 1):
        j, i = np.nonzero(marks[part] == n)
        if len(j) < 24:
            continue
        j, i = j + part[0].start, i + part[1].start
        x, z = left + (i + 0.5) * cell, north + (j + 0.5) * cell
        q = np.c_[x, z]
        mid = q.mean(0)
        axis = np.linalg.svd(q - mid, full_matrices=False)[2]
        a, d = ((q - mid) @ axis.T).T
        # Uphill side, from the slope of the ground itself.
        up = np.sign((np.c_[gx[j, i], gz[j, i]] @ axis[1]).mean()) or 1
        run, bins = [], np.arange(a.min(), a.max() + 3, 3)
        for u, v in zip(bins, bins[1:]):
            k = (a >= u) & (a < v)
            m = np.median(d[k]) if k.sum() > 4 else None
            at = mid + axis[0] * (u + v) / 2 + axis[1] * (m or 0)
            good = m is not None and np.abs(d[k] - m).mean() < 0.95 and z.max() < 2690 and area.contains(Point(at)) and not off.contains(Point(at))
            if good:
                foot, crown = np.percentile(low[j[k], i[k]], 30), np.percentile(high[j[k], i[k]], 70)
                good = 0.9 < crown - foot < 6
            if good:
                run.append([round(at[0], 1), round(at[1], 1), round(foot, 2), round(crown, 2)])
            if run and (not good or v == bins[-1]):
                if len(run) > 3:
                    p = np.array(run)
                    for c in (2, 3):
                        p[:, c] = nd.uniform_filter1d(p[:, c], 3, mode="nearest").round(2)
                    p[:, :2] = np.c_[[nd.uniform_filter1d(p[:, c], 3, mode="nearest") for c in (0, 1)]].T.round(1)
                    along = p[-1, :2] - p[0, :2]
                    # Uphill must lie to the left of travel, which is -z when heading east.
                    if (along[0] * axis[1][1] - along[1] * axis[1][0]) * up > 0:
                        p = p[::-1]
                    out.append([v for r in p.tolist() for v in r])
                run = []
    return out


def site(args, world):
    """Fences, walls, courts, billboards and lot lamps, mostly as OpenStreetMap places them."""
    elements = json.loads(open(args.osm).read())["elements"]
    local = lambda q: ((q["lon"] + 97.74) * 96200, (30.2747 - q["lat"]) * 110980)
    point = {e["id"]: local(e) for e in elements if e["type"] == "node" and "lat" in e}
    roads = freeway(world)
    axis, keep = sh.union_all(roads), others(world)
    walls = sh.union_all([Polygon(b["p"]).buffer(0.2) for b in standing(world) if axis.distance(Polygon(b["p"])) < 220])
    lanes = sh.union_all([LineString(r["p"]).buffer(r["w"] / 2 + 0.3) for r in world["roads"] + world["sidewalks"]
                          if len(r["p"]) > 1 and axis.distance(LineString(r["p"])) < 220])
    lanes = sh.union_all([lanes, roadway([1, 2, 4])[0].buffer(0.5), between(world)])
    out = {"fence": [], "court": [], "field": [], "board": [], "lamp": [], "sign": [], "shrub": [], "grave": [], "garden": [], "wall": walls_(args, world) if args.grid else []}
    flat = lambda q: [round(v, 1) for xz in q for v in xz]
    for e in elements:
        t = e.get("tags") or {}
        ring = [local(q) for q in e.get("geometry", []) if q] or [point[n] for n in e.get("nodes", []) if n in point]
        if t.get("advertising") == "billboard" and "lat" in e:
            at = Point(local(e))
            road = min(roads, key=lambda l: l.distance(at))
            if road.distance(at) > 150:
                continue
            k = road.project(at)
            a, b = road.interpolate(max(0, k - 5)), road.interpolate(min(road.length, k + 5))
            out["board"].append([round(at.x, 1), round(at.y, 1), round(math.atan2(b.y - a.y, b.x - a.x), 3)])
        if len(ring) < 2 or axis.distance(LineString(ring)) > 130:
            continue
        line = LineString(ring)
        if t.get("sport") == "tennis":
            out["court"].append(flat(ring[:4]))
        elif t.get("sport") == "american_football" and "Indoor" not in t.get("name", ""):
            out["field"].append(flat(ring[:-1]))
        if t.get("name") == "Mount Calvary Cemetery":
            out["grave"] = flat(ring[:-1])
        if t.get("landuse") == "allotments":
            out["garden"] = flat(ring[:-1])
        kind = {"fence": 0, "wall": 2, "retaining_wall": 3}.get(t.get("barrier"))
        if kind is None or keep.contains(line.centroid):
            continue
        if kind == 0 and t.get("fence_type") in ("railing", "steel"):
            kind = 1
        if "Cemetery" in t.get("name", ""):
            kind = 1
        rest = line.simplify(0.25) - walls - lanes
        for l in getattr(rest, "geoms", [rest]):
            if l.geom_type == "LineString" and l.length > 1.5:
                out["fence"].append([kind, *flat(l.coords)])
    # Lot lamps stand at the edges of the larger lots, about 30 m apart.
    to_local = lambda q: np.c_[(q[:, 0] + 97.74) * 96200, (30.2747 - q[:, 1]) * 110980]
    for f in json.loads(open(args.cover).read()):
        if f["properties"]["FEATURE"] != "Paved Parking":
            continue
        g = sh.transform(shape(f["geometry"]), to_local).buffer(0)
        if g.area < 700 or axis.distance(g) > 125 or keep.contains(g.representative_point()) or g.representative_point().y > 2740:
            continue
        for p in parts(g.buffer(-0.7), 500):
            edge = p.exterior
            for k in range(max(1, round(edge.length / 34))):
                q = edge.interpolate((k + 0.5) * 34)
                if walls.distance(q) < 1 or lanes.distance(q) < 0.6 or any(math.hypot(q.x - a, q.y - b) < 22 for a, b, _ in out["lamp"]):
                    continue
                c = p.representative_point()
                out["lamp"].append([round(q.x, 1), round(q.y, 1), round(math.atan2(c.y - q.y, c.x - q.x), 2)])
    rows = {b["id"]: Polygon(b["p"]) for b in world["buildings"]}
    # Pole signs stand between a business and the frontage road.
    solid = sh.union_all([walls, lanes])
    sh.prepare(solid)
    for i in pylons:
        c, best = rows[i].centroid, None
        for du in range(-34, 35, 2):
            for dv in range(-34, 35, 2):
                q = Point(c.x + du, c.y + dv)
                if solid.distance(q) < 1.7 or any(math.hypot(q.x - a[1], q.y - a[2]) < 14 for a in out["sign"]):
                    continue
                score = axis.distance(q) + 0.35 * q.distance(rows[i])
                if best is None or score < best[0]:
                    best = score, q
        if best:
            q = best[1]
            road = min(roads, key=lambda l: l.distance(q))
            k = road.project(q)
            a, b = road.interpolate(max(0, k - 5)), road.interpolate(min(road.length, k + 5))
            out["sign"].append([i, round(q.x, 1), round(q.y, 1), round(math.atan2(b.y - a.y, b.x - a.x), 3)])
    # Shrubs on the unpaved verge between the frontage roads and the lots.
    paved = sh.union_all([sh.transform(shape(f["geometry"]), to_local).buffer(0) for f in json.loads(open(args.cover).read())
                          if f["properties"]["FEATURE"] not in ("Unpaved Athletic Field", "Open Space")] + [walls, lanes, keep])
    sh.prepare(paved)
    edge = sh.union_all([l.buffer(26) for l in roads if "SVRD" in l_name(world, l)]) - sh.union_all([l.buffer(7) for l in roads])
    sh.prepare(edge)
    chance = np.random.default_rng(35)
    a, b, c, d = edge.bounds
    for x in np.arange(a, c, 6.0):
        for z in np.arange(b, min(d, 2700), 6.0):
            u, v = x + chance.uniform(-2.6, 2.6), z + chance.uniform(-2.6, 2.6)
            if chance.random() < 0.34 and sh.contains_xy(edge, u, v) and paved.distance(Point(u, v)) > 0.9:
                out["shrub"].append([round(u, 1), round(v, 1)])
    path = root / "src/data/eastAvenueSite.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    print({k: len(v) for k, v in out.items()}, path.stat().st_size, "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("step", choices=["roofs", "trees", "lots", "site", "ground", "paint"])
    parser.add_argument("--grid")
    parser.add_argument("--skyline")
    parser.add_argument("--cover")
    parser.add_argument("--osm")
    args = parser.parse_args()
    world = json.loads((root / "public/data/world.json").read_bytes())
    globals()[args.step](args, world)
