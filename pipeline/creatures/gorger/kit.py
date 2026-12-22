"""Sculpting at a creature's size: big distance fields, posed people, taut skin."""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', '..', 'infected')]
import anatomy as A  # noqa: E402
from sdf import ball, bone, frame, mirror, slab, smin, vec  # noqa: E402,F401


class Grid:
    """A distance field that works out its sample points only where it is asked."""

    def __init__(self, lo, hi, step, far=9.0):
        self.lo, self.step = np.array(lo, np.float32), float(step)
        self.n = np.ceil((np.array(hi) - self.lo) / step).astype(int) + 1
        self.d = np.full(self.n, far, np.float32)

    def like(self):
        g = Grid.__new__(Grid)
        g.lo, g.step, g.n = self.lo, self.step, np.array(self.d.shape)
        g.d = np.full(g.n, 9.0, np.float32)
        return g

    def window(self, lo, hi):
        a = np.clip(np.floor((np.asarray(lo) - self.lo) / self.step).astype(int), 0, self.n)
        b = np.clip(np.ceil((np.asarray(hi) - self.lo) / self.step).astype(int) + 1, 0, self.n)
        return tuple(slice(int(i), int(j)) for i, j in zip(a, b))

    def points(self, w):
        axes = [self.lo[i] + self.step * np.arange(w[i].start, w[i].stop, dtype=np.float32) for i in range(3)]
        return np.stack(np.meshgrid(*axes, indexing='ij'), -1)

    def add(self, shape, k=0.02, grow=0.0):
        lo, hi, f = shape
        w = self.window(lo - max(0.05, 1.6 * k) - grow, hi + max(0.05, 1.6 * k) + grow)
        if min(s.stop - s.start for s in w) > 0:
            self.d[w] = smin(self.d[w], f(self.points(w)) - grow, k)

    def cut(self, shape, k=0.01):
        lo, hi, f = shape
        w = self.window(lo - 2 * k - 0.01, hi + 2 * k + 0.01)
        if min(s.stop - s.start for s in w) > 0:
            self.d[w] = -smin(-self.d[w], f(self.points(w)), k)

    def slabs(self, thick=24):
        """Windows that cover the grid a slice at a time."""
        for i in range(0, self.n[0], thick):
            yield (slice(i, min(self.n[0], i + thick)), slice(0, self.n[1]), slice(0, self.n[2]))

    def mesh(self, iso=0.0):
        import openvdb
        g = openvdb.FloatGrid(background=9.0)
        g.copyFromArray(np.clip(self.d, -9, 9))
        pts, tris, quads = g.convertToPolygons(isovalue=iso, adaptivity=0)
        pts = pts * self.step + self.lo
        t = quads[:, :3]
        a, b, c = (pts[t[:, i]] for i in range(3))
        if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0:
            quads, tris = quads[:, ::-1], tris[:, ::-1]
        return pts.astype(np.float32), quads, tris

    def true(self, iso, band):
        """The exact distance to this field's surface at iso, out to band metres."""
        import openvdb
        pts, quads, tris = self.mesh(iso)
        half = band / self.step + 2
        g = openvdb.FloatGrid.createLevelSetFromPolygons((pts - self.lo) / self.step, triangles=tris if len(tris) else None, quads=quads, transform=openvdb.createLinearTransform(1.0), halfWidth=float(half))
        out = self.like()
        g.copyToArray(out.d)
        out.d *= self.step
        # Polygons wound the other way come back inside out.
        if out.d[0, 0, 0] < 0:
            out.d *= -1
        return out

    def closed(self, r, coarse=2):
        """Skin pulled tight over it: nothing narrower than 2r stays hollow."""
        c = Grid.__new__(Grid)
        c.lo, c.step = self.lo, self.step * coarse
        c.d = self.d[::coarse, ::coarse, ::coarse].copy()
        c.n = np.array(c.d.shape)
        # What was added knows its distance only close by: work it out in full first.
        out = c.true(0.0, r * 1.5).true(r, r * 1.5)
        out.d += r
        out = out.true(0.0, 0.11)
        if coarse == 1:
            return out
        fine = self.like()
        for w in fine.slabs():
            fine.d[w] = out.at(fine.points(w), 0.11)
        return fine

    def part(self, lo, hi):
        """An empty field over a corner of this one, on the same samples."""
        w = self.window(lo, hi)
        g = Grid.__new__(Grid)
        g.step, g.lo = self.step, self.lo + self.step * np.array([s.start for s in w], np.float32)
        g.n = np.array([s.stop - s.start for s in w])
        g.d = np.full(g.n, 9.0, np.float32)
        return g, w

    def at(self, p, far=9.0):
        """The field at any points, between its samples."""
        q = (np.asarray(p, np.float32) - self.lo) / self.step
        i = np.floor(q).astype(np.int32)
        ok = ((i >= 0) & (i < self.n - 1)).all(-1)
        i = np.clip(i, 0, self.n - 2)
        f = q - i
        x, y, z = i[..., 0], i[..., 1], i[..., 2]
        out = 0
        for a in (0, 1):
            for b in (0, 1):
                for c in (0, 1):
                    k = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if c else 1 - f[..., 2])
                    out = out + k * self.d[x + a, y + b, z + c]
        return np.where(ok, out, far).astype(np.float32)


def basis(front, up):
    """Turns a body that faces -z with its head toward +y to face `front`."""
    f = np.array(front, float)
    f /= np.linalg.norm(f)
    u = np.array(up, float)
    u -= f * (u @ f)
    u /= np.linalg.norm(u)
    return np.stack([np.cross(f, u), u, -f], 1).astype(np.float32)


def moved(shape, m, t):
    """A shape turned by m, then shifted by t."""
    lo, hi, f = shape
    c = np.array([[(lo, hi)[i][0], (lo, hi)[j][1], (lo, hi)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]) @ m.T + t
    m, t = np.asarray(m, np.float32), np.asarray(t, np.float32)
    return c.min(0), c.max(0), lambda p: f((p - t) @ m)


_heads = {}


def head_shape(b, gape):
    """One of the infected's own heads as a single shape, its mouth hanging open."""
    key = (b['face'], gape)
    if key not in _heads:
        f, q = A.head_field({**b, 'gape': gape}, 0.0024)
        g = Grid((0, 0, 0), (0, 0, 0), f.step)
        g.lo, g.n, g.d = f.lo, np.array(f.d.shape), f.d.astype(np.float32)
        # A scream: the hollow behind the lips opened wide and deep.
        m = q['lips'] - 0.012
        g.cut(ball((0, m - 0.006, -0.104), (q['mouth'] * 0.86, 0.010 + 0.030 * gape, 0.050)), 0.006)
        for s in (1, -1):
            g.cut(ball((s * q['eye'], A.EYE_Y, -0.112), (0.021, 0.0165, 0.028)), 0.008)
        _heads[key] = g
    g = _heads[key]
    lo, hi = g.lo, g.lo + (g.n - 1) * g.step

    def f(p):
        # Past its samples, the distance to them and theirs to the skin.
        q = np.clip(p, lo + g.step, hi - 2 * g.step)
        return np.minimum(g.at(q, 0.05), 0.12) + np.linalg.norm(p - q, axis=-1)
    return lo, hi, f


BASE = dict(shoulder=0.200, muscle=1.0, fat=0.1, female=0, claw=0.3, gaunt=0.6, stare=0.9, gape=1.0, face=0)
# Joint turns in degrees about x, y, z: +x swings a hanging limb forward.
POSES = {
    # Pushing out from inside: face and palms to the skin, the rest of them still in there.
    'through': dict(waist=(-6, 0, 4), neck=(-8, 0, 8), arm_l=(84, 0, -34), fore_l=(72, 0, 0), arm_r=(62, 0, 40), fore_r=(98, 0, 0), leg_l=(-38, 0, 0), shin_l=(-50, 0, 0), leg_r=(-20, 0, 0), shin_r=(-70, 0, 0)),
    'push': dict(waist=(-10, 0, -6), neck=(-14, 14, -14), arm_l=(112, 0, -30), fore_l=(26, 0, 0), arm_r=(62, 0, 14), fore_r=(100, 0, 0), leg_l=(48, 0, -8), shin_l=(-104, 0, 0), leg_r=(-30, 0, 0), shin_r=(-60, 0, 0)),
    'claw': dict(waist=(-4, 0, 0), neck=(-6, -12, 6), arm_l=(106, 0, -44), fore_l=(48, 0, 0), arm_r=(96, 0, 40), fore_r=(64, 0, 0), leg_l=(-30, 0, 0), shin_l=(-60, 0, 0), leg_r=(40, 0, 10), shin_r=(-110, 0, 0)),
    'curl': dict(waist=(-50, 0, 0), neck=(-35, 0, 10), arm_l=(70, 0, 20), fore_l=(95, 0, 0), arm_r=(80, 0, -25), fore_r=(80, 0, 0), leg_l=(125, 0, 0), shin_l=(-130, 0, 0), leg_r=(110, 0, 0), shin_r=(-120, 0, 0)),
    'press': dict(waist=(8, 0, 0), neck=(22, 0, 8), arm_l=(120, 0, -30), fore_l=(50, 0, 0), arm_r=(95, 0, 38), fore_r=(65, 0, 0), leg_l=(35, 0, -10), shin_l=(-60, 0, 0), leg_r=(70, 0, 8), shin_r=(-95, 0, 0)),
    'reach': dict(waist=(10, 0, 8), neck=(30, 15, 0), arm_l=(165, 0, -20), fore_l=(15, 0, 0), arm_r=(35, 0, 55), fore_r=(70, 0, 0), leg_l=(15, 0, -14), shin_l=(-35, 0, 0), leg_r=(40, 0, 6), shin_r=(-80, 0, 0)),
    'hang': dict(waist=(-20, 0, -8), neck=(-10, -25, 12), arm_l=(20, 0, -22), fore_l=(30, 0, 0), arm_r=(60, 0, 20), fore_r=(40, 0, 0), leg_l=(10, 0, -5), shin_l=(-25, 0, 0), leg_r=(25, 0, 5), shin_r=(-40, 0, 0)),
    'twist': dict(waist=(5, 35, 14), neck=(15, 30, -10), arm_l=(80, 0, -60), fore_l=(80, 0, 0), arm_r=(140, 0, 25), fore_r=(60, 0, 0), leg_l=(60, 0, -20), shin_l=(-90, 0, 0), leg_r=(20, 0, 15), shin_r=(-50, 0, 0)),
}


# Face and palms to the wall of the bag, climbing for its mouth.
POSES['rise'] = dict(waist=(-14, 0, 3), neck=(-8, 0, 8), arm_l=(150, 0, -2), fore_l=(24, 0, -8), arm_r=(104, 0, -10), fore_r=(72, 0, 6))
POSES['sink'] = dict(waist=(-12, 0, 0), neck=(-8, 8, -14), arm_l=(100, 0, 10), fore_l=(76, 0, -8), arm_r=(146, 0, 0), fore_r=(30, 0, 8))


# What comes out through him; the rest of them stays in.
OUT = ('head', 'chest', 'arm_l', 'arm_r', 'fore_l', 'fore_r')


def person(b, pose, front, up, at, only=OUT):
    """
    A posed body as [(shape, k, limb)], its breastbone at `at`. Everyone is one
    of the infected's own sculpts, bent at the waist, neck, shoulders and hips.
    """
    b = {**BASE, **b}
    turns = {k: frame(*np.radians(v)) for k, v in (POSES[pose] if isinstance(pose, str) else pose).items()}
    j = A.joints(b)
    S, E, W = (np.array(j[k], np.float32) for k in ('shoulder', 'elbow', 'wrist'))
    H, K = np.array(A.HIP, np.float32), np.array(A.KNEE, np.float32)
    waist, neck = vec(0, 1.02, 0.02), vec(0, 1.47, 0.01)
    flip = vec(-1, 1, 1)
    out = []

    def chain(*links):
        """Turns, each about its own joint, the furthest joint first."""
        m, t = np.eye(3, dtype=np.float32), np.zeros(3, np.float32)
        for pivot, r in links:
            m2, t2 = r, pivot - r @ pivot
            m, t = m2 @ m, m2 @ t + t2
        return m, t

    I = np.eye(3, dtype=np.float32)
    bend = (waist, turns.get('waist', I))
    place = basis(front, up)
    chest = chain(bend)
    breast = chest[0] @ vec(0, 1.30, -0.09) + chest[1]
    big = b.get('size', 1.0)
    final = lambda m, t: (place @ m, place @ (t - breast) * big + np.array(at, np.float32))

    def put(shape, k, links, limb):
        if only and limb not in only:
            return
        lo, hi, f = shape
        grown = shape if big == 1 else (lo * big, hi * big, lambda p: f(p / big) * big)
        out.append((moved(grown, *final(*chain(*links))), k * big, limb))

    for shape, k in A.torso_shapes(b):
        y = (shape[0][1] + shape[1][1]) / 2
        if y > 1.46:
            continue
        put(shape, k, (bend,) if y > 1.02 else (), 'chest' if y > 1.02 else 'hips')
    put(head_shape(b, b['gape']), 0.02, ((neck, turns.get('neck', I)), bend), 'head')
    for s, side in ((1, 'r'), (-1, 'l')):
        g = (lambda x: x) if s > 0 else mirror
        P = (lambda x: x) if s > 0 else (lambda x: x * flip)
        up_, fo = turns.get('arm_' + side, I), turns.get('fore_' + side, I)
        for shape, k in A.arm_shapes(b):
            y = (shape[0][1] + shape[1][1]) / 2
            low = y < E[1] - 0.005
            links = (((P(E), fo),) if low else ()) + ((P(S), up_), bend)
            put(g(shape), k, links, ('fore_' if low else 'arm_') + side)
        th, sh = turns.get('leg_' + side, I), turns.get('shin_' + side, I)
        for shape, k in A.leg_shapes(b):
            y = (shape[0][1] + shape[1][1]) / 2
            low = y < K[1] - 0.02
            put(g(shape), k, (((P(K), sh),) if low else ()) + ((P(H), th),), ('shin_' if low else 'leg_') + side)
        put(g(ball((0.099, 0.045, -0.055), (0.045, 0.042, 0.125))), 0.02, ((P(K), sh), (P(H), th)), 'shin_' + side)
    return out


def soft(a, r):
    """A blur of about r samples, by three passes of a box."""
    n = max(1, int(round(r)))
    for axis in (0, 1):
        for _ in range(3):
            c = np.cumsum(np.pad(a, [(n + 1, n) if k == axis else (0, 0) for k in (0, 1)], mode='edge'), axis)
            hi, lo = [slice(None)] * 2, [slice(None)] * 2
            hi[axis], lo[axis] = slice(2 * n + 1, None), slice(None, -2 * n - 1)
            a = (c[tuple(hi)] - c[tuple(lo)]) / (2 * n + 1)
    return a.astype(np.float32)


def emboss(b, pose, up, depth, most, only=OUT, step=0.005):
    """
    How somebody lying under a sheet lifts it, as (heights, hollows, low corner, step):
    a posed body facing the sheet, its breastbone `depth` behind. Nothing
    lifts it much above `most`; the sheet hangs from peak to peak.
    """
    shapes = person(b, pose, (0, 0, -1), up, (0, 0, 0), only=only)
    lo, hi = np.min([s[0] for s, _, _ in shapes], 0) - 0.10, np.max([s[1] for s, _, _ in shapes], 0) + 0.10
    hi[2] = -depth + 0.012
    g = Grid(lo, hi, step)
    for s, k, _ in shapes:
        g.add(s, k)
    solid = g.d < 0
    first = np.argmax(solid, 2)
    x, y = np.indices(first.shape)
    here, before = g.d[x, y, first], g.d[x, y, np.maximum(first - 1, 0)]
    z = g.lo[2] + step * (first - np.clip(here / np.minimum(here - before, -1e-6), 0, 1))
    h = np.where(solid.any(2), np.maximum(-z - depth, 0), 0).astype(np.float32)
    broad = soft(h, 0.016 / step)
    out = most * (1 - np.exp(-broad / most)) + np.clip(0.95 * (h - broad), -0.55 * most, 0.55 * most)
    out = np.maximum(out, 0.80 * soft(np.maximum(out, 0), 0.022 / step))
    out = soft(np.maximum(out, 0), 1)
    return out, np.clip((soft(out, 0.014 / step) - out) / (0.10 * most), 0, 1), g.lo[:2], step


def limb(b, kind, a, z, roll=0.0, side=1, curl=None, foot=True):
    """
    A human forearm and hand ('arm'), or shin and foot ('leg'), laid from a to
    z, with the size that makes it that long.
    """
    b = {**BASE, **b}
    a, z = np.array(a, np.float32), np.array(z, np.float32)
    along = z - a
    L = float(np.linalg.norm(along))
    along /= L
    if kind == 'arm':
        if curl is not None:
            b['claw'] = curl
        j = A.joints(b)
        top = np.array(j['elbow'], np.float32)
        shapes = [(s, k) for s, k in A.arm_shapes(b) if (s[0][1] + s[1][1]) / 2 < top[1] - 0.005]
        own = 0.43
    else:
        top = np.array(A.KNEE, np.float32)
        shapes = [(s, k) for s, k in A.leg_shapes(b) if (s[0][1] + s[1][1]) / 2 < top[1] - 0.02]
        if foot:
            shapes.append((ball((0.099, 0.045, -0.055), (0.045, 0.042, 0.125)), 0.02))
        else:
            shapes = [(s, k) for s, k in shapes if (s[0][1] + s[1][1]) / 2 > 0.11]
        own = 0.47
    size = L / own
    side_way = np.cross(along, (0, 0, 1) if abs(along[2]) < 0.9 else (1, 0, 0))
    side_way /= np.linalg.norm(side_way)
    fwd = np.cross(side_way, along)
    c, s = np.cos(roll), np.sin(roll)
    x = side_way * c + fwd * s
    m = np.stack([x * side, -along, np.cross(x * side, -along) * 1.0], 1).astype(np.float32)
    out = []
    for shape, k in shapes:
        lo, hi, f = shape
        inner = (lo - top) * size, (hi - top) * size, (lambda p, f=f: f(p / size + top) * size)
        out.append((moved(inner, m, a), k * size, kind))
    return out
