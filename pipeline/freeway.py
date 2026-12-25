"""Build the I-35 ground, decks and walls from the 2017 USGS lidar.

    python pipeline/freeway.py --raw raw --cache .cache/freeway.npy

Class 2 returns are the ground and class 13 the bridge decks. The plan
(freeway_plan.py) says where the pavement, walls and decks are; every height is
measured. Ground that a deck hides is joined across the deck, in the direction
of the road below. Writes src/data/freeway.json. Heights are metres above the lake datum, like the rest of the
game, and x east, z south.
"""

import argparse
import base64
import json
from pathlib import Path

import numpy as np
import shapely as sh
from scipy.interpolate import CubicSpline, LinearNDInterpolator
from scipy.ndimage import binary_dilation, binary_propagation, distance_transform_edt, gaussian_filter, map_coordinates, median_filter
from scipy.spatial import Delaunay, cKDTree
from shapely.geometry import LineString, Polygon

from freeway_plan import AXIS, DECKS, PAVEMENT, WALLS, ZONES

root = Path(__file__).resolve().parents[1]
lake = 130.42039489746094
TILES = ["3097433a4", "3097433c1", "3097433c2", "3097433c3", "3097433c4", "3097511a1"]
X0, Z0, X1, Z1, C = 100, -1540, 1700, 3260, 0.5
NX, NZ = int((X1 - X0) / C), int((Z1 - Z0) / C)
KINDS = {"earth": 0, "main": 1, "ramp": 2, "frontage": 2, "street": 2, "lot": 3, "wall": 4, "slope": 5}

_st = np.arange(len(AXIS)) * 20.0
_curve = CubicSpline(_st, np.array(AXIS, float))
LENGTH = _st[-1]


def place(s, d):
    """Stations to x, z. Beyond the ends the axis runs on straight."""
    s, d = np.broadcast_arrays(np.asarray(s, float), np.asarray(d, float))
    c = np.clip(s, 0, LENGTH)
    p, t = _curve(c), _curve(c, 1)
    t = t / np.linalg.norm(t, axis=-1, keepdims=True)
    p = p + t * (s - c)[..., None]
    return p + np.stack([t[..., 1], -t[..., 0]], -1) * d[..., None]


_fine = np.arange(0, LENGTH + 0.5, 1.0)
_tree = cKDTree(_curve(_fine))


def station(xz):
    xz = np.asarray(xz, float)
    s = _fine[_tree.query(xz)[1]]
    for _ in range(3):
        t = _curve(s, 1)
        s = np.clip(s + ((xz - _curve(s)) * t).sum(-1) / (t * t).sum(-1), 0, LENGTH)
    t = _curve(s, 1)
    t = t / np.linalg.norm(t, axis=-1, keepdims=True)
    v = xz - _curve(s)
    return s, v[..., 0] * t[..., 1] - v[..., 1] * t[..., 0]


def survey(raw, cache, area):
    if cache.exists():
        return np.load(cache, mmap_mode="r")
    import laspy
    from pyproj import Transformer

    rows = []
    b = area.bounds
    sh.prepare(area)
    for name in TILES:
        with laspy.open(raw / f"{name}.laz") as r:
            geo = Transformer.from_crs(r.header.parse_crs().sub_crs_list[0], 6318, always_xy=True)
            for p in r.chunk_iterator(1_000_000):
                lon, lat = geo.transform(np.asarray(p.x), np.asarray(p.y))
                x, z = (lon + 97.74) * 96200, (30.2747 - lat) * 110980
                m = (np.asarray(p.withheld) == 0) & (x > b[0]) & (x < b[2]) & (z > b[1]) & (z < b[3])
                i = np.nonzero(m)[0]
                i = i[sh.contains_xy(area, x[i], z[i])]
                rows.append(np.column_stack([x[i], z[i], np.asarray(p.z)[i] - lake, np.asarray(p.classification)[i], np.asarray(p.intensity)[i]]).astype(np.float32))
    a = np.concatenate(rows)
    cache.parent.mkdir(parents=True, exist_ok=True)
    np.save(cache, a)
    return np.load(cache, mmap_mode="r")


def raster(points):
    """Median height per half metre."""
    i = ((points[:, 0] - X0) / C).astype(np.int64)
    j = ((points[:, 1] - Z0) / C).astype(np.int64)
    k, y = j * NX + i, points[:, 2]
    o = np.lexsort((y, k))
    k, y = k[o], y[o]
    u, st, n = np.unique(k, return_index=True, return_counts=True)
    g = np.full(NX * NZ, np.nan, np.float32)
    g[u] = y[st + (n - 1) // 2]
    return g.reshape(NZ, NX)


def sample(grid, xz):
    xz = np.asarray(xz, float)
    return map_coordinates(grid, [(xz[..., 1] - Z0) / C - 0.5, (xz[..., 0] - X0) / C - 0.5], order=1, mode="nearest")


def cells(poly, pad=0):
    """Raster mask of a polygon."""
    out = np.zeros((NZ, NX), bool)
    if poly.is_empty:
        return out
    b = poly.bounds
    i0, i1 = max(0, int((b[0] - X0) / C) - 2), min(NX, int((b[2] - X0) / C) + 3)
    j0, j1 = max(0, int((b[1] - Z0) / C) - 2), min(NZ, int((b[3] - Z0) / C) + 3)
    X, Z = np.meshgrid(X0 + (np.arange(i0, i1) + 0.5) * C, Z0 + (np.arange(j0, j1) + 0.5) * C)
    sh.prepare(poly)
    out[j0:j1, i0:i1] = sh.contains_xy(poly, X, Z)
    return out


def band(rows, step=4.0):
    """(s, west, east) rows to a polygon with curved sides."""
    r = np.array(rows, float)
    s = np.unique(np.concatenate([np.arange(r[0, 0], r[-1, 0], step), r[:, 0]]))
    w, e = (np.interp(s, r[:, 0], r[:, k]) for k in (1, 2))
    return Polygon(np.vstack([place(s, w), place(s, e)[::-1]])).buffer(0)


class Plane:
    """Local fits to scattered returns, for smooth deck heights."""

    def __init__(self, p):
        self.p, self.t = p, cKDTree(p[:, :2])

    def __call__(self, q, r=2.5):
        out = np.full(len(q), np.nan)
        for k, ids in enumerate(self.t.query_ball_point(q, r)):
            if len(ids) < 10:
                continue
            p = self.p[ids]
            y = p[:, 2]
            keep = np.abs(y - np.median(y)) < 0.35
            for _ in range(2):
                a = np.column_stack([np.ones(keep.sum()), p[keep, 0] - q[k, 0], p[keep, 1] - q[k, 1]])
                f, *_ = np.linalg.lstsq(a, y[keep], rcond=1e-3)
                e = y - (f[0] + (p[:, 0] - q[k, 0]) * f[1] + (p[:, 1] - q[k, 1]) * f[2])
                keep = np.abs(e) < 0.12
                if keep.sum() < 8:
                    break
            else:
                out[k] = f[0]
        return out


def fill(v):
    v = v.copy()
    ok = np.isfinite(v)
    return np.interp(np.arange(len(v)), np.nonzero(ok)[0], v[ok]) if ok.any() else v


def smooth(v, n=1):
    v = np.asarray(v, float).copy()
    for _ in range(n):
        m = v.copy()
        m[1:-1] = v[:-2] * 0.25 + v[1:-1] * 0.5 + v[2:] * 0.25
        v = m
    return v


def build_decks(a):
    p = np.asarray(a[np.asarray(a[:, 3]) == 13])[:, :3]
    s, d = station(p[:, :2])
    decks = []
    for k in DECKS:
        along = k["rows"] == "s"
        lo, hi = (k["west"], k["east"]) if along else (k["north"], k["south"])
        u, v = (s, d) if along else (d, s)
        inside = (v > (k["d"] if along else k["s"])[0]) & (v < (k["d"] if along else k["s"])[1])
        inside &= (u > min(lo[0], hi[0]) - 3) & (u < max(lo[1], hi[1]) + 3)
        q, qu, qv = p[inside], u[inside], v[inside]
        if "clear" in k:
            far, low, high = k["clear"]
            keep = (s[inside] > far) | ((q[:, 2] > low) & (q[:, 2] < high))
            q, qu, qv = q[keep], qu[keep], qv[keep]
        span = max(lo[1] - lo[0], hi[1] - hi[0])
        n = max(3, int(np.ceil(span / (6 if along else 5))))
        f = np.linspace(0, 1, n + 1)
        ua, ub = lo[0] + (lo[1] - lo[0]) * f, hi[0] + (hi[1] - hi[0]) * f

        def side(stations, low):
            e = []
            for t in stations:
                m = np.abs(qu - t) < 1.6
                e.append(np.nan if m.sum() < 25 else np.percentile(qv[m], 0.6 if low else 99.4))
            e = fill(np.array(e))
            e = median_filter(e, 3, mode="nearest") if len(e) > 4 else e
            return smooth(e, 2)

        ea, eb = side(ua, True), side(ub, False)
        fixed = k.get("edge", (None, None))
        ea = ea if fixed[0] is None else np.full_like(ea, fixed[0])
        eb = eb if fixed[1] is None else np.full_like(eb, fixed[1])
        width = np.median(eb - ea)
        cols = int(np.clip(round(width / 5), 2, 7))
        g = np.linspace(0, 1, cols + 1)
        U = ua[:, None] * (1 - g) + ub[:, None] * g
        V = ea[:, None] * (1 - g) + eb[:, None] * g
        # Read the edge heights just inside the parapet.
        inset = np.clip(g, 0.9 / width, 1 - 0.9 / width)
        Ui, Vi = ua[:, None] * (1 - inset) + ub[:, None] * inset, ea[:, None] * (1 - inset) + eb[:, None] * inset
        xz = place(U, V) if along else place(V, U)
        at = place(Ui, Vi) if along else place(Vi, Ui)
        y = Plane(q)(at.reshape(-1, 2)).reshape(U.shape)
        hidden = ~np.isfinite(y)
        for r in range(len(y)):  # under another deck: carry the crown across
            y[r] = fill(y[r])
        for c in range(y.shape[1]):
            y[:, c] = smooth(fill(y[:, c]), 1)
        decks.append(k | dict(xz=xz, y=y, hidden=hidden))
    return decks


def outline(k):
    x = k["xz"]
    return Polygon(np.vstack([x[0], x[1:, -1], x[-1, ::-1][1:], x[1:-1, 0][::-1]])).buffer(0)


def wall_lines(ground):
    out = []
    for kind, pts in WALLS:
        p = np.array(pts, float)
        l = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(p, axis=0).T))])
        t = np.unique(np.concatenate([np.linspace(0, l[-1], max(2, int(l[-1] / 2) + 1)), l]))
        q = place(np.interp(t, l, p[:, 0]), np.interp(t, l, p[:, 1]))
        if kind == "seen" and len(q) > 2:
            n = np.gradient(q, axis=0)
            n = np.column_stack([-n[:, 1], n[:, 0]]) / np.hypot(*n.T)[:, None]
            o = np.arange(-1.8, 1.81, 0.15)
            y = sample(ground, q[:, None] + n[:, None] * o[None, :, None])
            step = np.abs(y[:, 5:] - y[:, :-5])
            step = np.where(np.isfinite(step), step, 0) - 0.05 * np.abs(o[:-5] + 0.375)
            e = o[:-5][step.argmax(1)] + 0.375
            e = median_filter(e, 5, mode="nearest")
            q = q + n * smooth(e, 2)[:, None]
        out.append((kind, q))
    return out


def hide(grid, decks, walls):
    """Join the ground across each deck, stepping at a wall."""
    face = np.zeros((NZ, NX), bool)
    for _, q in walls:
        face |= cells(LineString(q).buffer(0.55))
    shade = np.zeros((NZ, NX), bool)
    for k in decks:
        shade |= cells(outline(k).buffer(0.8))
    grid = np.where(shade, np.nan, grid)
    out = grid.copy()
    for k in decks:
        J, I = np.nonzero(cells(outline(k).buffer(0.8)) & ~np.isfinite(grid))
        xz = np.column_stack([X0 + (I + 0.5) * C, Z0 + (J + 0.5) * C])
        s, _ = station(xz)
        t = _curve(s, 1)
        t /= np.linalg.norm(t, axis=1)[:, None]
        n = np.column_stack([t[:, 1], -t[:, 0]]) if k["under"] == "n" else t
        got, dist, wall = [], [], []
        for sign in (-1, 1):
            y = np.full(len(xz), np.nan)
            far = np.full(len(xz), 99.0)
            hit = np.zeros(len(xz), bool)
            for r in np.arange(0, 75, 0.4):
                q = xz + n * sign * r
                i, j = ((q[:, 0] - X0) / C).astype(int).clip(0, NX - 1), ((q[:, 1] - Z0) / C).astype(int).clip(0, NZ - 1)
                live = ~np.isfinite(y)
                hit |= live & face[j, i]
                v = grid[j, i]
                take = live & np.isfinite(v) & ~face[j, i]
                y[take], far[take] = v[take], r
            got.append(y), dist.append(far), wall.append(hit)
        a, b = got
        a, b = np.where(np.isfinite(a), a, b), np.where(np.isfinite(b), b, a)
        y = (a * dist[1] + b * dist[0]) / (dist[0] + dist[1] + 1e-6)
        y = np.where(wall[0] & ~wall[1], b, np.where(wall[1] & ~wall[0], a, y))
        new = ~np.isfinite(out[J, I])
        out[J[new], I[new]] = y[new]
    return out, shade


def close(grid, area):
    """Straight joins across parked cars, trees and other gaps."""
    want = area & ~np.isfinite(grid)
    ring = binary_dilation(want, iterations=2) & np.isfinite(grid)
    J, I = np.nonzero(ring)
    f = LinearNDInterpolator(np.column_stack([J, I]), grid[J, I])
    J, I = np.nonzero(want)
    out = grid.copy()
    out[J, I] = f(np.column_stack([J, I]))
    return out


def corridor(world, buildings):
    """The 10 m terrain cells that this module replaces."""
    t = world["terrain"]
    lines = [sh.LineString(r["p"]).buffer(r["w"] / 2 + 5) for r in world["roads"] if " 35 " in f" {r['name'] or ''} "]
    lines += [band(r) for _, _, r in PAVEMENT] + [band(r) for r in ZONES]
    zone = sh.union_all(lines).buffer(24).buffer(-24)
    s = np.arange(0, LENGTH + 1, 10.0)
    zone = zone.intersection(Polygon(np.vstack([place(s, np.full(len(s), -78.0)), place(s, np.full(len(s), 74.0))[::-1]])).buffer(0))
    lake_band = Polygon(np.vstack([place([4168, 4168], [-200, 200]), place([4433, 4424], [200, -200])]))
    zone = zone.difference(lake_band).difference(sh.box(541, 2700, 900, 3400))
    sh.prepare(zone)
    out = set()
    for j in range(t["rows"] - 1):
        for i in range(t["cols"] - 1):
            x, z = t["x"] + i * 10, t["z"] + j * 10
            if x < 100 or x > 1690 or z < -1530 or z > 3240:
                continue
            if zone.intersection(sh.box(x, z, x + 10, z + 10)).area > 30:
                out.add((i, j))
    # No lone teeth or pinholes along the edge.
    for _ in range(2):
        near = lambda i, j: sum((i + a, j + b) in out for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)))
        gone = {q for q in out if near(*q) <= 1}
        out -= gone
        out |= {(i + a, j + b) for i, j in out for a, b in ((1, 0), (-1, 0), (0, 1), (0, -1)) if (i + a, j + b) not in out and near(i + a, j + b) >= 3 and not lake_band.contains(sh.Point(t["x"] + (i + a) * 10 + 5, t["z"] + (j + b) * 10 + 5))}
    return out


def mesh(target, zone_cells, terrain, pave, walls, decks):
    """A triangulated ground: exact on the 10 m border, broken at kerbs and walls."""
    T = terrain
    tx = lambda i, j: (T["x"] + i * 10, T["z"] + j * 10)
    H = np.array(T["heights"], float).reshape(T["rows"], T["cols"])
    border, by = [], []
    edges = []
    for i, j in zone_cells:
        for (a, b), (n0, n1) in (((0, -1), ((0, 0), (1, 0))), ((0, 1), ((0, 1), (1, 1))), ((-1, 0), ((0, 0), (0, 1))), ((1, 0), ((1, 0), (1, 1)))):
            if (i + a, j + b) in zone_cells:
                continue
            p, q = (i + n0[0], j + n0[1]), (i + n1[0], j + n1[1])
            edges.append((tx(*p), tx(*q)))
            for f in (0, 0.25, 0.5, 0.75, 1):
                border.append((tx(*p)[0] * (1 - f) + tx(*q)[0] * f, tx(*p)[1] * (1 - f) + tx(*q)[1] * f))
                by.append(H[p[1], p[0]] * (1 - f) + H[q[1], q[0]] * f)
    fixed = {}
    for p, y in zip(border, by):
        fixed[(round(p[0], 3), round(p[1], 3))] = y
    rim = sh.union_all([LineString(e) for e in edges])
    zone = sh.union_all([sh.box(*tx(i, j), *tx(i + 1, j + 1)) for i, j in zone_cells])
    sh.prepare(zone)
    inner = zone.buffer(-1.3)
    sh.prepare(inner)
    # Walls: a pair of points either side of the face, two metres apart. Nothing
    # else comes within half that, so the triangles keep to the line of the wall.
    wallpts, wally = [], []
    faces = []
    for _, q in walls:
        g = np.gradient(q, axis=0)
        n = np.column_stack([-g[:, 1], g[:, 0]]) / np.hypot(*g.T)[:, None]
        keep = sh.contains_xy(inner, q[:, 0], q[:, 1])
        ya, yb = (np.stack([sample(target, q + n * o * f) for f in (0.8, 1.1, 1.4)]).mean(0) for o in (-1, 1))
        if len(q) > 8:  # one level lip and foot, not the scatter of each sample
            ya, yb = (smooth(median_filter(y, 7, mode="nearest"), 2) for y in (ya, yb))
        for k in np.nonzero(keep)[0]:
            if abs(ya[k] - yb[k]) < 0.12:
                continue
            for o, y in ((-0.12, ya), (0.12, yb)):
                wallpts.append(q[k] + n[k] * o)
                wally.append(y[k])
        faces.append(LineString(q))
    for p, y in zip(wallpts, wally):
        fixed[(round(p[0], 3), round(p[1], 3))] = y
    near_wall = cells(sh.union_all(faces).buffer(1.05))
    wt = cKDTree(np.array(wallpts))
    # Kerbs.
    kerb, after = [], []
    for poly in pave.geoms if hasattr(pave, "geoms") else [pave]:
        for ring in [poly.exterior, *poly.interiors]:
            line = ring.simplify(0.18)
            # keep the corners, then divide the long sides
            c = np.array(line.coords)
            start = len(kerb)
            for a, b in zip(c[:-1], c[1:]):
                m = max(1, int(np.ceil(np.hypot(*(b - a)) / 7)))
                for f in range(m):
                    after.append(len(kerb) + 1)
                    kerb.append(a + (b - a) * f / m)
            after[-1] = start
    kerb, after = np.array(kerb), np.array(after)
    keep = sh.contains_xy(inner, kerb[:, 0], kerb[:, 1]) & (wt.query(kerb)[0] > 1.1)
    # The sides of the pavement, by their ends' places among the points.
    place_of = np.cumsum(keep) - 1 + len(fixed)
    sides = [(int(place_of[k]), int(place_of[after[k]])) for k in np.nonzero(keep & keep[after])[0]]
    kerb = kerb[keep]
    pts = np.vstack([np.array(list(fixed)), kerb])
    ys = np.concatenate([np.array(list(fixed.values())), sample(target, kerb)])
    # Error grid.
    J, I = np.nonzero(cells(inner) & ~near_wall)
    E = np.column_stack([X0 + (I + 0.5) * C, Z0 + (J + 0.5) * C])
    EY = target[J, I]
    tol = np.where(cells(pave.buffer(0.5))[J, I], 0.07, 0.18)
    ok = np.isfinite(EY)
    E, EY, tol = E[ok], EY[ok], tol[ok]
    for step in range(40):
        D = Delaunay(pts)
        f = D.find_simplex(E)
        b = np.einsum("ijk,ik->ij", D.transform[f, :2], E - D.transform[f, 2])
        w = np.column_stack([b, 1 - b.sum(1)])
        e = np.abs((ys[D.simplices[f]] * w).sum(1) - EY) / tol
        bad = np.nonzero(e > 1)[0]
        if not len(bad):
            break
        o = bad[np.lexsort((-e[bad], f[bad]))]
        first = np.unique(f[o], return_index=True)[1]
        new = o[first]
        near = cKDTree(pts).query(E[new])[0]
        new = new[near > 0.7]
        if not len(new):
            break
        # Not two in one place in the same pass.
        t = cKDTree(E[new])
        drop = {b for a, b in t.query_pairs(0.9)}
        new = new[[i for i in range(len(new)) if i not in drop]]
        pts, ys = np.vstack([pts, E[new]]), np.concatenate([ys, EY[new]])
        print("pass", step, len(pts), "over", len(bad), "worst", round(float(e.max()), 2), flush=True)
    # Every side of the pavement an edge of the triangles, so that it ends in a
    # line and not in their teeth: halve what the triangles cross until none does.
    for step in range(12):
        D = Delaunay(pts)
        t = D.simplices
        held = {(min(a, b), max(a, b)) for k in ((0, 1), (1, 2), (2, 0)) for a, b in t[:, k].tolist()}
        lost = [e for e in sides if (min(e), max(e)) not in held and np.hypot(*(pts[e[0]] - pts[e[1]])) > 0.6]
        if not lost:
            break
        e = np.array(lost)
        mid = (pts[e[:, 0]] + pts[e[:, 1]]) / 2
        gone = set(lost)
        sides = [e for e in sides if e not in gone]
        for k, (a, b) in enumerate(lost):
            sides += [(a, len(pts) + k), (len(pts) + k, b)]
        pts, ys = np.vstack([pts, mid]), np.concatenate([ys, sample(target, mid)])
        print("kerb", step, "halved", len(lost), flush=True)
    tri = D.simplices
    c = pts[tri].mean(1)
    tri = tri[sh.contains_xy(zone, c[:, 0], c[:, 1])]
    return pts, ys, tri, near_wall


def levelled(target, pave, walls, decks):
    """The lanes level out to their kerb, and the bank beside them begins there.
    The plan's sides lie up to three metres inside a bank, whose foot the lanes
    would else climb. A wall's foot and what lies below a bridge stay as they are."""
    gz, gx = np.gradient(target, C)
    on = cells(pave)
    face = cells(sh.union_all([LineString(q) for _, q in walls]).buffer(1.6)) | cells(sh.union_all([outline(k) for k in decks]).buffer(0.5))
    steep = on & ~face & (np.hypot(gx, gz) > 0.13) & (distance_transform_edt(on) * C <= 3)
    # Only what is reached from the side: a hump in the lanes is not a bank.
    bad = binary_propagation(~on & ~face, mask=(~on & ~face) | steep) & steep
    off, (j, i) = distance_transform_edt(~(on & ~bad), return_indices=True)
    off *= C
    level = target[j, i]
    out = np.where(bad & (off <= 3.5), level + np.clip(target - level, -0.05 * off, 0.05 * off), target)
    near = binary_dilation(bad, iterations=6) & on & ~face
    w = gaussian_filter((on & ~face).astype(np.float32), 1.4)
    even = gaussian_filter(np.where(on & ~face, out, 0).astype(np.float32), 1.4) / np.maximum(w, 1e-6)
    out = np.where(near & (np.abs(even - out) < 0.35), even, out)
    # The bank, no steeper than two in three where it now begins.
    off, (j, i) = distance_transform_edt(~bad, return_indices=True)
    off *= C
    foot = out[j, i]
    return np.where(~on & ~face & (off <= 6), np.clip(target, foot - 0.67 * off, foot + 0.67 * off), out).astype(np.float32)


def classify(pts, ys, tri, areas, decks):
    c = pts[tri].mean(1)
    a, b = pts[tri[:, 1]] - pts[tri[:, 0]], pts[tri[:, 2]] - pts[tri[:, 0]]
    ya, yb = ys[tri[:, 1]] - ys[tri[:, 0]], ys[tri[:, 2]] - ys[tri[:, 0]]
    det = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
    det = np.where(np.abs(det) < 1e-9, 1e-9, det)
    slope = np.hypot((ya * b[:, 1] - yb * a[:, 1]) / det, (a[:, 0] * yb - b[:, 0] * ya) / det)
    kind = np.zeros(len(tri), np.uint8)
    for name in ("street", "frontage", "ramp", "lot", "main"):
        for poly in areas.get(name, []):
            sh.prepare(poly)
            kind[sh.contains_xy(poly, c[:, 0], c[:, 1])] = KINDS[name]
    shade = sh.union_all([outline(k).buffer(1.5) for k in decks])
    sh.prepare(shade)
    under = sh.contains_xy(shade, c[:, 0], c[:, 1])
    kind[(kind == 0) & under] = KINDS["slope"]
    kind[slope > 1.6] = KINDS["wall"]
    return kind


def pack(a, t):
    return base64.b64encode(np.asarray(a).astype(t).tobytes()).decode()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", type=Path, default=root / "raw")
    ap.add_argument("--cache", type=Path, default=root / ".cache/freeway.npy")
    ap.add_argument("--out", type=Path, default=root / "src/data/freeway.json")
    ap.add_argument("--debug", type=Path)
    args = ap.parse_args()
    world = json.loads((root / "public/data/world.json").read_text())
    lines = [LineString(r["p"]) for r in world["roads"] if " 35 " in f" {r['name'] or ''} "]
    a = survey(args.raw, args.cache, sh.union_all([l.buffer(110) for l in lines]))
    terrain = world["terrain"]
    H = np.array(terrain["heights"], float).reshape(terrain["rows"], terrain["cols"])
    zz, xx = Z0 + (np.arange(NZ) + 0.5) * C, X0 + (np.arange(NX) + 0.5) * C
    dem = map_coordinates(H, np.meshgrid((zz - terrain["z"]) / 10, (xx - terrain["x"]) / 10, indexing="ij"), order=1).astype(np.float32)

    bare = raster(np.asarray(a[np.asarray(a[:, 3]) == 2]))
    decks = build_decks(a)
    print("decks", len(decks), flush=True)
    walls = wall_lines(close(bare, binary_dilation(np.isfinite(bare), iterations=3)))
    # The south bank below the lake bridges: strays from the deck edges are not
    # ground, and where no return came back between the bridges there is water.
    J, I = np.nonzero(cells(band([(4395, -20, 70), (4455, -20, 70)])))
    bs, bd = station(np.column_stack([X0 + (I + 0.5) * C, Z0 + (J + 0.5) * C]))
    v = bare[J, I]
    v = np.where(v > 8.2, np.nan, v)
    bare[J, I] = np.where(~np.isfinite(v) & (bs < 4454.5) & ((bd > 17.4) & (bd < 21.4) | (bd > 43.6)), -1.2, v)
    ground, shade = hide(bare, decks, walls)

    cellset = corridor(world, None)
    zone = sh.union_all([sh.box(terrain["x"] + i * 10, terrain["z"] + j * 10, terrain["x"] + i * 10 + 10, terrain["z"] + j * 10 + 10) for i, j in cellset])
    zmask = cells(zone.buffer(2))
    covered = binary_dilation(np.isfinite(bare) | shade, iterations=16)
    ground = np.where(covered | ~zmask, ground, dem)
    ground = close(ground, zmask)
    ground = np.where(np.isfinite(ground), ground, dem)

    # Pavement: the plan, plus the city's street lines where it says nothing.
    areas = {}
    for _, kind, rows in PAVEMENT:
        areas.setdefault(kind, []).append(band(rows).intersection(zone))
    planned = sh.union_all([p for v in areas.values() for p in v]).buffer(2.5)
    over = sh.union_all([outline(k) for k in decks if k["under"] == "t"])
    spans = sh.union_all([outline(k) for k in decks]).buffer(1)
    streets = []
    for r in world["roads"]:
        l = LineString(r["p"])
        if r.get("foot") or not l.intersects(zone) or r.get("bridge") is not None:
            continue
        name = r["name"] or ""
        if "Trail" in name or "Boardwalk" in name:
            continue
        if " 35 " in f" {name} ":
            if "UPPER DECK" in name or " UD " in name:
                continue
            l = l.difference(planned).difference(spans)
        streets.append(l.buffer(max(r["w"], 4) / 2, cap_style="flat" if " 35 " not in name else "round"))
    # Round the kerb returns, but never across a wall or a deck edge.
    s = sh.union_all(streets).buffer(3.5).buffer(-3.5).difference(over).intersection(zone)
    areas["street"] = [s]
    pave = sh.union_all([p for v in areas.values() for p in v]).buffer(0.35).buffer(-0.35)
    for k in areas:
        areas[k] = [p.intersection(zone) for p in areas[k]]

    # Smooth the returns within each pavement, never across a wall.
    ground = median_filter(ground, 3)
    face = cells(sh.union_all([LineString(q) for _, q in walls]).buffer(0.8))
    on = cells(pave) & ~face
    w = gaussian_filter(on.astype(np.float32), 1.6)
    g = gaussian_filter(np.where(on, ground, 0).astype(np.float32), 1.6)
    even = np.where(on & (w > 0.05), g / np.maximum(w, 1e-6), ground)
    ground = np.where(on & (np.abs(even - ground) < 0.35), even, ground).astype(np.float32)
    # The border keeps the old terrain, and so does the ground under a building.
    houses = sh.union_all([sh.make_valid(Polygon(b["p"])) for b in world["buildings"] if Polygon(b["p"]).intersects(zone)])
    old = cells(houses.buffer(0.6)) | ~cells(zone)
    dist = distance_transform_edt(~old) * C
    blend = np.clip(dist / 5, 0, 1)
    blend = blend * blend * (3 - 2 * blend)
    target = (dem + (ground - dem) * blend).astype(np.float32)
    target = (target + (levelled(target, pave, walls, decks) - target) * blend).astype(np.float32)

    # The lake boardwalk passes the corner of the northbound abutment.
    trail = LineString(place(*np.array([(4476, 33), (4480, 36), (4481, 38), (4483, 39.4), (4484.6, 41), (4487, 43), (4490, 46)], float).T))
    J, I = np.nonzero(cells(trail.buffer(3.4)))
    off = sh.distance(trail, sh.points(X0 + (I + 0.5) * C, Z0 + (J + 0.5) * C))
    target[J, I] = np.minimum(target[J, I], 2 + np.clip(off - 1.2, 0, 0.9) + np.clip(off - 2.1, 0, None) * 6)

    pts, ys, tri, near_wall = mesh(target, cellset, terrain, pave, walls, decks)
    # store order: by strips of the corridor, so that chunks are contiguous
    kind = classify(pts, ys, tri, areas, decks)
    st, _ = station(pts[tri].mean(1))
    o = np.lexsort((kind, (st // 240).astype(int)))
    tri, kind = tri[o], kind[o]
    used, inv = np.unique(tri.ravel(), return_inverse=True)
    first = np.full(len(used), len(inv))
    np.minimum.at(first, inv, np.arange(len(inv)))
    order = np.argsort(first)
    rank = np.empty(len(order), int)
    rank[order] = np.arange(len(order))
    pts, ys, tri = pts[used][order], ys[used][order], rank[inv].reshape(-1, 3)
    # wind upwards (x east, z south: a clockwise turn seen from above)
    q = pts[tri]
    turn = (q[:, 1, 0] - q[:, 0, 0]) * (q[:, 2, 1] - q[:, 0, 1]) - (q[:, 1, 1] - q[:, 0, 1]) * (q[:, 2, 0] - q[:, 0, 0])
    tri[turn > 0] = tri[turn > 0][:, [0, 2, 1]]
    print("ground", len(pts), "points", len(tri), "triangles", np.bincount(kind), flush=True)
    wide = len(pts) > 65535
    data = dict(
        note="Built by pipeline/freeway.py from USGS lidar (2017). Do not edit.",
        origin=[X0, Z0], unit=[0.08, 0.01, -10],
        ground=dict(
            x=pack(np.rint((pts[:, 0] - X0) / 0.08), "<u2"), z=pack(np.rint((pts[:, 1] - Z0) / 0.08), "<u2"),
            y=pack(np.rint((ys + 10) / 0.01), "<u2"), index=pack(tri.ravel(), "<u4" if wide else "<u2"), kind=pack(kind, "u1")),
        cells=pack(np.array(sorted(cellset)).ravel(), "<u2"),
        axis=[[round(float(v), 2) for v in p] for p in AXIS],
        decks=[dict(id=k["id"], name=k["name"], depth=k["depth"], level=k.get("level", 1), under=k["under"],
                    rows=len(k["xz"]), cols=k["xz"].shape[1],
                    x=pack(np.rint((k["xz"][..., 0] - X0) / 0.08).ravel(), "<u2"), z=pack(np.rint((k["xz"][..., 1] - Z0) / 0.08).ravel(), "<u2"),
                    y=pack(np.rint((k["y"] + 10) / 0.01).ravel(), "<u2")) for k in decks],
        walls=[[[round(float(v), 2) for v in p] for p in LineString(q).simplify(0.06).coords] for _, q in walls],
    )
    args.out.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(args.out.name, args.out.stat().st_size, "bytes")
    if args.debug:
        np.savez_compressed(args.debug, target=target, bare=bare, dem=dem)


if __name__ == "__main__":
    main()
