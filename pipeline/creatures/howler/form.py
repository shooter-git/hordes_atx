"""The Howler: a singer whose body has become the instrument.

The breastbone has parted. Seven cords of voice stand in the opening like the
strings of a harp, with the rib ends as its comb, and two lungs have pushed out
through the back and fill above the shoulders before it sounds. It still holds
its microphone.
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
from clay import Clay, ball, belly, bone, cord, curve, fbm, placed, ridge, slab, spike, step, unit, vec, warped  # noqa: E402

import anatomy as A  # noqa: E402

J = {}


def joint(name, parent, x, y, z):
    J[name] = (parent, np.array([x, y, z], np.float32))


joint('hips', None, 0, 1.08, 0)
joint('belly', 'hips', 0, 1.22, 0.012)
joint('chest', 'belly', 0, 1.42, 0.025)
joint('neck', 'chest', 0, 1.735, 0.030)
joint('head', 'neck', 0, 1.865, 0.010)
joint('jaw', 'head', 0, 1.890, 0.004)
joint('hair', 'head', 0, 1.960, 0.075)
joint('strings', 'chest', 0, 1.43, -0.060)
for s, k in ((-1, 'L'), (1, 'R')):
    joint('flap' + k, 'chest', 0.182 * s, 1.44, -0.010)
    joint('sac' + k, 'chest', 0.095 * s, 1.60, 0.135)
    joint('lobe' + k, 'sac' + k, 0.215 * s, 1.84, 0.205)
    joint('collar' + k, 'chest', 0.050 * s, 1.665, 0.020)
    joint('arm' + k, 'collar' + k, 0.235 * s, 1.665, 0.030)
    joint('fore' + k, 'arm' + k, 0.530 * s, 1.385, 0.030)
    joint('hand' + k, 'fore' + k, 0.800 * s, 1.050, -0.005)
    joint('grip' + k, 'hand' + k, 0.850 * s, 0.970, -0.012)
    joint('claw' + k, 'grip' + k, 0.893 * s, 0.896, -0.030)
    joint('thigh' + k, 'hips', 0.105 * s, 1.06, 0)
    joint('shin' + k, 'thigh' + k, 0.150 * s, 0.590, -0.030)
    joint('foot' + k, 'shin' + k, 0.168 * s, 0.105, 0.025)
    joint('toes' + k, 'foot' + k, 0.172 * s, 0.035, -0.115)
joint('cable', 'handR', 0.900, 0.905, 0.045)
joint('cable2', 'cable', 0.905, 0.640, 0.075)
joint('cable3', 'cable2', 0.880, 0.330, 0.085)

at = lambda n: J[n][1]
flip = lambda p, s: np.array(p, np.float32) * (s, 1, 1)
HEAD = dict(shoulder=0.198, muscle=0.8, fat=0.0, female=0, claw=0.8, gaunt=1.1, stare=1.5, gape=3.3, face=0, seed=5, wounds=[], hair='fringe')
SCALE = 1.04
SRC = np.array([0, 1.585, -0.004], np.float32)
DST = at('head') + (0, -0.006, 0)
# The jaw has come out of its hinges: everything under the upper lip hangs this
# much lower, and what is between is stretched.
LIPS = A.face(HEAD['face'])['lips']
DROP, BAND = 0.028, 0.013


def slack(z):
    return step(0.045, -0.005, z)


def hang(p):
    """From the sculpted head to where the jaw has fallen."""
    q = np.array(p, np.float32)
    q[..., 1] -= DROP * slack(q[..., 2]) * np.clip((LIPS + BAND - q[..., 1]) / (2 * BAND), 0, 1)
    return q


def lift(p):
    """And back."""
    q = np.array(p, np.float32)
    d = DROP * slack(q[..., 2])
    q[..., 1] += d * np.clip((LIPS + BAND - q[..., 1]) / (2 * BAND + d), 0, 1)
    return q


headed = lambda shape: placed(warped(shape, lift, DROP + 0.004), np.eye(3, dtype=np.float32), SCALE, SRC, DST)
face_at = lambda p: (hang(p) - SRC) * SCALE + DST
# The parted breastbone: half its width at each height, sculpted half open.
gap = lambda y: 0.060 * np.clip(np.sin(np.pi * np.clip((y - 1.135) / 0.60, 0, 1)), 0, 1) ** 0.7


def ribs(i, s):
    y = 1.665 - i * 0.052
    w = 0.158 + 0.046 * np.sin(np.pi * (i + 1.2) / 11)
    d = 0.118 + 0.048 * np.sin(np.pi * (i + 1.0) / 11)
    pts = []
    for a in np.linspace(0.12, 2.95, 13):
        x, z = s * w * np.sin(a), 0.030 + d * np.cos(a)
        pts.append(np.array([x, y - 0.050 * np.sin(a * 0.7) + 0.036, z]))
    # Stop at the opening, where the end stands clear like a comb's tooth.
    keep = [p for p in pts if p[2] > 0 or abs(p[0]) > gap(p[1]) + 0.022]
    return keep


def torso(c, bare=False):
    c.add(ball((0, 1.455, 0.030), (0.196, 0.285, 0.158)), 0.03)
    c.add(ball((0, 1.60, 0.030), (0.205, 0.120, 0.128)), 0.06)
    c.add(bone((0, 1.26, 0.030), (0, 1.10, 0.018), 0.085, 0.088, (1.12, 1, 0.92)), 0.06)
    c.add(ball((0, 1.055, 0.012), (0.132, 0.088, 0.090)), 0.05)
    c.both(ball((0.092, 1.115, -0.020), (0.030, 0.050, 0.055), (0.3, 0, 0.5)), 0.03)
    # Collar bones and the yoke that carries the lungs.
    c.both(bone((0.040, 1.712, -0.080), (0.222, 1.700, 0.010), 0.013, 0.015), 0.018)
    c.both(belly((0.03, 1.80, 0.055), (0.215, 1.695, 0.050), 0.014, 0.036, 0.018), 0.03)
    c.both(slab((0.135, 1.560, 0.165), (0.062, 0.085, 0.009), 0.008, (0.10, 0.45, -0.18)), 0.03)
    c.both(belly((0.10, 1.60, -0.095), (0.23, 1.64, 0.00), 0.010, 0.028, 0.014, flat=(1, 1, 0.8)), 0.03)
    if bare:
        return
    for i in range(10):
        for s in (1, -1):
            p = ribs(i, s)
            c.add(cord(p, 0.0115, 0.0095), 0.012)
            low = [q - (0, 0.0265, 0) for q in p[2:-1]]
            if len(low) > 2:
                c.cut(cord(low, 0.0070, 0.0050), 0.020)
    for i, y in enumerate(np.linspace(1.06, 1.80, 17)):
        z = np.interp(y, [1.06, 1.22, 1.45, 1.65, 1.80], [0.100, 0.116, 0.190, 0.168, 0.092])
        c.add(ball((0, y, z), (0.015, 0.018, 0.018)), 0.014)
        c.add(spike((0, y, z + 0.004), (0.003 * np.sin(i * 2.7), y - 0.014, z + 0.024), 0.0095, 0.004), 0.007)
    # The hollow, and the way into it.
    c.cut(ball((0, 1.450, 0.004), (0.138, 0.245, 0.112)), 0.012)

    def slit(p):
        y = p[..., 1]
        return np.maximum(np.maximum(np.abs(p[..., 0] + 0.006 * np.sin(y * 31)) - gap(y) - 0.010 * (fbm(p, 26, 2, 3) - 0.5), p[..., 2] + 0.01), np.maximum(1.135 - y, y - 1.735)) * 0.8

    c.cut((vec(-0.08, 1.12, -0.20), vec(0.08, 1.75, 0.02), slit), 0.010)
    # The rent skin rolls back at its edges.
    for s in (1, -1):
        edge = [(s * (gap(y) + 0.016), y, -0.030 - 0.112 * np.sin(np.pi * np.clip((y - 1.02) / 0.80, 0, 1)) ** 0.8) for y in np.linspace(1.15, 1.72, 12)]
        c.add(cord(edge, [0.007 + 0.004 * np.sin(i * 1.9) ** 2 for i in range(12)]), 0.012)
    c.cut(ball((0, 1.18, -0.115), (0.10, 0.060, 0.045)), 0.05)


def neck(c):
    a, b = at('neck'), at('head')
    c.add(bone((0, 1.70, 0.040), (0, 1.865, 0.014), 0.060, 0.050), 0.04)
    # The windpipe has come forward, ringed, and runs open into the chest.
    pipe = curve([(0, 1.845, -0.052), (0, 1.790, -0.046), (0, 1.735, -0.058)], 9)
    c.add(cord(pipe, 0.024, 0.030), 0.016)
    for i, q in enumerate(pipe):
        c.add(cord([q + (0.027 * np.sin(t), 0, 0.012 - 0.030 * np.cos(t)) for t in np.linspace(-1.5, 1.5, 7)], 0.0046), 0.005)
    c.cut(cord([(0, 1.778, -0.080), (0, 1.700, -0.100)], [0.006, 0.030]), 0.010)
    for s in (1, -1):
        for x0, z0, x1, z1, r in ((0.052, 0.030, 0.022, -0.078, 0.0125), (0.056, 0.030, 0.120, -0.030, 0.0085), (0.040, 0.060, 0.110, 0.080, 0.0120)):
            c.add(cord(curve([(s * x0, 1.880, z0), (s * (x0 + x1) / 2 * 1.06, 1.80, (z0 + z1) / 2 + 0.004), (s * x1, 1.708, z1)], 7), r, r * 0.8), 0.012)
        for x in (0.030, 0.043):
            c.add(cord(curve([(s * x, 1.86, -0.040), (s * (x + 0.010), 1.79, -0.044), (s * (x + 0.020), 1.72, -0.070)], 7), 0.0045), 0.008)


def arm(c, s):
    S, E, H = (flip(at(n + 'R'), s) for n in ('arm', 'fore', 'hand'))
    d1, d2 = unit(E - S), unit(H - E)
    n = unit(np.cross(d2, (0, 0, 1))) * s
    c.add(ball(S, (0.046, 0.048, 0.046)), 0.035)
    c.add(bone(S, E, 0.030, 0.024), 0.02)
    c.add(belly(S + (0, 0.018, 0), S + d1 * 0.20, 0.016, 0.040, 0.012, 0.35), 0.025)
    c.add(belly(S + d1 * 0.06 + (0, 0, -0.018), E + (0, 0, -0.010), 0.008, 0.026, 0.008, 0.45), 0.015)
    c.add(belly(S + d1 * 0.05 + (0, 0, 0.020), E + (0, 0, 0.012), 0.009, 0.027, 0.007, 0.40), 0.015)
    c.add(ball(E, (0.028, 0.029, 0.028)), 0.016)
    c.add(spike(E + (0, 0, 0.012), E - d2 * 0.025 + (0, 0, 0.030), 0.013, 0.006), 0.012)
    for o, r in ((n * 0.013, 0.0125), (-n * 0.013, 0.0135)):
        c.add(cord([E + o * 0.8, E + d2 * 0.18 + o, H + o * 0.9], [r * 1.2, r * 0.95, r]), 0.012)
    c.add(belly(E + (0, 0, -0.010), H - d2 * 0.12 + (0, 0, -0.008), 0.011, 0.025, 0.006, 0.30), 0.012)
    c.add(belly(E + d2 * 0.01 + (0, 0, 0.014), H - d2 * 0.14 + (0, 0, 0.008), 0.010, 0.022, 0.006, 0.32), 0.012)
    c.add(ball(H, (0.021, 0.022, 0.017)), 0.012)
    out, n, d = digits(s)
    for q in out:
        for i, r in enumerate((0.0092, 0.0082, 0.0074)):
            if i + 1 < len(q):
                c.add(cord([q[i], (q[i] + q[i + 1]) / 2, q[i + 1]], [r * 1.05, r * 0.86, r * 0.95]), 0.005)
                c.add(ball(q[i + 1], r * (1.20 if i < 2 else 1.0)), 0.005)
        if len(q) == 4 and q is not out[-1]:
            c.add(cord([H + (q[0] - H) * 0.15, q[0]], 0.0105, 0.0100), 0.010)
            c.add(ball(q[0] + (0, 0, 0.004), 0.0112), 0.006)
    c.add(ball(H + d * 0.055 + (0, 0, -0.004), (0.026, 0.044, 0.013), (0, 0, s * 0.55)), 0.012)


def digits(s):
    """Long fingers. The right hand has closed for good around its microphone."""
    E, H = flip(at('foreR'), s), flip(at('handR'), s)
    d = unit(H - E)
    n = unit(np.cross(d, (0, 0, 1))) * s
    out = []
    for i, (o, size, fan) in enumerate(((-0.029, 0.94, -0.16), (-0.010, 1.06, -0.03), (0.010, 1.02, 0.08), (0.028, 0.84, 0.22))):
        e = unit(d + n * fan)
        pts = [H + d * 0.098 * (1 - 0.06 * (i == 3)) + n * o]
        curl = 0.95 if s > 0 else 0.12
        for length in (0.062, 0.046, 0.032):
            v = unit(e * np.cos(curl) + np.array([0, 0, -1]) * np.sin(curl))
            pts.append(pts[-1] + v * length * size * (1.0 if s > 0 else 1.18))
            curl += 0.95 if s > 0 else 0.22
        out.append(np.array(pts))
    pts = [H + d * 0.026 - n * 0.018 + (0, 0, -0.008)]
    for v, length in ((-n * 0.8 + d * 0.8 + (0, 0, -0.5), 0.050), (d * 0.9 - n * 0.2 + (0, 0, -0.6), 0.040), (d * 0.8 + n * 0.35 + (0, 0, -0.5), 0.030)):
        pts.append(pts[-1] + unit(v) * length)
    out.append(np.array(pts))
    return out, n, d


def leg(c, s):
    P, K, F = (flip(at(n + 'R'), s) for n in ('thigh', 'shin', 'foot'))
    c.add(bone(P, K, 0.066, 0.040), 0.04)
    c.add(belly(P + (0, -0.03, -0.022), K + (0, 0.04, -0.018), 0.030, 0.056, 0.022, 0.40), 0.03)
    c.add(ball(K + (0, 0.004, -0.018), (0.034, 0.038, 0.030)), 0.02)
    c.add(bone(K, F, 0.036, 0.025), 0.025)
    c.add(belly(K + (0, -0.02, 0.018), F + (0, 0.16, 0.020), 0.020, 0.042, 0.012, 0.30), 0.02)
    c.add(ball(F, (0.027, 0.030, 0.030)), 0.02)
    if s < 0:
        return
    # One boot is gone; the foot it was on has spread.
    c.add(ball(F + (0, -0.052, 0.030), (0.027, 0.030, 0.034)), 0.02)
    for i, (o, long) in enumerate(((-0.034, 1.05), (-0.014, 1.0), (0.004, 0.94), (0.021, 0.85), (0.037, 0.72))):
        a, b = F + (o * 0.5, -0.030, -0.035), F + (o * 1.1, -0.082, -0.118 * long)
        r = 0.0125 if i == 0 else 0.0095
        c.add(cord([a, b], [0.017, r]), 0.012)
        m = b + (o * 0.25, 0.000, -0.030 * long)
        t = m + (o * 0.15, -0.006, -0.026 * long)
        c.add(cord([b, m, t], [r, r * 0.86, r * 0.9]), 0.006)


def head(c):
    keep, field = A.torso_shapes, A.Field
    A.torso_shapes, A.Field = (lambda b: []), Clay
    f, q = A.head_field(HEAD)
    A.torso_shapes, A.Field = keep, field
    c.take(f, headed, SCALE)
    ly = q['lips']
    # Cheeks drawn into cords by a mouth that never closes.
    for s in (1, -1):
        c.cut(ball(face_at((s * 0.043, ly + 0.002, -0.066)), (0.013, 0.033, 0.030), (0, s * 0.4, 0)), 0.008)
        for a, b, r in (((0.040, ly + 0.030, -0.080), (0.034, ly - 0.034, -0.080), 0.0022), ((0.049, ly + 0.026, -0.064), (0.042, ly - 0.030, -0.066), 0.0026), ((0.055, ly + 0.024, -0.046), (0.050, ly - 0.020, -0.046), 0.0024)):
            c.add(cord([face_at((s * a[0], *a[1:])), face_at((s * b[0], *b[1:]))], r), 0.006)
        # Sunken under the eye, without a fold.
        e = A.face(HEAD['face'])['eye']
        c.add(ball(face_at((s * e * 1.02, A.EYE_Y - 0.0235, -0.0830)), (0.024, 0.0105, 0.0125)), 0.014)
        # A brow that has come down over eyes set too deep.
        c.add(cord([face_at((s * 0.010, A.EYE_Y + 0.017, -0.1000)), face_at((s * 0.034, A.EYE_Y + 0.021, -0.0985)), face_at((s * 0.058, A.EYE_Y + 0.012, -0.0780))], [0.0060, 0.0075, 0.0050]), 0.012)
    c.cut(ball(face_at((0, ly - 0.004, -0.076)), (0.027, 0.036, 0.040)), 0.006)
    c.cut(cord([face_at((0, ly - 0.010, -0.040)), (0, 1.80, -0.030), (0, 1.70, -0.010)], [0.022, 0.017, 0.022]), 0.008)
    return q


def comb():
    """The rib ends, bare where they stand into the opening."""
    c = Clay()
    for i in range(1, 9):
        for s in (1, -1):
            p = ribs(i, s)
            e, was = p[-1], p[-2]
            d = unit(e - was)
            c.add(cord(curve([was + (e - was) * 0.35, e + d * 0.010, e + d * 0.030 + (0, -0.004, 0.006)], 6), [0.0086, 0.0088, 0.0080, 0.0072, 0.0060, 0.0036]), 0.001)
    return c


def strings():
    """Vocal folds, seven of them, stretched from the throat to the last rib."""
    c = Clay()
    for i, x in enumerate(np.linspace(-1, 1, 7)):
        top = (0.024 * x, 1.722, -0.050 - 0.010 * (1 - x * x))
        mid = (0.047 * x, 1.44, -0.088 - 0.012 * (1 - x * x))
        low = (0.034 * x, 1.150, -0.048 - 0.012 * (1 - x * x))
        r = 0.0036 + 0.0014 * (1 - abs(x))
        c.add(cord(curve([top, mid, low], 13), [r * (1.9 if j in (0, 12) else 1.35 if j in (1, 11) else 1 + 0.15 * np.sin(j * 2.3 + i)) for j in range(13)]), 0.002)
    return c


def hollow():
    """The wet inside: two folds of lung and the spine's own bulge."""
    c = Clay()
    c.add(ball((0, 1.45, 0.085), (0.110, 0.225, 0.045)), 0.02)
    for s in (1, -1):
        for i, y in enumerate((1.60, 1.50, 1.40, 1.31)):
            c.add(ball((s * (0.066 - 0.006 * i), y, 0.040), (0.050, 0.060, 0.044), (0, 0, s * 0.3)), 0.012)
    return c


def sacs():
    """Two lungs outside the body: lobes split by deep fissures, the airway
    branching over them, and a skirt of membrane where they tore out."""
    c = Clay()
    rng = np.random.default_rng(21)
    for s in (1, -1):
        base, lobe = flip(at('sacR'), s), flip(at('lobeR'), s)
        axis = unit(lobe + (s * 0.03, 0.10, 0) - base)
        u = unit(np.cross(axis, (0, 0, 1)))
        v = np.cross(axis, u)
        put = lambda a, b, d: lobe + axis * a + u * b + v * d
        lean = (0.10, 0, -s * 0.30)
        c.add(cord(curve([base + (-s * 0.01, -0.03, -0.045), base + (s * 0.01, 0.03, 0.02), lobe + (-s * 0.04, -0.13, -0.01)], 7), [0.034, 0.034, 0.036, 0.040, 0.050, 0.064, 0.076]), 0.03)
        # An upper, a middle and a lower lobe; the left lung has lost its middle one.
        body = [((0.135, 0.010 * s, -0.010), (0.112, 0.128, 0.104)), ((0.030, 0.062 * s, 0.030), (0.112, 0.104, 0.112)), ((0.010, -0.066 * s, -0.018), (0.098, 0.112, 0.100)), ((-0.095, 0.040 * s, 0.022), (0.116, 0.092, 0.104)), ((-0.085, -0.052 * s, 0.004), (0.090, 0.086, 0.090))]
        if s < 0:
            body[1] = ((0.050, 0.050 * s, 0.030), (0.086, 0.076, 0.090))
            body.append(((0.200, -0.045 * s, 0.020), (0.062, 0.070, 0.060)))
        for q, size in body:
            c.add(ball(put(*q), size, lean), 0.022)
        # Small lobules swelling at the edges.
        for i in range(26):
            a = rng.uniform(0, 2 * np.pi)
            h = rng.uniform(-0.15, 0.17)
            w = 0.150 * np.sqrt(max(0.05, 1 - (h / 0.24) ** 2))
            c.add(ball(put(h, 0.93 * w * np.cos(a), 0.93 * w * np.sin(a)), rng.uniform(0.024, 0.044)), 0.040)
        # The fissures between the lobes.
        for h, tilt, deep in ((0.072, 0.55, 0.016), (-0.050, -0.35, 0.014)):
            ring = [put(h + tilt * 0.13 * np.cos(a), 0.168 * np.cos(a), 0.160 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 25)]
            c.cut(cord(ring, deep * 0.62), 0.016)
        # The airway climbs over the outside and branches, and lies on what is there.
        ops = list(c.ops)

        def lie(points, r):
            q = np.array(points, np.float32)
            for _ in range(8):
                e = 0.004
                d = c.distance(q, ops)
                n = np.stack([c.distance(q + v, ops) - c.distance(q - v, ops) for v in np.eye(3, dtype=np.float32) * e], -1)
                n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
                q -= n * np.clip(d - 0.35 * r, -0.02, 0.02)[:, None]
            return q

        for a0 in (0.5, 1.9, 3.3, 4.7, 5.6):
            pts = []
            for t in np.linspace(0, 1, 7):
                a = a0 + 0.5 * np.sin(t * 3 + a0) * t
                h = -0.20 + 0.39 * t
                w = 0.166 * np.sqrt(max(0.02, 1 - (h / 0.235) ** 2)) + 0.004
                pts.append(put(h, w * np.cos(a), w * np.sin(a)))
            c.add(cord(lie(curve(pts, 26), 0.007), 0.0105, 0.0030), 0.012)
            for j, side in ((2, 1), (3, -1), (4, 1), (5, -1)):
                h = -0.20 + 0.39 * j / 6
                a = a0 + 0.5 * np.sin(j / 2 + a0) * j / 6
                q = []
                for t in np.linspace(0, 1, 11):
                    hh, aa = h + 0.075 * t, a + side * 0.75 * t
                    w = 0.166 * np.sqrt(max(0.02, 1 - (hh / 0.235) ** 2)) + 0.003
                    q.append(put(hh, w * np.cos(aa), w * np.sin(aa)))
                c.add(cord(lie(q, 0.004), 0.0062 - 0.0006 * j, 0.0016), 0.009)
        # Rags of the lining still hold it to the shoulder and the spine.
        for end, rim in (((s * 0.205, 1.700, 0.060), (-0.10, 0.10 * s, -0.10)), ((s * 0.030, 1.745, 0.100), (-0.06, -0.14 * s, -0.02)), ((s * 0.170, 1.560, 0.160), (-0.17, 0.07 * s, 0.07))):
            e, m = vec(*end), put(*rim)
            c.add(cord(curve([e, (e + m) / 2 + (0, -0.020, 0), m], 7), [0.011, 0.0065, 0.0045, 0.0040, 0.0050, 0.0075, 0.012]), 0.016)
            c.add(cord(curve([e + (0, -0.025, 0.012), (e + m) / 2 + (0, -0.045, 0.012), m + (0, -0.03, 0.015)], 7), [0.008, 0.0045, 0.0032, 0.0028, 0.0034, 0.0055, 0.010]), 0.014)
    return c


def hair():
    c = Clay()
    rng = np.random.default_rng(8)
    crown = face_at((0, 1.755, 0.012))
    for i in range(64):
        a = rng.uniform(-2.45, 2.45)
        root = face_at((0.071 * np.sin(a), 1.672 + rng.uniform(0.0, 0.055), 0.004 + 0.088 * np.cos(a)))
        away = unit((np.sin(a), 0, np.cos(a)))
        long = rng.uniform(0.10, 0.30) * (0.55 if abs(a) > 1.9 else 1)
        mid = root + away * 0.020 + (0, -0.05, 0)
        end = root + away * rng.uniform(0.012, 0.045) + (rng.normal(0, 0.012), -long, rng.normal(0, 0.010))
        r = rng.uniform(0.0050, 0.0085)
        c.add(cord(curve([crown * 0.45 + root * 0.55 + away * 0.012 + (0, 0.018, 0), root + away * 0.008, mid, end], 8), [r * 0.9, r, r, r * 0.95, r * 0.85, r * 0.7, r * 0.45, 0.0008]), 0.004)
    c.add(ball(face_at((0, 1.690, 0.016)), (0.078 * SCALE, 0.074 * SCALE, 0.086 * SCALE)), 0.010)
    lo, hi = c.bounds()
    out = Clay()
    # A receding front, and the face kept clear.
    out.add((lo, hi, lambda p: np.maximum(over(c, p, 0) + 0.0022 * (fbm(p * vec(1, 0.12, 1), 330, 2, 4) - 0.5), np.minimum(DST[1] + 0.112 - p[..., 1] - 0.8 * (p[..., 2] + 0.040), -(p[..., 2] + 0.035)))), 0)
    return out


def over(base, p, pad):
    q = p.reshape(-1, 3)
    return base.distance(p, base.near(q.min(0) - pad, q.max(0) + pad))


def limb(p, a, b):
    """How far along a-b each point lies, 0 to 1 and beyond."""
    ab = b - a
    return ((p - a) @ ab) / (ab @ ab)


def shirt(base):
    """A dark western shirt, burst down the front and out at the back."""
    # It hangs from the shoulders, so it lies over the trunk and not in the ribs.
    ops = Clay()
    torso(ops, True)
    for s in (1, -1):
        arm(ops, s)
    ops.ops = [o for o in ops.ops if o[1][1][1] > 0.95 and o[0] > 0]
    S, E = at('armR'), at('foreR')

    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        q = p.copy()
        q[..., 0] += 0.016 * (fbm(p, 12, 2, 13) - 0.5)
        q[..., 2] += 0.016 * (fbm(p, 11, 2, 14) - 0.5)
        trunk = step(0.27, 0.19, np.abs(x)) * step(1.72, 1.60, y)
        folds = 0.013 * ridge(p * vec(1, 0.40, 1), 9, 2, 16) + 0.016 * trunk * ridge(p * vec(1.0, 0.16, 1.0), 15, 2, 17)
        cloth = np.abs(over(ops, q, 0) - 0.010 - 0.014 * trunk - 0.016 * step(1.35, 1.05, y) - folds) - 0.0022
        n = fbm(p, 15, 3, 18) - 0.5
        ax = np.abs(x)
        t = limb(p * vec(1, 1, 1) if False else np.stack([ax, y, z], -1), S, E)
        sleeve = np.where(x > 0, 0.98, 0.62) + 0.45 * n
        hem = np.where(z > 0.02, 0.985, 1.045) + 0.12 * n
        # Open past the comb, and rags at the edges.
        front = np.where(z < 0.03, 0.128 + 0.055 * n + 0.10 * step(1.40, 1.05, y) - ax, -9)
        burst = np.minimum(np.linalg.norm(np.stack([ax - 0.105, (y - 1.60) * 0.72, z - 0.155], -1), axis=-1), 9)
        holes = np.where(z > 0.02, 0.092 + 0.05 * n - burst, -9)
        rip = (fbm(p, 11, 3, 35) - 0.70) * 0.25
        body = np.maximum(hem - y, y - 1.735 + 0.16 * np.maximum(0, 0.09 - ax))
        cut = np.maximum(np.maximum(body, (t - sleeve) * 0.4), np.maximum(np.maximum(front, holes), rip))
        # Below the armpit only the trunk; beyond it only the sleeve.
        return np.maximum(cloth, cut) * 0.75

    c = Clay()
    c.add((vec(-0.62, 0.92, -0.24), vec(0.62, 1.80, 0.30), f), 0)
    return c


def jeans(base):
    ops = Clay()
    ops.ops = [o for o in base.ops if o[1][1][1] < 1.25 and o[1][0][0] * o[1][1][0] >= -0.05]

    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        q = p.copy()
        q[..., 0] += 0.010 * (fbm(p, 15, 2, 43) - 0.5)
        q[..., 2] += 0.012 * (fbm(p, 14, 2, 44) - 0.5)
        folds = 0.013 * ridge(p * vec(0.7, 1.25, 0.7), 10, 2, 46) * (0.5 + 0.8 * step(0.62, 0.30, y) + 0.4 * step(0.90, 1.02, y))
        cloth = np.abs(over(ops, q, 0) - 0.009 - 0.014 * step(0.55, 0.15, y) - folds) - 0.0024
        n = fbm(p, 14, 3, 48) - 0.5
        hem = np.where(x > 0, 0.30 + 0.24 * n, 0.115 + 0.03 * n)
        knee = 0.050 + 0.04 * n - np.linalg.norm(np.stack([x + 0.150, (y - 0.60) * 0.8, z + 0.075], -1), axis=-1)
        return np.maximum(cloth, np.maximum(np.maximum(hem - y, y - 1.120), knee)) * 0.75

    c = Clay()
    c.add((vec(-0.30, 0.07, -0.2), vec(0.30, 1.15, 0.2), f), 0)
    return c


def boot():
    c = Clay()
    F = flip(at('footR'), -1)
    x, z = F[0], F[2]
    c.add(bone((x, 0.30, z + 0.004), (x, 0.095, z + 0.012), 0.052, 0.041), 0.02)
    c.add(ball((x, 0.075, z + 0.020), (0.037, 0.050, 0.046)), 0.03)
    c.add(cord([(x, 0.085, z - 0.02), (x - 0.002, 0.058, z - 0.10), (x - 0.004, 0.042, z - 0.170), (x - 0.004, 0.034, z - 0.215)], [0.042, 0.040, 0.030, 0.014]), 0.02)
    c.cut(slab((x, -0.045, z - 0.06), (0.20, 0.060, 0.40), 0.001), 0.002)
    c.add(slab((x - 0.002, 0.018, z - 0.120), (0.037, 0.0065, 0.100), 0.006), 0.004)
    c.add(slab((x, 0.021, z + 0.034), (0.030, 0.021, 0.027), 0.004), 0.003)
    c.cut(bone((x, 0.33, z), (x, 0.14, z + 0.004), 0.047, 0.036), 0.002)
    c.cut(slab((x, 0.345, z), (0.09, 0.030, 0.09), 0.001, (0.18, 0, 0)), 0.003)
    return c


def metal():
    """A belt with its trophy buckle, and pearl snaps."""
    c = Clay()
    ring = [(0.140 * np.cos(a), 1.098 + 0.012 * np.sin(a), 0.010 + 0.112 * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 41)]
    c.add(cord(ring, 0.0042, flat=(1, 3.6, 1)), 0.001)
    c.add(ball((0, 1.088, -0.116), (0.043, 0.030, 0.0075), (0.12, 0, 0)), 0.002)
    c.add(ball((0, 1.088, -0.1225), (0.026, 0.017, 0.0055), (0.12, 0, 0)), 0.001)
    return c


def mic():
    """The microphone, and the cable it trails."""
    c = Clay()
    out, n, d = digits(1)
    palm = at('handR') + d * 0.092 + (0, 0, -0.030)
    c.add(cord([palm - n * 0.095, palm + n * 0.085], [0.0145, 0.0110]), 0.001)
    head = palm - n * 0.128
    c.add(ball(head, 0.0265), 0.003)
    c.add(cord([head + n * 0.012 + v for v in [0.026 * (d * np.cos(a) + np.array([0, 0, 1]) * np.sin(a)) for a in np.linspace(0, 2 * np.pi, 13)]], 0.0036), 0.001)
    tail = curve([palm + n * 0.085, palm + n * 0.115 + (0, -0.01, 0.025), at('cable'), at('cable2'), at('cable3'), (0.86, 0.06, 0.16)], 40)
    c.add(cord(tail, 0.0036), 0.001)
    return c


def bands():
    """Festival wristbands, one for every year he played."""
    c = Clay()
    E, H = flip(at('foreR'), -1), flip(at('handR'), -1)
    d = unit(H - E)
    u = unit(np.cross(d, (0, 0, 1)))
    v = np.cross(d, u)
    for i, t in enumerate((0.030, 0.049, 0.066, 0.088, 0.106)):
        o = H - d * t
        r = 0.0265 + 0.0014 * i
        c.add(cord([o + d * 0.004 * np.sin(a + i) + u * r * np.cos(a) + v * (r - 0.003) * np.sin(a) for a in np.linspace(0, 2 * np.pi, 19)], 0.0015, flat=(3.6, 3.6, 1.2)), 0.0005)
    return c


def body():
    c = Clay()
    torso(c)
    neck(c)
    for s in (1, -1):
        arm(c, s)
        leg(c, s)
    return c, head(c)


def mouth_parts(q):
    c = Clay()
    c.add(ball(face_at((0, q['lips'] - 0.004, -0.046)), (0.036, 0.034, 0.036)), 0.01)
    up, low = Clay(), Clay()
    for s, upper, tooth in A.teeth(q, 3.3, HEAD['seed'], 0.10):
        (up if upper else low).add(headed(s), 0.0004 if tooth else 0.002)
    low.add(cord([face_at((0, q['lips'] - 0.026, -0.050)), face_at((0.002, q['lips'] - 0.021, -0.080)), face_at((0.004, q['lips'] - 0.027, -0.100))], [0.013, 0.012, 0.007], flat=(1.3, 0.6, 1)), 0.003)
    return c, up, low


def parts():
    skin, q = body()
    cave, up, low = mouth_parts(q)
    return dict(skin=(skin, 0.0020, 22000, 1.0, None), sacs=(sacs(), 0.0026, 4200, 0.9, None), strings=(strings(), 0.0012, 1700, 0.9, 'strings'), bone=(comb(), 0.0013, 1500, 0.9, None),
                hollow=(hollow(), 0.0024, 900, 0.8, 'chest'), shirt=(shirt(skin), 0.0021, 4200, 0.8, None), jeans=(jeans(skin), 0.0022, 3000, 0.8, None), boot=(boot(), 0.0018, 900, 0.8, None),
                metal=(metal(), 0.0014, 700, 0.8, 'hips'), mic=(mic(), 0.0013, 900, 0.8, None), bands=(bands(), 0.0009, 700, 1.1, 'foreL'), hair=(hair(), 0.0017, 3400, 0.7, None),
                mouth=(cave, 0.0016, 260, 0.7, 'head'), upper=(up, 0.0009, 700, 1.5, 'head'), lower=(low, 0.0009, 900, 1.5, 'jaw'))


EYES = [face_at((s * A.face(HEAD['face'])['eye'], A.EYE_Y - 0.0005, -0.0905)) for s in (-1, 1)]
EYE_R = 0.0124 * SCALE
VIEWS = dict(front=((0.6, 1.5, -5.0), (0, 1.1, 0), 62), back=((-1.3, 1.7, 4.8), (0, 1.15, 0), 62), chest=((0.45, 1.6, -1.7), (0, 1.45, 0), 62), face=((0.3, 1.9, -0.95), (0, 1.88, -0.05), 85), side=((3.0, 1.6, -2.6), (0, 1.25, 0.05), 62), hand=((1.25, 1.1, -0.75), (0.82, 1.02, 0), 70))

# ---- Binding ----
LOOSE = ('jaw', 'hair', 'strings', 'cable', 'cable2', 'cable3', 'flapL', 'flapR', 'sacL', 'sacR', 'lobeL', 'lobeR')
TAILS = dict(head=(0, 2.02, 0.0), jaw=(0, 1.80, -0.09), hips=(0, 1.12, 0.0), chest=(0, 1.66, 0.03), cable3=(0.86, 0.06, 0.16), hair=(0, 1.72, 0.11))
for _s, _k in ((-1, 'L'), (1, 'R')):
    TAILS['claw' + _k] = (0.925 * _s, 0.84, -0.06)
    TAILS['toes' + _k] = (0.175 * _s, 0.02, -0.20)
    TAILS['lobe' + _k] = (0.265 * _s, 2.02, 0.22)
GIRTH = dict(chest=3.0, belly=1.9, hips=2.4, head=1.9)
CHAINS = dict(sacs=['sacL', 'sacR', 'lobeL', 'lobeR'], hair=['head', 'hair'], mic=['handR', 'cable', 'cable2', 'cable3'])
SOFT = dict(skin=8, sacs=14, hair=5, mic=2)
RIGID = ('boot',)
REACH = dict(skin=0.009, sacs=0.010, shirt=0.006, jeans=0.006, strings=0.003, bone=0.004, hair=0.006, upper=0.003, lower=0.003, mic=0.003, bands=0.0025, metal=0.003, eye0=0.003, eye1=0.003, hollow=0.006, boot=0.005)


def wrinkle(k, p):
    if k == 'skin':
        face = step(1.84, 1.90, p[:, 1])
        d = (ridge(p * vec(1, 0.6, 1), 52, 3, 81) - 0.62) * 0.0026 * (1 - 0.7 * face)
        d += (fbm(p, 120, 3, 82) - 0.5) * 0.0014 * (1 - 0.4 * face)
        vein = step(0.78, 0.97, ridge(p + 0.02 * fbm(p, 12, 2, 5)[:, None], 13, 2, 83))
        return d + vein * 0.0020 * (1 - 0.5 * face)
    if k == 'sacs':
        vein = step(0.74, 0.97, ridge(p + 0.03 * fbm(p, 9, 2, 6)[:, None], 16, 3, 84))
        return vein * 0.0022 + (fbm(p, 70, 3, 85) - 0.5) * 0.0018
    if k == 'hollow':
        return (ridge(p, 40, 3, 86) - 0.5) * 0.0060
    if k in ('shirt', 'jeans'):
        return (fbm(p, 90, 3, 87) - 0.5) * 0.0014


def density(k, c):
    if k == 'skin':
        return 2.4 if c[1] > 1.86 and c[2] < 0 else 1.6 if c[1] > 1.70 else 1.4 if c[2] < 0 and abs(c[0]) < 0.2 and c[1] > 1.1 else 0.95
    if k == 'jeans':
        return 1.0 if c[2] < 0 else 0.85
    return 1.0


def bind(k, p, w, index):
    if k in ('skin', 'bone', 'shirt'):
        # The front of the ribs opens like shutters, hinged at the flanks.
        f = step(0.050, -0.075, p[:, 2]) * step(1.10, 1.22, p[:, 1]) * step(1.72, 1.62, p[:, 1]) * (np.abs(p[:, 0]) < 0.24)
        if k == 'bone':
            f = np.ones(len(p))
        if k == 'shirt':
            f = f * 0.9
        for s, b in ((-1, 'flapL'), (1, 'flapR')):
            m = f * (p[:, 0] * s > 0)
            for c in ('chest', 'belly', 'strings'):
                w[:, index[b]] += w[:, index[c]] * m
                w[:, index[c]] *= 1 - m
    if k == 'bone':
        w[:] = 0
        w[p[:, 0] < 0, index['flapL']] = 1
        w[p[:, 0] >= 0, index['flapR']] = 1
    if k == 'skin':
        q = lift((p - DST) / SCALE + SRC)
        ly = A.face(HEAD['face'])['lips']
        line = ly - 0.002 + np.interp(-q[:, 2], [0.0, 0.03, 0.07, 0.106], [0.034, 0.022, 0.004, 0.0])
        j = step(0.012, -0.014, q[:, 1] - line) * step(0.014, -0.030, q[:, 2]) * step(1.505, 1.535, q[:, 1])
        for b, share in (('head', 1.0), ('neck', 0.75)):
            w[:, index['jaw']] += w[:, index[b]] * j * share
            w[:, index[b]] *= 1 - share * j
    if k == 'sacs':
        # Rooted in the back.
        root = step(0.125, 0.075, p[:, 2]) * step(1.66, 1.60, p[:, 1])
        w *= (1 - root)[:, None]
        w[:, index['chest']] += root
    return w


# ---- What tears and what opens (src/creatures/body.ts) ----
PORES = 20
STUMPS = []
_d = unit(at('handR') - at('foreR'))
_n = unit(np.cross(_d, (0, 0, 1)))
MIC_HEAD = at('handR') + _d * 0.092 + (0, 0, -0.030) - _n * 0.128


def tearable(k, bone):
    """part 0: the strings, which go when the chest does."""
    return 0 if k == 'strings' else 16


def region(k, bone):
    """0 head, 1 chest, 2 and 3 the lungs, 4 arms, 5 legs; 6 never opens."""
    if k == 'sacs':
        return 2 if bone.endswith('L') else 3
    if k != 'skin':
        return 6
    if bone in ('head', 'jaw', 'neck'):
        return 0
    if bone[-1] not in 'LR' or bone[:-1] in ('flap', 'collar'):
        return 1
    return 5 if bone[:-1] in ('thigh', 'shin', 'foot', 'toes') else 4
