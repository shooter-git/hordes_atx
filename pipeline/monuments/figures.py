"""The bronze figures of the monuments (docs/monuments.md).

python pipeline/monuments/figures.py [name...] <out dir>

HUMAN and ASSETS are the MakeHuman folders pipeline/survivors/build.py uses. The
old bronzes (1891 to 1925, their sculptors long dead) stand as in photographs of
them. Those of living or recent artists are figures of our own on the same
theme, not copies. pack.mjs thins them and puts them in one file.
"""
import json
import os
import sys
import time
import traceback

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected'), os.path.join(HERE, '..', 'survivors')]
import numpy as np

import dress as D
from body import AT, Person
from cast import Mould, cast, keep
from sdf import ball, bone, slab

A = os.environ['ASSETS']
CLOTHES = lambda w: f'{A}/clothes/{w}/{w}.mhclo'
TROUSERS, SHIRT, JACKET, WORK, DRESSY = 'male_casualsuit01', 'male_casualsuit01', 'male_casualsuit05', 'male_worksuit01', 'female_casualsuit01'
BOOTS = 'shoes02'
ALL = {}


def figure(f):
    ALL[f.__name__] = f
    return f


class Piece:
    """A mould with a person or more in it, and the places whose detail matters."""

    def __init__(self, lo, hi, step=0.009):
        self.m, self.foci = Mould(lo, hi, step), []

    def person(self, a, wear=(SHIRT, BOOTS), thick=0.014, skin=0.004):
        body = a.body()
        self.m.melt(*body, k=skin)
        worn = [a.garment(CLOTHES(w)) for w in wear]
        for g in worn:
            self.m.melt(*g, thick=thick)
        for c, r in a.eyes():
            self.m.add(ball(c, r), 0.002)
        s, h, inv = a.tall / 1.8, AT['head'], a.R[AT['head']]
        # Fingers as thick as a founder would leave them.
        for k in 'LR':
            for f in range(1, 6):
                q = [a.P[AT[f'finger{f}-{i}{k}']] for i in (1, 2, 3)]
                self.add(D.tube(q + [q[2] * 1.9 - q[1] * 0.9], (0.0125 * s, 0.0120 * s, 0.0110 * s, 0.0095 * s)), 0.004)
        self.foci.append((a.P[h] + inv @ np.array((0, 0.06 * s, -0.06)), 0.14 * s, 3.1))
        for k in 'LR':
            self.foci.append((a.P[AT['hand' + k]], 0.10 * s, 1.25))
        return D.Hull(body, *worn)

    def add(self, shapes, k=0.006):
        for s in shapes:
            self.m.add(s, k)

    def done(self, name, out, floor, smooth=1, gap=0.013):
        self.m.fill(gap)
        self.m.smooth(smooth)
        g = cast(self.m, name, floor)
        keep(f'{out}/raw/{name}', g)
        json.dump([[*map(float, c), float(r), float(k)] for c, r, k in self.foci], open(f'{out}/raw/{name}.foci', 'w'))


MAN = dict(tall=1.8, age=32, muscle=0.62, weight=0.48)
stand = lambda a, drop=0.015: (0, a.j['pelvis'][1] - drop, 0)


def feet(a, left, right):
    """Ankles over the ground: (x, forward) of each."""
    y = a.j['footL'][1]
    return dict(footL=dict(at=(left[0], y, -left[1])), footR=dict(at=(right[0], y, -right[1])))


def plinth(p, w, d, h=0.05):
    p.add([slab((0, -h / 2, 0), (w / 2, h / 2, d / 2), 0.004)], 0)


# ---- The old bronzes ----
@figure
def texan(out):
    """Heroes of the Alamo, 1891: a Texan with a muzzle loader, its barrel up to his left."""
    a = Person(**MAN)
    a.pose(pelvis=stand(a), hips=(0, 6, 0), chest=(2, -4, 0), head=(-2, -14, 0), handR=dict(at=(0.16, 1.08, -0.22), elbow=(1, -0.25, 0.5), along=(-0.7, 0.2, -0.6), palm=(-0.4, 0.7, 0.6), curl=0.85),
           handL=dict(at=(-0.24, 1.33, -0.36), elbow=(-0.8, -0.8, 0.1), along=(-0.35, 0.6, -0.6), palm=(0.1, 0.8, 0.6), curl=0.85), **feet(a, (-0.17, 0.10), (0.16, -0.05)))
    p = Piece((-1.1, -0.06, -0.75), (0.7, 2.05, 0.5))
    hull = p.person(a, (JACKET, BOOTS))
    p.add([D.skirt((0, 1.0, 0.0), (0, 0.70, 0.0), 0.185, 0.225, 9, 0.05, flat=0.78)], 0.02)
    p.add(D.belt(hull, (0, 1.07, 0), wide=0.022))
    p.add(D.rifle((0.36, 1.00, -0.20), (-0.92, 1.66, -0.50), (0.2, -1, 0)))
    p.add(D.hat(a, 0.080, 0.095, 1.2, tilt=0.12))
    p.add(D.hair(a, 0.0, beard=0.03))
    p.add([bone((0.10, 0.99, -0.16), (0.20, 0.93, -0.13), 0.030, 0.012)])
    plinth(p, 0.72, 0.62)
    p.done('texan', out, 0)


@figure
def hiker(out):
    """The Hiker, 1906 model: a soldier of 1898 with his rifle level in both hands."""
    a = Person(**MAN)
    a.pose(pelvis=stand(a, 0.03), hips=(0, 4, 0), chest=(3, 2, 0), head=(0, 10, 0), handR=dict(at=(0.24, 0.88, -0.24), elbow=(0.7, 0.2, 1), along=(-0.35, -0.75, -0.5), palm=(-0.6, 0.0, 0.7), curl=0.9),
           handL=dict(at=(-0.33, 0.95, -0.30), elbow=(-0.8, 0.1, 0.8), along=(0.2, -0.6, -0.75), palm=(0.4, 0.3, 0.8), curl=0.9), **feet(a, (-0.20, 0.10), (0.19, -0.04)))
    p = Piece((-1.0, -0.06, -0.75), (0.75, 2.05, 0.5))
    hull = p.person(a, (SHIRT, BOOTS))
    for k in 'LR':
        s, f = a.P[AT['shin' + k]], a.P[AT['foot' + k]]
        p.add([bone(s * 0.80 + f * 0.20, s * 0.55 + f * 0.45, 0.070, 0.072), bone(s * 0.55 + f * 0.45, s * 0.08 + f * 0.92, 0.072, 0.052), bone(s * 0.86 + f * 0.14, s * 0.78 + f * 0.22, 0.078, 0.076)], 0.02)
    q = hull.girdle((0, 1.09, 0), (0, 1, 0), 0.006, 44)
    p.add(D.tube(q, 0.024), 0.004)
    p.add([bone(c + (0, 0.022, 0), c - (0, 0.022, 0), 0.014, 0.014) for c in q[::1]], 0.004)
    p.add(D.belt(hull, (0, 1.22, 0), (0.80, 0.75, 0.0), 0.020, 0.007))
    p.add([slab((0.17, 0.93, 0.15), (0.05, 0.10, 0.10), 0.02), ball((-0.19, 0.95, 0.12), (0.045, 0.085, 0.080))], 0.012)
    p.add(D.rifle((0.60, 0.80, -0.28), (-0.68, 1.00, -0.38)))
    p.add(D.tube([(0.44, 0.78, -0.31), (0.10, 0.76, -0.34), (-0.18, 0.84, -0.36), (-0.38, 0.93, -0.37)], 0.008))
    p.add(D.hat(a, 0.085, 0.115, 0.9, 0.012, tilt=0.03))
    plinth(p, 0.78, 0.60)
    p.done('hiker', out, 0)


@figure
def brigade(out):
    """Hood's Texas Brigade, 1910: a private at rest, his rifle upright at his right, a hand on his hip."""
    a = Person(**{**MAN, 'age': 25, 'weight': 0.42})
    a.pose(pelvis=(0.03, a.j['pelvis'][1] - 0.02, 0), hips=(0, 4, -4), chest=(2, 2, 5), head=(4, 14, 2), handR=dict(at=(0.29, 1.13, -0.24), elbow=(1, -0.5, 0.6), along=(-0.2, 0.75, -0.5), palm=(-0.9, 0, 0), curl=0.95),
           handL=dict(at=(-0.23, 1.05, -0.12), elbow=(-1, 0.1, 0.5), along=(0.75, -0.55, -0.3), palm=(0.5, 0.2, 0.8), curl=0.45), **feet(a, (-0.16, 0.14), (0.13, -0.02)))
    p = Piece((-0.65, -0.06, -0.65), (0.7, 2.05, 0.5))
    hull = p.person(a, (JACKET, BOOTS))
    p.add([D.skirt((0.02, 1.04, 0.0), (0.02, 0.80, 0.0), 0.175, 0.205, 7, 0.05, flat=0.78)], 0.02)
    p.add(D.belt(hull, (0, 1.08, 0), wide=0.022))
    p.add(D.roll(hull, (0.0, 1.25, 0.0), (0.72, 0.70, 0.0)), 0.01)
    p.add(D.rifle((0.30, 0.03, -0.24), (0.27, 1.34, -0.25), (0, 0, -1)))
    p.add([bone((-0.20, 1.03, 0.02), (-0.36, 0.46, 0.05), 0.017, 0.010), slab((0.05, 1.045, -0.17), (0.045, 0.032, 0.020), 0.008)], 0.004)
    p.add(D.hat(a, 0.080, 0.090, 2.4, tilt=0.10, up=0.5))
    p.add(D.hair(a))
    plinth(p, 0.62, 0.56)
    p.done('brigade', out, 0)


def coat(p, hull, a, low, wide=0.25, belt_=False, shift=(0, 0, 0), folds=9):
    """A long coat's tails from the waist down."""
    c = a.P[AT['pelvis']]
    p.add([D.skirt((c[0], c[1] + 0.13, c[2]), (c[0] + shift[0], low, c[2] + shift[2]), 0.182, wide, folds, 0.055, flat=0.78)], 0.02)
    if belt_:
        p.add(D.belt(hull, c + (0, 0.13, 0), wide=0.024))


def lapels(a, low=0.36):
    """Two folds of a collar down an open front."""
    n, c, r = a.P[AT['neck']], a.P[AT['chest']], a.R[AT['chest']]
    out = []
    for s in (-1, 1):
        out += D.tube([n + r @ (s * 0.070, 0.01, 0.045), n + r @ (s * 0.082, 0.015, -0.03), n + r @ (s * 0.070, -0.10, -0.115), n + r @ (s * 0.030, -low, -0.155)], (0.016, 0.020, 0.022, 0.010))
    return out


@figure
def statesman(out):
    """A man in a frock coat, one hand held out a little: 1903, and the like of him at the State Library."""
    a = Person(**{**MAN, 'age': 55, 'weight': 0.44})
    a.pose(pelvis=stand(a), hips=(0, 0, 0), chest=(-1, 4, 0), head=(2, 8, 0), handR=dict(at=(0.36, 1.04, -0.26), elbow=(0.7, -0.5, 1), along=(0.15, -0.35, -0.9), palm=(-0.5, 0.75, 0), curl=0.3),
           handL=dict(at=(-0.30, 0.86, -0.05), elbow=(-0.4, 0, 1), along=(0.05, -0.95, -0.2), palm=(1, 0, 0.1), curl=0.6), **feet(a, (-0.13, 0.12), (0.14, -0.05)))
    p = Piece((-0.65, -0.06, -0.65), (0.75, 2.0, 0.55))
    hull = p.person(a, (JACKET, BOOTS))
    coat(p, hull, a, 0.50, 0.265, folds=8)
    p.add(lapels(a), 0.008)
    p.add(D.hair(a, 0.0, beard=0.05), 0.01)
    p.add([bone((-0.31, 0.80, -0.08), (-0.33, 0.56, -0.14), 0.024, 0.020)], 0.005)
    plinth(p, 0.62, 0.56)
    p.done('statesman', out, 0)


@figure
def infantry(out):
    """1903, a corner figure: rifle grounded before him, both hands on its barrel."""
    a = Person(**MAN)
    a.pose(pelvis=stand(a, 0.02), hips=(0, -4, 3), chest=(4, 0, -3), head=(6, -22, 0), handR=dict(at=(0.05, 1.20, -0.32), elbow=(1, -0.6, 0.2), along=(-0.8, 0.3, -0.4), palm=(-0.3, 0, 0.9), curl=0.9),
           handL=dict(at=(-0.05, 1.10, -0.30), elbow=(-1, -0.6, 0.2), along=(0.8, 0.3, -0.4), palm=(0.3, 0, 0.9), curl=0.9), **feet(a, (-0.18, -0.02), (0.13, 0.14)))
    p = Piece((-0.65, -0.06, -0.7), (0.65, 2.05, 0.5))
    hull = p.person(a, (JACKET, BOOTS))
    p.add(D.belt(hull, (0, 1.08, 0), wide=0.022))
    p.add(D.roll(hull, (0.0, 1.27, 0.0), (0.70, 0.72, 0.0)), 0.01)
    p.add(D.rifle((-0.04, 0.03, -0.30), (0.01, 1.36, -0.36), (0, 0, 1)))
    p.add([ball((-0.20, 0.96, 0.06), (0.040, 0.075, 0.070)), ball((0.20, 0.95, 0.08), (0.045, 0.085, 0.070))], 0.012)
    p.add(D.hat(a, 0.080, 0.095, 1.5, tilt=0.06))
    plinth(p, 0.62, 0.62)
    p.done('infantry', out, 0)


@figure
def cavalry(out):
    """1903, a corner figure: hands at his belt, a sabre beside him."""
    a = Person(**{**MAN, 'age': 28})
    a.pose(pelvis=stand(a, 0.02), hips=(0, 6, -3), chest=(0, 4, 2), head=(0, 24, 0), handR=dict(at=(0.17, 1.03, -0.20), elbow=(1, 0, 0.4), along=(-0.75, -0.35, -0.3), palm=(-0.3, 0, 0.9), curl=0.7),
           handL=dict(at=(-0.21, 1.02, -0.14), elbow=(-1, 0, 0.5), along=(0.5, -0.7, -0.3), palm=(0.5, 0, 0.8), curl=0.8), **feet(a, (-0.17, 0.12), (0.15, -0.03)))
    p = Piece((-0.7, -0.06, -0.65), (0.65, 2.05, 0.6))
    hull = p.person(a, (JACKET, BOOTS))
    for k in 'LR':
        s, f = a.P[AT['shin' + k]], a.P[AT['foot' + k]]
        p.add([bone(s * 1.05 - f * 0.05 + (0, 0, -0.01), s * 0.55 + f * 0.45, 0.080, 0.074), bone(s * 0.55 + f * 0.45, s * 0.05 + f * 0.95, 0.074, 0.056)], 0.02)
    p.add(D.belt(hull, (0, 1.08, 0), wide=0.022))
    p.add(D.belt(hull, (0, 1.24, 0), (-0.75, 0.72, 0.0), 0.022, 0.008))
    p.add(D.sabre((-0.26, 1.00, -0.13), (-0.30, 0.03, -0.22)))
    p.add(D.hat(a, 0.080, 0.090, 1.3, tilt=0.05))
    plinth(p, 0.62, 0.62)
    p.done('cavalry', out, 0)


@figure
def sailor(out):
    """1903, a corner figure: a seaman with a flat cap, a line over his shoulder and one hand at his brow."""
    a = Person(**{**MAN, 'age': 25, 'muscle': 0.7})
    a.pose(pelvis=stand(a, 0.02), hips=(0, 0, 3), chest=(-2, -6, -2), head=(-4, -20, 0), handR=dict(at=(0.30, 1.02, -0.18), elbow=(0.8, -0.2, 0.8), along=(-0.2, -0.9, -0.2), palm=(-1, 0, 0), curl=0.85),
           handL=dict(at=(-0.17, 1.26, -0.24), elbow=(-1, -0.6, 0.2), along=(0.8, 0.35, -0.2), palm=(0.2, 0, 1), curl=0.85), **feet(a, (-0.19, 0.04), (0.18, 0.03)))
    p = Piece((-0.65, -0.06, -0.65), (0.65, 2.0, 0.5))
    hull = p.person(a, ('male_casualsuit02', TROUSERS, BOOTS))
    p.add(D.roll(hull, (0.0, 1.27, 0.0), (0.70, 0.72, 0.0), 0.024), 0.01)
    p.add([bone((0.31, 0.98, -0.22), (0.33, 0.05, -0.30), 0.024, 0.030)], 0.004)
    _, r = D.skull(a)
    p.add(D.on_head(a, [bone((0, 0.052, 0), (0, 0.075, 0), r[0] + 0.008, r[0] + 0.010, (1, 1, 1.2)), bone((0, 0.105, 0.005), (0, 0.110, 0.005), r[0] + 0.026, r[0] + 0.024, (1, 0.5, 1.15))], 0.10), 0.01)
    p.add(D.hair(a))
    plinth(p, 0.62, 0.62)
    p.done('sailor', out, 0)


@figure
def fireman(out):
    """The Volunteer Firemen, 1896: a long coat and a high helmet, a child on his left arm and a lantern in his right hand."""
    a = Person(**{**MAN, 'age': 45})
    a.pose(pelvis=stand(a), hips=(0, 2, 0), chest=(-2, 0, 0), head=(2, -10, 0), handR=dict(at=(0.33, 0.86, -0.08), elbow=(0.5, 0, 1), along=(0, -0.95, -0.2), palm=(-1, 0, 0.1), curl=0.95),
           handL=dict(at=(-0.13, 1.22, -0.33), elbow=(-1, -1, 0.3), along=(0.75, 0.25, -0.3), palm=(0, 0.75, 0.6), curl=0.6), **feet(a, (-0.14, 0.08), (0.14, -0.04)))
    p = Piece((-0.65, -0.06, -0.7), (0.65, 2.1, 0.55))
    hull = p.person(a, (JACKET, BOOTS))
    coat(p, hull, a, 0.56, 0.25, True)
    for k in 'LR':
        s, f = a.P[AT['shin' + k]], a.P[AT['foot' + k]]
        p.add([bone(s, s * 0.1 + f * 0.9, 0.078, 0.060)], 0.02)
    p.add([ball((x, y, -0.17 - 0.01 * (y > 1.2)), 0.012) for x in (-0.05, 0.06) for y in (1.12, 1.22, 1.32)], 0.003)
    p.add(D.lantern((0.33, 0.83, -0.13)), 0.004)
    p.add(D.fire_helmet(a))
    p.add(D.hair(a, beard=0.06), 0.01)
    c = Person(tall=0.92, age=3, female=1, muscle=0.5, weight=0.55)
    c.pose(pelvis=(-0.20, 1.30, -0.24), hips=(-6, 75, 0), chest=(8, 10, 0), head=(6, 20, 14), handR=dict(at=(-0.05, 1.53, -0.13), elbow=(0, -1, 0)), handL=dict(at=(-0.12, 1.46, -0.27), elbow=(0, -1, -0.5)),
           footL=dict(at=(-0.05, 1.05, -0.33), knee=(0.6, 0.2, -1)), footR=dict(at=(-0.17, 1.02, -0.34), knee=(0.6, 0.2, -1)))
    p.person(c, (SHIRT,), 0.010)
    p.add([D.skirt((-0.20, 1.43, -0.24), (-0.14, 1.10, -0.28), 0.085, 0.135, 7, 0.07, flat=0.9)], 0.015)
    p.add(D.hair(c, 0.05), 0.008)
    plinth(p, 0.62, 0.56)
    p.done('fireman', out, 0)


def ride(a, seat, hips, face=0, **more):
    """Astride: the hips on the saddle, the feet in the stirrups."""
    s = np.asarray(seat, float)
    m = D.axes((0, 0, -1))
    return dict(pelvis=s + (0, 0.085, 0), hips=hips, **more)


@figure
def ranger(out):
    """Terry's Texas Rangers, 1907: a rider with a carbine upright, on a horse that gathers itself to spring."""
    p = Piece((-0.75, -0.08, -1.75), (0.75, 3.05, 1.55), 0.0100)
    m = p.m
    c0, s0 = np.cos(0.24), np.sin(0.24)
    o = np.array((0, 1.18, 0.45))
    # The quarters sunk, the forehand up.
    turn = lambda q: o + np.array((q[0] - o[0], (q[1] - o[1]) * c0 - (q[2] - o[2]) * s0, (q[1] - o[1]) * s0 + (q[2] - o[2]) * c0)) + (0, -0.13, 0)
    h = D.horse(m, turn, fore=[((-0.17, 0.72, -0.72), (-0.17, 0.30, -0.80), (-0.17, 0.045, -0.86)), ((0.17, 0.74, -0.55), (0.17, 0.32, -0.50), (0.17, 0.045, -0.52))],
                hind=[((-0.21, 0.86, 0.36), (-0.18, 0.44, 0.86), (-0.18, 0.13, 0.62), (-0.18, 0.045, 0.52)), ((0.21, 0.84, 0.22), (0.18, 0.42, 0.62), (0.18, 0.13, 0.34), (0.18, 0.045, 0.24))],
                neck=((0, 1.86, -0.98), (0, 2.17, -1.16)), face=(0, -0.30, -1), tail=[((0, 1.12, 0.78), 0.05), ((0.02, 1.02, 0.98), 0.075), ((0.03, 0.70, 1.10), 0.085), ((0.03, 0.32, 1.13), 0.055), ((0.02, 0.14, 1.14), 0.015)], mouth=0.03)
    D.tack(m, h)
    p.foci.append((np.array((0, 2.07, -1.38)), 0.32, 1.5))
    seat = h['seat']
    a = Person(**{**MAN, 'age': 36, 'tall': 1.78})
    q = seat + (0, 0.10, -0.02)
    a.pose(pelvis=q, hips=(4, 0, 0), chest=(4, 6, 0), head=(2, 0, 0), handR=dict(at=q + (0.20, 0.32, -0.34), elbow=(1, -0.6, 0.6), along=(-0.3, 0.35, -0.8), palm=(-0.8, 0.3, 0), curl=0.95), handL=dict(at=q + (-0.05, 0.20, -0.42), elbow=(-1, -0.4, 0.5), along=(0.2, -0.1, -0.9), palm=(0.8, -0.4, 0), curl=0.9),
           footL=dict(at=q + (-0.36, -0.74, -0.20), knee=(-0.5, 0.2, -1), turn=14, pitch=-8), footR=dict(at=q + (0.36, -0.74, -0.20), knee=(0.5, 0.2, -1), turn=14, pitch=-8))
    p.person(a, (JACKET, BOOTS))
    p.add([D.cape(a, None, 0.62, 0.36)], 0.015)
    p.add(D.rifle(q + (0.22, 0.10, -0.20), q + (0.16, 1.02, -0.85), (0, -0.6, -0.8), lock=0.24))
    p.add(D.hat(a, 0.090, 0.090, 1.3, tilt=0.05))
    # Reins, stirrups and the lead of the bit.
    at = h['head']
    for s in (-1, 1):
        p.add(D.tube([at(0.40, -0.045, s * 0.05), at(0.20, -0.18, s * 0.11), q + (s * 0.13, 0.08, -0.72), q + (-0.05, 0.19, -0.46)], 0.0095), 0.003)
        f = a.P[AT['foot' + ('L' if s < 0 else 'R')]]
        p.add(D.tube([f + (0, 0.05, -0.09), f + (s * 0.055, -0.05, -0.09), f + (-s * 0.055, -0.05, -0.09), f + (0, 0.05, -0.09)], 0.011), 0.003)
        p.add([bone(f + (0, 0.05, -0.09), q + (s * 0.20, -0.10, -0.06), 0.016, 0.018, (0.6, 1, 1.4))], 0.004)
    p.add([slab((0, -0.03, 0.10), (0.36, 0.03, 1.30), 0.008)], 0)
    p.done('ranger', out, 0)


@figure
def cowboy(out):
    """The Texas Cowboy, 1925: his horse rears over a broken rock, and he throws back an arm with his hat."""
    p = Piece((-0.80, -0.08, -1.55), (1.05, 3.35, 1.45), 0.0100)
    m = p.m
    c0, s0 = np.cos(0.92), np.sin(0.92)
    o = np.array((0, 1.20, 0.55))
    turn = lambda q: o + np.array((q[0] - o[0], (q[1] - o[1]) * c0 - (q[2] - o[2]) * s0, (q[1] - o[1]) * s0 + (q[2] - o[2]) * c0)) + (0, 0.02, 0.10)
    h = D.horse(m, turn, fore=[((-0.19, 1.62, -0.92), (-0.18, 1.30, -0.72), (-0.18, 1.14, -0.62)), ((0.19, 1.80, -1.00), (0.18, 1.46, -0.98), (0.18, 1.28, -0.90))],
                hind=[((-0.21, 0.98, 0.42), (-0.19, 0.56, 0.80), (-0.19, 0.17, 0.64), (-0.19, 0.05, 0.56)), ((0.21, 0.94, 0.40), (0.19, 0.54, 0.66), (0.19, 0.17, 0.42), (0.19, 0.05, 0.34))],
                neck=((0, 2.40, -0.62), (0, 2.62, -0.86)), face=(0.06, -0.80, -0.60), tail=[((0, 1.05, 0.93), 0.05), ((0.0, 0.90, 1.08), 0.08), ((-0.02, 0.56, 1.10), 0.085), ((-0.02, 0.20, 1.06), 0.04)], mouth=0.03)
    D.tack(m, h)
    p.foci.append((np.array((0, 2.42, -1.02)), 0.32, 1.5))
    q = h['at'](0, 1.66, -0.10)
    a = Person(**{**MAN, 'age': 28, 'tall': 1.78, 'weight': 0.42})
    a.pose(pelvis=q + (0, 0.05, -0.02), hips=(16, 0, 0), chest=(6, 14, 6), head=(10, -10, 0), handR=dict(at=q + (0.62, 0.62, 0.34), elbow=(0.3, -0.3, 1), along=(0.7, 0.35, 0.6), palm=(0, 0.6, -0.7), curl=0.9), handL=dict(at=h['at'](-0.05, 1.80, -0.48), elbow=(-1, -0.4, 0.5), along=(0.1, 0.1, -1), palm=(0.8, -0.4, 0), curl=0.9),
           footL=dict(at=h['at'](-0.38, 0.98, -0.42), knee=(-0.5, 0.7, -0.7), turn=10, pitch=-20), footR=dict(at=h['at'](0.38, 0.98, -0.42), knee=(0.5, 0.7, -0.7), turn=10, pitch=-20))
    p.person(a, (SHIRT, BOOTS))
    for k in 'LR':
        t, s, f = (a.P[AT[b + k]] for b in ('thigh', 'shin', 'foot'))
        # Chaps, open and blown back.
        p.add([bone(t * 0.4 + s * 0.6, s, 0.100, 0.105, (0.8, 1, 1)), bone(s, s * 0.25 + f * 0.75, 0.105, 0.125, (0.6, 1, 1.15))], 0.02)
    p.add(D.hair(a, 0.0), 0.008)
    n = a.P[AT['neck']]
    p.add([ball(n + (0, 0.0, -0.02), (0.085, 0.035, 0.085)), bone(n + (0, 0, 0.06), n + (0.03, -0.10, 0.12), 0.030, 0.045)], 0.01)
    # The hat in his hand, seen from beneath.
    w = q + (0.74, 0.70, 0.44)
    r = D.axes((0.55, 0.75, 0.35), (0, 0, 1))
    p.add([D.put(ball((0, 0, 0), (0.014, 0.185, 0.215)), r, w), D.put(bone((0, 0, 0), (0.095, 0, 0), 0.095, 0.070), r, w)], 0.012)
    p.add([D.rock((0.02, 0.10, -0.30), (0.50, 0.34, 0.75), 3), D.rock((-0.05, 0.32, -0.62), (0.34, 0.46, 0.36), 5), D.rock((0.10, 0.06, 0.45), (0.46, 0.14, 0.62), 8)], 0.03)
    # Cactus leaves out of the rock, which hold the horse up.
    for i, (x, y, z, s) in enumerate(((-0.12, 0.86, -0.62, 0.15), (0.08, 0.96, -0.72, 0.16), (0.0, 1.16, -0.66, 0.15), (0.16, 0.72, -0.86, 0.13), (-0.14, 1.12, -0.80, 0.12), (-0.02, 0.66, -0.52, 0.17))):
        p.add([ball((x, y, z), (s, s * 1.25, 0.035), (0.2 * (i % 3 - 1), 0.9 * i, 0.35 * (i % 2) - 0.15))], 0.02)
    p.add([slab((0, -0.03, 0.05), (0.42, 0.03, 1.15), 0.008)], 0)
    p.done('cowboy', out, 0)


@figure
def liberty(out):
    """The Statue of Liberty at a twentieth: the copies the Boy Scouts gave in 1950 and after."""
    a = Person(tall=1.74, female=1, age=30, muscle=0.6, weight=0.6)
    a.pose(pelvis=stand(a, 0.01), hips=(0, 0, 2), chest=(-3, 0, -3), head=(0, 0, 0), handR=dict(at=(0.25, 1.98, -0.10), elbow=(1, -0.2, 0.4), along=(-0.1, 0.9, -0.2), palm=(-0.8, 0, -0.5), curl=0.95),
           handL=dict(at=(-0.29, 1.12, -0.24), elbow=(-1, -0.4, 0.6), along=(0.3, 0.75, -0.4), palm=(0.9, -0.2, 0), curl=0.35), **feet(a, (-0.12, 0.08), (0.12, -0.10)))
    p = Piece((-0.62, -0.06, -0.60), (0.62, 2.48, 0.5))
    p.person(a, (DRESSY,), 0.012)
    p.add([D.skirt((0, 1.42, 0.01), (0, 0.03, 0.02), 0.150, 0.300, 13, 0.075, flat=0.86)], 0.03)
    p.add([D.skirt((0.01, 1.02, 0.0), (0.05, 0.42, 0.0), 0.200, 0.262, 9, 0.075, 1.1, flat=0.88, wave=0.05)], 0.012)
    # The mantle over her left shoulder, and its fall behind the tablet.
    n = a.P[AT['neck']]
    for i in range(5):
        p.add(D.tube([n + (-0.13 - 0.012 * i, 0.01, 0.05), n + (-0.05 + 0.012 * i, -0.16 - 0.03 * i, -0.13), n + (0.12, -0.38 - 0.04 * i, -0.08), n + (0.15, -0.46 - 0.05 * i, 0.06)], (0.030, 0.027, 0.024, 0.016)), 0.01)
        p.add([bone((-0.20 - 0.025 * (i % 2), 1.22, -0.03 + 0.036 * i), (-0.20 - 0.030 * (i % 2), 0.66 - 0.05 * (i % 3), -0.02 + 0.040 * i), 0.026, 0.034)], 0.012)
    p.add([D.put(slab((0, 0, 0), (0.115, 0.185, 0.020), 0.006), D.axes((0.62, 0.12, -0.75)), (-0.20, 1.26, -0.24))], 0.004)
    p.add(D.hair(a, bun=True), 0.01)
    _, r = D.skull(a)
    crown = [bone((np.sin(t) * (r[0] + 0.012), 0.066, -np.cos(t) * (r[2] + 0.010)), (np.sin(t + 0.2) * (r[0] + 0.012), 0.066, -np.cos(t + 0.2) * (r[2] + 0.010)), 0.017, 0.017, (0.7, 1.5, 0.7)) for t in np.arange(-1.7, 1.55, 0.2)]
    crown += [bone((np.sin(t) * 0.095, 0.085, -np.cos(t) * 0.100), (np.sin(t) * 0.245, 0.215, -np.cos(t) * 0.215), 0.017, 0.009) for t in np.linspace(-1.35, 1.35, 7)]
    p.add(D.on_head(a, crown), 0.004)
    h = np.array((0.25, 2.03, -0.12))
    p.add([bone(h + (0, -0.16, 0.01), h + (0, 0.13, 0), 0.016, 0.026), bone(h + (0, 0.13, 0), h + (0, 0.17, 0), 0.030, 0.056), bone(h + (0, 0.175, 0), h + (0, 0.185, 0), 0.062, 0.062, (1, 0.6, 1)), ball(h + (0, 0.25, 0), (0.042, 0.075, 0.042)), bone(h + (0, 0.28, 0), h + (0.012, 0.37, 0), 0.030, 0.006)], 0.006)
    plinth(p, 0.62, 0.62)
    p.done('liberty', out, 0)


# ---- Figures of our own ----
@figure
def settler(out):
    """A man of the ranches, a staff in his hand."""
    a = Person(**{**MAN, 'age': 45, 'tall': 1.74})
    a.pose(pelvis=stand(a, 0.02), hips=(0, 0, 3), chest=(2, 6, -2), head=(-2, 10, 0), handR=dict(at=(0.40, 1.16, -0.22), elbow=(0.8, -0.6, 0.6), along=(-0.3, 0.5, -0.8), palm=(-0.7, 0.2, -0.3), curl=0.95),
           handL=dict(at=(-0.23, 1.00, -0.10), elbow=(-1, 0, 0.6), along=(0.75, -0.55, -0.2), palm=(0.5, 0.1, 0.8), curl=0.4), **feet(a, (-0.17, 0.10), (0.14, -0.02)))
    p = Piece((-0.65, -0.05, -0.6), (0.7, 1.98, 0.5))
    hull = p.person(a, (JACKET, BOOTS))
    p.add(D.belt(hull, (0, 1.04, 0), wide=0.022))
    p.add([bone((0.40, 0.01, -0.28), (0.38, 1.62, -0.25), 0.017, 0.014)], 0.003)
    p.add(D.hat(a, 0.090, 0.095, 1.0, tilt=0.04))
    p.add(D.hair(a, beard=0.03), 0.01)
    p.done('settler', out, 0)


def babe(p, at, tall=0.62, turn=0):
    """A small child wrapped in a blanket, lying across an arm."""
    x, y, z = at
    p.add([bone((x - 0.17, y + 0.05, z), (x + 0.16, y - 0.03, z + 0.02), 0.080, 0.062), ball((x - 0.245, y + 0.115, z - 0.005), (0.062, 0.066, 0.066)), D.put(bone((0, 0, 0), (0.10, -0.02, 0), 0.090, 0.075), np.eye(3), (x - 0.21, y + 0.075, z + 0.02))], 0.018)
    p.foci.append((np.array((x - 0.245, y + 0.115, z)), 0.10, 1.4))


@figure
def mother(out):
    """A woman in a long dress and a shawl, a child in her arms."""
    a = Person(tall=1.63, female=1, age=30, muscle=0.5, weight=0.5)
    a.pose(pelvis=stand(a, 0.01), hips=(0, 0, -3), chest=(4, 0, 3), head=(14, -22, -4), handR=dict(at=(0.05, 1.03, -0.29), elbow=(1, -0.8, 0.4), along=(-0.9, 0.1, -0.1), palm=(0, 0.5, 0.8), curl=0.4),
           handL=dict(at=(0.03, 1.00, -0.26), elbow=(-1, -0.8, 0.4), along=(0.95, 0.05, -0.1), palm=(0, 0.8, 0.5), curl=0.4), **feet(a, (-0.10, 0.08), (0.11, -0.02)))
    p = Piece((-0.6, -0.05, -0.6), (0.6, 1.72, 0.55))
    p.person(a, (DRESSY,), 0.012)
    p.add([D.skirt((0, 1.06, 0.0), (0, 0.02, 0.01), 0.150, 0.330, 12, 0.07, flat=0.9)], 0.02)
    babe(p, (0.0, 1.10, -0.25))
    p.add([D.cape(a, None, 0.62, 0.27)], 0.02)
    n = a.P[AT['neck']]
    for s in (-1, 1):
        p.add(D.tube([n + (s * 0.06, 0.02, 0.05), n + (s * 0.15, -0.05, 0.0), n + (s * 0.17, -0.22, -0.09), n + (s * 0.12, -0.40, -0.15)], (0.030, 0.050, 0.046, 0.022)), 0.02)
    p.add(D.hair(a, bun=True), 0.01)
    p.done('mother', out, 0)


@figure
def pioneer(out):
    """A woman of the early settlements in a sunbonnet and cloak, walking on with a small child."""
    a = Person(tall=1.65, female=1, age=30, muscle=0.5, weight=0.45)
    a.pose(pelvis=stand(a, 0.03), hips=(5, 0, 0), chest=(4, 0, 0), head=(-6, 10, 0), handR=dict(at=(0.04, 1.06, -0.32), elbow=(1, -0.7, 0.4), along=(-0.9, 0.2, -0.1), palm=(0, 0.4, 0.8), curl=0.4),
           handL=dict(at=(0.02, 1.02, -0.29), elbow=(-1, -0.8, 0.4), along=(0.95, 0.05, -0.1), palm=(0, 0.8, 0.5), curl=0.4), **feet(a, (-0.11, 0.20), (0.11, -0.18)))
    p = Piece((-0.65, -0.05, -0.65), (0.65, 1.80, 0.75))
    p.person(a, (DRESSY, BOOTS), 0.012)
    p.add([D.skirt((0, 1.08, 0.0), (0, 0.04, 0.05), 0.150, 0.350, 13, 0.08, flat=0.98, wave=0.012)], 0.02)
    babe(p, (0.0, 1.13, -0.28))
    p.add([D.cape(a, None, 1.12, 0.36)], 0.02)
    p.add(D.bonnet(a), 0.006)
    plinth(p, 0.80, 0.86)
    p.done('pioneer', out, 0)


def child(tall, age, female):
    return Person(tall=tall, age=age, female=female, muscle=0.5, weight=0.5)


@figure
def boy(out):
    """A boy who holds up a small bird he has found."""
    a = child(1.24, 8, 0)
    a.pose(pelvis=stand(a, 0.01), hips=(0, 0, 3), chest=(0, 0, -3), head=(-6, 6, 0), handR=dict(at=(0.09, 0.98, -0.26), elbow=(0.9, -0.8, 0.3), along=(-0.4, 0.4, -0.8), palm=(0, 0.9, -0.3), curl=0.3),
           handL=dict(at=(-0.06, 0.96, -0.25), elbow=(-0.9, -0.8, 0.3), along=(0.4, 0.4, -0.8), palm=(0, 0.9, -0.3), curl=0.3), **feet(a, (-0.10, 0.05), (0.10, -0.03)))
    p = Piece((-0.42, -0.05, -0.45), (0.42, 1.34, 0.35), 0.0075)
    p.person(a, (WORK, BOOTS), 0.011, 0.003)
    p.add([ball((0.015, 1.035, -0.31), (0.030, 0.030, 0.045)), ball((0.015, 1.068, -0.345), 0.018)], 0.006)
    p.add(D.hair(a), 0.008)
    p.done('boy', out, 0)


@figure
def girl(out):
    """A girl in a summer dress, a hand held out."""
    a = child(1.20, 8, 1)
    a.pose(pelvis=stand(a, 0.01), hips=(0, 0, -3), chest=(0, 6, 3), head=(0, 12, 6), handR=dict(at=(0.33, 0.76, -0.20), elbow=(0.6, -0.3, 1), along=(0.5, -0.1, -0.8), palm=(-0.3, 0.9, 0), curl=0.15),
           handL=dict(at=(-0.22, 0.58, -0.02), elbow=(-0.6, 0, 1), along=(-0.1, -0.95, -0.1), palm=(0.9, 0, 0), curl=0.35), **feet(a, (-0.07, 0.06), (0.09, -0.03)))
    p = Piece((-0.42, -0.05, -0.45), (0.48, 1.30, 0.35), 0.0075)
    p.person(a, (DRESSY, BOOTS), 0.011, 0.003)
    p.add([D.skirt((0, 0.76, 0.0), (0, 0.40, 0.01), 0.110, 0.215, 11, 0.075, flat=0.9)], 0.015)
    p.add(D.hair(a, 0.07), 0.008)
    p.done('girl', out, 0)


@figure
def runner(out):
    """A child at a run, arms out."""
    a = child(1.16, 7, 0.4)
    a.pose(pelvis=(0, a.j['pelvis'][1] - 0.035, 0), hips=(12, 0, 0), chest=(4, 14, 0), head=(-14, -10, 0), handR=dict(at=(0.36, 0.95, -0.12), elbow=(0.4, -0.7, 0.6), along=(0.8, 0.3, -0.3), palm=(0, -0.9, -0.2), curl=0.15),
           handL=dict(at=(-0.35, 0.88, 0.08), elbow=(-0.4, -0.7, 0.6), along=(-0.9, 0.1, 0.1), palm=(0, -0.9, -0.2), curl=0.15), footL=dict(at=(-0.07, 0.075, -0.17)), footR=dict(at=(0.07, 0.30, 0.30), pitch=45))
    p = Piece((-0.60, -0.05, -0.45), (0.60, 1.28, 0.55), 0.0075)
    p.person(a, (SHIRT, BOOTS), 0.011, 0.003)
    p.add(D.hair(a), 0.008)
    p.done('runner', out, 0)


@figure
def vaquero(out):
    """A rider with a wide hat and a coiled rope, his horse at a walk."""
    p = Piece((-0.75, -0.08, -1.80), (0.75, 2.75, 1.35), 0.0100)
    m = p.m
    turn = lambda q: np.asarray(q, float)
    h = D.horse(m, turn, fore=[((-0.16, 0.70, -0.80), (-0.16, 0.30, -0.76), (-0.16, 0.06, -0.86)), ((0.16, 0.66, -0.52), (0.16, 0.26, -0.44), (0.16, 0.045, -0.46))],
                hind=[((-0.20, 0.90, 0.42), (-0.17, 0.52, 0.80), (-0.17, 0.15, 0.74), (-0.17, 0.045, 0.66)), ((0.20, 0.90, 0.34), (0.17, 0.50, 0.56), (0.17, 0.15, 0.36), (0.17, 0.045, 0.28))],
                neck=((0, 1.62, -0.96), (0, 1.80, -1.18)), face=(0, -0.72, -0.72), tail=[((0, 1.30, 0.82), 0.05), ((0, 1.12, 0.96), 0.070), ((0, 0.70, 0.98), 0.078), ((0, 0.34, 0.95), 0.030)])
    D.tack(m, h)
    p.foci.append((np.array((0, 1.66, -1.34)), 0.32, 1.45))
    q = h['seat'] + (0, 0.10, -0.02)
    a = Person(**{**MAN, 'age': 30, 'tall': 1.74})
    a.pose(pelvis=q, hips=(-2, 0, 0), chest=(2, 10, 0), head=(2, 14, 0), handR=dict(at=q + (0.26, 0.16, -0.26), elbow=(1, -0.3, 0.8), along=(-0.2, -0.4, -0.8), palm=(-0.9, 0, 0), curl=0.9), handL=dict(at=q + (-0.04, 0.17, -0.40), elbow=(-1, -0.4, 0.5), along=(0.2, -0.1, -0.9), palm=(0.8, -0.4, 0), curl=0.9),
           footL=dict(at=q + (-0.35, -0.76, -0.14), knee=(-0.5, 0.2, -1), turn=12, pitch=-6), footR=dict(at=q + (0.35, -0.76, -0.14), knee=(0.5, 0.2, -1), turn=12, pitch=-6))
    p.person(a, (JACKET, BOOTS))
    p.add(D.tube([q + np.array((0.31, 0.02 + 0.17 * np.cos(t), -0.26 + 0.12 * np.sin(t))) for t in np.linspace(0, 2 * np.pi, 13)], 0.021), 0.004)
    p.add(D.hat(a, 0.125, 0.100, 0.8, tilt=0.03))
    at = h['head']
    for s in (-1, 1):
        p.add(D.tube([at(0.40, -0.045, s * 0.05), at(0.10, -0.24, s * 0.11), q + (s * 0.12, 0.08, -0.66), q + (-0.04, 0.17, -0.44)], 0.015), 0.003)
    p.done('vaquero', out, 0)


@figure
def longhorn(out):
    p = Piece((-1.05, -0.05, -1.80), (1.05, 2.05, 1.10), 0.0125)
    D.longhorn(p.m, head=(0.05, 1.30, -1.26), step_=0.13)
    p.foci.append((np.array((0.05, 1.22, -1.38)), 0.34, 1.5))
    p.done('longhorn', out, 0)


@figure
def goat(out):
    p = Piece((-0.30, -0.05, -0.75), (0.30, 1.02, 0.55), 0.008)
    g = [((0, 0.56, -0.26), 0.115), ((0, 0.57, -0.10), 0.145), ((0, 0.55, 0.12), 0.150), ((0, 0.58, 0.28), 0.110)]
    legs = [[((s * 0.07, 0.56, z0), 0.075), ((s * 0.08, 0.40, z0 + k * 0.01), 0.048), ((s * 0.08, 0.24, z0 + k * 0.05 + s * 0.04), 0.025), ((s * 0.08, 0.04, z0 + s * 0.05), 0.024)] for z0, k in ((-0.24, -1), (0.25, 1)) for s in (-1, 1)]
    head = [bone((0, 0.79, -0.45), (0, 0.73, -0.58), 0.056, 0.036), bone((0, 0.69, -0.56), (0, 0.61, -0.56), 0.015, 0.006)]
    for s in (-1, 1):
        head += D.tube([(s * 0.025, 0.82, -0.43), (s * 0.045, 0.90, -0.38), (s * 0.075, 0.89, -0.30)], (0.017, 0.014, 0.008)) + [bone((s * 0.045, 0.79, -0.42), (s * 0.12, 0.76, -0.40), 0.019, 0.010, (1, 1, 0.6))]
    D.beast(p.m, None, g, legs, [((0, 0.60, -0.26), 0.110), ((0, 0.69, -0.36), 0.082), ((0, 0.78, -0.43), 0.062)], head, [((0, 0.64, 0.36), 0.026), ((0, 0.70, 0.43), 0.014)], k=0.03)
    p.foci.append((np.array((0, 0.75, -0.48)), 0.16, 1.6))
    p.done('goat', out, 0)


@figure
def scout(out):
    """An explorer of the first expeditions: a crested helmet, a cloak and a tall staff."""
    a = Person(**{**MAN, 'age': 40})
    a.pose(pelvis=stand(a, 0.03), hips=(0, 0, 0), chest=(-2, 8, 0), head=(-4, 14, 0), handR=dict(at=(0.36, 1.38, -0.28), elbow=(1, -0.6, 0.5), along=(-0.3, 0.6, -0.7), palm=(-0.8, 0, -0.3), curl=0.95),
           handL=dict(at=(-0.24, 1.00, -0.08), elbow=(-1, 0, 0.6), along=(0.3, -0.9, -0.1), palm=(0.8, 0, 0.4), curl=0.8), **feet(a, (-0.18, 0.18), (0.15, -0.10)))
    p = Piece((-0.65, -0.05, -0.65), (0.65, 2.45, 0.65))
    hull = p.person(a, (JACKET, BOOTS))
    p.add([D.skirt((0, 1.02, 0.0), (0, 0.66, 0.0), 0.185, 0.245, 12, 0.07, flat=0.82)], 0.015)
    p.add(D.belt(hull, (0, 1.08, 0), wide=0.022))
    p.add([D.cape(a, None, 1.0, 0.33)], 0.02)
    p.add([bone((0.38, 0.0, -0.36), (0.36, 2.25, -0.32), 0.015, 0.013), bone((0.36, 2.22, -0.32), (0.36, 2.42, -0.32), 0.030, 0.004, (1, 1, 0.4))], 0.003)
    _, r = D.skull(a)
    crest = lambda q: np.maximum(np.abs(q[..., 0]) - 0.011, np.hypot((q[..., 1] - 0.05) / 0.150, q[..., 2] / 0.128) * 0.13 - 0.13)
    rim = lambda q: np.maximum(np.abs(q[..., 1] - 0.045 - 2.6 * q[..., 2] ** 2) - 0.007, np.hypot(q[..., 0] / (r[0] + 0.045), q[..., 2] / (r[2] + 0.085)) * 0.12 - 0.12)
    p.add(D.on_head(a, [ball((0, 0.045, 0), (r[0] + 0.020, r[1] + 0.012, r[2] + 0.018)), D.shape((-0.02, 0.04, -0.14), (0.02, 0.21, 0.14), crest), D.shape((-0.14, 0.02, -0.20), (0.14, 0.18, 0.20), rim)]), 0.004)
    p.add(D.hair(a, beard=0.05), 0.008)
    p.done('scout', out, 0)


def kit(p, a, hull):
    """What an infantryman of the 1960s carries: a vest, a belt with pouches, a pack."""
    c, r = a.P[AT['chest']], a.R[AT['chest']]
    b, br = a.P[AT['pelvis']], a.R[AT['belly']]
    up = br @ np.array((0, 1.0, 0))
    p.add(D.belt(hull, b + up * 0.13, up, 0.026, 0.010), 0.004)
    for x, z in ((-0.13, -0.13), (0.13, -0.13), (-0.19, 0.02), (0.19, 0.02), (0.0, 0.16)):
        p.add([D.put(slab((0, 0, 0), (0.040, 0.052, 0.030), 0.014), br, b + up * 0.115 + br @ (x, 0, z))], 0.008)
    p.add([D.put(slab((0, 0, 0), (0.150, 0.190, 0.075), 0.035), r, c + r @ (0, 0.10, 0.185)), D.put(bone((-0.15, 0, 0), (0.15, 0, 0), 0.050, 0.050), r, c + r @ (0, 0.33, 0.17))], 0.015)
    for s in (-1, 1):
        p.add(D.tube([c + r @ (s * 0.09, 0.28, 0.12), c + r @ (s * 0.10, 0.31, 0.0), c + r @ (s * 0.10, 0.18, -0.135), c + r @ (s * 0.11, -0.06, -0.135)], 0.018), 0.008)


@figure
def soldier(out):
    """An infantryman on his feet, his rifle held across him, looking out."""
    a = Person(**{**MAN, 'age': 25})
    a.pose(pelvis=stand(a, 0.03), hips=(2, 0, 0), chest=(4, 8, 0), head=(-2, -26, 0), handR=dict(at=(0.14, 1.06, -0.27), elbow=(1, -0.5, 0.6), along=(-0.6, 0.3, -0.6), palm=(-0.4, 0.2, 0.7), curl=0.85),
           handL=dict(at=(-0.19, 1.24, -0.37), elbow=(-0.9, -0.8, 0.2), along=(0.2, 0.4, -0.8), palm=(0.4, 0.8, 0.2), curl=0.75), **feet(a, (-0.20, 0.12), (0.18, -0.10)))
    p = Piece((-0.65, -0.05, -0.65), (0.65, 2.02, 0.6))
    hull = p.person(a, (JACKET, BOOTS))
    kit(p, a, hull)
    p.add(D.rifle((0.33, 0.96, -0.20), (-0.50, 1.40, -0.47), (0.3, -1, 0), modern=True), 0.004)
    p.add(D.helmet(a), 0.004)
    p.done('soldier', out, 0)


@figure
def kneeling(out):
    """An infantryman down on one knee, his rifle at the ready."""
    a = Person(**{**MAN, 'age': 24})
    y = a.j['footL'][1]
    a.pose(pelvis=(0, 0.52, 0.04), hips=(6, 10, 0), chest=(10, 4, 0), head=(-8, -14, 0), handR=dict(at=(0.16, 0.86, -0.28), elbow=(1, -0.6, 0.5), along=(-0.5, 0.2, -0.8), palm=(-0.5, 0.2, 0.6), curl=0.85),
           handL=dict(at=(-0.10, 0.92, -0.56), elbow=(-0.6, -1, 0.2), along=(0.2, 0.3, -0.9), palm=(0.3, 0.9, 0.1), curl=0.75), footL=dict(at=(-0.17, y, -0.40), knee=(-0.2, 1, -0.6)), footR=dict(at=(0.15, 0.16, 0.42), knee=(0.2, -0.6, -1), pitch=62, toes=40))
    p = Piece((-0.60, -0.05, -1.05), (0.60, 1.55, 0.75))
    hull = p.person(a, (JACKET, BOOTS))
    kit(p, a, hull)
    p.add(D.rifle((0.22, 0.90, -0.08), (-0.14, 0.98, -0.98), (0, -1, 0), modern=True), 0.004)
    p.add(D.helmet(a), 0.004)
    p.done('kneeling', out, 0)


@figure
def resting(out):
    """An infantryman sitting back against his pack, hurt or spent, his helmet beside him."""
    a = Person(**{**MAN, 'age': 22})
    y = a.j['footL'][1]
    a.pose(pelvis=(0, 0.15, 0.20), hips=(-14, 0, 0), chest=(12, -8, 4), head=(22, 16, 0), handR=dict(at=(0.18, 0.54, -0.28), elbow=(1, -0.2, 0.6), along=(-0.2, -0.3, -0.9), palm=(0, -0.9, 0.2), curl=0.4),
           handL=dict(at=(-0.05, 0.42, -0.02), elbow=(-1, -0.2, 0.6), along=(0.9, -0.2, -0.2), palm=(0.1, -0.2, 0.9), curl=0.5), footL=dict(at=(-0.20, y, -0.70), knee=(-0.3, 1, 0)), footR=dict(at=(0.18, y, -0.34), knee=(0.1, 1, -0.2)))
    p = Piece((-0.70, -0.05, -1.0), (0.70, 1.15, 0.75))
    hull = p.person(a, (JACKET, BOOTS))
    kit(p, a, hull)
    p.add(D.hair(a), 0.008)
    p.add([D.rock((0, 0.16, 0.50), (0.42, 0.40, 0.22), 11), ball((-0.42, 0.05, 0.02), (0.13, 0.10, 0.15))], 0.02)
    p.done('resting', out, 0)


@figure
def torch(out):
    """A man with one arm raised high and a rolled paper in his hand."""
    a = Person(tall=1.8, age=35, muscle=0.66, weight=0.46, race={'african': 1.0})
    a.pose(pelvis=stand(a, 0.02), hips=(0, 0, -3), chest=(-6, -4, -4), head=(-12, 8, 0), handR=dict(at=(0.34, 2.00, -0.14), elbow=(1, 0, 0.3), along=(0.1, 0.95, -0.2), palm=(-0.5, 0, -0.8), curl=0.9),
           handL=dict(at=(-0.33, 0.98, -0.12), elbow=(-0.8, 0, 0.9), along=(-0.2, -0.8, -0.5), palm=(0.9, 0, 0), curl=0.6), **feet(a, (-0.18, 0.08), (0.15, -0.06)))
    p = Piece((-0.65, -0.05, -0.6), (0.65, 2.42, 0.5))
    hull = p.person(a, (SHIRT, BOOTS))
    p.add(D.belt(hull, (0, 1.06, 0), wide=0.022))
    p.add([bone((0.27, 2.06, -0.19), (0.45, 2.14, -0.19), 0.026, 0.026)], 0.004)
    p.add(D.hair(a), 0.006)
    p.done('torch', out, 0)


@figure
def guide(out):
    """A man in service dress and a cap, an arm held out to those beside him."""
    a = Person(tall=1.8, age=30, muscle=0.6, weight=0.44, race={'african': 0.5, 'caucasian': 0.5})
    a.pose(pelvis=stand(a), hips=(0, 0, 0), chest=(-2, 8, 0), head=(2, 24, 0), handR=dict(at=(0.52, 1.18, -0.18), elbow=(0.4, -1, 0.5), along=(0.8, 0, -0.5), palm=(0, 0.8, -0.4), curl=0.25),
           handL=dict(at=(-0.27, 0.86, -0.02), elbow=(-0.4, 0, 1), along=(0, -0.98, -0.1), palm=(1, 0, 0), curl=0.6), **feet(a, (-0.12, 0.05), (0.13, 0.0)))
    p = Piece((-0.60, -0.05, -0.55), (0.80, 2.0, 0.5))
    hull = p.person(a, (JACKET, BOOTS))
    p.add([D.skirt((0, 1.05, 0.0), (0, 0.76, 0.0), 0.180, 0.205, 5, 0.03, flat=0.78)], 0.02)
    p.add(D.belt(hull, (0, 1.07, 0), wide=0.022))
    p.add(lapels(a), 0.006)
    _, r = D.skull(a)
    p.add(D.on_head(a, [bone((0, 0.050, 0), (0, 0.082, 0), r[0] + 0.008, r[0] + 0.012, (1, 1, 1.2)), bone((0, 0.112, 0.0), (0, 0.118, 0.0), r[0] + 0.034, r[0] + 0.034, (1, 0.45, 1.12)), slab((0, 0.046, -r[2] - 0.030), (0.062, 0.006, 0.036), 0.005, (0.45, 0, 0))]), 0.006)
    p.add(D.hair(a), 0.006)
    p.done('guide', out, 0)


@figure
def eagle(out):
    """An eagle that has just come down, both wings raised."""
    p = Piece((-1.0, -0.12, -0.55), (1.0, 1.30, 0.60), 0.0085)
    m = p.m
    for s in D.tube([(0, 0.20, 0.10), (0, 0.34, 0.03), (0, 0.50, -0.05), (0, 0.64, -0.10)], (0.085, 0.130, 0.120, 0.070)):
        m.add(s, 0.03)
    p.add([ball((0, 0.70, -0.135), (0.055, 0.056, 0.070)), bone((0, 0.695, -0.19), (0, 0.675, -0.245), 0.024, 0.012), bone((0, 0.675, -0.245), (0, 0.645, -0.250), 0.012, 0.004)], 0.012)
    p.foci.append((np.array((0, 0.68, -0.17)), 0.13, 1.6))
    for s in (-1, 1):
        # Legs, then the long feathers from the shoulder and wrist.
        p.add([bone((s * 0.06, 0.26, 0.03), (s * 0.075, 0.12, -0.02), 0.058, 0.026), bone((s * 0.075, 0.12, -0.02), (s * 0.075, 0.02, -0.03), 0.018, 0.016)], 0.015)
        for t in (-0.5, 0, 0.5):
            p.add([bone((s * 0.075, 0.015, -0.03), (s * 0.075 + 0.05 * np.sin(t), 0.0, -0.10), 0.012, 0.007)], 0.004)
        sh, el, wr = np.array((s * 0.10, 0.55, -0.02)), np.array((s * 0.32, 0.66, 0.06)), np.array((s * 0.46, 0.90, 0.02))
        p.add(D.tube([sh, el, wr], (0.055, 0.045, 0.030)), 0.02)
        for i in range(8):
            t = i / 7
            a = np.radians(88 - 62 * t)
            root = wr * (1 - t) + el * t
            d = np.array((s * np.cos(a), np.sin(a) * (1 - 0.25 * t), 0.10 + 0.10 * t))
            tip = root + D.unit(d) * (0.46 - 0.12 * t)
            p.add([bone(root, root * 0.35 + tip * 0.65, 0.030, 0.036, (1, 1, 0.38)), bone(root * 0.35 + tip * 0.65, tip, 0.036, 0.010, (1, 1, 0.38))], 0.006)
        for i in range(6):
            t = i / 5
            root = el * (1 - t) + sh * t
            tip = root + np.array((s * (0.20 - 0.14 * t), -0.24 - 0.04 * t, 0.16))
            p.add([bone(root, tip, 0.036, 0.020, (1, 1, 0.45))], 0.012)
    for i in range(5):
        x = (i - 2) * 0.045
        p.add([bone((x * 0.5, 0.20, 0.13), (x * 1.9, 0.02, 0.36), 0.030, 0.022, (1, 0.5, 1))], 0.01)
    p.add([ball((0, -0.03, -0.02), (0.17, 0.07, 0.17))], 0.01)
    p.done('eagle', out, -0.05)


if __name__ == '__main__':
    *names, out = sys.argv[1:]
    failed = []
    for k in names or ALL:
        t = time.time()
        try:
            ALL[k](out)
        except Exception:
            traceback.print_exc()
            failed.append(k)
            continue
        print('MADE', k, round(time.time() - t, 1), 's', flush=True)
    if failed:
        sys.exit('Not made: ' + ' '.join(failed))
