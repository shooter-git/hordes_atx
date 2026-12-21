"""Rifles and shotguns. Fictional designs: outer skins only."""
from math import pi, sin, cos, tau

from kit import *
from sidearms import (guard, pins, round_tip, ink, coal, blued, slate, silver, rubber, olive, sand, walnut, dark_walnut,
                      brass, copper)


def wood_stock(c=walnut, pad=rubber):
    """A shaped stock with a comb and cheek line, ending in a ribbed pad."""
    oval(c, 'wood', [(18, 9, 19, 25), (32, 10, 21, 26), (50, 7, 20.5, 25), (74, 1, 18.5, 22.5), (100, -3, 18, 22), (128, -5, 20, 25), (160, -9, 23, 31),
                     (210, -18, 25, 41), (262, -28, 26, 51), (306, -35, 26, 58), (314, -36, 26, 59)], .72, 40)
    y = -36
    oval(0x15100c, 'paint', [(313.6, y, 26.2, 59.2), (316, y, 26.2, 59.2)], .72, 40)
    oval(pad, 'rubber', [(316, y, 26, 59), (318, y, 26.8, 60), (334, y, 26.8, 60), (339, y, 24, 57), (340, y, 20, 52)], .72, 40)
    if not low():
        for k in range(3):
            oval(0x0c0c0c, 'rubber', [(321 + k * 4.4, y, 27.1, 60.3), (322.4 + k * 4.4, y, 27.1, 60.3)], .72, 40)
        lathe(slate, 'steel', [(-4, 2.6), (0, 2.8), (3, 5), (5, 5)], 'y', 16, x=0, y=-83, z=250)


def ribs(z0, z1, y, step=10.2, w=10.6, c=ink):
    """An accessory rail: a base with crosswise lugs."""
    block(c, 'steel', 0, y - 4.6, (z0 + z1) / 2, w * 1.5, 5, z1 - z0, .8)
    if low():
        block(c, 'steel', 0, y, (z0 + z1) / 2, w * 2, 5, z1 - z0, 0)
        return
    n = int((z1 - z0) / step)
    for i in range(n):
        z = z0 + (i + .5) * (z1 - z0) / n
        plate(c, 'steel', [(-w, y - .4), (-w + 2.2, y - 2.7), (w - 2.2, y - 2.7), (w, y - .4), (w - 2, y + 2.5), (-w + 2, y + 2.5)], z - 2.9, z + 2.9, .45, 'z')


def curved_magazine(c=0x25282b, f='polymer'):
    """The curved box ahead of the guard; the top follows the well."""
    spine = [(-4 - 160 * k / 8, -142 - 34 * (k / 8) ** 2, .42 * k / 8) for k in range(9)]
    outline = [(-36, -9.5), (-33, -12.5), (30, -12.5), (35, -9.5), (35, 9.5), (30, 12.5), (-33, 12.5), (-36, 9.5)]
    solid(c, f, [[(x, y - d * sin(a), z + d * cos(a)) for d, x in outline] for y, z, a in spine], 1.1, limit=.6)
    if not low():
        for s in (-1, 1):
            for off in (-20, -6, 8, 22):
                sweep(c, f, curve([(12.6 * s, y - off * sin(a), z + off * cos(a)) for y, z, a in spine[2:8]], 2), (1.1, 2.6), up=(s, 0, 0),
                      section=rounded(2, 2, .8, 3))
        for k in range(3):
            pin(0xb9b2a0, 'paint', 0, -52 - k * 26, -152 - k * 5, 1.7, 26)
    with at(0, -166, -177, rx=.42):
        block(ink, f, 0, -2, 0, 29, 9, 76, 2.4, 2)
    rod(brass, 'brass', -146, .5, 5, 50, -3)
    round_tip(copper, -170, 4.4, .5, -3, 20)


def handguard(c, z0, z1, f='polymer', slots=0, exponent=.46):
    """Tube around the barrel whose section the support glove was fitted to."""
    body = oval(c, f, [(z0, 3, 27, 32), (z0 + 5, 3, 31, 35), (z0 + 12, 3, 32, 36), (z1 - 10, 3, 32, 36), (z1 - 4, 3, 31, 35), (z1, 3, 28, 33)],
                exponent, 48)
    if low():
        return
    tools = []
    for i in range(slots):
        z = z0 + 26 + i * 37
        for s in (-1, 1):
            for y in (22,) if -302 < z < -188 else (21, -14):
                tools.append(cutter(plate, [(z - 14 + a, y + b) for a, b in rounded(28, 8.5, 4.2, 5)], *sorted((s * 24, s * 40)), 0))
    if tools:
        body.cut(*tools)
        body.bevel, body.limit = .6, .7


def rifle():
    c = olive
    grip(rubber, 'polymer', 0x202223)
    guard(coal, 1, 'polymer', 5.6)
    # Lower receiver with a flared well; upper with a flat top.
    plate(c, 'enamel', [(58, 8), (58, -14), (46, -22), (32, -30), (26, -40), (-40, -40), (-48, -28), (-56, -17), (-96, -17), (-104, -24), (-108, -46),
                        (-186, -40), (-186, 8)], -14.5, 14.5, 1.6, segments=2)
    tower(coal, 'polymer', [(-40, -2, 27, 41), (-34, -2, 24, 41), (-26, -1, 15.5, 40)], .45, 28)
    plate(c, 'enamel', [(-104, -20), (-107, -50), (-112, -54), (-182, -47), (-188, -42), (-190, -8), (-104, -8)], -17.5, 17.5, 2, segments=2)
    upper = plate(c, 'enamel', [(58, 6), (58, 40), (50, 48), (-196, 48), (-200, 44), (-200, 6)], -16, 16, 3.2, segments=2)
    if not low():
        upper.cut(cutter(plate, [(-126 + a, 25 + b) for a, b in rounded(66, 17, 3, 4)], 8, 22, 0))
        upper.bevel, upper.limit = 1.2, .7
        # Dust cover hanging open, brass deflector, raised well panels.
        plate(coal, 'steel', [(-157, 15), (-95, 15), (-95, 2), (-157, 2)], 16.2, 18, .5)
        plate(c, 'enamel', [(-90, 14), (-90, 36), (-76, 30), (-70, 14)], 15, 23, 2.4, segments=2)
        both(c, 'enamel', [(-168, -36), (-128, -40), (-128, -14), (-170, -12)], 17, 1.4, .8)
        # Selector with its two marks, bolt release, forward assist.
        for s in (-1, 1):
            pin(coal, 'steel', s * 15, -9, 18, 6, 3.4, n=18)
            with at(s * 17, -9, 18, rx=.5):
                block(coal, 'steel', 0, 0, -8, 2.6, 4.6, 17, .8)
            for k, col in enumerate((0xd8d2bd, 0xb63222)):
                block(col, 'paint', s * 14.8, -9 + 11 * cos(k * 1.4 + .2), 18 - 11 * sin(k * 1.4 + .2), .5, 1.6, 4, 0, rx=k * 1.4)
        plate(coal, 'steel', [(-92, 4), (-84, 6), (-80, -4), (-86, -14), (-93, -12)], -18, -14, .8)
        pin(coal, 'steel', 16, -8, -92, 4.4, 5, n=16)
        with at(16, 26, 42, ry=.45):
            rod(coal, 'steel', 0, 0, 5.4, 20, 0, 18)
        # Scuffed stencil bars rather than any maker's mark.
        for k, w in enumerate((30, 18)):
            block(0xb9b49c, 'paint', -17.6, -26 - k * 5, -135 - w / 2, .3, 2, w, 0)
    pins([(42, -12, 3.6), (-94, 2, 3.8), (-14, -9, 2.4), (-34, -12, 2.4)], 14.6)
    # Buffer tube with a castle nut, then a skeleton stock.
    rod(coal, 'steel', 92, 20, 15, 90, n=32)
    if not low():
        for k in range(5):
            block(0x0c0d0e, 'steel', 0, 4.6, 66 + k * 14, 9, 2, 6, .4)
        lathe(ink, 'steel', [(56, 19), (57, 20.5), (63, 20.5), (64, 19)], 'z', 24, y=20, shape=lambda a, u: 1 + .05 * (cos(12 * a) > .3), limit=2)
    stock = plate(rubber, 'polymer', [(100, 41), (128, 44), (246, 44), (262, 38), (266, -70), (258, -77), (236, -74), (206, -34), (150, 0), (104, -2)], -15, 15, 4,
                  segments=2)
    if not low():
        stock.cut(cutter(plate, [(168, -2), (214, -26), (236, -56), (244, -48), (244, 0), (236, 6), (176, 6)], -30, 30, 0))
        stock.bevel = 2.4
        plate(rubber, 'polymer', [(112, 38), (130, 48), (232, 48), (244, 40), (240, 26), (120, 26)], -19, 19, 4, segments=3)
        for k in range(8):
            plate(0x101112, 'rubber', [(267, 32 - k * 13), (270.6, 31 - k * 13), (270.6, 24 - k * 13), (267, 23 - k * 13)], -15, 15, .8)
        pin(slate, 'steel', 0, -58, 254, 5.6, 32, n=18)
        pin(0x050505, 'rubber', 0, -58, 254, 3.8, 33, n=14)
    handguard(c, -425, -202, 'enamel', 6)
    ribs(-420, 52, 53)
    if not low():
        for z in (-416, -210):
            screws(slate, z, 4, 31.6, 2.6)
        # What shows through the slots.
        rod(0x17181a, 'steel', -312, 6, 21, 210, n=20)
    rod(blued, 'steel', -470, 22, 9.6, 110, n=28)
    lathe(blued, 'steel', [(-470, 9), (-470, 14), (-452, 14), (-450, 12), (-440, 12), (-440, 9)], 'z', 28, y=22)
    plate(blued, 'steel', [(-468, 30), (-444, 30), (-450, 50), (-460, 50)], -6, 6, 1.2)
    brake = lathe(ink, 'steel', [(-566, 9), (-565, 11.4), (-548, 11.4), (-546, 12), (-526, 12), (-524, 10.4), (-520, 10.4)], 'z', 32, y=22)
    if not low():
        brake.cut(*[cutter(block, 0, 22, z, 40, 9, 5, 0) for z in (-556, -545, -534)], *[cutter(block, 0, 32, z, 8, 12, 5, 0) for z in (-556, -545)])
        brake.bevel = .35
    rod(0x040404, 'rubber', -544, 22, 5.4, 42, n=16)
    bore(ink, -567, 22, 5.6, 4.2, n=28)
    # Flip-up sights: an aperture and a winged post.
    if not low():
        block(ink, 'steel', 0, 59, 22, 27, 9, 24, 1.4)
        for s in (-1, 1):
            plate(ink, 'steel', [(14, 60), (31, 60), (28, 84), (19, 84)], *sorted((s * 9, s * 12.4)), 1)
            pin(slate, 'steel', s * 13.4, 62, 22, 4, 3, n=14)
            plate(ink, 'steel', [(-416, 62), (-398, 62), (-402, 86), (-411, 86)], *sorted((s * 8.6, s * 11.6)), 1)
        lathe(ink, 'steel', [(20, 7.6), (24, 7.6), (24, 3.2), (20, 3.2)], 'z', 24, y=77, limit=.6)
        block(ink, 'steel', 0, 60, -408, 25, 11, 22, 1.4)
    plate(ink, 'steel', [(-411, 64), (-404, 64), (-406, 77), (-409, 77)], -1.3, 1.3, .3)
    with layer('motion'):
        block(0x585e62, 'bright', 10.5, 25, -126, 8, 15, 64, 1.2)
        if not low():
            for k in range(3):
                pin(0x1c1e20, 'steel', 14.4, 21 + k * 4, -112 + k * 3, 1.4, .6, n=10)
            block(coal, 'steel', 0, 45, 62, 46, 5.4, 13, 1.6, 2)
            block(coal, 'steel', 0, 45, 40, 11, 5, 40, 1)
    with layer('load'):
        curved_magazine()


def optic(y=112):
    """A variable telescopic sight in two split rings."""
    n = 48
    lathe(ink, 'steel', [(-300, 24), (-299, 28.5), (-296, 30), (-236, 30), (-228, 28), (-200, 17.4), (-192, 16.6), (-24, 16.6), (-14, 18.5), (2, 23.4),
                         (12, 24.6), (70, 24.6), (74, 23.6), (75, 20)], 'z', n, y=y)
    if low():
        lathe(0x315466, 'lens', [(75.2, 20.4), (75.4, 20)], 'z', 24, y=y)
        return
    knurl = lambda a, u: 1 + .035 * (cos(30 * a) > 0)
    lathe(rubber, 'rubber', [(16, 25), (17, 26.4), (44, 26.4), (45, 25)], 'z', 120, y=y, shape=knurl, exact=True, limit=2)
    for z, r in ((-292, 31), (-240, 31), (8, 25), (50, 25.4), (56, 25.4)):
        lathe(coal, 'steel', [(z - 1.6, r - .8), (z - 1, r), (z + 1, r), (z + 1.6, r - .8)], 'z', n, y=y)
    lathe(rubber, 'rubber', [(62, 24.8), (63, 27), (80, 27.6), (82, 26.4), (82, 22), (72, 21)], 'z', n, y=y)
    lathe(0x315466, 'lens', [(73, 21.6), (74.6, 17), (75.8, 9), (76, .2)], 'z', n, y=y)
    lathe(0x050505, 'rubber', [(-300, 25), (-292, 25)], 'z', n, y=y)
    lathe(0x3c2a4c, 'lens', [(-301, .2), (-300.8, 10), (-300.4, 19), (-299.6, 24.6)], 'z', n, y=y)
    # Turrets with knurled caps.
    block(ink, 'steel', 0, y, -112, 42, 42, 44, 6, 3)
    for axis in 'yx':
        lathe(coal, 'steel', [(20, 12), (24, 12), (25, 14), (38, 14), (40, 12.4), (40.4, 9)], axis, 80, y=y, z=-112,
              shape=lambda a, u: 1 + .04 * (24.5 < u < 39 and cos(20 * a) > 0), exact=True, limit=2)
    for z in (-172, -62):
        # Clamped rings on cross-bolted bases.
        lathe(coal, 'steel', [(z - 9, 17), (z - 8.4, 21), (z + 8.4, 21), (z + 9, 17)], 'z', n, y=y)
        block(coal, 'steel', 0, y, z, 48, 9, 17, 1.4)
        plate(coal, 'steel', [(-15, 62), (15, 62), (13, y - 12), (-13, y - 12)], z - 11, z + 11, 2, 'z', segments=2)
        for s in (-1, 1):
            for d in (-4.4, 4.4):
                screw(slate, s * 20.5, y + 5, z + d, 2.4, 'y')
            pin(slate, 'steel', s * 16, 65, z, 5, 5, n=6)


def scoped_rifle():
    c = sand
    grip(0x2a2925, 'polymer', 0x24231f)
    guard(coal, 1, 'steel', 5)
    # A one-piece chassis with a skeleton butt and a cheek riser.
    tower(c, 'enamel', [(-40, -2, 27.2, 41), (-33, -2, 25, 42), (-22, -2, 20, 44), (-8, -2, 19, 46)], .5, 30)
    plate(c, 'enamel', [(66, 24), (64, -6), (48, -18), (34, -28), (28, -40), (-40, -40), (-50, -26), (-58, -18), (-98, -18), (-106, -30), (-194, -26), (-206, -8),
                        (-204, 26)], -19, 19, 3, segments=2)
    stock = plate(c, 'enamel', [(56, 28), (90, 34), (246, 34), (272, 30), (312, 26), (316, 18), (312, -78), (304, -84), (282, -82), (232, -40), (168, -20), (98, -14),
                                (60, -14)], -17, 17, 5, segments=3)
    if not low():
        stock.cut(cutter(plate, [(150, 4), (232, -14), (276, -50), (286, -44), (284, 2), (272, 12), (160, 14)], -40, 40, 0))
        stock.bevel = 2.6
        for z in (150, 210):
            pin(slate, 'steel', 0, 42, z, 4, 12, 'y', 16)
        lathe(coal, 'steel', [(-20, 7), (20, 7)], 'x', 20, y=26, z=180)
        for k in range(4):
            plate(0x171717, 'rubber', [(315 + k * 4, 24), (318 + k * 4, 26), (318 + k * 4, -84), (315 + k * 4, -82)], -17 + .3 * k, 17 - .3 * k, 1.1)
    else:
        plate(0x171717, 'rubber', [(315, 26), (331, 24), (331, -82), (315, -84)], -17, 17, 1.1)
    plate(0x23221f, 'rubber', [(118, 46), (128, 58), (238, 58), (250, 48), (246, 38), (124, 38)], -17, 17, 6, segments=3)
    # Round action with an open side port and a long rail.
    action = lathe(coal, 'steel', [(-214, 15), (-213, 17), (48, 17), (54, 15.6), (58, 12)], 'z', 40, y=31)
    if not low():
        action.cut(cutter(block, 14, 38, -96, 26, 17, 74, 0))
        action.bevel, action.limit = .7, .6
        screws(slate, -196, 6, 19.2, 3)
        screws(slate, -118, -4, 19.2, 3)
        screws(slate, 46, 4, 19.2, 3)
        both(0x7a6b51, 'enamel', [(-186, 12), (-120, 12), (-114, 4), (-180, 4)], 18.6, 1.2, .6)
        plate(coal, 'steel', [(-88, -20), (-78, -20), (-76, -34), (-84, -36)], -5, 5, 1)
    ribs(-262, 34, 58)
    block(coal, 'steel', 0, 50, -190, 15, 8, 60, 1)
    block(coal, 'steel', 0, 50, 8, 15, 8, 50, 1)
    handguard(c, -493, -200, 'enamel', 7)
    if not low():
        rod(0x17181a, 'steel', -346, 6, 21, 280, n=18)
        lathe(slate, 'steel', [(-39, 3), (-35, 3.2), (-32, 6)], 'y', 14, z=-470)
    # Fluted heavy barrel and a side-ported brake.
    lathe(blued, 'steel', [(-630, 10.4), (-628, 11), (-520, 12), (-516, 13), (-506, 13), (-490, 13.6), (-200, 15)], 'z', 48, y=26,
          shape=lambda a, u: 1 - .13 * max(0, cos(6 * a)) ** 3 * (-629 < u < -517), limit=2)
    brake = plate(ink, 'steel', [(-700, 15), (-696, 11.5), (-634, 11.5), (-630, 14), (-630, 38), (-634, 40.5), (-696, 40.5), (-700, 37)], -14, 14, 2.4, segments=2)
    if not low():
        brake.cut(*[cutter(block, 0, 26, z, 60, 17, 8, 0) for z in (-686, -670, -654)])
        brake.bevel = .7
    rod(0x040404, 'rubber', -665, 26, 6.4, 62, n=16)
    bore(ink, -701, 26, 6.4, 4, n=28)
    optic()
    with layer('motion'):
        # Bright bolt body; the handle stands off the right side.
        rod(0x8a9094, 'bright', -72, 34, 11, 140, n=28)
        rod(0x8a9094, 'bright', 20, 34, 12.4, 60, n=28)
        sweep(coal, 'steel', curve([(8, 34, 20), (24, 26, 22), (38, 12, 26), (45, 2, 30)], 4), 4.4, 12)
        lathe(ink, 'polymer', [(-9, 3), (-8, 6), (-3, 9), (3, 9.4), (8, 7), (9.6, 3)], 'x', 20, x=48, y=-2, z=32)
    with layer('load'):
        plate(0x26282a, 'steel', [(-184, -20), (-108, -20), (-110, -84), (-184, -76)], -12.5, 12.5, 1.6)
        plate(ink, 'polymer', [(-186, -74), (-108, -82), (-107, -91), (-186, -84)], -14.4, 14.4, 2, segments=2)
        if not low():
            both(0x26282a, 'steel', [(-172, -28), (-164, -28), (-164, -68), (-172, -67)], 12, 1.4, .5)
            both(0x26282a, 'steel', [(-128, -28), (-120, -28), (-120, -72), (-128, -71)], 12, 1.4, .5)
        rod(brass, 'brass', -138, -16, 5.6, 54)
        round_tip(copper, -164, 5, -16, 0, 22)


def shell(z, y, x=0, c=0x9d2219):
    """One plastic cartridge with a crimped mouth and a brass head."""
    lathe(c, 'polymer', [(z - 34, 5), (z - 35, 8.6), (z - 33, 10), (z + 18, 10.1)], 'z', 24, y=y, x=x)
    lathe(brass, 'brass', [(z + 16, 10.3), (z + 33, 10.4), (z + 33.4, 11.6), (z + 35.4, 11.6), (z + 35.6, 5)], 'z', 24, y=y, x=x)


def shotgun():
    grip(dark_walnut, 'wood', walnut, 'wood')
    wood_stock()
    guard(blued, 1, 'steel', 5.4)
    receiver = plate(blued, 'steel', [(44, -4), (40, -20), (28, -38), (-40, -38), (-50, -24), (-56, -17), (-98, -17), (-112, -28), (-196, -28), (-206, -20), (-206, 30),
                                      (-198, 47), (-10, 47), (20, 40), (40, 26)], -17.5, 17.5, 2.6, segments=2)
    tower(blued, 'steel', [(-39, -2, 26.6, 40), (-32, -2, 23, 40), (-24, -2, 17, 40)], .45, 28)
    if not low():
        receiver.cut(cutter(plate, [(-126 + a, 30 + b) for a, b in rounded(76, 20, 5, 5)], 9, 26, 0))
        receiver.bevel, receiver.limit = 1.6, .6
        # The bolt face shows bright in the port; loading gate beneath.
        block(0x565c60, 'bright', 9.6, 30, -124, 13, 17, 74, 1)
        plate(0x3a3f44, 'steel', [(-190, -29.4), (-120, -29.4), (-120, -26), (-190, -26)], -11, 11, .8)
        pin(coal, 'steel', 0, -11, -84, 4.4, 39, n=16)
        both(blued, 'steel', [(-66, -6), (-66, 20), (6, 20), (22, 0), (18, -6)], 17, 1, .7)
    pins([(-24, -10, 3), (-62, -8, 3), (10, 2, 3.4)], 17.8)
    lathe(blued, 'steel', [(-598, 11.6), (-596, 12.4), (-230, 13.4), (-200, 15.4)], 'z', 40, y=31)
    bore(blued, -599, 31, 9.4, 2.6, n=32)
    rod(blued, 'steel', -374, 0, 13, 340, n=32)
    lathe(ink, 'steel', [(-556, 9), (-554, 13), (-540, 14.4), (-536, 14.4)], 'z', 40, y=0, shape=lambda a, u: 1 + .02 * (cos(20 * a) > 0), limit=2)
    # Barrel band with a sling loop, raised rib and bead.
    plate(blued, 'steel', [(-530, -15), (-516, -15), (-516, 45), (-530, 45)], -9, 9, 2)
    plate(blued, 'steel', [(-590, 44), (-210, 48), (-210, 51.5), (-590, 50)], -3.6, 3.6, .7)
    if not low():
        for k in range(17):
            block(0x15171a, 'steel', 0, 47.4, -578 + k * 22, 7.8, 2.8, 11, .3)
        sweep(slate, 'steel', curve([(0, -14, -530), (10, -20, -532), (10, -28, -536), (-10, -28, -536), (-10, -20, -532)], 4, True), 1.5, 8, True)
    lathe(brass, 'brass', [(-3, 1.4), (0, 2), (2.6, 1.8), (3.8, .4)], 'y', 14, y=51.5, z=-586)
    plate(blued, 'steel', [(-204, 44), (-14, 46), (-14, 51.5), (-204, 51.5)], -4, 4, .8)
    with layer('motion'):
        # The slide handle keeps the wide section its glove was fitted to.
        oval(walnut, 'wood', [(-446, -16, 24, 33), (-441, -17, 31, 38), (-428, -17, 34, 40), (-322, -17, 34, 40), (-286, -15, 33.4, 35), (-272, -13, 31, 29),
                              (-268, -13, 26, 25)], .68, 40)
        if not low():
            for j in range(11):
                z = -424 + j * 11
                oval(dark_walnut, 'wood', [(z, -17, 34, 40), (z + 1.6, -17, 35, 41), (z + 5.4, -17, 35, 41), (z + 7, -17, 34, 40)], .68, 40)
        for s in (-1, 1):
            block(slate, 'bright', s * 10, -8, -238, 2, 7, 70, .5)
    with layer('load'):
        shell(-150, -46)


def scroll(c, x, y, z, turns, grow, f='cast'):
    """A shallow engraved curl on a flat side plate."""
    if low():
        return
    pts = [(x, y + (3 + grow * t) * sin(turns * t), z + (4 + grow * 1.5 * t) * cos(turns * t)) for t in (k / 18 for k in range(19))]
    sweep(c, f, pts, (.4, .8), 4, up=(1, 0, 0))


def lever_action():
    red, c = 0x6a3a1f, 0x6f675c
    grip(dark_walnut, 'wood', walnut, 'wood')
    wood_stock(red)
    plate(c, 'cast', [(46, -2), (42, 28), (30, 44), (14, 50), (-150, 50), (-160, 44), (-164, 36), (-164, -14), (-116, -22), (-40, -38), (28, -38), (40, -20)], -15.5, 15.5,
          2.2, segments=2)
    tower(c, 'cast', [(-39, -2, 26.4, 40), (-32, -2, 22, 40), (-24, -2, 15.5, 40)], .5, 28)
    if not low():
        # Raised side plates with engraved curls; loading gate on the right.
        both(0x7c7467, 'cast', [(-100, -8), (-100, 36), (8, 36), (26, 14), (22, -8)], 15.2, 1.2, .7)
        for s in (-1, 1):
            for z, y, t, g in ((-20, 14, 7, 12), (-56, 14, -7, 11), (-84, 16, 6, 8), (2, 8, -6, 6)):
                scroll(0x453f37, s * 16.5, y, z, t, g)
        plate(0x4d4a45, 'steel', [(-142, 4), (-142, 22), (-112, 22), (-106, 14), (-112, 4)], 15.4, 17, .8)
        plate(0x2a2c2e, 'steel', [(-100, 49), (-46, 49), (-46, 51), (-100, 51)], -8, 8, .5)
        block(0x8c9296, 'bright', 0, 48.4, -74, 12, 5, 46, .8)
    pins([(-6, 6, 3.2), (-128, -6, 3.2), (-60, 28, 2.8)], 16.2, 0x4c4a46)
    # Octagonal barrel over a tube magazine, bands, buckhorn sights.
    lathe(blued, 'steel', [(-622, 9.4), (-620.6, 10.8), (-160, 11.8)], 'z', 8, y=40, exact=True, bevel=.6, limit=.3, smooth=.3)
    bore(blued, -623, 40, 5.6, 3, n=28)
    lathe(blued, 'steel', [(-572, 6), (-571, 8.6), (-160, 8.6)], 'z', 28, y=18)
    oval(red, 'wood', [(-425, 3, 27, 32), (-419, 3, 31, 35), (-406, 3, 32, 36), (-230, 3, 32, 36), (-176, 3, 27, 33), (-164, 3, 24, 32)], .62, 40)
    oval(blued, 'steel', [(-440, 6, 27, 31), (-439, 6, 29, 33), (-424, 6, 29, 33), (-423, 6, 27, 31)], .62, 40)
    plate(blued, 'steel', [(-13, 8), (13, 8), (14, 40), (9, 53), (-9, 53), (-14, 40)], -566, -552, 1.6, 'z', segments=2)
    plate(ink, 'steel', [(-616, 50), (-600, 50), (-606, 62), (-611, 62)], -1.5, 1.5, .4)
    lathe(0xe4c87a, 'brass', [(-606, 1.9), (-605, 1.5)], 'z', 12, y=60.6, exact=True)
    plate(ink, 'steel', [(-9, 50), (9, 50), (10, 60), (7, 65), (3, 60.4), (1.3, 58.4), (-1.3, 58.4), (-3, 60.4), (-7, 65), (-10, 60)], -262, -258, .5, 'z')
    plate(ink, 'steel', [(-300, 51), (-256, 51), (-258, 56), (-264, 56)], -5, 5, .6)
    with layer('motion'):
        sweep(0x5a554c, 'cast', curve([(0, 34, 26), (0, 46, 36), (0, 54, 46), (0, 57, 56)], 4), (3.4, 3.8), up=(0, 0, 1), section=rounded(2, 2, .7, 3))
        for k in range(4):
            block(ink, 'steel', 0, 56 + k * .5, 47 + k * 2.3, 8, .8, .9, .2, rx=-.25)
    with layer('lever'):
        # A big loop that the gloved fingers close inside.
        with raked():
            sweep(c, 'cast', curve([(0, y, z) for y, z in ((-22, -106), (-36, -105), (-44, -94), (-40, -82), (-46, -79), (-72, -77), (-108, -71), (-130, -59),
                                                          (-139, -36), (-134, -14), (-124, 0))], 4), (2.4, 6), up=(0, 0, 1), section=rounded(2, 2, .8, 4))
        block(c, 'cast', 0, -22, -92, 9, 10, 26, 2)
        sweep(ink, 'steel', curve([(0, -14, -62), (0, -24, -63), (0, -32, -67)], 3), (2.4, 3), up=(0, 0, 1), section=rounded(2, 2, .8, 3))
    with layer('load'):
        rod(brass, 'brass', -190, -44, 6, 50, 26)
        round_tip(copper, -214, 5.6, -44, 26, 18)


def double_barrel():
    c, red, pin_c = 0x7d776c, 0x57301b, 0x4a4741
    grip(dark_walnut, 'wood', walnut, 'wood')
    wood_stock(red)
    guard(pin_c, 1, 'cast', 5)
    plate(c, 'cast', [(46, -2), (42, 22), (24, 36), (0, 42), (-30, 43), (-34, 60), (-42, 62), (-44, 14), (-132, 10), (-140, 2), (-140, -8), (-128, -17), (-56, -17), (-48, -26),
                      (-40, -38), (28, -38), (40, -20)], -21, 21, 3, segments=2)
    tower(c, 'cast', [(-39, -2, 26.4, 40), (-32, -2, 24, 40), (-24, -2, 21, 40)], .5, 28)
    if not low():
        both(0x8d8678, 'cast', [(-38, -8), (-38, 34), (6, 32), (28, 14), (28, -8)], 20.4, 1.3, .8)
        for s in (-1, 1):
            for z, y, t, g in ((-8, 14, 7, 11), (-28, 16, -6, 9), (16, 4, 6, 6), (-90, -4, 6, 6), (-116, -4, -6, 6)):
                scroll(0x4b463d, s * 21.9 if z > -60 else s * 21.2, y, z, t, g)
        # Opening lever on the tang.
        plate(0x5a564d, 'cast', [(-6, 0), (6, 0), (4, 30), (6, 40), (0, 44), (-6, 40), (-4, 30)], 42.6, 45.4, .9, 'y')
    pin(pin_c, 'cast', 0, 0, -130, 5.4, 44, n=20)
    screws(pin_c, -60, -4, 21, 3)
    with layer('barrels'):
        for s in (-1, 1):
            lathe(blued, 'steel', [(-562, 11.4), (-561, 12), (-240, 12.6), (-120, 14.6), (-45, 15.4)], 'z', 36, x=s * 12.6, y=36)
            bore(blued, -563, 36, 9.2, 2.6, x=s * 12.6, n=32)
            lathe(0x0a0a0a, 'rubber', [(-45, 9.6), (-44.4, 9.4)], 'z', 24, x=s * 12.6, y=36, exact=True)
            lathe(silver, 'bright', [(-45.2, 14.6), (-44.6, 14.6), (-44.6, 10), (-45.2, 10)], 'z', 28, x=s * 12.6, y=36)
        plate(blued, 'steel', [(-560, 45), (-46, 49), (-46, 53), (-560, 50)], -4.4, 4.4, .8)
        plate(blued, 'steel', [(-556, 22), (-150, 22), (-150, 30), (-556, 28)], -4, 4, .8)
        if not low():
            for k in range(46):
                block(0x15171a, 'steel', 0, 52.9 - .064 * k, -52 - k * 11, 6.4, .7, 5.4, .15)
        lathe(brass, 'brass', [(-2, 1.4), (1.4, 2.1), (3.4, 1.7), (4.4, .4)], 'y', 14, y=50, z=-552)
        oval(red, 'wood', [(-380, 3, 25, 31), (-374, 3, 30, 35), (-360, 3, 32, 36), (-200, 3, 32, 36), (-166, 5, 29, 32), (-146, 8, 26, 26), (-142, 9, 22, 23)], .58, 40)
    with layer('motion'):
        for s in (-1, 1):
            sweep(pin_c, 'cast', curve([(s * 9, 34, 18), (s * 9.5, 46, 26), (s * 10.5, 54, 35), (s * 11, 58, 45)], 4), (3, 3.6), up=(0, 0, 1),
                  section=rounded(2, 2, .7, 3))
            for k in range(4):
                block(ink, 'steel', s * 11, 57 + k * .6, 37 + k * 2.2, 7, .8, .8, .2, rx=-.3)
    with layer('load'):
        for s in (-1, 1):
            shell(-79, 36, s * 12.6)


items = {'Rifle': rifle, 'Scoped rifle': scoped_rifle, 'Shotgun': shotgun, 'Lever-action': lever_action, 'Double-barrel': double_barrel}
