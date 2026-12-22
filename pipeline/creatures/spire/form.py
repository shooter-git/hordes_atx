"""The Spire: a rope-access window cleaner, drawn out to three and a half metres.

Every limb folds in three, like a carpenter's rule. The neck is wrung, so the
head can hang any way up. Window glass has healed into its hands and back, and
its harness into its trunk.
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from clay import Clay, ball, belly, bone, cord, curve, fbm, placed, ridge, slab, spike, step, unit, vec, warped, web  # noqa: E402

import anatomy as A  # noqa: E402

J = {}


def joint(name, parent, x, y, z):
    J[name] = (parent, np.array([x, y, z], np.float32))


joint('hips', None, 0, 1.80, 0)
joint('belly', 'hips', 0, 2.08, 0.022)
joint('waist', 'belly', 0, 2.36, 0.030)
joint('chest', 'waist', 0, 2.62, 0.016)
joint('neck', 'chest', 0, 2.93, 0.004)
joint('throat', 'neck', 0, 3.07, -0.010)
joint('head', 'throat', 0, 3.21, -0.016)
joint('jaw', 'head', 0, 3.235, -0.012)
for s, k in ((-1, 'L'), (1, 'R')):
    joint('collar' + k, 'chest', 0.045 * s, 2.80, 0.004)
    joint('arm' + k, 'collar' + k, 0.185 * s, 2.80, 0.010)
    joint('fore' + k, 'arm' + k, 0.745 * s, 2.38, 0.010)
    joint('wrist' + k, 'fore' + k, 1.235 * s, 1.91, -0.020)
    joint('hand' + k, 'wrist' + k, 1.455 * s, 1.63, -0.040)
    joint('grip' + k, 'hand' + k, 1.500 * s, 1.560, -0.046)
    joint('claw' + k, 'grip' + k, 1.590 * s, 1.425, -0.062)
    joint('thigh' + k, 'hips', 0.100 * s, 1.78, 0)
    joint('shin' + k, 'thigh' + k, 0.320 * s, 1.077, -0.070)
    joint('hock' + k, 'shin' + k, 0.388 * s, 0.407, 0.025)
    joint('foot' + k, 'hock' + k, 0.404 * s, 0.092, -0.050)
    joint('toes' + k, 'foot' + k, 0.408 * s, 0.045, -0.165)
joint('rope', 'hips', 0.05, 1.83, 0.085)
joint('rope2', 'rope', 0.06, 1.50, 0.125)
joint('rope3', 'rope2', 0.055, 1.17, 0.13)

at = lambda n: J[n][1]
flip = lambda p, s: np.array(p, np.float32) * (s, 1, 1)
HEAD = dict(shoulder=0.198, muscle=0.8, fat=0.0, female=0, claw=0.8, gaunt=1.25, stare=2.1, gape=0.25, face=3, seed=7, wounds=[], hair='wisps')
SCALE = 1.17
SRC = np.array([0, 1.585, -0.004], np.float32)
DST = at('head') + (0, 0.004, 0)
headed = lambda shape: placed(shape, np.eye(3, dtype=np.float32), SCALE, SRC, DST)
face_at = lambda p: (np.asarray(p, np.float32) - SRC) * SCALE + DST


def torso(c):
    # A rib cage drawn out like a blind, hung on a spine that shows everywhere.
    c.add(ball((0, 2.66, 0.010), (0.108, 0.235, 0.092)), 0.03)
    c.add(ball((0, 2.79, 0.012), (0.132, 0.100, 0.082)), 0.05)
    c.add(bone((0, 2.44, 0.034), (0, 1.90, 0.040), 0.046, 0.044, (1.25, 1, 1)), 0.05)
    c.add(ball((0, 1.80, 0.012), (0.105, 0.082, 0.072)), 0.05)
    c.both(ball((0.075, 1.855, -0.012), (0.030, 0.050, 0.055), (0.3, 0, 0.55)), 0.03)
    c.both(bone((0.086, 1.895, 0.028), (0.098, 1.842, -0.058), 0.012, 0.010), 0.020)
    # Shoulder girdle: blades standing off the back like folded shutters.
    c.both(bone((0.020, 2.865, -0.052), (0.180, 2.850, 0.000), 0.013, 0.015), 0.018)
    c.both(slab((0.104, 2.735, 0.105), (0.050, 0.098, 0.006), 0.006, (0.12, 0.55, -0.22)), 0.026)
    c.both(bone((0.052, 2.800, 0.098), (0.178, 2.838, 0.045), 0.012, 0.013), 0.02)
    c.both(belly((0.02, 2.90, 0.05), (0.16, 2.83, 0.035), 0.012, 0.026, 0.014), 0.03)
    c.both(belly((0.045, 2.63, -0.070), (0.175, 2.78, -0.008), 0.008, 0.021, 0.012, flat=(1, 1, 0.8)), 0.025)
    # Ribs: fourteen pairs, slanting, each cut free of the next.
    for i in range(14):
        y = 2.835 - i * 0.0335
        w = 0.100 + 0.024 * np.sin(np.pi * (i + 1.5) / 15) - 0.0016 * max(0, i - 8) ** 1.7
        deep = 0.078 + 0.018 * np.sin(np.pi * (i + 1) / 14) - 0.0018 * max(0, i - 8) ** 1.6
        for s in (1, -1):
            pts = []
            for a in np.linspace(0.10, 3.05 - 0.07 * max(0, i - 9), 11):
                pts.append((s * w * np.sin(a), y - 0.055 * np.sin(a * 0.62 + 0.25) + 0.055 + 0.010 * np.sin(i * 2.1 + s), 0.016 + deep * np.cos(a)))
            c.add(cord(pts, 0.0088, 0.0072), 0.010)
            low = [np.array(q) - (0, 0.0168, 0) + (s * 0.004, 0, 0.004 * np.sign(q[2])) for q in pts[2:-1]]
            c.cut(cord(low, 0.0046, 0.0040), 0.014)
    # The belly has gone: skin drawn onto the front of the spine, and cords to the hips.
    c.cut(ball((0, 2.36, -0.105), (0.085, 0.075, 0.075)), 0.035)
    for s in (1, -1):
        for x, z, r in ((0.090, 0.018, 0.0085), (0.066, -0.030, 0.0065), (0.030, -0.046, 0.0055), (0.060, 0.072, 0.0090)):
            top = (s * x * 1.05, 2.435, z)
            mid = (s * x * 0.62, 2.16, z * 0.45 + 0.012)
            end = (s * min(0.09, x * 1.1), 1.87, z * 0.9)
            c.add(cord(curve([top, mid, end], 8), [r, r * .8, r * .7, r * .65, r * .65, r * .7, r * .85, r]), 0.012)
    # Breastbone.
    c.add(cord([(0, 2.86, -0.070), (0, 2.72, -0.088), (0, 2.58, -0.086)], 0.011, 0.007), 0.012)
    # A spine like a rope with the knots showing.
    col = curve([(0, 1.80, 0.062), (0, 2.08, 0.078), (0, 2.36, 0.082), (0, 2.62, 0.104), (0, 2.84, 0.092), (0, 2.95, 0.056), (0, 3.08, 0.040), (0, 3.19, 0.040)], 27)
    for i, q in enumerate(col):
        k = 0.72 if i > 20 else 1
        c.add(ball(q, (0.013 * k, 0.015 * k, 0.016 * k)), 0.012)
        c.both(ball(q + (0.021 * k, 0.006, -0.012), (0.012 * k, 0.007, 0.010)), 0.010)
        if i < 21:
            c.add(spike(q + (0, 0.003, 0.006), q + (0.004 * np.sin(i * 3.1), -0.016, 0.026 + 0.010 * np.sin(i * 1.7)), 0.0085, 0.0030), 0.006)


def neck(c):
    """Wrung like a cloth: ridges that wind around on the way up."""
    a, b = at('neck'), at('head')
    c.add(cord(curve([(0, 2.86, 0.012), a, at('throat'), b], 9), [0.052, 0.050, 0.045, 0.040, 0.038, 0.038, 0.040, 0.043, 0.046]), 0.03)
    for j in range(5):
        pts = []
        for t in np.linspace(-0.12, 1.02, 26):
            q = a + (b - a) * t
            ang = 2 * np.pi * (j / 5 + 0.92 * t)
            r = 0.036 + 0.018 * (2 * t - 1) ** 2 + (0.02 * max(0, 0.1 - t) / 0.2)
            pts.append(q + (r * np.cos(ang), 0, r * 0.95 * np.sin(ang)))
        rr = 0.0088 + 0.0030 * np.sin(j * 2.4)
        c.add(cord(pts, [rr * (0.75 + 0.35 * np.sin(np.pi * u)) for u in np.linspace(0, 1, 26)]), 0.009)


def arm(c, s):
    S, E, W, H = (flip(at(n + 'R'), s) for n in ('arm', 'fore', 'wrist', 'hand'))
    d1, d2, d3 = unit(E - S), unit(W - E), unit(H - W)
    c.add(ball(S + (0, -0.004, 0), (0.044, 0.046, 0.044)), 0.03)
    c.add(bone(S, E, 0.027, 0.021), 0.02)
    side = unit(np.cross(d1, (0, 0, 1)))
    c.add(belly(S + (0, 0.018, 0.004), S + d1 * 0.27, 0.014, 0.036, 0.010, 0.35), 0.022)
    c.add(belly(S + d1 * 0.10 + (0, 0, -0.018), E + (0, 0, -0.010), 0.007, 0.0225, 0.006, 0.42), 0.013)
    c.add(belly(S + d1 * 0.06 + (0, 0, 0.020), E + (0, 0, 0.012), 0.008, 0.0230, 0.006, 0.36), 0.013)
    c.add(belly(S + d1 * 0.02 - side * 0.024, S + d1 * 0.40 - side * 0.010, 0.006, 0.015, 0.004, 0.4), 0.010)
    # Elbow: a knuckle with the two bones of the forearm bursting from it.
    c.add(ball(E, (0.026, 0.028, 0.026)), 0.014)
    c.add(ball(E + side * s * 0.012 + (0, 0, 0.018), 0.018), 0.012)
    c.add(spike(E + (0, 0, 0.014), E - d2 * 0.050 + (0, 0, 0.030), 0.013, 0.004), 0.012)
    n = unit(np.cross(d2, (0, 0, 1))) * s
    for o, r in ((n * 0.0165 + (0, 0, 0.004), 0.0115), (-n * 0.0165 + (0, 0, -0.004), 0.0125)):
        c.add(cord([E + o * 0.7, E + d2 * 0.14 + o * 1.25, W - d2 * 0.20 + o * 1.15, W + o * 0.72], [r * 1.15, r * 0.86, r * 0.82, r * 1.2]), 0.010)
    c.add(belly(E + d2 * 0.01 + (0, 0, -0.012), W - d2 * 0.20 + (0, 0, -0.008), 0.010, 0.0215, 0.005, 0.28), 0.010)
    c.add(belly(E + d2 * 0.02 + (0, 0, 0.016), W - d2 * 0.24 + (0, 0, 0.008), 0.009, 0.0185, 0.004, 0.30), 0.010)
    # The slot between the bones, daylight through it.
    c.cut(cord([E + d2 * 0.40, E + d2 * 0.50, W - d2 * 0.075], [0.003, 0.0075, 0.0035], flat=(1, 1, 4)), 0.006)
    for t, z in ((0.44, 0.006), (0.52, -0.004), (0.58, 0.004)):
        c.add(cord([E + d2 * t + n * 0.018, E + d2 * (t + 0.018) - n * 0.018 + (0, 0, z)], 0.0017, 0.0014), 0.006)
    for k, z in ((-1, 0.014), (0.2, 0.017), (1, 0.013)):
        c.add(cord(curve([E + d2 * 0.30 + (0, 0, z * 0.7), W + n * 0.010 * k + (0, 0, z), H + n * 0.020 * k + (0, 0, z)], 8), 0.0034, 0.0030), 0.006)
    # The second wrist: a palm's bones grown as long as a forearm.
    c.add(ball(W, (0.026, 0.024, 0.021)), 0.014)
    for i, o in enumerate((-0.027, -0.009, 0.009, 0.027)):
        c.add(cord([W + n * o * 0.55, W + d3 * 0.18 + n * o * 0.72, H + n * o + (0, 0, -0.004 * (i in (1, 2)))], [0.0095, 0.0078, 0.0105]), 0.009)
        c.add(ball(H + n * o + (0, 0, 0.004), 0.0125), 0.007)
    for q in digits(s)[0]:
        for i, r in enumerate((0.0098, 0.0086, 0.0076)):
            if i + 1 >= len(q) - 1:
                break
            c.add(cord([q[i], (q[i] + q[i + 1]) / 2 + (0, 0, 0.002), q[i + 1]], [r * 1.05, r * 0.80, r * 0.95]), 0.005)
            c.add(ball(q[i + 1], r * 1.30), 0.005)
            c.add(cord([q[i] + (0, 0, r * 0.85), q[i + 1] + (0, 0, r * 1.05)], 0.0022), 0.004)


def digits(s):
    """Each finger's joints, from the palm to the claw's tip."""
    H, W = (flip(at(n + 'R'), s) for n in ('hand', 'wrist'))
    d3 = unit(H - W)
    n = unit(np.cross(unit(W - flip(at('foreR'), s)), (0, 0, 1))) * s
    out = []
    for o, size, fan in ((-0.030, 0.90, -0.30), (-0.010, 1.08, -0.09), (0.011, 1.04, 0.12), (0.031, 0.84, 0.36)):
        d = unit(d3 + n * fan)
        pts, curl = [H + n * o], 0.10
        for length in (0.118, 0.094, 0.072):
            e = unit(d * np.cos(curl) + np.array([0, 0, -1]) * np.sin(curl))
            pts.append(pts[-1] + e * length * size)
            curl += 0.30
        e = unit(d * np.cos(curl) + np.array([0, 0, -1]) * np.sin(curl))
        tip = pts[-1] + e * 0.060 * size
        pts += [tip, tip + unit(e * 0.5 + np.array([0, 0, -1])) * 0.034 * size]
        out.append(np.array(pts))
    # A thumb set back at the second wrist, opposing them.
    pts = [W + d3 * 0.115 - n * 0.018]
    for e, length in ((-n * 0.85 + d3 * 0.55 + (0, 0, -0.25), 0.095), (-n * 0.45 + d3 * 0.8 + (0, 0, -0.45), 0.080), (d3 * 0.8 + (0, 0, -0.7), 0.048), (d3 * 0.4 + (0, 0, -1), 0.030)):
        pts.append(pts[-1] + unit(e) * length)
    out.append(np.array(pts))
    return out, n, d3


def leg(c, s):
    P, K, H, F = (flip(at(n + 'R'), s) for n in ('thigh', 'shin', 'hock', 'foot'))
    d2 = unit(H - K)
    c.add(ball(P + (s * 0.012, 0.0, 0.004), (0.046, 0.054, 0.050)), 0.03)
    c.add(bone(P, K, 0.034, 0.025), 0.025)
    c.add(belly(P + (0, -0.02, -0.022), K + (0, 0.03, -0.020), 0.014, 0.037, 0.010, 0.38), 0.018)
    c.add(belly(P + (0, 0.00, 0.026), K + (0, 0.04, 0.022), 0.016, 0.034, 0.007, 0.36), 0.018)
    c.add(belly(P + (-s * 0.03, -0.02, 0), K + (-s * 0.014, 0.10, 0), 0.012, 0.026, 0.006, 0.36), 0.016)
    # A kneecap that has slid, and a shin like a blade.
    c.add(ball(K, (0.032, 0.034, 0.032)), 0.018)
    c.add(ball(K + (s * 0.004, 0.012, -0.030), (0.020, 0.024, 0.012)), 0.008)
    c.add(cord([K + (0, -0.03, -0.020), K + d2 * 0.30 + (0, 0, -0.018), H + (0, 0.02, -0.010)], [0.016, 0.011, 0.013]), 0.012)
    c.add(cord([K + (s * 0.018, -0.02, 0.006), K + d2 * 0.33 + (s * 0.015, 0, 0.008), H + (s * 0.018, 0, 0.004)], [0.010, 0.0065, 0.011]), 0.010)
    c.add(belly(K + (0, -0.005, 0.020), K + d2 * 0.46 + (0, 0, 0.016), 0.012, 0.031, 0.006, 0.28), 0.014)
    # The heel lifted clear of the ground on a tendon.
    c.add(cord([K + d2 * 0.38 + (0, 0, 0.022), H + (0, 0.05, 0.040), H + (0, -0.004, 0.046)], [0.008, 0.0062, 0.010]), 0.010)
    c.add(ball(H, (0.026, 0.028, 0.028)), 0.014)
    c.add(ball(H + (0, -0.010, 0.036), (0.018, 0.022, 0.018)), 0.012)
    for o in (-0.020, 0, 0.020):
        c.add(cord([H + (o * 0.6, 0, -0.006), (H + F) / 2 + (o * 0.8, 0, -0.012), F + (o, 0.004, 0)], [0.013, 0.0095, 0.0125]), 0.010)
    for q in toes(s):
        for i, r in enumerate((0.0125, 0.0108)):
            c.add(cord([q[i], (q[i] + q[i + 1]) / 2 + (0, 0.003, 0), q[i + 1]], [r * 1.05, r * 0.85, r]), 0.006)
            c.add(ball(q[i + 1] + (0, 0.002, 0), r * 1.22), 0.006)


def toes(s):
    F = flip(at('footR'), s)
    out = []
    for o, fan, size in ((-0.024, -0.38, 0.92), (0.0, 0.02, 1.08), (0.024, 0.42, 0.96)):
        d = unit((s * fan, -0.30, -1))
        a = F + (s * o, 0, -0.004)
        b = a + d * 0.105 * size
        e = b + unit((s * fan * 0.9, -0.16, -1)) * 0.085 * size
        t = e + unit((s * fan * 0.6, -0.20, -1)) * 0.042 * size
        out.append(np.array([a, b, e, t, t + unit((0, -1, -0.75)) * 0.024]))
    # A hind toe that closes against them, so a foot holds a ledge as a hand does.
    a = F + (0, 0.030, 0.022)
    b = a + unit((0, -0.65, 0.8)) * 0.062
    e = b + unit((0, -0.55, 0.6)) * 0.045
    out.append(np.array([a, b, e, e + unit((0, -1, 0.35)) * 0.026, e + unit((0, -1, 0.0)) * 0.044]))
    return out


def head(c):
    """A person's face, kept whole. The mouth has torn back to the hinges of the jaw."""
    keep, field = A.torso_shapes, A.Field
    A.torso_shapes, A.Field = (lambda b: []), Clay
    f, q = A.head_field(HEAD)
    A.torso_shapes, A.Field = keep, field
    c.take(f, headed, SCALE)
    ly = q['lips']
    for s in (1, -1):
        rip = [face_at(p) for p in ((s * 0.026, ly - 0.001, -0.106), (s * 0.044, ly + 0.004, -0.086), (s * 0.058, ly + 0.012, -0.056), (s * 0.064, ly + 0.021, -0.024))]
        c.cut(cord(curve(rip, 10), [0.0028, 0.0034, 0.0040, 0.0046, 0.0050, 0.0054, 0.0052, 0.0048, 0.0042, 0.0030], flat=(1.6, 1, 1.6)), 0.004)
        c.cut(ball(face_at((s * 0.045, ly + 0.006, -0.062)), (0.022, 0.011, 0.034), (0, s * 0.35, 0)), 0.004)
        # Strings of cheek still holding across the tear.
        for t, r in ((0.30, 0.0016), (0.55, 0.0020), (0.74, 0.0014)):
            m = curve(rip, 40)[int(t * 39)]
            c.add(cord([m + (s * 0.001, 0.010, 0), m + (s * 0.003, 0, 0.002), m + (0, -0.011, 0.003)], [r * 1.8, r, r * 1.7]), 0.004)
    return q


def cavity(q):
    """What shows inside the mouth."""
    c = Clay()
    c.add(ball(face_at((0, q['lips'] + 0.004, -0.050)), (0.052, 0.024, 0.050)), 0.01)
    return c


def grin(q):
    """Teeth all the way back along the tear: (upper, lower)."""
    out = [Clay(), Clay()]
    rng = np.random.default_rng(11)
    ly = q['lips']
    for up in (1, 0):
        s = 1 if up else -1
        c = out[0 if up else 1]
        line = curve([(x, ly + (0.004 if up else -0.006) + h, z) for x, h, z in ((-0.0565, 0.019, -0.030), (-0.050, 0.0125, -0.060), (-0.032, 0.0035, -0.088), (0, 0, -0.0995), (0.032, 0.0035, -0.088), (0.050, 0.0125, -0.060), (0.0565, 0.019, -0.030))], 27)
        c.add(cord([face_at(p + (0, s * 0.0100, 0.0006)) for p in line], 0.0040), 0.003)
        for i in range(1, 26):
            if rng.random() < 0.10 and i not in (12, 13, 14):
                continue
            p, t = line[i], unit(line[i + 1] - line[i - 1])
            w = 0.0030 if 9 <= i <= 17 else 0.0036
            h = (0.0074 if 9 <= i <= 17 else 0.0062) * rng.uniform(0.82, 1.18) * (1.3 if i in (9, 17) else 1)
            c.add(headed(slab(p + (0, s * 0.0024, 0), (w * rng.uniform(0.82, 1), h, 0.0030), 0.0014, (rng.normal(0, 0.05), np.arctan2(-t[2], t[0]), rng.normal(0, 0.07)))), 0.0004)
    return out


def claws():
    c = Clay()
    for s in (1, -1):
        for q in digits(s)[0]:
            c.add(cord(curve([q[-3] * 0.4 + q[-2] * 0.6 - unit(q[-2] - q[-3]) * 0.022, q[-2], q[-1]], 7), [0.0066, 0.0068, 0.0062, 0.0052, 0.0040, 0.0026, 0.0008]), 0.002)
        for q in toes(s):
            c.add(cord(curve([q[-3] * 0.55 + q[-2] * 0.45, q[-2], q[-1]], 6), [0.0082, 0.0080, 0.0070, 0.0054, 0.0034, 0.0010]), 0.002)
    return c


def glass():
    """Curtain wall in its palms, forearms and spine: flat, sharp and still clear."""
    c = Clay()
    rng = np.random.default_rng(4)

    def shard(p, out, along, w, h):
        out, along = unit(out), unit(along)
        side = unit(np.cross(out, along))
        out = np.cross(along, side)
        m = np.stack([side, out, along], 1).astype(np.float32)
        a = rng.uniform(0.5, 1.1)
        p = vec(*p)

        def f(x):
            q = (x - p) @ m
            d = np.maximum(np.abs(q[..., 2]) - 0.0024, -h * 0.5 - q[..., 1])
            for nx, ny, o in ((1, 0.30 * a, w), (-1, 0.55, w * 0.9), (0.55, 1, h * 0.95)):
                k = np.hypot(nx, ny)
                d = np.maximum(d, (nx * q[..., 0] + ny * q[..., 1]) / k - o)
            return d

        r = float(np.hypot(w, h) * 1.9)
        c.add((p - r, p + r, f), 0)

    col = curve([(0, 1.98, 0.084), (0, 2.36, 0.090), (0, 2.62, 0.112), (0, 2.86, 0.096)], 12)
    for q in col[1:]:
        shard(q + (rng.normal(0, 0.012), 0, 0), (rng.normal(0, 0.45), 0.35 + rng.normal(0, 0.2), 1), (1, rng.normal(0, 0.5), 0), rng.uniform(0.014, 0.024), rng.uniform(0.030, 0.062))
    for s in (1, -1):
        E, W, H = (flip(at(n + 'R'), s) for n in ('fore', 'wrist', 'hand'))
        d = unit(W - E)
        for t in (0.16, 0.27, 0.36, 0.55):
            shard(E + d * t + (0, 0, 0.020), (s * 0.35 + rng.normal(0, 0.25), 0.5, 1), (rng.normal(0, 0.3), 1, 0), rng.uniform(0.010, 0.017), rng.uniform(0.026, 0.050))
        d = unit(H - W)
        for t in (0.10, 0.19):
            shard(W + d * t + (0, 0, -0.012), (rng.normal(0, 0.3), -0.3, -1), (1, 0.4, 0), 0.012, 0.022)
        shard(flip(at('armR'), s) + (s * 0.01, 0.026, 0.02), (s * 0.4, 1, 0.5), (0.3, 0, 1), 0.020, 0.052)
    return c


def over(base, p, pad):
    q = p.reshape(-1, 3)
    return base.distance(p, base.near(q.min(0) - pad, q.max(0) + pad))


def flaps():
    """Skin that had nowhere to go when the arms grew: it hangs from them, thin
    enough for the sky to show through."""
    c = Clay()

    def ripple(p):
        q = p.copy()
        q[..., 2] += 0.020 * (fbm(p, 9, 2, 5) - 0.5) + 0.010 * np.sin(p[..., 0] * 34 + p[..., 1] * 21)
        return q

    for s in (1, -1):
        S, E, W = (flip(at(n + 'R'), s) for n in ('arm', 'fore', 'wrist'))
        d, f = unit(E - S), unit(W - E)
        side, low = vec(s * 0.118, 2.50, 0.030), vec(s * 0.108, 2.36, 0.034)
        out = S + d * 0.30 + (0, -0.010, 0.010)
        for tri in ((S + (0, -0.02, 0.012), out, side), (S + d * 0.17, side, low)):
            c.add(warped(web(*tri, 0.0021), ripple, 0.03), 0.006)
        # Its lower edge has gone to ribbons, all along the arm.
        for t, w, h in ((0.07, 0.060, 0.30), (0.13, 0.045, 0.21), (0.18, 0.060, 0.36), (0.24, 0.040, 0.18), (0.28, 0.050, 0.27), (0.345, 0.030, 0.13), (0.385, 0.036, 0.20)):
            a = S + d * t + (0, -0.012, 0.012)
            c.add(warped(web(a, a + d * w, a + d * w * 0.4 + (s * 0.015, -h, 0.012), 0.0020), ripple, 0.03), 0.005)
        # Below the forearm, two tatters.
        a = E + (0, -0.016, 0.006)
        c.add(warped(web(a, a + f * 0.14, a + f * 0.08 + (s * -0.01, -0.210, 0.01), 0.0020), ripple, 0.03), 0.005)
        c.add(warped(web(a + f * 0.20, a + f * 0.31, a + f * 0.27 + (s * -0.01, -0.140, 0.0), 0.0019), ripple, 0.03), 0.005)
        # And from the back of each thigh.
        P, K = flip(at('thighR'), s), flip(at('shinR'), s)
        g = unit(K - P)
        c.add(warped(web(P + g * 0.42 + (0, 0, 0.026), K + (0, 0.01, 0.026), P + g * 0.62 + (0, -0.03, 0.115), 0.0020), ripple, 0.03), 0.005)
    lo, hi = c.bounds()
    # Moth-eaten.
    out = Clay()
    out.add((lo, hi, lambda p: np.maximum(over(c, p, 0), np.maximum((fbm(p, 17, 3, 9) - 0.645) * 0.12, (ridge(p * vec(1, 0.22, 1), 19, 2, 10) - 0.86) * 0.05))), 0)
    return out


def body():
    c = Clay()
    torso(c)
    neck(c)
    for s in (1, -1):
        arm(c, s)
        leg(c, s)
    return c, head(c)


def trousers(base):
    """What is left of his work trousers."""
    ops = Clay()
    ops.ops = [o for o in base.ops if o[1][1][1] < 2.15]

    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        q = p.copy()
        q[..., 0] += 0.012 * (fbm(p, 16, 2, 3) - 0.5)
        q[..., 2] += 0.016 * (fbm(p, 13, 2, 4) - 0.5)
        folds = 0.012 * ridge(p * vec(1, 0.45, 1), 11, 2, 6)
        cloth = np.abs(over(ops, q, 0) - 0.012 - 0.016 * step(1.75, 1.35, y) - folds) - 0.0024
        a = np.arctan2(z, np.abs(x) - 0.17)
        hem = np.where(x > 0, 1.33, 1.17) + 0.17 * (fbm(np.stack([a * 1.1, 1.0 * (x > 0), y * 0.7], -1), 2.6, 3, 21) - 0.45)
        rip = (fbm(p, 14, 3, 33) - 0.70) * 0.2
        return np.maximum(cloth, np.maximum(np.maximum(hem - y, y - 1.925), np.maximum(rip, np.abs(x) - 0.42))) * 0.8

    c = Clay()
    c.add((vec(-0.45, 1.0, -0.2), vec(0.45, 1.95, 0.2), f), 0)
    return c


def harness(base):
    """Orange webbing, buckled on a man half this long. The skin has grown over it."""
    ops = Clay()
    ops.ops = [o for o in base.ops if o[1][1][1] < 3.0 and o[1][0][1] > 1.2]

    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        ax = np.abs(x)
        chest = np.abs(y - 2.60 + 0.06 * z - 0.02 * x) - 0.0205
        belt = np.abs(y - 1.905 + 0.10 * z) - 0.026
        # Braces crossing at the back, straight in front.
        front = np.where(z < 0.02, np.abs(ax - 0.062 - 0.10 * (y - 2.60)), 9) - 0.0190
        back = np.where(z >= 0.02, np.abs(ax - 0.30 * np.abs(y - 2.42)), 9) - 0.0190
        brace = np.maximum(np.minimum(front, back), np.maximum(1.92 - y, y - 2.93))
        loops = np.maximum(np.maximum(np.abs(y - 1.60 - 0.35 * (ax - 0.17)) - 0.022, 0.06 - ax), ax - 0.33)
        band = np.minimum(np.maximum(np.minimum(np.minimum(chest, belt), brace), ax - 0.17), loops)
        # Where the belly has gone the braces run free: see below.
        band = np.maximum(band, np.minimum(y - 1.945, 2.375 - y))
        sink = 0.0030 + 0.011 * (fbm(p, 12, 2, 14) - 0.42) + 0.016 * step(1.99, 1.86, y)
        return np.maximum(np.abs(over(ops, p, 0) - sink) - 0.0019, band) * 0.85

    c = Clay()
    c.add((vec(-0.36, 1.45, -0.2), vec(0.36, 3.0, 0.2), f), 0)
    for s in (1, -1):
        for top, mid, end in (((0.040, 2.40, -0.086), (0.043, 2.16, -0.071), (0.052, 1.915, -0.072)), ((0.016, 2.40, 0.112), (0.060, 2.18, 0.106), (0.076, 1.925, 0.080))):
            pts = [q * vec(s, 1, 1) for q in curve([top, mid, end], 7)]
            for a, b in zip(pts, pts[1:]):
                e = b - a
                c.add(slab((a + b) / 2, (0.0165, np.linalg.norm(e) / 2 + 0.003, 0.0017), 0.0012, (np.arctan2(-e[2], -e[1]), 0, np.arctan2(e[0], -e[1]))), 0.002)
    return c


def metal():
    """Buckles, rings and the karabiners you hear."""
    c = Clay()

    def ring(p, n, r, t, long=1.0):
        n = unit(n)
        u = unit(np.cross(n, (0.13, 1, 0.21)))
        v = np.cross(n, u)
        c.add(cord([np.asarray(p) + u * r * np.cos(a) + v * r * long * np.sin(a) for a in np.linspace(0, 2 * np.pi, 15)], t), 0.001)

    ring((0, 2.42, 0.128), (0.2, 0.3, 1), 0.024, 0.0040)
    ring((0, 1.905, -0.092), (0, 0.5, 1), 0.021, 0.0040)
    ring((0.052, 1.845, 0.098), (1, 0, 0.3), 0.017, 0.0040, 1.5)
    for s in (1, -1):
        ring((s * 0.112, 1.90, -0.004), (1, 0.1, 0.2), 0.018, 0.0038)
        c.add(slab((s * 0.070, 2.60, -0.093), (0.024, 0.019, 0.004), 0.002, (0.1, s * 0.35, 0)), 0.001)
    e = at('rope3')
    ring(e + (0.004, -0.340, 0.004), (0.4, 0.1, 1), 0.021, 0.0046, 1.75)
    ring(e + (0.022, -0.300, 0.012), (1, 0.1, -0.3), 0.019, 0.0044, 1.75)
    ring(e + (-0.006, -0.408, 0.000), (1, 0.0, 0.5), 0.017, 0.0040, 1.6)
    return c


def rope():
    pts = curve([at('rope') + (0, -0.02, 0.012), at('rope2'), at('rope3'), at('rope3') + (0.004, -0.30, 0.004)], 90)
    c = Clay()
    for j in range(3):
        c.add(cord([q + 0.0042 * vec(np.cos(k * 1.35 + j * 2.094), 0, np.sin(k * 1.35 + j * 2.094)) for k, q in enumerate(pts)], 0.0050), 0.001)
    return c


def parts():
    skin, q = body()
    up, low = grin(q)
    # name: clay, sample step, triangles, share of the sheet, the bone it is fixed to
    return dict(skin=(skin, 0.0020, 27000, 1.0, None), flaps=(flaps(), 0.0016, 2600, 0.8, None), trousers=(trousers(skin), 0.0021, 2600, 0.75, None), harness=(harness(skin), 0.0021, 2200, 0.8, None),
                claws=(claws(), 0.0012, 1500, 0.9, None), glass=(glass(), 0.0014, 700, 0.8, None), metal=(metal(), 0.0014, 900, 0.7, None), rope=(rope(), 0.0014, 700, 0.6, None),
                mouth=(cavity(q), 0.0016, 300, 0.7, 'head'), upper=(up, 0.0009, 900, 1.6, 'head'), lower=(low, 0.0009, 900, 1.6, 'jaw'))


EYES = [face_at((s * A.face(HEAD['face'])['eye'], A.EYE_Y - 0.0005, -0.0905)) for s in (-1, 1)]
EYE_R = 0.0124 * SCALE
VIEWS = dict(front=((0.9, 2.2, -7.5), (0, 1.75, 0), 62), back=((-1.6, 2.4, 7.2), (0, 1.75, 0), 62), chest=((0.7, 2.75, -2.1), (0, 2.55, 0), 60), face=((0.25, 3.28, -1.0), (0, 3.26, -0.05), 85), hand=((2.1, 1.7, -1.0), (1.45, 1.6, -0.03), 70), spine=((0.8, 2.8, 2.0), (0, 2.5, 0.05), 60), foot=((1.1, 0.5, -1.1), (0.4, 0.25, -0.05), 70))

# ---- Binding ----
LOOSE = ('rope', 'rope2', 'rope3', 'jaw')
TAILS = dict(head=(0, 3.40, -0.03), jaw=(0, 3.13, -0.11), hips=(0, 1.93, 0.01), rope3=(0.055, 0.80, 0.13))
for _s, _k in ((-1, 'L'), (1, 'R')):
    TAILS['claw' + _k] = (1.66 * _s, 1.30, -0.12)
    TAILS['toes' + _k] = (0.41 * _s, 0.02, -0.33)
# Thick parts claim more of the skin around them.
GIRTH = dict(chest=2.3, waist=1.8, belly=1.5, hips=2.2, head=1.8)
CHAINS = dict(rope=['rope', 'rope2', 'rope3'], metal=None)
SOFT = dict(skin=9, rope=6)
RIGID = ('claws', 'glass')
REACH = dict(skin=0.009, flaps=0.0035, trousers=0.006, harness=0.004, upper=0.003, lower=0.003, eye0=0.003, eye1=0.003, rope=0.004, metal=0.003, glass=0.003, claws=0.004)


def wrinkle(k, p):
    if k == 'skin':
        # Drawn tight: long creases down the limbs, pores and scale-like cracking over them.
        along = np.where((np.abs(p[:, 0]) > 0.22) & (p[:, 1] > 1.2), 0.55 * (p[:, 1] - 2.8) - np.abs(p[:, 0]), p[:, 1])
        q = np.stack([p[:, 0], along * 0.35, p[:, 2]], 1)
        face = step(3.12, 3.20, p[:, 1])
        d = (ridge(q, 46, 3, 71) - 0.62) * 0.0032 * (1 - 0.72 * face)
        d += (fbm(p, 115, 3, 72) - 0.5) * 0.0016 * (1 - 0.4 * face)
        vein = step(0.80, 0.97, ridge(p + 0.02 * fbm(p, 12, 2, 5)[:, None], 11, 2, 73))
        return d + vein * 0.0016 * (1 - 0.6 * face)
    if k == 'flaps':
        return (fbm(p, 60, 3, 74) - 0.5) * 0.0016
    if k == 'trousers':
        return (fbm(p, 90, 3, 75) - 0.5) * 0.0014


def density(k, c):
    """More of the sheet for what is looked at: the face above all."""
    if k == 'skin':
        return 2.5 if c[1] > 3.20 and c[2] < 0 else 1.7 if c[1] > 3.08 else 1.15 if c[1] > 2.35 and abs(c[0]) < 0.2 else 1.0 if c[0] > 0 or c[1] > 1.2 else 1.0
    return 1.0


def bind(k, p, w, index):
    if k == 'skin':
        # The jaw swings from the ear, below the tear.
        q = (p - DST) / SCALE + SRC
        ly = A.face(HEAD['face'])['lips']
        tear = ly - 0.001 + np.interp(-q[:, 2], [0.0, 0.024, 0.056, 0.086, 0.106], [0.030, 0.021, 0.012, 0.004, 0.0])
        j = step(0.0035, -0.0035, q[:, 1] - tear) * step(0.016, -0.026, q[:, 2]) * step(1.515, 1.538, q[:, 1]) * (q[:, 1] > 1.48)
        w[:, index['jaw']] += w[:, index['head']] * j + (w[:, index['throat']] * j * 0.8)
        w[:, index['head']] *= 1 - j
        w[:, index['throat']] *= 1 - 0.8 * j
    if k == 'metal':
        low = p[:, 1] < 1.35
        w[low] = 0
        w[low, index['rope3']] = 1
    return w


# ---- What tears and what opens (src/creatures/body.ts) ----
PORES = 22
# part 0: the left forearm, all of it. What is left of it shows as part 8.
STUMPS = [(8, 'armL', at('foreL') + (0, 0, 0.002), 0.031)]
LOST = ('foreL', 'wristL', 'handL', 'gripL', 'clawL')


def tearable(k, bone):
    if k.startswith('stump'):
        return 8
    return 0 if bone in LOST and k in ('skin', 'claws', 'glass', 'flaps') else 16


def region(k, bone):
    """0 head, 1 trunk, 2 and 3 the arms, 4 and 5 the legs; 6 never opens."""
    if k.startswith('stump'):
        return 2
    if k not in ('skin', 'flaps'):
        return 6
    if bone in ('head', 'jaw', 'throat', 'neck'):
        return 0
    s = 'LR'.find(bone[-1])
    if s < 0 or bone.startswith('collar'):
        return 1
    return (4 if bone[:-1] in ('thigh', 'shin', 'hock', 'foot', 'toes') else 2) + s
