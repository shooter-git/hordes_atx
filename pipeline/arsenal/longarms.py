"""Rifles and shotguns. Fictional designs: outer skins only.

The left glove holds a box 49 mm across: about (0, 17) at z -300 under a
barrel, or about (0, 1) at z -383 round a pump (src/fit.ts).
"""
from math import pi, sin, cos, tau

from kit import *
from sidearms import (guard, looking, trigger, pins, cartridge, round_tip, ink, coal, blued, slate, silver, black, rubber, olive, sand, walnut,
                      dark_walnut, brass, copper, cream)


def stock(rows, c=walnut, k=.76, pad=rubber, plate_=None):
    """A shaped butt: a loft along z of (z, y, half width, half height)."""
    s = oval(c, 'wood', rows, k, 48)
    z, y, w, h = rows[-1]
    if plate_:
        oval(plate_, 'steel', [(z - .2, y, w + .2, h + .2), (z + 3.4, y, w + .2, h + .2), (z + 4.4, y, w - .8, h - 1)], k, 48)
    else:
        oval(0x0e0b09, 'polymer', [(z - .4, y, w + .3, h + .3), (z + 2, y, w + .3, h + .3)], k, 48)
        oval(pad, 'rubber', [(z + 2, y, w + .1, h + .1), (z + 3, y, w + .7, h + .7), (z + 17, y, w + .7, h + .7), (z + 21, y, w - 1.4, h - 2), (z + 21.6, y, w - 4, h - 6)], k, 48)
        if not low():
            for j in range(4):
                oval(0x080808, 'rubber', [(z + 5 + j * 3.1, y, w + .9, h + .9), (z + 6.2 + j * 3.1, y, w + .9, h + .9)], k, 40)
    return s


def tang(c):
    """The strap that runs from a receiver down over the wrist: with the eye on
    the sights it is the last of the gun in view."""
    plate(c, 'steel', [(6, 43.6), (12, 40.8), (22, 32.8), (31, 28.4), (40, 26.8), (40, 24), (24, 24), (6, 38)], -5.4, 5.4, 1.2, segments=2)
    screw(slate, 0, 27.6, 34.6, 2.6, 'y')


def swivel(y, z, up=False):
    """A sling loop under the stock or barrel."""
    if low():
        return
    d = 1 if up else -1
    lathe(slate, 'steel', [(-3, 2.2), (0, 2.4), (2.4, 4.2), (4, 4.4)] if d < 0 else [(-4, 4.4), (-2.4, 4.2), (0, 2.4), (3, 2.2)], 'y', 18, y=y, z=z)
    sweep(slate, 'steel', curve([(0, y + d * 1, z), (9, y + d * 4, z), (12, y + d * 9, z), (9, y + d * 13.4, z), (-9, y + d * 13.4, z), (-12, y + d * 9, z), (-9, y + d * 4, z)], 4, True), 1.25, 10, True)


def rail(z0, z1, y, step=10, c=ink, base=5):
    """A cross-slotted sight rail whose top stands at y."""
    body = plate(c, 'steel', [(-7.6, y - 6 - base), (7.6, y - 6 - base), (7.6, y - 5.4), (10.5, y - 2.7), (8.2, y), (-8.2, y), (-10.5, y - 2.7), (-7.6, y - 5.4)], z0, z1, .3, 'z')
    if low():
        return
    n = int((z1 - z0 - 4) / step)
    first = (z0 + z1) / 2 - (n - 1) * step / 2
    body.cut(*[cutter(block, 0, y, first + i * step, 30, 6, 5.2, 0) for i in range(n)])


def slots(body, spans, y, x, tall=7, sides=(-1, 1)):
    """Long round-ended openings through the sides: (from z, to z)."""
    if not low():
        body.cut(*[cutter(plate, [((a + b) / 2 + u, y + v) for u, v in rounded(abs(b - a), tall, tall / 2 - .05, 6)], *sorted((s * (x - 6), s * (x + 12))), 0)
                   for a, b in spans for s in sides])


def rifle():
    """A light military-pattern carbine: olive receivers, black furniture."""
    c, f = 0x4b5342, 'enamel'
    bore_y, top = 28, 54
    mark('muzzle', 0, bore_y, -545)
    mark('eject', 13, 29, -112)
    mark('chamber', 0, bore_y, -150)
    mark('support', 0, -7, -300)
    looking(90, 22, 90, -400.6)
    grip(0x1e2022, 'polymer', 0x191b1c, 'stipple')
    guard([(-82, -14), (-88, -20), (-88, -30), (-80, -36), (-56, -36), (-40, -35.4), (-32, -31), (-27, -27)], coal, 'steel', 4.4, 1.8)
    trigger(-52, -6, 25)
    # Lower receiver: trigger housing and a flared well.
    lower = plate(c, f, [(62, 14), (62, -4), (54, -10), (36, -13), (22, -17), (-18, -26), (-28, -33), (-32, -16), (-84, -16), (-92, -22), (-160, -26), (-168, -8), (-168, 14)],
                  -11.6, 11.6, 1.6, segments=3)
    plate(c, f, [(-88, 9), (-88, -12), (-92, -30), (-94, -40), (-98, -43), (-160, -46), (-165, -42), (-164, -26), (-168, -4), (-168, 9)], -14.6, 14.6, 1.8, segments=3)
    upper = plate(c, f, [(62, 13), (62, 40), (56, 45), (-168, 45), (-170, 42), (-170, 13)], -12.8, 12.8, 3.4, segments=3)
    if not low():
        upper.cut(cutter(plate, [(-120 + a, 28 + b) for a, b in rounded(62, 16, 2.4, 5)], 4, 22, 0))
        upper.bevel, upper.limit = .8, .6
        # The dust cover hangs open; behind the port, the brass deflector.
        plate(coal, 'steel', [(-151, 17), (-89, 17), (-89, 2), (-94, 1), (-146, 1), (-151, 2)], 13.6, 15, .4, segments=2)
        for z in (-140, -100):
            lathe(coal, 'steel', [(z - 6, 1.7), (z + 6, 1.7)], 'z', 14, x=13.6, y=18)
        plate(c, f, [(-86, 18), (-86, 39), (-78, 36), (-68, 26), (-66, 18)], 11, 20.5, 2.6, segments=3)
        # Forward assist.
        with at(12, 32, -44, ry=.5):
            lathe(c, f, [(-6, 6.6), (12, 6.6)], 'z', 24, bevel=.6)
            lathe(coal, 'knurl', [(12, 5.6), (18, 5.6), (19, 4.6)], 'z', 28)
        # Raised magazine well panel, fence and selector.
        both(c, f, [(-158, -34), (-104, -32), (-100, -8), (-160, -8)], 14.4, .9, .5)
        for s in (-1, 1):
            lathe(coal, 'steel', [(11, 6.6), (13.2, 6.6), (14, 5.8)] if s > 0 else [(-11, 6.6), (-13.2, 6.6), (-14, 5.8)], 'x', 28, y=-3, z=20)
            with at(s * 14, -3, 20, rx=s * 0 + .1):
                plate(coal, 'steel', [(-3, -3.6), (-3, 3.6), (13, 2.4), (16, 0), (13, -2.4)], *sorted((0, s * 2.4)), .6, segments=2)
            for k, col in enumerate((0xd8d2bd, 0xc23a26)):
                a = 1.2 + k * 1.3
                block(col, 'paint', s * 11.75, -3 + 11 * sin(a), 20 - 11 * cos(a), .3, 1.4, 3, 0, rx=a)
        plate(coal, 'steel', [(-96, 6), (-84, 9), (-80, 2), (-85, -9), (-96, -10), (-92, -2)], -14.4, -11.4, .7, segments=2)
        lathe(coal, 'steel', [(11.6, 4.4), (15.4, 4.4), (16, 3.6)], 'x', 24, y=-6, z=-82)
        stamp(0x9aa08c, 'PECAN ST ARMS', -15.35, -17, -130, 3, -1, 'paint')
        stamp(0x9aa08c, 'AUSTIN TEX', -15.35, -22.4, -130, 2.1, -1, 'paint')
        stamp(0x9aa08c, '5.56 MM', 15.35, -20, -130, 2.6, 1, 'paint')
    pins([(52, 5, 3.3), (-90, 4, 3.3), (-10, -8, 2.2), (-52, -5, 2.2)], 11.8, 0x2b2e31)
    # Buffer tube, castle nut, and an adjustable stock.
    lathe(coal, 'steel', [(60, 16), (64, 16), (64.5, 14.6), (250, 14.6)], 'z', 36, y=bore_y)
    lathe(ink, 'steel', [(66, 17), (67, 18.4), (73, 18.4), (74, 17)], 'z', 32, y=bore_y, shape=lambda a, u: 1 - .07 * (cos(8 * a) > .6), limit=2)
    k_ = 0x1f2123
    butt = plate(k_, 'polymer', [(112, 45), (122, 48), (252, 48), (262, 44), (268, 30), (268, -74), (262, -82), (246, -82), (232, -72), (206, -22), (180, 4), (128, 8), (112, 10)],
                 -16, 16, 4, segments=4)
    if not low():
        butt.cut(cutter(plate, [(196, 2), (214, -8), (238, -52), (250, -60), (254, -50), (254, 6), (248, 10), (202, 10)], -30, 30, 0))
        butt.bevel = 2.4
        both(k_, 'polymer', [(124, 30), (130, 41), (246, 41), (256, 34), (256, 22), (236, 17), (134, 17)], 15.4, 3.4, 1.8, 3)
        plate(k_, 'polymer', [(130, 10), (176, 6), (168, -4), (140, -4)], -7, 7, 1.6, segments=2)
        for j in range(9):
            plate(0x131415, 'rubber', [(267, 38 - j * 13.4), (274, 37 - j * 13.4), (274, 27 - j * 13.4), (267, 26 - j * 13.4)], -15, 15, 1.2, segments=2)
        pins([(244, -68, 4)], 16, slate)
    else:
        plate(0x131415, 'rubber', [(267, 38), (274, 37), (274, -80), (267, -82)], -15, 15, 1)
    # Free-floating handguard, slotted, under one long rail.
    n = 8
    ring_ = [(24.2 * cos(a), 19 + 27.4 * sin(a)) for a in ((j + .5) * tau / n for j in range(n))]
    body = solid(c, f, [[(x * u, 20 + (y - 20) * u, z) for x, y in ring_] for z, u in ((-422, .93), (-418, 1), (-174, 1), (-171, .95))], 3, 3)
    if not low():
        spans = [(-408 + i * 40, -378 + i * 40) for i in range(6)]
        slots(body, spans, 19, 22, 7.5)
        body.cut(cutter(rod, -425, bore_y, 14, 30, 0, 32, 0))
        body.bevel, body.limit = 1, .6
        lathe(0x1a1b1d, 'steel', [(-420, 9), (-172, 10)], 'z', 24, y=bore_y)
        for s in (-1, 1):
            for z in (-184, -196):
                screw(slate, s * 22.4, 19, z, 2.2, 'x', s, turn=z)
    rail(-420, 58, top)
    # Barrel, gas block and a slotted flash hider.
    lathe(blued, 'steel', [(-516, 7.6), (-505, 8.8), (-400, 9.4)], 'z', 32, y=bore_y)
    lathe(ink, 'steel', [(-503, 10.6), (-497, 10.6)], 'z', 6, y=bore_y, exact=True, bevel=.6)
    brake = lathe(ink, 'steel', [(-545, 7), (-545.6, 9), (-544, 10.8), (-508, 10.8), (-506, 10)], 'z', 40, y=bore_y, bevel=.3)
    if not low():
        brake.cut(*[turned(k * tau / 6 + .3, bore_y) for k in range(6)])
        brake.cut(cutter(rod, -545, bore_y, 6.2, 60, 0, 28, 0))
        lathe(0x060606, 'rubber', [(-509, 6.1), (-508, 6.1)], 'z', 24, y=bore_y, exact=True)
    # Folding sights: an aperture behind, a winged post in front.
    for z in (22, -400):
        block(ink, 'steel', 0, 57, z, 22, 7.5, 21, 1, 2)
        lathe(slate, 'steel', [(-13.4, 3.2), (-12.6, 4), (12.6, 4), (13.4, 3.2)], 'x', 20, y=57, z=z - 5)
    # The rear one is a thin wide ring on a slim stem: little of it is in the way.
    plate(ink, 'steel', [(-7, 60), (7, 60), (3.2, 67), (2.4, 80.6), (-2.4, 80.6), (-3.2, 67)], 20.6, 23.4, .5, 'z', segments=2)
    n = 18 if low() else 48
    solid(ink, 'steel', [[(r * cos(a), 90 + r * sin(a), z) for a in ((j + .5) * tau / n for j in range(n))]
                         for z, r in ((20.8, 10.1), (23.2, 10.1), (23.6, 9.4), (23.2, 8.8), (20.8, 8.8), (20.4, 9.4))], closed=True, limit=.6)
    plate(ink, 'steel', [(-9.6, 60), (9.6, 60), (9.8, 76), (10.6, 92), (9.4, 94), (8.2, 90), (6.6, 79), (3, 76), (-3, 76), (-6.6, 79), (-8.2, 90), (-9.4, 94), (-10.6, 92), (-9.8, 76)], -402.2, -399, .4, 'z', segments=2)
    if not low():
        lathe(coal, 'knurl', [(7.6, 3.8), (11.4, 3.8)], 'x', 24, y=64, z=21)
    lathe(ink, 'steel', [(74, 1.9), (80, 1.45), (90, 1.45)], 'y', 14, x=0, z=-400.6)
    lathe(0xf2efe2, 'paint', [(88.2, 1.5), (89.9, 1.5), (90, 1.3), (90.02, .2)], 'y', 14, x=0, z=-400.6)
    with layer('motion'):
        # The carrier behind the port.
        lathe(0x8c9195, 'ground', [(-156, 8.4), (-84, 8.4)], 'z', 32, x=2, y=bore_y, bevel=.5)
        if not low():
            for k in range(5):
                block(0x1c1e20, 'steel', 10.2, 26, -96 - k * 3, 1, 5, 1.3, .2)
            block(0x5d6266, 'ground', 9.2, 31.6, -134, 3, 3, 20, .5)
    mark('handle', 0, 47, 66, (0, 0, 1))
    with layer('handle'):
        plate(coal, 'steel', [(-24, 56), (24, 56), (25, 61), (20, 67), (8, 69), (-8, 69), (-20, 67), (-25, 61)], 38.6, 44, 1.4, 'y', segments=3)
        if not low():
            for s in (-1, 1):
                for k in range(4):
                    block(ink, 'steel', s * (13 + k * 2.4), 44.1, 62, .9, .6, 7, .15)
    mark('mag', 0, -20, -128, (0, -1, -.1))
    with layer('load'):
        curved_magazine()


def turned(a, y):
    """A slot along a barrel at an angle round it, for a flash hider."""
    with at(0, y, 0, rz=a):
        return cutter(plate, [(-527 + u, v) for u, v in rounded(26, 3.8, 1.8, 5)], 4, 20, 0)


def curved_magazine(c=0x303437, f='steel'):
    """A thirty-round box, gently curved, ribbed, with its top round showing."""
    spine = [(6 - 168 * k / 9, -128 - 20 * (k / 9) ** 2.2, .30 * (k / 9) ** 1.2) for k in range(10)]
    outline = [(-31, -7), (-28, -11), (26, -11), (30, -8), (30, 8), (26, 11), (-28, 11), (-31, 7)]
    solid(c, f, [[(x, y - d * sin(a), z + d * cos(a)) for d, x in outline] for y, z, a in spine], .9, 2, limit=.5)
    if not low():
        for s in (-1, 1):
            for off in (-17, -1, 15):
                sweep(c, f, curve([(11 * s, y - off * sin(a), z + off * cos(a)) for y, z, a in spine[3:9]], 3), (.9, 3), up=(s, 0, 0), section=rounded(2, 2, .8, 4))
    y, z, a = spine[-1]
    with at(0, y - 2, z, rx=a):
        plate(ink, 'polymer', [(-34, 3), (33, 3), (35, 0), (35, -8), (30, -11), (-34, -11), (-37, -7), (-37, 0)], -13.6, 13.6, 1.8, segments=3)
        if not low():
            for k in range(4):
                block(0x101112, 'polymer', 0, -11, -24 + k * 15, 20, .8, 6, .3)
    with at(0, 9, -106, rx=.06):
        cartridge(0, 0, 4.8, 42, -2.6, nose=14)
        cartridge(0, -7.4, 4.8, 42, 2.6, nose=14)


def optic(y=72):
    """A variable telescopic sight in two split rings."""
    n = 56
    lathe(ink, 'steel', [(-268, 25), (-267, 27.6), (-262, 28.4), (-216, 28.4), (-208, 26.6), (-184, 17), (-176, 15.2), (-28, 15.2), (-18, 17), (-6, 20.6), (0, 21.4), (52, 21.4), (56, 20)],
          'z', n, y=y, bevel=.3)
    if low():
        lathe(0x315466, 'lens', [(56.2, 18.4), (56.4, 18)], 'z', 24, y=y)
        lathe(0x3c2a4c, 'lens', [(-268.4, 22), (-268.2, 24)], 'z', 24, y=y)
        return
    ring_ = lambda a, u: 1 + .03 * (cos(36 * a) > 0)
    lathe(rubber, 'rubber', [(4, 21.6), (5, 23), (26, 23), (27, 21.6)], 'z', 144, y=y, shape=ring_, exact=True, limit=2)
    block(rubber, 'rubber', 0, y + 23.6, 15.5, 4, 3, 17, 1, 2)
    for z, r in ((-262, 29), (-222, 29), (-1, 22), (32, 22), (40, 22)):
        lathe(coal, 'steel', [(z - 1.4, r - .8), (z - .8, r), (z + .8, r), (z + 1.4, r - .8)], 'z', n, y=y)
    # Eyepiece: a soft cup round a recessed, coated glass.
    lathe(rubber, 'rubber', [(48, 21.6), (50, 23.4), (66, 24.2), (68, 23.4), (68.4, 21), (66, 19), (57, 18.4)], 'z', n, y=y, bevel=.4)
    lathe(0x26343c, 'lens', [(56, 19), (57.6, 15.5), (58.6, 9), (59, .2)], 'z', n, y=y, smooth=1.4)
    lathe(0x3c2a4c, 'lens', [(-266.4, .2), (-266, 10), (-264.8, 19), (-263.6, 25)], 'z', n, y=y, smooth=1.4)
    lathe(0x050505, 'polymer', [(-267.6, 26), (-263, 24.6), (-262.6, 25.6)], 'z', n, y=y)
    # Windage and elevation caps, a side focus.
    block(ink, 'steel', 0, y, -102, 36, 36, 36, 6, 4)
    for axis, u in (('y', y), ('x', 0)):
        turn = lambda a, u_: 1 - .035 * (22.5 < u_ < 35 and cos(24 * a) > 0)
        p = [(17, 11), (20, 11), (21, 13.4), (34, 13.4), (35.6, 12.4), (36, 9)]
        lathe(coal, 'steel', p, axis, 96, y=y if axis == 'x' else y, z=-102, shape=turn, exact=True, limit=2)
        if axis == 'y':
            for k in range(20):
                a = k * tau / 20
                block(cream, 'paint', 13.45 * sin(a), y + 23, -102 + 13.45 * cos(a), .35, 2.6 if k % 5 == 0 else 1.5, .3, 0, ry=a)
    lathe(coal, 'knurl', [(-32, 10), (-31, 12), (-20, 12), (-19, 11)], 'x', 40, y=y, z=-102)
    stamp(cream, '3-7X50', -21.6, y + 2, 42, 2.4, -1, 'paint')
    for z in (-152, -52):
        # Clamped rings on cross-bolted bases.
        lathe(coal, 'steel', [(z - 8.4, 15.4), (z - 7.8, 19), (z + 7.8, 19), (z + 8.4, 15.4)], 'z', n, y=y)
        for s in (-1, 1):
            block(coal, 'steel', s * 20, y, z, 7, 9, 16, 1, 2)
            for d in (-4.4, 4.4):
                lathe(slate, 'steel', [(y + 4, 2.2), (y + 5.6, 2.2), (y + 6, 1.7)], 'y', 16, x=s * 20.4, z=z + d)
                pin(0x080808, 'rubber', s * 20.4, y + 6, z + d, 1.1, .3, 'y', 6)
        plate(coal, 'steel', [(-12, 50), (12, 50), (11, y - 12), (-11, y - 12)], z - 9, z + 9, 1.4, 'z', segments=2)
        lathe(slate, 'steel', [(12, 4.4), (17, 4.4), (17.6, 3.6)], 'x', 6, y=51, z=z, exact=True, bevel=.4)


def scoped_rifle():
    """A bolt-action marksman's rifle in a sand-coloured chassis."""
    c, f = 0x9a8a6e, 'enamel'
    bore_y = 28
    mark('muzzle', 0, bore_y, -668)
    mark('eject', 12, 34, -88)
    mark('chamber', 0, bore_y, -130)
    mark('support', 0, -7, -300)
    mark('sight', 0, 72, 60, (0, 0, -1))
    grip(0x24241f, 'polymer', 0x1d1d1a, 'stipple')
    guard([(-82, -14), (-88, -20), (-88, -30), (-80, -36), (-56, -36), (-40, -35.4), (-32, -31), (-27, -27)], coal, 'steel', 4.6, 1.8)
    trigger(-52, -6, 24, 0x6c7074)
    body = plate(c, f, [(66, 20), (66, 0), (56, -8), (36, -12), (22, -17), (-18, -26), (-28, -33), (-33, -16), (-88, -16), (-94, -22), (-168, -20), (-186, -8), (-196, 2), (-196, 20)],
                 -16.4, 16.4, 2.6, segments=3)
    # Butt with a cheek piece that slides on two posts.
    butt = plate(c, f, [(58, 21), (92, 24), (262, 24), (286, 22), (300, 16), (302, -72), (296, -82), (274, -82), (258, -72), (214, -34), (150, -12), (96, -8), (58, -7)], -15, 15, 4, segments=4)
    if not low():
        butt.cut(cutter(plate, [(150, 3), (214, -16), (262, -54), (276, -56), (278, -46), (276, 4), (268, 10), (156, 10)], -40, 40, 0))
        butt.bevel, butt.limit = 2.4, .5
        for z in (150, 222):
            lathe(slate, 'ground', [(20, 3.4), (42, 3.4)], 'y', 18, z=z)
        lathe(coal, 'knurl', [(14, 6), (15, 7.4), (22, 7.4), (23, 6.4)], 'x', 32, y=17, z=186)
        for j in range(5):
            plate(0x161616, 'rubber', [(302 + j * 3.4, 19 - j * .4), (304.6 + j * 3.4, 19.6 - j * .4), (304.6 + j * 3.4, -80 + j * .3), (302 + j * 3.4, -79.6 + j * .3)], -15 + .2 * j, 15 - .2 * j, .9, segments=2)
        plate(coal, 'steel', [(299, 18), (303, 18), (303, -79), (299, -79)], -15.6, 15.6, .6)
    else:
        plate(0x161616, 'rubber', [(301, 18), (318, 17), (318, -78), (301, -80)], -15, 15, 1)
    oval(0x23231f, 'polymer', [(122, 41, 11, 7), (126, 41.6, 14.4, 9.6), (140, 42, 15.6, 10.6), (232, 42, 15.6, 10.6), (246, 41.4, 14.4, 9.4), (250, 41, 11, 7)], .6, 36)
    # Round action over the chassis, an open port on the right.
    action = lathe(0x34383b, 'steel', [(-196, 14.4), (-195, 16), (44, 16), (50, 14.6), (53, 11)], 'z', 56, y=bore_y, bevel=.5)
    if not low():
        action.cut(cutter(plate, [(-88 + a, 37 + b) for a, b in rounded(76, 22, 3, 5)], 2, 30, 0))
        action.bevel, action.limit = .5, .6
        both(c, f, [(-180, 8), (-104, 8), (-98, -2), (-104, -12), (-172, -12), (-182, -2)], 16, 1, .5)
        both(c, f, [(-20, 8), (40, 8), (48, 2), (40, -4), (0, -8), (-20, -6)], 16, 1, .5)
        for z, y in ((-188, 12), (-66, -4), (54, 8)):
            screws(slate, z, y, 16.4, 2.8, turn=z)
        # Magazine catch, safety with its red mark.
        plate(coal, 'steel', [(-88, -14), (-80, -14), (-78, -28), (-84, -32), (-88, -30)], -5, 5, .8, segments=2)
        plate(coal, 'steel', [(44, 36), (56, 34), (58, 39), (46, 42)], 11, 14.6, .7, segments=2)
        lathe(0xc23a26, 'paint', [(16, 1.2), (16.25, 1.1)], 'x', 12, y=30, z=38, exact=True)
        stamp(0xc9bd9f, 'PECAN ST ARMS', -17.05, 0, -140, 3.2, -1, 'paint')
        stamp(0xc9bd9f, '.308 WIN', 17.05, 0, -140, 3, 1, 'paint')
    rail(-196, 40, 50, base=1)
    # Fore-end: flat sided, slotted, open along the top round the barrel.
    fore = plate(c, f, [(-18, -7), (18, -7), (22.4, -1), (22.4, 26), (19, 32), (-19, 32), (-22.4, 26), (-22.4, -1)], -448, -192, 2.4, 'z', segments=3)
    if not low():
        fore.cut(cutter(rod, -320, bore_y + 4, 15.4, 300, 0, 36, 0), cutter(block, 0, 40, -320, 30, 16, 300, 0))
        slots(fore, [(-438 + i * 46, -406 + i * 46) for i in range(5)], 11, 22.4, 8)
        fore.bevel, fore.limit = 1, .6
        swivel(-7, -432)
    lathe(blued, 'steel', [(-606, 9.6), (-604, 10.4), (-460, 11.6), (-230, 13.4), (-196, 14)], 'z', 56, y=bore_y + 0, bevel=.3,
          shape=lambda a, u: 1 - (.14 * max(0, cos(6 * a)) ** 3 if -606 < u < -455 else 0), limit=2)
    brake = plate(ink, 'steel', [(-12, bore_y - 9), (-9, bore_y - 12), (9, bore_y - 12), (12, bore_y - 9), (12, bore_y + 9), (9, bore_y + 12), (-9, bore_y + 12), (-12, bore_y + 9)], -668, -602, 1.4, 'z', segments=2)
    if not low():
        brake.cut(*[cutter(plate, [(z, bore_y - 7.4), (z + 9, bore_y - 7.4), (z + 5, bore_y + 7.4), (z - 4, bore_y + 7.4)], -30, 30, 0) for z in (-658, -640, -622)],
                  cutter(rod, -668, bore_y, 5.6, 150, 0, 28, 0))
        brake.bevel = .5
    bore(ink, -668.4, bore_y, 4.6, 2.4, n=32)
    optic()
    mark('bolt', 0, bore_y, -20, (0, 0, 1))
    mark('handle', 46, -2, 30)
    with layer('bolt'):
        lathe(0x9ea3a6, 'ground', [(-128, 9.4), (-127, 10.4), (18, 10.4), (20, 11.6), (60, 11.6), (63, 10), (64, 6)], 'z', 40, y=bore_y, bevel=.4)
        sweep(0x9ea3a6, 'ground', curve([(9, bore_y - 2, 28), (22, 20, 28), (34, 11, 29), (43, 1.6, 30)], 6), [4.6 - .05 * k for k in range(19)], 20)
        lathe(ink, 'knurl', [(-9, 5), (-8, 7), (-3, 9.4), (4, 9.4), (8, 7), (10, 3)], 'x', 32, x=46, y=-1.6, z=30, smooth=1)
    mark('mag', 0, -30, -132, (0, -1, 0))
    with layer('load'):
        plate(0x2c2f31, 'steel', [(-166, 4), (-98, 4), (-98, -66), (-166, -60)], -11.6, 11.6, 1.6, segments=3)
        plate(ink, 'polymer', [(-169, -58), (-95, -65), (-94, -75), (-169, -70)], -13.4, 13.4, 2, segments=3)
        if not low():
            for z in (-154, -132, -110):
                both(0x2c2f31, 'steel', [(z - 3, -22), (z + 3, -22), (z + 3, -56), (z - 3, -55.5)], 11.4, .8, .5, 2)
        cartridge(-102, 9, 5.6, 48, 0, nose=16)


def shell(z, y, x=0, c=0xa3281d, r=10):
    """One plastic cartridge along z, its brass head at z."""
    lathe(c, 'polymer', [(z - 62, 3), (z - 61, 7), (z - 58.4, 9.4), (z - 56, r), (z - 12, r + .1)], 'z', 32, y=y, x=x)
    lathe(brass, 'brass', [(z - 14, r + .2), (z - 2.4, r + .3), (z - 2.2, r + 1.4), (z - .3, r + 1.4), (z, r + 1)], 'z', 32, y=y, x=x)
    if not low():
        lathe(0xc9a565, 'brass', [(z - .1, 3), (z + .2, 2.7)], 'z', 18, x=x, y=y, exact=True)
        lathe(0x1b1408, 'rubber', [(z - .1, 3.6), (z + .1, 3.4)], 'z', 18, x=x, y=y, exact=True)
        for k in range(6):
            a = k * tau / 6
            block(0x5e150e, 'polymer', x + 4.4 * cos(a), y + 4.4 * sin(a), z - 61.6, 5, .5, .5, 0, rz=a)


walnut_rows = [(6, 6, 15, 20), (18, 6, 16.4, 21), (34, 5, 17, 20.6), (56, 2, 16.8, 19.4), (84, -2, 16.8, 19.4), (112, -5, 18, 22.4), (150, -11, 20, 30), (206, -20, 21.6, 41), (262, -29, 22, 51), (316, -37, 22, 60)]


def shotgun():
    """A pump-action twelve-bore: blued steel and oiled walnut."""
    bore_y, tube_y = 32, 2
    c = 0x2f353c
    mark('muzzle', 0, bore_y, -590)
    mark('eject', 16, 30, -104)
    mark('chamber', 0, -14, -110)
    mark('support', 0, -23, -383)
    # Seen from a little above, so that the rib runs away to its bead.
    looking(75, -6, 53.4, -580)
    grip(walnut, 'wood', walnut, 'chequer', brass)
    stock(walnut_rows)
    tang(c)
    guard([(-82, -15), (-89, -21), (-89, -30), (-81, -36), (-56, -36), (-40, -35.4), (-32, -31), (-27, -27)], c, 'steel', 4.6, 1.9)
    trigger(-52, -7, 24)
    receiver = plate(c, 'steel', [(26, 20), (24, 2), (18, -14), (-18, -25), (-28, -32), (-32, -16), (-86, -17), (-94, -20), (-184, -20), (-190, -14), (-190, 38), (-184, 46), (-8, 46), (12, 40), (22, 32)],
                     -15.6, 15.6, 2.6, segments=4)
    if not low():
        receiver.cut(cutter(plate, [(-112 + a, 31 + b) for a, b in rounded(78, 19, 4, 6)], 6, 26, 0))
        receiver.bevel, receiver.limit = 1.2, .6
        # Loading gate below; the safety across the guard; pins and roll marks.
        plate(0x43484d, 'steel', [(-180, -20.6), (-112, -20.6), (-108, -19), (-180, -19)], -10, 10, .5)
        lathe(coal, 'steel', [(-17.4, 3.6), (-16.4, 4.2), (16.4, 4.2), (17.4, 3.6)], 'x', 24, y=-10, z=-78)
        lathe(0xc23a26, 'paint', [(-16.6, 4.4), (-16.2, 4.4)], 'x', 24, y=-10, z=-78, exact=True)
        both(c, 'steel', [(-70, -10), (-70, 34), (4, 34), (14, 22), (14, 2), (0, -10)], 15.3, .7, .5, 2)
        stamp(0x8b9094, 'PECAN ST ARMS', -15.75, 24, -130, 4, -1, 'ground')
        stamp(0x8b9094, 'AUSTIN TEX', -15.75, 17, -130, 2.6, -1, 'ground')
        stamp(0x8b9094, '12 GA', 15.75, 4, -130, 3.4, 1, 'ground')
    pins([(-18, -8, 2.8), (-54, -6, 2.8), (4, 8, 3.2)], 15.9)
    lathe(blued, 'steel', [(-588, 10.8), (-587, 11.4), (-230, 12.4), (-190, 14.4), (-184, 14.6)], 'z', 48, y=bore_y, bevel=.3)
    bore(blued, -590, bore_y, 9.2, 2, n=40)
    lathe(blued, 'steel', [(-548, 11.6), (-190, 11.6)], 'z', 40, y=tube_y)
    lathe(0x3c4248, 'knurl', [(-566, 8), (-564, 11.4), (-552, 12.8), (-548, 12.8), (-546, 11.6)], 'z', 44, y=tube_y, bevel=.4)
    # Barrel band, ventilated rib, brass bead.
    plate(blued, 'steel', [(-7, tube_y - 14), (7, tube_y - 14), (13.4, tube_y - 5), (13.4, tube_y + 6), (8, 17), (13, 26), (13, 36), (7, 44.4), (-7, 44.4), (-13, 36), (-13, 26), (-8, 17), (-13.4, tube_y + 6), (-13.4, tube_y - 5)],
          -534, -520, 1.4, 'z', segments=2)
    rib = plate(blued, 'steel', [(-586, 42), (-586, 49.6), (-190, 50), (-190, 42)], -3.8, 3.8, .4, segments=2)
    if not low():
        rib.cut(*[cutter(plate, [(-568 + k * 27 + a, 45.4 + b) for a, b in rounded(19, 3.4, 1.6, 4)], -9, 9, 0) for k in range(14)])
        for k in range(100):
            block(0x15181b, 'steel', 0, 49.82 + .001 * k, -580 + k * 3.9, 5.6, .3, 1.7, 0)
        swivel(tube_y - 14, -527)
    plate(c, 'steel', [(-191, 45), (-4, 45), (-6, 50), (-191, 50)], -3.8, 3.8, .5, segments=2)
    lathe(brass, 'brass', [(-2, 1.4), (.4, 2.3), (2.2, 2.1), (3.3, 1.1), (3.6, .1)], 'y', 20, y=49.8, z=-580, smooth=1.2)
    with layer('motion'):
        # The breech block, bright in the port.
        plate(0x9ea3a6, 'ground', [(-150, 22), (-74, 22), (-74, 40.4), (-150, 40.4)], -8, 12.6, 1.4, segments=2)
        if not low():
            plate(0x5c6165, 'steel', [(-146, 28), (-118, 28), (-116, 31), (-118, 34), (-146, 34)], 12.4, 13.3, .3)
    mark('pump', 0, tube_y, -372, (0, 0, 1))
    with layer('pump'):
        body = oval(walnut, 'wood', [(-458, tube_y, 18, 19), (-455, tube_y, 21.6, 22), (-448, tube_y - .6, 23.4, 23.6), (-318, tube_y - .6, 23.4, 23.6), (-300, tube_y, 21.6, 21.8), (-296, tube_y, 18, 18.6)], .8, 56)
        body.spine = None
        if not low():
            for k in range(13):
                z = -444 + k * 9.6
                oval(dark_walnut, 'wood', [(z, tube_y - .6, 23.3, 23.5), (z + 1.1, tube_y - .6, 24.2, 24.4), (z + 4.4, tube_y - .6, 24.2, 24.4), (z + 5.5, tube_y - .6, 23.3, 23.5)], .8, 48).spine = None
            for s in (-1, 1):
                block(0x5c6165, 'ground', s * 10.6, tube_y + 9, -246, 1.8, 6, 112, .4)
    with layer('load'):
        shell(-104, -4)


def scroll(c, x, y, z, turns, grow, f='cast'):
    """A shallow engraved curl on a flat side plate."""
    if low():
        return
    pts = [(x, y + (2.4 + grow * t) * sin(turns * t), z + (3 + grow * 1.5 * t) * cos(turns * t)) for t in (k / 26 for k in range(27))]
    s = sweep(c, f, pts, [(.22, .15 + .55 * sin(pi * (k + .5) / 27)) for k in range(27)], 5, up=(1, 0, 0))
    s.wear = 0


def engraving(x, spots, c=0x3d3a35):
    for s in (-1, 1):
        for z, y, t, g in spots:
            scroll(c, s * x, y, z, t, g)
            scroll(c, s * x, y, z + .6, t * .72, g * .45)


def lever_action():
    """A saddle rifle: case-coloured receiver, octagon barrel, big loop."""
    red = 0x64402b
    cased = 0x857a6c
    bore_y, tube_y = 34, 14.6
    mark('muzzle', 0, bore_y, -608)
    mark('eject', 0, 50, -66, (0, 1, 0))
    mark('chamber', 17, 12, -110)
    mark('support', 0, -7, -300)
    looking(68, -206, 60.2, -587.6)
    grip(red, 'wood', red, 'chequer', brass)
    stock([(z, y, w, h) for z, y, w, h in walnut_rows], red, plate_=0x6d675d)
    body = plate(cased, 'cased', [(24, 18), (22, 2), (16, -14), (-18, -24), (-30, -25), (-36, -20), (-108, -20), (-152, -12), (-156, -6), (-156, 40), (-150, 47), (-2, 47), (12, 42), (20, 34)], -14.6, 14.6, 1.7, segments=3)
    if not low():
        body.cut(cutter(plate, [(-7.4, -98), (7.4, -98), (7.4, -38), (-7.4, -38)], 38, 60, 0, 'y'))
        body.bevel, body.limit = .9, .6
        both(cased, 'cased', [(-84, -8), (-84, 32), (0, 32), (14, 18), (12, -2), (0, -8)], 14.3, 1, .6, 2)
        engraving(15.4, ((-14, 12, 7, 11), (-44, 12, -7, 10), (-70, 13, 6, 8), (4, 10, -5, 5)))
        engraving(14.75, ((-140, 14, 6, 6), (-136, 30, -6, 5)))
        plate(0x6d675d, 'steel', [(-134, 4), (-134, 20), (-104, 20), (-98, 12), (-104, 4)], 14.5, 15.6, .6, segments=2)
        screw(slate, 15.5, 8, -129, 1.6)
        stamp(0x3d3a35, 'PECAN ST ARMS', -14.72, 39.5, -100, 3, -1, 'cast')
        stamp(0x3d3a35, '.30-30', 14.72, 39.5, -130, 3, 1, 'cast')
    pins([(-6, 2, 2.8), (-118, -4, 2.8), (-52, 26, 2.4)], 15.3, 0x57534c)
    # Octagon barrel over its magazine tube.
    tube = lathe(blued, 'steel', [(-606, 9.2), (-605, 10.3), (-156, 11.2)], 'z', 8, y=bore_y, exact=True, bevel=.5, limit=.3, smooth=.3, segments=2)
    tube.grain = 'z'
    bore(blued, -608, bore_y, 4.6, 3.4, n=32)
    lathe(blued, 'steel', [(-560, 5), (-559, 8), (-556, 8.4), (-156, 8.4)], 'z', 32, y=tube_y)
    oval(red, 'wood', [(-408, 16, 19.6, 21.6), (-404, 16, 21.6, 23), (-392, 16, 23, 23.6), (-240, 16, 23, 23.6), (-190, 17, 20, 22.4), (-158, 18, 18, 22), (-155, 18, 16.6, 21)], .74, 48)
    oval(0x6d675d, 'cast', [(-420, 16, 20, 22), (-419, 16, 21.6, 23.6), (-407, 16, 22, 24), (-406, 16, 20.6, 22.6)], .74, 48)
    plate(blued, 'steel', [(-6, 5), (6, 5), (11, 11), (11, 19), (8.6, 25), (12.4, 31), (12.4, 38), (6, 46), (-6, 46), (-12.4, 38), (-12.4, 31), (-8.6, 25), (-11, 19), (-11, 11)], -552, -541, 1.2, 'z', segments=2)
    if not low():
        for s in (-1, 1):
            screw(slate, s * 10.6, 15, -546.4, 1.9, 'x', s)
            screw(slate, s * 21.6, 16, -413, 1.9, 'x', s)
        swivel(5, -546.5)
        stamp(0x8b9094, 'AUSTIN TEX', -10.95, bore_y, -470, 3, -1, 'ground')
    # Blade with a brass bead, buckhorn on its elevator.
    plate(ink, 'steel', [(-598, 43), (-578, 43), (-584, 55), (-588, 60), (-591, 60)], -1.6, 1.6, .3)
    lathe(0xe4c87a, 'brass', [(-588.6, 1.7), (-586.4, 1.7), (-586, 1.2)], 'z', 18, y=58.5)
    horn = plate(ink, 'steel', [(-6, 44), (6, 44), (3, 47), (2.8, 58), (6, 61.4), (9.8, 67), (8.8, 72.6), (6.8, 73.8), (5.4, 69.8), (3.2, 67.6), (2.8, 63), (-2.8, 63), (-3.2, 67.6), (-5.4, 69.8), (-6.8, 73.8), (-8.8, 72.6), (-9.8, 67), (-6, 61.4), (-2.8, 58), (-3, 47)], -208, -204.6, .4, 'z', segments=2)
    plate(ink, 'steel', [(-250, 44.6), (-204, 44.6), (-204, 52), (-208, 52), (-216, 49), (-250, 46.4)], -2.8, 2.8, .4, segments=2)
    mark('hammer', 0, 20, 14, (1, 0, 0))
    with layer('motion'):
        plate(0x5f5a52, 'cast', [(6, 20), (4, 40), (8, 47), (16, 44), (22, 48), (30, 53.6), (38, 55), (39, 52), (32, 47.6), (26, 40), (20, 20)], -3.6, 3.6, .9, segments=2)
        if not low():
            for k in range(5):
                with at(0, 52.6 + k * .5, 28.6 + k * 2, rx=-.2):
                    block(0x35322d, 'steel', 0, .8, 0, 7, .7, .9, .15)
    mark('bolt', 0, bore_y, -60, (0, 0, 1))
    with layer('bolt'):
        plate(0x9ea3a6, 'ground', [(-7, -97.4), (7, -97.4), (7, 6), (-7, 6)], 32, 45.4, 1.2, 'y', segments=2)
        if not low():
            block(0x5c6165, 'steel', 3.4, 45.5, -84, 2.6, .7, 24, .2)
    mark('lever', 0, -10, -66, (1, 0, 0))
    with layer('lever'):
        # A big loop that the gloved fingers close inside.
        sweep(cased, 'cased', curve([(0, y, z) for y, z in ((-14, -76), (-24, -90), (-36, -97), (-54, -97), (-78, -90), (-104, -80), (-126, -66), (-138, -44), (-140, -20), (-134, 4), (-124, 16), (-112, 16))], 6),
              (5.4, 2.3), up=(1, 0, 0), section=rounded(2, 2, .8, 5))
        plate(cased, 'cased', [(-96, -21), (-34, -21), (-31, -27), (-37, -31), (-80, -30), (-92, -26)], -5.4, 5.4, 1.4, segments=3)
        sweep(cased, 'cased', curve([(0, -29, -84), (0, -34.6, -72), (0, -35.4, -54), (0, -34, -38), (0, -29, -32)], 5), (5, 1.9), up=(1, 0, 0), section=rounded(2, 2, .8, 5))
    trigger(-50, -18, 14, 0x5f5a52)
    with layer('load'):
        with at(13, 12, -92):
            cartridge(0, 0, 5.8, 42, nose=12)


def double_barrel():
    """A side-by-side coach gun with hammers."""
    red = 0x54341f
    cased = 0x8a8072
    bore_y, apart = 33, 12.2
    mark('muzzle', 0, bore_y, -540)
    mark('chamber', 0, bore_y, -40)
    mark('eject', 0, bore_y, -36, (0, .3, 1))
    mark('support', 0, -7, -300)
    looking(70, -36, 50, -528)
    mark('hinge', 0, 0, -104, (1, 0, 0))
    grip(red, 'wood', red, 'chequer', brass)
    stock(walnut_rows, red)
    guard([(-88, -13), (-95, -20), (-95, -30), (-87, -36), (-60, -36), (-42, -35.4), (-33, -31), (-27, -27)], 0x57534c, 'cast', 4.6, 1.9)
    for z, y in ((-44, -8), (-62, -8)):
        with layer('trigger' if z < -50 else 'shell'):
            sweep(0x4c4a46, 'cast', curve([(0, y + 3, z + 2), (0, y - 8, z - 1), (0, y - 16, z - 3), (0, y - 22, z - 8)], 5), (3, 2.2), up=(1, 0, 0), section=rounded(2, 2, .7, 4))
    mark('trigger', 0, -8, -62, (1, 0, 0))
    body = plate(cased, 'cased', [(26, 18), (24, 2), (18, -14), (-18, -24), (-28, -30), (-33, -15), (-92, -14), (-112, -10), (-118, -2), (-116, 8), (-104, 11), (-42, 13), (-39, 47.6), (-31, 48.8), (-22, 43), (2, 38), (18, 31)],
                 -18.6, 18.6, 2.6, segments=4)
    if not low():
        both(cased, 'cased', [(-34, -8), (-34, 30), (2, 28), (18, 14), (14, -4), (0, -10)], 18.3, 1.1, .7, 2)
        engraving(19.5, ((-10, 10, 7, 10), (-26, 12, -6, 6), (8, 8, 5, 5)))
        engraving(18.75, ((-66, 0, 6, 7), (-88, -2, -6, 6), (-48, -2, 6, 5)))
        stamp(0x3d3a35, 'PECAN ST ARMS', -19.5, -6.2, -12, 2.6, -1, 'cast')
        screws(0x57534c, -30, -11, 18.6, 2.2)
    lathe(0x57534c, 'cast', [(-19.6, 4.4), (-18.8, 5.2), (18.8, 5.2), (19.6, 4.4)], 'x', 30, y=0, z=-104)
    mark('latch', 0, 42, -4, (0, 1, 0))
    with layer('latch'):
        # Opening lever on the tang.
        with at(0, 40.6, -4, rx=.22):
            plate(0x57534c, 'cast', [(-5, -8), (5, -8), (6, 0), (3.6, 10), (3.4, 24), (5.4, 32), (3.4, 38), (-3.4, 38), (-5.4, 32), (-3.4, 24), (-3.6, 10), (-6, 0)], 0, 3.4, 1, 'y', segments=3)
            if not low():
                for k in range(4):
                    block(0x35322d, 'steel', 0, 3.5, 29 + k * 1.9, 7 - abs(k - 1.5), .5, .7, .1)
    with layer('barrels'):
        for s in (-1, 1):
            lathe(blued, 'steel', [(-538, 10.7), (-537, 11.3), (-240, 12), (-110, 13), (-42.6, 14), (-41.8, 13.6)], 'z', 48, x=s * apart, y=bore_y, bevel=.25)
            bore(blued, -540, bore_y, 9.1, 2, x=s * apart, n=40)
            lathe(0x060606, 'rubber', [(-42, 9.8), (-41.4, 9.6)], 'z', 32, x=s * apart, y=bore_y, exact=True)
        rib = plate(blued, 'steel', [(-538, 40), (-538, 46), (-42, 48.4), (-42, 40)], -4, 4, .5, segments=2)
        plate(blued, 'steel', [(-536, 21), (-120, 19), (-120, 28), (-536, 28)], -3.6, 3.6, .8)
        if not low():
            for k in range(120):
                block(0x15181b, 'steel', 0, 48.2 - .0195 * k, -48 - k * 4, 6, .4, 1.7, 0)
        lathe(brass, 'brass', [(-2, 1.4), (.4, 2.3), (2.2, 2.1), (3.3, 1.1), (3.6, .1)], 'y', 20, y=46.4, z=-528, smooth=1.2)
        oval(red, 'wood', [(-392, 14, 14, 13), (-388, 14, 18.6, 18), (-374, 14, 22, 20.6), (-352, 14.4, 23.2, 21.6), (-230, 14.4, 23.2, 21.6), (-160, 15, 21, 19.6), (-124, 16, 19, 17), (-120, 16, 17.6, 15.6)], .72, 48)
        plate(cased, 'cased', [(-122, 0), (-106, -5.6), (-95, -4), (-96, 14), (-122, 16)], -15.4, 15.4, 1.4, segments=2)
        if not low():
            for s in (-1, 1):
                plate(red, 'chequer', [(-340, 6), (-332, 2), (-236, 2), (-222, 12), (-232, 24), (-332, 24), (-342, 14)], *sorted((s * 21, s * 23.5)), 1.4, segments=2)
    mark('hammer', 0, 18, 4, (1, 0, 0))
    with layer('motion'):
        for s in (-1, 1):
            with at(s * 13.5, 0, 0):
                plate(0x57534c, 'cast', [(-6, 18), (-10, 34), (-14, 46), (-10, 50), (-2, 45), (6, 48), (14, 55), (22, 57.6), (24, 55), (17, 49), (10, 40), (8, 18)], -3.6, 3.6, 1, segments=2)
                if not low():
                    for k in range(5):
                        block(0x35322d, 'steel', 0, 54.8 + k * .55, 12 + k * 1.9, 6.4, .7, .8, .15)
    with layer('load'):
        for s in (-1, 1):
            shell(-41, bore_y, s * apart, r=9.4)


items = {'Rifle': rifle, 'Scoped rifle': scoped_rifle, 'Shotgun': shotgun, 'Lever-action': lever_action, 'Double-barrel': double_barrel}
