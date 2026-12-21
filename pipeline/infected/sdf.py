"""Small signed-distance sculpting kit on numpy grids, meshed with OpenVDB.

Points are metres in the game's frame: x right, y up, the face toward -z.
"""
import numpy as np


def vec(*a):
    return np.array(a, dtype=np.float32)


class Field:
    """A distance field over a regular box of samples."""

    def __init__(self, lo, hi, step):
        self.lo, self.step = np.array(lo, np.float32), step
        self.n = np.ceil((np.array(hi) - self.lo) / step).astype(int) + 1
        axes = [self.lo[i] + step * np.arange(self.n[i], dtype=np.float32) for i in range(3)]
        self.p = np.stack(np.meshgrid(*axes, indexing='ij'), -1)
        self.d = np.full(self.n, 9.0, np.float32)

    def window(self, lo, hi):
        a = np.clip(np.floor((np.array(lo) - self.lo) / self.step).astype(int), 0, self.n)
        b = np.clip(np.ceil((np.array(hi) - self.lo) / self.step).astype(int) + 1, 0, self.n)
        return tuple(slice(i, j) for i, j in zip(a, b))

    def add(self, shape, k=0.02):
        lo, hi, f = shape
        pad = max(0.03, 1.6 * k)
        w = self.window(lo - pad, hi + pad)
        self.d[w] = smin(self.d[w], f(self.p[w]), k)

    def cut(self, shape, k=0.008):
        lo, hi, f = shape
        w = self.window(lo - 2 * k - 0.004, hi + 2 * k + 0.004)
        self.d[w] = -smin(-self.d[w], f(self.p[w]), k)

    def mesh(self, iso=0.0):
        """Vertices and quads/triangles of the surface, facing out."""
        import openvdb
        grid = openvdb.FloatGrid(background=9.0)
        grid.copyFromArray(np.clip(self.d, -9, 9))
        pts, tris, quads = grid.convertToPolygons(isovalue=iso, adaptivity=0)
        pts = pts * self.step + self.lo
        # Wind every face outwards; cloth collides on the side a face shows.
        t = np.concatenate([tris, quads[:, :3]]) if len(tris) else quads[:, :3]
        a, b, c = (pts[t[:, i]] for i in range(3))
        turn = -1 if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0 else 1
        faces = [tuple(int(i) for i in f[::turn]) for f in quads] + [tuple(int(i) for i in f[::turn]) for f in tris]
        return pts, faces


def smin(a, b, k):
    if k <= 0:
        return np.minimum(a, b)
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.minimum(a, b) - h * h * k * 0.25


def frame(rx=0, ry=0, rz=0):
    cx, sx, cy, sy, cz, sz = (f(a) for a in (rx, ry, rz) for f in (np.cos, np.sin))
    X = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    Y = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    Z = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return (Z @ Y @ X).astype(np.float32)


def ball(c, r, rot=(0, 0, 0)):
    """An ellipsoid: centre, three radii, Euler tilt."""
    c, r = vec(*c), vec(*r) if np.ndim(r) else vec(r, r, r)
    m = frame(*rot)
    reach = float(r.max())

    def f(p):
        q = (p - c) @ m
        a = np.linalg.norm(q / r, axis=-1)
        b = np.linalg.norm(q / (r * r), axis=-1)
        return a * (a - 1) / np.maximum(b, 1e-6)

    return c - reach, c + reach, f


def bone(a, b, ra, rb, flat=(1, 1, 1)):
    """A tapered capsule. flat squashes its section along the world axes."""
    a, b, s = vec(*a), vec(*b), vec(*flat)
    ab = b - a
    n = float(ab @ ab)
    r = max(ra, rb) * max(flat)

    def f(p):
        t = np.clip(((p - a) @ ab) / n, 0, 1)
        q = (p - a - t[..., None] * ab) / s
        return (np.linalg.norm(q, axis=-1) - (ra + (rb - ra) * t)) * min(flat)

    return np.minimum(a, b) - r, np.maximum(a, b) + r, f


def slab(c, h, r=0.004, rot=(0, 0, 0)):
    """A rounded box: centre and half sizes."""
    c, h = vec(*c), vec(*h)
    m = frame(*rot)
    reach = float(np.linalg.norm(h))

    def f(p):
        q = np.abs((p - c) @ m) - (h - r)
        return np.linalg.norm(np.maximum(q, 0), axis=-1) + np.minimum(q.max(-1), 0) - r

    return c - reach, c + reach, f


def mirror(shape):
    lo, hi, f = shape
    s = vec(-1, 1, 1)
    return np.minimum(lo * s, hi * s), np.maximum(lo * s, hi * s), lambda p: f(p * s)


def turned(shape, pivot, m):
    """The same shape rotated by m about pivot."""
    lo, hi, f = shape
    pivot = vec(*pivot)
    corners = np.array([[(lo, hi)[i][0], (lo, hi)[j][1], (lo, hi)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)])
    c = (corners - pivot) @ m.T + pivot
    return c.min(0), c.max(0), lambda p: f((p - pivot) @ m + pivot)
