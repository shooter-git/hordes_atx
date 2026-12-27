"""The foundry: bodies, clothes and tools melted into one solid, cut down and shaded.

A Mould collects closed bodies, open clothes and sculpted shapes as one distance
field; cast() meshes it, throws away what is inside and darkens its crevices.
Needs numpy, scipy and scikit-image (pipeline/requirements.txt).
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes

from sdf import Field, smin

unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


class Skin:
    """The nearest point of a triangle mesh, looked for among the triangles whose middles are closest."""

    def __init__(self, v, t):
        # Long triangles are cut so that middles tell which one is near.
        while True:
            q = v[t]
            e = np.linalg.norm(q - np.roll(q, -1, 1), axis=2)
            long = e.max(1) > 0.022
            if not long.any():
                break
            k = e[long].argmax(1)
            f = np.stack([np.roll(x, -i) for x, i in zip(t[long], k)])
            pairs, at = np.unique(np.sort(f[:, :2], 1), axis=0, return_inverse=True)
            m = len(v) + at.reshape(-1)
            v = np.concatenate([v, (v[pairs[:, 0]] + v[pairs[:, 1]]) / 2])
            t = np.concatenate([t[~long], np.stack([f[:, 0], m, f[:, 2]], 1), np.stack([m, f[:, 1], f[:, 2]], 1)])
        self.v, self.t, self.n = v, t, normals(v, t)
        self.tree = cKDTree(v[t].mean(1))

    def far(self, p, side):
        """Distance to it; with side, negative inside it."""
        out = np.empty(len(p), np.float32)
        for i in range(0, len(p), 60000):
            out[i:i + 60000] = self._far(p[i:i + 60000].astype(float), side)
        return out

    def _far(self, p, side):
        _, near = self.tree.query(p, 10, workers=2)
        a, b, c = (self.v[self.t[near, k]] for k in range(3))
        u, w, q = b - a, c - a, p[:, None] - a
        uu, uw, ww, qu, qw = (np.einsum('ijk,ijk->ij', x, y) for x, y in ((u, u), (u, w), (w, w), (q, u), (q, w)))
        det = uu * ww - uw * uw + 1e-18
        s, r = (ww * qu - uw * qw) / det, (uu * qw - uw * qu) / det
        inside = (s >= 0) & (r >= 0) & (s + r <= 1)
        # On the plane where the foot falls in the triangle, else on the closest of its edges.
        best = np.where(inside, 0.0, np.inf)
        for S, R in ((np.clip(qu / (uu + 1e-18), 0, 1), 0 * qu), (0 * qw, np.clip(qw / (ww + 1e-18), 0, 1))):
            d = np.linalg.norm(q - S[..., None] * u - R[..., None] * w, axis=2)
            k = ~inside & (d < best)
            best, s, r = np.where(k, d, best), np.where(k, S, s), np.where(k, R, r)
        e, g = c - b, q - u
        k0 = np.clip(np.einsum('ijk,ijk->ij', g, e) / (np.einsum('ijk,ijk->ij', e, e) + 1e-18), 0, 1)
        d = np.linalg.norm(g - k0[..., None] * e, axis=2)
        k = ~inside & (d < best)
        s, r = np.where(k, 1 - k0, s), np.where(k, k0, r)
        d = q - s[..., None] * u - r[..., None] * w
        far = np.linalg.norm(d, axis=2)
        k = far.argmin(1)
        i = np.arange(len(p))
        far, d = far[i, k], d[i, k]
        if not side:
            return far
        # The side is told by the smooth normal: at an edge a face's own can point away.
        t, s, r = self.t[near[i, k]], s[i, k], r[i, k]
        m = self.n[t[:, 0]] * (1 - s - r)[:, None] + self.n[t[:, 1]] * s[:, None] + self.n[t[:, 2]] * r[:, None]
        return np.where((d * m).sum(1) < 0, -far, far)


class Mould(Field):
    def melt(self, v, t, thick=None, k=0.006):
        """Adds a closed surface, or with thick an open sheet that many metres through."""
        skin, side = Skin(v, t), thick is None
        pad = 0.05
        w = self.window(v.min(0) - pad, v.max(0) + pad)
        p = self.p[w]
        n = p.shape[:3]
        ax = [np.unique(np.append(np.arange(0, n[i], 3), n[i] - 1)) for i in range(3)]
        g = p[np.ix_(*ax)]
        c = skin.far(g.reshape(-1, 3), side).reshape(g.shape[:3])
        for i in range(3):
            x = np.arange(n[i])
            a = np.clip(np.searchsorted(ax[i], x, 'right') - 1, 0, len(ax[i]) - 2)
            f = ((x - ax[i][a]) / (ax[i][a + 1] - ax[i][a])).reshape([-1 if q == i else 1 for q in range(3)]).astype(np.float32)
            c = np.take(c, a, i) * (1 - f) + np.take(c, a + 1, i) * f
        # Exact where the surface may pass.
        near = np.abs(c) < 0.028
        c[near] = skin.far(p[near], side)
        self.d[w] = smin(self.d[w], c - (thick / 2 if thick else 0), k)

    def press(self, shape, k=0.012):
        """Adds a shape only where it stands out of what is there."""
        self.add(shape, k)

    def fill(self, r):
        """Closes gaps narrower than 2r: a cast has no slits."""
        q = r / self.step
        wide = np.pad(distance_transform_edt(self.d > 0) <= q, 1)
        shut = q - distance_transform_edt(wide)[1:-1, 1:-1, 1:-1]
        self.d = np.minimum(self.d, (shut * self.step + 0.3 * self.step).astype(np.float32))

    def smooth(self, times):
        d = self.d
        for _ in range(times):
            for i in range(3):
                q = np.pad(d, [(1, 1) if k == i else (0, 0) for k in range(3)], 'edge')
                n = d.shape[i]
                d = 0.5 * d + 0.25 * (np.take(q, range(n), i) + np.take(q, range(2, n + 2), i))
        self.d = d

    def solid(self):
        """The outer skin alone: no hollows, no crumbs."""
        pts, t, _, _ = marching_cubes(self.d, 0.0)
        pts = pts * self.step + self.lo
        if np.einsum('ij,ij->i', pts[t[:, 0]], np.cross(pts[t[:, 1]], pts[t[:, 2]])).sum() < 0:
            t = t[:, ::-1]
        a = np.arange(len(pts))
        while True:
            m = a[t].min(1)
            b = a.copy()
            for q in range(3):
                np.minimum.at(b, t[:, q], m)
            b = b[b]
            if (b == a).all():
                break
            a = b
        who = a[t[:, 0]]
        c = np.einsum('ij,ij->i', pts[t[:, 0]], np.cross(pts[t[:, 1]], pts[t[:, 2]])) / 6
        ids, at = np.unique(who, return_inverse=True)
        size = np.bincount(at, c)
        keep = np.isin(who, ids[size > max(2e-6, size.max() * 1e-4)])
        t = t[keep]
        used, t = np.unique(t, return_inverse=True)
        return pts[used], t.reshape(-1, 3)


def normals(v, t):
    n = np.zeros_like(v)
    f = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    for k in range(3):
        np.add.at(n, t[:, k], f)
    return unit(n)


def open_to(mould, v, n, floor, reach, rng, rays=40, steps=7):
    """0 shut in to 1 open: how far one can go from each point over a half ball of this reach."""
    d = unit(rng.normal(size=(rays, 3)))
    out, whole = np.zeros(len(v)), np.zeros(len(v))
    for q in d:
        w = n @ q
        r = q * np.sign(w)[:, None]
        w = np.abs(w)
        free, alive = np.zeros(len(v)), np.ones(len(v), bool)
        for i in range(1, steps + 1):
            p = v + n * 0.006 + r * (reach * (i / steps) ** 1.5)
            f = map_coordinates(mould.d, ((p - mould.lo) / mould.step).T, order=1, mode='constant', cval=9.0)
            alive &= (f > -0.0015) & ((p[:, 1] > floor) if floor is not None else True)
            free[alive] = (i / steps) ** 0.9
        out += free * w
        whole += w
    return out / whole


def cast(mould, title, floor=None):
    """Points, normals, shade and triangles of the finished piece, before pack.mjs thins it.

    floor: height it stands on, which darkens its foot."""
    v, t = mould.solid()
    n = normals(v, t)
    rng = np.random.default_rng(5)
    shade = 0.5 * open_to(mould, v, n, floor, 0.5, rng) + 0.5 * open_to(mould, v, n, floor, 0.08, rng)
    print('CAST', title, len(t), 'triangles, tall %.2f' % (v[:, 1].max() - v[:, 1].min()), flush=True)
    return dict(v=v.astype(np.float32), n=n.astype(np.float32), ao=shade.astype(np.float32), t=t.astype(np.uint32))


def keep(path, g):
    """The raw arrays, as pack.mjs reads them."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    for k in ('v', 'n', 'ao', 't'):
        g[k].tofile(f'{path}.{k}')
