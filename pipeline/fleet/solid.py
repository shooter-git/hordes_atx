"""Surfacing kit for the vehicles: numpy only, nothing sampled from elsewhere.

A body panel is the zero set of a function f(x, y, z) blended from the curves
of its side, front and top views. `surface` meshes it finely; `cut` splits the
mesh along further curves, so lamps, glass and panel gaps have true edges
however coarse the mesh later becomes. pipeline/fleet/pack.mjs simplifies.

Game space: metres, +y up, the nose toward -z, the ground at y = 0.
"""
import json
from pathlib import Path

import numpy as np

pi = np.pi


# --- Curves -----------------------------------------------------------------
def spline(*knots):
    """Natural cubic through (x, y) knots, straight beyond the ends."""
    k = np.asarray(knots, float)
    x, y = k[:, 0], k[:, 1]
    n, h = len(x), np.diff(x)
    slope = np.diff(y) / h
    m = np.zeros(n)
    if n > 2:
        a = np.diag(2 * (h[:-1] + h[1:])) + np.diag(h[1:-1], 1) + np.diag(h[1:-1], -1)
        m[1:-1] = np.linalg.solve(a, 6 * np.diff(slope))

    def at(q):
        q = np.asarray(q, float)
        i = np.clip(np.searchsorted(x, q) - 1, 0, n - 2)
        c = np.clip(q, x[0], x[-1])
        s, t = x[i + 1] - c, c - x[i]
        v = (m[i] * s**3 + m[i + 1] * t**3) / (6 * h[i])
        v = v + (y[i] / h[i] - m[i] * h[i] / 6) * s + (y[i + 1] / h[i] - m[i + 1] * h[i] / 6) * t
        first = slope[0] - m[1] * h[0] / 6
        last = slope[-1] + m[-2] * h[-1] / 6
        return v + np.where(q < x[0], (q - x[0]) * first, 0) + np.where(q > x[-1], (q - x[-1]) * last, 0)

    return at


def smax(a, b, k):
    h = np.maximum(k - np.abs(a - b), 0) / k
    return np.maximum(a, b) + h * h * h * k / 6


def smin(a, b, k):
    return -smax(-a, -b, k)


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def bump(x, w):
    return np.exp(-((x / w) ** 2))


def smooth(points, n=8, closed=False):
    """A Catmull-Rom curve through 2D or 3D points."""
    p = np.asarray(points, float)
    m = len(p)
    if closed:
        q = np.vstack([p[-1], p, p[0], p[1]])
    else:
        q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, m + (1 if closed else 0)):
        a, b, c, d = q[i - 1], q[i], q[i + 1], q[i + 2]
        for j in range(n):
            t = j / n
            out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    if not closed:
        out.append(p[-1])
    return np.array(out)


def rounded(points, r, n=5):
    """A closed polygon with its corners rounded off; r may be per corner."""
    p = np.asarray(points, float)
    r = np.broadcast_to(r, len(p))
    out = []
    for i in range(len(p)):
        a, b, c = p[i - 1], p[i], p[(i + 1) % len(p)]
        u, v = a - b, c - b
        lu, lv = np.linalg.norm(u), np.linalg.norm(v)
        u, v = u / lu, v / lv
        half = np.arccos(np.clip(u @ v, -1, 1)) / 2
        d = min(r[i] / np.tan(half), .49 * lu, .49 * lv)
        for t in np.linspace(0, 1, n):
            e, g = b + u * d, b + v * d
            out.append((1 - t) ** 2 * e + 2 * t * (1 - t) * b + t * t * g)
    return np.array(out)


def line(points):
    """Signed distance to an open run of segments: the sign is the side."""
    p = np.asarray(points, float)
    p = p[np.concatenate([[True], np.abs(np.diff(p, axis=0)).sum(1) > 1e-9])]
    a, b = p[:-1], p[1:]
    d = b - a
    ll = (d * d).sum(1)

    def at(u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), v)
        shape = u.shape
        u, v = u.ravel(), v.ravel()
        best = np.full(u.shape, np.inf)
        sign = np.ones(u.shape)
        for i in range(len(a)):
            x, y = u - a[i, 0], v - a[i, 1]
            t = np.clip((x * d[i, 0] + y * d[i, 1]) / ll[i], 0, 1)
            e = (x - t * d[i, 0]) ** 2 + (y - t * d[i, 1]) ** 2
            m = e < best - 1e-12
            best = np.where(m, e, best)
            sign = np.where(m, np.where(x * d[i, 1] - y * d[i, 0] >= 0, 1, -1), sign)
        return (np.sqrt(best) * sign).reshape(shape)

    return at


def poly(points):
    """Signed distance to a closed outline, negative inside."""
    p = np.asarray(points, float)
    edge = line(np.vstack([p, p[:1]]))

    def at(u, v):
        u, v = np.broadcast_arrays(np.asarray(u, float), v)
        inside = np.zeros(u.shape, bool)
        for i in range(len(p)):
            (a, b), (c, d) = p[i - 1], p[i]
            if b == d:
                continue
            inside ^= ((b > v) != (d > v)) & (u < (c - a) * (v - b) / (d - b) + a)
        return np.where(inside, -1, 1) * np.abs(edge(u, v))

    return at


# --- Fine meshes --------------------------------------------------------------
class Mesh:
    def __init__(self, f, p, t, h):
        self.f, self.p, self.t, self.h = f, p, t, h
        self.mat = np.zeros(len(t), int)
        self.s = np.ones(len(p))
        self.lock = np.zeros(len(p), bool)
        self.mid = np.abs(p[:, 0]) < 1e-9

    def grad(self, p, f=None, e=6e-4):
        f = f or self.f
        x, y, z = p.T
        return np.stack([f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)], 1) / (2 * e)

    def settle(self, p, mid, n=3):
        for _ in range(n):
            g = self.grad(p)
            if mid is not None:
                g[mid, 0] = 0
            d = self.f(*p.T) / np.maximum((g * g).sum(1), 1e-6)
            p = p - np.clip(d, -.5 * self.h, .5 * self.h)[:, None] * g
        return p

    # Set where a pane should be shaded smoother than it is.
    shade = None

    @property
    def n(self):
        if self.shade is not None:
            return self.shade
        g = self.grad(self.p)
        g[self.mid, 0] = 0
        return g / np.maximum(np.linalg.norm(g, axis=1), 1e-9)[:, None]

    def centre(self):
        return self.p[self.t].mean(1)

    def at(self, field):
        """field evaluated at each triangle's centre."""
        return field(*self.centre().T)

    def cut(self, field, level=0., snap=.3):
        """Split triangles along field = level."""
        def g(p):
            return field(*p.T) - level
        d = g(self.p)
        far = 4 * self.h
        near = np.abs(d) < snap * self.h
        crossing = np.zeros(len(self.p), bool)
        dt = d[self.t]
        hit = (dt.min(1) < 0) & (dt.max(1) > 0) & (np.abs(dt).max(1) < far)
        crossing[self.t[hit]] = True
        move = near & crossing & ~self.lock
        if move.any():
            p = self.p[move]
            for _ in range(2):
                n = self.grad(p)
                n /= np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
                k = self.grad(p, lambda *a: field(*a))
                k[self.mid[move], 0] = 0
                k -= (k * n).sum(1)[:, None] * n
                q = np.maximum((k * k).sum(1), .05)
                p = p - np.clip(g(p) / q, -snap * self.h * 1.5, snap * self.h * 1.5)[:, None] * k
                p = self.settle(p, self.mid[move], 1)
            self.p[move] = p
            self.lock[move] = True
            d[move] = 0
        d[np.abs(d) < .04 * self.h] = 0
        self.lock |= (d == 0) & crossing
        dt = d[self.t]
        sg = np.sign(dt)
        hit = (sg.min(1) < 0) & (sg.max(1) > 0) & (np.abs(dt).max(1) < far)
        if not hit.any():
            return d
        T, M = self.t[hit], self.mat[hit]
        S = sg[hit]
        keep_t, keep_m = self.t[~hit], self.mat[~hit]
        # One new vertex for each split edge.
        e = np.sort(np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
        es = np.sign(d[e])
        e = np.unique(e[es[:, 0] * es[:, 1] < 0], axis=0)
        t = d[e[:, 0]] / (d[e[:, 0]] - d[e[:, 1]])
        a, b = self.p[e[:, 0]], self.p[e[:, 1]]
        mid = self.mid[e].all(1)
        lo, hi, dl, dh = np.zeros(len(e)), np.ones(len(e)), d[e[:, 0]].copy(), d[e[:, 1]].copy()
        for _ in range(3):
            q = self.settle(a + (b - a) * t[:, None], mid, 1)
            v = g(q)
            left = np.sign(v) == np.sign(dl)
            lo, dl = np.where(left, t, lo), np.where(left, v, dl)
            hi, dh = np.where(left, hi, t), np.where(left, dh, v)
            t = np.clip(lo + (hi - lo) * dl / np.where(np.abs(dl - dh) < 1e-12, 1, dl - dh), .02, .98)
        q = self.settle(a + (b - a) * t[:, None], mid, 2)
        q[mid, 0] = 0
        base = len(self.p)
        self.s = np.concatenate([self.s, self.s[e[:, 0]] * (1 - t) + self.s[e[:, 1]] * t])
        self.p = np.vstack([self.p, q])
        self.lock = np.concatenate([self.lock, np.ones(len(e), bool)])
        self.mid = np.concatenate([self.mid, mid])
        d = np.concatenate([d, np.zeros(len(e))])
        big = base + len(e)
        key = e[:, 0] * big + e[:, 1]

        def new(i, j):
            k = np.minimum(i, j) * big + np.maximum(i, j)
            return base + np.searchsorted(key, k)
        out, om = [], []
        one = (S == 0).any(1)
        # A corner on the line: two triangles.
        if one.any():
            t1, r = T[one], np.argmax(S[one] == 0, 1)
            i = np.arange(len(t1))
            A, B, C = t1[i, r], t1[i, (r + 1) % 3], t1[i, (r + 2) % 3]
            X = new(B, C)
            out += [np.stack([A, B, X], 1), np.stack([A, X, C], 1)]
            om += [M[one], M[one]]
        # One corner alone: a triangle and a quad.
        two = ~one
        if two.any():
            t2, s2 = T[two], S[two]
            r = np.argmax(s2 == -np.sign(s2.sum(1))[:, None], 1)
            i = np.arange(len(t2))
            A, B, C = t2[i, r], t2[i, (r + 1) % 3], t2[i, (r + 2) % 3]
            X, Y = new(A, B), new(A, C)
            flip = np.linalg.norm(self.p[X] - self.p[C], axis=1) < np.linalg.norm(self.p[Y] - self.p[B], axis=1)
            out.append(np.stack([A, X, Y], 1))
            out.append(np.where(flip[:, None], np.stack([X, B, C], 1), np.stack([X, B, Y], 1)))
            out.append(np.where(flip[:, None], np.stack([X, C, Y], 1), np.stack([Y, B, C], 1)))
            om += [M[two]] * 3
        self.t = np.vstack([keep_t] + out)
        self.mat = np.concatenate([keep_m] + om)
        return d

    def seam(self, field, w=.014, where=None):
        """A panel gap: the shader draws it from the distance kept in s."""
        self.cut(field)
        self.cut(field, w)
        self.cut(field, -w)
        d = np.abs(field(*self.p.T)) / w
        if where is not None:
            d = np.where(where(*self.p.T), d, 1)
        self.s = np.minimum(self.s, np.clip(d, 0, 1))

    def edge(self, field, w=.012):
        """Shade the edge of a cut-out like a panel gap, on its outer side."""
        self.cut(field, w)
        d = field(*self.p.T) / w
        self.s = np.where(d > -1e-3, np.minimum(self.s, np.clip(d, 0, 1)), self.s)

    def paint(self, mask, mat):
        self.mat[mask] = mat

    def drop(self, mask):
        self.t, self.mat = self.t[~mask], self.mat[~mask]

    def take_copy(self, mask):
        """The masked triangles as their own mesh."""
        m = Mesh.__new__(Mesh)
        m.__dict__.update(self.__dict__)
        m.t, m.mat = self.t[mask], self.mat[mask]
        return m

    def take(self, mask):
        """The same, removed from this one."""
        m = self.take_copy(mask)
        self.drop(mask)
        return m

    def rim(self):
        """Boundary edges in winding order, leaving out the centre plane."""
        e = np.concatenate([self.t[:, [0, 1]], self.t[:, [1, 2]], self.t[:, [2, 0]]])
        key = np.sort(e, 1)
        _, inv, count = np.unique(key, axis=0, return_inverse=True, return_counts=True)
        e = e[count[inv.ravel()] == 1]
        return e[~self.mid[e].all(1)]


def surface(f, lo, hi, h, half=True):
    """Mesh f = 0 on a grid of cell h, then settle it onto the true surface."""
    lo, hi = np.array(lo, float), np.array(hi, float)
    if half:
        lo[0] = -.5 * h
    n = np.ceil((hi - lo) / h).astype(int) + 1
    ax = [lo[i] + h * np.arange(n[i]) for i in range(3)]
    v = np.asarray(f(ax[0][:, None, None], ax[1][None, :, None], ax[2][None, None, :]))
    v = np.broadcast_to(v, n).astype(np.float32)
    neg = v < 0
    # Cells with a sign change get one vertex, at the mean of its crossings.
    c = np.zeros(n - 1, np.int8)
    for i in range(8):
        a, b, d = i & 1, i >> 1 & 1, i >> 2
        c += neg[a:n[0] - 1 + a, b:n[1] - 1 + b, d:n[2] - 1 + d]
    cell = np.argwhere((c > 0) & (c < 8))
    ident = np.full(n - 1, -1, np.int64)
    ident[tuple(cell.T)] = np.arange(len(cell))
    total, count = np.zeros((len(cell), 3)), np.zeros(len(cell))
    corner = [np.array([i & 1, i >> 1 & 1, i >> 2]) for i in range(8)]
    for i in range(8):
        for k in range(3):
            j = i | 1 << k
            if j == i:
                continue
            a, b = v[tuple((cell + corner[i]).T)], v[tuple((cell + corner[j]).T)]
            m = (a < 0) != (b < 0)
            t = np.where(m, a / np.where(m, a - b, 1), 0)
            total[m] += (corner[i] + t[:, None] * (corner[j] - corner[i]))[m]
            count += m
    p = lo + h * (cell + total / count[:, None])
    tri = []
    for k in range(3):
        u, w = (k + 1) % 3, (k + 2) % 3
        a = np.moveaxis(neg, k, 0)
        cross = np.argwhere(np.moveaxis(a[1:] != a[:-1], 0, k))
        ok = (cross[:, u] > 0) & (cross[:, w] > 0) & (cross[:, u] < n[u] - 1) & (cross[:, w] < n[w] - 1)
        cross = cross[ok]
        q = []
        for du, dw in ((-1, -1), (0, -1), (0, 0), (-1, 0)):
            e = cross.copy()
            e[:, u] += du
            e[:, w] += dw
            q.append(ident[tuple(e.T)])
        q = np.stack(q, 1)
        out = neg[tuple(cross.T)]
        q = np.where(out[:, None], q, q[:, ::-1])
        short = np.linalg.norm(p[q[:, 0]] - p[q[:, 2]], axis=1) <= np.linalg.norm(p[q[:, 1]] - p[q[:, 3]], axis=1)
        tri.append(np.where(short[:, None], q[:, [0, 1, 2]], q[:, [0, 1, 3]]))
        tri.append(np.where(short[:, None], q[:, [0, 2, 3]], q[:, [1, 2, 3]]))
    t = np.vstack(tri)
    m = Mesh(f, p, t, h)
    if half:
        m.mid = np.abs(p[:, 0]) < .01 * h
        m.p[m.mid, 0] = 0
        m.drop((m.p[m.t][:, :, 0] < -1e-6).any(1))
    m.p = m.settle(m.p, m.mid, 6)
    return m


# --- Output -------------------------------------------------------------------
def frame(w):
    w = np.asarray(w, float) / np.linalg.norm(w)
    u = np.cross([0, 1, 0] if abs(w[1]) < .9 else [1, 0, 0], w)
    u /= np.linalg.norm(u)
    return u, np.cross(w, u), w


def turn(rx=0., ry=0., rz=0.):
    """Rotation matrix, applied z, then x, then y as three's 'YXZ' order."""
    c, s = np.cos, np.sin
    X = np.array([[1, 0, 0], [0, c(rx), -s(rx)], [0, s(rx), c(rx)]])
    Y = np.array([[c(ry), 0, s(ry)], [0, 1, 0], [-s(ry), 0, c(ry)]])
    Z = np.array([[c(rz), -s(rz), 0], [s(rz), c(rz), 0], [0, 0, 1]])
    return Y @ X @ Z


class Part:
    """A bag of triangles that is simplified, drawn and dropped as one."""

    def __init__(self, name, mirror=True, kind='body', err=(.0013, .004, .014), far=2, lift=.03, at=None, tilt=0.):
        self.head = dict(name=name, mirror=mirror, kind=kind, err=list(err), far=far, lift=lift)
        if at is not None:
            self.head['at'] = at
        if tilt:
            self.head['tilt'] = tilt
        self.rows, self.m = [], []

    def tris(self, p, n, mat, s=1., uv=(0., 0.)):
        """p, n: (k, 3, 3); mat: a number or (k,)."""
        k = len(p)
        row = np.empty((k, 3, 9), np.float32)
        row[..., :3], row[..., 3:6] = p, n
        row[..., 6] = s
        row[..., 7:] = uv
        self.rows.append(row)
        self.m.append(np.broadcast_to(mat, k).astype(np.uint32))

    def mesh(self, m, mat=None, offset=0., flip=False):
        n = m.n
        p = m.p - n * offset
        if flip:
            n = -n
        t = m.t[:, ::-1] if flip else m.t
        self.tris(p[t], n[t], m.mat if mat is None else mat, m.s[t])

    def quads(self, a, b, c, d, mat, n=None, s=1.):
        """Rows of flat quads, each (k, 3)."""
        a, b, c, d = (np.atleast_2d(np.asarray(q, float)) for q in (a, b, c, d))
        if n is None:
            n = np.cross(c - a, d - b)
        n = np.atleast_2d(np.asarray(n, float))
        n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
        n = np.repeat(np.broadcast_to(n, a.shape)[:, None], 3, 1)
        self.tris(np.stack([a, b, c], 1), n, mat, s)
        self.tris(np.stack([a, c, d], 1), n, mat, s)

    def wall(self, m, offset, mat, to=None):
        """Sides joining a cut-out's edge to the same edge set back."""
        n, e = m.n, m.rim()
        if to is None:
            back = m.p - n * offset
        else:
            back = to(m.p)
        self.strip(m.p, back, e, mat)

    def strip(self, front, back, e, mat, sharp=.75):
        """A band between two matching runs of points, e pairing its edges.
        Normals flow along it except round tight corners, so the simplifier
        sees one seam and not a break at every step."""
        a, b, c, d = front[e[:, 0]], front[e[:, 1]], back[e[:, 1]], back[e[:, 0]]
        n = np.cross(c - a, d - b)
        n /= np.maximum(np.linalg.norm(n, axis=1), 1e-12)[:, None]
        total = np.zeros((len(front), 3))
        np.add.at(total, e[:, 0], n)
        np.add.at(total, e[:, 1], n)
        total /= np.maximum(np.linalg.norm(total, axis=1), 1e-12)[:, None]
        na, nb = (np.where((total[e[:, k]] * n).sum(1)[:, None] > sharp, total[e[:, k]], n) for k in (0, 1))
        self.tris(np.stack([a, b, c], 1), np.stack([na, nb, nb], 1), mat)
        self.tris(np.stack([a, c, d], 1), np.stack([na, nb, na], 1), mat)

    def inset(self, m, offset, mat=None, wall=None):
        self.mesh(m, mat, offset)
        self.wall(m, offset, m.mat[0] if wall is None else wall)

    # Solids ----------------------------------------------------------------
    def grid(self, P, mat, closed=False, uv=False, s=None, flip=False):
        """A smooth sheet through a (rows, columns, 3) net of points."""
        P = np.asarray(P, float)
        if closed:
            P = np.concatenate([P, P[:, :1]], 1)
        du = np.gradient(P, axis=1)
        if closed:
            du[:, 0] = du[:, -1] = (P[:, 1] - P[:, -2]) / 2
        n = np.cross(du, np.gradient(P, axis=0))
        n /= np.maximum(np.linalg.norm(n, axis=2), 1e-12)[..., None]
        if flip:
            n = -n
        r, c = P.shape[:2]
        i, j = (g.ravel() for g in np.meshgrid(np.arange(r - 1), np.arange(c - 1), indexing='ij'))
        a, b, d, e = (i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)
        for tri in ((a, b, d), (a, d, e)):
            if flip:
                tri = tri[::-1]
            I, J = np.stack([k[0] for k in tri], 1), np.stack([k[1] for k in tri], 1)
            t = np.stack([J / (c - 1), I / (r - 1)], -1) if uv else (0., 0.)
            self.tris(P[I, J], n[I, J], mat, 1. if s is None else np.asarray(s)[I, J], t)

    def box(self, mat, centre, size, r=.006, rot=None, taper=None):
        """A box with rounded edges and flat faces. taper scales the +y end."""
        half = np.asarray(size, float) / 2
        r = min(r, .49 * 2 * half.min())
        R = np.eye(3) if rot is None else rot
        c = np.asarray(centre, float)

        def place(p, n):
            p = np.asarray(p, float)
            if taper:
                k = 1 + (np.asarray(taper) - 1) * ((p[..., 1:2] / half[1] + 1) / 2)
                p = p * np.concatenate([k[..., :1], np.ones_like(k[..., :1]), k[..., -1:]], -1)
            return p @ R.T + c, np.broadcast_to(np.asarray(n, float), p.shape) @ R.T
        for k in range(3):
            u, w = (k + 1) % 3, (k + 2) % 3
            for sg in (-1, 1):
                q, nn = np.zeros((4, 3)), np.zeros(3)
                nn[k] = sg
                q[:, k] = sg * half[k]
                q[:, u] = np.array([-1, 1, 1, -1]) * sg * (half[u] - r)
                q[:, w] = np.array([-1, -1, 1, 1]) * (half[w] - r)
                p, n = place(q, nn)
                self.tris(np.stack([p[[0, 1, 2]], p[[0, 2, 3]]]), np.stack([n[[0, 1, 2]], n[[0, 2, 3]]]), mat)
        if r <= .0005:
            return
        for k in range(3):
            u, w = (k + 1) % 3, (k + 2) % 3
            for a in (-1, 1):
                for b in (-1, 1):
                    q, n = np.zeros((4, 3)), np.zeros((4, 3))
                    q[:, k] = np.array([-1, 1, 1, -1]) * (half[k] - r)
                    q[:2, u], q[:2, w] = a * half[u], b * (half[w] - r)
                    q[2:, u], q[2:, w] = a * (half[u] - r), b * half[w]
                    n[:2, u], n[2:, w] = a, b
                    if a * b > 0:
                        q, n = q[::-1], n[::-1]
                    p, n = place(q, n)
                    self.tris(np.stack([p[[0, 1, 2]], p[[0, 2, 3]]]), np.stack([n[[0, 1, 2]], n[[0, 2, 3]]]), mat)
        for a in (-1, 1):
            for b in (-1, 1):
                for d in (-1, 1):
                    sg = np.array([a, b, d])
                    q = (half - r) * sg + np.diag(sg) * r
                    n = np.diag(sg).astype(float)
                    if a * b * d < 0:
                        q, n = q[::-1], n[::-1]
                    p, n = place(q, n)
                    self.tris(p[None], n[None], mat)

    def tube(self, mat, path, r, sides=8, closed=False, cap=True, flat=None):
        """A round bar along a path; r may vary, flat squashes it."""
        P = np.asarray(path, float)
        k = len(P)
        r = np.broadcast_to(r, k)
        if closed:
            T = np.roll(P, -1, 0) - np.roll(P, 1, 0)
        else:
            T = np.gradient(P, axis=0)
        T /= np.linalg.norm(T, axis=1)[:, None]
        u = frame(T[0])[0]
        ring = []
        for i in range(k):
            u = u - (u @ T[i]) * T[i]
            u /= np.linalg.norm(u)
            a = 2 * pi * np.arange(sides) / sides
            w = np.cross(T[i], u)
            ring.append(P[i] + r[i] * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * w * (flat or 1)))
        ring = np.array(ring)
        if closed:
            ring = np.concatenate([ring, ring[:1]])
        self.grid(ring, mat, closed=True)
        if cap and not closed:
            for q, n, order in ((ring[0], -T[0], -1), (ring[-1], T[-1], 1)):
                q = q[::order]
                c = q.mean(0)
                a, b = q, np.roll(q, -1, 0)
                self.tris(np.stack([np.broadcast_to(c, a.shape), a, b], 1), np.broadcast_to(n, (sides, 3, 3)), mat)

    def lathe(self, mat, profile, origin=(0, 0, 0), axis=(1, 0, 0), n=24, sharp=35, arc=(0, 2 * pi)):
        """Turn (distance along the axis, radius) pairs, keeping hard corners.
        mat may be one number a band."""
        q = np.asarray(profile, float)
        u, w, x = frame(axis)
        mats = [mat] * (len(q) - 1) if np.isscalar(mat) else (list(mat) + [mat[-1]] * len(q))[:len(q) - 1]
        d = np.diff(q, axis=0)
        ln = np.hypot(*d.T)
        nn = np.stack([-d[:, 1], d[:, 0]], 1) / np.maximum(ln, 1e-9)[:, None]
        a = np.linspace(arc[0], arc[1], n + 1)
        c, s = np.cos(a)[:, None], np.sin(a)[:, None]
        limit = np.cos(np.radians(sharp))
        for i in range(len(d)):
            if ln[i] < 1e-7:
                continue
            ends = []
            for j, k in ((i, i - 1), (i + 1, i + 1)):
                m = nn[i]
                if 0 <= k < len(d) and ln[k] > 1e-7 and nn[i] @ nn[k] > limit:
                    m = nn[i] + nn[k]
                    m = m / np.linalg.norm(m)
                rad = c * u + s * w
                ends.append((np.asarray(origin) + q[j, 0] * x + q[j, 1] * rad, m[0] * x + m[1] * rad))
            (p0, n0), (p1, n1) = ends
            tri = lambda A, B, C: np.stack([A, B, C], 1)
            if q[i, 1] > 1e-6:
                self.tris(tri(p0[:-1], p0[1:], p1[1:]), tri(n0[:-1], n0[1:], n1[1:]), mats[i])
            if q[i + 1, 1] > 1e-6:
                self.tris(tri(p0[:-1], p1[1:], p1[:-1]), tri(n0[:-1], n1[1:], n1[:-1]), mats[i])

    def plate(self, mat, outline, depth, origin=(0, 0, 0), u=(1, 0, 0), v=(0, 1, 0), r=.003, back=False, side=None, uv=None):
        """A flat shape with a softened edge, thick along -(u x v)."""
        q = np.asarray(outline, float)
        area = .5 * np.sum(q[:, 0] * np.roll(q[:, 1], -1) - np.roll(q[:, 0], -1) * q[:, 1])
        if area < 0:
            q = q[::-1]
        u, v, o = (np.asarray(k, float) for k in (u, v, origin))
        w = np.cross(u, v)
        d = np.roll(q, -1, 0) - q
        d /= np.linalg.norm(d, axis=1)[:, None]
        m = np.stack([d[:, 1], -d[:, 0]], 1)
        k = m + np.roll(m, 1, 0)
        k /= np.maximum((k * m).sum(1), .3)[:, None]
        inner = q - k * r
        at = lambda e, z: o + e[:, :1] * u + e[:, 1:] * v + z * w
        t = ears(inner)
        top = at(inner, 0)
        tuv = (0., 0.)
        if uv:
            x0, y0, x1, y1 = uv
            lo, hi = q.min(0), q.max(0)
            g = (inner - lo) / (hi - lo)
            tuv = np.stack([x0 + g[:, 0] * (x1 - x0), y0 + g[:, 1] * (y1 - y0)], 1)[t]
        self.tris(top[t], np.broadcast_to(w, (len(t), 3, 3)), mat, 1., tuv)
        side = mat if side is None else side
        km = (k / np.linalg.norm(k, axis=1)[:, None])
        out = km[:, :1] * u + km[:, 1:] * v
        rim, low = at(q, -r), at(q, -depth)
        j = np.roll(np.arange(len(q)), -1)
        for A, nA, B, nB in ((top, np.broadcast_to(w, top.shape), rim, out), (rim, out, low, out)):
            self.tris(np.stack([A, B, B[j]], 1), np.stack([nA, nB, nB[j]], 1), side)
            self.tris(np.stack([A, B[j], A[j]], 1), np.stack([nA, nB[j], nA[j]], 1), side)
        if back:
            tb = ears(q)[:, ::-1]
            self.tris(low[tb], np.broadcast_to(-w, (len(tb), 3, 3)), side)

    def decal(self, mat, quad, uv, lift=0.):
        """A lettered quad: corners from lower left, anticlockwise."""
        q = np.asarray(quad, float)
        n = np.cross(q[1] - q[0], q[3] - q[0])
        n /= np.linalg.norm(n)
        q = q + n * lift
        x0, y0, x1, y1 = uv
        t = np.array([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])
        i = np.array([[0, 1, 2], [0, 2, 3]])
        self.tris(q[i], np.broadcast_to(n, (2, 3, 3)), mat, 1., t[i])

    def cloth(self, mat, y, x1, z0, z1, thick=.008, nx=13, nz=13):
        """A stretched top: the height field y(x, z) with an underside and hem."""
        P = np.array([[(x, float(y(x, z)), z) for x in np.linspace(0, x1, nx)] for z in np.linspace(z0, z1, nz)])
        low = P - [0, thick, 0]
        self.grid(P, mat, flip=True)
        self.grid(low, mat)
        self.tube(mat, np.vstack([P[0], P[1:, -1], P[-1, ::-1][1:]]) - [0, thick / 2, 0], thick * .8, 6)

    def data(self):
        return np.concatenate(self.rows), np.concatenate(self.m)


def ears(q):
    """Triangulate a simple anticlockwise outline."""
    idx, out = list(range(len(q))), []

    def cross(a, b, c):
        return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])
    while len(idx) > 3:
        best = None
        for i in range(len(idx)):
            a, b, c = idx[i - 1], idx[i], idx[(i + 1) % len(idx)]
            area = cross(q[a], q[b], q[c])
            if area <= 1e-14:
                continue
            if any(cross(q[a], q[b], q[k]) >= 0 and cross(q[b], q[c], q[k]) >= 0 and cross(q[c], q[a], q[k]) >= 0
                   for k in idx if k not in (a, b, c)):
                continue
            size = max(np.linalg.norm(q[a] - q[c]), 1e-9)
            if best is None or size < best[0]:
                best = (size, i, (a, b, c))
        if best is None:
            idx.pop(0)
            continue
        out.append(best[2])
        idx.pop(best[1])
    out.append(tuple(idx))
    return np.array(out)


class Model:
    def __init__(self, name, **meta):
        self.name, self.meta, self.parts = name, meta, []

    def part(self, name, **k):
        p = Part(name, **k)
        self.parts.append(p)
        return p

    def fixed(self, shift=(0, 0, 0)):
        """The same model moved, its wheels made part of the body: for the
        view from a seat."""
        hubs = self.meta.pop('wheels', None) or []
        for p in list(self.parts):
            at = p.head.pop('at', None) or (hubs if p.head['kind'] == 'wheel' else None)
            if p.head['kind'] == 'wheel':
                rows, p.rows, mats, p.m = p.rows, [], p.m, []
                for hub in at:
                    for row, m in zip(rows, mats):
                        row = row.copy()
                        if hub[0] < 0:
                            row[..., [0, 3]] *= -1
                        row[..., :3] += np.asarray(hub, np.float32)
                        p.rows.append(row)
                        p.m.append(m)
                p.head['kind'] = 'body'
            if shift[0] and p.head['mirror']:
                # Off the centre line a part can no longer be its own mirror.
                p.head['mirror'] = False
                p.rows += [row * np.float32([-1, 1, 1, -1, 1, 1, 1, 1, 1]) for row in p.rows]
                p.m += p.m
            for row in p.rows:
                row[..., :3] += np.asarray(shift, np.float32)
        return self

    def save(self, folder):
        folder = Path(folder)
        folder.mkdir(parents=True, exist_ok=True)
        head, blob = [], []
        for p in self.parts:
            if not p.rows:
                continue
            rows, mats = p.data()
            head.append(dict(p.head, triangles=len(rows)))
            blob += [rows.astype('<f4').tobytes(), mats.astype('<u4').tobytes()]
        (folder / (self.name + '.json')).write_text(json.dumps(dict(self.meta, name=self.name, parts=head)))
        (folder / (self.name + '.raw')).write_bytes(b''.join(blob))
        print(self.name, sum(h['triangles'] for h in head), 'fine triangles')
