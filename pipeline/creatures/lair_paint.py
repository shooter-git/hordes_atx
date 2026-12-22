"""Paint a baked body: python3 lair_paint.py <raw dir> <name> <sheets dir> <arrays dir>

Reads what build.py baked, works out what each texel is made of from the
sculpt itself, and writes <name>-whole_color.png (alpha: how thin the skin is,
or the cut of a strip), <name>-whole_normal.png (alpha: roughness) and the
arrays pack.mjs wants. Everything here is noise and arithmetic.
"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'infected'))
import numpy as np
from PIL import Image

from noise import fbm, ridge, step, value
from ship import ship

raw, name, out, arrays = sys.argv[1:5]
os.makedirs(out, exist_ok=True)
spec = importlib.util.spec_from_file_location('sculpt', os.path.join(HERE, name, 'sculpt.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
where = np.load(f'{raw}/{name}_where.npy')
info = np.load(f'{raw}/{name}_info.npy').astype(np.float32)
normal = np.load(f'{raw}/{name}_normal.npy').astype(np.float32)
g = np.load(f'{raw}/{name}.npz')
SIZE = where.shape[0]
baked = where[..., 0] > 0.5
part = np.where(baked, np.round(info[..., 1] * 32).astype(int) - 1, -1)
P = where - 8.0
ao = np.clip(info[..., 0], 0, 1)
color = np.zeros((SIZE, SIZE, 3), np.float32)
thin = np.zeros((SIZE, SIZE), np.float32)
rough = np.full((SIZE, SIZE), 0.6, np.float32)
height = np.zeros((SIZE, SIZE), np.float32)


def lin(h):
    c = np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255
    return np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4).astype(np.float32)


mix = lambda a, c, t: a + (c - a) * np.asarray(t, np.float32)[..., None]
flat = lambda h, n: np.broadcast_to(lin(h), (n, 3)).astype(np.float32)
hidden = lambda a, lo=0.15, hi=0.85: step(lo, hi, a)


# Each paint: points, occlusion -> colour, thinness, roughness, relief (metres)
def lakeskin(p, a):
    """Weeks under water: tallow white, marbled, a green film where it's still."""
    n = len(p)
    c = mix(flat(0x8b8a73, n), lin(0x616b57), step(0.35, 0.7, fbm(p, 9, 4, 1)))
    c = mix(c, lin(0xa39680), step(0.55, 0.8, fbm(p, 17, 3, 2)) * 0.7)
    # Marbling: the blood's own map, turned green and purple.
    q = p + 0.02 * (fbm(p, 14, 2, 4)[:, None] - 0.5)
    vein = step(0.86, 0.97, ridge(q, 13, 3, 5)) * step(0.35, 0.6, fbm(p, 5, 2, 6))
    small = step(0.88, 0.97, ridge(q, 31, 2, 7)) * step(0.45, 0.65, fbm(p, 8, 2, 8))
    c = mix(c, lin(0x3f4a45), vein * 0.75)
    c = mix(c, lin(0x5c3a4e), small * 0.6)
    bruise = step(0.55, 0.8, fbm(p, 6, 4, 9))
    c = mix(c, c * (0.72, 0.62, 0.78), bruise * 0.8)
    # Skin slipped off: raw and wet beneath, a pale curled edge.
    lift = fbm(p, 21, 4, 10) + 0.10 * (fbm(p, 90, 2, 11) - 0.5)
    bare, edge = step(0.665, 0.70, lift), step(0.625, 0.662, lift) * (1 - step(0.665, 0.69, lift))
    c = mix(c, mix(flat(0x7e4438, n), lin(0xa87a62), step(0.4, 0.7, fbm(p, 70, 3, 12))), bare * 0.85)
    c = mix(c, lin(0xa99c82), edge * 0.6)
    film = step(0.42, 0.72, fbm(p, 11, 4, 13) + 0.45 * (1 - a) - 0.12)
    c = mix(c, lin(0x3d4a22), film * 0.62)
    silt = step(0.55, 0.9, 1 - a)
    c = mix(c, lin(0x231f14), silt * 0.7)
    pits = step(0.80, 0.90, value(p, 95, 14)) * step(0.5, 0.7, fbm(p, 12, 2, 15))
    c = mix(c, lin(0x2c211c), pits * 0.7)
    c = c * (0.80 + 0.4 * fbm(p, 160, 3, 16))[:, None]
    h = -0.0011 * bare + 0.0007 * edge + 0.0005 * vein - 0.0016 * pits + 0.0007 * (fbm(p, 210, 3, 17) - 0.5)
    r = 0.30 + 0.22 * fbm(p, 24, 3, 18) + 0.18 * film - 0.10 * bare
    return c, 0.30 + 0.25 * (1 - bare) * step(0.4, 0.7, fbm(p, 9, 2, 19)), r, h


def browned(p, a):
    """The Brood's people: skin gone sallow and purple, tight and wet."""
    n = len(p)
    who = value(p, 0.9, 31)  # different people, different skin
    tone = mix(mix(flat(0xb08a6c, n), lin(0x6e4632), step(0.45, 0.55, who)), lin(0x8d6248), step(0.65, 0.75, who))
    c = mix(tone, lin(0x8a7f6c), 0.38 * np.ones(n))
    c = mix(c, lin(0x5e2c33), step(0.48, 0.78, fbm(p, 3.2, 4, 32)) * 0.75)
    q = p + 0.03 * (fbm(p, 8, 2, 33)[:, None] - 0.5)
    vein = step(0.87, 0.97, ridge(q, 7, 3, 34))
    fine = step(0.88, 0.97, ridge(q, 22, 2, 35)) * step(0.4, 0.6, fbm(p, 5, 2, 36))
    c = mix(c, lin(0x331a2b), vein * 0.8)
    c = mix(c, lin(0x6d1f1f), fine * 0.65)
    raw_ = step(0.60, 0.70, fbm(p, 6, 5, 37))
    c = mix(c, lin(0x641c18), raw_ * 0.8)
    c = c * (0.30 + 0.70 * hidden(a))[:, None] * (0.78 + 0.44 * fbm(p, 90, 3, 38))[:, None]
    h = 0.0022 * vein + 0.0009 * fine - 0.0016 * raw_ + 0.0010 * (fbm(p, 120, 3, 39) - 0.5)
    return c, 0.22 + 0.35 * step(0.5, 0.75, fbm(p, 4, 3, 40)), 0.24 + 0.22 * fbm(p, 16, 3, 41), h


def flesh_(p, a):
    """Muscle a while out of its skin: dull, wet, stringy."""
    n = len(p)
    q = p + 0.02 * (fbm(p, 11, 2, 49)[:, None] - 0.5)
    strand = ridge(q * (1, 0.35, 1), 34, 4, 50)
    c = mix(flat(0x2f1417, n), lin(0x6f3a31), step(0.40, 0.85, strand))
    c = mix(c, lin(0x9a7a62), step(0.88, 0.98, strand) * 0.5)
    c = mix(c, lin(0x2a1622), step(0.5, 0.8, fbm(p, 5, 4, 51)) * 0.6)
    c = c * (0.25 + 0.75 * hidden(a))[:, None] * (0.8 + 0.4 * fbm(p, 70, 3, 53))[:, None]
    return c, 0.35 * np.ones(n), 0.18 + 0.24 * fbm(p, 20, 3, 54), 0.0024 * (strand - 0.6)


def hide_(p, a):
    """What they have all become: skin run together, stretched, split and healed over."""
    n = len(p)
    q = p + 0.10 * (fbm(p, 1.7, 3, 170)[:, None] - 0.5) + 0.03 * (fbm(p, 7, 2, 171)[:, None] - 0.5)
    c = mix(flat(0x87685a, n), lin(0x5c3a38), step(0.35, 0.68, fbm(q, 0.9, 4, 172)))
    c = mix(c, lin(0x9c846a), step(0.55, 0.78, fbm(q, 2.1, 4, 173)) * 0.7)
    c = mix(c, lin(0x3c2433), step(0.50, 0.76, fbm(q, 1.4, 5, 174)) * 0.8)
    # Split to the muscle, the grain of it running up toward the ceiling, with
    # strings of skin still across the split.
    strand = ridge(q * (1, 0.22, 1), 17, 4, 175)
    split = fbm(q * (1, 0.6, 1), 1.9, 5, 176) + 0.05 * (fbm(q * (1, 3.5, 1), 6, 3, 187) - 0.5)
    strings = step(0.80, 0.93, ridge(q * (0.35, 1.6, 0.35), 5, 3, 188))
    open_ = step(0.535, 0.62, split) * (1 - 0.75 * strings)
    edge = step(0.490, 0.540, split) * (1 - step(0.54, 0.60, split))
    c = mix(c, mix(flat(0x210c0d, n), lin(0x5e2822), step(0.42, 0.90, strand)), open_ * 0.94)
    c = mix(c, lin(0x9c7f69), edge * 0.35)
    # Veins, few and long; fat under the thinnest places.
    vein = step(0.915, 0.985, ridge(q, 2.3, 3, 177)) * (1 - open_)
    fine = step(0.90, 0.98, ridge(q, 8.5, 2, 178)) * step(0.42, 0.62, fbm(p, 2.2, 3, 179)) * (1 - open_)
    c = mix(c, lin(0x2b1a30), vein * 0.75)
    c = mix(c, lin(0x5a2226), fine * 0.55)
    c = mix(c, lin(0x8f7a4a), step(0.70, 0.86, fbm(p, 9, 3, 180)) * 0.45)
    c = c * (0.22 + 0.78 * hidden(a, 0.12, 0.75))[:, None] * (0.70 + 0.60 * fbm(p, 24, 5, 181))[:, None]
    folds = fbm(q * (0.7, 2.6, 0.7), 5, 4, 182)
    h = 0.006 * vein + 0.0025 * fine + 0.006 * (strand - 0.6) * open_ - 0.006 * open_ + 0.004 * edge + 0.012 * (folds - 0.5) * (1 - open_) + 0.002 * (fbm(p, 45, 3, 183) - 0.5)
    return c, 0.30 + 0.35 * step(0.45, 0.7, fbm(p, 1.6, 3, 184)) * (1 - open_), np.clip(0.44 - 0.24 * open_ - 0.22 * step(0.5, 0.75, fbm(p, 2.6, 4, 185)) + 0.10 * fbm(p, 30, 2, 186), 0.1, 1), h


def bone_(p, a):
    n = len(p)
    c = mix(flat(0xb9a681, n), lin(0x6d5a3a), step(0.35, 0.75, fbm(p, 40, 4, 60)))
    c = mix(c, lin(0x3a1510), step(0.5, 0.8, fbm(p, 25, 3, 61) + 0.5 * (1 - a) - 0.1) * 0.7)
    c = mix(c, lin(0x34401f), step(0.6, 0.8, fbm(p, 18, 3, 62)) * 0.4)
    return c, 0.12 * np.ones(n), 0.35 + 0.25 * fbm(p, 60, 2, 63), -0.0006 * step(0.7, 0.9, ridge(p, 90, 2, 64))


def lung_(p, a):
    n = len(p)
    c = mix(flat(0xc58c80, n), lin(0x9a5a5c), step(0.4, 0.7, fbm(p, 26, 4, 70)))
    net = step(0.80, 0.95, ridge(p, 55, 2, 71))
    vein = step(0.86, 0.96, ridge(p, 19, 3, 72))
    c = mix(c, lin(0x5b1c26), vein * 0.8 + net * 0.25)
    c = mix(c, lin(0x3a4128), step(0.58, 0.8, fbm(p, 13, 3, 73)) * 0.5)
    c = c * (0.40 + 0.60 * hidden(a))[:, None]
    return c, 0.95 * np.ones(n), 0.13 + 0.12 * fbm(p, 40, 2, 74), 0.0009 * vein + 0.0004 * net


def paint_(base, chip, rust):
    def f(p, a):
        n = len(p)
        worn = step(0.50, 0.62, fbm(p, 42, 5, 80) + 0.18 * (1 - a))
        c = mix(flat(base, n), lin(chip), step(0.4, 0.7, fbm(p, 14, 3, 81)) * 0.5)
        c = mix(c, mix(flat(rust, n), lin(0x2a140a), step(0.4, 0.7, fbm(p, 120, 3, 82))), worn)
        c = mix(c, lin(0x2f3b18), step(0.52, 0.75, fbm(p, 20, 4, 83)) * 0.7)
        return c * (0.4 + 0.6 * hidden(a))[:, None], np.zeros(n), 0.35 + 0.4 * worn, 0.0006 * worn * (fbm(p, 200, 2, 84) - 0.3)
    return f


def foam_(p, a):
    n = len(p)
    weave = 0.5 + 0.25 * np.sin(p[:, 0] * 2100) + 0.25 * np.sin(p[:, 1] * 2100)
    c = mix(flat(0x9a431a, n), lin(0xb98a63), step(0.35, 0.75, fbm(p, 10, 4, 90)))
    c = mix(c, lin(0x3a3a1e), step(0.42, 0.7, fbm(p, 14, 4, 91) + 0.35 * (1 - a) - 0.05) * 0.85)
    # Foam showing through the tears, and one band of grey tape.
    c = mix(c, lin(0xb9ad88), step(0.70, 0.73, fbm(p, 24, 4, 92)))
    band = (np.abs(p[:, 1] - 1.275) < 0.012).astype(np.float32)
    c = mix(c, lin(0x8f9489), band * 0.85)
    return c * (0.35 + 0.65 * hidden(a))[:, None] * (0.85 + 0.15 * weave)[:, None], np.zeros(n), 0.62 - 0.25 * band, 0.0002 * weave


def cloth_(tint):
    def f(p, a):
        n = len(p)
        weave = 0.5 + 0.25 * np.sin(p[:, 0] * 900 + p[:, 2] * 700) + 0.25 * np.sin(p[:, 1] * 900)
        fold = fbm(p * (1, 0.35, 1), 26, 3, 100)
        c = mix(flat(tint, n), flat(tint, n) * 0.45, step(0.4, 0.75, fbm(p, 6, 4, 101)))
        soak = step(0.42, 0.62, fbm(p, 5, 5, 102) + 0.3 * (1 - a))
        c = mix(c, lin(0x2a0c0b), soak * 0.85)
        return c * (0.30 + 0.70 * hidden(a))[:, None] * (0.86 + 0.14 * weave)[:, None], np.zeros(n), 0.80 - 0.45 * soak, 0.0016 * fold + 0.0002 * weave
    return f


def web_(p, a):
    c, t, r, h = lakeskin(p, a)
    return mix(c, lin(0xb08a78), 0.35 * np.ones(len(p))), np.full(len(p), 0.9, np.float32), r, h


def solid_(h, r, t=0.0, vary=0.3):
    def f(p, a):
        c = flat(h, len(p)) * (1 - vary / 2 + vary * fbm(p, 60, 4, 110))[:, None]
        return c * (0.35 + 0.65 * hidden(a))[:, None], np.full(len(p), t, np.float32), np.full(len(p), r, np.float32), 0.0004 * (fbm(p, 150, 3, 111) - 0.5)
    return f


def weedroot(p, a):
    c = mix(flat(0x2f3a17, len(p)), lin(0x55552a), step(0.4, 0.7, fbm(p, 60, 3, 120)))
    c = mix(c, lin(0x191408), step(0.5, 0.8, fbm(p, 25, 3, 121)) * 0.7)
    return c * (0.4 + 0.6 * hidden(a))[:, None], np.full(len(p), 0.3, np.float32), 0.4 + 0 * a, 0.001 * (ridge(p, 130, 2, 122) - 0.5)


def tooth_(p, a):
    c = mix(flat(0xa8946a, len(p)), lin(0x4a3318), step(0.35, 0.8, fbm(p, 130, 3, 130) + 0.3 * (1 - a)))
    return c * (0.35 + 0.65 * hidden(a))[:, None], np.full(len(p), 0.15, np.float32), np.full(len(p), 0.22, np.float32), 0 * a


def eye_(p, a):
    """Milk over the ball, clearer at the front where the light gets out."""
    n = len(p)
    best = np.full(n, 9.0, np.float32)
    off = np.zeros((n, 2), np.float32)
    for c in S.EYES.values():
        q = p - np.asarray(c, np.float32)
        d = np.linalg.norm(q, axis=1)
        k = d < best
        best = np.where(k, d, best)
        off[k] = q[k][:, :2]
        depth = q[:, 2]
        front = depth < 0
        off[k & ~front] = 1
    r = np.linalg.norm(off, axis=1) / S.EYE_R
    c = mix(flat(0xe9f2cf, n), lin(0x9fb08a), step(0.30, 0.75, r))
    c = mix(c, lin(0x4b5b48), step(0.62, 0.95, r))
    c = mix(c, lin(0x5b2a24), step(0.80, 0.95, ridge(p, 260, 2, 140)) * step(0.4, 0.8, r) * 0.8)
    c = mix(c, lin(0x33402c), step(0.16, 0.09, r) * 0.75)
    return c, np.full(n, 0.6, np.float32), np.full(n, 0.08, np.float32), 0 * r


def sac_(p, a):
    n = len(p)
    c = mix(flat(0x94755a, n), lin(0x5b352c), step(0.4, 0.75, fbm(p, 3.0, 4, 150)))
    vein = step(0.84, 0.96, ridge(p + 0.05 * (fbm(p, 3, 2, 151)[:, None] - 0.5), 4.2, 3, 152))
    small = step(0.86, 0.96, ridge(p, 13, 2, 153))
    c = mix(c, lin(0x4a1218), np.clip(vein * 0.9 + small * 0.45, 0, 1))
    return c * (0.35 + 0.65 * hidden(a))[:, None], np.full(n, 0.95, np.float32), 0.12 + 0.12 * fbm(p, 9, 3, 154), 0.004 * vein + 0.0015 * small


def core_(p, a):
    n = len(p)
    c = mix(flat(0xffc36a, n), lin(0xd4602a), step(0.35, 0.75, fbm(p, 7, 4, 160)))
    vein = step(0.80, 0.95, ridge(p, 11, 3, 161))
    c = mix(c, lin(0x3a0a10), vein * 0.9)
    c = mix(c, lin(0x5a1410), step(0.45, 0.85, 1 - a) * 0.8)
    return c, np.full(n, 0.9, np.float32), 0.10 + 0.10 * fbm(p, 20, 2, 162), 0.003 * vein


drowned = name == 'drowned'
PAINT = {
    'skin': lakeskin if drowned else browned, 'flesh': hide_ if name == 'brood' else flesh_, 'bone': bone_, 'lung': lung_, 'metal': paint_(0x4d6f24, 0x6e7c4c, 0x4d2a14), 'rubber': solid_(0x1b1c1b, 0.55),
    'lamp': solid_(0xd9dcc8, 0.12), 'vest': foam_, 'web': web_, 'nail': solid_(0x3a2f1c, 0.3, 0.4), 'weed': weedroot, 'shell': solid_(0x5c4a2c, 0.35, 0, 1.2), 'tooth': tooth_, 'eye': eye_,
    'sac': sac_, 'core': core_, 'cloth0': cloth_(0x33445e), 'cloth1': cloth_(0x9a917e), 'cloth2': cloth_(0x6f2d28), 'cloth3': cloth_(0x2c332e), 'phone': solid_(0x3f6ba6, 0.1, 0, 0.5),
}
for i, q in enumerate(S.pieces()):
    m = part == i
    if not m.any():
        continue
    p, a = P[m], ao[m]
    if q.sculpt is None:
        kinds, w = [q.stuff], np.ones((len(p), 1), np.float32)
    else:
        kinds, d = q.sculpt.nearest(p, 3)
        w = np.exp(-(np.maximum(d - d.min(1, keepdims=True), 0) / 0.0022))
        w[w < 0.02] = 0
        w /= w.sum(1, keepdims=True)
    c, t, r, h = np.zeros((len(p), 3), np.float32), *(np.zeros(len(p), np.float32) for _ in range(3))
    for j, k in enumerate(kinds):
        on = w[:, j] > 0
        if not on.any():
            continue
        x = PAINT[k](p[on], a[on])
        c[on] += x[0] * w[on, j][:, None]
        for dst, v in ((t, x[1]), (r, x[2]), (h, x[3])):
            dst[on] += v * w[on, j]
    if hasattr(S, 'touch'):
        c, t, r, h = S.touch(q.name, p, a, c, t, r, h)
    color[m], thin[m], rough[m], height[m] = c, t, r, h
    print('painted', q.name, kinds, flush=True)

# ---- The strip: sixteen lanes of weed and line, four across, four up. ----
rows = int(SIZE * float(g['strip']))
filled = baked.copy()
if rows:
    W, H = SIZE // 4, rows // 4
    t, s = np.meshgrid((np.arange(W) + 0.5) / W, (np.arange(H) + 0.5) / H * 2 - 1)
    rng = np.random.default_rng(4)
    for lane in range(16):
        x0, y0 = (lane % 4) * W, SIZE - rows + (lane // 4) * H
        box = np.s_[y0:y0 + H, x0:x0 + W]
        tip = step(1.0, 0.90, t)
        if lane < 12:
            wave = 0.18 * np.sin(t * 9 + lane)
            stem = step(0.16, 0.07, np.abs(s - wave * t)) * step(1.0, 0.97, t)
            # Whorls of thread-fine leaves, feathering toward the tip.
            beat = (22 + 5 * (lane % 4)) * (t - 0.10 * np.abs(s - wave * t))
            leaf = step(0.62, 0.30, np.abs((beat % 1) - 0.5) * 2) * step(1.0, 0.75, np.abs(s) + 0.4 * (1 - tip)) * step(0.0, 0.08, t)
            leaf = leaf * (value(np.stack([t * 40, s * 3, 0 * t + lane], -1), 1.0, lane) > 0.16)
            a_ = np.maximum(stem, leaf) * tip
            c = mix(np.broadcast_to(lin([0x4c5f22, 0x36471b, 0x5f5a2a][lane % 3]), t.shape + (3,)), lin(0x1c210e), 0.6 * value(np.stack([t * 14, s, 0 * t], -1), 1.0, lane + 20))
            r_ = 0.35
        else:
            # Fishing line: a bright thread with a float, a lure or a leaf on it.
            wave = 0.5 * np.sin(t * (7 + lane))
            a_ = step(0.13, 0.05, np.abs(s - wave))
            c = np.broadcast_to(lin(0xaebfb8), t.shape + (3,)).copy()
            at = 0.55 + 0.08 * (lane - 12)
            d = np.hypot((t - at) * W / H * 2, s - 0.5 * np.sin(at * (7 + lane)))
            ball_ = step(0.62, 0.55, d)
            c = mix(c, mix(np.broadcast_to(lin(0xc4271b), t.shape + (3,)), lin(0xe4dcc8), step(-0.05, 0.05, s - 0.5 * np.sin(at * (7 + lane)))), ball_)
            a_ = np.maximum(a_, ball_)
            r_ = 0.2
        color[box], thin[box], rough[box], height[box] = c, a_, r_, 0
        normal[box] = (0.5, 0.5, 1)
    filled[SIZE - rows:] = True

# ---- Relief into the tangent normals ----
gx = np.linalg.norm(np.roll(P, -1, 1) - np.roll(P, 1, 1), axis=-1) / 2
gy = np.linalg.norm(np.roll(P, -1, 0) - np.roll(P, 1, 0), axis=-1) / 2
same = lambda a, k: (np.roll(part, 1, a) == part) & (np.roll(part, -1, a) == part) & (k < 0.02) & (k > 1e-5) & baked
dx = np.where(same(1, gx), (np.roll(height, -1, 1) - np.roll(height, 1, 1)) / (2 * np.maximum(gx, 1e-5)), 0)
dy = np.where(same(0, gy), (np.roll(height, -1, 0) - np.roll(height, 1, 0)) / (2 * np.maximum(gy, 1e-5)), 0)
nm = normal * 2 - 1
nm[~filled] = (0, 0, 1)
nm[..., 0] -= np.clip(dx, -1.2, 1.2)
nm[..., 1] -= np.clip(dy, -1.2, 1.2)
nm /= np.linalg.norm(nm, axis=-1, keepdims=True) + 1e-9


def bleed_out(a, mask):
    """Fill the gaps from their nearest neighbours, through a pyramid."""
    w = mask.astype(np.float32)
    levels = [(a * w[..., None], w)]
    while levels[-1][1].shape[0] % 2 == 0:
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
rgba = bleed_out(np.dstack([srgb(np.clip(color, 0, 1)), np.clip(thin, 0, 1)]).astype(np.float32), filled)
nrm = bleed_out(np.dstack([nm * 0.5 + 0.5, np.clip(rough, 0.06, 1)]).astype(np.float32), filled)
half = nrm.reshape(SIZE // 2, 2, SIZE // 2, 2, 4).mean((1, 3))
n3 = half[..., :3] * 2 - 1
half[..., :3] = n3 / (np.linalg.norm(n3, axis=-1, keepdims=True) + 1e-9) * 0.5 + 0.5
for a, k in ((rgba, 'color'), (half, 'normal')):
    Image.fromarray((np.clip(a[::-1], 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA').save(f'{out}/{name}-whole_{k}.png')
ship(arrays, name, 'whole', g['pos'], g['nor'], g['uv'], g['weights'], g['part'], g['region'], g['idx'], bones=S.skeleton(), pores=getattr(S, 'PORES', 9.0))
print('BUILT', name, 'painted', round(float(filled.mean()), 3), 'triangles', len(g['idx']))
