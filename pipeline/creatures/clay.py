"""A creature's clay: ordered signed-distance strokes, sampled in parallel tiles.

A two-metre reach at two-millimetre samples is far too large for one grid, so
only the tiles a stroke touches are filled. Metres; x right, y up, the face
toward -z, as in pipeline/infected/sdf.py, whose shapes these strokes are.
"""
import os
import sys
from multiprocessing import get_context

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'infected'))
from noise import fbm, ridge, step, value  # noqa: F401
from sdf import ball, bone, frame, mirror, slab, smin, vec  # noqa: F401

TILE = 48
_work = None


class Clay:
    """Strokes in order. Has a Field's add and cut, so anatomy.head_field can draw on it."""

    def __init__(self, *_):
        self.ops = []

    def add(self, shape, k=0.02):
        self.ops.append((1, shape, k))

    def cut(self, shape, k=0.008):
        self.ops.append((-1, shape, k))

    def both(self, shape, k=0.02):
        self.add(shape, k)
        self.add(mirror(shape), k)

    def cut2(self, shape, k=0.008):
        self.cut(shape, k)
        self.cut(mirror(shape), k)

    def take(self, other, place=lambda s: s, grow=1.0):
        for sign, shape, k in other.ops:
            self.ops.append((sign, place(shape), k * grow))

    def near(self, lo, hi):
        out = []
        for op in self.ops:
            a, b, _ = op[1]
            pad = max(0.03, 1.6 * op[2]) if op[0] > 0 else 2 * op[2] + 0.004
            if (a - pad <= hi).all() and (b + pad >= lo).all():
                out.append(op)
        return out

    def distance(self, p, ops=None):
        d = np.full(p.shape[:-1], 9.0, np.float32)
        for sign, (lo, hi, f), k in self.ops if ops is None else ops:
            d = smin(d, f(p), k) if sign > 0 else -smin(-d, f(p), k)
        return d.astype(np.float32)

    def bounds(self):
        lo = np.min([s[0] - 0.03 for sign, s, _ in self.ops if sign > 0], 0)
        hi = np.max([s[1] + 0.03 for sign, s, _ in self.ops if sign > 0], 0)
        return lo, hi


def _tile(t):
    clay, lo, h = _work
    a = lo + np.array(t) * TILE * h
    ops = clay.near(a, a + TILE * h)
    if not any(o[0] > 0 for o in ops):
        return None
    axes = [a[i] + h * np.arange(TILE, dtype=np.float32) for i in range(3)]
    # Eight probes first: most tiles are nowhere near the surface.
    c = np.stack(np.meshgrid(*[x[[6, 18, 30, 42]] for x in axes], indexing='ij'), -1)
    d = clay.distance(c, ops)
    if d.min() > 24 * h or d.max() < -24 * h:
        return (t, None, d.max() < 0)
    p = np.stack(np.meshgrid(*axes, indexing='ij'), -1)
    d = np.clip(clay.distance(p, ops), -6 * h, 6 * h)
    return (t, d.astype(np.float16), False)


def fire(clay, h, path, cores=int(os.environ.get('CORES', 5))):
    """Sample every tile and save the ones a surface runs through."""
    global _work
    lo, hi = clay.bounds()
    n = np.ceil((hi - lo) / (TILE * h)).astype(int)
    _work = (clay, lo.astype(np.float32), h)
    todo = [(i, j, k) for i in range(n[0]) for j in range(n[1]) for k in range(n[2])]
    with get_context('fork').Pool(cores) as pool:
        got = [r for r in pool.imap_unordered(_tile, todo, chunksize=4) if r]
    full = [r for r in got if r[1] is not None]
    solid = [r[0] for r in got if r[1] is None and r[2]]
    np.savez(path, tiles=np.stack([r[1] for r in full]), at=np.array([r[0] for r in full]), solid=np.array(solid).reshape(-1, 3), lo=lo, step=h, tile=TILE)
    return len(full)


# ---- More shapes ---------------------------------------------------------
def placed(shape, rot, scale, src, dst):
    """A shape carried from src to dst, turned and scaled."""
    lo, hi, f = shape
    src, dst = vec(*src), vec(*dst)
    corners = np.array([[(lo, hi)[i][0], (lo, hi)[j][1], (lo, hi)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)])
    c = (corners - src) @ rot.T * scale + dst
    return c.min(0), c.max(0), lambda p: f((p - dst) @ rot / scale + src) * scale


def warped(shape, fn, pad):
    """The same shape seen through fn, which moves points by at most pad."""
    lo, hi, f = shape
    return lo - pad, hi + pad, lambda p: f(fn(p))


def rough(shape, amount, scale, seed=0, octaves=3):
    lo, hi, f = shape
    return lo - amount, hi + amount, lambda p: f(p) + amount * 2 * (fbm(p, scale, octaves, seed) - 0.5)


def belly(a, b, r0, rm, r1, at=0.45, flat=(1, 1, 1), sharp=1.0):
    """A muscle: a spindle from a to b, thickest at `at`."""
    a, b, s = vec(*a), vec(*b), vec(*flat)
    ab = b - a
    n = float(ab @ ab)
    r = max(r0, rm, r1) * max(flat)

    def f(p):
        t = np.clip(((p - a) @ ab) / n, 0, 1)
        q = (p - a - t[..., None] * ab) / s
        u = np.where(t < at, t / at, (1 - t) / (1 - at))
        u = (u * u * (3 - 2 * u)) ** sharp
        ends = np.where(t < at, r0, r1)
        return (np.linalg.norm(q, axis=-1) - (ends + (rm - ends) * u)) * min(flat) * 0.92

    return np.minimum(a, b) - r, np.maximum(a, b) + r, f


def cord(points, r, r1=None, flat=None):
    """A tube through points, its radius running from r to r1 (or a list)."""
    P = np.array(points, np.float32)
    R = np.asarray(r, np.float32) if np.ndim(r) else np.linspace(r, r if r1 is None else r1, len(P)).astype(np.float32)
    s = vec(1, 1, 1) if flat is None else vec(*flat)

    def f(p):
        best = None
        for a, b, ra, rb in zip(P, P[1:], R, R[1:]):
            ab = b - a
            t = np.clip(((p - a) @ ab) / max(float(ab @ ab), 1e-9), 0, 1)
            d = np.linalg.norm((p - a - t[..., None] * ab) / s, axis=-1) - (ra + (rb - ra) * t)
            best = d if best is None else np.minimum(best, d)
        return best * float(s.min())

    m = float(R.max() * s.max())
    return P.min(0) - m, P.max(0) + m, f


def curve(points, n=24):
    """Points along a smooth curve through a few."""
    P = np.array(points, np.float32)
    if len(P) < 3:
        return np.linspace(P[0], P[-1], n)
    Q = np.concatenate([[2 * P[0] - P[1]], P, [2 * P[-1] - P[-2]]])
    out = []
    for x in np.linspace(0, len(P) - 1 - 1e-5, n):
        i = int(x)
        t = x - i
        a, b, c, d = Q[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(out, np.float32)


def web(a, b, c, r):
    """A flat triangle of skin of half thickness r."""
    a, b, c = vec(*a), vec(*b), vec(*c)
    ba, cb, ac = b - a, c - b, a - c
    nor = np.cross(ba, ac)

    def f(p):
        pa, pb, pc = p - a, p - b, p - c
        dot = lambda u, v: (u * v).sum(-1)
        inside = np.sign(dot(np.cross(ba, nor), pa)) + np.sign(dot(np.cross(cb, nor), pb)) + np.sign(dot(np.cross(ac, nor), pc)) < 2
        edge = lambda e, q: ((e * np.clip(dot(e, q) / (e @ e), 0, 1)[..., None] - q) ** 2).sum(-1)
        far = np.minimum(np.minimum(edge(ba, pa), edge(cb, pb)), edge(ac, pc))
        return np.sqrt(np.where(inside, far, dot(nor, pa) ** 2 / (nor @ nor))) - r

    P = np.stack([a, b, c])
    return P.min(0) - r, P.max(0) + r, f


def spike(a, b, r, tip=0.0006, flat=(1, 1, 1)):
    return bone(a, b, r, tip, flat)


def hide(clay, off, thick, keep, lo, hi):
    """Cloth or webbing lying on what clay has so far: a shell off the surface,
    kept where keep(p) is negative."""
    ops = list(clay.ops)
    base = Clay()
    base.ops = ops
    lo, hi = vec(*lo), vec(*hi)

    def f(p):
        d = base.distance(p, base.near(p.reshape(-1, 3).min(0), p.reshape(-1, 3).max(0)))
        return np.maximum(np.abs(d - off) - thick, keep(p))

    return lo, hi, f


def unit(v):
    v = np.asarray(v, np.float32)
    return v / max(np.linalg.norm(v), 1e-9)


def turn(axis, a):
    x, y, z = unit(axis)
    c, s = np.cos(a), np.sin(a)
    return np.array([[c + x * x * (1 - c), x * y * (1 - c) - z * s, x * z * (1 - c) + y * s],
                     [y * x * (1 - c) + z * s, c + y * y * (1 - c), y * z * (1 - c) - x * s],
                     [z * x * (1 - c) - y * s, z * y * (1 - c) + x * s, c + z * z * (1 - c)]], np.float32)
