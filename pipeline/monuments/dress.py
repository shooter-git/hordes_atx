"""What the bronze people wear and carry, and the animals under them: shapes for a Mould.

Everything is made here. Metres, y up, faces toward -z, a person's right at +x.
"""
import numpy as np

import human as H
from sdf import ball, bone, slab, smin, vec

unit = lambda a: np.asarray(a, float) / (np.linalg.norm(a) + 1e-12)
step = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))


def put(shape, r=np.eye(3), t=(0, 0, 0)):
    """A shape made at the origin, turned and moved."""
    lo, hi, f = shape
    r, t = np.asarray(r, np.float32), vec(*t)
    c = np.array([[(lo, hi)[i][0], (lo, hi)[j][1], (lo, hi)[k][2]] for i in (0, 1) for j in (0, 1) for k in (0, 1)]) @ r.T + t
    return c.min(0), c.max(0), lambda p: f((p - t) @ r)


def shape(lo, hi, f):
    return vec(*lo), vec(*hi), f


def axes(along, up=(0, 1, 0)):
    """A frame whose first axis runs along, and whose second is as near up as it can be."""
    x = unit(along)
    y = np.asarray(up, float) - x * (x @ np.asarray(up, float))
    if np.linalg.norm(y) < 1e-3:
        y = np.cross(x, (0, 0, 1))
    y = unit(y)
    return np.stack([x, y, np.cross(x, y)], 1)


def tube(points, r, flat=None):
    """Bones end to end; r a number or one for each point."""
    p = [np.asarray(q, float) for q in points]
    r = np.broadcast_to(r, len(p))
    return [bone(p[i], p[i + 1], r[i], r[i + 1], flat or (1, 1, 1)) for i in range(len(p) - 1)]


# ---- Heads ----
def skull(a):
    """The middle of the head at the brow and its half sizes, in the head's own frame from its joint."""
    e = (a.v[H.base()['groups']['helper-l-eye']].mean(0) + a.v[H.base()['groups']['helper-r-eye']].mean(0)) / 2
    top = a.v[H.base()['groups']['body']]
    top = top[top[:, 1] > e[1] + 0.045 * a.tall / 1.8]
    lo, hi = top.min(0), top.max(0)
    return np.array([0, e[1], (lo[2] + hi[2]) / 2]) - a.j['head'], np.array([(hi[0] - lo[0]) / 2, hi[1] - e[1], (hi[2] - lo[2]) / 2])


def on_head(a, shapes, tilt=0.0):
    """Shapes made round the brow's middle, set on this head; tilt pushes them back."""
    c, r = skull(a)
    c0, s0 = np.cos(tilt), np.sin(tilt)
    m = a.R[4] @ np.array([[1, 0, 0], [0, c0, -s0], [0, s0, c0]])
    return [put(s, m, a.P[4] + a.R[4] @ c) for s in shapes]


def hat(a, brim=0.085, crown=0.105, curl=1.6, dent=0.022, tilt=0.0, up=None):
    """A felt hat. curl lifts the sides of the brim, up the front."""
    _, r = skull(a)
    rx, rz = r[0] + 0.012, r[2] + 0.012
    y0 = 0.052 * a.tall / 1.8

    def f(p):
        x, y, z = p[..., 0], p[..., 1] - y0, p[..., 2]
        narrow = 1 - 0.20 * np.clip(y / crown, 0, 1)
        e = np.sqrt((x / (rx * narrow)) ** 2 + (z / (rz * narrow)) ** 2)
        lid = crown - dent * np.exp(-(x / 0.035) ** 2) * step(0.12, -0.06, z) - 0.35 * np.maximum(0, e - 0.6) ** 2 * crown
        top = np.maximum((e - 1) * rx, np.maximum(y - lid, -y - 0.02))
        rim = (np.sqrt((x / (rx + brim)) ** 2 + (z / (rz + brim)) ** 2) - 1) * (rx + brim)
        out = np.maximum(0, np.hypot(x / rx, z / rz) - 1) * rx
        lift = curl * np.maximum(0, np.abs(x) - rx * 0.7) ** 2 * 3 - 0.12 * out + (up or 0) * np.maximum(0, -z - rz * 0.6) ** 2 * 6
        sheet = np.maximum(np.abs(y - lift) - 0.0105, rim)
        return smin(top, sheet, 0.012)
    q = max(rx, rz) + brim + 0.01
    return on_head(a, [shape((-q, -0.05, -q), (q, crown + 0.16, q), f)], tilt)


def cap(a, high=0.07, lean=0.0):
    """A soldier's forage cap with a small peak."""
    _, r = skull(a)
    y0, rx, rz = 0.048, r[0] + 0.010, r[2] + 0.010
    return on_head(a, [bone((0, y0, 0), (0, y0 + high, -0.012 - lean), rx * 0.86, rx * 0.72, (1, 1, rz / rx)), slab((0, y0 - 0.006, -rz - 0.012), (0.070, 0.006, 0.038), 0.005, (0.35, 0, 0))])


def helmet(a):
    """A soldier's steel helmet with its cloth cover."""
    _, r = skull(a)
    big = r + (0.030, 0.030, 0.034)

    def f(p):
        q = np.sqrt((p[..., 0] / big[0]) ** 2 + ((p[..., 1] - 0.018) / big[1]) ** 2 + (p[..., 2] / big[2]) ** 2)
        low = 0.022 - 0.035 * step(-0.03, 0.03, p[..., 2]) + 0.02 * step(0.05, 0.12, p[..., 2])
        rim = np.maximum(np.abs(p[..., 1] - low) - 0.011, (q - 1.07) * big[0])
        return np.minimum(np.maximum((q - 1) * big[0], low - p[..., 1]), rim)
    return on_head(a, [shape(-big - 0.03, big + 0.05, f)])


def fire_helmet(a):
    """A leather fire helmet: a high comb, a shield at the front and a long tail."""
    _, r = skull(a)
    out = [ball((0, 0.052, 0), (r[0] + 0.022, r[1] + 0.012, r[2] + 0.020)), bone((0, 0.16, -0.10), (0, 0.17, 0.09), 0.014, 0.012, (0.8, 1.6, 1))]

    def rim(p):
        x, y, z = p[..., 0], p[..., 1] - 0.045, p[..., 2] - 0.045
        e = (np.sqrt((x / (r[0] + 0.050)) ** 2 + (z / (r[2] + 0.095)) ** 2) - 1) * (r[0] + 0.05)
        return np.maximum(np.abs(y + 0.22 * np.maximum(0, z) ** 1.3 + 0.9 * x * x) - 0.0105, e)
    out.append(shape((-0.2, -0.09, -0.2), (0.2, 0.09, 0.28), rim))
    out.append(slab((0, 0.150, -r[2] - 0.022), (0.042, 0.066, 0.010), 0.008, (0.16, 0, 0)))
    return on_head(a, out)


def bonnet(a):
    """A sunbonnet that frames the face and falls on the neck."""
    _, r = skull(a)

    def f(p):
        x, y, z = p[..., 0], p[..., 1] - 0.02, p[..., 2]
        e = np.sqrt((x / (r[0] + 0.030)) ** 2 + (y / (r[1] + 0.036)) ** 2 + (np.maximum(z, 0) / (r[2] + 0.030)) ** 2)
        hood = (np.abs(e - 1) - 0.09) * 0.10
        return np.maximum(np.maximum(hood, -z - r[2] - 0.045 + 0.5 * np.maximum(0, -y)), -y - 0.13 - 0.03 * np.sin(18 * np.arctan2(x, z)) * (y < -0.08))
    return on_head(a, [shape((-0.2, -0.2, -0.2), (0.2, 0.2, 0.2), f)], 0.05)


def hair(a, long=0.0, bun=False, beard=0.0):
    """A cap of hair; long hangs to the shoulders, beard falls from the chin."""
    _, r = skull(a)

    def f(p):
        x, y, z = p[..., 0], p[..., 1] - 0.022, p[..., 2] - 0.010
        e = (np.sqrt((x / (r[0] + 0.024)) ** 2 + (y / (r[1] + 0.006)) ** 2 + (z / (r[2] + 0.020)) ** 2) - 1) * 0.08
        locks = 0.0065 * np.sin(x * 160 + 3 * np.sin(y * 50)) * np.sin(z * 90 + y * 70)
        front = 0.050 - 0.085 * step(-0.075, -0.005, z) - 0.055 * step(0, 0.06, z)
        return np.maximum(e + locks, front - y)
    out = [shape((-0.13, -0.12, -0.14), (0.13, 0.17, 0.15), f)]
    if long:
        for s in (-1, 0, 1):
            out.append(bone((s * 0.052, -0.01, 0.055 + 0.02 * (s == 0)), (s * 0.060, -0.06 - long, 0.050 + 0.02 * (s == 0)), 0.042, 0.030, (1, 1, 0.8)))
    if bun:
        out.append(ball((0, 0.045, 0.118), (0.040, 0.038, 0.034)))
    if beard:
        for s in (-1, 1):
            out.append(bone((s * 0.052, -0.045, -0.035), (s * 0.026, -0.095, -0.070), 0.017, 0.022))
        out.append(bone((0, -0.092, -0.080), (0, -0.10 - beard, -0.078), 0.026, 0.010, (1.2, 1, 0.8)))
    return on_head(a, out)


# ---- Round the body ----
class Hull:
    """The dressed body as something to lay belts and straps on."""

    def __init__(self, *meshes):
        v, t, n = [], [], 0
        for a, b in meshes:
            v.append(a)
            t.append(b + n)
            n += len(a)
        q = np.concatenate(v)[np.concatenate(t)]
        self.a, self.u, self.w = q[:, 0], q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]

    def hit(self, o, d, reach):
        """Where a ray first meets the clothes, or None."""
        h = np.cross(d, self.w)
        det = np.einsum('ij,ij->i', self.u, h)
        det = np.where(np.abs(det) < 1e-14, np.inf, det)
        s = o - self.a
        a = np.einsum('ij,ij->i', s, h) / det
        q = np.cross(s, self.u)
        b, t = q @ d / det, np.einsum('ij,ij->i', self.w, q) / det
        t = t[(a >= 0) & (b >= 0) & (a + b <= 1) & (t > 0) & (t < reach)]
        return o + d * t.min() if len(t) else None

    def girdle(self, centre, normal, lift=0.0, n=30, part=(0, 1), reach=0.45):
        """Points round the body in a plane, from outside in; part of a turn, counted from the front to its right."""
        c = np.asarray(centre, float)
        m = axes(normal, (0, 0, -1))
        out = []
        whole = part == (0, 1)
        for a in np.linspace(part[0], part[1], n + 1 if whole else n) * 2 * np.pi:
            d = m[:, 1] * np.cos(a) + m[:, 2] * np.sin(a)
            hit = self.hit(c + d * reach, -d, reach)
            out.append((c + d * 0.12 if hit is None else hit) + d * lift)
        out = np.array(out)
        for _ in range(2):
            mid = (np.roll(out[:-1], 1, 0) + np.roll(out[:-1], -1, 0)) / 2 if whole else None
            if whole:
                # Never inward: a strap bridges hollows and lies on what stands out.
                q, far = out[:-1], lambda w: np.linalg.norm(w - c, axis=1, keepdims=True)
                q = np.where(far(mid) > far(q), mid * 0.7 + q * 0.3, q)
                out = np.concatenate([q, q[:1]])
        return out


def belt(hull, centre, normal=(0, 1, 0), wide=0.024, thick=0.008):
    return [bone(a, b, wide, wide, tuple(np.clip(np.abs(unit(normal)) * (1 - thick / wide) + thick / wide, 0, 1))) for a, b in (lambda q: zip(q[:-1], q[1:]))(hull.girdle(centre, normal, thick * 0.4))]


def roll(hull, centre, normal, r=0.036):
    """A blanket rolled up and worn over one shoulder."""
    q = hull.girdle(centre, normal, r * 0.55, 34)
    return tube(q, r * (1 + 0.07 * np.sin(np.arange(len(q)) * 2.1)))


def skirt(top, hem, r0, r1, folds=11, deep=0.055, phase=0.0, flat=0.8, shell=None, wave=0.0):
    """Cloth hanging from a waist to a hem: middles, half widths, how deep the folds are at the hem."""
    top, hem = vec(*top), vec(*hem)
    h = float(top[1] - hem[1])

    def f(p):
        t = np.clip((top[1] - p[..., 1]) / h, 0, 1)
        c = top + (hem - top) * t[..., None]
        x, z = p[..., 0] - c[..., 0], (p[..., 2] - c[..., 2]) / flat
        a = np.arctan2(x, z)
        r = r0 + (r1 - r0) * t ** 0.85
        r = r * (1 + deep * t ** 0.7 * (np.sin(folds * a + phase + 1.2 * np.sin(2.5 * t)) + 0.45 * np.sin((2 * folds - 3) * a + 2 * phase)))
        d = (np.hypot(x, z) - r) * flat
        if shell:
            d = np.maximum(d, -d - shell)
        low = hem[1] + wave * np.sin(3 * a + phase)
        return np.maximum(d, np.maximum(p[..., 1] - top[1], low - p[..., 1]))
    q = max(r0, r1) * 1.12
    c0, c1 = np.minimum(top, hem), np.maximum(top, hem)
    return shape(c0 - (q, 0.02 + abs(wave), q), c1 + (q, 0.01, q), f)


def cape(a, hull, long=0.75, wide=0.34):
    """A cloak from the shoulders down the back."""
    n, c = a.P[3], a.P[2]
    back = a.R[2] @ np.array((0, 0, 1.0))
    top, low = n + (0, -0.02, 0) + back * 0.03, n - (0, long, 0) + back * 0.16

    def f(p):
        t = np.clip((top[1] - p[..., 1]) / long, 0, 1)
        q = p - (top + (low - top) * t[..., None])
        x, z = q[..., 0], q[..., 2]
        w = 0.10 + (wide - 0.10) * np.minimum(1, t * 3.2) ** 0.6
        e = np.abs(x) / w
        z0 = -0.24 * e ** 2 * w / 0.3 + 0.018 * np.sin(x * 34) * t + 0.03 * np.sin(2.4 * t)
        return np.maximum(np.maximum(np.abs(z - z0) - 0.013, (e - 1) * w), np.maximum(p[..., 1] - top[1] - 0.04, top[1] - long - p[..., 1]) * 0.8)
    return shape((n[0] - wide - 0.05, n[1] - long - 0.02, n[2] - 0.35), (n[0] + wide + 0.05, n[1] + 0.05, n[2] + 0.45), f)


# ---- In the hands ----
def rifle(butt, muzzle, down=(0, -1, 0), long_stock=True, lock=0.30, modern=False):
    """A shoulder arm between two points; down is the side of its trigger."""
    a, b = np.asarray(butt, float), np.asarray(muzzle, float)
    n = np.linalg.norm(b - a)
    m = axes(b - a, -np.asarray(down, float))
    at = lambda x, y, z=0: a + m @ (x, y, z)
    s = []
    thin = tuple(np.clip(1 - 0.45 * np.abs(m[:, 2]), 0.5, 1))
    if modern:
        s += [bone(at(0, -0.045), at(0.20, 0), 0.030, 0.020, thin), bone(at(0.20, 0), at(0.52, 0.004), 0.026, 0.022, thin), bone(at(0.52, 0), at(0.74, 0), 0.022, 0.020), bone(at(0.70, 0.004), at(n, 0.004), 0.0155, 0.0145),
              bone(at(0.40, -0.02), at(0.44, -0.13), 0.022, 0.021), bone(at(0.30, -0.01), at(0.26, -0.09), 0.019, 0.017), bone(at(0.32, 0.045), at(0.44, 0.045), 0.016, 0.016), bone(at(0.72, 0.01), at(0.72, 0.050), 0.014, 0.012)]
        return s
    end = n - (0.06 if long_stock else 0.42)
    s += [bone(at(0, -0.055), at(0.22, -0.010), 0.036, 0.022, thin), bone(at(0.22, -0.010), at(lock + 0.10, 0), 0.022, 0.024, thin), bone(at(lock + 0.10, 0), at(end, 0.002), 0.022, 0.015), bone(at(lock + 0.12, 0.012), at(n, 0.012), 0.012, 0.0105)]
    s += [ball(at(lock + 0.06, 0.018, 0.018), 0.016), bone(at(lock + 0.05, 0.02, 0.018), at(lock + 0.02, 0.05, 0.018), 0.007, 0.006)]
    s += tube([at(lock - 0.04, -0.02), at(lock - 0.02, -0.050), at(lock + 0.05, -0.050), at(lock + 0.07, -0.02)], 0.0055)
    return s


def sabre(hilt, tip):
    a, b = np.asarray(hilt, float), np.asarray(tip, float)
    m = axes(b - a, (0, 0, 1))
    n = np.linalg.norm(b - a)
    return tube([a + m @ (n * t, -0.06 * np.sin(np.pi * t) * n, 0) for t in np.linspace(0, 1, 6)], 0.0165) + tube([a + m @ (x, y, 0) for x, y in ((0, 0), (-0.03, 0.05), (-0.11, 0.04), (-0.13, 0))], 0.013) + [bone(a, a - m[:, 0] * 0.13, 0.016, 0.016)]


def lantern(top):
    x, y, z = top
    return [bone((x, y - 0.12, z), (x, y - 0.26, z), 0.048, 0.056), bone((x, y - 0.27, z), (x, y - 0.30, z), 0.068, 0.068), bone((x, y - 0.09, z), (x, y - 0.12, z), 0.020, 0.050)] + tube([(x + 0.05 * np.sin(t), y - 0.075 + 0.075 * np.cos(t), z) for t in np.linspace(-2.2, 2.2, 9)], 0.011)


# ---- Animals ----
def beast(m, j, girth, legs, neck, head, tail, slim=1.0, k=0.05):
    """A body along points with radii, legs as chains, a neck and what is on it."""
    p, r = zip(*girth)
    for s in tube(p, r, (0.80, 1, 1)):
        m.add(s, k)
    for chain in legs:
        p, r = zip(*chain)
        for s in tube(p, np.array(r) * slim):
            m.add(s, k * 0.6)
    p, r = zip(*neck)
    for s in tube(p, r, (0.62, 1, 1)):
        m.add(s, k)
    for s in head:
        m.add(s, 0.018)
    if tail:
        p, r = zip(*tail)
        for s in tube(p, r):
            m.add(s, 0.03)


def horse(m, turn, fore, hind, neck, face, tail, mouth=0.0):
    """A horse of 1.55 m at the withers.

    turn: function from the standing horse's trunk to where it is, for shoulders and hips.
    fore, hind: for left and right, points of knee or hock, fetlock and hoof.
    neck: middle and poll. face: the way the face points, from the poll. tail: its points.
    """
    q = lambda *p: turn(np.array(p, float))
    girth = [(q(0, 1.20, -0.56), 0.235), (q(0, 1.21, -0.30), 0.300), (q(0, 1.18, 0.08), 0.310), (q(0, 1.24, 0.42), 0.290), (q(0, 1.27, 0.62), 0.215)]
    legs = []
    for s, (knee, fet, hoof) in zip((-1, 1), fore):
        el = q(s * 0.17, 1.00, -0.46)
        legs.append([(q(s * 0.12, 1.32, -0.46), 0.150), (q(s * 0.17, 1.12, -0.58), 0.125), (el, 0.098), (knee, 0.058), (np.asarray(knee) * 0.5 + np.asarray(fet) * 0.5, 0.037), (fet, 0.047), (hoof, 0.052)])
    for s, (stifle, hock, fet, hoof) in zip((-1, 1), hind):
        legs.append([(q(s * 0.13, 1.28, 0.50), 0.185), (stifle, 0.135), (np.asarray(stifle) * 0.5 + np.asarray(hock) * 0.5, 0.082), (hock, 0.056), (np.asarray(hock) * 0.5 + np.asarray(fet) * 0.5, 0.042), (fet, 0.050), (hoof, 0.054)])
    mid, poll = (np.asarray(p, float) for p in neck)
    base = q(0, 1.36, -0.58)
    crest = [(q(0, 1.30, -0.50), 0.270), (base * 0.5 + mid * 0.5, 0.225), (mid, 0.180), (poll, 0.110)]
    d, up = unit(face), None
    f = axes(d, (0, 1, 0) if abs(d[1]) < 0.8 else unit(poll - mid))
    at = lambda x, y, z=0: poll + f @ (x, y, z)
    head = [bone(at(0.03, -0.02), at(0.26, -0.015), 0.098, 0.070), bone(at(0.10, -0.085), at(0.24, -0.075), 0.082, 0.052), bone(at(0.26, -0.01), at(0.46, -0.012), 0.066, 0.052), ball(at(0.49, -0.02), (0.052, 0.050, 0.050)),
            bone(at(0.24, -0.085 - mouth * 0.3), at(0.44, -0.066 - mouth), 0.040, 0.030)]
    for s in (-1, 1):
        head += [bone(at(-0.02, 0.07, s * 0.045), at(-0.05, 0.185, s * 0.060), 0.026, 0.008), ball(at(0.16, 0.030, s * 0.066), 0.018), ball(at(0.50, 0.012, s * 0.030), 0.014)]
    beast(m, None, girth, legs, crest, head, tail)
    # Mane: locks down the right of the crest.
    way = [q(0, 1.60, -0.40), base * 0.4 + mid * 0.6, mid, poll]
    for i in range(3):
        for t in np.linspace(0, 1, 4, endpoint=False):
            c = way[i] * (1 - t) + way[i + 1] * t
            n = unit(way[i + 1] - way[i])
            b = unit(np.cross((1, 0, 0), n))
            b = b if b[1] > 0 or b[2] > 0 else -b
            r = 0.17 - 0.04 * i
            m.add(bone(c + b * r * 0.85, c + b * r * 0.2 + np.array((0.105 - 0.015 * i, -0.05, 0.02)), 0.028, 0.018), 0.018)
    for s in (-1, 1):
        for leg in (fore, hind):
            h = np.asarray(leg[(s + 1) // 2][-1], float)
            g = np.asarray(leg[(s + 1) // 2][-2], float)
            m.add(bone(h, h + unit(h - g) * 0.035 + (0, 0, -0.012), 0.052, 0.064), 0.008)
    return dict(seat=q(0, 1.55, -0.12), at=q, head=at)


def tack(m, h, blanket=True):
    """Saddle and blanket on a horse, and its bridle."""
    q = h['at']
    for s in (-1, 1):
        m.add(bone(q(s * 0.17, 1.40, -0.12), q(s * 0.27, 1.12, -0.10), 0.13, 0.12, (0.34, 1, 1.9)), 0.012)
    m.add(bone(q(0, 1.545, -0.34), q(0, 1.55, 0.18), 0.085, 0.10, (1.7, 0.6, 1)), 0.02)
    m.add(bone(q(0, 1.58, -0.33), q(0, 1.71, -0.38), 0.034, 0.028), 0.012)
    m.add(bone(q(-0.13, 1.62, 0.17), q(0.13, 1.62, 0.17), 0.045, 0.045), 0.02)
    at = h['head']
    for x in (0.12, 0.36):
        ring = [at(x, 0.095 * np.cos(t) - 0.03, 0.082 * np.sin(t) * (1 if x < 0.2 else 0.72)) for t in np.linspace(0, 2 * np.pi, 13)]
        for s in tube(ring, 0.0085):
            m.add(s, 0.004)


def longhorn(m, head=(0.0, 1.32, -1.28), step_=0.12, spread=0.62):
    """A Texas longhorn, 1.45 m at the shoulder."""
    g = [((0, 1.02, -0.62), 0.25), ((0, 1.06, -0.36), 0.33), ((0, 0.99, 0.05), 0.34), ((0, 1.04, 0.45), 0.30), ((0, 1.10, 0.68), 0.20)]
    legs = []
    for s in (-1, 1):
        z = -0.44 + s * step_
        legs.append([((s * 0.13, 1.10, -0.50), 0.17), ((s * 0.17, 0.82, -0.50), 0.115), ((s * 0.17, 0.48, z), 0.062), ((s * 0.17, 0.16, z - 0.01), 0.046), ((s * 0.17, 0.05, z - 0.03), 0.060)])
        z = 0.60 - s * step_
        legs.append([((s * 0.13, 1.08, 0.48), 0.19), ((s * 0.18, 0.80, 0.46), 0.125), ((s * 0.17, 0.52, z + 0.08), 0.060), ((s * 0.17, 0.16, z), 0.048), ((s * 0.17, 0.05, z - 0.02), 0.060)])
    h = np.asarray(head, float)
    neck = [((0, 1.16, -0.60), 0.27), ((0, 1.20, -0.86), 0.21), (h + (0, 0, 0.16), 0.15)]
    face = [bone(h + (0, 0.02, 0.05), h + (0, -0.17, -0.22), 0.112, 0.082), bone(h + (0, -0.17, -0.22), h + (0, -0.27, -0.35), 0.078, 0.070), bone(h + (-0.09, 0.09, 0.02), h + (0.09, 0.09, 0.02), 0.052, 0.052)]
    for s in (-1, 1):
        face += tube([h + (s * x, y, z) for x, y, z in ((0.10, 0.09, 0.02), (0.34 * spread / 0.62, 0.10, -0.02), (0.60 * spread / 0.62, 0.18, -0.10), (0.82 * spread / 0.62, 0.38, -0.14), (0.88 * spread / 0.62, 0.56, -0.08))], [0.046, 0.041, 0.034, 0.022, 0.008])
        face.append(bone(h + (s * 0.12, 0.02, 0.04), h + (s * 0.27, -0.04, 0.07), 0.030, 0.012, (1, 1, 0.6)))
    tail = [((0, 1.20, 0.80), 0.045), ((0, 1.02, 0.93), 0.026), ((0.02, 0.62, 0.95), 0.020), ((0.03, 0.42, 0.95), 0.042), ((0.03, 0.30, 0.94), 0.012)]
    beast(m, None, g, legs, neck, face, tail)
    m.add(bone((0, 1.34, -0.42), (0, 1.32, 0.60), 0.06, 0.05), 0.09)
    m.add(bone((0, 0.80, -0.72), (0, 0.76, -0.50), 0.05, 0.07), 0.09)


def rock(centre, r, seed=1, rough=0.16):
    """A boulder flat on the ground."""
    c, r = vec(*centre), vec(*r)
    rng = np.random.default_rng(seed)
    n = unit3 = rng.normal(size=(14, 3)).astype(np.float32)
    n = n / np.linalg.norm(n, axis=1, keepdims=True)
    o = 1 - rough * rng.random(14).astype(np.float32)

    def f(p):
        q = (p - c) / r
        d = np.max(q @ n.T - o, axis=-1) * min(r)
        return np.maximum(d, (np.linalg.norm(q, axis=-1) - 1.04) * min(r))
    return c - r * 1.05, c + r * 1.05, f
