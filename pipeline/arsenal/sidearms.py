"""The handguns. Fictional designs: outer skins only.

The gloves close on fixed surfaces (src/fit.ts), so every grip shares one
volume below y -36 and each handguard keeps its section where the hand sits.
"""
from math import pi, sin, cos, tau

from kit import *

ink, coal, blued, slate, silver = 0x1b1d20, 0x26292c, 0x23272d, 0x43484d, 0x9a9fa3
black, rubber = 0x121314, 0x1a1a1b
olive, sand = 0x3f4634, 0x8a7a5e
walnut, dark_walnut = 0x5e3620, 0x3f2416
brass, copper = 0xb98f47, 0xa4582c


def guard(c=coal, k=1, f='steel', w=5):
    """Trigger guard and trigger; k draws the loop in for a compact frame."""
    path = [(-98, -10), (-100, -20), (-95, -30), (-84, -34.5), (-62, -35), (-44, -34), (-36, -28)]
    sweep(c, f, curve([(0, y, -33 + (z + 33) * k) for z, y in path], 4), (1.9, w), up=(0, 1, .01),
          section=rounded(2, 2, .7, 3))
    z = -33 - 34 * k
    sweep(ink, 'steel', curve([(0, -8, z + 5), (0, -17, z + 4), (0, -25, z), (0, -31, z - 4)], 3), [(2.6, 3), (2.6, 3), (2.2, 3)],
          up=(0, 0, 1), section=rounded(2, 2, .8, 3))


def notch_sight(y, z, w=11, c=ink):
    """A square rear notch with two pale dots, top edge at y."""
    plate(c, 'steel', [(-w, y - 9), (w, y - 9), (w - 1.5, y), (2.1, y), (2.1, y - 4.2), (-2.1, y - 4.2), (-2.1, y), (-w + 1.5, y)], z - 4,
          z + 5, .5, 'z')
    if not low():
        for x in (-5.4, 5.4):
            lathe(0xe8e2c8, 'paint', [(z + 5, 1.15), (z + 5.3, 1)], 'z', 10, x=x, y=y - 3, exact=True)


def post_sight(y, z, h=8, dot=0xff7a2c, c=ink):
    plate(c, 'steel', [(z - 7, y - h), (z + 6, y - h), (z + 3, y), (z - 1.5, y)], -1.6, 1.6, .35)
    if not low():
        lathe(dot, 'glow', [(z + 4.2, 1.05), (z + 4.7, .9)], 'z', 10, x=0, y=y - 2.4, exact=True)


def pins(zs, x, c=slate):
    """Cross pins with hex recesses: (z, y, radius)."""
    for z, y, r in zs:
        for s in (-1, 1):
            pin(c, 'steel', s * x, y, z, r, 2.6)
            if not low():
                pin(0x0a0a0a, 'rubber', s * (x + 1.35), y, z, r * .45, .3, n=6)


def round_tip(c, z, r, y, x=0, long=18):
    """A bullet nose pointing down -z from its case mouth at z."""
    lathe(c, 'brass', [(z - long, r * .2), (z - long * .8, r * .6), (z - long * .45, r * .9), (z, r)], 'z', 16, x=x, y=y)


def pistol():
    mark('muzzle', 0, 22, -186)
    mark('eject', 13, 30, -18)
    mark('chamber', 0, 22, -44)
    mark('sight', 0, 50, 32, (0, 0, -1))
    frame, slide = 0x24272b, 0x2c3034
    grip(frame, 'polymer', 0x1c1e21)
    tower(frame, 'polymer', [(-38, -2, 27.5, 41), (-30, 0, 25, 43), (-20, 0, 18, 45), (-10, -1, 14.5, 46), (4, -1, 14, 46)], .42, 32)
    # Beavertail, dust cover and accessory rail.
    plate(frame, 'polymer', [(20, 4), (42, 4), (55, -3), (61, -12), (57, -18), (42, -21), (24, -30)], -11, 11, 2.4, segments=2)
    plate(frame, 'polymer', [(-182, 4), (30, 4), (30, -14), (-92, -16), (-106, -13), (-178, -13), (-182, -9)], -13.5, 13.5, 2, segments=2)
    guard(frame, .92, 'polymer', 5.4)
    if not low():
        for z in (-120, -134, -148, -162):
            block(frame, 'polymer', 0, -14.6, z, 21, 4, 8.5, .8)
        plate(frame, 'polymer', [(-176, -8), (-112, -8), (-112, -11), (-176, -11)], -15, 15, .8)
        for s in (-1, 1):
            # Takedown lever, slide stop, magazine catch and pins.
            plate(coal, 'steel', [(-86, -4), (-74, -4), (-72, -7), (-76, -10), (-86, -9)], *sorted((13 * s, 15.4 * s)), .6)
            plate(coal, 'steel', [(-46, 1), (-16, 1), (-6, 3), (-2, -1), (-14, -5), (-44, -4)], *sorted((13 * s, 15.6 * s)), .6)
            for k in range(4):
                block(slate, 'steel', 15.7 * s, 0, -8 - k * 2.6, .7, 4.6, 1, .2)
            pin(slate, 'steel', 14 * s, -8, -58, 2.1, 1.6)
            pin(slate, 'steel', 16 * s, -13, 14, 2.1, 2.2)
    # Chamber and barrel sit still while the slide runs back over them.
    rod(silver, 'bright', -96, 22, 8.6, 176, n=28)
    block(0x6e7478, 'bright', 0, 23, -44, 17, 19, 34, 1.2)
    bore(blued, -186, 22, 5.6, 2.2, n=28)
    with layer('motion'):
        outline = [(-15.4, 4.2), (-16, 8), (-16, 29), (-12.2, 37.5), (-9.4, 39), (9.4, 39), (12.2, 37.5), (16, 29), (16, 8), (15.4, 4.2)]
        body = solid(slide, 'steel', [[(x * u, 4.2 + (y - 4.2) * v, z) for x, y in outline]
                                      for z, u, v in ((-184, .9, .95), (-180, .97, .99), (-172, 1, 1), (34, 1, 1), (42, .96, .97), (44, .9, .93))],
                     .7, 2)
        if not low():
            cuts = [cutter(block, 9, 34, -40, 16, 16, 33, 0), cutter(rod, -184, 22, 10.4, 40, 0, 28, 0)]
            for side in (-1, 1):
                # Lightening windows forward, exposing the bright barrel.
                for z in (-150, -134, -118):
                    cuts.append(cutter(block, side * 15, 27, z, 9, 8, 9, 0, rx=.25))
                for z in range(7):
                    cuts.append(cutter(block, side * 17, 18, 34 - z * 5.2, 4, 40, 2.4, 0, rx=.18))
                for z in range(5):
                    cuts.append(cutter(block, side * 17, 14, -176 + z * 5.2, 4, 34, 2.2, 0, rx=.18))
            body.cut(*cuts)
            block(0x565d62, 'bright', 13.2, 25.5, -18, 3.2, 5, 22, .6)
            for x in range(-3, 4):
                block(0x1d2023, 'steel', x * 2.1, 39.1, -84, .8, .7, 150, .15)
            lathe(coal, 'polymer', [(43.6, 9), (45, 8.6), (45.4, 7)], 'z', 24, x=0, y=19)
            lathe(silver, 'bright', [(45.2, 3), (46, 2.4)], 'z', 14, x=0, y=19)
        notch_sight(50, 32, 10.5)
        post_sight(50, -170, 11.5)
    with layer('load'), raked():
        plate(ink, 'polymer', [(-37, -124), (37, -124), (41, -129), (41, -137), (36, -140), (-40, -140), (-46, -135), (-44, -128)], -25, 25, 2.4,
              segments=2)
        # The tube above the floor plate, seen when the magazine is out.
        plate(0x34383c, 'steel', [(-28, -126), (28, -126), (28, -8), (22, -2), (-22, 1), (-28, -4)], -10.5, 10.5, 2, segments=2)
        if not low():
            for k in range(5):
                for s in (-1, 1):
                    pin(brass, 'brass', 10.7 * s, -30 - k * 17, 18, 2.2, .5)
            rod(brass, 'brass', 2, 3.5, 4.8, 40)
            round_tip(copper, -18, 4.8, 3.5, 0, 14)


def revolver():
    st, dk = 0x8f9498, 0x6d7276
    grip(dark_walnut, 'wood', walnut, 'wood', brass)
    # Backstrap, frame, top strap and recoil shield in one forging.
    plate(st, 'bright', [(-62, -14), (-66, -2), (-66, 5), (-58, 5), (-58, -9), (-12, -9), (-12, 31), (-62, 31), (-64, 38), (6, 38), (18, 34), (30, 22),
                         (38, 8), (48, 0), (57, -9), (55, -17), (45, -20), (36, -26), (30, -38), (-40, -38), (-46, -26)], -10, 10, 1.6, segments=2)
    tower(st, 'bright', [(-39, -2, 26, 40), (-32, -1, 21, 40), (-22, 0, 15, 40), (-12, 0, 11, 36)], .5, 28)
    plate(st, 'bright', [(-12, -12), (-12, 29), (-6, 33), (4, 33), (18, 18), (24, 0), (22, -14)], -15, 15, 3.4, segments=2)
    both(dk, 'bright', [(-8, -10), (-8, 20), (2, 24), (14, 12), (18, -4), (16, -12)], 14.6, .8, .4)
    screws(dk, 8, 6, 15, 2.6, f='bright')
    screws(dk, -2, -8, 15, 2.2, f='bright', turn=1.2)
    guard(st, .62, 'bright', 4.6)
    # Heavy barrel with a ventilated rib and a full underlug.
    lathe(st, 'bright', [(-222, 7.4), (-221, 8.8), (-218, 9.4), (-68, 9.8), (-58, 11.5)], 'z', 32, y=20)
    plate(st, 'bright', [(-60, 14), (-210, 14), (-214, 8), (-212, 1), (-204, -3), (-72, -3), (-62, -8)], -5.4, 5.4, 1.8, segments=2)
    bore(dk, -223, 20, 5.2, 2.2, n=28)
    plate(st, 'bright', [(-64, 36), (-64, 32), (-210, 32), (-210, 36)], -3.2, 3.2, .6)
    for z in (-76, -104, -132, -160, -188, -206):
        plate(st, 'bright', [(z - 5, 27), (z + 5, 27), (z + 4, 33), (z - 4, 33)], -2.4, 2.4, .5)
    plate(coal, 'steel', [(-210, 35), (-184, 35), (-196, 46), (-203, 46)], -1.6, 1.6, .4)
    if not low():
        block(0xe2542a, 'glow', 0, 42.4, -198.2, 2.6, 5, .9, .2, rx=-.75)
        # Ejector rod and cylinder latch.
        rod(dk, 'bright', -96, 8, 2.9, 62)
        plate(dk, 'bright', [(-12, 13), (2, 13), (4, 9), (0, 5), (-12, 7)], -18.4, -14, .8)
        for k in range(4):
            block(coal, 'steel', -18.6, 10, -9 + k * 2.6, .7, 5, .9, .2)
    notch_sight(46, -4, 7.5, coal)
    with layer('motion'):
        sweep(dk, 'bright', curve([(0, 20, 14), (0, 32, 17), (0, 42, 22), (0, 50, 30), (0, 53, 39)], 4),
              [(3, 3.6)] * 9 + [(2.4, 5)] * 4 + [(1.7, 5.6)], up=(0, 0, 1), section=rounded(2, 2, .7, 3))
        if not low():
            for k in range(5):
                block(coal, 'steel', 0, 50.6 + k * .8, 29.5 + k * 2.1, 10, .8, .7, .2, rx=-.4)
    with layer('drum'):
        flute = lambda a, u: 1 - .2 * max(0, cos(6 * a)) ** 5 * (-52 < u < -22)
        lathe(st, 'bright', [(-56, 8), (-55.6, 17.2), (-54.4, 18.8), (-52, 19.4), (-51, 19.4), (-49, 19.4), (-46, 19.4), (-28, 19.4), (-23, 19.4),
                             (-21, 19.4), (-15, 19.4), (-13.8, 18.8), (-13.4, 17.6), (-13.3, 8)], 'z', 72, y=10,
              shape=flute, exact=not low(), limit=2)
        if not low():
            for k in range(6):
                a = (k + .5) * tau / 6
                block(0x15171a, 'steel', 19.1 * cos(k * tau / 6), 10 + 19.1 * sin(k * tau / 6), -17.6, 2.6, 5, 2.4, .5, rz=k * tau / 6)
                lathe(0x060606, 'rubber', [(-56.2, 5), (-55.4, 5)], 'z', 14, x=12.4 * cos(a), y=10 + 12.4 * sin(a), exact=True)
        rod(dk, 'bright', -36, 10, 5, 47)
    with layer('load'):
        # Six fresh rounds in a knurled speed loader, held clear of the drum.
        lathe(black, 'polymer', [(6, 12), (7, 14.5), (15, 14.5), (17, 9), (28, 8), (30, 6.5)], 'z', 24, y=10)
        for k in range(6):
            a = (k + .5) * tau / 6
            x, y = 12.4 * cos(a), 10 + 12.4 * sin(a)
            lathe(brass, 'brass', [(-26, 4.9), (5, 5), (5.2, 5.8), (6.6, 5.8)], 'z', 14, x=x, y=y)
            if not low():
                round_tip(copper, -25, 4.9, y, x, 12)


def flare_gun():
    o, d = 0xd9531e, 0x9c3a14
    grip(o, 'polymer', 0xc24716)
    tower(o, 'polymer', [(-38, -2, 27, 41), (-30, -1, 24, 41), (-18, 0, 17, 40), (-6, 0, 15, 38), (18, -2, 15, 34), (32, -6, 13, 26), (38, -8, 9, 16)], .5, 30)
    plate(o, 'polymer', [(20, 8), (38, 2), (52, -8), (54, -17), (42, -22), (24, -30)], -10, 10, 2.6, segments=2)
    guard(o, .8, 'polymer', 6)
    plate(o, 'polymer', [(-20, -8), (-70, -10), (-88, -8), (-88, 0), (-40, 2)], -13, 13, 2.4, segments=2)
    pin(slate, 'steel', 0, -4, -80, 5, 29, n=18)
    screws(slate, 4, 6, 15, 3)
    screws(slate, 20, -10, 14, 2.6)
    plate(coal, 'steel', [(12, 36), (30, 33), (32, 28), (14, 30)], -8, 8, 1)
    with layer('barrels'):
        lathe(o, 'polymer', [(-30, 15), (-31, 19.4), (-34, 20.4), (-160, 20.4), (-163, 21), (-166, 23.4), (-188, 23.4), (-191, 22.4), (-192, 20)],
              'z', 36, y=20)
        bore(d, -193, 20, 14.4, 4.4, n=32, depth=20)
        plate(o, 'polymer', [(-44, 2), (-92, 4), (-92, -8), (-80, -12), (-60, -8)], -8, 8, 2, segments=2)
        lathe(slate, 'steel', [(-29.5, 14), (-30.5, 14.8), (-31, 14.8)], 'z', 28, y=20)
        if not low():
            for k in range(6):
                lathe(d, 'polymer', [(-184 + k * 3.4, 23.6), (-183 + k * 3.4, 24), (-182.4 + k * 3.4, 23.6)], 'z', 36, y=20)
            for s in (-1, 1):
                plate(0xe6dfc8, 'paper', [(-52, 11), (-52, 29), (-132, 29), (-132, 11)], *sorted((19.8 * s, 20.9 * s)), .2)
                for k, w in enumerate((48, 62, 38)):
                    block(0x3a332c, 'paper', 21 * s, 25 - k * 5, -118 + w / 2, .3, 1.5, w, 0)
                plate(0xb8231a, 'paper', [(-60, 14), (-60, 26), (-72, 20)], *sorted((20.8 * s, 21.15 * s)), 0)
        plate(d, 'polymer', [(-186, 42), (-168, 42), (-174, 50), (-182, 50)], -1.8, 1.8, .5)
        plate(d, 'polymer', [(-54, 39), (-36, 39), (-37, 50), (-43, 50)], -7, 7, .8).cut(cutter(block, 0, 50, -42, 3.6, 8, 30, 0))
    with layer('motion'):
        sweep(coal, 'steel', curve([(0, 20, 16), (0, 32, 22), (0, 42, 28), (0, 48, 38)], 4), (4, 4), up=(0, 0, 1), section=rounded(2, 2, .7, 3))
        for k in range(4):
            block(ink, 'steel', 0, 46 + k * .9, 32 + k * 2, 8.6, .8, .8, .2, rx=-.4)
    with layer('load'):
        lathe(0xb5281c, 'polymer', [(-108, 12.4), (-106, 13.6), (-44, 13.8)], 'z', 28, y=20)
        lathe(brass, 'brass', [(-46, 14), (-31, 14), (-30.4, 15.8), (-28.4, 15.8), (-28, 13)], 'z', 28, y=20)


items = {'Pistol': pistol, 'Revolver': revolver, 'Flare gun': flare_gun}
