"""Things that stand about the city: the air-dropped crate, the mariachi
speaker, the charging pad's post and the entrance to a building that has only
a door. Ground at y 0.
"""
from shapes import *

pack = 'gear'


def supply_crate():
    """0.9 by 0.56 by 0.49: a ribbed drop container, its lid strapped shut."""
    drab_, dark_ = 0x5d6642, 0x434a30
    with dusty(lambda x, y, z: .7 * step(120, 0, y)):
        for x in (-300, 0, 300):
            block(0x8a6a42, 'timber', x, 22, 0, 90, 44, 540, 3)
        plate(drab_, 'enamel', rounded(872, 532, 26, 5), 44, 372, 6, 'y', segments=2)
        plate(dark_, 'enamel', rounded(900, 560, 30, 5), 366, 392, 5, 'y', segments=2)
        plate(drab_, 'enamel', rounded(892, 552, 30, 5), 394, 462, 9, 'y', segments=2)
    if not low():
        for s in (-1, 1):
            for k in range(7):
                block(drab_, 'enamel', -330 + k * 110, 205, s * 267, 34, 290, 12, 4, 2)
            for k in range(4):
                block(drab_, 'enamel', s * 437, 205, -180 + k * 120, 12, 290, 34, 4, 2)
        for k in range(5):
            block(drab_, 'enamel', 0, 463, -200 + k * 100, 760, 10, 30, 3, 2)
    for sx in (-1, 1):
        for sz in (-1, 1):
            with at(sx * 424, 0, sz * 254):
                block(0x2c3022, 'steel', 0, 76, 0, 62, 64, 62, 5, 2)
                block(0x2c3022, 'steel', 0, 440, 0, 62, 54, 62, 5, 2)
    for s in (-1, 1):
        for x in (-250, 250):
            block(0x8d9498, 'steel', x, 352, s * 284, 60, 40, 9, 2)
            block(0x33373a, 'steel', x, 396, s * 287, 42, 76, 9, 3, 2)
        # Rope handles through steel eyes.
        for z in (-90, 90):
            lathe(0x8d9498, 'steel', [(0, 24), (8, 24), (10, 16)] if s > 0 else [(-10, 16), (-8, 24), (0, 24)], 'x', 18, x=s * 444, y=300, z=z)
        pipe(0xcdbb8f, 'cloth', [(s * 448, 300, -90), (s * 480, 262, -76), (s * 488, 246, 0), (s * 480, 262, 76), (s * 448, 300, 90)], 13, 10, 5)
        # A stencilled panel on each long side.
        with at(0, 0, 0, ry=0 if s > 0 else pi):
            with at(0, 208, 0):
                flat(plate(0xe2d9b4, 'paint', rounded(248, 130, 8, 3), 274.5, 276, 0, 'z'))
                print_(0x2a2c1f, 'M249 AMMO', 0, 24, 276.6, 39, 1, 'paint', axis='z')
                print_(0x8c2418, '800 RDS LINKED', 0, -34, 276.6, 25, 1, 'paint', axis='z')
    # Two webbing belts right round, and the riser ring they meet at.
    for x in (-150, 150):
        strap([(x, 50, 292), (x, 300, 294), (x, 440, 294), (x, 474, 262), (x, 476, 0), (x, 474, -262), (x, 440, -294), (x, 300, -294), (x, 50, -292)], 48, 5, 0x3c4042)
        block(zinc, 'steel', x, 480, 60, 62, 10, 40, 3)
    sweep(zinc, 'steel', [(44 * cos(tau * k / 24), 486, -80 + 44 * sin(tau * k / 24)) for k in range(24)], 7, 8, closed=True)
    # Two belts of linked rounds laid over the lid.
    if not low():
        for j, z0 in enumerate((130, 190)):
            for k in range(34):
                x = -120 + k * 12.6
                with at(x, 480 + 3 * sin(k * .5 + j), z0 + 8 * sin(k * .22 + j)):
                    lathe(0xb58a3e, 'brass', [(-25, 3.6), (-20, 3.8), (-14, 5.8), (25, 5.8), (26, 4)], 'z', 8)
                    lathe(0xa85f38, 'brass', [(-46, .6), (-38, 2), (-25, 3.2)], 'z', 8)
    lathe(0x17191a, 'polymer', [(464, 34), (486, 34), (492, 28)], 'y', 20, x=320, z=-160)
    with layer('strobe'):
        lathe(0xffffff, 'glow', [(492, 27), (512, 24), (528, 12), (531, 2)], 'y', 18, x=320, z=-160)
    # The parachute, collapsed beside it, and its lines.
    n, m = (14, 5) if low() else (44, 14)
    ring_ = []
    for i in range(m + 1):
        t = i / m
        row = []
        for j in range(n):
            a = tau * j / n
            r = (690 + 70 * sin(3 * a + 1) + 40 * sin(7 * a)) * t
            fold = 34 * sin(a * 16) * t * (1 - t * .4) + 60 * n3(cos(a) * t * 3, sin(a) * t * 3, 2, 1, 5)
            y = 150 * (1 - t ** 1.7) * (.7 + .3 * sin(2 * a + .6)) + fold * (1 - t) ** .5 + 8 + 14 * t * abs(sin(a * 8))
            row.append((-880 + r * cos(a), max(5, y), 330 + .74 * r * sin(a)))
        ring_.append(row)
    ring_[0] = [(-880 + 3 * cos(tau * j / n), 158, 330 + 3 * sin(tau * j / n)) for j in range(n)]
    under = [[(x, 2, z) for x, y, z in ring_[-1]]]
    tint(solid(0xb9bda0, 'cloth', ring_ + under, 0, smooth=1.2), lambda x, y, z: mix(0xc9cbb0, 0x8f9675, .5 + .5 * sin(atan2(z - 330, x + 880) * 8)))
    for k in range(6):
        a = -.9 + k * .36
        pipe(0xd9d2b8, 'cloth', [(-60 + 14 * k, 486, -70), (-300, 482, 20 + 14 * k), (-480, 300 - 20 * k, 90 + 20 * k), (-560 - 24 * k, 90, 170 + 40 * k), (-880 + 560 * cos(a), 40, 330 + 420 * sin(a))], 4, 5, 4)
    # An orange marker panel staked out in front.
    with at(1150, 0, 100, ry=.3):
        sheet(0xf2592b, 'cloth', lambda u, v: ((u - .5) * 1700, 9 + 7 * n3(u * 9, v * 4, 0, 1, 2) + 5 * sin(u * 24), (v - .5) * 590), 26, 9, 3, smooth=1.1)
        for sx in (-1, 1):
            for sz in (-1, 1):
                pipe(0xd9d2b8, 'cloth', [(sx * 840, 10, sz * 286), (sx * 900, 26, sz * 320), (sx * 930, 4, sz * 336)], 4, 5, 3)
                bar(zinc, 'steel', (sx * 926, 0, sz * 334), (sx * 940, 60, sz * 342), 6, 6)


def mariachi():
    """A painted boombox, 0.56 by 0.27 by 0.2, sounding toward +z."""
    red, green, gold_ = 0xc22a20, 0x1f8a4c, 0xe8b52e
    with at(0, 128, 0):
        plate(red, 'enamel', rounded(548, 236, 34, 6), -90, 90, 10, 'z', segments=3)
        plate(0x1b1d1f, 'polymer', rounded(512, 200, 24, 5), 89, 95, 2.5, 'z', segments=2)
        for s in (-1, 1):
            with at(s * 168, -6, 95):
                # A ring, the cone sunk in it and the dome in the middle.
                lathe(gold_, 'bright', [(-1, 88), (16, 91), (22, 87), (22, 79), (1, 78)], 'z', 40, smooth=.6)
                lathe(0x24282b, 'rubber', [(1.5, 77.5), (17, 78.5), (21, 73), (17, 66), (4, 33)], 'z', 40, smooth=.9)
                lathe(0xd6d2c6, 'bright', [(3, 33), (9, 28), (14, 16), (16, 2)], 'z', 28, smooth=1)
                if not low():
                    for k in range(8):
                        a = tau * k / 8
                        with at(83 * cos(a), 83 * sin(a), 22, rz=a):
                            block([green, 0xf4ead2, red][k % 3], 'enamel', 0, 0, 0, 14, 20, 2.4, 1)
        # Middle: a tuning window, keys and a lit dial.
        block(0xf6d98a, 'glow', 0, 58, 95.5, 108, 26, 3, 0)
        if not low():
            for k in range(9):
                block(0x5a3a12, 'paint', -44 + k * 11, 58, 97.4, 1.6, 12 if k % 2 else 18, .6, 0)
            block(red, 'paint', 18, 58, 97.8, 2.4, 24, .8, 0)
        for k in range(5):
            block(0xd6d2c6, 'bright', -46 + k * 23, -78, 98, 18, 14, 10, 2, 1)
        for s in (-1, 1):
            lathe(gold_, 'bright', [(0, 19), (12, 18), (14, 14), (14.5, 2)], 'z', 24, x=s * 32, y=14, z=95, shape=lambda a, u: 1 + .03 * cos(a * 12))
        print_(0xf4ead2, 'FIESTA', 0, -34, 95.6, 22, 1, 'paint', axis='z')
        # Zarape stripes over the top and ends, a fringe under the handle.
        hues = [green, 0xf4ead2, red, gold_, 0x2f6fc0, 0xe8447a, green, gold_]
        for k, c in enumerate(hues):
            block(c, 'enamel', -204 + k * 58, 118.6, 0, 50, 2.6, 150, .8)
        for s in (-1, 1):
            for k, c in enumerate((green, 0xf4ead2, gold_)):
                block(c, 'enamel', s * 274.4, 40 - k * 40, 0, 2.6, 30, 130, .8)
            block(0x33373a, 'steel', s * 196, 128, 0, 34, 28, 40, 4, 2)
            for z in (-60, 60):
                lathe(0x17191a, 'rubber', [(-128, 14), (-116, 18)], 'y', 14, x=s * 210, z=z)
        pipe(0xd6d2c6, 'bright', [(-196, 134, 0), (-196, 158, 0), (-176, 172, 0), (176, 172, 0), (196, 158, 0), (196, 134, 0)], 9, 12, 5)
        bar(0x24282b, 'rubber', (-120, 172, 0), (120, 172, 0), 14, 14)
        # Whip aerial, folded along the back.
        bar(0xd6d2c6, 'bright', (-240, 122, -78), (200, 140, -80), 3, 8)
        ball(0xd6d2c6, 'bright', 202, 140, -80, 6, 10)


def charger():
    """A landing pad, 5.2 m square, and the post beside it at x 3300. The post's
    lamp is `on` or `off`; the socket it feeds an aircraft from hangs on its side."""
    slab, yellow_ = 0x6d7072, 0xe8b92c
    grey = lambda x, y, z: mix(0x7b7e80, 0x5c5f61, .5 + .5 * n3(x, y, z, .0011, 9))
    worn = lambda x, y, z: mix(yellow_, 0x86795a, .7 * step(.12, .5, n3(x, y, z, .007, 4)))

    def paint_(points, y=40):
        s = tint(flat(plate(yellow_, 'paint', points, y, y + 1.4, 0, 'y')), worn)
        s.fine = 110
    # Four cast slabs with tooled joints, a steel edge round them.
    for sx in (-1, 1):
        for sz in (-1, 1):
            with at(sx * 1298, 0, sz * 1298):
                s = tint(plate(slab, 'concrete', rounded(2588, 2588, 24, 2), 0, 40, 5, 'y', segments=2), grey)
                s.fine = 170
    block(0x2c2f31, 'rubber', 0, 16, 0, 5180, 30, 12, 0)
    block(0x2c2f31, 'rubber', 0, 16, 0, 12, 30, 5180, 0)
    for q in (-1, 1):
        block(0x7f8689, 'galvanised', q * 2602, 20, 0, 10, 46, 5214, 2)
        block(0x7f8689, 'galvanised', 0, 20, q * 2602, 5214, 46, 10, 2)
        for o, w, l in ((2430, 180, 5040), (2230, 44, 4504)):
            with at(q * o, 0, 0):
                paint_([(-w / 2, -l / 2), (w / 2, -l / 2), (w / 2, l / 2), (-w / 2, l / 2)])
            l -= 2 * w
            with at(0, 0, q * o):
                paint_([(-l / 2, -w / 2), (l / 2, -w / 2), (l / 2, w / 2), (-l / 2, w / 2)])
    # The flash, inside a ring.
    n = 24 if low() else 72
    for k in range(n):
        a, b = tau * k / n, tau * (k + 1.02) / n
        paint_([(1630 * cos(a), 1630 * sin(a)), (1630 * cos(b), 1630 * sin(b)), (1520 * cos(b), 1520 * sin(b)), (1520 * cos(a), 1520 * sin(a))])
    paint_([(120, -1250), (-620, 170), (-60, 170), (-220, 1250), (620, -240), (40, -240), (470, -1250)])
    # A lamp let into each corner and the middle of each side.
    for x in (-1, 0, 1):
        for z in (-1, 0, 1):
            if x or z:
                lathe(0x7f8689, 'galvanised', [(38, 74), (46, 72), (50, 58)], 'y', 24, x=x * 2060, z=z * 2060)
                lathe(0xd8f2ff, 'glow', [(46, 56), (54, 46), (57, 3)], 'y', 20, x=x * 2060, z=z * 2060)

    with at(3300, 0, 0):
        with dusty(lambda x, y, z: .5 * step(160, 0, y)):
            plate(0x74777a, 'concrete', rounded(760, 660, 30, 3), 0, 90, 10, 'y', segments=2)
        for s in (-1, 1):
            for z in (-1, 1):
                bolt(s * 262, 90, z * 210, 14)
        plate(0xe4e6e5, 'enamel', rounded(450, 350, 46, 6), 90, 1420, 12, 'y', segments=3)
        plate(0x2a2e31, 'enamel', rounded(470, 370, 54, 6), 90, 250, 8, 'y', segments=2)
        plate(0x2a2e31, 'enamel', rounded(478, 378, 56, 6), 1410, 1530, 20, 'y', segments=3)
        # The face towards the pad: a dark window with its lamp, the socket below.
        with at(-226, 0, 0, ry=-pi / 2):
            with at(0, 1120, 0):
                plate(0x17191b, 'polymer', rounded(290, 480, 26, 5), 0, 8, 3, 'z', segments=2)
                plate(0x101c24, 'lens', rounded(246, 170, 12, 4), 8, 10, .6, 'z')
                print_(0x9fe6c0, 'CHARGE', 0, 26, 10.4, 34, 1, 'paint', axis='z')
                print_(0x9fe6c0, '63V 90A', 0, -26, 10.4, 24, 1, 'paint', axis='z')
                for name, c in (('on', 0x55f08a), ('off', 0xff3a28)):
                    with layer(name):
                        plate(c, 'glow', rounded(210, 34, 14, 5), 8, 14, 0, 'z')
                        with at(0, 170, 0):
                            plate(c, 'glow', rounded(210, 60, 18, 5), 8, 15, 0, 'z')
            for k in range(3):
                block(0x2a2e31, 'polymer', 0, 760 - k * 26, 3, 260, 10, 8, 2)
            with at(0, 480, 0):
                plate(0xe8b92c, 'enamel', rounded(270, 200, 14, 4), 0, 3, 1, 'z')
                flat(plate(0x1b1c1d, 'paint', [(16, 76), (-52, -12), (-6, -12), (-20, -76), (52, 14), (4, 14), (40, 76)], 3, 4, 0, 'z'))
        # The plug in its holster on the side, and the cable coiled under it.
        with at(0, 930, 192):
            plate(0x17191b, 'polymer', rounded(180, 240, 40, 5), 0, 40, 10, 'z', segments=2)
            lathe(0x24282b, 'polymer', [(40, 62), (96, 58), (120, 44), (150, 40)], 'z', 24, y=20)
            pipe(0x17191b, 'rubber', [(0, 20, 150), (0, 0, 196), (0, -80, 204), (0, -200, 150), (30, -330, 90)], 24, 12, 5)
        for k in range(1 if low() else 4):
            n = 20 if low() else 40
            sweep(0x1b1d1f, 'rubber', [((190 + 9 * k) * sin(tau * j / n), 560 + (215 + 9 * k) * cos(tau * j / n), 214 + 26 * k + 6 * sin(3 * tau * j / n)) for j in range(n)], 15, 9, closed=True)
        block(0x7f8689, 'steel', 0, 760, 250, 120, 26, 140, 5, 2)
        block(0x7f8689, 'steel', 0, 790, 318, 120, 60, 12, 4, 2)
        # The run out to the pad's edge, under a rubber ramp.
        pipe(0x1b1d1f, 'rubber', [(-60, 370, 250), (-120, 180, 300), (-260, 60, 360), (-460, 58, 400), (-760, 60, 420), (-1000, 58, 380)], 15, 9, 5)
        block(0xd8a21c, 'rubber', -640, 48, 412, 190, 26, 170, 9, 2, ry=-.05)
        with at(-1040, 60, 372, ry=.3):
            lathe(0x24282b, 'polymer', [(-80, 20), (-60, 40), (30, 44), (36, 36), (90, 34), (94, 26)], 'x', 20)


def entrance():
    """The door to a building whose rooms are elsewhere: a free-standing portal of
    glazed double doors, 2.6 m wide and 3.22 high, under an orange canopy. The
    street is toward +z; the back is the same, as people walk round it."""
    frame_, dark_, coral = 0x565d61, 0x24292c, 0xd87a34
    with dusty(lambda x, y, z: .55 * step(420, 0, y)):
        plate(0x8d8f8c, 'concrete', rounded(2720, 620, 30, 3), 0, 34, 6, 'y', segments=2).fine = 90
        for s in (-1, 1):
            block(frame_, 'steel', s * 1240, 1627, 0, 150, 3186, 300, 8, 2).grain = 'y'
            block(dark_, 'steel', s * 1240, 170, 0, 162, 270, 312, 6, 2)
        block(frame_, 'steel', 0, 3130, 0, 2620, 190, 300, 8, 2).grain = 'x'
        block(frame_, 'steel', 0, 2440, 0, 2340, 90, 210, 5, 2).grain = 'x'
        block(0xa7acae, 'galvanised', 0, 42, 0, 2330, 16, 210, 4)
    if not low():
        for k in range(9):
            block(0x5f6568, 'galvanised', 0, 51, -80 + k * 20, 2320, 3, 7, 1)
    for f in (0, 1):
        with at(ry=pi * f):
            # The transom, with its lit sign.
            plate(0x1a2529, 'enamel', [(-1160, 2486), (1160, 2486), (1160, 3034), (-1160, 3034)], 60, 72, 1, 'z').fine = 90
            with at(0, 2760, 74):
                plate(dark_, 'enamel', rounded(1500, 330, 30, 5), 0, 46, 8, 'z', segments=2)
                plate(0xffe9bd, 'glow', rounded(1450, 280, 20, 5), 46, 47, 0, 'z')
                print_(0x20272a, 'ENTRANCE', 0, 0, 48, 176, 1, 'paint', .19, axis='z')
            for s in (-1, 1):
                with at(s * 583, 0, 0):
                    # One leaf: stiles and rails round two panes.
                    for x in (-541, 541):
                        block(dark_, 'steel', x, 1222, 60, 84, 2340, 58, 5, 2)
                    for y, h in ((190, 276), (1010, 90), (2340, 104)):
                        block(dark_, 'steel', 0, y, 60, 1000, h, 54, 5, 2)
                    block(0xa7acae, 'bright', 0, 190, 90, 940, 230, 4, 1)
                    for lo_, hi_ in ((330, 966), (1054, 2290)):
                        # What shows through it: a lit ceiling far in, a dim floor.
                        g_ = plate(0x31434a, 'enamel', [(-500, lo_), (500, lo_), (500, hi_), (-500, hi_)], 50, 62, 0, 'z')
                        g_.fine = 70
                        tint(g_, lambda x, y, z: mix(mix(0x1d2628, 0x3c4a4c, step(300, 1200, y)), 0xc9b98e, .75 * step(1560, 1700, y) * step(2060, 1900, y) * step(.35, .65, .5 + .5 * sin(x * .0125 + 1))))
                    # The pull: a long bright bar on two standoffs.
                    X = -s * 420
                    lathe(0xc9cdce, 'bright', [(820, 14), (824, 18), (1636, 18), (1640, 14)], 'y', 18, x=X, z=150)
                    for y in (900, 1560):
                        bar(0xc9cdce, 'bright', (X, y, 86), (X, y, 150), 10, 12)
                        lathe(0xc9cdce, 'bright', [(86, 22), (94, 20)], 'z', 16, x=X, y=y)
                    if not low():
                        for y in (240, 1222, 2210):
                            lathe(0xa7acae, 'steel', [(y - 70, 13), (y + 70, 13)], 'y', 14, x=s * 588, z=94)
                        block(0x9aa0a2, 'enamel', s * 300, 2350, 104, 330, 62, 44, 8, 2)
                        bar(0x9aa0a2, 'steel', (s * 180, 2384, 118), (s * -40, 2420, 150), 8, 8)
            if not low():
                # A paper notice and the opening hours.
                with at(-560, 1430, 63.5, rz=.03):
                    flat(plate(0xe9e2cc, 'paper', rounded(300, 400, 4, 2), 0, 1.5, 0, 'z'))
                    print_(0xa8281c, 'SAFE', 0, 110, 2, 78, 1, 'paper', axis='z')
                    print_(0xa8281c, 'INSIDE', 0, 10, 2, 60, 1, 'paper', axis='z')
                    print_(0x2b2e30, 'KEEP SHUT', 0, -96, 2, 38, 1, 'paper', axis='z')
                with at(700, 1500, 63.5):
                    print_(0xe8e4d8, 'OPEN', 0, 60, 0, 60, 1, 'paint', axis='z')
                    print_(0xe8e4d8, '24 HOURS', 0, -20, 0, 42, 1, 'paint', axis='z')
    # The canopy: a folded steel tray on two brackets, lamps let into its underside.
    with dusty(lambda x, y, z: .4 * step(3340, 3390, y)):
        plate(coral, 'enamel', rounded(3140, 1640, 24, 4), 3232, 3400, 8, 'y', segments=2).fine = 90
        plate(mix(coral, 0, .35), 'enamel', rounded(3060, 1560, 14, 3), 3398, 3402, 0, 'y').fine = 160
    plate(0xe9e4d6, 'enamel', rounded(3040, 1540, 14, 3), 3226, 3234, 0, 'y').fine = 120
    for x in (-900, 0, 900):
        for z in (-500, 500):
            lathe(0xc9cdce, 'bright', [(3214, 70), (3218, 82), (3228, 84)], 'y', 24, x=x, z=z)
            lathe(0xfff0cc, 'glow', [(3216, 3), (3217, 66), (3222, 68)], 'y', 22, x=x, z=z)
    for s in (-1, 1):
        for z in (-1, 1):
            plate(frame_, 'steel', [(z * 150, 2960), (z * 150, 3230), (z * 640, 3230), (z * 610, 3200)], *sorted((s * 1215, s * 1235)), 3, segments=2)


items = tidy({'Mariachi speaker': mariachi}) | tidy({'Supply crate': supply_crate}, step=60) | tidy({'Charging pad': charger, 'Street entrance': entrance}, step=300, clean=('enamel', 'steel', 'galvanised', 'bright', 'polymer', 'concrete'))
