"""Paint a baked body: python3 paint.py <raw dir> <name> <cast.png> <out dir>

Reads the maps build.py baked and writes two sheets:
  <name>_color.png   colour; alpha is how much the look's dye tints it
  <name>_normal.png  tangent normals; alpha is roughness
"""
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anatomy as A
from cast import CAST
from noise import fbm, ridge, step, value
from sheet import EYE

raw, name, sheet, out = sys.argv[1:5]
os.makedirs(out, exist_ok=True)
b = CAST[name]
seed = b['seed']
where = np.load(f'{raw}/{name}_where.npy')
info = np.load(f'{raw}/{name}_info.npy').astype(np.float32)
normal = np.load(f'{raw}/{name}_normal.npy').astype(np.float32)
game = np.load(f'{raw}/{name}.npz', allow_pickle=False)
names = [str(n) for n in game['names']]
SIZE = where.shape[0]
baked = where[..., 0] > 0.5
part = np.where(baked, np.round(info[..., 1] * 32).astype(int) - 1, -1)
P = where - 2.0
ao = np.clip(info[..., 0], 0, 1)

color = np.zeros((SIZE, SIZE, 3), np.float32)
dye = np.zeros((SIZE, SIZE), np.float32)
rough = np.full((SIZE, SIZE), 0.85, np.float32)
height = np.zeros((SIZE, SIZE), np.float32)

S = np.array(A.joints(b)['shoulder'])
_E = np.array(A.joints(b)['elbow'])
_d = A.swing() @ ((_E - S) / np.linalg.norm(_E - S))


def along(p):
    side = np.where(p[:, 0] < 0, -1.0, 1.0)
    q = p * np.stack([side, np.ones_like(side), np.ones_like(side)], 1) - S
    t = q @ _d
    return t, np.linalg.norm(q - t[:, None] * _d, axis=1)


def hanging(p):
    side = np.where(p[:, 0] < 0, -1.0, 1.0)
    return (p * np.stack([side, np.ones_like(side), np.ones_like(side)], 1) - S) @ A.swing() + S


def lin(hexes):
    c = np.array([(hexes >> 16) & 255, (hexes >> 8) & 255, hexes & 255]) / 255
    return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


mix = lambda a, c, t: a + (c - a) * t[..., None]
LUM = np.array([0.27, 0.60, 0.13], np.float32)


def over(c, d, rgb, k):
    """Lay an undyed colour over cloth. The sheet holds one colour and the
    share of it the dye multiplies, so split and rejoin the two."""
    tinted = c * (d * (1 - k))[:, None]
    own = c * ((1 - d) * (1 - k))[:, None] + rgb * k[:, None]
    total = tinted + own
    return total, (tinted @ LUM) / np.maximum(total @ LUM, 1e-5)


spots = []
for w, c, r in b['wounds']:
    if w == 'arm':
        spots.append((S * ((1 if seed % 2 else -1), 1, 1) + _d * ((1 if seed % 2 else -1), 1, 1) * c[1] + (0, 0, c[2]), r, w))
    else:
        spots.append((np.array(c), r, w))
mouth = A.face(b['face'])


def blood(p, cloth):
    """How soaked each point is (0-1) and how fresh."""
    n = fbm(p, 60, 4, seed + 3)
    fine = fbm(p, 240, 2, seed + 4)
    soak = np.zeros(len(p), np.float32)
    for c, r, _ in spots:
        q = p - c
        d = np.linalg.norm(q, axis=1)
        spread = 2.3 if cloth else 1.35
        soak = np.maximum(soak, step(1.0, 0.45, d / (r * spread) + 0.9 * (n - 0.5)))
        # Runs below the wound.
        run = value(np.stack([q[:, 0], q[:, 2], 0 * d], 1), 95, seed + 9) + 0.35 * (fine - 0.5)
        fall = np.clip(-q[:, 1], 0, 1)
        longest = r * (2.5 + 9 * value(np.stack([q[:, 0], q[:, 2], 0 * d], 1), 60, seed + 10))
        close = step(r * 1.5, r * 0.6, np.hypot(q[:, 0], q[:, 2] * 0.6))
        soak = np.maximum(soak, close * step(0.50, 0.66, run) * step(longest, longest * 0.6, fall) * (q[:, 1] < 0) * (0.62 if cloth else 0.95))
    # From the mouth, down the chin and onto the chest.
    q = p - (0, mouth['lips'] - 0.004, -0.105)
    fall = np.clip(-q[:, 1], 0, 1)
    run = value(np.stack([q[:, 0] * 1.0, 0 * fall, 0 * fall], 1), 130, seed + 21) + 0.5 * (n - 0.5)
    chin = step(0.036, 0.020, np.abs(q[:, 0])) * step(0.42, 0.62, run + 0.16) * step(0.12, 0.05, fall) * (q[:, 1] < 0.006) * (p[:, 2] < -0.03)
    soak = np.maximum(soak, chin * 0.95)
    ring = step(0.034, 0.018, np.hypot(q[:, 0] * 0.8, q[:, 1] * 1.25)) * (p[:, 2] < -0.075)
    soak = np.maximum(soak, ring * step(0.34, 0.60, n + 0.10))
    bib = step(0.125, 0.045, np.hypot(q[:, 0], np.minimum(0, q[:, 1] + 0.13) * 0.55)) * step(1.50, 1.44, p[:, 1]) * (p[:, 2] < 0.0)
    soak = np.maximum(soak, bib * step(0.44, 0.66, n + 0.12 * (run - 0.5)) * 0.8)
    # Hands that have been in it.
    t, perp = along(p)
    hand = step(0.50, 0.60, t) * (perp < 0.20) * (np.abs(p[:, 0]) > 0.3)
    q = hanging(p)
    streak = fbm(q * (1, 0.16, 1), 150, 4, seed + 25)
    # Solid over the fingers, wiped into streaks toward the elbow.
    smear = step(0.40, 0.62, 0.55 * streak + 0.45 * n + 0.34 * step(0.53, 0.68, t) - 0.10)
    soak = np.maximum(soak, hand * smear * 0.9)
    sleeve_run = step(0.30, 0.52, t) * (perp < 0.10) * step(0.57, 0.70, 0.7 * streak + 0.3 * n) * 0.7
    soak = np.maximum(soak, sleeve_run)
    # Fine spatter.
    drop = value(p, 420, seed + 33) * step(0.45, 0.62, fbm(p, 9, 2, seed + 34))
    soak = np.maximum(soak, step(0.80, 0.86, drop) * 0.75)
    return np.clip(soak, 0, 1), fine


FRESH, DRIED, CLOT = lin(0x5a0a08), lin(0x2c0c08), lin(0x160605)


def bleed(m, p, cloth):
    soak, fine = blood(p, cloth)
    dark = mix(np.broadcast_to(FRESH, (len(p), 3)), DRIED, step(0.35, 0.65, fbm(p, 30, 3, seed + 40)))
    dark = mix(dark, CLOT, step(0.75, 1.0, soak) * step(0.45, 0.7, fine))
    k = soak * (0.93 if cloth else 0.90)
    color[m], dye[m] = over(color[m], dye[m], dark, k)
    wet = 0.34 if not cloth else 0.62
    rough[m] = rough[m] + (wet - rough[m]) * k * step(0.35, 0.8, fbm(p, 45, 2, seed + 41))
    height[m] += 0.00035 * soak * (fine - 0.3) * (0 if cloth else 1)


def gore(m, p):
    """Raw flesh inside a wound."""
    for c, r, _ in spots:
        d = np.linalg.norm(p - c, axis=1) / r
        rag = 0.5 * (fbm(p, 130, 3, seed + 50) - 0.5)
        inside = step(0.98, 0.74, d + rag)
        lip = step(1.35, 1.0, d + rag) * (1 - inside)
        strand = ridge(p * (1, 0.45, 1), 210, 3, seed + 51)
        flesh = mix(np.broadcast_to(lin(0x6d1512), (len(p), 3)), lin(0x25060a), step(0.75, 0.25, strand))
        flesh = mix(flesh, lin(0xb07a55), step(0.74, 0.90, strand) * 0.55)
        color[m] = mix(color[m], flesh, inside)
        color[m] = mix(color[m], lin(0x3a1016), lip * 0.75)
        rough[m] = rough[m] * (1 - inside) + 0.22 * inside
        height[m] += inside * (strand - 0.5) * 0.0022
        dye[m] *= 1 - inside


# ---- Skin ----------------------------------------------------------------
TONES = [0xb58a6a, 0x7a4a30, 0xa87a56, 0xb68c74, 0xc09a7c, 0x6f4731]
photo = np.asarray(Image.open(sheet).convert('RGB'), np.float32) / 255
photo = np.where(photo < 0.04045, photo / 12.92, ((photo + 0.055) / 1.055) ** 2.4).astype(np.float32)
cell = photo[(b['face'] // 3) * 512:(b['face'] // 3) * 512 + 512, (b['face'] % 3) * 512:(b['face'] % 3) * 512 + 512]
L = mouth['L']


def sample(img, x, y):
    x, y = np.clip(x, 0, 510.999), np.clip(y, 0, 510.999)
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = (x - i)[:, None], (y - j)[:, None]
    if img.ndim == 2:
        u, v = u[:, 0], v[:, 0]
    return (img[j, i] * (1 - u) + img[j, i + 1] * u) * (1 - v) + (img[j + 1, i] * (1 - u) + img[j + 1, i + 1] * u) * v


# The bust's own tone, from cheeks and brow.
patch = np.concatenate([cell[L['nose'] - 30:L['nose'] + 6, L['center'] + s - 14:L['center'] + s + 14].reshape(-1, 3) for s in (-62, 62)])
tone = np.median(patch, 0)


def pallor(c, p, strength):
    """Take the life out: grey-green, blotched, veined."""
    lum = c @ np.array([0.27, 0.60, 0.13], np.float32)
    drained = lum[:, None] * np.array([1.02, 1.0, 0.86], np.float32)
    c = mix(c, drained, np.full(len(c), 0.52 * strength, np.float32))
    blot = fbm(p, 24, 4, seed + 60)
    c = c * (1 - 0.22 * strength * step(0.48, 0.70, blot))[:, None]
    c = mix(c, c * np.array([1.05, 0.66, 0.74], np.float32), step(0.46, 0.78, fbm(p, 15, 4, seed + 61)) * 0.60 * strength)
    c = mix(c, c * np.array([0.92, 1.06, 0.72], np.float32), step(0.50, 0.70, fbm(p, 10, 3, seed + 62)) * 0.60 * strength)
    vein = step(0.905, 0.985, ridge(p + 0.012 * fbm(p, 30, 2, 5)[:, None], 21, 3, seed + 63)) * step(0.42, 0.62, fbm(p, 7, 2, seed + 64))
    return mix(c, c * np.array([0.52, 0.56, 0.78], np.float32), vein * 0.75 * strength), vein


def skin(m, p, face_on):
    n = len(p)
    pores = fbm(p, 900, 2, seed + 70)
    c = np.broadcast_to(tone, (n, 3)) * (0.86 + 0.28 * fbm(p, 120, 3, seed + 71))[:, None]
    bump = (pores - 0.5) * 0.00016 + (fbm(p, 260, 3, seed + 72) - 0.5) * 0.00045
    if face_on:
        x = L['center'] + p[:, 0] / A.PX * (-1 if seed % 2 else 1)
        y = L['eyeline'] - (p[:, 1] - A.EYE_Y) / A.PX
        seen = step(0.012, -0.050, p[:, 2] + 0.35 * np.maximum(0, np.abs(p[:, 0]) - 0.055)) * step(L['cheek'] + 16, L['cheek'] - 14, np.abs(x - L['center']))
        seen = seen * step(28, 64, y) * step(L['chin'] + 16, L['chin'] - 6, y)
        shot = sample(cell, x, y)
        # The dark gap between the photographed lips stays out of the sculpt.
        c = mix(c, shot, seen)
        # The photograph's fine shading is relief too: pores, folds, stubble.
        lum = cell @ np.array([0.27, 0.60, 0.13], np.float32)
        g = Image.fromarray((np.clip(lum ** 0.45, 0, 1) * 255).astype(np.uint8))
        soft = np.asarray(g.filter(ImageFilter.GaussianBlur(7)), np.float32) / 255
        crisp = np.asarray(g.filter(ImageFilter.GaussianBlur(0.8)), np.float32) / 255
        bump = bump + sample(crisp - soft, x, y) * seen * 0.0052
    c, vein = pallor(c, p, 1.0)
    bump = bump + vein * 0.0004
    # Deep creases gather grime.
    c = c * (0.42 + 0.58 * step(0.15, 0.85, ao[m]))[:, None]
    r = 0.56 - 0.14 * step(0.45, 0.75, fbm(p, 14, 2, seed + 73)) + 0.10 * (pores - 0.5)
    if face_on:
        e = mouth['eye']
        orbit = np.hypot((np.abs(p[:, 0]) - e) * 0.85, p[:, 1] - A.EYE_Y + 0.003)
        front = p[:, 2] < -0.05
        socket = step(0.026, 0.009, orbit) * front
        c = mix(c, c * np.array([0.36, 0.23, 0.29], np.float32), socket * 0.92)
        rim = step(0.0165, 0.0135, orbit) * front
        c = mix(c, lin(0x4a1614), rim * 0.55)
        r = r - 0.18 * rim
        lips = step(0.0115, 0.0060, np.abs(p[:, 1] - mouth['lips'])) * step(mouth['mouth'] * 1.12, mouth['mouth'] * 0.8, np.abs(p[:, 0])) * (p[:, 2] < -0.088)
        crack = step(0.60, 0.85, ridge(p * (1, 0.2, 1), 420, 2, seed + 74))
        c = mix(c, mix(np.broadcast_to(lin(0x4b2a2c), (n, 3)), lin(0x1d0c0d), crack), lips * 0.75)
        bump = bump - lips * crack * 0.0005
        inside = step(-0.1005, -0.0965, p[:, 2]) * step(0.020, 0.012, np.abs(p[:, 1] - mouth['lips'])) * (np.abs(p[:, 0]) < mouth['mouth'] * 0.86) * (p[:, 2] < -0.045)
        deep = inside * step(0.55, 0.25, ao[m])
        c = mix(c, lin(0x1c0507), deep)
        r = r * (1 - deep) + 0.3 * deep
        # Scalp shadow under and between the hair.
        import dress_hairline as H
        h = H.hairline(b, p)
        if b['hair'] not in ('fringe', 'wisps') or True:
            grow = step(-0.004, 0.006, h) * step(1.60, 1.64, p[:, 1])
            stub = 0.55 + 0.45 * step(0.35, 0.65, value(p, 1100, seed + 75))
            c = mix(c, np.broadcast_to(lin(0x1b1613), (n, 3)), grow * (stub * 0.90 if b['hair'] == 'crop' else 0.93) * (1 - 0.25 * b['gray']))
            bump = bump + grow * (value(p, 1100, seed + 75) - 0.5) * 0.0006
            dye[m] = 0
            r = r + 0.25 * grow
    grime = step(0.44, 0.80, fbm(p, 19, 5, seed + 76))
    c = mix(c, c * np.array([0.52, 0.46, 0.38], np.float32), grime * 0.6)
    if not face_on:
        # Knuckles, elbows and knees carry the dirt.
        t, perp = along(p)
        hand = step(0.50, 0.60, t) * (perp < 0.13)
        c = c * (1 - 0.34 * hand * step(0.35, 0.6, fbm(p, 70, 3, 5)))[:, None]
        r = r + 0.1 * hand
        tip = hanging(p)
        W = np.array(A.joints(b)['wrist'])
        far = np.linalg.norm(tip - (W + (-0.012, -0.075, 0)), axis=1)
        nail = hand * step(0.070, 0.082, far) * step(W[1] - 0.10, W[1] - 0.12, tip[:, 1])
        c = mix(c, lin(0x2a2018), nail * 0.75)
        bump = bump + nail * 0.0002
    color[m], rough[m] = c, r
    height[m] += bump


# ---- Cloth ---------------------------------------------------------------
def weave(p, scale=1.0):
    return fbm(p, 1500 * scale, 1, 3)


def line(d, w):
    """A stitched seam: a groove with a raised thread either side."""
    return -np.exp(-(d / w) ** 2) + 0.5 * np.exp(-((np.abs(d) - 2.2 * w) / (0.8 * w)) ** 2)


def cloth(m, p, kind, bottom):
    n = len(p)
    v = np.ones((n, 3), np.float32) * (0.86 + 0.16 * fbm(p, 14, 3, seed + 80))[:, None]
    v *= (0.86 + 0.28 * weave(p))[:, None]
    absolute = np.zeros(n, np.float32)
    x, y, z = p[:, 0], p[:, 1], p[:, 2]
    bump = (weave(p) - 0.5) * 0.0004
    front = z < 0
    r = np.full(n, 0.88, np.float32)
    t, perp = along(p)
    sleeve = (t > 0.03) & (perp < 0.17) & (np.abs(x) > b['shoulder'] * 0.85)
    if kind == 'coat':
        # A bulky coat's side comes close to its sleeve; part them at the armpit.
        sleeve = (t > 0.03) & (perp < 0.20) & (perp < np.abs(x) - 0.10)

    def put(mask, rgb, rr=None):
        nonlocal v, absolute, r
        v, d = over(v, 1 - absolute, np.broadcast_to(rgb, (n, 3)), np.asarray(mask, np.float32))
        absolute = 1 - d
        if rr is not None:
            r = r * (1 - mask) + rr * mask

    if bottom:
        lx = np.abs(x) - 0.101
        outer = np.where(front, 1, -1) * z - 0.0
        seam = np.where(lx > 0.02, np.abs(z - 0.004), 9)
        inner = np.where((lx < -0.015) & (y < 0.80), np.abs(z - 0.004), 9)
        bump = bump + 0.0011 * (line(seam, 0.0022) + line(inner, 0.0022))
        waist = y - 0.945
        if kind in ('jeans', 'rags', 'slacks', 'shorts'):
            bump = bump + 0.0012 * line(waist, 0.0022) + 0.0010 * (y > 0.945)
            pocket = np.abs((y - 0.905) + 0.55 * (np.abs(x) - 0.115))
            on = front & (np.abs(x) > 0.075) & (y > 0.85)
            bump = bump + 0.0012 * np.where(on, line(pocket, 0.002), 0)
            fly = np.where(front & (y > 0.83) & (y < 0.945), np.abs(x - 0.030 * step(0.83, 0.87, y)), 9)
            bump = bump + 0.0010 * line(fly, 0.002)
            back = (~front) & (np.abs(np.abs(x) - 0.075) < 0.052) & (np.abs(y - 0.835) < 0.060)
            edge = np.minimum(0.052 - np.abs(np.abs(x) - 0.075), 0.060 - np.abs(y - 0.835))
            bump = bump + np.where(back, 0.0010 + 0.0010 * line(edge - 0.004, 0.0016), 0)
        if kind in ('jeans', 'rags'):
            # Faded thighs and knees, pale creases, ochre thread.
            wear = step(0.45, 0.85, -z / 0.11) * step(0.38, 0.55, y) * step(0.93, 0.78, y)
            v *= (1 + 0.55 * wear * (0.55 + 0.9 * fbm(p, 32, 3, seed + 81)))[:, None]
            twill = 0.5 + 0.5 * np.sin((x + y * 0.8 + z) * 2 * np.pi / 0.0016)
            v *= (0.92 + 0.16 * twill)[:, None]
            stitch = (np.exp(-((np.minimum(seam, 1) - 0.006) / 0.0010) ** 2) + np.exp(-((np.abs(waist) - 0.004) / 0.0010) ** 2)) * step(0.4, 0.6, np.sin(y * 2 * np.pi / 0.005 + x * 900) * 0.5 + 0.5)
            put(np.clip(stitch, 0, 1) * 0.6, lin(0x8a6230))
        if kind == 'slacks':
            crease = np.where(front, np.abs(lx), 9)
            bump = bump + 0.0012 * np.exp(-(crease / 0.004) ** 2) * step(0.86, 0.75, y)
        if kind == 'scrubs':
            cord = np.where(front & (y > 0.86), np.minimum(np.abs(x - 0.012 - 0.2 * (0.95 - y)), np.abs(x + 0.010 + 0.12 * (0.95 - y))), 9)
            put(np.exp(-(cord / 0.0024) ** 2), lin(0xb9bcb0))
            bump = bump + 0.0016 * np.exp(-(cord / 0.0024) ** 2)
        if kind == 'turnout':
            strips(put, y, (0.215, 0.030))
    else:
        side = np.where(np.abs(x) > 0.09, np.abs(z - 0.008), 9)
        bump = bump + 0.0010 * line(np.where(sleeve, 9, side), 0.0022)
        shoulder = np.where(y > 1.36, np.abs(z - 0.020), 9)
        bump = bump + 0.0010 * line(shoulder, 0.0022)
        cuff = np.abs(t - (b['sleeve'] - 0.022))
        bump = bump + 0.0011 * np.where(sleeve, line(cuff, 0.002), 0)
        bump = bump + 0.0011 * np.where(~sleeve, line(y - b['hem'] - 0.022, 0.002), 0)
        armhole = np.where(np.abs(x) > 0.10, np.abs(t - 0.030), 9)
        bump = bump + 0.0011 * line(np.where(y > 1.18, armhole, 9), 0.0022)
        if kind in ('shirt', 'uniform', 'polo', 'coat'):
            reach = 1.24 if kind == 'polo' else b['hem']
            placket = np.where(front & (y > reach), np.abs(np.abs(x - 0.004) - 0.015), 9)
            bump = bump + 0.0012 * line(placket, 0.0016) + 0.0007 * (front & (np.abs(x - 0.004) < 0.015) & (y > reach))
            if kind != 'coat':
                k = np.round((1.415 - y) / 0.088)
                d = np.hypot(x - 0.004, y - (1.415 - k * 0.088))
                button = step(0.0062, 0.0052, d) * front * (y > reach)
                put(button, lin(0xb8b2a2), 0.35)
                bump = bump + button * 0.0016 - 0.0012 * step(0.0014, 0.0008, np.abs(d - 0.0016)) * front
        if kind in ('shirt', 'uniform', 'scrubs'):
            for s in ((1, -1) if kind == 'uniform' else (1,)):
                dx, dy = np.abs(x - s * 0.074), y - 1.258
                edge = np.minimum(0.046 - dx, 0.052 - np.abs(dy))
                on = front & (edge > -0.004)
                bump = bump + np.where(on, 0.0011 * (edge > 0) + 0.0010 * line(edge - 0.003, 0.0015), 0)
                if kind == 'uniform':
                    flap = np.minimum(0.049 - dx, np.minimum(1.318 - y, y - 1.284 + 0.012 * (1 - dx / 0.046)))
                    bump = bump + np.where(front & (flap > -0.003), 0.0016 * (flap > 0) + 0.0008 * line(flap - 0.003, 0.0015), 0)
        if kind == 'scrubs':
            vee = np.where(front, np.abs(y - (b['neckline'] - 0.075) - 0.0) * 0 + np.abs(np.abs(x) * 0.95 - (y - 1.315) * 0.62), 9)
            bump = bump + 0.0013 * line(np.where((y > 1.31), vee - 0.012, 9), 0.002)
        if kind in ('tee', 'tank', 'polo', 'hoodie'):
            v *= (0.97 + 0.06 * np.sin((x * 0.9 + z) * 2 * np.pi / 0.0021))[:, None]
        if kind == 'tee':
            # A cracked screen-printed star.
            rad = np.hypot(x, y - 1.235)
            point = np.abs((np.arctan2(x, y - 1.235) / (2 * np.pi / 5)) % 1 - 0.5) * 2
            inside = step(0.0, 0.002, 0.066 * 0.40 / (1 - 0.60 * point) * 0.98 - rad) * front
            band = np.maximum(inside, step(0.0025, 0.0015, np.abs(rad - 0.083)) * front)
            put(band * step(0.62, 0.50, fbm(p, 210, 3, 8)) * 0.85, lin(0xc9c0a8), 0.7)
        if kind == 'hoodie':
            zipline = np.where(front, np.abs(x), 9)
            teeth = step(0.0032, 0.0024, zipline) * (0.55 + 0.45 * np.sign(np.sin(y * 2 * np.pi / 0.0036 + np.pi * (x > 0))))
            put(np.clip(teeth, 0, 1), lin(0x8c8a82), 0.35)
            bump = bump + 0.0012 * teeth - 0.0014 * step(0.010, 0.004, zipline) * step(0.0030, 0.0040, zipline)
            rib = ((~sleeve) & (y < b['hem'] + 0.062)) | (sleeve & (t > b['sleeve'] - 0.062))
            around = np.where(sleeve, np.arctan2(z, 1.0) * 0 + z * 1.4 + perp, x + z)
            bump = bump + np.where(rib, 0.0011 * np.sin(around * 2 * np.pi / 0.0062), 0) + 0.0013 * np.where(~sleeve, line(y - b['hem'] - 0.064, 0.002), line(t - b['sleeve'] + 0.064, 0.002))
            pouch = np.abs((np.abs(x) - 0.105) - 0.55 * (1.03 - y)) + 0 * y
            on = front & (y > 0.965) & (y < 1.095) & (np.abs(x) > 0.04)
            bump = bump + 0.0012 * np.where(on, line(pouch, 0.002), 0) + 0.0012 * np.where(front & (np.abs(x) < 0.115), line(y - 1.095, 0.002), 0)
        if kind == 'coat':
            strips(put, np.where(sleeve, 9, y), (1.165, 0.034), (0.838, 0.034))
            strips(put, np.where(sleeve, t, 9), (0.300, 0.030), (0.445, 0.030))
            for text, yy, w in (('AUSTIN', 1.335, 0.170), ('FIRE', 1.270, 0.170)):
                put(np.where(sleeve, 0, stamp(text, p, 0, yy, w, True)) * step(0.72, 0.58, fbm(p, 150, 3, 12)), lin(0xb7c92c), 0.6)
            for s in (1, -1):
                edge = np.minimum(0.075 - np.abs(x - s * 0.090), 0.080 - np.abs(y - 0.985))
                bump = bump + np.where(front & (edge > -0.004), 0.0022 * (edge > 0) + 0.0012 * line(edge - 0.004, 0.002), 0)
    if name in ('trooper', 'officer', 'deputy') and not bottom:
        # A patch on each shoulder, a badge and a name strip on the chest.
        h = hanging(p)
        field, edge_ = (lin(0x8f1b22), lin(0xc9c2ae)) if name == 'trooper' else (lin(0x17181c), lin(0xb09345))
        d = np.where(sleeve & (h[:, 0] > b['shoulder'] + 0.010), np.hypot(h[:, 2] * 1.15, (h[:, 1] - 1.275) * (1 + 0.25 * (h[:, 1] < 1.275))), 9)
        put(step(0.039, 0.0375, d), edge_)
        put(step(0.035, 0.0335, d), field)
        put(step(0.012, 0.0105, d), edge_)
        bump = bump + 0.0012 * step(0.040, 0.038, d)
        d = np.where(front, np.hypot(x + 0.074, y - 1.352), 9)
        if name == 'deputy':
            # A gold star rather than a shield.
            pt = np.abs((np.arctan2(x + 0.074, y - 1.352) / (2 * np.pi / 5)) % 1 - 0.5) * 2
            d = np.where(d < 9, d - 0.026 * 0.42 / (1 - 0.58 * pt) + 0.019, 9)
        put(step(0.020, 0.0185, d), lin(0xb99a48), 0.25)
        put(step(0.012, 0.0110, d), lin(0x3a4a6a), 0.35)
        put((front & (np.abs(x - 0.074) < 0.030) & (np.abs(y - 1.338) < 0.0065)).astype(np.float32), lin(0xb99a48), 0.25)
    if name == 'trooper' and bottom:
        # A dark stripe down the outside of each leg.
        put(step(0.014, 0.012, np.where(np.abs(x) > 0.125, np.abs(z - 0.004), 9)), lin(0x23262c))
    if name == 'guard':
        # Digital-looking woodland blocks on a grid, painted, not dyed.
        g = np.round(p / 0.006) * 0.006
        a, c = fbm(g, 13, 3, 101), fbm(g + 3.1, 17, 3, 102)
        camo = np.broadcast_to(lin(0x7c7658), (n, 3))
        camo = mix(camo, lin(0x565c3e), (a > 0.50).astype(np.float32))
        camo = mix(camo, lin(0x3d3a2a), (c > 0.56).astype(np.float32))
        camo = mix(camo, lin(0x9a9272), (a < 0.36).astype(np.float32))
        v = camo * v / 0.93
        absolute[:] = 1
    finish(m, p, v, absolute, bump, r)


def strips(put, y, *bands):
    """Lime tape with a silver reflective centre."""
    for c, h in bands:
        d = np.abs(y - c)
        put(step(h + 0.001, h - 0.001, d), lin(0xb7c92c), 0.75)
        put(step(h * 0.42, h * 0.42 - 0.001, d), lin(0xb9bcbb), 0.28)


def finish(m, p, v, absolute, bump, r):
    # Folds hold dirt; sweat and road dust fade the rest.
    v = v * (0.40 + 0.60 * step(0.10, 0.92, ao[m]))[:, None]
    dust = step(0.42, 0.72, fbm(p, 11, 4, seed + 90)) * (0.35 + 0.65 * step(0.55, 0.05, p[:, 1]))
    v = mix(v, v * np.array([0.60, 0.53, 0.44], np.float32), dust * 0.75)
    stain = step(0.56, 0.62, fbm(p, 8, 3, seed + 91)) * step(0.72, 0.62, fbm(p, 8, 3, seed + 91))
    v = v * (1 - 0.22 * stain)[:, None]
    color[m], dye[m], rough[m] = np.clip(v, 0, 1), 1 - np.clip(absolute, 0, 1), r
    height[m] += bump


FONT = os.environ.get('INFECTED_FONT', '/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf')


def stamp(text, p, x, y, w, back=False):
    """Coverage of printed text w metres wide, centred at x, y."""
    font = ImageFont.truetype(FONT, 120)
    box = font.getbbox(text)
    im = Image.new('L', (box[2] - box[0] + 8, box[3] - box[1] + 8))
    ImageDraw.Draw(im).text((4 - box[0], 4 - box[1]), text, 255, font)
    a = np.asarray(im, np.float32) / 255
    s = a.shape[1] / w
    # Seen from the front, the wearer's left is on the viewer's right.
    u = ((p[:, 0] - x) * (1 if back else -1)) * s + a.shape[1] / 2
    v = (y - p[:, 1]) * s + a.shape[0] / 2
    on = (u > 0) & (v > 0) & (u < a.shape[1] - 1) & (v < a.shape[0] - 1) & ((p[:, 2] > 0) == back)
    r = np.zeros(len(p), np.float32)
    r[on] = a[v[on].astype(int), u[on].astype(int)]
    return r


def plain(m, p, rgb, rr, dyed=0.0, bump=None, grain=0.06):
    n = len(p)
    v = np.broadcast_to(np.asarray(rgb, np.float32), (n, 3)) * (1 - grain + 2 * grain * fbm(p, 90, 3, seed + 95))[:, None]
    finish(m, p, v.astype(np.float32), np.full(n, 1 - dyed, np.float32), (0 if bump is None else bump) + (fbm(p, 700, 2, 6) - 0.5) * 0.0002, np.full(n, rr, np.float32))


for i, k in enumerate(names):
    m = part == i
    if not m.any():
        continue
    p = P[m]
    if k == 'head':
        skin(m, p, True); gore(m, p); bleed(m, p, False)
    elif k in ('skin', 'hands'):
        skin(m, p, False); gore(m, p); bleed(m, p, False)
    elif k in ('top', 'bottom'):
        cloth(m, p, b[k], k == 'bottom'); bleed(m, p, True)
    elif k == 'collar':
        rib = 0.0005 * np.sin(p[:, 0] * 2 * np.pi / 0.0021)
        n = len(p)
        v = np.ones((n, 3), np.float32) * (0.84 + 0.2 * weave(p))[:, None]
        if name == 'guard':
            v = v * lin(0x565c3e)
        finish(m, p, v, np.full(n, 1.0 if name == 'guard' else 0.0, np.float32), (weave(p) - 0.5) * 0.0004, np.full(n, 0.88, np.float32)); bleed(m, p, True)
    elif k in ('upper', 'lower'):
        s = 1 if k == 'upper' else -1
        root = (p[:, 1] - mouth['lips']) * s
        gumline = 0.0030 + 0.0050 * b['gape'] + (0.0052 if k == 'upper' else 0.0064)
        gum = step(gumline - 0.0016, gumline + 0.0010, root + 0.0014 * (value(p, 500, 3) - 0.5))
        tongue = (k == 'lower') & (np.hypot(p[:, 0], (p[:, 2] + 0.078) * 0.8) < 0.0185)
        v = mix(np.broadcast_to(lin(0xa08a58), (len(p), 3)), lin(0x4f3a1c), step(0.40, 0.75, fbm(p, 330, 3, seed + 97)))
        v = mix(v, lin(0x3a0d10), np.maximum(gum, tongue.astype(np.float32)))
        v = mix(v, DRIED, step(0.50, 0.64, fbm(p, 160, 3, seed + 98)) * 0.8)
        v = v * (0.30 + 0.70 * step(0.05, 0.75, ao[m]))[:, None] * step(-0.068, -0.092, p[:, 2])[:, None]
        color[m], dye[m], rough[m] = v, 0, 0.26
    elif k == 'shoes':
        if b['shoes'] is None:
            skin(m, p, False)
            color[m] = mix(color[m], lin(0x2c241c), step(0.36, 0.62, fbm(p, 30, 4, 7)) * step(0.10, 0.02, p[:, 1]) * 0.85)
            bleed(m, p, False)
        else:
            y, z = p[:, 1], p[:, 2]
            sole = step(0.0265, 0.0245, y)
            hide = {'sneaker': 0x4a4c50, 'dress': 0x1c1512, 'boot': 0x2a211a, 'clog': 0x7b8488}[b['shoes']]
            v = np.broadcast_to(lin(hide), (len(p), 3)) * (0.75 + 0.5 * fbm(p, 60, 4, 11))[:, None]
            tread = 0.0014 * np.sign(np.sin(z * 2 * np.pi / 0.011)) * sole
            lx = np.abs(p[:, 0]) - 0.101
            lace = 0
            if b['shoes'] in ('sneaker', 'boot'):
                run = (z > -0.10) & (z < (-0.020 if b['shoes'] == 'sneaker' else 0.0)) & (np.abs(lx) < 0.021) & (y > 0.07)
                bars = step(0.35, 0.65, np.sin((z - y * 0.8 + np.abs(lx) * 0.6) * 2 * np.pi / 0.014) * 0.5 + 0.5) * run
                v = mix(v, lin(0xa09a8a if b['shoes'] == 'sneaker' else 0x3f3324), bars * 0.9)
                lace = 0.0018 * bars
            if b['shoes'] == 'sneaker':
                stripe = step(0.004, 0.003, np.abs((z + 0.01) + 0.7 * (y - 0.055)) % 0.018 - 0.0045) * (np.abs(lx) > 0.022) * (np.abs(z + 0.012) < 0.030) * (y > 0.035) * (y < 0.085)
                v = mix(v, lin(0xb8b3a6), stripe * 0.9)
                toe = step(-0.135, -0.150, z)
                v = mix(v, lin(0x9c978a), toe * 0.8)
            v = mix(v, lin(0xaaa494 if b['shoes'] in ('sneaker', 'clog') else 0x15110e), sole)
            finish(m, p, v.astype(np.float32), np.ones(len(p), np.float32), tread + lace, np.full(len(p), 0.42 if b['shoes'] in ('dress', 'boot') else 0.75, np.float32))
            bleed(m, p, True)
    elif k == 'armour':
        y, z = p[:, 1], p[:, 2]
        rows = np.where((y < 1.20) & (y > 1.05), np.abs((y - 1.06) % 0.036 - 0.018), 9)
        bump = 0.0016 * step(0.0125, 0.0105, rows) + (weave(p, 0.6) - 0.5) * 0.0007
        base = lin(0x5a5a42) if name == 'guard' else lin(0x2a2d31)
        v = np.broadcast_to(base, (len(p), 3)) * (0.75 + 0.5 * weave(p, 0.6))[:, None]
        if name != 'guard':
            for text, back, yy, w in (('POLICE', False, 1.340, 0.105), ('AUSTIN', True, 1.335, 0.130), ('POLICE', True, 1.280, 0.210)):
                v = mix(v, lin(0xc8c8c0), stamp(text, p, 0, yy, w, back) * step(0.70, 0.55, fbm(p, 160, 3, 12)))
        finish(m, p, v.astype(np.float32), np.ones(len(p), np.float32), bump, np.full(len(p), 0.86, np.float32))
        bleed(m, p, True)
    elif k == 'hivis':
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        n = len(p)
        v = np.ones((n, 3), np.float32) * (0.86 + 0.2 * weave(p, 0.5))[:, None]
        absolute = np.zeros(n, np.float32)
        for d, h in ((np.abs(y - 1.030), 0.026), (np.abs(np.abs(x) - 0.098) + 9 * (y < 1.030), 0.024)):
            t = step(h + 0.001, h - 0.001, d)
            v, d_ = over(v, 1 - absolute, lin(0xb4b8b8) * (0.8 + 0.3 * (np.sin((x + y) * 2 * np.pi / 0.004) > 0))[:, None], t)
            absolute = 1 - d_
        finish(m, p, v, absolute, (weave(p, 0.5) - 0.5) * 0.0006, np.full(n, 0.7, np.float32) - 0.4 * absolute)
        bleed(m, p, True)
    elif k == 'belt':
        plain(m, p, lin(0x16130f), 0.40)
        buckle = (np.abs(p[:, 0]) < 0.031) & (np.abs(p[:, 1] - 0.945) < 0.022) & (p[:, 2] < -0.134)
        color[m] = mix(color[m], lin(0x9a8f70), buckle.astype(np.float32))
        rough[m] = np.where(buckle, 0.25, rough[m])
    elif k == 'hardhat':
        x, y, z = p[:, 0], p[:, 1], p[:, 2]
        scratch = step(0.90, 0.97, ridge(p * (1, 3, 1), 60, 2, 14))
        v = np.ones((len(p), 3), np.float32) * 0.92
        v = mix(v, np.array([0.45, 0.42, 0.38], np.float32), scratch * 0.7)
        finish(m, p, v, np.zeros(len(p), np.float32), -0.0004 * scratch, np.full(len(p), 0.30, np.float32) + 0.3 * scratch)
        bleed(m, p, True)
    elif k == 'helmet':
        strap = p[:, 1] < 1.632
        cover = fbm(np.round(p / 0.006) * 0.006, 13, 3, 101)
        v = mix(np.broadcast_to(lin(0x6a6648), (len(p), 3)), lin(0x474b32), (cover > 0.5).astype(np.float32))
        v = mix(v, lin(0x2c2a1e), strap.astype(np.float32))
        finish(m, p, v.astype(np.float32), np.ones(len(p), np.float32), (weave(p, 0.6) - 0.5) * 0.0007, np.full(len(p), 0.85, np.float32))
        bleed(m, p, True)
    elif k == 'tie':
        band = 0.5 + 0.5 * np.sign(np.sin((p[:, 0] + p[:, 1]) * 2 * np.pi / 0.022))
        v = mix(np.broadcast_to(lin(0x5c1a1e), (len(p), 3)), lin(0x20263a), band.astype(np.float32))
        if name == 'trooper':
            v = np.broadcast_to(lin(0x1d4a8c), (len(p), 3))
        finish(m, p, v.astype(np.float32), np.ones(len(p), np.float32), (weave(p) - 0.5) * 0.0002, np.full(len(p), 0.5, np.float32))
        bleed(m, p, True)
    elif k == 'hat':
        # Woven straw, sweat-dark at the band.
        a_ = np.arctan2(p[:, 0], p[:, 2])
        r_h = np.hypot(p[:, 0], p[:, 2])
        straw = 0.5 + 0.25 * np.sin(a_ * 260) + 0.25 * np.sin((r_h + p[:, 1]) * 2 * np.pi / 0.0026)
        v = mix(np.broadcast_to(lin(0xc9b78a), (len(p), 3)), lin(0x8e7a4d), straw * 0.7)
        ribbon = (np.abs(p[:, 1] - 1.7175) < 0.0085) & (np.abs(r_h - 0.092) < 0.030) & (np.hypot(p[:, 0] / 0.0815, p[:, 2] / 0.1035) > 0.985) & (np.hypot(p[:, 0] / 0.0815, p[:, 2] / 0.1035) < 1.06)
        v = mix(v, lin(0x2a2320), ribbon.astype(np.float32))
        finish(m, p, v.astype(np.float32), np.ones(len(p), np.float32), 0.0005 * straw, np.full(len(p), 0.8, np.float32))
        bleed(m, p, True)
    elif k == 'badge':
        plain(m, p, lin(0xc4c8c8), 0.22)
        x, y = p[:, 0] - 0.07, p[:, 1] - 1.225
        color[m] = mix(color[m], lin(0x274a63), step(0.012, 0.014, y))
        color[m] = mix(color[m], lin(0x6b5546), (np.hypot((x + 0.008) * 1.2, y + 0.002) < 0.008).astype(np.float32))
        bleed(m, p, True)

# ---- Hair strip: strands from root (bottom) to tip (top). ----
rows = int(SIZE * float(game['hair']))
u = np.arange(SIZE) / SIZE
v = np.arange(rows)[:, None] / rows
q = np.stack(np.broadcast_arrays(u[None] * 1.0, v * 0.010, 0 * v), -1).reshape(-1, 3)
strand = (0.6 * value(q, 700, 3) + 0.4 * value(q, 1700, 4)).reshape(rows, SIZE)
clump = value(q, 120, 5).reshape(rows, SIZE)
shade = (0.30 + 0.95 * strand) * (0.6 + 0.6 * clump) * (0.42 + 0.58 * step(0.0, 0.5, v))
color[SIZE - rows:] = shade[..., None]
dye[SIZE - rows:] = 1
rough[SIZE - rows:] = 0.42 + 0.3 * strand
height[SIZE - rows:] = strand * 0.0012
normal[SIZE - rows:] = (0.5, 0.5, 1)
# ---- The eyes' square, drawn straight on ----
r_ = int(EYE[2] * SIZE)
cu, cv = int(EYE[0] * SIZE), int(EYE[1] * SIZE)
gy_, gx_ = np.mgrid[-r_ - 2:r_ + 3, -r_ - 2:r_ + 3] / r_ * 0.0135
p = np.stack([gx_.ravel(), gy_.ravel(), 0 * gx_.ravel()], 1).astype(np.float32)
d, a = np.hypot(p[:, 0], p[:, 1]), np.arctan2(p[:, 1], p[:, 0])
veins = step(0.82, 0.97, ridge(p, 420, 3, seed + 96)) * step(0.0056, 0.0100, d)
v = mix(np.broadcast_to(lin(0x8f8468), (len(p), 3)), lin(0x5e1a14), veins * 0.8)
v = mix(v, lin(0x5c3426), step(0.0068, 0.0110, d) * 0.7)
# A clouded iris: pale, ringed dark, the pupil half lost in the milk.
iris = mix(np.broadcast_to(lin(0x8c9997), (len(p), 3)), lin(0x5a6a6a), value(np.stack([np.cos(a) * 3, np.sin(a) * 3, 0 * d], 1), 4.0, 4))
iris = mix(iris, lin(0x1c2222), step(0.0046, 0.0060, d))
v = mix(v, iris, step(0.0064, 0.0058, d))
v = mix(v, lin(0x0c0f10), step(0.0030, 0.0018, d) * (0.88 if seed % 3 else 0.50))
# The upper lid shades the ball.
v = v * (0.40 + 0.60 * step(0.0062, -0.004, p[:, 1]))[:, None]
square = np.s_[cv - r_ - 2:cv + r_ + 3, cu - r_ - 2:cu + r_ + 3]
color[square] = v.reshape(gx_.shape + (3,))
dye[square] = 0
rough[square] = 0.14
height[square] = 0
filled = baked.copy()
filled[SIZE - rows:] = True

# ---- Relief into the tangent normals ----
# Metres a texel spans, from the baked positions either side.
gx = np.linalg.norm(np.roll(P, -1, 1) - np.roll(P, 1, 1), axis=-1) / 2
gy = np.linalg.norm(np.roll(P, -1, 0) - np.roll(P, 1, 0), axis=-1) / 2
gx[SIZE - rows:] = gy[SIZE - rows:] = 0.0006
same = lambda a, k: (np.roll(part, 1, a) == part) & (np.roll(part, -1, a) == part) & (k < 0.004) & (k > 1e-5)
dx = np.where(same(1, gx) | (np.arange(SIZE)[:, None] >= SIZE - rows), (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * np.maximum(gx, 1e-5)), 0)
dy = np.where(same(0, gy), (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * np.maximum(gy, 1e-5)), 0)
nm = normal * 2 - 1
nm[~filled] = (0, 0, 1)
nm[..., 0] -= np.clip(dx, -1.2, 1.2)
nm[..., 1] -= np.clip(dy, -1.2, 1.2)
nm /= np.linalg.norm(nm, axis=-1, keepdims=True) + 1e-9


def bleed_out(a, mask):
    """Fill the gaps from their nearest neighbours, through a pyramid, so
    neither mipmaps nor a phone's coarser mesh ever show the space between."""
    w = mask.astype(np.float32)
    levels = [(a * w[..., None], w)]
    while levels[-1][1].shape[0] > 1:
        c, k = levels[-1]
        n = k.shape[0] // 2
        levels.append((c.reshape(n, 2, n, 2, -1).mean((1, 3)), k.reshape(n, 2, n, 2).mean((1, 3))))
    full = levels[-1][0] / np.maximum(levels[-1][1], 1e-9)[..., None]
    for c, k in reversed(levels[:-1]):
        up = full.repeat(2, 0).repeat(2, 1)
        known = np.minimum(1, k * 4)[..., None] if k is not levels[0][1] else k[..., None]
        full = np.where(k[..., None] > 0, c / np.maximum(k, 1e-9)[..., None], up) * known + up * (1 - known)
    return full


srgb = lambda c: np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
rgba = bleed_out(np.dstack([srgb(np.clip(color, 0, 1)), dye]).astype(np.float32), filled)
nrm = bleed_out(np.dstack([nm * 0.5 + 0.5, np.clip(rough, 0.05, 1)]).astype(np.float32), filled)
# glTF-style: the first row is the top of the sheet.
# Relief at half the size: folds are broad, and the fine grain is in the colour.
half = nrm.reshape(SIZE // 2, 2, SIZE // 2, 2, 4).mean((1, 3))
n3 = half[..., :3] * 2 - 1
half[..., :3] = n3 / (np.linalg.norm(n3, axis=-1, keepdims=True) + 1e-9) * 0.5 + 0.5
for a, k in ((rgba, 'color'), (half, 'normal')):
    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}_{k}.png')
print('BUILT', name, 'painted', round(float(filled.mean()), 3))
