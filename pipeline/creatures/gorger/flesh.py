"""His flesh as fields: the frame, the people in it, the skin drawn over them."""
import numpy as np

import kit as K
from forms import EATEN, HOOP, J, fingers_of
from kit import A, Grid, ball, bone, limb, mirror, person, slab, smin
from noise import fbm, ridge, value

GAUNT = dict(K.BASE, gaunt=1.0, stare=1.0, gape=1.0, muscle=0.85, claw=0.35, face=0)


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
        for a, c, r0, r1 in (('hips', 'spine', 0.115, 0.095), ('spine', 'chest', 0.095, 0.150), ('chest', 'hump', 0.150, 0.110)):
            out.append((bone(p[a], p[c], r0, r1, (1.15, 1, 0.92)), 0.08))
    else:
        for a, c, r0, r1 in (('hips', 'spine', 0.34, 0.36), ('spine', 'chest', 0.36, 0.46), ('chest', 'hump', 0.46, 0.44)):
            out.append((bone(p[a], p[c], r0 * s, r1 * s, (1.12, 1, 1)), 0.22 * s))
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
                out += both(bone(f(t0), f(t1), 0.011, 0.011), 0.012)
    for hand in (1,):
        S, E, W = p['arm'], p['fore'], p['hand']
        r = {'small': (0.052, 0.036, 0.040, 0.024), 'grown': (0.185, 0.130, 0.150, 0.088), 'huge': (0.300, 0.205, 0.235, 0.140)}[form]
        out += both(bone(p['clav'] + (0, 0.02, 0), S, 0.10 * s if form != 'small' else 0.045, r[0] * 1.1), 0.12 * s)
        out += both(ball(S, r[0] * 1.22), 0.08 * s)
        out += both(bone(S, E, r[0], r[1]), 0.06 * s)
        out += both(ball((S + E) / 2 + (0.01, 0.10 * s, -0.05 * s), (r[0] * 0.95, 0.30 * s, r[0] * 0.95)), 0.08 * s)
        out += both(ball(E + (0, 0, 0.06 * s), r[1] * 0.98), 0.05 * s)
        out += both(bone(E, W, r[2], r[3]), 0.05 * s)
        out += both(ball(E + (W - E) * 0.28 + (0.02 * s, 0, 0.03 * s), (r[2] * 1.05, 0.24 * s, r[2] * 1.1)), 0.06 * s)
        # Tendons down to the fingers.
        for dx in (-0.055, 0.0, 0.055):
            out += both(bone(E + (W - E) * 0.35 + (dx * s, 0, -r[2] * 0.75), W + (dx * 1.3 * s, -0.02 * s, -r[3] * 0.80), 0.020 * s, 0.016 * s), 0.02 * s)
        out += both(ball(W + (0, -0.09 * s, -0.05 * s), (0.19 * s, 0.15 * s, 0.12 * s) if form != 'small' else (0.043, 0.055, 0.030)), 0.06 * s)
        H, N, F = p['leg'], p['shin'], p['foot']
        r = {'small': (0.074, 0.050, 0.046, 0.030), 'grown': (0.27, 0.185, 0.175, 0.125), 'huge': (0.41, 0.28, 0.265, 0.19)}[form]
        out += both(bone(H, N, r[0], r[1]), 0.12 * s)
        out += both(bone(N, F, r[2], r[3]), 0.05 * s)
        out += both(ball(N + (0, 0.01, -0.05 * s), r[1] * 0.88), 0.05 * s)
        out += both(ball(N + (F - N) * 0.3 + (0, 0, 0.06 * s), (r[2] * 0.95, 0.20 * s, r[2])), 0.06 * s)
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
    for dx, dz, turn, size in ((-0.13, -0.16, 0.28, 1.0), (0.05, -0.22, -0.05, 1.12), (0.20, -0.08, -0.55, 0.95)):
        c = F + np.array([dx * 0.75, 0, dz]) * s
        c[1] = 0.060 * s
        out.append((ball(c, (0.070 * s * size, 0.062 * s, 0.185 * s * size), (0, turn, 0)), 0.03, 1))
        out.append((ball(c + np.array([np.sin(-turn) * 0.09, -0.012, -np.cos(turn) * 0.10]) * s, (0.074 * s * size, 0.045 * s, 0.085 * s), (0, turn, 0)), 0.025, 1))
        out.append((bone(F + np.array([dx * 0.35, 0.16, 0.0]) * s, c + (0, 0.05 * s, 0.09 * s), 0.085 * s, 0.062 * s), 0.05, 1))
    return out


def crop_shapes(form):
    """The bag hung from his jaw: its outside, and the hollow in it."""
    j = J[form]
    ring = hoop(form)
    w, reach, chin = HOOP[form]
    c1, c2, c3 = (np.array(j[k], float) for k in ('crop1', 'crop2', 'crop3'))
    mouth = ring.mean(0)
    outer, inner = [], []
    if form == 'small':
        # Empty: a flat, creased apron of skin down to the navel.
        outer = [(ball(c1 + (0, 0, 0.02), (0.100, 0.10, 0.070)), 0.06), (ball(c2 + (0.01, 0, 0.05), (0.085, 0.16, 0.050)), 0.06), (ball(c3 + (-0.01, 0.02, 0.08), (0.070, 0.13, 0.040)), 0.05)]
        inner = [(ball(mouth + (0, 0.015, 0.0), (w * 0.80, 0.075, reach * 0.60)), 0.02), (ball(c1 + (0, 0.03, 0.02), (0.070, 0.09, 0.045)), 0.03)]
        return ring, outer, inner
    s = {'grown': 1.0, 'huge': 1.5}[form]
    outer = [(ball(mouth + (0, -0.16 * s, 0.02 * s), (w * 1.02, 0.26 * s, reach * 0.62)), 0.12 * s),
             (ball(c2 + (0, 0.05 * s, 0.10 * s), (0.45 * s, 0.44 * s, 0.38 * s)), 0.16 * s),
             (ball(c3 + (0.02 * s, 0.06 * s, 0.12 * s), (0.40 * s, 0.33 * s, 0.34 * s)), 0.16 * s)]
    inner = [(ball(mouth + (0, 0.02 * s, 0.02 * s), (w * 0.88, 0.17 * s, reach * 0.52)), 0.04 * s),
             (ball(c1 + (0, -0.02 * s, 0.16 * s), (w * 0.72, 0.36 * s, reach * 0.36)), 0.08 * s)]
    return ring, outer, inner


def loft(form, step, tight):
    """All of it but the head: the field, and the fields its paint is told from."""
    j = J[form]
    s = {'small': 0.62, 'grown': 1.0, 'huge': 1.45}[form]
    reach = {'small': (0.62, 2.10, 0.62, 0.50), 'grown': (1.62, 3.55, 1.55, 1.30), 'huge': (2.35, 5.00, 2.25, 2.25)}[form]
    lo, hi = (-reach[0], -0.02, -reach[2]), (reach[0], reach[1], reach[3])
    base = Grid(lo, hi, step)
    for shape, k in frame_shapes(form):
        base.add(shape, k)
    for shape, k, side in toes(form):
        base.add(shape, k)
        base.add(mirror(shape), k)
    # Hung skin: folds down the flanks of the small one, where he used to be bigger.
    ring, outer, inner = crop_shapes(form)
    crop = Grid(lo, hi, step)
    for shape, k in outer:
        crop.add(shape, k)
    base.d = smin(base.d, crop.d, 0.10 * s)
    folk = []
    solid = base.like()
    solid.d = base.d.copy()
    for i, (b, clothes, pose, front, up, at, sunk, rider) in enumerate(EATEN[form]):
        shapes = person(b, pose, front, up, at)
        g, w = base.part(np.min([x[0][0] for x in shapes], 0) - 0.12, np.max([x[0][1] for x in shapes], 0) + 0.12)
        for shape, k, _ in shapes:
            g.add(shape, k)
        folk.append((g, w))
        solid.d[w] = smin(solid.d[w], g.d - 0.004, 0.012)
    # One skin over the lot, drawn taut from peak to peak, then let sink into
    # the hollows of faces and hands where it has had time to cling.
    skin = solid.closed(tight * s)
    cling = np.zeros_like(skin.d) + (0.10 if folk else 0.0)
    for (_, _, _, _, _, _, sunk, _), (g, w) in zip(EATEN[form], folk):
        near = np.clip(1 - g.d / 0.05, 0, 1)
        cling[w] = np.maximum(cling[w], near * (1 - sunk) * 0.86)
    own = np.clip(1 - base.d / 0.04, 0, 1)
    cling = np.maximum(cling, own * (0.96 if form == 'small' else 0.80))
    skin.d = skin.d + (np.clip(solid.d - 0.004, -0.06, 0.10) - skin.d) * cling
    # Digits come free of the web.
    for shape, k, _, _ in digits(form):
        skin.add(shape, max(k, 0.008 * s))
    # The rim of the jaw, a rope of gristle round the bag's mouth.
    r = {'small': 0.0105, 'grown': 0.034, 'huge': 0.050}[form]
    for a, b in zip(ring, ring[1:]):
        skin.add(bone(a, b, r, r), r * 1.2)
    for shape, k in inner:
        skin.cut(shape, k)
    # Wrinkles: long hanging ones down the bag, fine ones everywhere the skin is slack.
    deep = {'small': 0.0050, 'grown': 0.010, 'huge': 0.014}[form]
    c = np.array(j['crop2'])
    for w in skin.slabs():
        near = np.abs(skin.d[w]) < 0.05
        if not near.any():
            continue
        p = skin.points(w)[near]
        bag = np.clip(1 - crop.d[w][near] / (0.06 * s), 0, 1)
        warp = 0.35 * fbm(p, 5 / s, 3, 3)[:, None]
        hang = ridge(p * (1, 0.16, 1) + warp * 0.2, 13 / s, 3, 5)
        crease = ridge(p + warp * 0.1, 22 / s, 3, 9)
        d = -deep * bag * (hang - 0.62) - 0.0030 * s * (crease - 0.6) - 0.006 * s * (value(p, 6 / s, 4) - 0.5)
        a = skin.d[w]
        a[near] += d
        skin.d[w] = a
    return skin, base, crop, folk, ring


def skull(form, step=0.0022):
    """His own head, small on all that, with the jaw gone out of it."""
    size = {'small': 1.04, 'grown': 1.20, 'huge': 1.42}[form]
    f, q = A.head_field(GAUNT, 0.0018)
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
        d = -smin(-d, cut, 0.008)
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
    ring = hoop(form, 61)
    rng = np.random.default_rng(12)
    s = {'small': 0.9, 'grown': 1.9, 'huge': 2.6}[form]
    mid = ring.mean(0)
    run, last = 0.0, None
    for a, b in zip(ring[4:-4], ring[5:-3]):
        run += np.linalg.norm(b - a)
        if run < 0.0105 * s:
            continue
        run = 0
        if rng.random() < 0.13:
            continue
        way = b - a
        tilt = rng.normal(0, 0.16)
        c = (a + b) / 2 + (0, (0.012 + 0.010 * rng.random()) * s, 0) + (mid - a) * 0.03
        h = np.array([0.0040 * rng.uniform(0.8, 1.2), 0.0095 * rng.uniform(0.7, 1.7), 0.0032]) * s
        out.append((slab(c, h, 0.0016 * s, (tilt * 0.6, np.arctan2(way[0], way[2]) - np.pi / 2, tilt)), True))
    return out
