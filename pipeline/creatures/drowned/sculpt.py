"""The Drowned: somebody the lake kept.

Swollen and pale, lips and eyelids eaten by fish, both lungs floated out
through the back of the ribs. It rises by filling them and sinks by emptying
them. Legs bound into one trailing limb by water weed and fishing line, half a
life vest still buckled on, and a hire scooter's handlebars grown into the
spine.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from flesh import (A, Copy, Frame, Piece, Sculpt, ball, bone, curve, gullet, foot_shapes, globe, mirror, person, rot, slab, smin, step, tube, value)  # noqa: E402

B = person(face=2, fat=0.72, muscle=1.16, shoulder=0.218, gaunt=0.0, stare=1.0, gape=1.0, claw=0.62, seed=17)
S = np.array(A.joints(B)['shoulder'])
E = np.array(A.joints(B)['elbow'])
W = np.array(A.joints(B)['wrist'])


def scaled(pivot, R, s=1.0):
    return Frame(t=pivot) @ Frame(R, s=s) @ Frame(t=-np.asarray(pivot, float))


def arm(side, up_s, fore_s, hand_s, turn, bend):
    c = np.array((side, 1, 1))
    up = scaled(S * c, rot(*turn), up_s)
    fore = up @ scaled(E * c, rot(*bend), fore_s / up_s)
    hand = fore @ scaled(W * c, rot(0, 0, side * -6), hand_s / fore_s)
    return up, fore, hand


ARMS = {
    # The right arm is the one that reaches: long, its two forearm bones parted.
    'R': arm(1, 1.22, 1.78, 1.95, (0, 0, 42), (-10, 0, 6)),
    # The left is swollen tight, the wrist choked by line.
    'L': arm(-1, 1.16, 1.34, 1.72, (0, 0, -38), (-14, 0, -6)),
}
HEAD = Frame(t=(0, -0.012, -0.075)) @ scaled((0, 1.545, 0), rot(-4, 0, 7), 1.2)


def joints():
    """name -> (parent, where it turns), in the bind pose: upright, arms out."""
    j = {'hips': (None, (0, 0.95, 0.01)), 'spine': ('hips', (0, 1.06, 0.015)), 'chest': ('spine', (0, 1.24, 0.02)),
         'neck': ('chest', (0, 1.455, 0.005)), 'head': ('neck', HEAD.at((0, 1.575, 0.0))), 'jaw': ('head', HEAD.at((0, 1.608, -0.006)))}
    for t, s in (('R', 1), ('L', -1)):
        up, fore, hand = ARMS[t]
        c = np.array((s, 1, 1))
        j['upper' + t] = ('chest', up.at(S * c))
        j['fore' + t] = ('upper' + t, fore.at(E * c))
        j['hand' + t] = ('fore' + t, hand.at(W * c))
        j['grip' + t] = ('hand' + t, hand.at((W + (0.002, -0.080, -0.004)) * c))
        j['float' + t] = ('chest', (0.085 * s, 1.30, 0.085))
    j['tailA'] = ('hips', (0, 0.84, 0.01))
    j['tailB'] = ('tailA', (0, 0.44, -0.01))
    j['tailC'] = ('tailB', (0, 0.06, 0.03))
    j['bar'] = ('spine', (0.02, 1.10, 0.10))
    j['weed'] = ('head', HEAD.at((0, 1.72, 0.03)))
    return j


BELLY = ball((0.012, 1.07, -0.070), (0.182, 0.190, 0.150), (0.1, 0, 0.05))


def torso_distance():
    parts = A.torso_shapes(B)

    def f(p):
        d = np.full(p.shape[:-1], 9.0, np.float32)
        for (lo, hi, g), k in parts:
            d = smin(d, g(p), k)
        return smin(d, BELLY[2](p), 0.09)
    return f


def vest():
    """Half a life vest: foam slabs hugging the chest, one side torn away."""
    d = torso_distance()

    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        t = d(p)
        tear = 0.030 * (value(p, 26, 3) - 0.5) + 0.05 * (value(p, 9, 4) - 0.5)
        out = np.abs(t - 0.030) - 0.0185
        # The left panel runs shoulder to waist; the right is torn off at the ribs.
        low = np.where(x < 0.01, 1.02, 1.245) + tear * 1.4
        edge = np.maximum(low - y, y - 1.425)
        neck = np.where(y > 1.27, 0.082 + 0.17 * np.clip(y - 1.27, 0, 1) - np.abs(x), -9.0)
        front = np.where(z < 0.0, np.maximum(0.014 - np.abs(x - 0.004), neck), 9.0)
        # Channels between the foam slabs.
        seam = np.abs(((y - 1.02) / 0.098) % 1 - 0.5) * 0.098
        out = out + 0.011 * np.exp(-((0.049 - seam) / 0.006) ** 2)
        return np.maximum(np.maximum(out, edge), np.maximum(front, np.abs(x) - 0.172)) * 0.8

    return np.array((-0.26, 0.96, -0.30), np.float32), np.array((0.26, 1.46, 0.05), np.float32), f


def torso(s):
    for sh, k in A.torso_shapes(B):
        y = (sh[0][1] + sh[1][1]) / 2
        s.add(sh, k, 'hips' if y < 1.0 else 'spine' if y < 1.17 else 'chest' if y < 1.44 else 'neck')
    s.add(BELLY, 0.09, 'spine')
    # Gas under the skin: uneven swellings.
    for c, r, b in (((-0.135, 1.115, 0.030), (0.070, 0.085, 0.075), 'spine'), ((0.140, 0.985, -0.030), (0.065, 0.070, 0.080), 'hips'), ((0.105, 1.335, -0.095), (0.066, 0.055, 0.040), 'chest'),
                    ((-0.045, 1.495, -0.050), (0.052, 0.050, 0.042), 'neck'), ((0.058, 1.505, -0.026), (0.046, 0.058, 0.045), 'neck'), ((0, 1.47, 0.052), (0.075, 0.060, 0.045), 'neck')):
        s.add(ball(c, r), 0.05, b)
    # The neck, swollen up around the head.
    s.add(bone((0, 1.40, 0.0), HEAD.at((0, 1.535, 0.004)), 0.082, 0.074), 0.05, 'neck')
    for i in range(3):
        a, b = np.array((0, 1.40, 0.0)), HEAD.at((0, 1.535, 0.004))
        c = a + (b - a) * (0.42 + 0.24 * i)
        ring = [c + np.array((np.cos(t) * 0.086, 0.012 * np.sin(t + i * 2), np.sin(t) * 0.084)) for t in np.linspace(0, 2 * np.pi, 13)]
        tube(s, ring, 0.013, 0.012, 0.020, 'neck', n=20, wobble=0.15, seed=i + 60)
    # Skin that has let go and slid: hanging aprons at the waist.
    for y, dz, r in ((0.965, -0.198, 0.016), (0.915, -0.165, 0.014), (0.900, -0.120, 0.012)):
        pts = [(np.sin(a) * (0.185 - 0.1 * (1.0 - y)), y + 0.028 * np.cos(2.3 * a + y * 40) - 0.02 * abs(np.sin(a)), dz * np.cos(a) + 0.012) for a in np.linspace(-1.75, 1.75, 11)]
        tube(s, pts, r, r * 0.8, 0.035, 'hips', n=22, wobble=0.12, seed=int(y * 999))
    # The back of the ribs, opened outward around the lungs.
    for side in (1, -1):
        for i in range(6):
            y = 1.385 - i * 0.047
            out = 0.100 + 0.026 * np.sin(i * 1.3 + side)
            r = 0.9 + 0.12 * np.sin(i * 2.3 + side)
            # Each rib has swung out like a door and curls round a float.
            pts = [(side * 0.022, y, 0.092), (side * 0.075, y + 0.016, 0.105), (side * (0.185 + 0.02 * np.sin(i * 2.1)), y + 0.02 * np.cos(i * 3.1), 0.125 + out * 0.5), (side * 0.235 * r, y - 0.012, 0.150 + out), (side * 0.175 * r, y - 0.040, 0.205 + out)]
            tube(s, pts, 0.0125, 0.0050, 0.009, 'chest', 'bone', n=14, wobble=0.07, seed=i + 40)
    for i in range(9):
        y = 1.43 - i * 0.046
        s.add(ball((0, y, 0.098 + 0.012 * np.sin(i * 0.6)), (0.013, 0.013, 0.022)), 0.014, 'chest' if y > 1.17 else 'spine', 'bone')
    s.cut(ball((0, 1.27, 0.150), (0.120, 0.150, 0.066)), 0.026)


def lungs(s):
    """Two floats, each a lung swollen to the size of a loaf."""
    rng = np.random.default_rng(8)
    for side, tag in ((1, 'R'), (-1, 'L')):
        b = 'float' + tag
        big = 1.45 if side > 0 else 1.2
        c = np.array((side * (0.075 + 0.035 * big), 1.27, 0.165))
        s.restore(ball(c, (0.060 * big, 0.125 * big, 0.060 * big), (0.30, side * 0.2, side * -0.24)), 0.010, b, 'lung')
        # Lobes, tight as grapes against one another.
        for i in range(17):
            u, a = rng.uniform(-1, 1), rng.uniform(0, 6.283)
            n = np.array((np.cos(a) * np.sqrt(1 - u * u), u, np.sin(a) * np.sqrt(1 - u * u)))
            if n[2] < -0.45:
                continue
            q = c + n * (0.047 * big, 0.108 * big, 0.050 * big)
            s.restore(ball(q, rng.uniform(0.024, 0.042) * big), 0.007, b, 'lung')
        s.restore(bone((side * 0.02, 1.36, 0.075), c + (0, 0.05, -0.03), 0.020, 0.026), 0.014, b, 'lung')


def arms(s):
    for tag, side in (('R', 1), ('L', -1)):
        up, fore, hand = ARMS[tag]
        flip = (lambda x: x) if side > 0 else mirror
        for i, (sh, k) in enumerate(A.arm_shapes(B)):
            f, n = (up, 'upper') if i < 4 else (fore, 'fore') if i < 10 else (hand, 'hand')
            if n == 'hand' and i > 12:
                n = 'grip'
            s.add(f.shape(flip(sh)), k * (1.25 if n in ('upper', 'fore') else 1.4), n + tag)
        c = np.array((side, 1, 1))
        # Web of slipped skin between the fingers.
        x, y, z = W
        for i in range(3):
            q = np.array((x - 0.004, y - 0.098 - 0.004 * (i == 1), z - 0.022 + i * 0.0185)) * c
            s.add(hand.shape(ball(q, (0.0045, 0.022, 0.0105))), 0.008, 'grip' + tag, 'web')
        for sh in A.nails(W, B['claw']):
            s.restore(hand.shape(flip(sh)), 0.002, 'grip' + tag, 'nail')
    up, fore, hand = ARMS['R']
    # Swollen past its skin: the long forearm has split to its two bones.
    m = (E + W) / 2
    s.cut(fore.shape(ball(m + (0.004, 0.01, -0.020), (0.016, 0.070, 0.030))), 0.014)
    s.restore(fore.shape(bone(E + (0.012, -0.02, -0.012), W + (0.010, 0.012, -0.016), 0.0095, 0.0085)), 0.008, 'foreR', 'bone')
    s.restore(fore.shape(bone(E + (-0.008, -0.02, 0.004), W + (-0.004, 0.012, 0.010), 0.0085, 0.0075)), 0.008, 'foreR', 'bone')
    up, fore, hand = ARMS['L']
    c = np.array((-1, 1, 1))
    s.add(fore.shape(ball((E + (0.004, -0.10, 0)) * c, (0.050, 0.095, 0.048))), 0.05, 'foreL')
    s.add(up.shape(ball((S + (0.010, -0.15, 0)) * c, (0.058, 0.120, 0.058))), 0.05, 'upperL')
    # Line wound tight, the flesh bulging either side of each turn.
    for f, p, r in ((fore, E + (0.006, -0.175, 0), 0.046), (fore, E + (0.006, -0.200, 0), 0.043), (fore, E + (0.006, -0.050, 0), 0.052), (up, S + (0.012, -0.200, 0), 0.056), (up, S + (0.010, -0.105, 0), 0.062)):
        ring = [p + np.array((np.cos(a) * r, 0.010 * np.sin(a + r * 90), np.sin(a) * r)) for a in np.linspace(0, 2 * np.pi, 13)]
        for a, b in zip(ring, ring[1:]):
            s.cut(f.shape(bone(a * c, b * c, 0.0085, 0.0085)), 0.014)


def tail(s):
    b = {**B, 'fat': 0.5}
    for side in (1, -1):
        flip = (lambda x: x) if side > 0 else mirror
        c = np.array((side, 1, 1))
        thigh = Frame.about((0.095 * side, 0.88, 0), rot(6, 0, side * -3.5))
        shin = thigh @ Frame.about(np.array((0.099, 0.47, 0)) * c, rot(-12, 0, side * -2))
        foot = shin @ scaled(np.array((0.099, 0.087, 0.014)) * c, rot(-62 if side > 0 else -48, side * 30, side * 12), 1.75)
        for i, (sh, k) in enumerate(A.leg_shapes(b)):
            f, n = (thigh, 'tailA') if i < 2 else (shin, 'tailB')
            s.add(f.shape(flip(sh)), 0.055, n)
        for sh, k in foot_shapes():
            s.add(foot.shape(flip(sh)), k * 1.5, 'tailC')
        # Skin drawn out between the toes into a ragged fluke.
        for i in range(4):
            s.add(foot.shape(flip(ball((0.086 + i * 0.0135, 0.017, -0.118), (0.0085, 0.0045, 0.034)))), 0.008, 'tailC', 'web')
    # What has grown between the legs.
    s.add(bone((0, 0.80, 0.0), (0, 0.50, -0.02), 0.060, 0.034, (1, 1, 0.75)), 0.06, 'tailA')
    s.add(bone((0, 0.50, -0.02), (0, 0.14, 0.02), 0.034, 0.022, (1, 1, 0.6)), 0.05, 'tailB')
    # Cords of weed root and line bind them.
    rng = np.random.default_rng(5)
    for i in range(9):
        y = 0.74 - i * 0.075
        r = 0.158 - 0.075 * float(step(0.75, 0.15, np.array(y)))
        tilt = rng.normal(0, 0.35)
        ring = [(np.cos(a) * r, y + 0.045 * np.sin(a + tilt * 5) + tilt * 0.05 * np.cos(a), np.sin(a) * r * 0.70 - 0.012) for a in np.linspace(0, 2 * np.pi, 13)]
        tube(s, ring, 0.0085, 0.0070, 0.007, 'tailA' if y > 0.46 else 'tailB', 'weed', n=26, wobble=0.18, seed=i)


def scooter(s):
    """The stem and handlebars of a hire scooter, flesh crept up the stem."""
    lean = [np.array(q) for q in ((0.018, 1.04, 0.075), (0.026, 1.20, 0.150), (0.040, 1.60, 0.255), (0.050, 1.86, 0.300))]
    top = lean[-1]
    s.restore(bone(lean[1], lean[2], 0.021, 0.021), 0.004, 'bar', 'metal')
    s.restore(bone(lean[2], lean[3], 0.021, 0.0185), 0.003, 'bar', 'metal')
    s.restore(bone(lean[2] + (0, 0.045, 0.012), lean[2] + (0, 0.085, 0.022), 0.028, 0.028), 0.003, 'bar', 'rubber')
    a, b = top + (-0.255, -0.055, 0.030), top + (0.262, 0.045, -0.022)
    s.restore(bone(a, b, 0.0135, 0.0135), 0.004, 'bar', 'metal')
    d = (b - a) / np.linalg.norm(b - a)
    for p, q in ((a, a + d * 0.125), (b, b - d * 0.125)):
        s.restore(bone(p, q, 0.0185, 0.0185), 0.002, 'bar', 'rubber')
    for p, k in ((a + d * 0.145, 1), (b - d * 0.145, -1)):
        s.restore(bone(p + (0, -0.006, -0.016), p + d * k * -0.090 + (0, -0.018, -0.046), 0.0055, 0.0045), 0.003, 'bar', 'metal')
    # The controller's box and its lamp, under the bar.
    s.restore(slab(top + (0.002, 0.012, -0.012), (0.044, 0.030, 0.020), 0.007, tuple(np.radians((18, 4, 11)))), 0.004, 'bar', 'rubber')
    s.restore(ball(top + (-0.002, -0.040, -0.032), (0.022, 0.020, 0.014)), 0.003, 'bar', 'lamp')
    # Brake cable, hanging loose.
    tube(s, [a + d * 0.15, a + d * 0.12 + (0, -0.11, -0.05), top + (-0.03, -0.17, -0.055), lean[2] + (0, 0.03, -0.018)], 0.0036, 0.0036, 0.002, 'bar', 'rubber', n=14)
    # Flesh and root climbing it.
    s.restore(bone((0.016, 1.03, 0.070), (0.030, 1.27, 0.178), 0.050, 0.026), 0.035, 'bar', 'skin')
    s.restore(bone((0.030, 1.27, 0.178), (0.035, 1.40, 0.206), 0.027, 0.020), 0.022, 'bar', 'skin')
    for i in range(4):
        pts = [np.array((0.028, 1.18, 0.140)) + u * np.array((0.020, 0.44 - 0.07 * i, 0.112 - 0.016 * i)) + 0.024 * np.array((np.cos(u * 9 + i * 1.7), 0, np.sin(u * 9 + i * 1.7))) for u in np.linspace(0, 1, 7)]
        tube(s, pts, 0.008, 0.0035, 0.010, 'bar', 'skin' if i % 2 else 'weed', n=16, wobble=0.15, seed=i + 70)


def build():
    s = Sculpt()
    torso(s)
    arms(s)
    tail(s)
    lungs(s)
    scooter(s)
    s.restore(vest(), 0.004, 'chest', 'vest')
    mussels(s)
    return s


def mussels(s):
    """Zebra mussels, crusted wherever something has kept still."""
    rng = np.random.default_rng(12)
    lean = np.array([(0.026, 1.20, 0.150), (0.040, 1.60, 0.255), (0.050, 1.86, 0.300)])
    spots = [(lean[0] + (lean[1] - lean[0]) * u, 0.030, 'bar', 15) for u in (0.60, 0.80, 0.98)] + [(lean[2] + (0.13, 0.02, -0.01), 0.022, 'bar', 9)]
    spots += [(np.array((-0.205, 1.375, 0.02)), 0.045, 'chest', 20), (np.array((0.10, 0.80, -0.10)), 0.05, 'tailA', 18), (np.array((-0.06, 0.52, 0.06)), 0.045, 'tailB', 14)]
    for c, r, b, n in spots:
        for _ in range(n):
            d = rng.normal(size=3)
            d /= np.linalg.norm(d)
            q = c + d * r * rng.uniform(0.75, 1.1)
            s.restore(ball(q, (0.0065, 0.0135, 0.0050), tuple(rng.uniform(-1.5, 1.5, 3))), 0.0015, b, 'shell')


HINGE = (0.0, 1.608, -0.006)
OPEN = -40  # degrees the jaw hangs open in the bind pose


def head():
    """A long skull the fish have been at: lips, lids and nose gone, the jaw let go. World space."""
    s = Sculpt()
    J = HEAD @ Frame.about(HINGE, rot(OPEN, 3, -6))
    up = lambda sh, k=0.012, stuff='skin': s.add(HEAD.shape(sh), k * HEAD.s, 'head', stuff)
    jaw = lambda sh, k=0.012, stuff='skin': s.add(J.shape(sh), k * HEAD.s, 'jaw', stuff)

    def pair(fn, sh, *a):
        fn(sh, *a)
        fn(mirror(sh), *a)
    # Skull: narrow, pinched at the temples, the brow a shelf over the eyes.
    up(ball((0, 1.700, 0.016), (0.064, 0.070, 0.088)), 0.03)
    up(ball((0, 1.698, -0.046), (0.052, 0.046, 0.044)), 0.03)
    up(ball((0, 1.628, -0.046), (0.040, 0.044, 0.042)), 0.02)
    up(ball((0, 1.612, -0.074), (0.027, 0.020, 0.026)), 0.014)
    pair(up, bone((0.010, 1.671, -0.093), (0.052, 1.672, -0.066), 0.0115, 0.0090), 0.022)
    pair(up, bone((0.022, 1.632, -0.088), (0.060, 1.638, -0.044), 0.0085, 0.0095), 0.012)
    pair(up, bone((0.060, 1.638, -0.044), (0.064, 1.640, 0.006), 0.0070, 0.0080), 0.012)
    up(bone((0, 1.670, -0.094), (0, 1.652, -0.103), 0.0060, 0.0062), 0.014)
    up(bone((0, 1.640, 0.045), (0, 1.510, 0.040), 0.044, 0.052), 0.04)
    s.add(HEAD.shape(ball((0, 1.560, 0.020), (0.046, 0.060, 0.034))), 0.03, 'neck')
    # Mandible: long, the chin a knuckle.
    pair(jaw, bone((0.057, 1.610, -0.006), (0.050, 1.556, -0.018), 0.0095, 0.0105), 0.010)
    pair(jaw, bone((0.050, 1.556, -0.018), (0.015, 1.538, -0.094), 0.0105, 0.0100), 0.012)
    jaw(ball((0, 1.534, -0.097), (0.020, 0.013, 0.011)), 0.012)
    jaw(ball((0, 1.549, -0.046), (0.034, 0.007, 0.046)), 0.010, 'flesh')
    # A tongue, swollen past its teeth and gone dark.
    jaw(bone((0, 1.562, -0.030), (0.004, 1.571, -0.074), 0.0165, 0.0150, (1.15, 0.7, 1)), 0.008, 'flesh')
    jaw(bone((0.004, 1.571, -0.074), (0.009, 1.560, -0.104), 0.0145, 0.0085, (1.2, 0.6, 1)), 0.008, 'flesh')
    cut = lambda sh, k: s.cut(HEAD.shape(sh), k * HEAD.s)
    for m in (1, -1):
        # Sockets far too big for what is in them.
        cut(ball((m * 0.0300, 1.6500, -0.0960), (0.0220, 0.0185, 0.0340), (0.1, m * 0.25, m * -0.28)), 0.005)
        cut(ball((m * 0.0068, 1.6310, -0.1060), (0.0062, 0.0135, 0.018), (0, 0, m * 0.30)), 0.003)
        cut(ball((m * 0.076, 1.680, -0.040), (0.017, 0.028, 0.032)), 0.018)
        cut(ball((m * 0.054, 1.604, -0.064), (0.017, 0.022, 0.030)), 0.010)
    # The roof of the mouth and the throat behind it.
    cut(ball((0, 1.578, -0.060), (0.024, 0.026, 0.046)), 0.006)
    cut(bone((0, 1.572, -0.050), (0, 1.530, 0.004), 0.021, 0.019), 0.010)
    keep = lambda f, sh, b, k=0.006, stuff='skin': s.restore(f.shape(sh), k * HEAD.s, b, stuff)
    # Rags of lid along the upper edge of each socket.
    keep(HEAD, bone((0.014, 1.6655, -0.0955), (0.048, 1.6615, -0.0800), 0.0045, 0.0030), 'head', 0.012)
    keep(HEAD, bone((-0.013, 1.6640, -0.0965), (-0.049, 1.6560, -0.0790), 0.0055, 0.0032), 'head', 0.012)
    # What holds the jaw on: strings of cheek, stretched long, with the dark behind them.
    rng = np.random.default_rng(6)
    for m in (1, -1):
        for i in range(8):
            u = i / 7
            if i in ((1, 3) if m > 0 else (2,)):  # torn through
                continue
            a = HEAD.at((m * (0.038 + 0.024 * u ** 0.7), 1.630 + 0.006 * u, -0.080 + 0.066 * u))
            b = J.at((m * (0.030 + 0.024 * u ** 0.7), 1.552 + 0.018 * u, -0.070 + 0.058 * u))
            mid = (a + b) / 2 + np.array((m * -0.007, 0.0, 0.006)) + rng.normal(0, 0.0030, 3)
            # Half goes with the skull, half with the jaw, so it stretches between them.
            for ends, b_ in (((a, a * 0.7 + mid * 0.3, mid), 'head'), ((mid, b * 0.7 + mid * 0.3, b), 'jaw')):
                tube(s, ends, 0.0060 if i > 3 else 0.0042, 0.0056 if i > 3 else 0.0040, 0.014 if i > 4 else 0.004, b_, 'skin' if i > 3 else 'flesh', n=6, wobble=0.30, seed=i + 20 * m)
        # Skin off the jaw's edge, in long drips.
        for i in range(4):
            q = J.at((m * (0.016 + 0.012 * i), 1.530 + 0.004 * i, -0.088 + 0.022 * i))
            d = rng.uniform(0.016, 0.050)
            tube(s, [q + (0, 0.006, 0), q + (m * 0.002, -d * 0.5, 0.002), q + (m * 0.003, -d, 0.007)], 0.0065, 0.0016, 0.008, 'jaw', 'skin', n=7, wobble=0.2, seed=70 + i + 5 * m)
    # What is left of an ear on one side.
    keep(HEAD, ball((0.067, 1.640, 0.022), (0.0055, 0.026, 0.016), (0.16, -0.45, 0.10)), 'head')
    # Teeth, long now the gums have drawn back; the front ones a stained row with gaps.
    for upper in (True, False):
        f, y, d = (HEAD, 1.6000, -1) if upper else (J, 1.5520, 1)
        n = 14
        for i in range(n):
            t = -1.35 + 2.7 * i / (n - 1)
            if rng.random() < 0.14:
                continue
            h = rng.uniform(0.0130, 0.0185) * (1.15 if 4 <= i <= 9 else 0.75)
            p = np.array((0.0255 * np.sin(t), y, -0.068 - 0.0270 * np.cos(t)))
            q = p + (rng.normal(0, 0.0014), d * h, rng.normal(0, 0.0014))
            s.restore(f.shape(bone(p - (0, d * 0.006, 0), q, 0.0037, 0.0019, (1, 1, 0.75))), 0.0010, 'head' if upper else 'jaw', 'tooth')
        # The gum, a raw rim.
        rim = [f.at((0.0245 * np.sin(t), y - d * 0.001, -0.066 - 0.0265 * np.cos(t))) for t in np.linspace(-1.5, 1.5, 11)]
        tube(s, rim, 0.0046, 0.0046, 0.004, 'head' if upper else 'jaw', 'flesh', n=16, wobble=0.18, seed=90 + upper)
    return s


def _eye(m, y, z):
    return HEAD.at((m * 0.0295, y, z))


EYES = {'R': _eye(1, 1.6500, -0.0745), 'L': _eye(-1, 1.6488, -0.0745)}
EYE_R = 0.0108 * HEAD.s
VIEWS = [((1.5, 1.25, -4.2), (0, 0.98, 0), 55), ((-4.2, 1.3, -0.6), (0, 0.98, 0), 55), ((1.4, 1.7, 4.2), (0, 0.98, 0), 55), ((0.32, 1.58, -1.15), (0, 1.48, 0), 60), ((0.6, 1.45, 1.6), (0.02, 1.35, 0.1), 60)]


# ---- For build.py ---------------------------------------------------------------
AO = 0.20


def touch(name, p, a, c, t, r, h):
    """The mouth is black behind the teeth, and so is the deep of each socket."""
    if name != 'head':
        return c, t, r, h
    q = ((p - np.float32(HEAD.t)) @ np.float32(HEAD.R) / HEAD.s).astype(np.float32)
    m = gullet(HEAD, p)
    for x in (1, -1):
        m = np.maximum(m, 0.92 * step(1.25, 0.80, np.linalg.norm((q - np.float32((x * 0.0300, 1.6490, -0.0800))) / np.float32((0.0225, 0.0190, 0.0230)), axis=1)))
    # Only the inside: teeth, tongue and lids in front of it keep their own colour.
    m = m * step(0.95, 0.55, a)
    return c * (1 - m)[:, None] + np.float32((0.012, 0.008, 0.007)) * m[:, None], t * (1 - m), r + (0.12 - r) * m, h


STRIP = 0.07
REGION = {'head': 0, 'jaw': 0, 'weed': 0, 'hips': 5, 'tailA': 5, 'tailB': 5, 'tailC': 5, 'spine': 1, 'chest': 1, 'neck': 0, 'bar': 2, 'floatR': 2, 'floatL': 2}


def skeleton():
    j = joints()
    j.pop('weed')
    names = list(j)
    order = sorted(names, key=lambda n: _depth(j, n))
    return [(n, j[n][0], tuple(np.asarray(j[n][1], float) - (np.asarray(j[j[n][0]][1], float) if j[n][0] else 0))) for n in order]


def _depth(j, n):
    d = 0
    while j[n][0]:
        n, d = j[n][0], d + 1
    return d


def split(s, wanted):
    """The shapes of some stuffs as a sculpt of their own."""
    a, b = Sculpt(), Sculpt()
    for src, dst in ((s.items, 'items'), (s.keep, 'keep')):
        for it in src:
            getattr(a if it[3] in wanted else b, dst).append(it)
    b.cuts = s.cuts
    return a, b


def region(p):
    r = np.full(len(p), 1)
    r[p[:, 1] < 0.93] = 5
    r[p[:, 1] > 1.47] = 0
    r[(p[:, 2] > 0.09) & (p[:, 1] > 1.05) & (p[:, 1] < 1.47)] = 2
    r[(p[:, 0] > 0.26) & (p[:, 1] > 0.2)] = 3
    r[(p[:, 0] < -0.26) & (p[:, 1] > 0.2)] = 4
    return r


UNFOLD = 84


def pieces():
    whole = build()
    lung, rest = split(whole, {'lung'})
    hard, rest = split(rest, {'metal', 'rubber', 'lamp'})
    foam, body = split(rest, {'vest'})
    right, left = Sculpt(), Sculpt()
    for it in lung.keep:
        (right if it[2] == 'floatR' else left).keep.append(it)
    # What a float leaves: rags of it around the pipe it hung from.
    rags = []
    for tag, sd in (('R', 1), ('L', -1)):
        r = Sculpt()
        rng = np.random.default_rng(3 + sd)
        root = np.array((sd * 0.05, 1.33, 0.10))
        r.add(ball(root, (0.030, 0.038, 0.030)), 0.02, 'float' + tag, 'lung')
        for i in range(8):
            a = rng.uniform(0, 6.283)
            d = np.array((sd * abs(np.cos(a)) * 0.6 + sd * 0.25, np.sin(a) - 0.35, 0.45))
            tube(r, [root, root + d * 0.05, root + d * 0.10 + (0, -0.03, 0.005), root + d * 0.12 + (0, -0.09, 0)], 0.020, 0.005, 0.012, 'float' + tag, 'lung', n=8, wobble=0.3, seed=i, flat=(1, 1, 0.5))
        rags.append(r)
    eyes = [Piece('eye' + t, mesh=globe(c, EYE_R), tris=300, detail=1.6, rough=0, cage=0.003, bone='head', stuff='eye', least=0, part=18) for t, c in EYES.items()]
    return [
        Piece('body', body, 0.0034, 20500, 1.0, 0.0016, copies=[Copy(region=region)]),
        Piece('head', head(), 0.0018, 9000, 2.0, 0.0010, 0.7, cage=0.007, soft=0.010, region=0),
        Piece('vest', foam, 0.0034, 2600, 0.8, 0.0008, 0.5, region=1, bone='chest'),
        Piece('scooter', hard, 0.0024, 3200, 0.8, 0.0, cage=0.006, region=2, bone='bar', least=60),
        Piece('floatR', right, 0.0030, 2600, 1.0, 0.0010, copies=[Copy(part=0, region=2)]),
        Piece('floatL', left, 0.0030, 2200, 1.0, 0.0010, copies=[Copy(part=1, region=2)]),
        Piece('ragR', rags[0], 0.0030, 700, 0.8, 0.0010, copies=[Copy(part=8, region=2)]),
        Piece('ragL', rags[1], 0.0030, 700, 0.8, 0.0010, copies=[Copy(part=9, region=2)]),
        *eyes,
    ]


def strips():
    """Water weed for hair, off the handlebars and trailing from the arms: ribbons on the strip."""
    rng = np.random.default_rng(21)
    out = []

    def hang(root, away, length, width, bone_, tip_bone, lane, sag=1.0, region_=0):
        n = 7
        away = np.asarray(away, float)
        side = np.cross(away + (1e-3, 0, 0), (0, 1, 0))
        side /= np.linalg.norm(side) + 1e-9
        pts, uv, w = [], [], []
        bow = rng.normal(0, 0.03, 3)
        for i in range(n):
            t = i / (n - 1)
            c = np.asarray(root) + away * (0.05 * np.sqrt(t) + 0.03 * t) + np.array((0, -length * t * sag, 0)) + bow * np.sin(t * 3)
            ww = width * (0.55 + 0.6 * np.sin(np.pi * min(1, t * 1.1 + 0.12)))
            for s in (-1, 1):
                pts.append(c + side * s * ww / 2)
                uv.append(((lane % 4 + 0.01 + 0.98 * t) / 4, (lane // 4 + 0.03 + 0.94 * (s + 1) / 2) / 4))
                w.append((1 - t * 0.85, t * 0.85) if tip_bone else (1, 0))
        idx = [q for i in range(n - 1) for q in ((2 * i, 2 * i + 1, 2 * i + 2), (2 * i + 1, 2 * i + 3, 2 * i + 2))]
        nor = np.tile(away / (np.linalg.norm(away) + 1e-9), (2 * n, 1))
        idx = np.array(idx)
        # Seen from both sides.
        back = idx[:, ::-1]
        pts, uv, w = np.array(pts), np.array(uv), np.array(w)
        out.append(dict(pos=np.concatenate([pts, pts]), nor=np.concatenate([nor, -nor]), uv=np.concatenate([uv, uv]), weights=np.concatenate([w, w]), bones=[bone_, tip_bone or bone_], part=17, region=region_, idx=np.concatenate([idx, back + 2 * n])))

    # Off the crown and down over half the face.
    for i in range(46):
        a = rng.uniform(-np.pi, np.pi)
        u = rng.uniform(0.15, 1.0)
        d = np.array((np.sin(a) * u, 1.15 - u * 0.75, np.cos(a) * u))
        d /= np.linalg.norm(d)
        q = HEAD.at(np.array((0, 1.690, 0.008)) + d * (0.068, 0.076, 0.092))
        if d[2] < -0.35 and q[0] < 0.02 and rng.random() < 0.65:
            continue
        hang(q, d * (1, 0.3, 1), rng.uniform(0.14, 0.42), rng.uniform(0.016, 0.034), 'head', 'neck' if d[2] > 0.1 else None, int(rng.integers(0, 12)))
    a, b = np.array((0.050, 1.86, 0.300)) + (-0.255, -0.055, 0.030), np.array((0.050, 1.86, 0.300)) + (0.262, 0.045, -0.022)
    for i in range(26):
        q = a + (b - a) * rng.uniform(0.02, 0.98)
        hang(q, (rng.normal(0, 0.3), 0, rng.choice((-1, 1)) * 0.35), rng.uniform(0.18, 0.62), rng.uniform(0.020, 0.040), 'bar', None, int(rng.integers(0, 12)), region_=2)
    for tag, s in (('R', 1), ('L', -1)):
        up, fore, hand = ARMS[tag]
        c = np.array((s, 1, 1))
        for i in range(9):
            q = fore.at((E + (W - E) * rng.uniform(0.0, 0.95)) * c) + (0, -0.03, 0)
            hang(q, (rng.normal(0, 0.4), -0.2, rng.normal(0, 0.4)), rng.uniform(0.12, 0.34), rng.uniform(0.014, 0.028), 'fore' + tag, None, int(rng.integers(0, 12)), region_=3 if s > 0 else 4)
    for i in range(24):
        a_ = rng.uniform(-np.pi, np.pi)
        y = rng.uniform(0.25, 0.95)
        r = 0.09 + 0.09 * y
        d = np.array((np.sin(a_), 0, np.cos(a_)))
        hang(d * (r, 0, r * 0.75) + (0, y, 0), d, rng.uniform(0.18, 0.5), rng.uniform(0.018, 0.036), 'tailA' if y > 0.45 else 'tailB', 'tailB' if y > 0.45 else 'tailC', int(rng.integers(0, 12)), region_=5)
    # Fishing line with its floats and lures: the last two lanes.
    for i in range(12):
        q = np.array((rng.uniform(-0.2, 0.2), rng.uniform(1.05, 1.42), -0.20 + rng.uniform(0, 0.06)))
        hang(q, (0, 0, -0.2), rng.uniform(0.25, 0.55), 0.030, 'chest', 'spine', 12 + int(rng.integers(0, 4)), region_=1)
    return out
