"""The Brood: everybody who was in the lobby when the lights went out.

One mass, front toward -z, about 4.6 m across and up to the ceiling. Grown
people, clothed as they came in, sunk into each other; their arms folded shut
over what they are guarding: the lobby's swallowed lamp, still lit. Separate
parts (limbs, gate, faces, arms) are sculpted on their own and turned on their
own bones.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from flesh import (A, Copy, Frame, Piece, Sculpt, ball, body, bone, curve, gullet, merge, mirror, person, rot, slab, step, tube)  # noqa: E402

PEOPLE = [
    person(face=2, fat=0.75, muscle=1.12, shoulder=0.215, gaunt=0.0, claw=0.5, seed=3),
    person(face=0, gaunt=0.9, muscle=0.9, claw=0.8, seed=4),
    person(face=3, fat=0.2, gaunt=0.3, claw=0.6, seed=5),
    person(face=5, muscle=1.12, shoulder=0.212, gaunt=0.5, claw=0.9, seed=6),
    person(face=1, fat=0.35, shoulder=0.198, gaunt=0.2, claw=0.7, seed=7),
]


def at(x, y, z, rx=0, ry=0, rz=0, s=1.0, about=(0, 1.1, 0)):
    """Put a body's middle at x, y, z after turning it."""
    a = np.asarray(about, float)
    R = rot(rx, ry, rz)
    return Frame(R, np.array((x, y, z)) - R @ (a * s), s)


# who, placed, posed, which parts show, cloth
CROWD = [
    # Left shoulder of the mass: a man folded backward over it, arms hanging.
    (0, at(-1.45, 1.55, -0.55, -62, 24, 14, 1.18), {'Rshoulder': (-70, 0, 60), 'Lshoulder': (-40, 0, -70), 'Relbow': (-30, 0, 0), 'Lelbow': (-50, 0, 0), 'Rhip': (40, 0, 20), 'Lhip': (20, 0, -20)}, 0),
    # Climbing out of the front, one arm free.
    (3, at(1.35, 1.25, -0.80, 38, -22, -12, 1.15), {'waist': (18, 0, 0), 'Rshoulder': (120, 0, 34), 'Relbow': (34, 0, 0), 'Lshoulder': (74, 0, -20), 'Lelbow': (70, 0, 0), 'Rhip': (50, 0, 10), 'Lhip': (20, 0, 0)}, 1),
    # Pulled up into the column, face to the ceiling.
    (1, at(-0.42, 2.55, -0.30, -16, 30, 8, 1.2), {'Rshoulder': (165, 0, 18), 'Lshoulder': (172, 0, -14), 'Relbow': (12, 0, 0), 'waist': (-12, 0, 0), 'Rknee': (-40, 0, 0)}, 2),
    (4, at(0.52, 2.75, -0.05, 6, -38, -10, 1.15), {'Rshoulder': (150, 0, 30), 'Lshoulder': (178, 0, -10), 'Lelbow': (28, 0, 0), 'Rhip': (30, 0, 0)}, 3),
    # Upside down on the right flank.
    (2, at(2.02, 1.30, 0.05, 172, -58, 10, 1.15), {'Rshoulder': (140, 0, 50), 'Lshoulder': (120, 0, -40), 'Rknee': (-80, 0, 0), 'Lhip': (60, 0, 0), 'Lknee': (-90, 0, 0)}, 0),
    (4, at(-2.15, 0.95, 0.10, 20, 66, 20, 1.15), {'waist': (34, 0, 0), 'Rshoulder': (90, 0, 10), 'Lshoulder': (60, 0, -30), 'Relbow': (50, 0, 0)}, 2),
    # Kneeling into the skirt, backs outward.
    (0, at(-0.95, 0.42, -1.15, 66, 14, 4, 1.15), {'waist': (24, 0, 0), 'Rhip': (80, 0, 0), 'Lhip': (84, 0, 0), 'Rshoulder': (80, 0, 30), 'Lshoulder': (70, 0, -20)}, 3),
    (2, at(1.02, 0.36, -1.18, 74, -20, -8, 1.1), {'waist': (20, 0, 0), 'Rhip': (70, 0, 0), 'Lhip': (90, 0, 0), 'Rshoulder': (100, 0, 20), 'Lshoulder': (90, 0, -30)}, 1),
    (3, at(2.0, 0.35, -0.75, 60, -60, 0, 1.1), {'waist': (30, 0, 0), 'Rhip': (90, 0, 0), 'Lhip': (80, 0, 0)}, 2),
    (1, at(-2.1, 0.30, -0.70, 70, 48, 0, 1.1), {'waist': (24, 0, 0), 'Rhip': (90, 0, 0), 'Lhip': (90, 0, 0)}, 0),
]
CLOTH = {'chest', 'hips', 'Rthigh', 'Lthigh', 'Rshin', 'Lshin', 'Rupper', 'Lupper'}


def mass():
    s = Sculpt()
    # The heap itself: broad at the foot, drawn up to the ceiling.
    lumps = [((0, 0.35, 0.10), (2.35, 0.72, 1.30)), ((-0.95, 0.95, 0.05), (1.15, 0.85, 0.95)), ((1.05, 0.98, 0.05), (1.10, 0.88, 0.95)), ((0, 1.55, 0.18), (1.15, 1.05, 0.85)),
             ((0.05, 2.45, 0.22), (0.72, 0.85, 0.60)), ((-0.05, 3.15, 0.25), (0.52, 0.80, 0.46)), ((0, 3.78, 0.28), (1.10, 0.28, 0.95))]
    for c, r in lumps:
        s.add(ball(c, r), 0.22, 'root', 'flesh')
    rng = np.random.default_rng(4)
    # Never a smooth heap: swellings of every size, and folds sagging across it.
    for i in range(54):
        a, u = rng.uniform(-np.pi, np.pi), rng.uniform(0, 1)
        r = rng.uniform(0.09, 0.30)
        y = 0.25 + 3.2 * u ** 1.4
        w = 2.1 * (1 - u) ** 1.2 + 0.45
        s.add(ball((np.cos(a) * w, y, 0.12 + np.sin(a) * w * 0.55), (r * 1.2, r * rng.uniform(0.7, 1.5), r), (0, a, rng.normal(0, 0.5))), 0.10 + 0.3 * r, 'root' if y < 2.6 else 'crown' if y > 3.5 else 'root', 'flesh')
    for i in range(20):
        side, y = rng.choice((-1, 1)), rng.uniform(0.45, 2.3)
        w = 2.15 - 0.72 * y + rng.normal(0, 0.1)
        sag = rng.uniform(0.10, 0.30)
        pts = [(side * (0.25 + (w - 0.25) * t), y - sag * np.sin(np.pi * t) + 0.12 * t, 0.08 - (0.95 - 0.22 * y) * np.sqrt(max(0, 1 - t * t * 0.96))) for t in np.linspace(0, 1, 6)]
        tube(s, pts, 0.050, 0.022, 0.07, 'root', 'flesh', n=14, wobble=0.35, seed=i + 200)

    def root(points, r0, seed, bone_):
        """A root that goes on thinning, and forks."""
        tube(s, points, r0, r0 * 0.16, 0.05 + 0.5 * r0, bone_, 'flesh', n=18, wobble=0.24, seed=seed)
        m, e = np.array(points[-2], float), np.array(points[-1], float)
        d = e - m
        for k in (-1, 1):
            turn = np.array((-d[2], 0, d[0])) * k * rng.uniform(0.35, 0.8)
            tube(s, [m - d * 0.1, m + d * 0.35 + turn * 0.4, m + d * rng.uniform(0.7, 1.15) + turn], r0 * 0.45, r0 * 0.07, 0.03 + 0.3 * r0, bone_, 'flesh', n=10, wobble=0.25, seed=seed * 7 + k)
    # Roots out over the floor and under the ceiling, no two of a size.
    for i in range(17):
        a = -0.4 + i * (np.pi + 0.8) / 16 + rng.normal(0, 0.07)
        d = np.array((np.cos(a), 0, -np.sin(a)))
        r = rng.uniform(1.8, 2.75)
        side = np.array((-d[2], 0, d[0])) * rng.normal(0, 0.32)
        root([d * (0.8, 0, 0.7) + (0, rng.uniform(0.7, 1.7), 0), d * r * (0.70, 0, 0.55) + side * 0.6 + (0, rng.uniform(0.24, 0.46), 0), d * r * (1.02, 0, 0.78) - side * 0.4 + (0, 0.05, 0), d * r * (1.36, 0, 1.06) + side + (0, -0.04, 0)], rng.choice((0.08, 0.11, 0.17), p=(0.45, 0.35, 0.2)), i, 'root')
    for i in range(17):
        a = i * 2 * np.pi / 17 + rng.normal(0, 0.12)
        d = np.array((np.cos(a), 0, np.sin(a)))
        side = np.array((-d[2], 0, d[0])) * rng.normal(0, 0.25)
        root([d * 0.30 + (0, 2.5, 0.22), d * 0.50 + (0, 3.30, 0.25), d * 1.0 + side * 0.5 + (0, 3.80, 0.28), d * rng.uniform(1.4, 2.3) + side + (0, 3.93, 0.28)], rng.choice((0.05, 0.08, 0.12), p=(0.45, 0.35, 0.2)), i + 30, 'crown')
    # Sinews from flank to column.
    for i in range(16):
        x = rng.choice((-1, 1)) * rng.uniform(0.4, 1.9)
        tube(s, [(x * 1.05, rng.uniform(0.4, 0.9), -0.75 + 0.25 * abs(x)), (x * 0.75, 1.65, -0.70 + 0.2 * abs(x)), (x * 0.36, 2.5, -0.28), (x * 0.2, 3.3, -0.12)], 0.045, 0.018, 0.035, 'root', 'flesh', n=18, wobble=0.2, seed=i + 60)
    # The chamber, before anybody is put over it.
    s.cut(ball(HEART, (0.60, 0.72, 0.55)), 0.10)
    # The people, half sunk.
    for n, (who, place, pose, tint) in enumerate(CROWD):
        b = PEOPLE[who]
        name = 'crown' if place.t[1] > 1.9 else 'root'
        stuff = lambda j, tint=tint: f'cloth{tint}' if j in CLOTH else 'skin'
        t = Sculpt()
        body(b, pose, place, name, t, 0.03, stuff)
        # Nothing hangs across the chamber.
        for (sh, k, bn, st) in t.items:
            c = (sh[0] + sh[1]) / 2
            if abs(c[0]) < 0.62 and 0.55 < c[1] < 1.95 and c[2] < -0.4:
                continue
            s.restore(sh, k + 0.012, bn, st)
    # The lip of the chamber: ribs, drawn from several chests.
    for side in (1, -1):
        for i in range(7):
            y = 0.62 + i * 0.205
            w = 0.62 * np.sqrt(max(0.08, 1 - ((y - 1.22) / 0.80) ** 2))
            tube(s, [(side * (w + 0.34), y + 0.10, -0.52), (side * (w + 0.20), y + 0.07, -0.86), (side * (w + 0.02), y + 0.01, -0.99), (side * w * 0.72, y - 0.05, -1.03)], 0.040, 0.014, 0.022, 'root', 'bone', n=12, wobble=0.08, seed=i + 90 + 10 * side)
    # Skin drawn thin over the ribs' roots.
    return s


HEART = (0.0, 1.22, -0.55)


def core():
    """What they are holding: the lobby's lamp, and what has closed over it."""
    s = Sculpt()
    s.add(ball(HEART, (0.36, 0.46, 0.32)), 0.05, 'core', 'core')
    rng = np.random.default_rng(9)
    for i in range(26):
        u, a = rng.uniform(-1, 1), rng.uniform(0, 6.283)
        q = np.sqrt(1 - u * u)
        n = np.array((np.cos(a) * q, u, np.sin(a) * q))
        s.add(ball(np.array(HEART) + n * (0.33, 0.42, 0.29), rng.uniform(0.06, 0.13)), 0.035, 'core', 'core')
    for i in range(9):
        a = i * 0.7 + 0.2
        d = np.array((np.cos(a), np.sin(a), 0))
        tube(s, [np.array(HEART) + d * (0.20, 0.25, 0) + (0, 0, -0.24), np.array(HEART) + d * (0.42, 0.5, 0) + (0, 0, -0.10), np.array(HEART) + d * (0.72, 0.85, 0) + (0, 0, 0.10)], 0.030, 0.045, 0.03, 'core', 'flesh', n=9, wobble=0.18, seed=i)
    return s


def limb_frames(n=4, top=1.95, end=1.62):
    """n arms joined end to end, straight down from the origin."""
    b = PEOPLE[3]
    j = A.joints(b)
    S = np.array(j['shoulder'])
    y, out = 0.0, []
    for i in range(n):
        s = top + (end - top) * i / (n - 1)
        turn = rot(0, i * 115, 0)
        # The arm straightened: its small bend taken out.
        out.append((Frame(t=(0, y, 0)) @ Frame(turn, s=s) @ Frame(rot(0, 0, 3), (0, 0, 0)) @ Frame(t=-S), s, y))
        y -= 0.60 * s
    return b, out


def limb():
    """One of the four long limbs. Each hand has grown into the next shoulder."""
    s = Sculpt()
    b, frames = limb_frames()
    n = len(frames)
    for i, (f, k, y) in enumerate(frames):
        last = i == n - 1
        for q, (sh, soft) in enumerate(A.arm_shapes(b)):
            part = 0 if q < 4 else 1
            if last and q >= 10:
                continue
            big = k * (1.25 if q in (0,) else 1)
            s.add(f.shape(sh), soft * big * 1.2, f'limb{2 * i + part}', 'skin')
        # A sleeve's cuff, or a watch strap, left on.
        W = np.array(A.joints(b)['wrist'])
        ring = [f.at(W + (0.0, 0.045, 0.006) + np.array((np.cos(a) * 0.026, 0, np.sin(a) * 0.032))) for a in np.linspace(0, 2 * np.pi, 11)]
        if i in (0, 2):
            tube(s, ring, 0.012, 0.012, 0.004, f'limb{2 * i + 1}', 'cloth1' if i else 'cloth3', n=18)
        # Sinew running from arm to arm.
        for a in (0.4, 2.5, 4.4):
            d = np.array((np.cos(a + i), 0, np.sin(a + i)))
            tube(s, [d * 0.055 * k + (0, y - 0.12 * k, 0), d * 0.062 * k + (0, y - 0.33 * k, 0), d * 0.040 * k + (0, y - 0.62 * k, 0)], 0.020, 0.012, 0.022, f'limb{2 * i}', 'flesh', n=9, wobble=0.15, seed=i * 9 + int(a * 10))
    # It ends in three hands, fanned about a spur of forearm bone.
    f, k, y = frames[-1]
    W = np.array(A.joints(b)['wrist'])
    w = f.at(W)
    for i in range(3):
        g = Frame(t=w) @ Frame(rot(0, i * 120 + 30, 0)) @ Frame(rot(0, 0, 32), s=k * 1.12) @ Frame(t=-W)
        for sh, soft in A.hand_shapes(W, 0.55):
            s.add(g.shape(sh), soft * 1.3, 'limb8', 'skin')
        for sh in A.nails(W, 0.55):
            s.restore(g.shape(sh), 0.002, 'limb8', 'nail')
    tube(s, [w + (0, 0.16, 0.01), w + (0.01, -0.10, 0.0), w + (0.02, -0.36, -0.02)], 0.034, 0.008, 0.014, 'limb8', 'bone', n=9, wobble=0.1, seed=5)
    return s


def limb_joints():
    b, frames = limb_frames()
    j = A.joints(b)
    out = {}
    for i, (f, k, y) in enumerate(frames):
        out[f'limb{2 * i}'] = f.at(np.array(j['shoulder']))
        out[f'limb{2 * i + 1}'] = f.at(np.array(j['elbow']))
    out['limb8'] = frames[-1][0].at(np.array(j['wrist']))
    return out


def arm(who=1, s_=1.18):
    """A single reaching arm, straight down from its shoulder at the origin."""
    b = PEOPLE[who]
    S = np.array(A.joints(b)['shoulder'])
    f = Frame(s=s_) @ Frame(t=-S)
    s = Sculpt()
    for i, (sh, k) in enumerate(A.arm_shapes(b)):
        s.add(f.shape(sh), k * 1.15, 'armA' if i < 4 else 'armB' if i < 10 else 'armC', 'cloth0' if i < 3 else 'skin')
    s.add(ball((0, 0.02, 0.02), (0.085, 0.080, 0.085)), 0.05, 'armA', 'flesh')
    for sh in A.nails(np.array(A.joints(b)['wrist']), b['claw']):
        s.restore(f.shape(sh), 0.002, 'armC', 'nail')
    j = A.joints(b)
    return s, {'armA': f.at(S), 'armB': f.at(np.array(j['elbow'])), 'armC': f.at(np.array(j['wrist']))}


s_HEAD = Frame(t=(0, -1.600, 0.02))


def kept_face(HEAD, who, open_=26, head_bone='head', jaw_bone='jaw', neck_bone='head', caul=False):
    """A face the mass has kept: the eyes grown over, the mouth still calling."""
    s = Sculpt()
    wide, long = [(1.0, 1.0), (0.92, 1.06), (1.08, 0.97)][who % 3]
    J = HEAD @ Frame.about((0.0, 1.606, -0.010), rot(-open_, [4, -5, 2][who % 3], [3, 5, -6][who % 3]))
    k_ = HEAD.s
    up = lambda sh, k=0.012, stuff='skin': s.add(HEAD.shape(sh), k * k_, head_bone, stuff)
    jaw = lambda sh, k=0.012, stuff='skin': s.add(J.shape(sh), k * k_, jaw_bone, stuff)

    def pair(fn, sh, *a):
        fn(sh, *a)
        fn(mirror(sh), *a)
    up(ball((0, 1.688, 0.010), (0.070 * wide, 0.080 * long, 0.090)), 0.03)
    up(ball((0, 1.698, -0.044), (0.058 * wide, 0.050, 0.050)), 0.03)
    up(ball((0, 1.614, -0.054), (0.048 * wide, 0.050, 0.046)), 0.02)
    up(ball((0, 1.598, -0.082), (0.031, 0.024, 0.028)), 0.018)
    pair(up, bone((0.008, 1.667, -0.098), (0.050 * wide, 1.664, -0.072), 0.0085, 0.0080), 0.016)
    pair(up, bone((0.026, 1.622, -0.090), (0.064 * wide, 1.630, -0.038), 0.0095, 0.0085), 0.018)
    up(bone((0, 1.662, -0.100), (0, 1.622, -0.122), 0.0060, 0.0085), 0.010)
    pair(up, ball((0.0090, 1.613, -0.112), (0.0065, 0.0070, 0.0100)), 0.008)
    up(bone((0, 1.640, 0.045), (0, 1.500, 0.040), 0.054, 0.066), 0.04)
    s.add(HEAD.shape(ball((0, 1.560, 0.012), (0.050, 0.060, 0.040))), 0.03, neck_bone)
    pair(jaw, bone((0.060 * wide, 1.606, -0.008), (0.054 * wide, 1.560, -0.026), 0.0130, 0.0135), 0.014)
    pair(jaw, bone((0.054 * wide, 1.560, -0.026), (0.016, 1.536, -0.096), 0.0145, 0.0135), 0.016)
    jaw(ball((0, 1.536, -0.098), (0.026, 0.015, 0.013)), 0.012)
    jaw(ball((0, 1.548, -0.050), (0.036, 0.010, 0.044)), 0.014, 'flesh')
    cut = lambda sh, k: s.cut(HEAD.shape(sh), k * k_)
    for m in (1, -1):
        cut(ball((m * 0.0315, 1.6455, -0.106), (0.0200, 0.0150, 0.0175), (0.1, m * 0.3, m * -0.15)), 0.010)
        cut(ball((m * 0.0075, 1.608, -0.118), (0.0034, 0.0046, 0.0070)), 0.002)
        cut(ball((m * 0.080, 1.672, -0.040), (0.012, 0.026, 0.028)), 0.018)
    cut(ball((0, 1.572, -0.066), (0.027, 0.020, 0.042)), 0.007)
    cut(bone((0, 1.565, -0.045), (0, 1.520, 0.000), 0.019, 0.016), 0.010)
    keep = lambda f, sh, b, k=0.006, stuff='skin': s.restore(f.shape(sh), k * k_, b, stuff)
    # Skin drawn over the sockets, the lashes' line still in it; a ball that moves beneath.
    for m in (1, -1):
        keep(HEAD, ball((m * 0.0315, 1.6450, -0.0900), (0.0195, 0.0145, 0.0125)), head_bone, 0.007, 'web')
        keep(HEAD, bone((m * 0.018, 1.6400, -0.1010), (m * 0.045, 1.6405, -0.0945), 0.0016, 0.0014), head_bone, 0.003)
    # Cheeks stretched thin across the open mouth.
    for m in (1, -1):
        for i in range(8):
            u = i / 7
            a = HEAD.at((m * (0.036 + 0.026 * u ** 0.6), 1.606 + 0.012 * u, -0.084 + 0.062 * u))
            b = J.at((m * (0.032 + 0.024 * u ** 0.6), 1.550 + 0.020 * u, -0.084 + 0.062 * u))
            tube(s, [a, (a + b) / 2 + np.array((m * 0.004, 0, 0)), b], 0.0075, 0.0075, 0.012, jaw_bone, 'web' if i < 4 else 'skin', n=7, wobble=0.1, seed=i + 20 * m)
    # Lips, drawn back.
    for f, y, z, b in ((HEAD, 1.5895, -0.108, head_bone), (J, 1.5480, -0.104, jaw_bone)):
        ring = curve([f.at((-0.034, y + (0.004 if b == head_bone else -0.002), z + 0.026)), f.at((-0.016, y, z + 0.004)), f.at((0, y, z)), f.at((0.016, y, z + 0.004)), f.at((0.034, y + (0.004 if b == head_bone else -0.002), z + 0.026))], 14)
        for p, q in zip(ring, ring[1:]):
            s.restore(bone(p, q, 0.0036, 0.0036), 0.008, b, 'skin')
    for m in (1, -1):
        keep(HEAD, ball((m * 0.071 * wide, 1.632, 0.020), (0.0060, 0.030, 0.018), (0.16, m * -0.45, m * 0.10)), head_bone)
    rng = np.random.default_rng(40 + who)
    for upper in (True, False):
        f, y, d = (HEAD, 1.583, -1) if upper else (J, 1.553, 1)
        for i in range(14):
            t = -1.25 + 2.5 * i / 13
            if rng.random() < 0.16:
                continue
            h = rng.uniform(0.0060, 0.0085)
            p = np.array((0.0275 * np.sin(t), y + d * h * 0.55, -0.074 - 0.0270 * np.cos(t)))
            s.restore(f.shape(bone(p - (0, d * h * 0.9, 0), p + (rng.normal(0, 0.001), d * h, 0), 0.0038, 0.0026, (1, 1, 0.8))), 0.0012, head_bone if upper else jaw_bone, 'tooth')
    if caul:
        # Birth skin still stuck across the crown and one eye.
        for i in range(10):
            a = -1.4 + i * 0.3
            tube(s, [HEAD.at((np.sin(a) * 0.060, 1.735, 0.05 - 0.075 * np.cos(a))), HEAD.at((np.sin(a) * 0.080, 1.690 - 0.02 * (i % 3), 0.0 - 0.105 * np.cos(a))), HEAD.at((np.sin(a) * 0.082 - 0.01, 1.640 - 0.03 * (i % 2), 0.0 - 0.100 * np.cos(a)))], 0.0075, 0.0030, 0.012, head_bone, 'web', n=9, wobble=0.25, seed=i)
    return s


def face(who):
    """On its own neck, the join at the origin, looking toward -z."""
    s = kept_face(s_HEAD, who, [30, 20, 36][who])
    rng = np.random.default_rng(who)
    # Drawn back into the mass by the crown and the neck.
    s.add(bone((0, -0.03, 0.03), (0, -0.09, 0.20), 0.062, 0.095), 0.05, 'head')
    for i in range(9):
        a = -1.5 + i * 0.375
        r = np.array((np.sin(a), np.cos(a), 0))
        tube(s, [r * (0.062, 0.050, 0) + (0, 0.095, 0.0), r * (0.090, 0.080, 0) + (0, 0.085, 0.10), r * (0.150, 0.130, 0) + (0, 0.04, 0.22)], 0.012, 0.030, 0.022, 'head', 'flesh' if i % 2 else 'skin', n=9, wobble=0.15, seed=i + who * 10)
    return s


def sac(step_=None):
    """A sac hung in its web of roots; somebody's hand against the inside."""
    s = Sculpt()
    s.add(ball((0, 0, 0), (0.80, 1.0, 0.80)), 0.1, 'root', 'sac')
    s.add(ball((0.12, 0.62, 0.05), (0.42, 0.62, 0.42)), 0.25, 'root', 'sac')
    rng = np.random.default_rng(2)
    for i in range(11):
        a = i * 2 * np.pi / 11 + rng.normal(0, 0.1)
        top = np.array((np.cos(a) * 0.55, 1.32, np.sin(a) * 0.55))
        pts = [top * (1.3, 1, 1.3), np.array((np.cos(a + 0.2) * 0.62, 0.72, np.sin(a + 0.2) * 0.62)), np.array((np.cos(a + 0.5) * 0.83, 0.05, np.sin(a + 0.5) * 0.83)), np.array((np.cos(a + 0.9) * 0.52, -0.72, np.sin(a + 0.9) * 0.52))]
        tube(s, pts, 0.10, 0.025, 0.06, 'root', 'flesh', n=14, wobble=0.18, seed=i)
    # The palm and fingers pushed out from within.
    for i in range(4):
        x = -0.24 + i * 0.15
        s.add(bone((x * 0.6, -0.12, -0.72), (x * 1.25, 0.26 + 0.06 * (i in (1, 2)), -0.735), 0.070, 0.055), 0.05, 'root', 'sac')
    s.add(ball((-0.02, -0.20, -0.70), (0.20, 0.20, 0.14)), 0.06, 'root', 'sac')
    return s


def gate():
    """Five right arms laid across the chamber, hands locked on the far side.
    The left five are the same, mirrored and set half a step lower."""
    s = Sculpt()
    for i in range(5):
        b = PEOPLE[(i * 2 + 1) % 5]
        S = np.array(A.joints(b)['shoulder'])
        y = 0.66 + i * 0.27
        w = 0.74 * np.sqrt(max(0.15, 1 - ((y - 1.22) / 0.95) ** 2))
        up = Frame(t=(w + 0.10, y + 0.12, -0.86)) @ Frame(rot(0, 0, -62 + 5 * np.sin(i * 2)) @ rot(8, 0, 0), s=1.28) @ Frame(t=-S)
        E = np.array(A.joints(b)['elbow'])
        fore = up @ Frame(t=E) @ Frame(rot(0, 0, -16) @ rot(0, 70, 0) @ rot(14, 0, 0)) @ Frame(t=-E)
        W = np.array(A.joints(b)['wrist'])
        hand = fore @ Frame(t=W) @ Frame(rot(-6, 0, -12 + i * 4)) @ Frame(t=-W)
        for q, (sh, k) in enumerate(A.arm_shapes(b)):
            f = up if q < 4 else fore if q < 10 else hand
            s.add(f.shape(sh), k * 1.1, f'gate{i}', f'cloth{i % 4}' if q < 4 and i % 2 else 'skin')
        for sh in A.nails(W, b['claw']):
            s.restore(hand.shape(sh), 0.002, f'gate{i}', 'nail')
    return s


# Where each face looks out of the mass: place, turns, size, which face.
FACES = [((-0.98, 2.02, -0.98), (-8, 16, 14), 1.45, 0), ((0.92, 2.14, -0.88), (-6, -18, -24), 1.40, 1), ((0.06, 2.62, -0.62), (-16, 4, 168), 1.35, 2), ((-1.78, 1.18, -0.92), (4, 34, 62), 1.40, 1), ((1.72, 0.92, -1.05), (10, -30, -70), 1.40, 0)]
# Loose arms: shoulder's place, resting turns.
ARMS = [((-1.18, 0.98, -1.12), (70, 0, -18), 1.28), ((1.10, 1.30, -1.06), (84, 0, 16), 1.25), ((-0.62, 2.32, -0.74), (74, 0, -30), 1.22), ((0.52, 2.44, -0.66), (96, 0, 24), 1.22), ((-2.05, 0.62, -0.62), (62, 0, -44), 1.25), ((2.12, 0.78, -0.55), (66, 0, 46), 1.25), ((-0.30, 0.44, -1.34), (58, 0, -10), 1.20), ((0.46, 0.40, -1.36), (52, 0, 14), 1.20)]
LIMBS = [(-1.75, 1.70, -0.35), (-0.80, 2.50, -0.60), (0.85, 2.60, -0.60), (1.80, 1.60, -0.30)]
# Phones still lit under the skin of whoever holds them, and the lamp.
PHONES = [((-1.52, 0.86, -1.02), (18, 30, 12)), ((1.28, 1.72, -0.98), (-10, -24, -30)), ((-0.30, 2.18, -0.90), (4, 8, 80)), ((2.02, 1.18, -0.74), (6, -52, 24)), ((-0.74, 0.44, -1.52), (40, 12, -16))]


def phone(at_, turn):
    f = Frame(rot(*turn), at_)
    c = np.array([(x, y, z) for z in (-0.006, 0.006) for y in (-0.075, 0.075) for x in (-0.036, 0.036)])
    return f.at(c), [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]


def skeleton():
    b = [('root', None, (0, 0, 0)), ('crown', 'root', (0, 2.3, 0.1)), ('core', 'root', HEART), ('hangs', 'root', (0, 0, 0))]
    for i in range(5):
        for s, t in ((1, 'R'), (-1, 'L')):
            y = 0.66 + i * 0.27 - (0.13 if s < 0 else 0)
            w = 0.74 * np.sqrt(max(0.15, 1 - ((0.66 + i * 0.27 - 1.22) / 0.95) ** 2))
            b.append((f'gate{t}{i}', 'root', (s * (w + 0.10), y + 0.12, -0.86)))
    for i, (p, _, _, _) in enumerate(FACES):
        b.append((f'head{i}', 'root', p))
        b.append((f'jaw{i}', f'head{i}', tuple(_face_frame(i).at((0, 0.006, 0.010)) - np.array(p))))
    for i, (p, r, s_) in enumerate(ARMS):
        j = arm(1, s_)[1]
        b.append((f'arm{i}A', 'root', p))
        b.append((f'arm{i}B', f'arm{i}A', tuple(j['armB'] - j['armA'])))
        b.append((f'arm{i}C', f'arm{i}B', tuple(j['armC'] - j['armB'])))
    j = limb_joints()
    for i, p in enumerate(LIMBS):
        for k in range(9):
            b.append((f'limb{i}{k}', 'root' if k == 0 else f'limb{i}{k - 1}', p if k == 0 else tuple(j[f'limb{k}'] - j[f'limb{k - 1}'])))
    for i in range(SACS):
        b.append((f'sac{i}', 'hangs', (0, 0, 0)))
    return b


SACS = 8


def _face_frame(i):
    p, r, s_, _ = FACES[i]
    return Frame(rot(*r), (0, 0, 0), s_)


def _shift(p, R=None, s_=1.0):
    R = np.eye(3) if R is None else R
    p = np.asarray(p, float)
    return (lambda v: (v * s_ @ R.T + p).astype(np.float32)), (lambda n: (n @ R.T).astype(np.float32))


def region(p):
    r = np.where(p[:, 0] < 0, 0, 1)
    r[p[:, 1] > 2.25] = 2
    return r


AO = 0.45
PORES = 42.0
UNFOLD = 84


def touch(name, p, a, c, t, r, h):
    """The mouths are dark all the way down."""
    if not name.startswith('face'):
        return c, t, r, h
    m = gullet(s_HEAD, p)
    return c * (1 - m)[:, None] + np.float32((0.030, 0.006, 0.007)) * m[:, None], t * (1 - m), r + (0.15 - r) * m, h


def pieces():
    out = [Piece('mass', mass(), 0.0080, 17000, 0.62, 0.0040, 3.0, cage=0.022, soft=0.09, least=4000, copies=[Copy(region=region)])]
    right = gate()
    # The left five are the same arms from the other side, half a step lower and a hair behind.
    flip = lambda v: (v * (-1, 1, 1) + (0, -0.13, 0.015)).astype(np.float32)
    out.append(Piece('gate', right, 0.0050, 4200, 1.0, 0.0016, cage=0.012, copies=[Copy(bone=lambda b: 'gateR' + b[4:], region=3), Copy(flip, lambda n: n * (-1, 1, 1), lambda b: 'gateL' + b[4:], region=3, flip=True)]))
    out.append(Piece('core', core(), 0.0060, 1800, 0.9, 0.003, 2.0, cage=0.03, bone='core', part=18, region=3))
    for w in range(3):
        cs = []
        for i, (p, r, s_, who) in enumerate(FACES):
            if who == w:
                f, t = _shift(p, rot(*r), s_)
                cs.append(Copy(f, t, lambda b, i=i: b + str(i), region=0 if p[0] < 0 else 1))
        out.append(Piece(f'face{w}', face(w), 0.0021, 2500, 1.7, 0.0010, 0.8, cage=0.008, soft=0.012, copies=cs))
    a, _ = arm(1, 1.0)
    out.append(Piece('arm', a, 0.0030, 900, 1.0, 0.0011, cage=0.007, copies=[Copy(*_shift(p, None, s_), lambda b, i=i: f'arm{i}{b[3:]}', region=0 if p[0] < 0 else 1) for i, (p, _, s_) in enumerate(ARMS)]))
    out.append(Piece('limb', limb(), 0.0060, 2500, 0.9, 0.0022, 1.5, cage=0.016, soft=0.05, copies=[Copy(*_shift(p), lambda b, i=i: f'limb{i}{b[4:]}', region=4 + i) for i, p in enumerate(LIMBS)]))
    out.append(Piece('sac', sac(), 0.0140, 520, 0.42, 0.006, 5.0, cage=0.06, copies=[Copy(bone=lambda b, i=i: f'sac{i}', part=16, region=2) for i in range(SACS)]))
    out.append(Piece('phones', mesh=merge([phone(*p) for p in PHONES]), tris=200, detail=0.6, rough=0, cage=0.004, bone='root', stuff='phone', part=18, least=0))
    return out


FRAME = (900, 820)
VIEWS = [((1.6, 1.7, -8.4), (0, 1.75, 0), 50), ((-7.6, 2.2, -4.0), (0, 1.7, 0), 50), ((0.3, 1.5, -3.6), (0, 1.25, -0.5), 50), ((4.6, 1.2, -3.2), (3.8, -0.9, 0), 42)]


def preview(show, step_):
    for name, sc, k in (('mass', mass(), step_ * 2), ('gate', gate(), step_), ('core', core(), step_ * 1.6)):
        p, f = sc.field(k).mesh()
        print(name, len(p), flush=True)
        show(name, p, f, sc)
        if name == 'gate':
            show('gateL', p * (-1, 1, 1) + (0, -0.13, 0.015), [tuple(reversed(q)) for q in f], None)
    sc = limb()
    p, f = sc.field(step_).mesh()
    show('limb', p + (3.4, 2.6, 0), f)
    sc, _ = arm()
    p, f = sc.field(step_).mesh()
    show('arm', p + (4.3, 0.4, 0), f)
    sc = sac()
    p, f = sc.field(step_ * 3).mesh()
    show('sac', p * 0.4 + (4.9, 0.1, 0), f)
    heads = []
    for w in range(3):
        sc = face(w)
        heads.append((sc, sc.field(0.0028).mesh()))
    for p, r, s_, w in FACES:
        q, f = heads[w][1]
        show('head', Frame(rot(*r), p, s_).at(q), f)
