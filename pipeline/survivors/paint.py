"""Paint the clothes of the living: python3 paint.py <raw dir> <out dir>

Everything is painted pale and dyed in the game, a dye to each part, so one
sheet dresses everyone. Only the armband and the patch on the pack keep a colour
of their own. Writes color.png, normal.png and, for pack.mjs, the meshes as
plain arrays under arrays/.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import numpy as np
from PIL import Image

import anatomy as A
from noise import fbm, step, value
from people import TOPS

raw, out = sys.argv[1:3]
SMALL = int(os.environ.get('NORMAL', 512))
os.makedirs(out, exist_ok=True)
where, info = np.load(f'{raw}/where.npy'), np.load(f'{raw}/info.npy').astype(np.float32)
normal = np.load(f'{raw}/normal.npy').astype(np.float32)
plan = [str(x) for x in np.load(f'{raw}/parts.npz')['plan']]
SIZE = where.shape[0]
baked = where[..., 0] > 0.5
part = np.where(baked, np.round(info[..., 1] * 32).astype(int) - 1, -1)
P, ao = where - 2.0, np.clip(info[..., 0], 0, 1)
color, height = np.zeros((SIZE, SIZE, 3), np.float32), np.zeros((SIZE, SIZE), np.float32)

lin = lambda h: np.array([(c / 12.92 if c < 0.04045 else ((c + 0.055) / 1.055) ** 2.4) for c in ((h >> s & 255) / 255 for s in (16, 8, 0))], np.float32)
mix = lambda a, b, t: a + (b - a) * np.asarray(t, np.float32)[:, None]
TEAM = lin(0x28CCB9)


def line(d, w):
    """A stitched seam: a groove with a raised thread either side."""
    return -np.exp(-(d / w) ** 2) + 0.5 * np.exp(-((np.abs(d) - 2.2 * w) / (0.8 * w)) ** 2)


def edge_of(dx, dy, w, h):
    return np.minimum(w - np.abs(dx), h - np.abs(dy))


def arm(b, p):
    side = np.where(p[:, 0] < 0, -1.0, 1.0)
    j = A.joints(b)
    S, E = np.array(j['shoulder']), np.array(j['elbow'])
    d = A.swing() @ ((E - S) / np.linalg.norm(E - S))
    q = p * np.stack([side, np.ones_like(side), np.ones_like(side)], 1) - S
    t = q @ d
    return t, np.linalg.norm(q - t[:, None] * d, axis=1)


def cheeks(p):
    """The sides of the face, from the jaw to the temples: 1 there."""
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]
    return step(0.020, 0.040, x) * step(1.490, 1.525, y) * step(1.725, 1.690, y) * step(0.020, -0.005, z)


def finish(m, p, v, bump, seed, wear=1.0):
    """Shade in the folds, dust low down, sun on the shoulders."""
    v = v * (0.34 + 0.66 * step(0.08, 0.92, ao[m]))[:, None]
    dust = step(0.44, 0.74, fbm(p, 9, 4, seed + 90)) * (0.25 + 0.75 * step(0.50, 0.05, p[:, 1]))
    v = mix(v, v * (0.80, 0.74, 0.66), dust * 0.8 * wear)
    color[m] = np.clip(v, 0, 1)
    height[m] = bump


for i, name in enumerate(plan):
    m = part == i
    if not m.any():
        continue
    k, group = name.split('_')
    p = P[m]
    x, y, z = p.T
    n, front = len(p), z < 0
    seed = 7 * i + 3
    weave = fbm(p, 1500, 1, 3)
    grey = 0.84 + 0.10 * fbm(p, 16, 3, seed) + 0.12 * (weave - 0.5)
    v = np.repeat(grey[:, None], 3, 1)
    bump = (weave - 0.5) * 0.0004
    if k in ('head', 'forearms'):
        pores = fbm(p, 620, 2, seed)
        v = np.repeat((0.90 + 0.10 * (pores - 0.5) + 0.10 * (fbm(p, 60, 3, seed) - 0.5))[:, None], 3, 1)
        bump = (pores - 0.5) * 0.0002 + (fbm(p, 200, 3, seed) - 0.5) * 0.0003
        # The sculpt was made gaunt and its cheeks have since been filled out
        # (`fuller`): the shade baked into the hollows would read as bruises.
        full = cheeks(p) if k == 'head' else 0
        dark = step(0.05, 0.85, ao[m])
        v = v * (0.45 + 0.55 * (dark + (1 - dark) * 0.92 * full))[:, None]
        color[m], height[m] = v, bump
        continue
    if k == 'bottom':
        lx = np.abs(x) - 0.101
        seam = np.where(lx > 0.02, np.abs(z - 0.004), np.where((lx < -0.015) & (y < 0.80), np.abs(z - 0.004), 9))
        bump = bump + 0.0011 * line(seam, 0.0022)
        # A cargo pocket on the thigh, knees worn pale.
        edge = edge_of(z - 0.004, y - 0.640, 0.070, 0.082)
        on = (lx > 0.012) & (edge > -0.004)
        flap = edge_of(z - 0.004, y - 0.700, 0.074, 0.022)
        bump = bump + np.where(on, 0.0026 * (edge > 0) + 0.0012 * line(edge - 0.004, 0.0018), 0) + np.where((lx > 0.012) & (flap > 0), 0.0016, 0)
        v = v * (1 - 0.30 * np.where(on, np.exp(-(edge / 0.0035) ** 2), 0))[:, None]
        v = v * (1 - 0.35 * np.where((lx > 0.012) & (flap > -0.006), np.exp(-(flap / 0.0030) ** 2), 0))[:, None]
        worn = step(0.04, 0.10, -z) * step(0.36, 0.46, y) * step(0.62, 0.52, y)
        v = v * (1 + 0.20 * worn * fbm(p, 40, 3, seed))[:, None]
        patch = edge_of(x - 0.101, y - 0.480, 0.052, 0.075)
        bump = bump + np.where(front & (patch > -0.004), 0.0014 * (patch > 0) + 0.0010 * line(patch - 0.004, 0.0018), 0)
        pocket = np.abs((y - 0.880) + 0.55 * (np.abs(x) - 0.115))
        bump = bump + 0.0012 * np.where(front & (x > 0.075) & (y > 0.83), line(pocket, 0.002), 0)
    elif k == 'boots':
        lx = np.abs(x) - 0.101
        sole = step(0.0265, 0.0245, y)
        v = v * (0.72 + 0.5 * fbm(p, 60, 4, 11))[:, None]
        run = (z > -0.10) & (z < 0.0) & (np.abs(lx) < 0.021) & (y > 0.07)
        bars = step(0.35, 0.65, np.sin((z - y * 0.8 + np.abs(lx) * 0.6) * 2 * np.pi / 0.014) * 0.5 + 0.5) * run
        v = v * (1 + 0.9 * bars)[:, None] * (1 - 0.72 * sole)[:, None]
        bump = bump + 0.0018 * bars + 0.0014 * np.sign(np.sin(z * 2 * np.pi / 0.011)) * sole
    elif k == 'top':
        b = TOPS[group]
        t, perp = arm(b, p)
        sleeve = (t > 0.03) & (perp < 0.17) & (np.abs(x) > b['shoulder'] * 0.85)
        bump = bump + 0.0010 * line(np.where(sleeve | (np.abs(x) < 0.09), 9, np.abs(z - 0.008)), 0.0022)
        bump = bump + 0.0010 * line(np.where(y > 1.36, np.abs(z - 0.020), 9), 0.0022)
        bump = bump + 0.0011 * line(np.where((np.abs(x) > 0.10) & (y > 1.18), np.abs(t - 0.030), 9), 0.0022)
        bump = bump + 0.0011 * np.where(sleeve, line(t - b['sleeve'] + 0.030, 0.002), line(y - b['hem'] - 0.026, 0.002))
        if group == 'jacket':
            zipped = np.where(front, np.abs(x - 0.004), 9)
            bump = bump + 0.0016 * line(np.abs(zipped - 0.022), 0.0018) + 0.0014 * (zipped < 0.022)
            v = v * (1 - 0.32 * np.exp(-((zipped - 0.022) / 0.0035) ** 2))[:, None]
            for s in (1, -1):
                for cy, w, h in ((1.255, 0.056, 0.062), (0.935, 0.066, 0.070)):
                    edge = edge_of(x - s * 0.092, y - cy, w, h)
                    flap = edge_of(x - s * 0.092, y - cy - h + 0.012, w + 0.003, 0.022)
                    bump = bump + np.where(front & (edge > -0.004), 0.0024 * (edge > 0) + 0.0010 * line(edge - 0.004, 0.0018), 0) + np.where(front & (flap > 0), 0.0018, 0)
                    v = v * (1 - 0.34 * np.where(front & (edge > -0.008), np.exp(-(edge / 0.0032) ** 2), 0))[:, None]
                    v = v * (1 - 0.34 * np.where(front & (flap > -0.008), np.exp(-(flap / 0.0030) ** 2), 0))[:, None]
        if group == 'hoodie':
            v = v * (0.97 + 0.06 * np.sin((x * 0.9 + z) * 2 * np.pi / 0.0032))[:, None]
            rib = np.where(sleeve, t > b['sleeve'] - 0.062, y < b['hem'] + 0.060)
            bump = bump + np.where(rib, 0.0011 * np.sin((np.where(sleeve, z * 1.4 + perp, x + z)) * 2 * np.pi / 0.0070), 0)
            v = v * (1 - 0.10 * rib)[:, None]
            pouch = np.abs((np.abs(x) - 0.105) - 0.55 * (1.00 - y))
            bump = bump + 0.0012 * np.where(front & (y > 0.94) & (y < 1.06) & (np.abs(x) > 0.04), line(pouch, 0.002), 0)
        if group == 'shirt':
            # Checked flannel: the bands follow the sleeve down the arm.
            along, across = np.where(sleeve, t, y), np.where(sleeve, np.arctan2(z, 0.05) * 0.055, np.where(np.abs(x) > 0.12, z, x))
            band = lambda a: 0.5 * (np.abs((a / 0.052) % 1 - 0.5) < 0.25) + 0.16 * (np.abs((a / 0.052) % 1 - 0.02) < 0.035)
            check = band(along) + band(across)
            v = v * (1.06 - 0.62 * check)[:, None]
            v = mix(v, (0.95, 0.93, 0.86), 0.34 * (np.abs((along / 0.052 + 0.5) % 1 - 0.5) < 0.030) + 0.34 * (np.abs((across / 0.052 + 0.5) % 1 - 0.5) < 0.030))
            placket = np.where(front, np.abs(np.abs(x - 0.004) - 0.015), 9)
            bump = bump + 0.0012 * line(placket, 0.0016)
            button = step(0.0064, 0.0052, np.hypot(x - 0.004, (y - 1.415 + 0.044) % 0.088 - 0.044)) * front
            v = mix(v, (0.9, 0.88, 0.8), button * 0.9)
            for s in (1, -1):
                edge = edge_of(x - s * 0.074, y - 1.245, 0.046, 0.052)
                bump = bump + np.where(front & (edge > -0.004), 0.0014 * (edge > 0) + 0.0010 * line(edge - 0.003, 0.0015), 0)
        # The team's band, round the upper left arm.
        c = 0.150 if group == 'shirt' else 0.165
        band = step(0.0265, 0.0250, np.abs(t - c)) * sleeve * (x < 0)
        v = mix(v, TEAM * (0.86 + 0.2 * weave)[:, None], band)
        bump = bump + 0.0022 * band
        v = v * (1 - 0.35 * np.where(sleeve & (x < 0), np.exp(-((np.abs(t - c) - 0.0275) / 0.0025) ** 2), 0))[:, None]
    elif k == 'collar':
        bump = bump + 0.0004 * np.sin(x * 2 * np.pi / 0.0030)
    elif k in ('armour', 'straps'):
        bump = (fbm(p, 900, 1, 3) - 0.5) * 0.0007
        if k == 'armour':
            rows = np.where((y < 1.20) & (y > 1.05), np.abs((y - 1.06) % 0.036 - 0.018), 9)
            bump = bump + 0.0016 * step(0.0125, 0.0105, rows)
            v = v * (1 - 0.14 * step(0.0125, 0.0105, rows))[:, None]
        else:
            v = v * (0.92 + 0.12 * np.sin(y * 2 * np.pi / 0.0045))[:, None]
    elif k == 'pack':
        bump = bump + 0.0011 * line(np.abs(np.abs(x) - 0.112), 0.002) * (z > 0.20) + 0.0011 * line(y - 1.318, 0.002)
        zipped = np.where((z > 0.285) & (np.abs(x) < 0.09), np.abs(y - 1.135), 9)
        v = v * (1 - 0.45 * step(0.0050, 0.0035, zipped))[:, None]
        roll = step(0.990, 0.982, y)
        v = v * (1 - 0.28 * roll)[:, None]
        turn = np.arctan2(y - 0.925, z - 0.200) * 0.056 + np.hypot(y - 0.925, z - 0.2)
        bump = bump + 0.0006 * np.sin(turn * 2 * np.pi / 0.020) * roll
        badge = step(0.0, 0.0015, edge_of(x, y - 1.232, 0.040, 0.026)) * (z > 0.20)
        v = mix(v, TEAM * (0.9 + 0.2 * weave)[:, None], badge)
        bump = bump + 0.0014 * badge
    elif k == 'cap':
        a = np.arctan2(x, z + 0.002)
        panels = np.abs((a / (np.pi / 3) + 0.5) % 1 - 0.5) * 0.09
        bump = bump + 0.0010 * line(np.where(y > 1.70, panels, 9), 0.0016)
        rows = np.hypot(x / 0.079, (z + 0.080) / 0.100)
        bump = bump + 0.0005 * np.sin(rows * 60) * (z < -0.115)
    elif k == 'beanie':
        rib = np.arctan2(x, z) * 0.092
        wave = np.sin(rib * 2 * np.pi / 0.0062)
        bump = bump + 0.0015 * wave
        v = v * (0.92 + 0.10 * wave)[:, None]
    elif k == 'tail':
        strand = 0.6 * value(np.stack([x, y * 0.05, z], 1), 900, 3) + 0.4 * value(np.stack([x, y * 0.1, z], 1), 420, 4)
        v = np.repeat((0.45 + 0.75 * strand)[:, None], 3, 1)
        bump = 0.0012 * strand
    finish(m, p, v.astype(np.float32), bump, seed)

# ---- Relief into the tangent normals ----
gx = np.linalg.norm(np.roll(P, -1, 1) - np.roll(P, 1, 1), axis=-1) / 2
gy = np.linalg.norm(np.roll(P, -1, 0) - np.roll(P, 1, 0), axis=-1) / 2
same = lambda a, k: (np.roll(part, 1, a) == part) & (np.roll(part, -1, a) == part) & (k < 0.006) & (k > 1e-5)
dx = np.where(same(1, gx), (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * np.maximum(gx, 1e-5)), 0)
dy = np.where(same(0, gy), (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * np.maximum(gy, 1e-5)), 0)
nm = normal * 2 - 1
nm[~baked] = (0, 0, 1)
nm[..., 0] -= np.clip(dx, -1.2, 1.2)
nm[..., 1] -= np.clip(dy, -1.2, 1.2)
nm /= np.linalg.norm(nm, axis=-1, keepdims=True) + 1e-9
# The gaunt sculpt's relief does not fit the fuller head, and showed at the seam
# behind the ear. The photograph has what the face needs.
nm[part == plan.index('head_head')] = (0, 0, 1)


def spread(a, mask):
    """Fill the gaps from their neighbours, so no mipmap shows them."""
    w = mask.astype(np.float32)
    levels = [(a * w[..., None], w)]
    while levels[-1][1].shape[0] > 1:
        c, k = levels[-1]
        n = k.shape[0] // 2
        levels.append((c.reshape(n, 2, n, 2, -1).mean((1, 3)), k.reshape(n, 2, n, 2).mean((1, 3))))
    full = levels[-1][0] / np.maximum(levels[-1][1], 1e-9)[..., None]
    for c, k in reversed(levels[:-1]):
        up = full.repeat(2, 0).repeat(2, 1)
        full = np.where(k[..., None] > 0, c / np.maximum(k, 1e-9)[..., None], up)
    return full


def shrink(a, size):
    n = a.shape[0] // size
    return a.reshape(size, n, size, n, -1).mean((1, 3))


srgb = lambda c: np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-6) ** (1 / 2.4) - 0.055)
rgb = srgb(np.clip(spread(color, baked), 0, 1))
n3 = shrink(spread(nm, baked), SMALL)
n3 = n3 / (np.linalg.norm(n3, axis=-1, keepdims=True) + 1e-9) * 0.5 + 0.5
for a, k in ((rgb, 'color'), (n3, 'normal')):
    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + 0.5).astype(np.uint8), 'RGB').save(f'{out}/{k}.png')
print('painted', round(float(baked.mean()), 3))

# ---- The meshes, as plain arrays ----
to = f'{out}/arrays'
os.makedirs(to, exist_ok=True)
data, index = dict(np.load(f'{raw}/parts.npz')), {}


def bones_of(w):
    """The four strongest bones of each corner, their shares adding up to 255."""
    order = np.argsort(-w, axis=1)[:, :4]
    top = np.take_along_axis(w, order, 1)
    top /= top.sum(1, keepdims=True)
    q = np.round(top * 255).astype(int)
    q[:, 0] += 255 - q.sum(1)
    return np.where(q > 0, order, 0).astype(np.uint8), q.astype(np.uint8)


def lifted(pos, nor, cloth, face):
    """Webbing lies on the cloth, not in it: its outer side clears it by 9 mm."""
    out = pos.copy()
    for i, p in enumerate(pos):
        d = np.linalg.norm(cloth - p, axis=1)
        near = np.argsort(d)[:6]
        w = 1 / (d[near] + 0.004)
        n = (face[near] * w[:, None]).sum(0)
        n /= np.linalg.norm(n) + 1e-9
        high = ((p - cloth[near]) @ n * w).sum() / w.sum()
        want = 0.009 if nor[i] @ n > 0.1 else 0.001
        if d[near[0]] < 0.05 and high < want:
            out[i] = p + n * min(want - high, 0.03)
    return out


def plug():
    """The sculpted nose stands clear of the face at its sides, and light came
    through under the bridge: a small wall on either side closes it."""
    wall = np.array([(0.0025, 1.634, -0.1110), (0.0045, 1.619, -0.1170), (0.0070, 1.605, -0.1210), (0.0110, 1.634, -0.0980), (0.0125, 1.619, -0.0955), (0.0140, 1.605, -0.0960)])
    points = np.concatenate([wall, wall * (-1, 1, 1)])
    base, n = data['head_head_pos'], len(data['head_head_pos'])
    like = np.argmin(np.linalg.norm(base - (0, 1.665, -0.11), axis=1))
    quads = [t for i in (0, 1) for t in ((i, i + 3, i + 1), (i + 1, i + 3, i + 4))]
    idx = [t for t in quads] + [(a + 6, c + 6, b + 6) for a, b, c in quads]
    more = {'pos': points, 'nor': points * (1, 0, 0) / np.abs(points[:, :1]), 'uv': data['head_head_uv'][[like] * 12], 'w': data['head_head_w'][[like] * 12]}
    for k, a in more.items():
        data['head_head_' + k] = np.concatenate([data['head_head_' + k], a])
    shape = data['head_head_idx'].shape
    data['head_head_idx'] = np.concatenate([data['head_head_idx'].reshape(-1, 3), np.array(idx) + n]).reshape((-1,) + shape[1:])
    data['heads'] = np.concatenate([data['heads'], np.repeat(points[None], len(data['heads']), 0)], 1)
    for k, v in (('hairy', 0), ('seen', 1)):
        rows = data[k].reshape(len(data['heads']), -1)
        data[k] = np.concatenate([rows, np.full((len(rows), 12), v, rows.dtype)], 1)


def ears():
    """The sculpt's ears are stubs. A rim, a hollow and a lobe on either side,
    set on each of the six heads where that one ends."""
    n = 8
    a = np.arange(n) * 2 * np.pi / n
    c, s = np.cos(a), np.sin(a)
    rings = []
    for size, out in ((0.9, lambda c: 0 * c - 0.008), (1.0, lambda c: 0.005 + 0.007 * c), (0.68, lambda c: 0.0045 + 0.006 * c), (0.34, lambda c: 0 * c + 0.0005)):
        y = 0.0315 * s * size
        z = 0.0175 * c * size * (1 + 0.28 * s) + 0.16 * y
        rings.append(np.stack([out(c), y, z], 1))
    # Each colour is one spot of the sheet, so a corner has one or the other: the
    # hollow has its own.
    rings = rings[:3] + [rings[2], rings[3]]
    one = np.concatenate(rings)
    tri = [t for r in (0, 1, 3) for i in range(n) for j in [(i + 1) % n] for t in ((r * n + i, r * n + j, r * n + n + i), (r * n + j, r * n + n + j, r * n + n + i))]
    tri += [(4 * n, 4 * n + i, 4 * n + i + 1) for i in range(1, n - 1)]
    tri = np.array(tri)
    shade = np.array(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)))
    uv = data['head_head_uv']
    lit = shade[np.clip((uv[:, 1] * SIZE).astype(int), 0, SIZE - 1), np.clip((uv[:, 0] * SIZE).astype(int), 0, SIZE - 1)].mean(1)
    base = data['head_head_pos']
    skin = np.argmin(np.linalg.norm(base - (0.07, 1.60, -0.02), axis=1))
    deep = np.argmin(np.abs(lit - 0.74 * lit[skin]))
    pick = np.where(np.arange(5 * n) >= 3 * n, deep, skin)
    count = len(base)
    place = []
    for h in data['heads']:
        x, sides = np.abs(h[:, 0]), []
        edge = np.max(x[(np.abs(h[:, 1] - 1.62) < 0.02) & (np.abs(h[:, 2] - 0.008) < 0.016)])
        for side in (1, -1):
            sides.append((one + (edge, 1.617, 0.012)) * (side, 1, 1))
        place.append(np.concatenate(sides))
    # Wound to face out: the bottom of the hollow must look along +x.
    p, q, r = one[tri[-1]]
    out = np.cross(q - p, r - p)[0] > 0
    both = np.concatenate([tri if out else tri[:, ::-1], (tri[:, ::-1] if out else tri) + 5 * n])
    more = {'pos': place[0], 'nor': np.tile([1.0, 0, 0], (10 * n, 1)) * np.repeat([1, -1], 5 * n)[:, None], 'uv': uv[np.tile(pick, 2)], 'w': data['head_head_w'][np.full(10 * n, skin)]}
    for k, v in more.items():
        data['head_head_' + k] = np.concatenate([data['head_head_' + k], v])
    shape = data['head_head_idx'].shape
    data['head_head_idx'] = np.concatenate([data['head_head_idx'].reshape(-1, 3), both + count]).reshape((-1,) + shape[1:])
    data['heads'] = np.concatenate([data['heads'], np.stack(place)], 1)
    for k in ('hairy', 'seen'):
        rows = data[k].reshape(len(data['heads']), -1)
        data[k] = np.concatenate([rows, np.zeros((len(rows), 10 * n), rows.dtype)], 1)


def fuller(p):
    """A living cheek is not hollow, and a neck goes down inside its collar."""
    p = p.copy()
    x, y, z = np.abs(p[:, 0]), p[:, 1], p[:, 2]
    side = np.sign(p[:, 0])
    ks = np.arange(-0.105, 0.0, 0.01)
    row = lambda h: np.interp(z, ks, [max(x[(np.abs(y - h) < 0.012) & (np.abs(z - k) < 0.012)], default=0.03) for k in ks])
    bone, jaw = row(1.605), row(1.54)
    want = (jaw + (bone - jaw) * np.clip((y - 1.54) / 0.065, 0, 1)) * 0.975
    m = step(-0.099, -0.080, z) * step(0.005, -0.02, z) * step(1.525, 1.545, y) * step(1.615, 1.600, y) * step(0.4, 0.6, x / np.maximum(want, 0.01))
    p[:, 0] = side * np.where(want > x, x + (want - x) * m, x)
    # The bridge of the nose stood clear of the face behind it: no light through.
    ax = np.abs(p[:, 0])
    # Only at the front: the nape lies at the same height.
    under = (ax < 0.016) & (y > 1.594) & (y < 1.640) & (z > -0.114) & (z < -0.05)
    p[:, 2] = np.where(under, np.minimum(z, -0.119 + 1.65 * ax + 0.4 * np.maximum(0, y - 1.622)), z)
    lim = np.interp(y, [1.455, 1.48, 1.515], [0.056, 0.062, 0.076])
    p[:, 0] = np.where(y < 1.512, np.clip(p[:, 0], -lim, lim), p[:, 0])
    return p


plug()
ears()
# A bare forearm ended where the sleeve does: on a stretched arm there was air
# between them. Its cut end goes 7 cm further up inside.
arm_at = data['forearms_shirt_pos'].copy()
end = arm_at[:, 1] > 1.104
arm_at[end] += np.stack([-0.0086 * np.sign(arm_at[end, 0]), np.full(end.sum(), 0.07), np.zeros(end.sum())], 1)
data['forearms_shirt_pos'] = arm_at
for name in plan:
    group = name.split('_')[1]
    get = lambda k: data[f'{name}_{k}']
    joint, weight = bones_of(get('w'))
    for k, a in (('pos', (lifted(get('pos'), get('nor'), data[f'top_{group}_pos'], data[f'top_{group}_nor']) if name.startswith('straps') else get('pos')).astype(np.float32)), ('nor', get('nor').astype(np.float32)), ('uv', get('uv').astype(np.float32)), ('joint', joint), ('weight', weight), ('idx', get('idx').astype(np.uint32))):
        a.tofile(f'{to}/{name}.{k}')
    index[name] = dict(vertices=len(joint), shoulder=TOPS.get(group, TOPS['jacket'])['shoulder'])
np.stack([fuller(h) for h in data['heads']]).astype(np.float32).tofile(f'{to}/heads')
# The bake found the sides of the nose in its own shade: they too are the photograph's.
nose = (np.abs(data['heads'][..., 0]) < 0.022) & (data['heads'][..., 1] > 1.588) & (data['heads'][..., 1] < 1.642) & (data['heads'][..., 2] < -0.085)
# Nor may plain skin show between the lips, where the sculpt goes inward.
lips = (np.abs(data['heads'][..., 0]) < 0.034) & (data['heads'][..., 1] > 1.525) & (data['heads'][..., 1] < 1.585) & (data['heads'][..., 2] < -0.05)
seen = np.where((nose | lips).reshape(data['seen'].shape), 1, data['seen'])
for k, a in (('hairy', data['hairy']), ('seen', seen)):
    np.round(np.clip(a, 0, 1) * 255).astype(np.uint8).tofile(f'{to}/{k}')
json.dump(index, open(f'{to}/index.json', 'w'))
