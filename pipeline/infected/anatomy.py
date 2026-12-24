"""The infected's bodies and heads, sculpted as signed distance fields.

Everything is authored on the game's bind skeleton (src/horde.ts). The arms
are sculpted hanging, then swung out by SPREAD so cloth can drape between arm
and ribs; build.py swings them back before export.
"""
import numpy as np
from sdf import Field, ball, bone, frame, mirror, slab, turned, vec

SPREAD = 0.72
HIP, KNEE, ANKLE = (0.099, 0.87, 0), (0.099, 0.47, 0), (0.099, 0.087, 0)


def joints(b):
    s = b['shoulder']
    return dict(shoulder=(s, 1.365, 0), elbow=(s + 0.036, 1.073, 0), wrist=(s + 0.040, 0.828, -0.012))


def swing(side=1):
    return frame(0, 0, side * SPREAD)


def arm_shapes(b):
    """One right arm (x > 0) hanging in the bind pose."""
    j, m, w = joints(b), b['muscle'], b['fat']
    S, E, W = j['shoulder'], j['elbow'], j['wrist']
    x = S[0]
    t = 1 + 0.35 * w
    out = [
        (ball((x - 0.004, 1.345, 0.002), (0.050 * m * t, 0.078, 0.055 * m * t), (0, 0, -0.12)), 0.03),
        (bone(S, E, 0.043 * m * t, 0.033 * t), 0.03),
        (ball((x + 0.014, 1.215, -0.016), (0.031 * m * t, 0.082, 0.031 * m * t)), 0.02),
        (ball((x + 0.018, 1.225, 0.020), (0.031 * m * t, 0.088, 0.027 * m * t)), 0.02),
        (ball((E[0], E[1], 0.016), (0.029, 0.028, 0.026)), 0.016),
        (bone(E, W, 0.036 * t, 0.0215), 0.022),
        (ball((E[0] + 0.007, 1.005, -0.006), (0.034 * m * t, 0.080, 0.037 * m * t)), 0.02),
        (ball((E[0] - 0.008, 0.99, 0.008), (0.026 * m * t, 0.085, 0.030 * m)), 0.02),
        # The wrist's two bone ends.
        (ball((W[0] + 0.010, W[1] + 0.012, 0.012), 0.0125), 0.012),
        (ball((W[0], W[1] + 0.010, -0.026), 0.014), 0.012),
    ]
    out += hand_shapes(W, b['claw'])
    return out


def hand_shapes(W, claw):
    """The palm faces the thigh. Fingers half curled, bony at the joints."""
    x, y, z = W
    out = [
        (ball((x - 0.001, y - 0.045, z - 0.004), (0.0135, 0.046, 0.037)), 0.014),
        (bone((x, y + 0.005, z), (x, y - 0.045, z - 0.004), 0.020, 0.016, (0.85, 1, 1.5)), 0.014),
        (ball((x - 0.010, y - 0.034, z - 0.026), (0.012, 0.028, 0.014), (0.35, 0, 0)), 0.012),
    ]
    spread = [(-0.029, 0.082, 0.93), (-0.0095, 0.088, 1.05), (0.0095, 0.084, 0.99), (0.027, 0.075, 0.79)]
    for i, (dz, dy, size) in enumerate(spread):
        a = np.array([x + 0.002, y - dy, z - 0.004 + dz * 0.92])
        curl = 0.16 + claw * (0.42 + 0.07 * i)
        out.append((ball(a + (0.0035, 0, 0), (0.0088, 0.0105, 0.0098)), 0.007))
        for length, r in ((0.041, 0.0078), (0.027, 0.0069), (0.022, 0.0060)):
            d = np.array([-np.sin(curl), -np.cos(curl), 0.10 * dz / 0.03])
            e = a + d / np.linalg.norm(d) * length * size
            out.append((bone(a, e, r, r * 0.88), 0.004))
            out.append((ball(e, r * 1.09), 0.004))
            a, curl = e, curl + claw * 0.72 + 0.10
    a = np.array([x - 0.006, y - 0.018, z - 0.030])
    for d, length, r in (((-0.30, -0.70, -0.66), 0.044, 0.0112), ((-0.34, -0.82, -0.42), 0.032, 0.0088), ((-0.30, -0.93, -0.12), 0.025, 0.0078)):
        d = np.array(d)
        e = a + d / np.linalg.norm(d) * length
        out.append((bone(a, e, r, r * 0.86), 0.007))
        a = e
    return out


def nails(W, claw):
    x, y, z = W
    out = []
    spread = [(-0.029, 0.082, 0.93), (-0.0095, 0.088, 1.05), (0.0095, 0.084, 0.99), (0.027, 0.075, 0.79)]
    for i, (dz, dy, size) in enumerate(spread):
        a = np.array([x + 0.002, y - dy, z - 0.004 + dz * 0.92])
        curl = 0.16 + claw * (0.42 + 0.07 * i)
        for length in (0.041, 0.027, 0.022):
            d = np.array([-np.sin(curl), -np.cos(curl), 0.10 * dz / 0.03])
            a = a + d / np.linalg.norm(d) * length * size
            last = curl
            curl += claw * 0.72 + 0.10
        n = np.array([np.cos(last), -np.sin(last), 0])
        out.append(ball(a + n * 0.0042, (0.0022, 0.0085, 0.0048), (0, 0, -last)))
    return out


def torso_shapes(b):
    m, w, f = b['muscle'], b['fat'], b['female']
    s = b['shoulder'] / 0.205
    g = 1 - 0.55 * w  # bones show less through fat
    out = [
        (ball((0, 1.235, 0.004), (0.146 * s * (1 + 0.16 * w), 0.195, 0.104 * (1 + 0.2 * w))), 0.03),
        (ball((0, 1.352, 0.014), (0.158 * s, 0.072, 0.074)), 0.05),
        (ball((0, 1.075, 0.004), (0.132 * (1 - 0.09 * f) * (1 + 0.32 * w), 0.150, 0.086 * (1 + 0.38 * w))), 0.05),
        (ball((0, 0.93, 0.010), (0.143 * (1 + 0.08 * f) * (1 + 0.20 * w), 0.100, 0.096 * (1 + 0.16 * w))), 0.05),
        (bone((0, 1.37, 0.034), (0, 1.545, -0.004), 0.056 * (1 - 0.13 * f) * (1 + 0.2 * w), 0.050 * (1 - 0.12 * f) * (1 + 0.2 * w)), 0.04),
        (bone((0, 1.44, -0.035), (0, 1.50, -0.041), 0.017, 0.013), 0.02),
    ]
    if w > 0.3:
        out.append((ball((0, 1.045, -0.052 - 0.05 * w), (0.125 + 0.055 * w, 0.115 + 0.03 * w, 0.055 + 0.07 * w)), 0.06))
    pair = [
        (ball((0.072 * s, 1.297, -0.072 - 0.014 * w), (0.078 * s, 0.056, 0.031 * m), (0, 0.22, -0.1)), 0.03),
        (bone((0.142 * s, 1.33, 0.045), (0.105, 1.09, 0.036), 0.045 * m, 0.028), 0.05),
        (bone((0.030, 1.500, 0.028), (0.158 * s, 1.405, 0.022), 0.027 * m, 0.031 * m), 0.04),
        (bone((0.018, 1.402, -0.052), (0.165 * s, 1.418, -0.004), 0.0095 * g + 0.002, 0.0115), 0.014),
        (bone((0.046, 1.575, 0.004), (0.014, 1.402, -0.050), 0.0125 * (1 - 0.3 * f), 0.0085), 0.018),
        (ball((0.078 * s, 1.30, 0.082), (0.055, 0.075, 0.018), (0, 0.2, 0.15)), 0.03),
        (ball((0.071, 0.880, 0.058), (0.074 * (1 + 0.2 * w), 0.084, 0.058 * (1 + 0.15 * w))), 0.04),
        (ball((0.108, 0.975, -0.050), (0.016, 0.028, 0.012), (0, 0, 0.5)), 0.04),
    ]
    if f:
        pair.append((ball((0.070 * s, 1.262, -0.088), (0.056, 0.055, 0.044), (0.2, 0.25, 0)), 0.03))
    for shape, k in pair:
        out += [(shape, k), (mirror(shape), k)]
    return out


def leg_shapes(b):
    m, w, f = b['muscle'], b['fat'], b['female']
    t = (1 + 0.24 * w) * (1 + 0.05 * f)
    return [
        (bone((0.092, 0.88, 0.006), (0.099, 0.49, 0), 0.080 * t, 0.049 * t), 0.04),
        (ball((0.104, 0.70, -0.026), (0.052 * m * t, 0.150, 0.045 * m)), 0.03),
        (ball((0.099, 0.473, -0.022), (0.041, 0.045, 0.036)), 0.02),
        (bone((0.099, 0.46, 0.004), (0.099, 0.09, 0.016), 0.046 * t, 0.030), 0.025),
        (ball((0.100, 0.335, 0.030), (0.045 * m * t, 0.105, 0.041 * m * t)), 0.025),
        (bone((0.092, 0.44, -0.022), (0.096, 0.12, -0.006), 0.018, 0.015), 0.02),
    ]


def wasted(field, b):
    """Ribs, breastbone and belly drawn in on a starved body."""
    g = b['gaunt']
    if g <= 0:
        return
    for i in range(7):
        y = 1.345 - i * 0.034
        spread = 0.118 + 0.022 * np.sin(np.pi * (i + 1) / 8)
        for side in (1, -1):
            pts = []
            for a in np.linspace(0.18, 1.75, 7):
                pts.append((side * spread * np.sin(a) * b['shoulder'] / 0.205, y - 0.030 * np.sin(a) + 0.035 * (a / 1.75) ** 2 * 1.6 - 0.012 * i * 0.3, 0.004 - 0.103 * np.cos(a)))
            for p, q in zip(pts, pts[1:]):
                mid = (np.array(p) + q) / 2 - (0, 0.017, 0)
                field.cut(ball(mid + np.array([side * 0.004, 0, -0.004]), (0.015, 0.0045, 0.0070 + 0.002 * g)), 0.016)
    field.cut(ball((0, 1.055, -0.125), (0.105, 0.105, 0.052 * g)), 0.05)
    for side in (1, -1):
        field.cut(ball((side * 0.085, 1.437, -0.045), (0.045, 0.012, 0.016), (0, 0, side * 0.1)), 0.018)


def body_field(b, step=0.004, arms=True):
    f = Field((-0.80, 0.02, -0.24), (0.80, 1.56, 0.22), step)
    for shape, k in torso_shapes(b):
        f.add(shape, k)
    for shape, k in leg_shapes(b):
        f.add(shape, k)
        f.add(mirror(shape), k)
    wasted(f, b)
    if arms:
        S = joints(b)['shoulder']
        for shape, k in arm_shapes(b):
            shape = turned(shape, S, swing())
            f.add(shape, k)
            f.add(mirror(shape), k)
    return f


# ---- Heads ---------------------------------------------------------------
# Landmarks of the six faces on public/surfaces/cast.ktx2, in pixels from the
# upper left of each 512-pixel cell: centre, half the eye spacing, eyes, brow,
# nose base, lips, chin (src/complexion.ts), then half widths of the face at
# the cheekbones, the jaw corner and the chin, and of the nose and mouth.
FACES = [
    (258, 65, 193, 159, 284, 346, 440, 130, 112, 60, 35, 50),
    (258, 70, 199, 151, 272, 344, 437, 148, 138, 70, 47, 54),
    (257, 67, 192, 161, 279, 342, 443, 136, 128, 72, 42, 52),
    (259, 66, 192, 156, 280, 346, 447, 134, 118, 66, 45, 50),
    (257, 65, 199, 153, 287, 349, 436, 138, 118, 52, 38, 47),
    (256, 69, 181, 143, 253, 326, 450, 146, 134, 76, 47, 58),
]
PX = 0.000492
EYE_Y = 1.640


def face(i):
    keys = 'center eyes eyeline brow nose lips chin cheek jaw point nostril mouth'.split()
    L = dict(zip(keys, FACES[i]))
    at = lambda k: EYE_Y - (L[k] - L['eyeline']) * PX
    return dict(L=L, eye=L['eyes'] * PX, brow=at('brow'), nose=at('nose'), lips=at('lips'), chin=at('chin'),
                cheek=L['cheek'] * PX, jaw=L['jaw'] * PX, point=L['point'] * PX, nostril=L['nostril'] * PX, mouth=L['mouth'] * PX)


def head_field(b, step=0.0016):
    q = face(b['face'])
    g, w = b['gaunt'], b['fat']
    # A living neck runs down inside the collar.
    f = Field((-0.105, 1.36 if b.get('living') else 1.42, -0.165), (0.105, 1.785, 0.115), step)
    e, ny, ly, cy = q['eye'], q['nose'], q['lips'], q['chin']
    ck, jw = q['cheek'] * 0.97, q['jaw'] * 0.93
    both = lambda s, k: (f.add(s, k), f.add(mirror(s), k))
    cut2 = lambda s, k: (f.cut(s, k), f.cut(mirror(s), k))
    # The neck runs on from the torso with the same shapes.
    for s, k in torso_shapes(b)[4:]:
        if s[1][1] > 1.44 and s[0][1] < 1.6:
            f.add(s, k)
    if b.get('living'):
        # The muscles up the back of the neck, to the base of the skull: seen
        # from behind, a head without them stands out over a hollow.
        thin = 1 - 0.10 * b['female']
        f.add(bone((0, 1.490, 0.020), (0, 1.628, 0.024), 0.047 * thin, 0.046 * thin), 0.022)
        both(bone((0.024, 1.500, 0.030), (0.027, 1.622, 0.030), 0.034 * thin, 0.036 * thin), 0.018)
    f.add(ball((0, 1.672, -0.004), (0.0735, 0.083, 0.094)), 0.03)
    f.add(ball((0, 1.685, -0.040), (0.063, 0.058, 0.066)), 0.03)
    f.add(ball((0, (EYE_Y + cy) / 2 + 0.012, -0.046), (ck * 0.82, 0.070, 0.050)), 0.04)
    both(bone((jw * 0.98, 1.612, 0.000), (jw * 0.93, ly + 0.002, -0.020), 0.0125, 0.0135 + 0.006 * w), 0.028)
    both(bone((jw * 0.93, ly + 0.002, -0.020), (q['point'] * 0.62, cy + 0.013, -0.086), 0.0135 + 0.006 * w, 0.0125), 0.024)
    f.add(ball((0, cy + 0.0125, -0.094), (q['point'] * 0.62, 0.0135, 0.0125)), 0.016)
    # Cheekbones, brow and the hollows between them.
    both(ball((ck * 0.66, EYE_Y - 0.027, -0.075), (0.021, 0.0125, 0.018), (0, 0.55, 0.25)), 0.026)
    both(bone((ck * 0.78, EYE_Y - 0.024, -0.062), (ck * 0.93, EYE_Y - 0.016, -0.012), 0.0078, 0.0070), 0.024)
    both(bone((0.010, q['brow'] + 0.001, -0.1035), (e + 0.013, q['brow'] + 0.001, -0.0885), 0.0085, 0.0075), 0.020)
    f.add(ball((0, 1.697, -0.082), (0.044, 0.030, 0.022)), 0.03)
    # Muzzle over the teeth.
    f.add(ball((0, (ny + ly) / 2 - 0.006, -0.0885), (q['mouth'] * 1.12, 0.027, 0.0225)), 0.020)
    cut2(ball((e, EYE_Y - 0.001, -0.115), (0.0195, 0.0145, 0.0175)), 0.014)
    cut2(ball((ck * 0.86, ly + 0.013, -0.060), (0.013, 0.021 + 0.006 * g, 0.024), (0, 0.3, 0.2)), 0.030 * (1 - 0.7 * w))
    if g > 0:
        cut2(ball((ck * 0.92, ly + 0.012, -0.056), (0.010 + 0.010 * g, 0.024, 0.024), (0, 0.3, 0.2)), 0.024)
        cut2(ball((0.0735, EYE_Y + 0.018, -0.052), (0.010 * g + 0.002, 0.024, 0.022)), 0.022)
    # Lids: a shell around the eyeball, open in an almond.
    ey, ez = EYE_Y - 0.0005, -0.0905
    both(ball((e, ey, ez), 0.0143), 0.006)
    cut2(ball((e, ey - 0.0004, ez - 0.013), (0.0128, 0.0046 + b['stare'] * 0.0022, 0.0115)), 0.0012)
    cut2(ball((e, ey, ez), 0.01265), 0.0)
    if b.get('living'):
        # The eye itself: the photograph paints it, so it needs no part of its own.
        both(ball((e, ey, ez), 0.0129), 0.0)
    both(bone((e - 0.014, ey - 0.009, ez - 0.010), (e + 0.013, ey - 0.0105, ez - 0.006), 0.0024, 0.0022), 0.012)
    # Nose.
    f.add(bone((0, EYE_Y + 0.006, -0.1035), (0, ny + 0.013, -0.1235), 0.0060, 0.0082), 0.014)
    f.add(ball((0, ny + 0.0090, -0.1265), (0.0092, 0.0080, 0.0092)), 0.008)
    both(ball((q['nostril'] * 0.62, ny + 0.0065, -0.1135), (q['nostril'] * 0.38, 0.0072, 0.0105), (0, 0.30, 0)), 0.011)
    cut2(ball((q['nostril'] * 0.44, ny + 0.0005, -0.1175), (0.0036, 0.0045, 0.0062), (0.4, 0.2, 0)), 0.002)
    f.cut(ball((0, ny - 0.008, -0.1165), (0.0030, 0.0065, 0.0035)), 0.004)
    # Lips around a mouth hanging open; the cavity behind holds the teeth.
    gape = 0.0004 if b.get('living') else 0.0040 + 0.0050 * b['gape']
    mz = -0.1085
    for s in (1, -1):
        for y0, y1, r, bow in ((ly + gape + 0.0035, ly + 0.0005, 0.0042, 0.0012), (ly - gape - 0.0045, ly - 0.0010, 0.0050, 0)):
            pts = [(s * q['mouth'] * t, y0 + (y1 - y0) * t ** 2.2 - bow * (t < 0.1), mz + 0.021 * t ** 2 - (0.0015 if y0 < ly else 0.0025)) for t in np.linspace(0, 0.97, 6)]
            for i, (a, c) in enumerate(zip(pts, pts[1:])):
                f.add(bone(a, c, r * (1 - 0.10 * i), r * (1 - 0.10 * (i + 1))), 0.005)
    if b.get('living'):
        for s in (1, -1):
            f.cut(bone((0, ly - 0.0008, mz - 0.0065), (s * q['mouth'] * 0.92, ly - 0.0012, mz + 0.0125), 0.0009, 0.0005), 0.004)
    else:
        f.cut(ball((0, ly - 0.0005, -0.090), (q['mouth'] * 0.80, gape + 0.0095, 0.0195)), 0.003)
        f.cut(ball((0, ly - 0.0005, mz - 0.002), (q['mouth'] * 0.86, gape, 0.022)), 0.002)
    f.cut(ball((0, ly - 0.0130, -0.1185), (0.020, 0.0035, 0.0060)), 0.010)
    # Folds from nose to mouth and under the eye.
    cut2(bone((q['nostril'] * 1.18, ny + 0.007, -0.1105), (q['mouth'] * 1.16, ly + 0.002, -0.0975), 0.0011, 0.0011), 0.007)
    cut2(bone((e - 0.013, EYE_Y - 0.017, -0.1035), (e + 0.012, EYE_Y - 0.020, -0.0935), 0.0004, 0.0004), 0.009)
    # Ears.
    ear = (ck * 1.02 + 0.004, EYE_Y - 0.018, 0.010)
    tilt = (0.16, -0.45, 0.10)
    both(ball(ear, (0.0065, 0.0315, 0.0185), tilt), 0.008)
    cut2(ball((ear[0] + 0.0060, ear[1] + 0.001, ear[2] - 0.0025), (0.0050, 0.0205, 0.0105), tilt), 0.003)
    both(bone((ear[0] - 0.001, ear[1] - 0.010, ear[2] - 0.013), (ear[0] + 0.001, ear[1] - 0.024, ear[2] - 0.008), 0.0042, 0.0050), 0.005)
    both(bone((ear[0] + 0.004, ear[1] + 0.016, ear[2] + 0.004), (ear[0] + 0.004, ear[1] - 0.012, ear[2] + 0.006), 0.0022, 0.0022), 0.004)
    cut2(ball((ck * 0.99, ear[1] - 0.002, ear[2] - 0.006), (0.005, 0.0055, 0.0045)), 0.003)
    return f, q


def teeth(q, gape, seed, missing=0.16):
    """Two arcs of worn teeth in their gums: (shape, upper?, tooth?)."""
    rng = np.random.default_rng(seed)
    out = []
    ly = q['lips']
    gap = 0.0030 + 0.0050 * gape
    for upper in (True, False):
        s = 1 if upper else -1
        y0 = ly + s * (gap + (0.0010 if upper else 0.0022))
        a = -1.05
        widths = [0.0068, 0.0064, 0.0066, 0.0072, 0.0064, 0.0082, 0.0082, 0.0064, 0.0072, 0.0066, 0.0064, 0.0068] if upper else [0.0070, 0.0066, 0.0064, 0.0066, 0.0056, 0.0052, 0.0052, 0.0056, 0.0066, 0.0064, 0.0066, 0.0070]
        total = sum(widths)
        run = -total / 2
        for i, w in enumerate(widths):
            t = (run + w / 2) / 0.0265
            run += w
            c = np.array([0.0255 * np.sin(t), y0, -0.0775 - 0.0245 * np.cos(t)])
            if rng.random() < missing and i not in (5, 6):
                continue
            h = (0.0050 if 3 <= i <= 8 else 0.0042) * rng.uniform(0.72, 1.08)
            out.append((slab(c + (0, s * 0.0005, 0), (w * 0.47, h, 0.0030), 0.0014, (0, -t, rng.normal(0, 0.05))), upper, True))
        gum = [(0.0255 * np.sin(t), y0 + s * 0.0062, -0.0765 - 0.0245 * np.cos(t)) for t in np.linspace(-1.35, 1.35, 9)]
        for p, r in zip(gum, gum[1:]):
            out.append((bone(p, r, 0.0045, 0.0045), upper, False))
    return out
