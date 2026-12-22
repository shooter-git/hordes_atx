"""What the Brood lets out: the upper half of a grown man, reduced and put
back wrong. It goes on its hands and on the ends of its own lower ribs, which
have opened downward and grown horn at the tips; a rope of spine trails where
it came away. Sculpted as it stands: low, chest to the ground, head up.
"""
import os
import sys

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..'))
sys.path.insert(0, os.path.join(HERE, '..', 'brood'))
from flesh import A, Copy, Frame, Piece, Sculpt, ball, body, bone, person, rot, tube  # noqa: E402
import importlib.util  # noqa: E402

_s = importlib.util.spec_from_file_location('brood_sculpt', os.path.join(HERE, '..', 'brood', 'sculpt.py'))
brood = importlib.util.module_from_spec(_s)
_s.loader.exec_module(brood)

B = person(face=5, gaunt=0.95, muscle=0.84, shoulder=0.205, claw=0.95, seed=11)
LEAN = Frame(t=(0, 0.47, -0.18)) @ Frame(rot(-74, 0, 0), s=1.06) @ Frame(t=(0, -1.30, 0))
POSE = {'waist': (-6, 0, 0),
        'Rshoulder': (22, 0, 121), 'Relbow': (62, 0, -1), 'Rwrist': (-31, 0, 59),
        'Lshoulder': (19, 0, -102), 'Lelbow': (63, 0, -25), 'Lwrist': (-35, 0, -44)}
_sc = Sculpt()
NAMES = lambda j: {'hips': 'body', 'chest': 'chest'}.get(j) or (j[1:] + j[0] if j[1:] in ('upper', 'fore', 'hand') else 'body')
FRAMES = body(B, POSE, LEAN, NAMES, _sc, parts=())
NECK = FRAMES['chest'].at((0, 1.47, 0.0))
HEAD = Frame(t=NECK + np.array((0.0, 0.055, -0.075))) @ Frame(rot(2, 6, 9), s=1.12) @ Frame(t=(0, -1.560, 0))
LEGS = [('R', 1, 0.20, 0.30), ('R', 1, 0.36, 0.40), ('L', -1, 0.18, 0.33), ('L', -1, 0.35, 0.38)]


def leg_line(i):
    """One opened rib, from the spine out over the back and down to the floor."""
    tag, s, z, out = LEGS[i]
    top = 0.43 - 0.05 * (i % 2)
    return [np.array(p) for p in ((s * 0.03, top, z - 0.05), (s * 0.12, top + 0.13, z), (s * (out - 0.04), top + 0.08, z + 0.05), (s * out, 0.18, z + 0.10), (s * (out + 0.03), 0.005, z + 0.10))]


def build():
    s = Sculpt()
    body(B, POSE, LEAN, NAMES, s, 0.004, lambda j: 'skin', parts=('chest', 'Rarm', 'Larm'))
    # The belly drawn up to nothing where the rest came away.
    s.add(bone((0, 0.44, 0.02), (0, 0.43, 0.34), 0.090, 0.045, (1.15, 0.8, 1)), 0.06, 'body', 'skin')
    s.add(bone(NECK + (0, -0.02, 0.05), HEAD.at((0, 1.55, 0.02)), 0.058, 0.056), 0.04, 'neck')
    spine = lambda t: LEAN.at((0, 1.42 - 0.62 * t, 0.10 - 0.02 * t))
    for i in range(15):
        c = spine(i / 14)
        s.add(ball(c, (0.013, 0.017, 0.014)), 0.012, 'chest' if i < 7 else 'body', 'bone')
    # Ribs standing out of a starved chest.
    for side in (1, -1):
        for i in range(7):
            f = lambda x, y, z: FRAMES['chest'].at((side * x, y, z))
            y = 1.37 - i * 0.040
            tube(s, [f(0.03, y, 0.085), f(0.125, y - 0.004, 0.060), f(0.150, y - 0.018, -0.02), f(0.085, y - 0.035, -0.098)], 0.0080, 0.0060, 0.016, 'chest', 'skin', n=12, seed=i)
    s.cut(ball((0, 0.33, 0.20), (0.060, 0.075, 0.150)), 0.03)
    for i in range(4):
        tube(s, leg_line(i), 0.021, 0.0105, 0.014, 'body', 'bone', n=16, wobble=0.10, seed=i + 5)
    for i in range(4):
        line = leg_line(i)
        for t in range(3):
            q = line[1] + (line[2] - line[1]) * t / 2
            tube(s, [q, (q + line[3]) / 2 + (0, 0.02, 0.02), line[3] + (0, 0.08 * t, 0)], 0.014, 0.006, 0.014, f'leg{i}', 'flesh', n=8, wobble=0.2, seed=i * 5 + t)
        s.add(bone(line[3] + (0, 0.02, 0), line[4], 0.0125, 0.0035), 0.004, f'leg{i}', 'nail')
    # The rope of it behind, with the cord it was fed by.
    tail = [np.array(p) for p in ((0, 0.42, 0.30), (0.02, 0.30, 0.52), (-0.03, 0.10, 0.72), (0.05, 0.035, 0.96), (-0.02, 0.025, 1.18))]
    tube(s, tail, 0.045, 0.012, 0.03, lambda t: 'tailA' if t < 0.5 else 'tailB', 'flesh', n=22, wobble=0.16, seed=3)
    for i in range(16):
        t = i / 15
        c = tail[0] * (1 - t) ** 2 + tail[2] * 2 * t * (1 - t) + tail[3] * t * t
        s.add(ball(c + (0, 0.030 * (1 - t), 0), (0.013, 0.013, 0.012)), 0.010, 'tailA' if t < 0.6 else 'tailB', 'bone')
    tube(s, [(0.03, 0.33, 0.22), (0.10, 0.10, 0.42), (0.02, 0.022, 0.62), (0.14, 0.020, 0.86), (0.05, 0.020, 1.10)], 0.017, 0.010, 0.008, lambda t: 'tailA' if t < 0.6 else 'tailB', 'web', n=26, wobble=0.2, seed=8)
    # Birth skin, strung from shoulder to elbow and over the back.
    rng = np.random.default_rng(2)
    for tag, sd in (('R', 1), ('L', -1)):
        E_ = FRAMES[tag + 'fore'].at(np.array(A.joints(B)['elbow']) * (sd, 1, 1))
        for i in range(5):
            a = FRAMES['chest'].at((sd * 0.15, 1.36 - 0.07 * i, 0.03))
            tube(s, [a, (a + E_) / 2 + (0, -0.05 - 0.01 * i, 0.02 * i), E_ + (0, -0.03, 0.012 * i)], 0.010, 0.007, 0.014, 'upper' + tag, 'web', n=9, wobble=0.25, seed=i + 40)
        for sh in A.nails(np.array(A.joints(B)['wrist']), B['claw']):
            from sdf import mirror
            s.restore(FRAMES[tag + 'hand'].shape(sh if sd > 0 else mirror(sh)), 0.002, 'hand' + tag, 'nail')
    return s


def skeleton():
    J = {k: np.array(v) for k, v in A.joints(B).items()}
    j = {'body': (None, (0, 0.44, 0.10)), 'chest': ('body', tuple(LEAN.at((0, 1.12, 0.02)))), 'neck': ('chest', tuple(NECK)), 'head': ('neck', tuple(HEAD.at((0, 1.575, 0.01)))), 'jaw': ('head', tuple(HEAD.at((0, 1.606, -0.010))))}
    for t, s in (('R', 1), ('L', -1)):
        c = (s, 1, 1)
        j['upper' + t] = ('chest', tuple(FRAMES[t + 'upper'].at(J['shoulder'] * c)))
        j['fore' + t] = ('upper' + t, tuple(FRAMES[t + 'fore'].at(J['elbow'] * c)))
        j['hand' + t] = ('fore' + t, tuple(FRAMES[t + 'hand'].at(J['wrist'] * c)))
    for i in range(4):
        j[f'leg{i}'] = ('body', tuple(leg_line(i)[1]))
    j['tailA'] = ('body', (0, 0.42, 0.30))
    j['tailB'] = ('tailA', (-0.02, 0.09, 0.74))
    return [(n, p, tuple(np.asarray(a, float) - (np.asarray(j[p][1], float) if p else 0))) for n, (p, a) in j.items()]


AO = 0.14
PORES = 7.0


def touch(name, p, a, c, t, r, h):
    if name != 'head':
        return c, t, r, h
    m = brood.gullet(HEAD, p)
    return c * (1 - m)[:, None] + np.float32((0.030, 0.006, 0.007)) * m[:, None], t * (1 - m), r + (0.15 - r) * m, h


UNFOLD = 84


def pieces():
    return [Piece('body', build(), 0.0034, 6400, 1.0, 0.0014, copies=[Copy(region=1)], soft=0.020),
            Piece('head', brood.kept_face(HEAD, 1, 38, neck_bone='neck', caul=True), 0.0019, 3400, 1.7, 0.0009, 0.8, cage=0.007, soft=0.010, region=0)]


FRAME = (1000, 700)
VIEWS = [((1.5, 0.95, -1.9), (0, 0.35, 0.1), 50), ((-2.3, 0.7, 0.2), (0, 0.35, 0.2), 50), ((0.9, 1.6, 2.0), (0, 0.3, 0.2), 50), ((0.25, 0.75, -1.35), (0, 0.55, -0.5), 60)]


def preview(show, step_):
    for q in pieces():
        k = max(q.step, step_)
        show(q.name, *q.sculpt.field(k).mesh(), q.sculpt)
