"""Lay every piece out on two sheets and paint them.

ASSETS=<makehuman assets> python3 pipeline/survivors/sheets.py <dir with pieces.npz> [quick]

Cloth, gear and hair share one sheet, pale, for src/survivors.ts to dye; faces,
arms and eyes keep their own colours on another. Needs numpy and Pillow. Writes
color.png, skin.png, normal.png and raw/ for pack.mjs.
"""
import json
import os
import sys
from multiprocessing import get_context

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import numpy as np
from PIL import Image, ImageFilter

from noise import fbm, ridge, step, value
from people import SIX

out = sys.argv[1]
ASSETS = os.environ['ASSETS']
SIZE = 2048
FACE = (512, 768)
SKIN = (FACE[0] * 4, FACE[1] * 2)
data = np.load(f'{out}/pieces.npz')
pieces = []
for key in data['names']:
    q = {k: data[f'{key}_{k}'] for k in ('v', 'n', 'ao', 'near', 'w', 't', 'uv')}
    q['sheet'], q['part'], q['back'] = (str(x) for x in data[f'{key}_info'])
    q['who'] = int(key[0])
    # Rows run down a picture; the makers' sheets are measured upwards.
    q['uv'] = q['uv'] * (1, -1) + (0, 1)
    q['ao'], q['n'] = np.nan_to_num(q['ao'], nan=1), np.nan_to_num(q['n'])
    pieces.append(q)
skin_file = lambda k: next(f'{ASSETS}/skins/{SIX[k]["skin"]}/{f}' for f in os.listdir(f'{ASSETS}/skins/{SIX[k]["skin"]}') if f.endswith('.png'))


def blur(a, r):
    """A box blur, twice, of a flat array."""
    for _ in range(2):
        for ax in (0, 1):
            c = np.cumsum(np.pad(a, [(r + 1, r) if k == ax else (0, 0) for k in range(2)], 'edge'), ax, dtype=np.float64)
            n = a.shape[ax]
            a = (np.take(c, np.arange(n) + 2 * r + 1, ax) - np.take(c, np.arange(n), ax)) / (2 * r + 1)
    return a


# ---- Which corners of a sheet hang together ----
def islands(uv):
    """An island's number for each triangle, by the corners they share on the sheet."""
    key = np.round(uv.reshape(-1, 2) * 8192).astype(np.int64)
    _, ids = np.unique(key[:, 0] * 100003 + key[:, 1], return_inverse=True)
    ids = ids.reshape(-1, 3)
    label = np.arange(ids.max() + 1)
    while True:
        low = label[ids].min(1)
        new = label.copy()
        for k in range(3):
            np.minimum.at(new, ids[:, k], low)
        new = new[new]
        if (new == label).all():
            break
        label = new
    return np.unique(label[ids[:, 0]], return_inverse=True)[1].reshape(-1)


def spread(uv):
    a, b, c = uv[:, 0], uv[:, 1], uv[:, 2]
    return np.abs((b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])) / 2


def cover(tri, shape, grow=0.0):
    """Texels whose middle a triangle holds: rows, columns and the three shares."""
    lo = np.maximum(np.floor(tri.min(0) - grow).astype(int), 0)
    hi = np.minimum(np.ceil(tri.max(0) + grow).astype(int), (shape[1] - 1, shape[0] - 1))
    if (hi < lo).any():
        return None
    x, y = np.meshgrid(np.arange(lo[0], hi[0] + 1) + 0.5, np.arange(lo[1], hi[1] + 1) + 0.5)
    (ax, ay), (bx, by), (cx, cy) = tri
    den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if abs(den) < 1e-9:
        return None
    a = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / den
    b = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / den
    c = 1 - a - b
    slack = -1e-4 - (grow and grow * 1.5 / max(np.ptp(tri[:, 0]), np.ptp(tri[:, 1]), 1))
    ok = (a >= slack) & (b >= slack) & (c >= slack)
    return y[ok].astype(int), x[ok].astype(int), np.stack([a[ok], b[ok], c[ok]], 1)


# ---- Cloth, gear and hair: how large each is drawn, and where ----
WEIGHT = {'shoes01': 0.8, 'shoes02': 0.8, 'pack': 0.72, 'straps': 0.6, 'vest': 0.85, 'cap': 0.95, 'beanie': 0.95, 'short02': 0.85, 'short04': 0.85, 'curls': 0.8, 'ponytail01': 0.8}
sources = {}
for q in pieces:
    if q['part'] in ('cloth', 'hair', 'pack', 'webbing', 'hat'):
        sources.setdefault(q['sheet'], []).append(q)
charts = []
for name, users in sources.items():
    uv = np.concatenate([q['uv'] for q in users])
    lab = islands(uv)
    area = np.concatenate([np.linalg.norm(np.cross(q['v'][q['t'][:, 1]] - q['v'][q['t'][:, 0]], q['v'][q['t'][:, 2]] - q['v'][q['t'][:, 0]]), axis=1) / 2 for q in users])
    flat = spread(uv)
    # Straps are wound along their sheet: metres already, but for the width.
    k = np.sqrt(area.sum() / max(flat.sum(), 1e-9)) if name != 'straps' else np.array([0.044, 1.0])
    n = 0
    for q in users:
        q['island'] = lab[n:n + len(q['t'])]
        n += len(q['t'])
    for i in range(lab.max() + 1):
        mine = uv[lab == i]
        lo, hi = mine.reshape(-1, 2).min(0), mine.reshape(-1, 2).max(0)
        charts.append(dict(name=name, i=i, uv=mine, lo=lo, wide=(hi - lo) * k * WEIGHT.get(name, 1), k=k * WEIGHT.get(name, 1)))
GRID = 512


def lay(scale):
    """Set the islands down largest first, each in the lowest gap that takes it."""
    used = np.zeros((GRID, GRID), np.float32)
    ones = np.fft.rfft2(used, (GRID * 2, GRID * 2))
    for c in sorted(charts, key=lambda c: -c['wide'].prod() - 0.02 * c['wide'].max()):
        size = np.ceil(c['wide'] * scale * GRID).astype(int) + 3
        if (size > GRID).any():
            return False
        m = np.zeros((size[1], size[0]), np.float32)
        for tri in (c['uv'] - c['lo']) * c['k'] * scale * GRID + 1.5:
            hit = cover(tri, m.shape, 0.9)
            if hit:
                m[hit[0], hit[1]] = 1
        w = np.fft.irfft2(ones * np.conj(np.fft.rfft2(m, (GRID * 2, GRID * 2))), (GRID * 2, GRID * 2))[:GRID - size[1] + 1, :GRID - size[0] + 1]
        free = w < 0.5
        if not free.any():
            return False
        y, x = np.nonzero(free)
        at = np.argmin(y * 1.0 + x * 0.35)
        y, x = y[at], x[at]
        used[y:y + size[1], x:x + size[0]] = np.maximum(used[y:y + size[1], x:x + size[0]], m)
        ones = np.fft.rfft2(used, (GRID * 2, GRID * 2))
        c['at'] = np.array([x, y]) + 1.5
    c['fill'] = used.mean()
    return True


# The search takes a while: the same islands go back where they were.
scale = 0.248
stamp = str((GRID, WEIGHT, [(c['name'], c['i'], len(c['uv']), np.round(c['wide'], 5).tolist()) for c in charts]))
kept = f'{out}/layout.npz'
if os.path.exists(kept) and str(np.load(kept)['stamp']) == stamp:
    scale = float(np.load(kept)['scale'])
    for c, at in zip(charts, np.load(kept)['at']):
        c['at'] = at
else:
    while not lay(scale):
        scale *= 0.96
    np.savez(kept, stamp=stamp, scale=scale, at=np.array([c['at'] for c in charts]))
from time import time
born = time()
print('laid', len(charts), 'islands,', round(scale * SIZE), 'texels a metre', flush=True)
place = {(c['name'], c['i']): c for c in charts}
for q in pieces:
    if 'island' in q:
        q['to'] = np.empty_like(q['uv'])
        for i in np.unique(q['island']):
            c = place[(q['sheet'], i)]
            q['to'][q['island'] == i] = ((q['uv'][q['island'] == i] - c['lo']) * c['k'] * scale * GRID + c['at']) / GRID

# ---- Faces: the features drawn larger than the scalp and the nape ----
KX = [(0.635, 0), (0.76, 0.17), (0.965, 0.93), (1.0, 1.0)]
KY = [(0.175, 0), (0.40, 0.19), (0.63, 0.81), (0.855, 1)]
cell = lambda i: np.array([i % 4, i // 4]) * FACE
ARMS = {1: (0, 0, 512, 256), 5: (0, 256, 512, 256), 0: (0, 512, 128, 128), 2: (128, 512, 128, 128), 3: (256, 512, 128, 128), 4: (384, 512, 128, 128)}
EYES = ['blue', 'brown', 'brownlight', 'grey']


def fit(uv, box):
    lo, hi = uv.reshape(-1, 2).min(0), uv.reshape(-1, 2).max(0)
    return (uv - lo) / np.maximum(hi - lo, 1e-6) * (box[2] - 8, box[3] - 8) + (box[0] + 4, box[1] + 4)


for q in pieces:
    k, uv = q['who'], q['uv']
    if q['part'] == 'skin':
        head = uv.mean(1)[:, 0] > 0.635
        x = np.interp(uv[..., 0], *zip(*KX))
        y = np.interp(uv[..., 1], *zip(*KY))
        to = np.stack([x * (FACE[0] - 8) + 4, y * (FACE[1] * 0.87 - 8) + 4], -1)
        if (~head).any():
            to[~head] = fit(uv[~head], (0, FACE[1] * 0.87, FACE[0], FACE[1] * 0.13))
        q['to'] = (to + cell(k)) / SKIN
    elif q['part'] == 'arms':
        x, y, w, h = ARMS[k]
        to = np.empty_like(uv)
        left = q['v'][q['t']].mean(1)[:, 0] < 0
        to[left] = fit(uv[left], (x, y, w / 2, h))
        to[~left] = fit(uv[~left], (x + w / 2, y, w / 2, h))
        q['to'] = (to + cell(7)) / SKIN
    elif q['part'] == 'eyes':
        i = EYES.index(SIX[k]['eyes'])
        q['to'] = (fit(uv, ((i % 2) * 256, (i // 2) * 256, 256, 256)) + cell(6)) / SKIN
    elif q['part'] == 'team':
        q['to'] = np.zeros_like(uv) + 0.5

# ---- What lies under every texel ----


class Sheet:
    def __init__(self, w, h):
        self.shape = (h, w)
        self.id = np.full((h, w), -1, np.int32)
        self.uv = np.zeros((h, w, 2), np.float32)
        self.p, self.n = np.zeros((h, w, 3), np.float32), np.zeros((h, w, 3), np.float32)
        self.ao, self.near = np.ones((h, w), np.float32), np.zeros((h, w), np.float32)

    def draw(self, q, number, seen):
        to = q['to'] * (self.shape[1], self.shape[0])
        for t, a, b in zip(q['t'], to, q['uv']):
            key = (q['sheet'], *np.round(a.ravel()).astype(int).tolist())
            if key in seen:
                continue
            seen.add(key)
            hit = cover(a, self.shape, 0.6)
            if hit:
                y, x, s = hit
                self.id[y, x] = number
                self.uv[y, x], self.p[y, x], self.n[y, x], self.ao[y, x] = s @ b, s @ q['v'][t], s @ q['n'][t], np.clip(s @ q['ao'][t], 0, 1)
                self.near[y, x] = s @ q['near'][t]


def picture(path, mode='RGB'):
    return np.asarray(Image.open(path).convert(mode), np.float32) / 255


def look(img, uv, shrink):
    """Sample a sheet, first brought down to about the size it is drawn at."""
    h, w = img.shape[:2]
    if shrink > 1.15:
        size = (int(w / shrink), int(h / shrink))
        img = np.maximum(np.stack([np.asarray(Image.fromarray(img[..., c]).resize(size, Image.LANCZOS)) for c in range(img.shape[2])], -1), 0)
        h, w = img.shape[:2]
    x, y = np.clip(uv[:, 0] * w - 0.5, 0, w - 1.001), np.clip(uv[:, 1] * h - 0.5, 0, h - 1.001)
    i, j = x.astype(int), y.astype(int)
    a, b = (x - i)[:, None], (y - j)[:, None]
    return (img[j, i] * (1 - a) + img[j, i + 1] * a) * (1 - b) + (img[j + 1, i] * (1 - a) + img[j + 1, i + 1] * a) * b


def dilate(img, filled, times=10):
    """Carry the edges of every island outwards, so mip levels don't show the gaps."""
    img, f = img.copy(), filled.copy()
    for _ in range(times):
        tot, num = np.zeros_like(img), np.zeros(f.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            g = np.roll(f, (dy, dx), (0, 1))
            tot += np.roll(img, (dy, dx), (0, 1)) * g[..., None]
            num += g
        new = ~f & (num > 0)
        img[new] = tot[new] / num[new][:, None]
        f |= new
    return img


light = lambda c: c @ np.array([0.30, 0.59, 0.11], np.float32)
save = lambda name, a: Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(f'{out}/{name}.png')
TALL = [p['tall'] / 1.77 for p in SIX]
hair_of = [(0.36, 0.33, 0.30), (0.09, 0.075, 0.07), (0.20, 0.16, 0.13), (0.52, 0.49, 0.46), (0.13, 0.10, 0.09), (0.07, 0.06, 0.058)]


def under(sheet, wanted):
    seen = set()
    for n, q in enumerate(pieces):
        if q['part'] != 'team' and (q['part'] in ('skin', 'arms', 'eyes')) == wanted:
            sheet.draw(q, n, seen)


def locks(k, p):
    """How near hair that is really there each point of the scalp is, 0 to 1."""
    q = next(q for q in pieces if q['who'] == k and q['part'] == 'hair')
    d = f'{ASSETS}/hair/{q["sheet"]}/'
    img = picture(next(d + f for f in os.listdir(d) if f.endswith('_diffuse.png')), 'RGBA')
    v = q['v'][q['t']]
    area = np.linalg.norm(np.cross(v[:, 1] - v[:, 0], v[:, 2] - v[:, 0]), axis=1) / 2
    rng = np.random.default_rng(k)
    i = np.repeat(np.arange(len(v)), np.ceil(area / 1.2e-6).astype(int))
    s = rng.dirichlet((1, 1, 1), len(i))
    at = (v[i] * s[..., None]).sum(1)
    at = at[look(img, (q['uv'][i] * s[..., None]).sum(1).astype(np.float32), 1.0)[:, 3] > 0.42]
    cell = 0.0022
    lo = at.min(0) - 0.02
    grid = np.zeros(np.ceil((at.max(0) + 0.02 - lo) / cell).astype(int), np.float32)
    grid[tuple(((at - lo) / cell).astype(int).T)] = 1
    # Out through whatever gap there is under the locks, then soft at the edge.
    for n in range(3):
        for a in range(3):
            grid = np.maximum(grid, np.maximum(np.roll(grid, 1, a), np.roll(grid, -1, a)))
    for n in range(4):
        for a in range(3):
            grid = (grid * 2 + np.roll(grid, 1, a) + np.roll(grid, -1, a)) / 4
    j = ((p - lo) / cell).astype(int)
    inside = ((j >= 0) & (j < grid.shape)).all(1)
    out = np.zeros(len(p), np.float32)
    out[inside] = grid[tuple(j[inside].T)]
    return out


def beard(p, k, n=None):
    """Where a beard grows, from the eyes down."""
    e = data[f'{k}_bones'][21]
    y = (p[:, 1] - e[1]) / TALL[k]
    x = np.abs(p[:, 0])
    front = p[:, 2] - e[2]
    lip = np.hypot(x / 0.028, (y + 0.076) / 0.0115)
    jaw = step(-0.052 - 0.55 * np.maximum(0, 0.052 - x) * (x < 0.052), -0.066 - 0.55 * np.maximum(0, 0.052 - x), y + 0.010 * (x > 0.05))
    cheek = step(-0.040, -0.088, y + 0.024 * (value(p, 420, 3) - 0.5) + 0.35 * np.maximum(0, x - 0.045))
    under = step(-0.165, -0.135, y)
    back = step(0.092, 0.070, front)
    lash = step(-0.050, -0.058, y) * step(0.036, 0.028, x)
    m = np.maximum(cheek * step(0.022, 0.034, x + np.maximum(0, -0.085 - y) * 3), np.maximum(lash * (x < 0.04), step(-0.090, -0.098, y)))
    return np.clip(m * under * back * step(0.95, 1.25, lip), 0, 1)


def paint_cloth():
    cloth = Sheet(SIZE, SIZE)
    under(cloth, False)
    color = np.zeros((SIZE, SIZE, 3), np.float32)
    normal = np.full((SIZE, SIZE, 3), (0.5, 0.5, 1), np.float32)
    height = np.zeros((SIZE, SIZE), np.float32)
    done = set()
    for n, q in enumerate(pieces):
        if q['sheet'] in done or q['part'] not in ('cloth', 'hair', 'pack', 'webbing', 'hat'):
            continue
        mine = np.isin(cloth.id, [i for i, x in enumerate(pieces) if x['sheet'] == q['sheet']])
        done.add(q['sheet'])
        uv, p, nn, ao = cloth.uv[mine], cloth.p[mine], cloth.n[mine], cloth.ao[mine]
        k = q['who']
        size = TALL[k]
        kind = next((d for d in ('clothes', 'hair') if os.path.isdir(f'{ASSETS}/{d}/{q["sheet"]}')), None)
        if kind:
            d = f'{ASSETS}/{kind}/{q["sheet"]}/'
            files = os.listdir(d)
            find = lambda end: next((d + f for f in files if f.endswith(end)), None)
            img = picture(find('_diffuse.png'), 'RGBA')
            c0 = place[(q['sheet'], 0)]
            shrink = img.shape[0] / (c0['k'] * scale * SIZE)
        if kind == 'hair':
            c = look(img, uv, shrink)
            l, a = light(c[:, :3]), c[:, 3]
            solid = a > 0.42
            m, s = np.median(l[solid]), max(l[solid].std(), 0.02)
            shade_ = 0.76 + 0.10 * np.clip((l - m) / s, -2.4, 2.4)
            shade_ = shade_ * (0.66 + 0.34 * ao)
            color[mine] = (np.clip(shade_, 0.58, 1.0) * solid)[:, None]
            continue
        if q['sheet'] == 'curls':
            coil = 1 - np.abs(2 * fbm(p, 230, 3, 5) - 1)
            color[mine] = np.clip((1.0 - 1.1 * (1 - coil) + 0.16 * (value(p, 900, 9) - 0.5)) * (0.8 + 0.2 * ao), 0.58, 1)[:, None]
            continue
        grime = fbm(p, 7, 4, 3 + k)
        fine = value(p, 900, 9) * 0.5 + value(p, 420, 4) * 0.5
        if kind:
            bump = find('_normal.png')
            nm = np.asarray(Image.open(bump).convert('RGB').resize((2048, 2048), Image.LANCZOS), np.float32) / 255 if bump else None
            rgb = img[..., :3]
            if q['sheet'] in ('female_casualsuit01', 'male_casualsuit02'):
                # The maker's badge and piping are painted over with the cloth beside them.
                r, g, b_ = rgb[..., 0], rgb[..., 1], rgb[..., 2]
                badge = (r > b_ * 0.62) & (light(rgb) > 0.2)
                rows = np.arange(2048)[:, None] / 2048
                cols = np.arange(2048)[None] / 2048
                badge &= (rows < 0.43) | (cols > 0.73)
                badge = np.asarray(Image.fromarray((badge * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))) > 0
                rgb = rgb.copy()
                for shift in ((0, 230), (0, -230), (260, 0), (-260, 0), (0, 90), (0, -90), (60, 0), (-60, 0)):
                    other = np.roll(rgb, shift, (0, 1))
                    fine_ = badge & ~np.roll(badge, shift, (0, 1)) & (other[..., 2] > other[..., 0] * 1.7) & (other[..., 2] > 0.42)
                    rgb[fine_] = other[fine_]
                    if nm is not None:
                        nm[fine_] = np.roll(nm, shift, (0, 1))[fine_]
                    badge &= ~fine_
            c = look(rgb, uv, shrink)
            shaded = find('_ao.png')
            if shaded:
                ao = ao * (0.35 + 0.65 * look(picture(shaded), uv, shrink)[:, 0])
            # Each piece against its own middle tone.
            waist = p[:, 1] < 0.93 * size
            red = c[:, 0] > c[:, 2] * 1.15
            pale = light(c) > 0.80
            group = np.where(waist, 1, 0) if q['sheet'] not in ('male_worksuit01',) else np.zeros(len(c), int)
            tone = np.zeros_like(c)
            for g in (0, 1):
                at = group == g
                if q['sheet'] == 'male_worksuit01':
                    at = pale if g else ~pale
                if at.any():
                    l = light(c[at])
                    m = np.maximum(np.median(c[at], 0), 0.03)
                    if q['sheet'] in ('male_casualsuit03',) and not g or q['sheet'] == 'male_casualsuit05' and not g:
                        m = np.maximum(c[at].mean(0), 0.05)
                    ratio = c[at] / m
                    own = light(ratio)[:, None]
                    # A little of the difference in colour stays: leather, stitching, worn denim.
                    tint_ = 0.28 if g or 'casualsuit0' not in q['sheet'] or q['sheet'] == 'male_casualsuit05' else 0.0
                    tone[at] = np.maximum((1 - tint_) * own + tint_ * ratio, 0) ** (0.42 if 'casualsuit03' in q['sheet'] and not g else 0.50 if g and q['sheet'] != 'male_casualsuit01' else 0.8)
            tone = np.clip(0.70 * tone, 0.10, 1.0)
            if q['sheet'].startswith('shoes'):
                tone = np.clip(0.62 * (c / np.maximum(np.median(c, 0), 0.05) * 0.4 + 0.6 * (light(c) / max(np.median(light(c)), 0.05))[:, None]) ** 0.8, 0.12, 1)
            if nm is not None:
                v = look(nm, uv, shrink) * 2 - 1
                normal[mine] = v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6) * 0.5 + 0.5
            # Mud up the shins, dust on the seat and the knees, sweat at the neck.
            mud = step(0.42, 0.04, p[:, 1]) * step(0.38, 0.62, grime + 0.25 * step(0.2, 0.03, p[:, 1]))
            worn = step(0.50, 0.74, grime) * 0.16
            tone = tone * (1 - worn)[:, None]
            tone = tone * (1 - 0.42 * mud[:, None]) + np.array([0.50, 0.44, 0.36], np.float32) * 0.42 * mud[:, None]
            height[mine] = 0.15 * fine
        else:
            s = 0.70 + 0.10 * (grime - 0.5) + 0.05 * (fine - 0.5)
            h = 0.30 * fine
            x, y, z = p.T
            if q['sheet'] == 'pack':
                lo, hi = p.min(0), p.max(0)
                u, w = x / (hi[0] - lo[0]), (y - lo[1]) / (hi[1] - lo[1])
                web = step(0.026, 0.021, np.abs(np.abs(x) - 0.070 * (0.5 + 0.5 * size)) ) * step(0.5, 0.56, w)
                seam = np.maximum(step(0.004, 0.001, np.abs(w - 0.76)), step(0.0035, 0.001, np.abs(np.abs(x) - 0.112)) * (np.abs(nn[:, 2]) > 0.6))
                roll = step(0.235, 0.215, w)
                s = s - 0.16 * web - 0.20 * seam - 0.12 * roll + 0.05 * step(0.45, 0.7, ridge(p, 16, 2, 8))
                h = h + 0.8 * web - 1.4 * seam + 0.9 * ridge(p, 14, 2, 5)
            elif q['sheet'] == 'vest':
                y0 = y / size
                row = (y0 % 0.038) / 0.038
                front = np.abs(nn[:, 2]) > 0.55
                band_ = step(0.16, 0.22, row) * step(0.84, 0.78, row) * front * (y0 > 1.08) * (y0 < 1.36)
                tack = step(0.10, 0.04, np.abs((x % 0.038) / 0.038 - 0.5)) * band_
                s = s - 0.10 + 0.09 * band_ - 0.16 * tack
                h = h + 1.2 * band_ - 1.6 * tack
            elif q['sheet'] in ('cap', 'beanie'):
                c = np.array([0, y.min(), z.mean()])
                turn = np.arctan2(x, -(z - np.median(z)))
                if q['sheet'] == 'cap':
                    six = np.abs(((turn / (np.pi / 3)) % 1) - 0.5) * np.pi / 3 * 0.085
                    r = np.hypot(x, z - np.median(z))
                    brim = nn[:, 1] * (z < np.percentile(z, 14))
                    seam = step(0.0024, 0.0008, six) * (nn[:, 1] < 0.985)
                    rows = step(0.7, 0.95, np.sin((z + 1.4 * x * x) * 900)) * (np.abs(nn[:, 1]) > 0.8) * (z < np.percentile(z, 25))
                    s = s - 0.18 * seam - 0.10 * rows - 0.12 * step(0.022, 0.0, y - y.min()) * step(0.45, 0.6, grime)
                    h = h - 1.5 * seam - 0.8 * rows
                else:
                    rib = 0.5 + 0.5 * np.sin(turn * 78)
                    knit = 0.5 + 0.5 * np.sin(y * 1500 + np.pi * (np.sin(turn * 78) > 0))
                    s = s - 0.20 * (1 - rib) - 0.05 * knit + 0.05 * (grime - 0.5)
                    h = h + 2.2 * rib + 0.5 * knit
            else:
                u, w = uv.T
                edge = np.minimum(u, 1 - u)
                stitch = step(0.03, 0.015, np.abs(edge - 0.17)) * step(0.2, 0.5, np.abs((w * 160) % 1 - 0.5) * 2)
                s = s - 0.10 + 0.14 * stitch - 0.08 * step(0.10, 0.02, edge) + 0.05 * np.sin(w * 1400)
                h = h + stitch
            tone = np.repeat(np.clip(s, 0.1, 1)[:, None], 3, 1)
            height[mine] = h
        color[mine] = tone * (0.30 + 0.70 * np.clip(ao, 0, 1) ** 1.1)[:, None]
    filled = cloth.id >= 0
    hairy = np.isin(cloth.id, [i for i, x in enumerate(pieces) if x['part'] == 'hair' and x['sheet'] != 'curls'])
    # Round the locks the sheet stays black: that is where they are cut out.
    grown = dilate(color, filled & ~hairy)
    near = blur(hairy.astype(np.float32), 5) > 0.001
    color = np.where((filled | near)[..., None], color, grown)
    h = height * 0.9
    nx, ny = -(np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5, (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    inner = filled & np.roll(filled, 1, 0) & np.roll(filled, -1, 0) & np.roll(filled, 1, 1) & np.roll(filled, -1, 1) & ~hairy
    v = normal * 2 - 1
    v[..., 0] += nx * inner * 0.6
    v[..., 1] += ny * inner * 0.6
    v /= np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-6)
    normal = dilate(v * 0.5 + 0.5, filled)

    save('color', color)
    half = (normal * 2 - 1).reshape(SIZE // 2, 2, SIZE // 2, 2, 3).mean((1, 3))
    half /= np.maximum(np.linalg.norm(half, axis=-1, keepdims=True), 1e-6)
    save('normal', half * 0.5 + 0.5)


def paint_skin():
    skin = Sheet(*SKIN)
    under(skin, True)
    face = np.zeros((*skin.shape, 3), np.float32)


    for n, q in enumerate(pieces):
        mine = skin.id == n
        if q['part'] not in ('skin', 'arms', 'eyes') or not mine.any():
            continue
        k = q['who']
        uv, p, ao = skin.uv[mine], skin.p[mine], skin.ao[mine]
        if q['part'] == 'eyes':
            c = look(picture(f'{ASSETS}/eyes/materials/{SIX[k]["eyes"]}_eye.png'), uv, 1.4)
            white = light(c)
            face[mine] = np.clip(c * 0.86, 0, 1)
            continue
        img = picture(skin_file(k))
        c = look(img, uv, 1.0)
        if k in (1, 5):
            # Photographed very dark: a little of the light back.
            c = np.clip(c, 0, 1) ** 0.86 * np.array([1.06, 1.10, 1.12], np.float32)
        grime = fbm(p, 24, 4, 11 + k)
        pores = value(p, 1300, 2) - 0.5
        if q['part'] == 'skin':
            e = data[f'{k}_bones'][21]
            tint = np.array(hair_of[k], np.float32)
            # The scalp's own stubble takes the colour of the hair.
            cheek = (uv[:, 0] > 0.80) & (uv[:, 0] < 0.90) & (np.abs(uv[:, 1] - 0.515) < 0.06)
            flesh = np.median(c[cheek], 0)
            fuzz = step(0.90, 0.62, light(c) / light(flesh)) * step(0.845, 0.80, uv[:, 0]) * (uv[:, 0] > 0.63)
            near = np.clip(skin.near[mine], 0, 1) if SIX[k]['hair'] in (None, 'curls') else locks(k, p)
            roots = np.clip(near * 1.25 + 0.7 * (value(p * (1, 0.3, 1), 1100, 6) - 0.55), 0, 1) * near ** 0.5
            fuzz = np.maximum(fuzz, roots)
            c = c * (1 - 0.75 * fuzz[:, None]) + tint * (0.65 + 0.7 * light(c) / light(flesh))[:, None] * 0.75 * fuzz[:, None]
            # Brows, laid on from in front.
            bv, bt, buv = (data[f'{k}_brow_{x}'] for x in 'v t uv'.split())
            buv = buv * (1, -1) + (0, 1)
            lo, res = bv.min(0)[:2] - 0.002, 0.0002
            wide = np.ceil((bv.max(0)[:2] + 0.002 - lo) / res).astype(int)
            plate = np.zeros((wide[1], wide[0]), np.float32)
            f = f'{ASSETS}/eyebrows/{SIX[k]["brow"]}/{SIX[k]["brow"]}.png'
            a = picture(f, 'RGBA')[..., 3:]
            for t, w in zip(bt, buv):
                hit = cover((bv[t][:, :2] - lo) / res, plate.shape, 0.6)
                if hit:
                    plate[hit[0], hit[1]] = np.maximum(plate[hit[0], hit[1]], look(a, hit[2] @ w, 1.0)[:, 0])
            plate = blur(plate, 1)
            at = np.round((p[:, :2] - lo) / res).astype(int)
            ok = (at >= 0).all(1) & (at < wide).all(1) & (p[:, 2] < e[2] + 0.02)
            dark = np.zeros(len(p))
            dark[ok] = plate[at[ok][:, 1], at[ok][:, 0]]
            c = c * (1 - 0.92 * dark[:, None]) + tint * 0.8 * 0.92 * dark[:, None]
            grow = beard(p, k)
            dots = value(p, 1500, 7)
            if SIX[k].get('beard'):
                strands = 0.8 + 1.1 * value(p * (1, 0.35, 1), 900, 5)
                m = (step(0.12, 0.85, grow + 0.22 * (dots - 0.5)) * (0.72 + 0.3 * dots))[:, None] * 0.93
                c = c * (1 - m) + tint * strands[:, None] * m
            else:
                m = (grow * SIX[k]['stubble'] * (0.45 + 0.75 * dots))[:, None]
                c = c * (1 - m) + (0.45 * c + 0.55 * tint) * m
            # Sun on the nose, cheeks and brow; dirt that has settled lower down.
            y = (p[:, 1] - e[1]) / TALL[k]
            sun = step(-0.075, -0.02, y) * step(0.055, -0.01, y) * step(e[2] + 0.03, e[2] - 0.01, p[:, 2])
            c = c * (1 - 0.10 * sun[:, None] * np.array([0.2, 1, 1.1], np.float32))
        smudge = step(0.45, 0.80, grime) * (0.17 if q['part'] == 'skin' else 0.26)
        c = c * (1 - smudge[:, None] * np.array([0.8, 0.95, 1.0], np.float32)) * (1 + 0.10 * pores)[:, None]
        # In the shade of a chin or an ear, skin goes red before it goes dark.
        ao = np.clip(ao, 0, 1)[:, None]
        face[mine] = np.clip(c * (0.42 + 0.58 * ao ** np.array([0.9, 1.25, 1.35], np.float32)) * 0.93, 0, 1)
    face = dilate(face, skin.id >= 0, 14)
    save('skin', face)


def game():
    FULL = dict(skin=2700, arms=420, eyes=172, hair=1500, pack=760, hat=640, vest=1200, straps=1000, team=1000, shoes=900, suit=3700)
    LESS = dict(skin=760, arms=110, eyes=44, hair=480, pack=240, hat=150, vest=330, straps=60, team=24, shoes=230, suit=1050)
    raw = f'{out}/raw'
    os.makedirs(raw, exist_ok=True)
    index = []
    for k in range(6):
        mine = [q for q in pieces if q['who'] == k]
        mine.sort(key=lambda q: bool(q['back']))
        low = min(q['v'][:, 1].min() for q in mine)
        parts, rows = [], []
        for i, q in enumerate(mine):
            n = len(q['v'])
            pos = q['v'].copy()
            nor = q['n']
            if q['part'] == 'skin' and SIX[k].get('beard'):
                pos += nor * (0.0085 * beard(pos, k))[:, None]
            # Which part each triangle is dyed with: by its island's height and colour.
            named = np.array([q['part']] * len(q['t']), dtype=object)
            if q['part'] == 'cloth':
                if q['sheet'].startswith('shoes'):
                    named[:] = 'boots'
                else:
                    img = picture(f'{ASSETS}/clothes/{q["sheet"]}/{q["sheet"]}_diffuse.png')
                    mid = q['v'][q['t']].mean(1)
                    for g in np.unique(q['island']):
                        at = q['island'] == g
                        y = np.average(mid[at][:, 1]) / TALL[k]
                        c = np.median(look(img, q['uv'][at].mean(1), 1), 0)
                        if q['sheet'] == 'male_worksuit01':
                            named[at] = 'under' if light(c) > 0.80 else 'top'
                        else:
                            striped = q['sheet'] == 'male_casualsuit05' and (c[0] > c[1] * 1.15 or light(c) < 0.16)
                            named[at] = 'boots' if y < 0.13 else 'bottom' if y < 0.80 else 'under' if striped else 'top'
            for name in dict.fromkeys(named):
                if name not in parts:
                    parts.append(name)
            ids = np.array([parts.index(x) for x in named])
            to = np.clip(np.round(q['to'] * 65535), 0, 65535).astype(np.int64)
            key = np.stack([q['t'].reshape(-1), to[..., 0].reshape(-1), to[..., 1].reshape(-1), np.repeat(ids, 3)], 1)
            _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
            c = key[first]
            w = q['w'][c[:, 0]]
            four = np.argsort(-w, 1)[:, :4]
            share = np.take_along_axis(w, four, 1)
            share /= share.sum(1, keepdims=True)
            whole = np.floor(share * 255 + 1e-6).astype(int)
            whole[:, 0] += 255 - whole.sum(1)
            four[whole == 0] = 0
            name = f'{k}_{i}'
            kind = 'shoes' if q['sheet'].startswith('shoes') else 'suit' if q['part'] == 'cloth' else q['sheet'] if q['sheet'] in FULL else q['part']
            (pos[c[:, 0]] - (0, low, 0)).astype(np.float32).tofile(f'{raw}/{name}.pos')
            nor[c[:, 0]].astype(np.float32).tofile(f'{raw}/{name}.nor')
            (c[:, 1:3] / 65535).astype(np.float32).tofile(f'{raw}/{name}.uv')
            c[:, 3].astype(np.uint8).tofile(f'{raw}/{name}.part')
            four.astype(np.uint8).tofile(f'{raw}/{name}.joint')
            whole.astype(np.uint8).tofile(f'{raw}/{name}.weight')
            inv.reshape(-1).astype(np.uint32).tofile(f'{raw}/{name}.idx')
            rows.append(dict(name=name, kind=kind, vertices=len(c), back=bool(q['back']), full=FULL[kind] + (500 if q['sheet'] == 'male_casualsuit01' else 0), less=LESS[kind]))
        bones = data[f'{k}_bones'] - (0, low, 0)
        feet = np.concatenate([q['v'][q['v'][:, 1] < 0.06] for q in mine if q['part'] == 'cloth'])
        ankle, toe = bones[12], bones[19]
        index.append(dict(parts=parts, bones=np.round(bones, 5).tolist(), hands=np.round(data[f'{k}_hands'] - (0, low, 0), 5).tolist(),
                          feet=[round(float(x), 5) for x in (ankle[1], np.hypot(*(toe - ankle)[[0, 2]]), feet[:, 2].max() - ankle[2])], pieces=rows))
        print(k, parts, 'lifted', round(-low, 4), 'feet', index[-1]['feet'])
    json.dump(index, open(f'{raw}/index.json', 'w'))


jobs = [get_context('fork').Process(target=f) for f in (paint_cloth, paint_skin, game)]
for x in jobs:
    x.start()
for x in jobs:
    x.join()
print('after', round(time() - born), 's')
sys.exit(max(x.exitcode for x in jobs))
