"""His flesh as fields: the frame, the people in it, the skin drawn over them."""
import numpy as np

import kit as K
from eaten import EATEN
from forms import HOOP, J, fingers_of
from kit import A, OUT, Grid, ball, bone, limb, mirror, person, slab, smin
from noise import fbm, ridge, value

GAUNT = dict(K.BASE, gaunt=1.0, stare=1.0, gape=1.0, muscle=0.85, claw=0.35, face=0)


RIM = {'small': 0.0120, 'grown': 0.036, 'huge': 0.054}


def hoop(form, n=33):
    """Points round the jaw from one hinge to the other."""
    w, reach, chin = HOOP[form]
    x, y, z = J[form]['jaw']
    hinge = np.array([0, y + 0.03 * reach / 0.3, z + 0.12 * reach])
    t = np.linspace(-1, 1, n)
    out = np.stack([w * np.sign(t) * np.abs(np.sin(t * np.pi * 0.62)) ** 0.8, 0 * t, 0 * t], 1)
    lead = np.cos(t * np.pi / 2) ** 0.62
    out[:, 1] = hinge[1] + (chin - hinge[1]) * lead
    out[:, 2] = hinge[2] - reach * lead
    # The ends run up to the skull's own hinges.
    size = {'small': 1.0, 'grown': 1.16, 'huge': 1.35}[form]
    for i, s in ((0, -1), (-1, 1)):
        out[i] = (s * 0.066 * size, hinge[1] + 0.02, hinge[2] + 0.02)
    return out


def both(shape, k):
    return [(shape, k), (mirror(shape), k)]


def frame_shapes(form):
    """The man himself: a starved frame stretched past what it was."""
    j = J[form]
    s = {'small': 0.62, 'grown': 1.0, 'huge': 1.45}[form]
    p = {k: np.array(v, float) if np.ndim(v) else v for k, v in j.items()}
    out = []
    if form == 'small':
        for a, c, r0, r1 in (('hips', 'spine', 0.105, 0.072), ('spine', 'chest', 0.072, 0.142), ('chest', 'hump', 0.142, 0.100)):
            out.append((bone(p[a], p[c], r0, r1, (1.15, 1, 0.92)), 0.08))
    else:
        for a, c, r0, r1 in (('hips', 'spine', 0.34, 0.36), ('spine', 'chest', 0.36, 0.46), ('chest', 'hump', 0.46, 0.44)):
            out.append((bone(p[a], p[c], r0 * s, r1 * s, (1.12 if form == 'grown' or a == 'hips' else 1.42, 1, 1)), 0.22 * s))
    out.append((bone(p['chest'] + (0, 0.05 * s, -0.10 * s), p['neck'], 0.17 * s, 0.115 * s), 0.14 * s))
    out.append((bone(p['neck'], p['head'] + (0, -0.02, 0.05), 0.105 * s, 0.075 * (1 if form == 'small' else 1.3)), 0.08 * s))
    # The spine stands out through the skin like a rope with knots in it.
    back = [p['hips'] + (0, 0.05, 0.26 * s), p['spine'] + (0, 0.05, 0.34 * s), p['chest'] + (0, 0.20 * s, 0.50 * s)]
    if form == 'small':
        back = [p['hips'] + (0, 0.02, 0.10), p['spine'] + (0, 0, 0.095), p['chest'] + (0, 0.02, 0.150), p['hump'] + (0, 0.02, 0.085), p['neck'] + (0, 0.075, 0.03)]
        for a, c in zip(back, back[1:]):
            n = max(2, int(np.linalg.norm(c - a) / 0.045))
            for i in range(n):
                out.append((ball(a + (c - a) * i / n, 0.019), 0.018))
        # Ribs a hand could close round.
        for i in range(8):
            y = 1.66 - i * 0.046
            for t0, t1 in ((0.2, 0.9), (0.9, 1.6), (1.6, 2.3)):
                f = lambda t: np.array([0.152 * np.sin(t), y - 0.030 * np.sin(t) - 0.035 * t, 0.045 - 0.128 * np.cos(t) + (1.5 - y) * 0.12])
                out += both(bone(f(t0), f(t1), 0.0145, 0.0135), 0.010)
    S, E, W = p['arm'], p['fore'], p['hand']
    H, N, F = p['leg'], p['shin'], p['foot']
    if form == 'small':
        r = (0.050, 0.034, 0.038, 0.023)
        out += both(bone(p['clav'] + (0, 0.02, 0), S, 0.042, r[0] * 1.1), 0.07)
        out += both(ball(S, r[0] * 1.22), 0.05)
        out += both(bone(S, E, r[0], r[1]), 0.035)
        out += both(ball((S + E) / 2 + (0.01, 0.06, -0.03), (r[0] * 0.95, 0.19, r[0] * 0.95)), 0.05)
        out += both(ball(E + (0, 0, 0.035), r[1] * 0.98), 0.02)
        out += both(bone(E, W, r[2], r[3]), 0.03)
        for dx in (-0.055, 0.0, 0.055):
            out += both(bone(E + (W - E) * 0.25 + (dx * 0.4 * s, 0, -r[2] * 0.55), W + (dx * 1.3 * s, -0.02 * s, -r[3] * 0.80), 0.006, 0.0095), 0.012)
        out += both(ball(W + (0, -0.055, -0.03), (0.043, 0.055, 0.030)), 0.035)
        r = (0.072, 0.048, 0.044, 0.029)
        out += both(bone(H, N, r[0], r[1]), 0.07)
        out += both(bone(N, F, r[2], r[3]), 0.03)
        out += both(ball(N + (0, 0.01, -0.03), r[1] * 0.92), 0.02)
        out += both(ball(N + (F - N) * 0.3 + (0, 0, 0.037), (r[2] * 0.95, 0.12, r[2])), 0.035)
        # Hip bones, and the hollow the belly has left between them.
        out += both(bone(p['hips'] + (0.055, 0.07, -0.09), p['hips'] + (0.135, 0.10, -0.02), 0.020, 0.022), 0.03)
        return out
    r = {'grown': (0.150, 0.095, 0.105, 0.066), 'huge': (0.245, 0.155, 0.170, 0.105)}[form]
    out += both(bone(p['clav'] + (0, 0.02, 0), S, 0.10 * s, r[0] * 1.15), 0.12 * s)
    out += both(ball(S, r[0] * 1.30), 0.08 * s)
    out += both(bone(S, E, r[0], r[1]), 0.05 * s)
    out += both(ball((S + E) / 2 + (0.02, 0.12 * s, -0.05 * s), (r[0] * 0.92, 0.27 * s, r[0] * 1.0)), 0.06 * s)
    # The elbow is a knot of joints; two bones run on from it, a gap between.
    out += both(ball(E + (0.01, 0.01, 0.07 * s), r[1] * 0.95), 0.03 * s)
    out += both(ball(E + (0.07 * s, -0.02 * s, 0.0), r[1] * 0.72), 0.03 * s)
    along = (W - E) / np.linalg.norm(W - E)
    out += both(bone(E + (0.055 * s, 0, 0.03 * s), W + (0.045 * s, 0, 0.02 * s), r[2] * 0.72, r[3] * 0.86), 0.022 * s)
    out += both(bone(E + (-0.050 * s, 0, -0.02 * s), W + (-0.040 * s, 0, -0.01 * s), r[2] * 0.72, r[3] * 0.86), 0.022 * s)
    out += both(ball(E + (W - E) * 0.26 + (0.03 * s, 0, 0.0), (r[2] * 0.98, 0.21 * s, r[2] * 1.05)), 0.05 * s)
    for i, dx in enumerate((-0.085, -0.030, 0.030, 0.085)):
        out += both(bone(E + along * 0.18 * s + (dx * 0.9 * s, 0, -r[2] * 0.80), W + (dx * 1.25 * s, -0.03 * s, -r[3] * 0.95), 0.017 * s, 0.013 * s), 0.012 * s)
    # Cords from the shoulder down into the arm.
    for dx, dz in ((-0.4, -0.85), (0.35, -0.9), (0.9, -0.1), (0.5, 0.8)):
        out += both(bone(S + (dx * r[0], 0.05 * s, dz * r[0]), E + (dx * r[1] * 0.8, 0.08 * s, dz * r[1] * 0.8), 0.036 * s, 0.022 * s), 0.024 * s)
    out += both(ball(W + (0, -0.08 * s, -0.04 * s), (0.17 * s, 0.13 * s, 0.10 * s)), 0.05 * s)
    for k in fingers_of(form).values():
        out += both(bone(W + (0, 0.02, 0), k[0] + (0, 0.02, 0), 0.075 * s, 0.056 * s), 0.035 * s)
    # Each leg is three people's, run together at the thigh.
    r = {'grown': (0.20, 0.13, 0.095), 'huge': (0.31, 0.20, 0.145)}[form]
    out += both(bone(H, N, r[0], r[1]), 0.10 * s)
    out += both(bone(N, F, r[1] * 0.85, r[2]), 0.05 * s)
    for (dx, dz), b in zip(((-0.115, -0.07), (0.055, -0.125), (0.125, 0.045)), (dict(muscle=1.1, face=5), dict(muscle=0.9, face=2, fat=0.4), dict(muscle=1.0, face=3))):
        o = np.array((dx, 0, dz)) * s
        top, knee = H + o * 1.25 + (0, -0.10 * s, 0), N + o * 1.05 + (0, 0.05 * dx * s, 0)
        out += both(bone(top, knee, 0.098 * s, 0.066 * s), 0.024 * s)
        out += both(ball(knee + (0, 0, -0.045 * s), 0.062 * s), 0.016 * s)
        out += both(ball((top * 0.55 + knee * 0.45) + (0, 0, -0.02 * s), (0.092 * s, 0.24 * s, 0.092 * s)), 0.025 * s)
        for shape, k, _ in limb({**b, 'gaunt': 1}, 'leg', knee, F + o * 1.0 + (0, 0.02 * s, 0), foot=False):
            out += both(shape, max(0.012 * s, k * 0.5))
    # Ribs that are not his own size any more, sprung apart round what is in him.
    up = p['chest'] - p['spine']
    for i in range(7):
        c = p['chest'] + (0, 0.16 * s, 0.05 * s) - up * (0.24 * i)
        w, d = (0.612 - 0.020 * abs(i - 2.5)) * s * (1 if form == 'grown' else 1.25), (0.532 - 0.012 * i) * s
        a0, a1 = 0.50 + 0.10 * np.sin(i * 2.3), 2.35 + 0.22 * np.sin(i * 1.7 + 1)
        pts = [c + np.array([w * np.sin(t), (0.07 * np.sin(i * 1.9) - 0.30 * np.sin(t * 0.55)) * s, -d * np.cos(t)]) for t in np.linspace(a0, a1, 11)]
        thick = [0.040 * s * np.sin(np.pi * (0.06 + 0.88 * n / 10)) ** 0.6 for n in range(11)]
        for u, v, r0, r1 in zip(pts, pts[1:], thick, thick[1:]):
            out += both(bone(u, v, r0, r1), 0.034 * s)
    # The skin of his throat, stretched from breastbone and belly to the back of the bag.
    for u in np.linspace(-1, 1, 7):
        back = 0.10 * s * u * u
        for a, c, r0 in ((p['chest'] + (0.40 * s * u, 0.22 * s, -0.30 * s + back), p['crop1'] + (0.30 * s * u, -0.02 * s, 0.24 * s), 0.060),
                         (p['chest'] + (0.42 * s * u, -0.10 * s, -0.34 * s + back), p['crop2'] + (0.28 * s * u, 0.16 * s, 0.24 * s), 0.070),
                         (p['spine'] + (0.36 * s * u, 0.05 * s, -0.38 * s + back), p['crop2'] + (0.25 * s * u, -0.10 * s, 0.24 * s), 0.060)):
            out.append((bone(a, c, r0 * 1.3 * s, r0 * s), 0.10 * s))
    # His own spine, a rope of knots from the pelvis up into the pile.
    chain = [p['hips'] + (0, -0.12 * s, 0.30 * s), p['hips'] + (0, 0.20 * s, 0.37 * s), p['spine'] + (0, 0.12 * s, 0.40 * s), p['chest'] + (0, 0.05 * s, 0.50 * s)]
    for a, c in zip(chain, chain[1:]):
        n = max(2, int(np.linalg.norm(c - a) / (0.095 * s)))
        for i in range(n):
            q = a + (c - a) * i / n
            out.append((ball(q, (0.050 * s, 0.036 * s, 0.060 * s)), 0.022 * s))
    return out


def digits(form):
    """
    His fingers are his meals' arms: each a forearm and hand, palm down, their
    own fingers for its tip. Small, they are only fingers grown too long.
    """
    out = []
    tips = fingers_of(form)
    who = [dict(face=0, muscle=1.0), dict(face=5, muscle=1.1), dict(face=4, muscle=0.85, female=1), dict(face=3, muscle=0.9)]
    for f, b in zip('abcd', who):
        k, m, t = tips[f]
        if form == 'small':
            r = 0.0135 if f != 'd' else 0.015
            shapes = [(bone(k + (0, 0.03, 0), m, r, r * 0.82), 0.012), (ball(k, r * 1.35), 0.01), (ball(m, r * 1.15), 0.008), (bone(m, t, r * 0.80, r * 0.42), 0.006)]
        else:
            # The arm's own elbow is the knuckle; its hand hooks under.
            end = m + (t - m) * 0.55
            shapes = [(s, k_) for s, k_, _ in limb(b, 'arm', k + (0, 0.04, 0.02), end, roll=np.pi / 2 if f != 'd' else -np.pi / 2, curl=0.55)]
        for s, k_ in shapes:
            out.append((s, k_, f, 1))
            out.append((mirror(s), k_, f, -1))
    return out


def toes(form):
    """Feet of three legs grown into one, no two shod alike."""
    j = J[form]
    F = np.array(j['foot'])
    if form == 'small':
        return [(s, k, 1) for s, k in [(ball(F + (0.0, -0.050, -0.070), (0.042, 0.040, 0.130)), 0.03), (ball(F + (0.01, -0.062, -0.165), (0.046, 0.028, 0.055)), 0.03)]]
    s = {'grown': 1.0, 'huge': 1.4}[form]
    out = []
    for dx, dz, turn, size in ((-0.15, -0.14, 0.30, 0.98), (0.06, -0.21, -0.05, 1.10), (0.23, -0.05, -0.62, 0.95)):
        c = F + np.array([dx * 0.75, 0, dz]) * s
        c[1] = 0.060 * s
        out.append((ball(c, (0.070 * s * size, 0.062 * s, 0.185 * s * size), (0, turn, 0)), 0.03, 1))
        out.append((ball(c + np.array([np.sin(-turn) * 0.09, -0.012, -np.cos(turn) * 0.10]) * s, (0.074 * s * size, 0.045 * s, 0.085 * s), (0, turn, 0)), 0.025, 1))
        out.append((bone(F + np.array([dx * 0.35, 0.16, 0.0]) * s, c + (0, 0.05 * s, 0.09 * s), 0.070 * s, 0.052 * s), 0.025, 1))
    return out


def crop_shapes(form):
    """The bag hung from his jaw: its outside, and the hollow in it."""
    j = J[form]
    ring = hoop(form)
    w, reach, chin = HOOP[form]
    c1, c2, c3 = (np.array(j[k], float) for k in ('crop1', 'crop2', 'crop3'))
    mouth = ring.mean(0)
    outer, inner, skirt = [], [], []
    s = {'small': 0.36, 'grown': 1.0, 'huge': 1.5}[form]
    if form == 'small':
        # Empty: a flat, creased apron of skin, wider and more ragged the lower it hangs.
        outer = [(ball((c1 + c2) / 2 + (0, 0, 0.040), (0.070, 0.16, 0.016)), 0.05)]
        inner = [(ball(mouth + (0, -0.010, 0.02), (w * 0.80, 0.060, reach * 0.42)), 0.02)]
        fine = hoop(form, 77)
        for i, a in enumerate(fine[7:-7]):
            u = i / 31 - 1
            fold = 0.009 * np.sin(i * 1.5) + 0.006 * np.sin(i * 0.63 + 2)
            hem = 0.050 * np.sin(i * 0.41 + 1) + 0.030 * np.sin(i * 1.07) + 0.09 * (abs(u) < 0.13)
            line = [a, c1 + (0.092 * u, 0.02 + 0.03 * u * u, 0.012 + 0.085 * u * u + fold), c2 + (0.108 * u + 0.006, 0.04, 0.036 + 0.060 * u * u + fold), c3 + (0.132 * u - 0.006, 0.06, 0.052 + 0.055 * u * u + fold * 1.3), c3 + (0.140 * u - 0.010, -0.050 + hem, 0.062 + 0.050 * u * u + fold * 1.6)]
            for n, (p, q) in enumerate(zip(line, line[1:])):
                skirt.append((bone(p, q, 0.0082 - 0.0009 * n, 0.0073 - 0.0009 * n), 0.007))
        return ring, outer, inner, skirt
    else:
        outer = [(ball(mouth + (0, -0.30 * s, 0.03 * s), (w * 0.98, 0.26 * s, reach * 0.58)), 0.12 * s),
                 (ball(c2 + (0, 0.05 * s, 0.10 * s), (0.44 * s, 0.42 * s, 0.37 * s)), 0.16 * s),
                 (ball(c3 + (0.03 * s, 0.05 * s, 0.12 * s), (0.38 * s, 0.33 * s, 0.33 * s)), 0.14 * s)]
        inner = [(ball(mouth + (0, -0.05 * s, 0.03 * s), (w * 0.90, 0.26 * s, reach * 0.52)), 0.03 * s),
                 (ball(mouth + (0, -0.26 * s, 0.05 * s), (w * 0.72, 0.30 * s, reach * 0.42)), 0.06 * s)]
        waist, thick = (w * 0.86, reach * 0.49), 0.019 * s
        hem = mouth + (0, -0.36 * s, 0.03 * s)
    # Skin from the whole length of the rim down into the bag, pleated where it gathers.
    fine = hoop(form, 97)
    for i, a in enumerate(fine):
        t = np.arctan2(a[0], -(a[2] - mouth[2] - 0.12 * reach))
        fold = 1 + 0.030 * np.sin(i * 0.83) + 0.035 * np.sin(i * 0.29 + 1) + 0.02 * np.sin(i * 1.7 + 2)
        c = hem + np.array([waist[0] * np.sin(t) * fold, 0, -waist[1] * np.cos(t) * fold])
        mid = (a + c) / 2 + np.array([np.sin(t), 0, -np.cos(t)]) * (0.012 + 0.03 * (fold - 1)) * s
        skirt.append((bone(a, mid, thick, thick * 0.9), thick * 0.9))
        skirt.append((bone(mid, c, thick * 0.9, thick * 0.9), 0.045 * s))
    return ring, outer, inner, skirt


def strands(form, ring):
    """What is left of his cheeks: straps from the skull out to the jaw."""
    size = {'small': 1.04, 'grown': 1.20, 'huge': 1.42}[form]
    head = np.array(J[form]['head'], float)
    r = {'small': 0.0042, 'grown': 0.012, 'huge': 0.018}[form]
    out, n = [], len(ring)
    for y, z, x, k in ((-0.012, 0.012, 0.058, 2), (-0.022, -0.012, 0.056, 4), (-0.026, -0.034, 0.050, 6), (-0.034, -0.052, 0.042, 9)):
        for side in (1, -1):
            a = head + np.array([side * x, y, z]) * size
            c = ring[k if side < 0 else n - 1 - k]
            mid = (a + c) / 2 + (0, -0.10 * np.linalg.norm(c - a), 0)
            out += [(bone(a, mid, r * 1.5, r * 0.75), r * 0.8), (bone(mid, c, r * 0.75, r * 1.7), r * 0.8)]
    # And the cords of the throat, from the hinges down to the breastbone.
    s = {'small': 0.36, 'grown': 1.0, 'huge': 1.5}[form]
    chest = np.array(J[form]['chest'], float)
    for side in (1, -1):
        a = ring[1 if side < 0 else n - 2]
        for dx, dz in ((0.10, -0.40), (0.26, -0.34)):
            c = chest + (side * dx * s, 0.10 * s, dz * s)
            out.append((bone(a, c, r * 1.6, r * 2.4), r * 2))
    return out


def out_of(form):
    """There is no room in the small one for more than a head and arms."""
    return ('head', 'arm_l', 'arm_r', 'fore_l', 'fore_r') if form == 'small' else OUT


# How deep in the bag's skin the breastbones of the swallowed lie.
PRESS = 0.05
MOST = {'small': 0.02, 'grown': 0.052, 'huge': 0.082}
_pressed = {}


def pressed(p, form, hollows=False):
    """
    How far whoever is in the bag pushes its skin out at each point, in metres;
    or how far, 0 to 1, a point lies in an eye, a mouth or between fingers.
    """
    s = {'small': 0.36, 'grown': 1.0, 'huge': 1.45}[form]
    radius = 0.45 * s
    if form not in _pressed:
        _pressed[form] = []
        for b, _, pose, front, up, at, _, bone_ in EATEN[form]:
            if bone_.startswith('crop'):
                n = np.array(front, float)
                side = np.cross(n, (0, 1, 0))
                _pressed[form].append((*K.emboss(b, pose, (np.dot(up, side), up[1], 0), PRESS, MOST[form], out_of(form)), n, side, np.array(at) + n * (PRESS - radius)))
    out = np.zeros(p.shape[:-1], np.float32)
    for lifts, sinks, lo, step, n, side, c in _pressed[form]:
        h = sinks if hollows else lifts
        # Unrolled round an upright axis through the bag.
        q = p - c.astype(np.float32)
        a, b = q @ n, q @ side
        x, y = (np.arctan2(b, a) * radius - lo[0]) / step, (q[..., 1] - lo[1]) / step
        i, j = np.floor(x).astype(int), np.floor(y).astype(int)
        ok = (i >= 0) & (j >= 0) & (i < h.shape[0] - 1) & (j < h.shape[1] - 1) & (a > -0.3 * radius)
        i, j = np.where(ok, i, 0), np.where(ok, j, 0)
        u, v = x - i, y - j
        lift = (h[i, j] * (1 - v) + h[i, j + 1] * v) * (1 - u) + (h[i + 1, j] * (1 - v) + h[i + 1, j + 1] * v) * u
        out = np.maximum(out, np.where(ok, lift, 0))
    return out.astype(np.float32)


def loft(form, step, tight):
    """All of it but the head: the field, and the fields its paint is told from."""
    j = J[form]
    s = {'small': 0.62, 'grown': 1.0, 'huge': 1.45}[form]
    reach = {'small': (0.62, 2.10, 0.62, 0.50), 'grown': (1.62, 3.55, 1.55, 1.30), 'huge': (2.75, 5.05, 2.25, 2.25)}[form]
    lo, hi = (-reach[0], -0.02, -reach[2]), (reach[0], reach[1], reach[3])
    base = Grid(lo, hi, step)
    for shape, k in frame_shapes(form):
        base.add(shape, k)
    for shape, k, side in toes(form):
        base.add(shape, k)
        base.add(mirror(shape), k)
    # Hung skin: folds down the flanks of the small one, where he used to be bigger.
    ring, outer, inner, skirt = crop_shapes(form)
    crop = Grid(lo, hi, step)
    for shape, k in outer:
        crop.add(shape, k)
    base.d = smin(base.d, crop.d, 0.10 * s)
    folk = []
    solid = base.like()
    solid.d = base.d.copy()
    met = [e for e in EATEN[form] if not e[7].startswith('crop')]
    for b, clothes, pose, front, up, at, sunk, rider in met:
        shapes = person(b, pose, front, up, at, only=out_of(form))
        g, w = base.part(np.min([x[0][0] for x in shapes], 0) - 0.12, np.max([x[0][1] for x in shapes], 0) + 0.12)
        for shape, k, _ in shapes:
            g.add(shape, k)
        # Faces and hands: the skin clings to them more than to the rest.
        close = g.like()
        for shape, k, limb_ in shapes:
            if limb_ in ('head', 'fore_l', 'fore_r'):
                close.add(shape, k)
        folk.append((g, w, close))
        solid.d[w] = smin(solid.d[w], g.d - 0.004, 0.012)
    # One skin over the lot, drawn taut from peak to peak, then let sink into
    # the hollows of faces and hands where it has had time to cling.
    skin = solid.closed((0.050 if form == 'small' else tight) * s)
    cling = np.zeros_like(skin.d) + (0.10 if folk else 0.0)
    for (_, _, _, _, _, _, sunk, rider), (g, w, close) in zip(met, folk):
        near = np.clip(1.25 - g.d / 0.06, 0, 1)
        cling[w] = np.maximum(cling[w], near * (1 - sunk) * 0.90)
        cling[w] = np.maximum(cling[w], np.clip(1.4 - close.d / 0.05, 0, 1) * (1 - 0.3 * sunk) )
    own = np.clip(1 - base.d / 0.04, 0, 1)
    cling = np.maximum(cling, own * (0.96 if form == 'small' else 0.80))
    skin.d = skin.d + (np.clip(solid.d - 0.004, -0.06, 0.10) - skin.d) * cling
    # Digits come free of the web.
    for shape, k, _, _ in digits(form):
        skin.add(shape, max(k, 0.008 * s))
    for shape, k in inner:
        skin.cut(shape, k)
    for shape, k in skirt:
        skin.add(shape, k)
        crop.add(shape, k)
    for shape, k in strands(form, ring):
        skin.add(shape, k)
    # The rim of the jaw, a rope of gristle round the bag's mouth.
    r = RIM[form]
    for i, (a, b) in enumerate(zip(ring, ring[1:])):
        lump = 1 + 0.16 * np.sin(i * 2.4) + 0.10 * np.sin(i * 0.9)
        skin.add(bone(a, b, r * lump, r * lump), r * 1.1)
    # Wrinkles: long hanging ones down the bag, fine ones everywhere the skin is slack.
    deep = {'small': 0.0055, 'grown': 0.016, 'huge': 0.022}[form]
    c = np.array(j['crop2'])
    for w in skin.slabs():
        near = np.abs(skin.d[w]) < 0.10
        if not near.any():
            continue
        p = skin.points(w)[near]
        bag = np.clip(1 - crop.d[w][near] / (0.06 * s), 0, 1)
        warp = 0.35 * fbm(p, 5 / s, 3, 3)[:, None]
        hang = ridge(p * (1, 0.16, 1) + warp * 0.2, 13 / s, 3, 5)
        crease = ridge(p + warp * 0.1, 22 / s, 3, 9)
        # Loose skin gathers in rolls that run round him, deeper the lower they hang.
        roll = ridge(p * (0.45, 1, 0.45) + warp * 0.25, 6.5 / s, 3, 13)
        loose = np.clip(1 - np.abs(base.d[w][near]) / (0.05 * s), 0, 1) * (1 - bag)
        d = -deep * bag * (hang - 0.62) - 0.0050 * s * (crease - 0.6) - 0.012 * s * (value(p, 6 / s, 4) - 0.5)
        d -= (0.006 if form == 'small' else 0.020) * s * loose * (roll - 0.6)
        d = np.where(np.abs(skin.d[w][near]) < 0.05, d, 0) - pressed(p, form) * np.clip(1.6 - crop.d[w][near] / (0.05 * s), 0, 1)
        a = skin.d[w]
        a[near] += d
        skin.d[w] = a
    return skin, base, crop, folk, ring


def skull(form, step=0.0022):
    """His own head, small on all that, with the jaw gone out of it."""
    size = {'small': 1.04, 'grown': 1.20, 'huge': 1.42}[form]
    f, q = A.head_field(GAUNT, 0.0018)
    for side in (1, -1):
        # Nothing left to close over them.
        f.cut(ball((side * q['eye'], A.EYE_Y - 0.0005, -0.1050), (0.0148, 0.0108, 0.0130)), 0.002)
        f.add(ball((side * q['eye'], A.EYE_Y - 0.0005, -0.0905), 0.0122), 0.0)
    src = Grid((0, 0, 0), (0, 0, 0), f.step)
    src.lo, src.n, src.d = f.lo, np.array(f.d.shape), f.d.astype(np.float32)
    head = np.array(J[form]['head'], np.float32)
    pivot = np.array([0, 1.600, 0.010], np.float32)
    m = K.frame(np.radians({'small': 14, 'grown': 10, 'huge': 6}[form]), 0, np.radians(4))
    lo, hi = head + np.array([-0.16, -0.20, -0.24]) * size, head + np.array([0.16, 0.26, 0.20]) * size
    g = Grid(lo, hi, step)
    for w in g.slabs(16):
        p = ((g.points(w) - head) @ m) / size + pivot
        d = src.at(p, 0.05)
        # Everything under the upper teeth went with the jaw.
        cut = p[..., 1] - (q['lips'] + 0.004) + 0.5 * np.maximum(0, p[..., 2] + 0.045) * 0.6
        cut = cut + 0.016 * (value(p, 55, 31) - 0.5) + 0.010 * (value(p, 130, 32) - 0.5)
        # Hollow, up into the roof of the mouth.
        roof = np.linalg.norm((p - (0, q['lips'] - 0.006, -0.055)) / (0.034, 0.036, 0.048), axis=-1) - 1
        d = -smin(-smin(d, 9, 0.001), smin(cut, roof * 0.034, 0.006), 0.005)
        g.d[w] = d * size
    place = lambda v: (np.array(v) - pivot) * size @ m.T + head
    return g, q, place, size


def teeth(form, q, place, size):
    """His own upper row, and round the hoop whatever teeth he has kept."""
    out = []
    for shape, upper, tooth in A.teeth(q, 1.0, 7, 0.1):
        if upper:
            m = K.frame(np.radians({'small': 14, 'grown': 10, 'huge': 6}[form]), 0, np.radians(4))
            lo, hi, f = shape
            pivot = np.array([0, 1.600, 0.010], np.float32)
            head = np.array(J[form]['head'], np.float32)
            grown = (lo - pivot) * size, (hi - pivot) * size, (lambda p, f=f: f(p / size + pivot) * size)
            out.append((K.moved(grown, m, head), tooth))
    rng = np.random.default_rng(12)
    s = {'small': 0.95, 'grown': 2.1, 'huge': 2.9}[form]
    r = RIM[form]
    rows = ((0.35, 1.0),) if form == 'small' else ((0.55, 1.0), (-0.35, 0.72))
    for lean, scale in rows:
        ring = hoop(form, 121)
        mid = ring.mean(0)
        run = 0.0
        for a, b in zip(ring[8:-8], ring[9:-7]):
            run += np.linalg.norm(b - a)
            if run < 0.0098 * s * scale:
                continue
            run = 0
            if rng.random() < 0.10:
                continue
            way = (b - a) / np.linalg.norm(b - a)
            into = mid - a
            into[1] = 0
            into /= np.linalg.norm(into)
            tall = 0.0100 * rng.uniform(0.65, 1.55) * s * scale
            wide = 0.0043 * rng.uniform(0.8, 1.2) * s * scale
            # Leaning in over the hole: what goes down does not come back.
            up = np.array([0, 1, 0]) + into * (0.42 + 0.25 * (1 - lean)) + way * rng.normal(0, 0.16)
            up /= np.linalg.norm(up)
            foot = (a + b) / 2 + into * r * (0.9 - lean) + (0, r * 0.45, 0)
            tip = foot + up * (r * 0.5 + tall * 1.7)
            out.append((bone(foot, tip, wide * 1.15, wide * 0.42), True))
            out.append((ball(foot + up * r * 0.35, wide * 1.7), False))
    return out
