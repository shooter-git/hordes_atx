"""Shared sculpting kit for the Brood, its crawlers and the Drowned.

Built on pipeline/infected's signed-distance shapes and human anatomy. A
Sculpt is a list of shapes, each tied to the bone that carries it. From that
one list come the surface, the skin weights and the paint masks.

Points are metres in the game's frame: x right, y up, the front toward -z.
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', 'infected'))
import anatomy as A  # noqa: E402
from cast import BASE  # noqa: E402
from noise import fbm, ridge, step, value  # noqa: E402,F401
from sdf import Field, ball, bone, frame, mirror, slab, smin, vec  # noqa: E402,F401


def person(**k):
    return {**BASE, **k}


def rot(x=0, y=0, z=0):
    """Degrees, applied x then y then z."""
    return frame(*np.radians([x, y, z]))


def moved(shape, R=np.eye(3, dtype=np.float32), t=(0, 0, 0), s=1.0, about=(0, 0, 0)):
    """A shape scaled, turned about a point, then carried by t."""
    lo, hi, f = shape
    R, t, c = np.asarray(R, np.float32), vec(*t), vec(*about)
    corners = np.array([[(lo, hi)[i][0], (lo, hi)[j][1], (lo, hi)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)])
    q = (corners - c) * s @ R.T + c + t
    return q.min(0), q.max(0), lambda p: f((p - c - t) @ R / s + c) * s


class Frame:
    """A rigid placement: p -> R p s + t. Compose with @."""

    def __init__(self, R=None, t=(0, 0, 0), s=1.0):
        self.R, self.t, self.s = np.eye(3) if R is None else np.asarray(R, float), np.asarray(t, float), float(s)

    def __matmul__(self, o):
        return Frame(self.R @ o.R, self.R @ (o.t * self.s) + self.t, self.s * o.s)

    def at(self, p):
        return np.asarray(p, float) * self.s @ self.R.T + self.t

    def shape(self, sh):
        return moved(sh, self.R, self.t, self.s)

    @staticmethod
    def about(pivot, R):
        pivot = np.asarray(pivot, float)
        return Frame(R, pivot - np.asarray(R, float) @ pivot)


def gullet(head, p):
    """0 to 1: how far inside the mouth of a skull placed by this frame, for paint."""
    q = ((np.asarray(p, np.float32) - np.float32(head.t)) @ np.float32(head.R) / head.s).astype(np.float32)
    roof = np.linalg.norm((q - np.float32((0, 1.574, -0.054))) / np.float32((0.031, 0.034, 0.052)), axis=1)
    throat = np.linalg.norm((q - np.float32((0, 1.545, -0.018))) / np.float32((0.027, 0.036, 0.040)), axis=1)
    return step(1.12, 0.86, np.minimum(roof, throat))


class BigField(Field):
    """The same field without a stored grid of points, for metres of flesh."""

    def __init__(self, lo, hi, step_):
        self.lo, self.step = np.array(lo, np.float32), step_
        self.n = np.ceil((np.array(hi) - self.lo) / step_).astype(int) + 1
        self.d = np.full(self.n, 9.0, np.float32)

    def grid(self, w):
        ax = [self.lo[i] + self.step * np.arange(w[i].start, w[i].stop, dtype=np.float32) for i in range(3)]
        return np.stack(np.meshgrid(*ax, indexing='ij'), -1)

    def add(self, shape, k=0.02):
        lo, hi, f = shape
        pad = max(3 * self.step, 1.6 * k)
        w = self.window(lo - pad, hi + pad)
        if min(self.d[w].shape) == 0:
            return
        self.d[w] = smin(self.d[w], f(self.grid(w)), k)

    def cut(self, shape, k=0.008):
        lo, hi, f = shape
        w = self.window(lo - 2 * k - 0.004, hi + 2 * k + 0.004)
        if min(self.d[w].shape) == 0:
            return
        self.d[w] = -smin(-self.d[w], f(self.grid(w)), k)


class Sculpt:
    def __init__(self):
        self.items = []  # (shape, k, bone, stuff)
        self.cuts = []
        self.keep = []

    def add(self, shape, k=0.02, bone='root', stuff='skin'):
        self.items.append((shape, k, bone, stuff))

    def cut(self, shape, k=0.008):
        self.cuts.append((shape, k))

    def restore(self, shape, k=0.02, bone='root', stuff='skin'):
        """Added after the cuts."""
        self.keep.append((shape, k, bone, stuff))

    def everything(self):
        return self.items + self.keep

    def bounds(self, pad=0.05):
        a = self.everything()
        return np.min([i[0][0] for i in a], 0) - pad, np.max([i[0][1] for i in a], 0) + pad

    def field(self, step_, lo=None, hi=None):
        l, h = self.bounds()
        f = BigField(l if lo is None else np.maximum(l, lo), h if hi is None else np.minimum(h, hi), step_)
        for shape, k, _, _ in self.items:
            f.add(shape, k)
        for shape, k in self.cuts:
            f.cut(shape, k)
        for shape, k, _, _ in self.keep:
            f.add(shape, k)
        return f

    def nearest(self, p, key):
        """Distance from each point to each named group. key 2: bones, 3: stuff."""
        names = sorted({i[key] for i in self.everything()})
        d = np.full((len(p), len(names)), 9.0, np.float32)
        for it in self.everything():
            lo, hi, f = it[0]
            m = np.all((p > lo - 0.25) & (p < hi + 0.25), 1)
            if m.any():
                j = names.index(it[key])
                d[m, j] = np.minimum(d[m, j], f(p[m]))
        return names, d

    def weights(self, p, bones, soft=0.022):
        names, d = self.nearest(p, 2)
        d = d - d.min(1, keepdims=True)
        w = np.exp(-((np.maximum(d, 0) / soft) ** 1.3))
        out = np.zeros((len(p), len(bones)), np.float32)
        for j, n in enumerate(names):
            out[:, bones.index(n)] += w[:, j]
        return out / out.sum(1, keepdims=True)

    def share(self, p, stuff, soft=0.006):
        """How much of a point belongs to one stuff, 0 to 1."""
        names, d = self.nearest(p, 3)
        if stuff not in names:
            return np.zeros(len(p), np.float32)
        d = d - d.min(1, keepdims=True)
        w = np.exp(-(np.maximum(d, 0) / soft))
        return w[:, names.index(stuff)] / w.sum(1)


# ---- People ---------------------------------------------------------------
def foot_shapes(side=1, bare=True):
    """A right foot under the ankle, toes toward -z."""
    x = 0.099
    out = [
        (bone((x, 0.13, 0.014), (x, 0.055, 0.020), 0.032, 0.034), 0.02),
        (ball((x, 0.036, 0.040), (0.030, 0.036, 0.036)), 0.02),
        (bone((x, 0.062, 0.000), (x + 0.004, 0.026, -0.110), 0.031, 0.022, (1.15, 0.8, 1)), 0.02),
        (bone((x + 0.018, 0.026, 0.030), (x + 0.026, 0.020, -0.090), 0.022, 0.019, (1, 0.8, 1)), 0.02),
    ]
    for i in range(5):
        dx = -0.020 + i * 0.0135
        r = 0.0135 if i == 0 else 0.0095 - 0.0008 * i
        z = -0.118 - 0.022 * np.cos(i * 0.55)
        out.append((bone((x + dx, 0.022, -0.095), (x + dx * 1.12, 0.014, z - 0.020), r, r * 0.95), 0.006))
        out.append((ball((x + dx * 1.12, 0.014, z - 0.022), r * 1.05), 0.004))
    return out


def body(b, pose, place, bone_of, sculpt, k=0.0, stuff=None, parts=None):
    """Add one posed adult to a sculpt.

    pose: degrees for 'waist', and per side ('L', 'R') 'shoulder', 'elbow',
    'wrist', 'hip', 'knee', 'ankle', each an (x, y, z) turn. bone_of: joint
    name -> bone name, or one name for all. k: extra smoothing into its
    neighbours. Returns the frames of the neck and the hands.
    """
    name = bone_of if callable(bone_of) else (lambda j: bone_of)
    stuff = stuff or (lambda j: 'skin')
    g = lambda j: rot(*pose.get(j, (0, 0, 0)))
    want = lambda j: parts is None or j in parts
    hips = place
    waist = hips @ Frame.about((0, 1.02, 0.02), g('waist'))
    torso = A.torso_shapes(b)
    for i, (sh, kk) in enumerate(torso):
        lower = i == 3 or (sh[0][1] + sh[1][1]) / 2 < 1.0
        if want('hips' if lower else 'chest'):
            sculpt.add((hips if lower else waist).shape(sh), kk + k, name('hips' if lower else 'chest'), stuff('chest'))
    j = A.joints(b)
    S, E, W = (np.array(j[n]) for n in ('shoulder', 'elbow', 'wrist'))
    arms = A.arm_shapes(b)
    legs = A.leg_shapes(b)
    out = {'neck': waist @ Frame(t=(0, 0, 0)), 'chest': waist, 'hips': hips}
    for side, tag in ((1, 'R'), (-1, 'L')):
        flip = (lambda s: s) if side > 0 else mirror
        c = lambda p: np.array(p) * (side, 1, 1)
        up = waist @ Frame.about(c(S), g(tag + 'shoulder'))
        fore = up @ Frame.about(c(E), g(tag + 'elbow'))
        hand = fore @ Frame.about(c(W), g(tag + 'wrist'))
        if want(tag + 'arm'):
            for i, (sh, kk) in enumerate(arms):
                f, n = (up, 'upper') if i < 4 else (fore, 'fore') if i < 10 else (hand, 'hand')
                sculpt.add(f.shape(flip(sh)), kk + k * (0.3 if i < 10 else 0), name(tag + n), stuff(tag + n))
        thigh = hips @ Frame.about(c((0.095, 0.88, 0)), g(tag + 'hip'))
        shin = thigh @ Frame.about(c((0.099, 0.47, 0)), g(tag + 'knee'))
        foot = shin @ Frame.about(c((0.099, 0.087, 0.014)), g(tag + 'ankle'))
        if want(tag + 'leg'):
            for i, (sh, kk) in enumerate(legs):
                f, n = (thigh, 'thigh') if i < 2 else (shin, 'shin')
                sculpt.add(f.shape(flip(sh)), kk + k * 0.3, name(tag + n), stuff(tag + n))
            for sh, kk in foot_shapes():
                sculpt.add(foot.shape(flip(sh)), kk, name(tag + 'foot'), stuff(tag + 'foot'))
        out[tag + 'hand'], out[tag + 'fore'], out[tag + 'upper'], out[tag + 'foot'], out[tag + 'shin'], out[tag + 'thigh'] = hand, fore, up, foot, shin, thigh
    return out


def curve(points, n=24):
    """A smooth line through points (Catmull-Rom)."""
    p = np.asarray(points, float)
    p = np.concatenate([[2 * p[0] - p[1]], p, [2 * p[-1] - p[-2]]])
    out = []
    m = len(p) - 3
    for t in np.linspace(0, m, n):
        i = min(int(t), m - 1)
        u = t - i
        a, b, c, d = p[i:i + 4]
        out.append(0.5 * (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u * u + (3 * b - a - 3 * c + d) * u ** 3))
    return np.array(out)


def tube(sculpt, points, r0, r1, k=0.02, bone_='root', stuff='skin', n=14, wobble=0.0, seed=1, flat=(1, 1, 1)):
    """A cord along a curve; bone_ may be a function of 0..1."""
    c = curve(points, n)
    rng = np.random.default_rng(abs(int(seed)))
    rr = [(r0 + (r1 - r0) * t) * (1 + wobble * rng.normal()) for t in np.linspace(0, 1, n)]
    for i in range(n - 1):
        b = bone_(i / (n - 1)) if callable(bone_) else bone_
        sculpt.add(bone(c[i], c[i + 1], max(rr[i], 0.0015), max(rr[i + 1], 0.0015), flat), k, b, stuff)
    return c


# ---- What build.py asks a sculpt for -----------------------------------------
class Copy:
    """Where a piece stands in the finished body: once, or several times over."""

    def __init__(self, place=None, turn=None, bone=None, part=16, region=0, flip=False):
        self.place, self.turn, self.bone, self.part, self.region, self.flip = place, turn, bone or (lambda b: b), part, region, flip


class Piece:
    def __init__(self, name, sculpt=None, step=0.004, tris=2000, detail=1.0, rough=0.0012, grain=1.0, cage=0.012, copies=None, mesh=None, soft=0.022, least=400, bone=None, stuff='skin', part=16, region=0):
        self.name, self.sculpt, self.step, self.tris, self.detail, self.rough, self.grain, self.cage, self.mesh, self.soft, self.least = name, sculpt, step, tris, detail, rough, grain, cage, mesh, soft, least
        self.bone, self.stuff = bone, stuff
        self.copies = copies or [Copy(part=part, region=region)]

    def weights(self, p):
        if self.sculpt is None or self.bone:
            return [self.bone], np.ones((len(p), 1), np.float32)
        names = sorted({i[2] for i in self.sculpt.everything()})
        return names, self.sculpt.weights(p, names, self.soft)


def globe(centre, r, rings=14, segments=24):
    """A ball as a mesh, for eyes and lamps."""
    c = np.asarray(centre, float)
    pts = [c + (0, r, 0)]
    for i in range(1, rings):
        a = np.pi * i / rings
        for j in range(segments):
            b = 2 * np.pi * j / segments
            pts.append(c + r * np.array((np.sin(a) * np.cos(b), np.cos(a), np.sin(a) * np.sin(b))))
    pts.append(c - (0, r, 0))
    faces = [(0, 1 + (j + 1) % segments, 1 + j) for j in range(segments)]
    for i in range(rings - 2):
        for j in range(segments):
            a, b = 1 + i * segments + j, 1 + i * segments + (j + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    last = len(pts) - 1
    k = 1 + (rings - 2) * segments
    faces += [(last, k + j, k + (j + 1) % segments) for j in range(segments)]
    return np.array(pts, np.float32), faces


def merge(meshes):
    pts, faces, n = [], [], 0
    for p, f in meshes:
        pts.append(p)
        faces += [tuple(i + n for i in q) for q in f]
        n += len(p)
    return np.concatenate(pts), faces
