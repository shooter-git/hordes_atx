"""Paint a baked Gorger: python3 paint.py <work dir> <form> [sheet size] [normal size]

Writes sheets/gorger-<form>_color.png (alpha: how thin the skin is) and
_normal.png (alpha: roughness) for pack.mjs.
"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import flesh as F  # noqa: E402
import rig as R  # noqa: E402
from eaten import EATEN  # noqa: E402
from forms import J, fingers_of, joints  # noqa: E402
from noise import fbm, ridge, step, value  # noqa: E402

work, form = sys.argv[1:3]
SHEET = int(sys.argv[3]) if len(sys.argv) > 3 else 1536
RELIEF = int(sys.argv[4]) if len(sys.argv) > 4 else 1024
raw, out = f'{work}/raw', f'{work}/sheets'
os.makedirs(out, exist_ok=True)
where = np.load(f'{raw}/{form}_where.npy')
info = np.load(f'{raw}/{form}_info.npy').astype(np.float32)
normal = np.load(f'{raw}/{form}_normal.npy').astype(np.float32)
SIZE = where.shape[0]
s = R.SIZE[form]
j = joints(form)
filled = where[..., 0] > 1
kind = np.where(filled, np.round(info[..., 1] * 16).astype(int), 0)
P = where - 8.0
ao = np.clip(info[..., 0], 0, 1)
color = np.zeros((SIZE, SIZE, 3), np.float32)
thin = np.zeros((SIZE, SIZE), np.float32)
rough = np.full((SIZE, SIZE), 0.6, np.float32)
height = np.zeros((SIZE, SIZE), np.float32)


def lin(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255
    return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


mix = lambda a, c, t: a + (c - a) * np.asarray(t)[..., None]
flat = lambda h, n: np.broadcast_to(lin(h), (n, 3)).astype(np.float32)

CLOTH = {  # shirt, trousers; nothing with a name or a mark on it
    'tee': (0xb4531c, 0x2f3f57), 'polo': (0x36506b, 0x8a7b5e), 'office': (0xb9bcc0, 0x2b2d33), 'scrubs': (0x2f7a78, 0x2f7a78),
    'worker': (0x969c2e, 0x3a3c40), 'runner': (0xb03a5b, 0x1c1d22), 'hoodie': (0x4a4c50, 0x39465a),
}
SKINS = {'tee': 0xb88a6c, 'polo': 0x7a5238, 'office': 0xc09a80, 'scrubs': 0x6a4630, 'worker': 0x9c6e4c, 'runner': 0x8a5c40, 'hoodie': 0xae8468}
DIGITS = (0x9a6f50, 0x5f3f2c, 0xbd937a, 0xa87c5c)


def veins(p, scale, seed, width=0.05):
    q = p + 0.03 * s * (fbm(p, 7 / s, 3, seed)[:, None] - 0.5)
    v = ridge(q, scale / s, 2, seed + 1)
    return step(1 - width * 2.2, 1 - width * 0.35, v)


def skin():
    m = kind == 1
    p, a = P[m], ao[m]
    n = len(p)
    broad, mid, fine = fbm(p, 2.6 / s, 4, 1), fbm(p, 11 / s, 4, 2), fbm(p, 60, 3, 3)
    c = mix(flat(0x846c5c, n), lin(0x625247), step(0.35, 0.70, broad))
    c = mix(c, lin(0x544d3a), step(0.50, 0.72, fbm(p, 4.2 / s, 3, 4)) * 0.55)
    c = mix(c, lin(0x5a3a42), step(0.52, 0.74, mid) * 0.62)
    c = c * (0.86 + 0.28 * fine)[:, None]
    r = 0.56 - 0.18 * step(0.45, 0.70, fbm(p, 6 / s, 3, 5)) + 0.10 * (fine - 0.5)
    t = np.full(n, 0.10, np.float32)
    h = (fine - 0.5) * 0.0010 * s
    v = veins(p, 5.0, 11, 0.05) * step(0.40, 0.60, fbm(p, 2.2 / s, 2, 12))
    c = mix(c, lin(0x3b2a3e), v * 0.55)
    h += v * 0.0016 * s
    # The old scar tissue where it has split and healed over a new meal.
    stretch = step(0.80, 0.95, ridge(p * (1, 0.35, 1), 9 / s, 3, 15)) * step(0.42, 0.60, fbm(p, 3 / s, 2, 16))
    c = mix(c, lin(0xb58f86), stretch * 0.55)
    r = r - 0.14 * stretch
    h -= stretch * 0.0012 * s

    # ---- The people in it ----
    who = EATEN[form]
    d = R.folk(p, form)
    near = np.argmin(d, 1)
    least = d.min(1)
    bag = R.bagness(p, form)
    rag = fbm(p, 9, 4, 21)
    everyone = F.people(form)
    for i, (b, clothes, pose, front, up, at, sunk, rider) in enumerate(who):
        on = (near == i) & (d[:, i] < 0.055) & (bag < 0.6)
        if not on.any():
            continue
        q = p[on]
        shapes = everyone[i]
        part = lambda limbs: R.nearest(q, [x for x, _, l in shapes if l in limbs], 0.10)
        shirt = part(('chest', 'arm_l', 'arm_r'))
        slacks = part(('hips', 'leg_l', 'leg_r', 'shin_l', 'shin_r'))
        bare = part(('head', 'fore_l', 'fore_r'))
        close = step(0.050, 0.008, d[on, i]) * (1 - 0.55 * sunk)
        # Their own colour comes through, drained by however long it has been.
        own = mix(flat(SKINS[clothes], len(q)), lin(0x8a7d6c), np.full(len(q), 0.45))
        cc, rr, tt = c[on], r[on], t[on]
        cc = mix(cc, own * (0.75 + 0.5 * fine[on])[:, None], close * step(0.02, -0.01, bare - np.minimum(shirt, slacks)) * 0.72)
        # Cloth where the skin has not closed over it yet, ragged at the edge.
        for k, dist in ((0, shirt), (1, slacks)):
            mine = step(0.012, -0.012, dist - np.minimum(bare, slacks if k == 0 else shirt))
            open_ = step(0.40, 0.50, rag[on] + 0.34 * (0.5 - sunk) + 0.10 * (value(q, 5, 30 + i) - 0.5)) * step(0.034, 0.014, d[on, i] + 0.12 * (rag[on] - 0.45) + 0.03 * (value(q, 26, 33) - 0.5)) * mine
            weave = 0.80 + 0.40 * value(q, 260, 6) * (0.6 + 0.8 * value(q, 34, 7))
            cloth = flat(CLOTH[clothes][k], len(q)) * weave[:, None]
            cloth = mix(cloth, lin(0x2a2018), 0.25 + 0.60 * step(0.36, 0.70, fbm(q, 8, 4, 8)))
            cloth = mix(cloth, lin(0x3a0a07), step(0.50, 0.64, fbm(q, 5, 4, 9)) * 0.7)
            if clothes == 'worker' and k == 0:
                # Two reflective bands.
                y = (q - np.array(at, np.float32)) @ K.basis(front, up)[:, 1]
                band = step(0.028, 0.022, np.abs(np.abs(y + 0.10) - 0.09))
                cloth = mix(cloth, lin(0xb8bcc0), band * 0.85)
            edge = open_ * (1 - open_) * 4
            cc = mix(cc, cloth, open_)
            cc = mix(cc, lin(0x2e0907), np.clip(edge, 0, 1) * 0.85)
            rr = rr + (0.88 - rr) * open_
            tt = tt * (1 - open_)
            h[on] += (open_ - 0.5 * edge) * 0.0025
        c[on], r[on], t[on] = cc, rr, tt

    # ---- The bag ----
    q = p + 0.05 * s * (fbm(p, 5 / s, 3, 40)[:, None] - 0.5)
    sag = fbm(q * (1, 0.45, 1), 6 / s, 4, 41)
    hide = mix(flat(0x6d4a42, n), lin(0x3b1f20), step(0.36, 0.64, sag))
    hide = mix(hide, lin(0x6b6048), step(0.54, 0.74, fbm(q, 3.4 / s, 3, 42)) * 0.55)
    hide = mix(hide, lin(0x2c1a29), step(0.52, 0.72, fbm(q, 8 / s, 4, 45)) * 0.60)
    hide = hide * (0.80 + 0.40 * fine)[:, None]
    big = veins(p, 3.6, 43, 0.075)
    small = veins(p, 9.5, 44, 0.06) * 0.7
    web = veins(p, 23, 46, 0.05) * step(0.42, 0.62, fbm(p, 4 / s, 2, 47))
    hide = mix(hide, lin(0x1c0b18), np.clip(big * 0.85 + small * 0.60 + web * 0.40, 0, 1))
    # Whoever is under it draws it tight and bloodless, with the dark round them.
    inside = [i for i, e in enumerate(who) if e[7].startswith('crop')]
    shade, taut = np.zeros(n, np.float32), np.zeros(n, np.float32)
    if inside:
        shade = step(0.10 * s, 0.018, d[:, inside].min(1))
        taut = shade * step(0.010 * s, 0.050 * s, F.wall_of(form)(p))
        hide = hide * (1 - 0.45 * shade * (1 - taut))[:, None]
        hide = mix(hide, lin(0x8a7060) * (0.75 + 0.5 * fine)[:, None], taut * 0.55 * (1 - 0.7 * big))
    c = mix(c, hide, bag * 0.96)
    h += bag * (big * 0.0040 + small * 0.0018 + web * 0.0007) * s
    r = r + (0.22 + 0.12 * sag - r) * bag * (0.72 + 0.28 * step(0.35, 0.6, mid))
    # Thin only in places. Against the light, whoever is in there is a shape.
    worn = step(0.44, 0.66, fbm(q, 4.4 / s, 3, 48))
    glow = (0.16 + 0.62 * worn) * (1 - 0.80 * shade) * (1 - 0.7 * np.clip(big + small * 0.5, 0, 1))
    t = t + (glow - t) * bag
    # Folded skin at armpits, groin and under the jaw is thin too.
    t = np.maximum(t, 0.40 * step(0.55, 0.30, a) * (1 - bag))

    # ---- Arms for fingers, shoes for toes ----
    dd, f, side = R.digit_of(p, form)
    tips = fingers_of(form)
    for i, k in enumerate('abcd'):
        on = (f == i) & (dd < 0.02 * max(1, s))
        if not on.any():
            continue
        q = p[on]
        flip = np.stack([side[on], np.ones(on.sum()), np.ones(on.sum())], 1)
        x, y, z = tips[k]
        _, u = R.seg(q * flip, x, y)
        _, w = R.seg(q * flip, y, z)
        tone = flat(DIGITS[(i + (side[on] < 0).astype(int).max() * 0) % 4] if form != 'small' else 0x8d7360, len(q))
        tone = mix(tone, lin(0x6f5a4c), np.full(len(q), 0.35)) * (0.75 + 0.5 * fine[on])[:, None]
        cc = mix(c[on], tone, step(0.05, 0.30, u))
        if form != 'small':
            # What is left of a sleeve, a watch strap, a wristband from some festival.
            hem = u + 0.34 * (rag[on] - 0.5) + 0.10 * (value(q, 60, 34) - 0.5)
            cuff = step(0.03, 0.10, u) * step(0.62 - 0.16 * i, 0.58 - 0.16 * i, hem)
            # Worn through, and stiff with what it has been dragged in.
            cuff = cuff * step(0.34, 0.40, fbm(q, 17, 4, 35) + 0.10 * (value(q, 90, 36) - 0.5))
            wool = flat((0x343a42, 0x43302b, 0x55523a, 0x2b2c2e)[i], len(q)) * (0.6 + 0.6 * value(q, 120, 9))[:, None]
            wool = mix(wool, lin(0x241a14), 0.25 + 0.65 * step(0.32, 0.62, fbm(q, 12, 4, 37)))
            wool = mix(wool, lin(0x230706), step(0.10, 0.0, np.abs(hem - (0.58 - 0.16 * i))) * 0.8)
            cc = mix(cc, wool, cuff)
            strap = step(0.012, 0.009, np.abs(u - 0.87) * np.linalg.norm(y - x))
            if i in (0, 2):
                cc = mix(cc, flat((0x15130f, 0, 0x2f3a38)[i], len(q)), strap)
        dirt = step(0.30, 0.62, fbm(q, 22, 4, 50) + 0.45 * w + 0.10)
        cc = mix(cc, lin(0x2b1512), dirt * (0.35 + 0.5 * w))
        c[on] = cc
        r[on] = 0.62 - 0.12 * dirt
        t[on] = 0.18
    foot = np.array(j['foot_r'])
    low = step(0.17 * s, 0.13 * s, p[:, 1]) * (p[:, 2] < foot[2] + 0.2 * s)
    if form == 'small':
        c = mix(c, lin(0x3a2c22), low * step(0.35, 0.65, mid) * 0.8)
    else:
        lane = np.arctan2(np.abs(p[:, 0]) - foot[0], -(p[:, 2] - foot[2] - 0.12 * s))
        for lo, hi, shoe, sole in ((-9, -0.20, 0xa9a69c, 0xcac6ba), (-0.20, 0.42, 0x33261c, 0x14110f), (0.42, 9, 0x7e6248, 0x7e6248)):
            on = (lane >= lo) & (lane < hi)
            own = mix(flat(shoe, n), lin(sole), step(0.045 * s, 0.035 * s, p[:, 1]))
            own = own * (0.7 + 0.6 * mid)[:, None]
            k = low * on * step(0.30, 0.42, rag + 0.1)
            c = mix(c, own, k)
            r = r + (0.7 - r) * k
            t = t * (1 - k)

    # ---- What it has been doing ----
    c = c * (0.30 + 0.70 * step(0.05, 0.85, a))[:, None]
    grime = step(0.42, 0.75, fbm(p, 5.5 / s, 5, 60))
    c = mix(c, c * np.array([0.50, 0.44, 0.36], np.float32), grime * 0.55 * (1 - 0.6 * bag))
    c = mix(c, c * np.array([0.34, 0.29, 0.25], np.float32), step(0.55 * s, 0.05, p[:, 1]) * 0.75)
    ring = F.hoop(form)
    rim = np.min([R.seg(p, x, y)[0] for x, y in zip(ring, ring[1:])], 0)
    fall = np.clip((ring[:, 1].mean() - p[:, 1]) / s, 0, 9)
    run = value(np.stack([p[:, 0], 0 * fall, p[:, 2]], 1), 17 / s, 61) * 0.65 + 0.35 * value(p * (1, 0.12, 1), 46 / s, 62)
    long_ = 0.15 + 1.25 * value(np.stack([p[:, 0], 0 * fall, p[:, 2]], 1), 8 / s, 63)
    drip = step(0.50, 0.62, run) * step(long_, long_ * 0.55, fall) * bag * (fall > 0)
    wet = np.maximum(drip, step(0.10 * s, 0.02 * s, rim) * step(0.30, 0.52, mid + 0.15))
    mouth = np.linalg.norm((p - ring.mean(0)) / (ring[:, 0].max(), 0.30 * s, 0.45 * s), axis=1)
    gullet = step(1.0, 0.72, mouth) * step(0.55, 0.30, a)
    c = mix(c, mix(flat(0x5a0e0a, n), lin(0x240705), step(0.4, 0.7, rag)), wet * 0.88)
    c = mix(c, flat(0x3a0b0c, n), gullet * 0.85)
    r = r + (0.20 - r) * np.maximum(wet, gullet)
    h += wet * 0.0012 * s
    spat = step(0.78, 0.86, value(p, 70, 64)) * step(0.45, 0.62, fbm(p, 3 / s, 2, 65))
    c = mix(c, lin(0x3a0a07), spat * 0.8)
    r = r - 0.2 * spat
    color[m], thin[m], rough[m], height[m] = c, np.clip(t * (1 - 0.6 * wet), 0, 1), r, h


def head():
    m = kind == 2
    p, a = P[m], ao[m]
    n = len(p)
    c0 = np.array(J[form]['head'])
    size = {'small': 1.04, 'grown': 1.20, 'huge': 1.42}[form]
    tilt = K.frame(np.radians({'small': 14, 'grown': 10, 'huge': 6}[form]), 0, np.radians(4))
    q = ((p - c0) @ tilt) / size + np.array([0, 1.600, 0.010])
    fine, mid = fbm(q, 130, 3, 70), fbm(q, 26, 4, 71)
    face = K.A.face(0)
    c = mix(flat(0xa38b76, n), lin(0x77655a), step(0.35, 0.7, mid))
    c = mix(c, lin(0x5c3b44), step(0.5, 0.75, fbm(q, 15, 4, 72)) * 0.6)
    c = c * (0.82 + 0.36 * fine)[:, None]
    v = step(0.90, 0.985, ridge(q + 0.01 * fbm(q, 30, 2, 5)[:, None], 24, 3, 73)) * step(1.62, 1.70, q[:, 1])
    c = mix(c, lin(0x382740), v * 0.7)
    r = 0.44 + 0.12 * (fine - 0.5)
    h = (fine - 0.5) * 0.0006 + v * 0.0007
    front = step(-0.03, -0.07, q[:, 2])
    eye = np.hypot((np.abs(q[:, 0]) - face['eye']) * 0.9, q[:, 1] - K.A.EYE_Y)
    c = mix(c, lin(0x1c0d10), step(0.040, 0.014, eye) * front * 0.96)
    ball_ = step(0.0118, 0.0098, eye) * front * (q[:, 2] < -0.078)
    # Eyes gone to milk, bloody at the rims, that catch a light.
    milk = mix(flat(0x8a7f5e, n), lin(0x5a1a12), 0.25 + 0.65 * step(0.70, 0.92, ridge(q, 420, 2, 74)))
    milk = mix(milk, lin(0x3a0f0b), step(0.0068, 0.0108, eye) * 0.85)
    milk = mix(milk, lin(0x7f8c82), step(0.0062, 0.0050, eye))
    milk = mix(milk, lin(0x0c0d0e), step(0.0030, 0.0022, eye))
    # The brow's shadow over the top of them.
    milk = milk * (0.30 + 0.70 * step(0.0045, -0.0040, q[:, 1] - K.A.EYE_Y))[:, None]
    c = mix(c, milk, ball_)
    r = r + (0.09 - r) * ball_
    # Skin split back from the teeth, and all under it red.
    lip = step(face['lips'] + 0.030, face['lips'] + 0.012, q[:, 1]) * front
    c = mix(c, mix(flat(0x5c1713, n), lin(0x2a0808), step(0.4, 0.7, mid)), lip * 0.9)
    r = r + (0.20 - r) * lip
    under = step(0.45, 0.2, a) * step(face['lips'] + 0.02, face['lips'], q[:, 1])
    c = mix(c, lin(0x2c0809), under * 0.9)
    # A little hair, from before.
    lock = step(0.50, 0.75, value(q * (1, 0.06, 0.5), 260, 75)) * step(1.665, 1.70, q[:, 1] + 0.35 * np.maximum(0, q[:, 2])) * step(0.42, 0.60, fbm(q, 12, 3, 76))
    c = mix(c, lin(0x1b1512), lock * 0.85)
    r = r + 0.2 * lock
    h += lock * 0.0007
    c = c * (0.30 + 0.70 * step(0.05, 0.8, a))[:, None]
    c = mix(c, lin(0x3a0a07), step(0.66, 0.80, value(q, 95, 77)) * step(0.45, 0.6, fbm(q, 9, 2, 78)) * 0.8)
    ear = step(0.066, 0.078, np.abs(q[:, 0]))
    color[m], thin[m], rough[m], height[m] = c, np.clip(0.18 + 0.6 * ear, 0, 1), r, h


def others():
    m = kind == 3
    p = P[m]
    n = len(p)
    ring = F.hoop(form)
    d = np.min([R.seg(p, x, y)[0] for x, y in zip(ring, ring[1:])], 0)
    up = np.clip(d / (0.05 * s), 0, 1)
    c = mix(flat(0x5f4322, n), lin(0xc9b583), step(0.15, 0.85, up))
    c = mix(c, lin(0x6d4a22), step(0.5, 0.75, fbm(p, 60 / s, 3, 80)) * 0.55)
    c = mix(c, lin(0x4a0c0a), step(0.55, 0.15, up) * 0.8)
    color[m], rough[m] = c, 0.24
    thin[m] = 0.12
    m = kind == 4
    p = P[m]
    n = len(p)
    f, g = fbm(p, 14, 4, 81), ridge(p * (1, 0.5, 1), 34, 3, 82)
    c = mix(flat(0x6e1c15, n), lin(0x2a0709), step(0.35, 0.65, f))
    c = mix(c, lin(0xa87a5c), step(0.78, 0.93, g) * 0.6)
    c = mix(c, lin(0x9aa0a6), step(0.56, 0.62, fbm(p, 6, 3, 83)) * 0.45)
    color[m], rough[m], thin[m] = c, 0.15 + 0.1 * f, 0.1
    height[m] = (g - 0.5) * 0.004
    m = kind == 5
    p = P[m]
    c = flat(0x6a1511, len(p))
    c = mix(c, lin(0x210507), step(0.35, 0.65, fbm(p, 30 / s, 3, 84)))
    for q, sgn in (('r', 1), ('l', -1)):
        e, along, rr = R.stump(form, q)
        on = p[:, 0] * sgn > 0
        x = p[on] - e
        t = x @ along
        off = np.linalg.norm(x - t[:, None] * along, axis=1)
        c[on] = mix(c[on], lin(0xb9a888), step(0.30 * rr, 0.24 * rr, off) * step(0.35 * rr, 0.5 * rr, t))
    color[m], rough[m], thin[m] = c, 0.18, 0.05


skin()
print('painted skin', flush=True)
head()
others()
# ---- Relief into the tangent normals ----
gx = np.linalg.norm(np.roll(P, -1, 1) - np.roll(P, 1, 1), axis=-1) / 2
gy = np.linalg.norm(np.roll(P, -1, 0) - np.roll(P, 1, 0), axis=-1) / 2
same = lambda a, k: (np.roll(kind, 1, a) == kind) & (np.roll(kind, -1, a) == kind) & (k < 0.012 * s) & (k > 1e-5)
dx = np.where(same(1, gx), (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * np.maximum(gx, 1e-5)), 0)
dy = np.where(same(0, gy), (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * np.maximum(gy, 1e-5)), 0)
nm = normal * 2 - 1
nm[~filled] = (0, 0, 1)
nm[..., 0] -= np.clip(dx, -1, 1)
nm[..., 1] -= np.clip(dy, -1, 1)
nm /= np.linalg.norm(nm, axis=-1, keepdims=True) + 1e-9


def bleed_out(a, mask):
    """Fills the gaps between islands from their neighbours, through a pyramid."""
    levels = [(a * mask[..., None], mask.astype(np.float32))]
    while levels[-1][1].shape[0] > 1:
        c, k = levels[-1]
        n = k.shape[0] // 2
        levels.append((c.reshape(n, 2, n, 2, -1).mean((1, 3)), k.reshape(n, 2, n, 2).mean((1, 3))))
    full = levels[-1][0] / np.maximum(levels[-1][1], 1e-9)[..., None]
    for c, k in reversed(levels[:-1]):
        up = full.repeat(2, 0).repeat(2, 1)
        full = np.where(k[..., None] > 0, c / np.maximum(k, 1e-9)[..., None], up)
    return full


def save(a, size, name):
    if size != SIZE:
        a = np.dstack([np.asarray(Image.fromarray(a[..., i].astype(np.float32)).resize((size, size), Image.BOX if SIZE % size == 0 else Image.LANCZOS)) for i in range(4)])
    # Thinness and wetness change slowly: said once for every four dots, they take a third of the room.
    slow = a[..., 3].reshape(size // 4, 4, size // 4, 4).mean((1, 3))
    a = np.dstack([a[..., :3], np.asarray(Image.fromarray(slow.astype(np.float32)).resize((size, size), Image.BICUBIC))])
    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/gorger-{form}_{name}.png')


srgb = lambda c: np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
save(bleed_out(np.dstack([srgb(np.clip(color, 0, 1)), thin]).astype(np.float32), filled), SHEET, 'color')
save(bleed_out(np.dstack([nm * 0.5 + 0.5, np.clip(rough, 0.06, 1)]).astype(np.float32), filled), RELIEF, 'normal')
print('BUILT', form, 'painted', round(float(filled.mean()), 3))
