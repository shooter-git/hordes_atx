"""Fit roof levels, pitched roofs and campus canopy north of 15th Street.

Read the City outlines in public/data/world.json and the pinned 2017 USGS
tiles. Every elevation is metres above the same lake datum as the DEM. City
outlines trace the lean of the 2023 imagery, so slide each older roof by up to
3.5 m before measuring it. Records without enough returns are left out and
the game falls back to the City height.

    python pipeline/uptown.py [--grid cached.npz]
"""

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
import shapely as sh
from affine import Affine
from rasterio import features
from scipy import ndimage as nd
from shapely import affinity
from shapely.geometry import LineString, Polygon, box

from city_scan import base, cell, empty, lake, root, scan

left, north, right, south = -1260, -1700, 1220, -250
# Modelled elsewhere, or rebuilt by a dedicated module.
skip = {
    "597128", "683590", "652349", "699919", "610756", "718615", "720180",
    "529634", "714471", "732528", "484112", "470235", "507353", "466687",
    "464845", "527965", "504223", "699570", "734466", "528705", "487501",
    "587403", "719571",
}


def tiles(cache):
    if cache and Path(cache).exists():
        g = np.load(cache)
        planes = {k: g[f"c{k}"] for k in (2, 5, 6)}
    else:
        rows, cols = int((south - north) / cell), int((right - left) / cell)
        planes = {k: np.full((rows, cols), empty, dtype=np.int16) for k in (2, 5, 6)}
        sources = json.loads((root / "pipeline/sources.json").read_bytes())
        for name, row in (sources["files"] | sources["surveyFiles"]).items():
            if name.endswith(".laz"):
                scan(root / "raw" / name, row, (left, north, cols, rows), planes)
        if cache:
            np.savez_compressed(cache, **{f"c{k}": v for k, v in planes.items()})
    return {k: np.where(v > empty, v * 0.01 + base - lake, np.nan) for k, v in planes.items()}


def polygons(shape, least=4):
    group = shape.geoms if hasattr(shape, "geoms") else [shape]
    return [p for p in group if p.geom_type == "Polygon" and p.area > least]


def heading(shape):
    d = np.diff(np.array(shape.exterior.coords), axis=0)
    turn = np.arctan2(d[:, 1], d[:, 0])
    return float(np.angle((np.hypot(*d.T) * np.exp(4j * turn)).sum()) / 4)


def square(shape, tolerance=1.1):
    """In the building's own frame, pull near-axis edges onto the axes."""
    shape = shape.simplify(tolerance)
    whole = box(*shape.bounds)
    if shape.area > 0.9 * whole.area:
        return whole
    q = list(shape.exterior.coords)[:-1]
    n = len(q)
    kind = []
    for i in range(n):
        dx, dz = q[(i + 1) % n][0] - q[i][0], q[(i + 1) % n][1] - q[i][1]
        kind.append(1 if abs(dz) < 0.35 * abs(dx) else 0 if abs(dx) < 0.35 * abs(dz) else None)
    middle = lambda k, axis: (q[k][axis] + q[(k + 1) % n][axis]) / 2
    out = []
    for i in range(n):
        p = list(q[i])
        for k in ((i - 1) % n, i):
            if kind[k] is not None:
                p[kind[k]] = middle(k, kind[k])
        out.append(p)
    fitted = Polygon(out).buffer(0)
    pieces = polygons(fitted)
    if not pieces:
        return shape
    fitted = max(pieces, key=lambda p: p.area)
    return fitted if 0.8 < fitted.area / shape.area < 1.25 else shape


# Rebuilt after the flight on much the same outline.
REPLACED = {"726333"}
# Read by hand where racks and shade structures break up the scan.
HAND = {"463679": 51.3}
# Trees taken out for the 2023 museum plaza.
CLEARED = Polygon([(180, -681), (184, -676), (207, -668), (214, -743), (199, -743)])


def observed(outline, planes, grade, pad=8):
    """The older roof under this outline, moved onto it and filled to its edge."""
    x0, z0, x1, z1 = outline.bounds
    i, j = max(0, int((x0 - pad - left) / cell)), max(0, int((z0 - pad - north) / cell))
    k, l = int((x1 + pad - left) / cell) + 1, int((z1 + pad - north) / cell) + 1
    roof = planes[6][j:l, i:k]
    x, z = np.meshgrid(
        left + cell * (np.arange(i, i + roof.shape[1]) + 0.5),
        north + cell * (np.arange(j, j + roof.shape[0]) + 0.5),
    )
    inside = sh.contains_xy(outline, x, z)
    found = np.isfinite(roof) & (roof > grade + 1.8)
    if found.sum() < 30 or not inside.any():
        return None
    best = max(
        (
            ((inside & np.roll(found, (b, a), (0, 1))).sum() - 0.15 * math.hypot(a, b), a, b)
            for a in range(-7, 8)
            for b in range(-7, 8)
        )
    )
    roof, found = (np.roll(m, (best[2], best[1]), (0, 1)) for m in (roof, found))
    cover = (found & inside).sum() / inside.sum()
    seen = np.where(found & inside, roof, np.nan)
    nearest = nd.distance_transform_edt(~np.isfinite(seen), return_distances=False, return_indices=True)
    full = nd.median_filter(seen[tuple(nearest)], 5)
    return x, z, inside, seen, full, cover


def levels(outline, sample, angle):
    """Nested flat roofs. The first covers the outline, later ones rise from it."""
    x, z, inside, _, full, _ = sample
    values = full[inside]
    count, edges = np.histogram(values, np.arange(np.floor(values.min()) - 1, values.max() + 2, 0.5))
    count = np.convolve(count, [0.5, 1, 0.5], "same")
    peaks = []
    for i in np.argsort(-count):
        h = edges[i] + 0.25
        if count[i] < max(60, 0.02 * inside.sum()):
            break
        if all(abs(h - p) > 2.2 for p in peaks):
            peaks.append(h)
    peaks = np.array(sorted(peaks) or [float(np.median(values))])
    label = nd.median_filter(np.abs(full[..., None] - peaks).argmin(-1), 9)
    pivot = outline.centroid
    local = affinity.rotate(outline, -angle, origin=pivot, use_radians=True)
    outside = box(*local.buffer(20).bounds).difference(local)
    first = inside & (label == 0)
    rows = [[round(float(np.median(full[first])) if first.any() else float(peaks[0]), 2), None]]
    grid = Affine(cell, 0, x[0, 0] - cell / 2, 0, cell, z[0, 0] - cell / 2)
    for k in range(1, len(peaks)):
        zones, n = nd.label(nd.binary_opening(inside & (label >= k), iterations=2))
        for t in range(1, n + 1):
            zone = zones == t
            own = zone & (label == k)
            if zone.sum() * cell**2 < 22 or own.sum() * cell**2 < 12:
                continue
            ring = max(
                (Polygon(s["coordinates"][0]) for s, _ in features.shapes(zone.astype(np.uint8), mask=zone, transform=grid)),
                key=lambda p: p.area,
            )
            ring = square(affinity.rotate(ring, -angle, origin=pivot, use_radians=True))
            # Meet the outer wall wherever a level comes within 3 m of it.
            ring = ring.union(outside).buffer(1.5, join_style=2).buffer(-1.5, join_style=2).intersection(local)
            pieces = polygons(ring)
            if pieces:
                ring = max(pieces, key=lambda p: p.area).simplify(0.25)
                ring = affinity.rotate(ring, angle, origin=pivot, use_radians=True)
                rows.append([
                    round(float(np.median(full[own])), 2),
                    [[round(a, 2), round(b, 2)] for a, b in ring.exterior.coords[:-1]],
                ])
    return rows


def largest(mask, value):
    """Among the rectangles inside mask, the one holding the most of value."""
    rows, cols = mask.shape
    total = np.pad(value.cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    tall = np.zeros(cols, int)
    best = (0, None)
    for r in range(rows):
        tall = np.where(mask[r], tall + 1, 0)
        stack = []
        for c in range(cols + 1):
            h = tall[c] if c < cols else 0
            start = c
            while stack and stack[-1][1] >= h:
                start, s = stack.pop()
                a, b, i, j = start, c, r + 1 - s, r + 1
                if min(b - a, j - i) >= 5:
                    v = total[j, b] - total[i, b] - total[j, a] + total[i, a]
                    if v > best[0]:
                        best = (v, (a, i, b, j))
            if h:
                stack.append((start, h))
    return best


def ridges(outline, sample, angle):
    """Hipped and gabled wings as [x, z, half length, half width, turn, eave, ridge, gables]."""
    x, z, _, _, full, _ = sample
    pivot = outline.centroid
    local = affinity.rotate(outline, -angle, origin=pivot, use_radians=True).buffer(0.2, join_style=2)
    a, b, c, d = local.bounds
    u, v = np.meshgrid(np.arange(a + 0.25, c, 0.5), np.arange(b + 0.25, d, 0.5))
    mask = sh.contains_xy(local, u, v)
    cs, sn = math.cos(angle), math.sin(angle)
    X = pivot.x + (u - pivot.x) * cs - (v - pivot.y) * sn
    Z = pivot.y + (u - pivot.x) * sn + (v - pivot.y) * cs
    h = nd.map_coordinates(full, [(Z - z[0, 0]) / cell, (X - x[0, 0]) / cell], order=1, mode="nearest")
    rest = mask.astype(float)
    wings = []
    while len(wings) < 6:
        gain, found = largest(mask, rest)
        if not found or gain * 0.25 < max(8, 0.045 * mask.sum() * 0.25):
            break
        i, j, k, l = found
        rest[j:l, i:k] = 0
        patch = h[j:l, i:k]
        rows, cols = patch.shape
        along = np.median(patch[rows // 2 - 1 : rows // 2 + 1, cols // 5 : max(cols // 5 + 1, cols - cols // 5)])
        across = np.median(patch[rows // 5 : max(rows // 5 + 1, rows - rows // 5), cols // 2 - 1 : cols // 2 + 1])
        turned = across > along + 0.35 if cols > rows else across > along - 0.35 and cols < rows
        if cols < rows * 0.72:
            turned = True
        if turned:
            patch = patch.T
            rows, cols = patch.shape
        line = patch[max(0, rows // 2 - 2) : rows // 2 + 2]
        ridge = float(np.percentile(line[:, cols // 5 : max(cols // 5 + 1, cols - cols // 5)], 75))
        rim = np.concatenate([patch[1:3].ravel(), patch[-3:-1].ravel()])
        eave = float(np.percentile(rim, 25))
        gables = sum(
            bit
            for bit, end in ((1, line[:, 1:3]), (2, line[:, -3:-1]))
            if (np.median(end) - eave) > 0.62 * (ridge - eave)
        )
        # The rim sample sits about a metre inside the wall.
        half = rows * 0.25
        pitch = (ridge - eave) / max(1.0, half - 0.75)
        eave -= pitch * 0.75
        mu, mv = a + (i + k) * 0.25, b + (j + l) * 0.25
        wings.append([
            round(pivot.x + (mu - pivot.x) * cs - (mv - pivot.y) * sn, 2),
            round(pivot.y + (mu - pivot.x) * sn + (mv - pivot.y) * cs, 2),
            round(cols * 0.25, 2),
            round(half, 2),
            round(angle + (math.pi / 2 if turned else 0), 4),
            round(eave, 2),
            round(max(ridge, eave), 2),
            gables,
        ])
    return wings


def lifted(wing, grade):
    """A steep wing with its eave near the ground: the rim samples fell past
    the wall. Keep the ridge and give it a pitch of 45 degrees."""
    half, eave, ridge = wing[3], wing[5], wing[6]
    if eave - grade < 2.4 and ridge - eave > 1.2 * half:
        return [*wing[:5], round(ridge - half, 2), *wing[6:]]
    return wing


def canopy(world, planes, existing):
    """Crowns on the campus and its streets where the City inventory has none."""
    ground = planes[2]
    known = np.isfinite(ground)
    fill = nd.distance_transform_edt(~known, return_distances=False, return_indices=True)
    soil = nd.minimum_filter(ground[tuple(fill)], 9)
    leaf = np.nan_to_num(planes[5] - soil, nan=0)
    leaf[leaf > 26] = 0
    full = nd.grey_closing(leaf, 5)
    smooth = nd.gaussian_filter(full, 2.6)
    top = (smooth == nd.maximum_filter(smooth, 9)) & (smooth > 3.4)
    marks, n = nd.label(top)
    spots = nd.center_of_mass(top, marks, range(1, n + 1))
    from scipy.spatial import cKDTree

    j, i = np.nonzero(full > 3)
    tree = cKDTree(spots)
    d, owner = tree.query(np.c_[j, i])
    area = np.bincount(owner[d < 18], minlength=n) * cell**2
    walls = sh.union_all([Polygon(b["p"]).buffer(0) for b in world["buildings"] if min(q[1] for q in b["p"]) < -250]).buffer(1.3)
    lanes = sh.union_all([
        LineString(r["p"]).buffer(r["w"] / 2 + (0.35 if r.get("foot") else 1.0))
        for r in world["roads"] + world["sidewalks"]
        if len(r["p"]) > 1 and min(q[1] for q in r["p"]) < -250
    ])
    sh.prepare(walls)
    sh.prepare(lanes)
    taken = cKDTree(existing)
    rows = []
    for (b, a), size in zip(spots, area):
        x, z = left + (a + 0.5) * cell, north + (b + 0.5) * cell
        h = float(np.percentile(full[max(0, int(b) - 5) : int(b) + 6, max(0, int(a) - 5) : int(a) + 6], 88))
        r = math.sqrt(size / math.pi)
        if h < 4 or r < 1.3 or not sh.contains_xy(area_of_interest, x, z):
            continue
        spot = None
        for step in (0, 1, 1.8, 2.6):
            for turn in range(8 if step else 1):
                u, v = x + step * math.cos(turn * math.pi / 4), z + step * math.sin(turn * math.pi / 4)
                if not sh.contains_xy(walls, u, v) and not sh.contains_xy(lanes, u, v) and not sh.contains_xy(changed, u, v):
                    spot = u, v
                    break
            if spot:
                break
        if not spot or taken.query(spot)[0] < 4.2 or any(math.hypot(spot[0] - q[0], spot[1] - q[1]) < 3.4 for q in rows[-400:]):
            continue
        rows.append([round(spot[0], 1), round(spot[1], 1), round(h, 1), round(min(r, 8.5) / 1.5, 1)])
    return rows


# University land, the state blocks and the Drag. West of San Antonio Street
# the City inventory already covers the public right of way.
area_of_interest = sh.union_all([box(-420, -1660, 1010, -640), box(80, -640, 700, -290), box(-1200, -1640, -420, -300)])
# Rebuilt since the flight: the Texas Mall and its two offices, the Moody
# Center, the south end of the stadium, Rowling Hall and Kelly's chapel.
changed = sh.union_all([
    box(62, -655, 292, -505), box(80, -505, 175, -300), box(800, -800, 1000, -600),
    box(600, -960, 800, -800), box(-190, -870, -70, -780), box(170, -810, 250, -745), CLEARED,
])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--grid")
    parser.add_argument("--existing", help="JSON list of tree sites already planted by hand")
    args = parser.parse_args()
    planes = tiles(args.grid)
    world = json.loads((root / "public/data/world.json").read_bytes())
    t = world["terrain"]
    dem = np.array(t["heights"]).reshape(t["rows"], t["cols"])
    grade = lambda x, z: float(
        nd.map_coordinates(dem, [[(z - t["z"]) / t["step"]], [(x - t["x"]) / t["step"]]], order=1)[0]
    )
    result = {}
    for b in world["buildings"]:
        x, z = np.mean(b["p"], axis=0)
        if b["id"] in skip or z > -290 or z < -1690 or not -1255 < x < 1215:
            continue
        outline = Polygon(b["p"]).buffer(0)
        if outline.geom_type != "Polygon":
            outline = max(outline.geoms, key=lambda p: p.area)
        a, c, d, e = outline.bounds
        middle = grade((a + d) / 2, (c + e) / 2)
        sample = observed(outline, planes, middle)
        # Keep the grade for every record. Without a roof the City height stands.
        row = result[b["id"]] = {"y": round(middle, 2)}
        if b["id"] in HAND:
            row["t"] = [[HAND[b["id"]], None]]
            continue
        if sample is None or sample[5] < 0.55:
            continue
        # A roof far from the 2023 register is a building since replaced.
        peak = float(np.nanpercentile(sample[3], 99.5))
        # A complete roof wins where the register's height is a mast or a slip.
        whole = sample[5] > 0.72 and b["id"] not in REPLACED
        if not whole and abs(peak - middle - b["h"]) > max(4.5, 0.32 * b["h"]):
            continue
        angle = heading(outline)
        dz, dx = np.gradient(nd.uniform_filter(sample[4], 5), cell)
        slope = np.hypot(dx, dz)
        inner = nd.binary_erosion(sample[2], iterations=3)
        pitched = ((slope > 0.16) & (slope < 1.7) & inner).sum() / max(1, inner.sum())
        if pitched > (0.5 if outline.area < 900 else 0.42):
            wings = ridges(outline, sample, angle)
            if wings and max(w[6] - w[5] for w in wings) > 0.7:
                row["r"] = [lifted(w, row["y"]) for w in wings]
        if "r" not in row:
            row["t"] = levels(outline, sample, angle)
    path = root / "src/data/uptown.json"
    path.write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(len(result), "records,", sum("t" in r or "r" in r for r in result.values()), "roofs,", sum("r" in r for r in result.values()), "pitched,", path.stat().st_size, "bytes")
    existing = [t[:2] for t in world["trees"]] + (json.loads(open(args.existing).read()) if args.existing else [])
    rows = canopy(world, planes, existing)
    path = root / "src/data/uptownTrees.json"
    path.write_text(json.dumps(rows, separators=(",", ":")) + "\n")
    print(len(rows), "crowns,", path.stat().st_size, "bytes")


if __name__ == "__main__":
    sys.exit(main())
