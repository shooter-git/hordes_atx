"""Which bone moves each point of the sculpt, which part it is and which wound opens it."""
import numpy as np

import flesh as F
from eaten import EATEN
from forms import J, NAMES, fingers_of, joints
from kit import limb, person  # noqa: F401
from noise import step

SIZE = {'small': 0.62, 'grown': 1.0, 'huge': 1.42}


def seg(p, a, b):
    """Distance to a segment, and how far along it."""
    ab = b - a
    t = np.clip(((p - a) @ ab) / max(1e-9, ab @ ab), 0, 1)
    return np.linalg.norm(p - a - t[:, None] * ab, axis=1), t


def nearest(p, shapes, far=0.12):
    """The least distance to a list of shapes, worked out only near them."""
    d = np.full(len(p), far, np.float32)
    for lo, hi, f in shapes:
        m = ((p > lo - far) & (p < hi + far)).all(1)
        if m.any():
            d[m] = np.minimum(d[m], f(p[m]))
    return d


def folk(p, form):
    """For each point the distance to every person inside."""
    out = []
    for b, _, pose, front, up, at, _, bone in EATEN[form]:
        if bone.startswith('crop'):
            out.append(np.full(len(p), 0.12, np.float32))
            continue
        out.append(nearest(p, [s for s, _, _ in person(b, pose, front, up, at, only=F.out_of(form))]))
    return np.stack(out, 1)


def bagness(p, form):
    """1 on the bag under the jaw, 0 off it."""
    _, outer, _, skirt = F.crop_shapes(form)
    s = SIZE[form]
    d = np.minimum(nearest(p, [x for x, _ in outer], 0.3), nearest(p, [x for x, _ in skirt], 0.3))
    d = d - F.pressed(p, form)
    front = step(J[form]['chest'][2] - 0.18 * s, J[form]['chest'][2] - 0.36 * s, p[:, 2])
    return step(0.10 * s, 0.03 * s, d) * front


def digit_of(p, form):
    """The nearest finger of each point: distance, letter, side."""
    best, which, hand = np.full(len(p), 9.0, np.float32), np.zeros(len(p), int), np.zeros(len(p), int)
    shapes = F.digits(form)
    for i, f in enumerate('abcd'):
        for side in (1, -1):
            d = nearest(p, [s for s, _, g, h in shapes if g == f and h == side], 0.2)
            m = d < best
            best[m], which[m], hand[m] = d[m], i, side
    return best, which, hand


def weights(p, form, kind):
    s = SIZE[form]
    j = joints(form)
    n = len(p)
    w = np.zeros((n, len(NAMES)), np.float32)
    at = {k: i for i, k in enumerate(NAMES)}
    if kind == 'head':
        up = step(j['head'][1] - 0.13 * s, j['head'][1] - 0.03 * s, p[:, 1] - 0.5 * (p[:, 2] - j['head'][2]))
        w[:, at['head']], w[:, at['neck']] = up, 1 - up
        return w
    ring = F.hoop(form)
    if kind == 'teeth':
        d = np.min([seg(p, a, b)[0] for a, b in zip(ring[2:], ring[3:-1])], 0)
        own = p[:, 1] > j['head'][1] - 0.10 * s
        m = own & (np.abs(p[:, 0]) < 0.06 * s + 0.02) & (d > 0.02 * s)
        w[:, at['jaw']] = ~m
        w[:, at['head']] = m
        return w
    if kind == 'contents':
        w[:, at['crop2']] = 1
        return w
    segs = [('hips', 'hips', 'spine', 0.30), ('spine', 'spine', 'chest', 0.34), ('chest', 'chest', 'neck', 0.40), ('chest', 'chest', 'hump', 0.34), ('hump', 'hump', (0, 0.25, 0.05), 0.48),
            ('neck', 'neck', 'head', 0.14), ('belly', 'belly', (0, -0.1, -0.1), 0.24),
            ('crop1', 'crop1', 'crop2', 0.36), ('crop2', 'crop2', 'crop3', 0.40), ('crop3', 'crop3', (0, -0.22, 0.05), 0.36)]
    for q in 'lr':
        segs += [(f'clav_{q}', f'clav_{q}', f'arm_{q}', 0.17), (f'arm_{q}', f'arm_{q}', f'fore_{q}', 0.19), (f'fore_{q}', f'fore_{q}', f'hand_{q}', 0.16), (f'hand_{q}', f'hand_{q}', (0, -0.12, -0.06), 0.16),
                 (f'leg_{q}', f'leg_{q}', f'shin_{q}', 0.27), (f'shin_{q}', f'shin_{q}', f'foot_{q}', 0.17), (f'foot_{q}', f'foot_{q}', (0.0, -0.06, -0.18), 0.15)]
    trunk = {'small': 0.62, 'grown': 1.0, 'huge': 1.45}[form]
    for name, a, b, r in segs:
        a = j[a]
        b = j[b] if isinstance(b, str) else a + np.array(b) * s
        d, _ = seg(p, a, b)
        # Arms never pull on the ribs beside them, nor one leg on the other.
        x = p[:, 0] * (1 if name.endswith('_r') else -1 if name.endswith('_l') else 0)
        gate = step(-0.02 * s, 0.12 * s, x) if name[-2:] in ('_l', '_r') else 1
        w[:, at[name]] = np.maximum(w[:, at[name]], np.exp(-2.6 * (d / (r * trunk)) ** 2) * gate)
    bag = bagness(p, form)
    for c in ('crop1', 'crop2', 'crop3'):
        w[:, at[c]] *= 0.02 + 3.0 * bag
    for c in ('chest', 'spine', 'neck', 'belly', 'hips'):
        w[:, at[c]] *= 1 - 0.93 * bag
    # Sharpen, then lay the exact things over it.
    w = w ** 1.7
    w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
    rim = np.min([seg(p, a, b)[0] for a, b in zip(ring, ring[1:])], 0)
    k = step(0.17 * s, 0.035 * s, rim)[:, None]
    w *= 1 - k
    w[:, at['jaw']] += k[:, 0]
    if EATEN[form]:
        d = folk(p, form)
        for i, e in enumerate(EATEN[form]):
            if not e[7].startswith('rider'):
                continue
            k = (step(0.13, 0.015, d[:, i]) * (0.88 - 0.4 * e[6]) * (d[:, i] <= d.min(1) + 0.02))[:, None]
            w *= 1 - k
            w[:, at[e[7]]] += k[:, 0]
    d, f, side = digit_of(p, form)
    tips = fingers_of(form)
    for i, c in enumerate('abcd'):
        k0, m0, t0 = tips[c]
        for h, q in ((1, 'r'), (-1, 'l')):
            m = (f == i) & (side == h) & (d < 0.035 * s)
            if not m.any():
                continue
            mirror = np.array([h, 1, 1])
            a, b, e = k0 * mirror, m0 * mirror, t0 * mirror
            _, t = seg(p[m], a, b)
            free = step(0.05, 0.30, t)
            _, t2 = seg(p[m], b + (a - b) * 0.12, b + (e - b) * 0.3)
            far = step(0.15, 0.85, t2)
            w[m] *= (1 - free)[:, None]
            w[m, at[f'{c}1_{q}']] += free * (1 - far)
            w[m, at[f'{c}2_{q}']] += free * far
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def labels(p, nor, form, kind):
    """(part, region) of each point: see gorgerMind.ts."""
    j, s, n = joints(form), SIZE[form], len(p)
    part, region = np.full(n, 16), np.full(n, 2)
    if kind == 'head':
        return part, np.zeros(n, int)
    if kind == 'teeth':
        return part, np.zeros(n, int)
    if kind == 'contents':
        return np.full(n, 10), np.ones(n, int)
    top = np.argmax(weights(p, form, 'skin'), 1)
    names = np.array(NAMES)[top]
    arm = np.array([x[:4] in ('fore', 'hand', 'arm_') or (len(x) == 4 and x[0] in 'abcd' and x[1] in '12') for x in names])
    leg = np.array([x[:4] in ('leg_', 'shin', 'foot') for x in names])
    right = p[:, 0] > 0
    region[nor[:, 2] > 0.15] = 3
    region[(p[:, 1] > j['hump'][1] - 0.2 * s) & (p[:, 2] > j['chest'][2])] = 3
    region[arm] = np.where(right[arm], 4, 5)
    region[leg] = np.where(right[leg], 6, 7)
    bag = bagness(p, form) > 0.5
    region[bag] = 1
    for q, k in (('r', 0), ('l', 1)):
        a, b = j[f'fore_{q}'], j[f'hand_{q}']
        t = ((p - a) @ (b - a)) / ((b - a) @ (b - a))
        side = p[:, 0] > 0 if q == 'r' else p[:, 0] < 0
        part[arm & side & (t > 0.16)] = k
    # The front of the bag is what tears away.
    low = (p[:, 1] < j['crop1'][1] - 0.02 * s) & (p[:, 2] < j['crop2'][2] + 0.10 * s)
    part[bag & low] = 2
    return part, region


def stump(form, q):
    """What an arm leaves: a ragged end just inside the elbow, and the bone."""
    j = joints(form)
    a, b = j[f'fore_{q}'], j[f'hand_{q}']
    r = {'small': 0.036, 'grown': 0.135, 'huge': 0.21}[form]
    return a + (b - a) * 0.15, (b - a) / np.linalg.norm(b - a), r
