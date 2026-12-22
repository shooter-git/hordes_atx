"""python3 paint.py <creature> <forged dir> <arrays dir> <sheets dir>

Paints what forge.py baked and hands it to pack.mjs:
  <creature>-body_color.png    paint; alpha is how thin the skin is there
  <creature>-body_normal.png   relief; alpha is roughness, low where wet
"""
import importlib.util
import os
import sys

import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
from noise import fbm, ridge, step, value  # noqa: E402
from ship import ship  # noqa: E402

name, raw, arrays, sheets = sys.argv[1:5]
os.makedirs(sheets, exist_ok=True)
spec = importlib.util.spec_from_file_location('form', f'{HERE}/{name}/form.py')
form = importlib.util.module_from_spec(spec)
spec.loader.exec_module(form)
g = np.load(f'{raw}/{name}.npz', allow_pickle=False)
names = [str(n) for n in g['names']]
info = np.load(f'{raw}/{name}_info.npy').astype(np.float32)
P = np.load(f'{raw}/{name}_where.npy')
normal = np.load(f'{raw}/{name}_normal.npy').astype(np.float32)
SIZE = P.shape[0]
baked = P[..., 0] > 0.5
P = P - 4.0
part = np.where(baked, np.round(info[..., 1] * 32).astype(int) - 1, -1)
AO = np.clip(info[..., 0], 0, 1)
THIN = np.clip(1 - info[..., 2], 0, 1)

lin1 = lambda c: np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
lin = lambda h: lin1(np.array([(h >> 16) & 255, (h >> 8) & 255, h & 255]) / 255).astype(np.float32)
mix = lambda a, b, t: a + (b - a) * np.asarray(t, np.float32)[..., None]
flat = lambda n, h: np.broadcast_to(lin(h), (n, 3)).astype(np.float32).copy()
vec = lambda *a: np.array(a, np.float32)


class Paint:
    """One part's texels: c colour, r roughness, h extra relief (metres), t thinness."""

    def __init__(s, k):
        s.m = part == names.index(k)
        s.p = P[s.m]
        s.n = len(s.p)
        s.ao = AO[s.m]
        s.c, s.r, s.h, s.t = flat(s.n, 0x808080), np.full(s.n, 0.8, np.float32), np.zeros(s.n, np.float32), np.zeros(s.n, np.float32)

    def lay(s, colour, k, rough=None):
        """Lays a colour (hex, or one for each texel) over what is there."""
        s.c = mix(s.c, lin(colour) if isinstance(colour, int) else colour, k)
        if rough is not None:
            s.r = s.r + (rough - s.r) * np.asarray(k, np.float32)

    def tint(s, rgb, k):
        s.c = mix(s.c, s.c * vec(*rgb), k)


COLOR = np.zeros((SIZE, SIZE, 3), np.float32)
ROUGH, HEIGHT, LIGHT = np.full((SIZE, SIZE), 0.8, np.float32), np.zeros((SIZE, SIZE), np.float32), np.zeros((SIZE, SIZE), np.float32)

PAINTED = np.zeros((SIZE, SIZE), bool)


def done(s, cavity=0.55):
    PAINTED[s.m] = True
    # Dirt and shade settle where the air can't reach.
    s.c = s.c * (1 - cavity * (1 - s.ao) ** 1.2)[:, None]
    COLOR[s.m], ROUGH[s.m], HEIGHT[s.m], LIGHT[s.m] = np.clip(s.c, 0, 1), np.clip(s.r, 0.05, 1), s.h, np.clip(s.t, 0, 1)


def runs(p, seed, width=60, length=3.0):
    """Streaks of something that ran down."""
    return fbm(p * vec(1, length / width, 1) * width, 1, 4, seed)


def gore(s, k, seed, wet=0.2):
    """Raw flesh, k deep."""
    strand = ridge(s.p * vec(1, 0.5, 1), 190, 3, seed)
    meat = mix(flat(s.n, 0x6e1511), lin(0x22060a), step(0.75, 0.25, strand))
    meat = mix(meat, lin(0xa87450), step(0.76, 0.92, strand) * 0.5)
    s.lay(meat, k, wet)
    s.h += k * (strand - 0.5) * 0.0016


def blood(s, k, seed):
    dark = mix(flat(s.n, 0x54090a), lin(0x220806), step(0.35, 0.65, fbm(s.p, 34, 3, seed)))
    s.lay(dark, k * 0.92, 0.30)


def dead(s, base, blush, vein, seed):
    """Skin with nothing alive under it."""
    p = s.p
    s.c = flat(s.n, base) * (0.78 + 0.44 * fbm(p, 95, 4, seed))[:, None]
    s.tint((1.10, 0.90, 0.70), step(0.42, 0.72, fbm(p, 7, 3, seed + 1)) * 0.8)
    s.tint((0.72, 0.78, 0.74), step(0.46, 0.74, fbm(p, 13, 3, seed + 2)) * 0.8)
    s.lay(blush, step(0.52, 0.80, fbm(p, 10, 4, seed + 3)) * 0.55)
    # Pressure marks where the bone is close and thin: yellow, then plum.
    s.lay(vein, step(0.86, 0.985, ridge(p + 0.014 * fbm(p, 26, 2, 5)[:, None], 17, 3, seed + 4)) * step(0.40, 0.60, fbm(p, 6, 2, seed + 5)) * 0.62)
    s.r = 0.56 + 0.22 * (fbm(p, 40, 3, seed + 6) - 0.5)
    s.h += (fbm(p, 420, 2, seed + 7) - 0.5) * 0.0004
    s.t = THIN[s.m] * 0.35
    freckle = step(0.80, 0.90, value(p, 260, seed + 8)) * step(0.45, 0.6, fbm(p, 8, 2, seed + 9))
    s.lay(0x2c241f, freckle * 0.6)


def eyes(iris, white, pupil, dull):
    """Both eyes; the pupil looks along -z."""
    for i, e in enumerate(form.EYES):
        s = Paint(f'eye{i}')
        q = (s.p - np.asarray(e, np.float32)) / form.EYE_R
        a = np.degrees(np.arccos(np.clip(-q[:, 2] / np.maximum(np.linalg.norm(q, axis=1), 1e-6), -1, 1)))
        ang = np.arctan2(q[:, 1], q[:, 0])
        s.c = flat(s.n, white)
        s.lay(0x6e1a14, step(0.72, 0.95, ridge(s.p, 260, 3, 5 + i)) * step(24, 46, a) * 0.85)
        s.lay(0x7d3a2a, step(52, 78, a) * 0.8)
        ray = fbm(np.stack([np.cos(ang) * 3, np.sin(ang) * 3, a * 0.03], 1), 3, 3, 9)
        s.lay(iris, step(27, 24, a))
        s.c = np.where((a < 26)[:, None], s.c * (0.6 + 0.9 * ray)[:, None], s.c)
        s.lay(0x0c0b0a, step(28, 26, a) * step(22, 26, a) * 0.8)
        s.lay(0x040404, step(pupil + 1.5, pupil - 0.5, a))
        s.lay(0xaeb4ae, dull * step(0.35, 0.7, fbm(s.p, 90, 3, 11 + i)) * step(32, 20, a))
        s.r[:] = 0.10
        done(s, 0.3)


def teeth(seed):
    for k in ('upper', 'lower'):
        s = Paint(k)
        q = (s.p - form.DST) / form.SCALE + form.SRC
        ly = form.A.face(form.HEAD['face'])['lips']
        edge = np.abs(q[:, 1] - ly - np.interp(-q[:, 2], [0.03, 0.06, 0.088, 0.1], [0.019, 0.0125, 0.0035, 0.0]))
        s.c = mix(flat(s.n, 0xb09a6c), lin(0x5b4122), step(0.40, 0.70, fbm(s.p, 120, 3, seed)))
        s.lay(0x2e1c10, step(0.66, 0.90, fbm(s.p, 260, 2, seed + 1)) * 0.7)
        gum = step(0.0080, 0.0112, edge)
        gore(s, gum, seed + 2)
        s.lay(0x3a0a0a, step(0.0056, 0.0090, edge) * 0.55, 0.2)
        s.r = np.where(gum > 0.5, 0.2, 0.28)
        done(s, 0.75)


def inside(k='mouth', seed=40):
    s = Paint(k)
    gore(s, np.ones(s.n), seed)
    s.c *= 0.45
    done(s, 0.8)


def metal(k, tone=0x8d8f8e, rust=0.5):
    s = Paint(k)
    s.c = flat(s.n, tone) * (0.8 + 0.4 * fbm(s.p, 200, 3, 60))[:, None]
    s.r = 0.28 + 0.2 * fbm(s.p, 90, 3, 61)
    s.lay(0x4c2411, step(0.50, 0.72, fbm(s.p, 60, 4, 62)) * rust, 0.85)
    done(s, 0.7)


def cloth(k, tone, seed, weave=900):
    s = Paint(k)
    p = s.p
    s.c = flat(s.n, tone) * (0.62 + 0.70 * fbm(p, 22, 4, seed))[:, None]
    w = value(p * vec(1, 1, 1), weave, seed + 1)
    s.c *= (0.86 + 0.28 * w)[:, None]
    s.h += (w - 0.5) * 0.0005
    s.r[:] = 0.88
    # Dust on whatever faces up or stands proud; damp where it hangs.
    s.lay(0x8b7f6a, step(0.55, 0.85, fbm(p, 9, 3, seed + 2)) * 0.32 * s.ao)
    s.lay(0x1a1512, step(0.52, 0.76, fbm(p * vec(1, 0.5, 1), 15, 4, seed + 3)) * 0.55)
    return s


def spire():
    j = lambda b: np.asarray(form.J[b][1], np.float32)
    side = lambda p: p * np.stack([np.where(p[:, 0] < 0, -1.0, 1.0), np.ones(len(p)), np.ones(len(p))], 1).astype(np.float32)

    s = Paint('skin')
    p, q = s.p, side(s.p)
    # The colour of the stone it lives on.
    dead(s, 0x877c6d, 0x5e3b40, 0x322f49, 100)
    s.t = np.maximum(s.t, THIN[s.m] * step(2.42, 2.36, p[:, 1]) * (np.abs(p[:, 0]) < 0.13) * step(1.95, 2.0, p[:, 1]) * 0.6)
    # Rain has run down it for months, and dried chalk with it.
    limb = (np.abs(p[:, 0]) > 0.22) & (p[:, 1] > 1.2)
    along = np.where(limb, np.abs(p[:, 0]) * 0.8 + p[:, 1] * 0.55, p[:, 1])
    streak = fbm(np.stack([p[:, 0] * np.where(limb, 0.4, 1), along * 0.05, p[:, 2]], 1), 48, 4, 110)
    s.lay(0x2b2721, step(0.46, 0.70, streak) * 0.72, 0.62)
    s.lay(0xb9b09e, step(0.62, 0.84, 1 - streak) * 0.34, 0.92)
    # Soaked dark in the hollows and along the back, where nothing dries.
    s.lay(0x3b2b2a, step(0.80, 0.45, s.ao) * 0.55, 0.40)
    s.lay(0x40302f, step(0.02, 0.10, p[:, 2]) * step(0.40, 0.66, fbm(p, 15, 4, 116)) * (p[:, 1] > 1.6) * 0.5, 0.5)
    # Hands and feet black with soot off the ledges, and what they have been in.
    reach = np.linalg.norm(q - j('wristR'), axis=1)
    out = step(0.05, 0.50, (q - j('wristR')) @ ((j('clawR') - j('wristR')) / np.linalg.norm(j('clawR') - j('wristR')))) * (limb & (reach < 1.0))
    grime = np.maximum(out, step(0.55, 0.10, p[:, 1]))
    s.lay(0x1d1916, grime * (0.55 + 0.45 * step(0.35, 0.6, fbm(p, 26, 3, 111))) * 0.88, 0.62)
    blood(s, step(0.30, 0.62, out) * step(0.44, 0.60, fbm(p * vec(1, 0.4, 1), 42, 4, 112)) * 0.9, 113)
    # Raw lines where the harness straps have grown in, and at every split joint.
    for b in ('foreR', 'wristR', 'handR', 'shinR', 'hockR'):
        d = np.linalg.norm(q - j(b), axis=1)
        s.lay(0x7a4038, step(0.085, 0.030, d) * step(0.40, 0.62, fbm(p, 50, 3, 114)) * 0.55)
    strap = step(0.040, 0.022, np.abs(p[:, 1] - 2.60 + 0.06 * p[:, 2])) * (np.abs(p[:, 0]) < 0.17)
    s.lay(0x6e2620, strap * (0.4 + 0.6 * step(0.4, 0.6, fbm(p, 70, 3, 115))) * 0.8, 0.4)
    # The face.
    f = (p - form.DST) / form.SCALE + form.SRC
    A = form.A
    look = A.face(form.HEAD['face'])
    on = (p[:, 1] > 3.10) & (f[:, 2] < 0.01)
    for sx in (-1, 1):
        d = np.hypot((f[:, 0] - sx * look['eye']) / 1.25, f[:, 1] - A.EYE_Y - 0.001)
        s.lay(0x2a1a1f, on * step(0.034, 0.013, d) * 0.88, 0.45)
        s.lay(0x5e1712, on * step(0.0175, 0.0125, d) * 0.9, 0.22)
    ly = look['lips']
    tear = ly - 0.001 + np.interp(-f[:, 2], [0.0, 0.024, 0.056, 0.086, 0.106], [0.030, 0.021, 0.012, 0.004, 0.0])
    gap = np.abs(f[:, 1] - tear) + 0.006 * (fbm(p, 130, 3, 120) - 0.5)
    gore(s, on * step(0.0125, 0.0070, gap) * (np.abs(f[:, 0]) > 0.022), 121)
    s.lay(0x33100f, on * step(0.022, 0.010, gap) * 0.7, 0.35)
    s.lay(0x4a2524, on * step(0.012, 0.006, np.abs(f[:, 1] - ly)) * (np.abs(f[:, 0]) < 0.03) * 0.8, 0.35)
    # What runs from it: chin, throat and down between the straps.
    below = np.clip(tear - f[:, 1], 0, 1)
    run = fbm(np.stack([p[:, 0], p[:, 1] * 0.06, p[:, 2]], 1), 85, 4, 122)
    s_run = step(0.46, 0.62, run + 0.16 * step(0.10, 0.0, below)) * step(0.62, 0.10, below) * (f[:, 1] < tear) * step(0.03, -0.02, p[:, 2]) * (np.abs(p[:, 0]) < 0.10) * (p[:, 1] > 2.5)
    blood(s, s_run * 0.95, 123)
    # A crown of old scabs where it has hung by its hair.
    s.lay(0x35201a, step(3.30, 3.37, p[:, 1]) * step(0.50, 0.60, fbm(p, 120, 4, 124)) * 0.75, 0.6)
    s.lay(0x4a2a33, step(3.26, 3.36, p[:, 1]) * step(0.84, 0.97, ridge(p, 26, 3, 125)) * 0.5)
    done(s, 0.72)

    s = Paint('flaps')
    dead(s, 0x6d4640, 0x4f1f20, 0x2c1018, 130)
    vein = step(0.80, 0.97, ridge(s.p + 0.02 * fbm(s.p, 14, 2, 5)[:, None], 13, 4, 131))
    s.lay(0x4c1014, vein * 0.85)
    s.t = 0.62 - 0.42 * vein
    s.r = 0.42 + 0.3 * fbm(s.p, 30, 3, 132)
    done(s, 0.3)

    s = cloth('trousers', 0x3b4654, 140)
    blood(s, step(0.60, 0.72, fbm(s.p, 14, 4, 145)) * 0.7, 146)
    done(s, 0.6)

    s = Paint('harness')
    p = s.p
    s.c = flat(s.n, 0xd9560f) * (0.72 + 0.5 * fbm(p, 30, 4, 150))[:, None]
    stitch = np.sin(p[:, 1] * 900) * np.sin((p[:, 0] + p[:, 2]) * 900)
    s.h += stitch * 0.0003
    s.r[:] = 0.75
    s.lay(0x2a211a, step(0.44, 0.70, fbm(p, 17, 4, 151)) * 0.72)
    s.lay(0xc7b8a0, step(0.60, 0.80, fbm(p, 55, 3, 152)) * 0.35)
    # Skin creeping over its edges.
    s.lay(0x8d7a6c, step(0.58, 0.66, fbm(p, 21, 3, 153)) * 0.85, 0.5)
    blood(s, step(0.60, 0.74, fbm(p, 24, 4, 154)) * 0.6, 155)
    done(s, 0.7)

    s = Paint('claws')
    s.c = mix(flat(s.n, 0x2a221c), lin(0x6e5a44), step(0.50, 0.85, fbm(s.p * vec(1, 0.4, 1), 120, 3, 160)))
    s.r[:] = 0.30
    blood(s, step(0.52, 0.66, fbm(s.p, 60, 3, 161)) * 0.8, 162)
    done(s, 0.6)

    s = Paint('glass')
    s.c = flat(s.n, 0x3e6f72) * (0.6 + 0.9 * fbm(s.p, 40, 2, 170))[:, None]
    s.lay(0xb9d6d2, step(0.80, 0.95, ridge(s.p, 60, 3, 171)) * 0.7)
    s.r[:] = 0.06
    s.t = 0.6 + 0 * s.t
    blood(s, step(0.60, 0.70, fbm(s.p, 45, 3, 172)) * 0.7, 173)
    done(s, 0.3)

    metal('metal')
    s = cloth('rope', 0xa99d80, 180, 1400)
    fleck = step(0.62, 0.72, value(s.p, 150, 184))
    s.lay(0x274f8d, fleck * 0.8)
    done(s, 0.8)
    inside()
    teeth(190)
    eyes(0x8a9a94, 0xb9b7a4, 5.0, 0.35)


def howler():
    A = form.A
    s = Paint('skin')
    p = s.p
    dead(s, 0xa8917c, 0x7c3f3f, 0x3d2f4e, 200)
    f = (p - form.DST) / form.SCALE + form.SRC
    look = A.face(form.HEAD['face'])
    on = (p[:, 1] > 1.74) & (f[:, 2] < 0.012)
    for sx in (-1, 1):
        d = np.hypot((f[:, 0] - sx * look['eye']) / 1.2, f[:, 1] - A.EYE_Y - 0.001)
        s.lay(0x351c20, on * step(0.036, 0.013, d) * 0.85, 0.42)
        s.lay(0x661812, on * step(0.0180, 0.0125, d) * 0.9, 0.2)
        # What has run from its eyes.
        weep = on * (np.abs(f[:, 0] - sx * look['eye']) < 0.012) * step(0.42, 0.58, fbm(np.stack([p[:, 0], p[:, 1] * 0.05, p[:, 2]], 1), 170, 3, 203)) * (f[:, 1] < A.EYE_Y) * step(0.075, 0.02, A.EYE_Y - f[:, 1])
        s.lay(0x2b0c0b, weep * 0.85, 0.3)
        # Deaf: it bled from the ears and nobody wiped it.
        ear = np.hypot(f[:, 2] - 0.012, np.minimum(0, f[:, 1] - A.EYE_Y + 0.02) * 0.30 + np.maximum(0, f[:, 1] - A.EYE_Y + 0.02))
        blood(s, (p[:, 1] > 1.62) * (f[:, 0] * sx > 0.052) * step(0.030, 0.012, ear) * step(0.34, 0.50, fbm(p * vec(1, 0.2, 1), 90, 3, 204)), 205)
    # Lips split by the width of it.
    ly = look['lips']
    m = np.hypot(f[:, 0] / 1.05, np.where(f[:, 1] > ly, (f[:, 1] - ly) * 1.8, (f[:, 1] - ly) * 0.75))
    gore(s, on * step(0.044, 0.034, m + 0.008 * (fbm(p, 120, 3, 206) - 0.5)) * (f[:, 2] < -0.05), 207)
    s.lay(0x45201e, on * step(0.056, 0.040, m) * (f[:, 2] < -0.045) * 0.6, 0.35)
    # The parted chest: raw at the edges, and bruised a hand's breadth out.
    wide = np.abs(p[:, 0]) - form.gap(p[:, 1])
    front = (p[:, 2] < 0.0) * step(1.10, 1.16, p[:, 1]) * step(1.76, 1.70, p[:, 1])
    ragged = 0.024 * (fbm(p, 55, 4, 208) - 0.5)
    s.lay(0x5a2430, front * step(0.110, 0.030, wide + ragged) * 0.75, 0.42)
    gore(s, front * step(0.034, 0.016, wide + ragged), 209)
    # Down the throat, where the pipe runs open.
    pipe = (np.abs(p[:, 0]) < 0.040) * (p[:, 2] < 0.02) * step(1.62, 1.68, p[:, 1]) * step(1.86, 1.80, p[:, 1])
    gore(s, pipe * step(0.030, 0.018, np.abs(p[:, 0]) + ragged), 210)
    # Skin stretched to the roots of the lungs.
    back = (p[:, 2] > 0.04) * step(0.20, 0.08, np.hypot(np.abs(p[:, 0]) - 0.10, p[:, 1] - 1.60))
    s.lay(0x74302f, back * 0.6, 0.35)
    run = fbm(np.stack([p[:, 0], p[:, 1] * 0.06, p[:, 2]], 1), 70, 4, 211)
    blood(s, step(0.47, 0.64, run) * (p[:, 2] < 0.02) * step(0.85, 1.05, p[:, 1]) * step(1.86, 1.70, p[:, 1]) * (np.abs(p[:, 0]) < 0.15) * 0.9, 212)
    # A tan line where a watch was, and a stamp nobody washed off.
    hands = (np.abs(p[:, 0]) > 0.72) * (p[:, 1] < 1.12)
    s.lay(0x2a1c18, hands * step(0.38, 0.62, fbm(p, 30, 4, 213)) * 0.75, 0.6)
    s.lay(0x2b2018, step(0.16, 0.03, p[:, 1]) * 0.8, 0.7)
    done(s, 0.75)

    s = Paint('sacs')
    p = s.p
    # Lung drawn thin as a drumhead: rose, slate and marbled, with the sky behind it.
    s.c = mix(flat(s.n, 0xb4695f), lin(0x7d5a68), step(0.35, 0.70, fbm(p, 9, 4, 220)))
    marble = step(0.70, 0.95, ridge(p + 0.02 * fbm(p, 20, 2, 5)[:, None], 34, 3, 221))
    s.lay(0xd6a78e, marble * 0.6)
    vein = step(0.74, 0.97, ridge(p + 0.03 * fbm(p, 9, 2, 6)[:, None], 7, 3, 84))
    fine = step(0.80, 0.97, ridge(p + 0.02 * fbm(p, 15, 2, 7)[:, None], 22, 3, 222))
    s.lay(0x4a0d1c, np.maximum(vein * 0.92, fine * 0.55))
    s.lay(0x2a2024, step(0.62, 0.80, fbm(p, 26, 4, 223)) * 0.5)
    s.t = np.clip(0.98 - 0.75 * vein - 0.3 * fine, 0.1, 1) * step(1.58, 1.68, p[:, 1])
    s.r = 0.20 + 0.12 * fbm(p, 30, 3, 224)
    done(s, 0.45)

    s = Paint('strings')
    grain = ridge(s.p * vec(1, 0.08, 1), 260, 3, 230)
    s.c = mix(flat(s.n, 0xc7a27c), lin(0x7e2a22), step(0.30, 0.62, fbm(s.p * vec(1, 0.3, 1), 24, 3, 231)))
    s.c *= (0.6 + 0.6 * grain)[:, None]
    s.h += (grain - 0.5) * 0.0010
    s.r[:] = 0.16
    s.t = 0.5 + 0 * s.t
    done(s, 0.6)

    s = Paint('bone')
    s.c = mix(flat(s.n, 0xcbb78f), lin(0x7b5a36), step(0.40, 0.70, fbm(s.p, 50, 4, 240)))
    s.r[:] = 0.42
    blood(s, step(0.42, 0.62, fbm(s.p, 32, 4, 241)) * 0.85, 242)
    done(s, 0.75)

    s = Paint('hollow')
    gore(s, np.ones(s.n), 250)
    s.c *= 0.55
    done(s, 0.85)

    s = cloth('shirt', 0x39464c, 260)
    p = s.p
    # A plaid western shirt, its yoke piped in what was white.
    check = np.maximum(step(0.60, 0.86, np.abs(np.sin(p[:, 1] * 62))), step(0.60, 0.86, np.abs(np.sin((p[:, 0] + 0.5 * p[:, 2]) * 62))))
    s.c = mix(s.c, s.c * vec(0.34, 0.36, 0.42), check * 0.75)
    # One thin ochre thread in the check, worn through in places.
    s.lay(0x9a7a45, step(0.988, 0.998, np.abs(np.sin(p[:, 1] * 31 + 0.7))) * step(0.36, 0.56, fbm(p, 24, 3, 264)) * 0.6)
    s.lay(0xc7b89c, step(0.0060, 0.0035, np.abs(p[:, 1] - 1.60 + 0.35 * np.abs(p[:, 0]))) * 0.8)
    blood(s, np.maximum(step(0.14, 0.04, wideof(p)) * (p[:, 2] < 0.02), step(0.50, 0.66, fbm(p, 12, 4, 261))) * step(0.38, 0.56, fbm(p, 30, 4, 262)) * 0.95, 263)
    done(s, 0.65)

    s = cloth('jeans', 0x34404f, 270)
    p = s.p
    s.lay(0x7d8a92, step(0.35, 0.85, fbm(p, 14, 4, 274)) * step(0.50, 0.80, p[:, 1]) * step(0.02, -0.06, p[:, 2]) * 0.32)
    s.lay(0x2c241c, step(0.62, 0.15, p[:, 1]) * (0.5 + 0.5 * step(0.35, 0.65, fbm(p, 16, 4, 277))) * 0.8)
    blood(s, step(0.80, 1.05, p[:, 1]) * (p[:, 2] < 0.03) * step(0.42, 0.60, fbm(p * vec(1, 0.3, 1), 26, 4, 275)) * 0.85, 276)
    done(s, 0.65)

    s = Paint('boot')
    s.c = flat(s.n, 0x5a3620) * (0.6 + 0.8 * fbm(s.p, 30, 4, 280))[:, None]
    tool = ridge(s.p * vec(1, 0.6, 1), 44, 2, 281)
    s.lay(0xa9764a, step(0.82, 0.95, tool) * step(0.10, 0.13, s.p[:, 1]) * 0.6)
    s.r = 0.42 + 0.35 * fbm(s.p, 25, 3, 282)
    s.lay(0x8b7f6a, step(0.09, 0.02, s.p[:, 1]) * 0.7, 0.95)
    done(s, 0.7)

    s = Paint('metal')
    brass = step(0.050, 0.040, np.hypot(s.p[:, 0], (s.p[:, 1] - 1.088) * 1.3)) * (s.p[:, 2] < -0.095)
    s.c = mix(flat(s.n, 0x2c1a10), lin(0xb99a58), brass)
    s.r = np.where(brass > 0.5, 0.24, 0.7) + 0.2 * (fbm(s.p, 80, 3, 290) - 0.5)
    s.h += brass * (ridge(s.p, 90, 2, 291) - 0.5) * 0.0010
    done(s, 0.7)

    s = Paint('mic')
    d = np.linalg.norm(s.p - np.asarray(form.MIC_HEAD, np.float32), axis=1)
    s.c = flat(s.n, 0x141416)
    s.r[:] = 0.6
    grille = step(0.034, 0.030, d)
    s.lay(0x8f9293, grille, 0.3)
    s.h += grille * (np.sin(s.p[:, 0] * 1900) * np.sin(s.p[:, 1] * 1900)) * 0.0004
    blood(s, step(0.07, 0.03, d) * step(0.40, 0.58, fbm(s.p, 60, 3, 295)) * 0.8, 296)
    done(s, 0.6)

    s = Paint('bands')
    hue = np.floor(fbm(np.round(s.p * vec(1, 1, 0) * 60), 1, 1, 300) * 5).astype(int) % 5
    s.c = np.stack([lin(h) for h in (0xd2256f, 0x1f9fa8, 0xe0b021, 0x6b2fa0, 0x3aa04a)])[hue]
    s.lay(0x2a211a, step(0.40, 0.70, fbm(s.p, 60, 3, 301)) * 0.6)
    s.r[:] = 0.7
    done(s, 0.7)

    s = Paint('hair')
    strand = ridge(s.p * vec(1, 0.12, 1), 230, 3, 310)
    s.c = flat(s.n, 0x2a1d15) * (0.5 + 1.1 * strand)[:, None]
    s.h += (strand - 0.5) * 0.0016
    s.r = 0.40 + 0.2 * fbm(s.p, 40, 2, 311)
    done(s, 0.7)
    inside()
    teeth(320)
    eyes(0xb8b2a0, 0xc2b8a4, 3.5, 0.75)


def wideof(p):
    return np.maximum(0, np.abs(p[:, 0]) - form.gap(p[:, 1]))


globals()[name]()
for k in [n for n in names if n.startswith('stump')]:
    s = Paint(k)
    gore(s, np.ones(s.n), 500, 0.16)
    done(s, 0.6)

# The bake's margin carries blurred part numbers nothing answered to: black
# combs round every island, unless what was painted is run out over them.
baked &= PAINTED

# ---- Paint's own relief, on top of the sculpt's ----
# Its slope across the sheet, in metres a texel, from the positions themselves.
dx = np.linalg.norm(np.roll(P, -1, 1) - P, axis=-1)
scale = np.median(dx[baked & np.roll(baked, -1, 1) & (part == np.roll(part, -1, 1)) & (dx < 0.02)])
gx = np.where(part == np.roll(part, -1, 1), np.roll(HEIGHT, -1, 1) - HEIGHT, 0) / scale
gy = np.where(part == np.roll(part, -1, 0), np.roll(HEIGHT, -1, 0) - HEIGHT, 0) / scale
n = normal * 2 - 1
n[~baked] = (0, 0, 1)
n[..., 0] -= np.clip(gx, -0.7, 0.7)
n[..., 1] -= np.clip(gy, -0.7, 0.7)
n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)

# Run every island's edge outward so the smaller copies never bleed.
full = np.concatenate([COLOR, LIGHT[..., None], n, ROUGH[..., None]], -1)
have = baked.copy()
for _ in range(24):
    total, count = np.zeros_like(full), np.zeros((SIZE, SIZE), np.float32)
    for ax, by in ((0, 1), (0, -1), (1, 1), (1, -1)):
        h = np.roll(have, by, ax)
        total += np.where(h[..., None], np.roll(full, by, ax), 0)
        count += h
    new = ~have & (count > 0)
    full[new] = total[new] / count[new][:, None]
    have |= new
full[~have] = full[baked].mean(0)
srgb = lambda c: np.where(c < 0.0031308, c * 12.92, 1.055 * np.maximum(c, 1e-9) ** (1 / 2.4) - 0.055)
byte = lambda a: np.clip(np.round(a * 255), 0, 255).astype(np.uint8)[::-1]
# SHEET is the size the game gets; the bake is made larger and brought down to it.
SHEET = int(os.environ.get('SHEET', SIZE))
# The relief can be smaller: pores and creases come from the shared tile.
RELIEF = int(os.environ.get('RELIEF', SHEET))


def sized(a, to):
    # Each channel by itself: Pillow would weigh paint by its alpha, which here is not cover.
    return Image.merge('RGBA', [Image.fromarray(a[..., i]).resize((to, to), Image.LANCZOS) for i in range(4)])
sized(byte(np.concatenate([srgb(full[..., :3]), full[..., 3:4]], -1)), SHEET).save(f'{sheets}/{name}-body_color.png')
nn = full[..., 4:7] / np.maximum(np.linalg.norm(full[..., 4:7], axis=-1, keepdims=True), 1e-6)
sized(byte(np.concatenate([nn * 0.5 + 0.5, full[..., 7:8]], -1)), RELIEF).save(f'{sheets}/{name}-body_normal.png')

# ---- Mesh ----
bones = [str(b) for b in g['bones']]
parents, heads = g['parents'], g['heads']
top = np.array(bones)[g['weights'].argmax(1)]
which = np.array(names)[g['part']]
region = np.array([form.region(k, b) for k, b in zip(which, top)])
tear = np.array([form.tearable(k, b) for k, b in zip(which, top)])
ship(arrays, name, 'body', g['pos'], g['nor'], g['uv'], g['weights'], tear, region, g['idx'],
     bones=[(b, None if q < 0 else bones[q], heads[i] - (heads[q] if q >= 0 else 0)) for i, (b, q) in enumerate(zip(bones, parents))], pores=form.PORES)
print('painted', name, 'texel', round(float(scale) * 1000, 2), 'mm', 'covered', round(float(baked.mean()), 3))
