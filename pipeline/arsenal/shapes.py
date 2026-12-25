"""Equipment the upgrade cases, the aircraft and the street share. No items of
its own: cases.py straps these to a lid, aircraft.py bolts them on.

Same axes as the kit, in millimetres. Each shape says where its origin is.
"""
from craft import *

black, graphite, zinc, bone, signal = 0x1d1f21, 0x33373a, 0x9aa1a4, 0xe2dfd4, 0xc2281d
drab, pale, amber, sun = 0x4a5236, 0xd6c98f, 0xe36a1f, 0xe0a91f
webbing_grey = 0x3c4042


def ball(c, f, x, y, z, r, n=16, squash=1):
    return lathe(c, f, [(r * squash * sin(a), max(.4, r * cos(a))) for a in (pi * (k / 8 - .5) for k in range(9))], 'y', n, x=x, y=y, z=z, smooth=.9)


def bar(c, f, a, b, r, n=10):
    return sweep(c, f, [a, b], r, n, bevel=0)


def pipe(c, f, points, r, n=10, steps=5):
    return sweep(c, f, curve(points, steps), r, n)


def strap(points, w=36, t=2.6, c=webbing_grey, steps=4, up=(1, 0, 0)):
    """Webbing laid over something, along a path square to `up`."""
    s = sweep(c, 'cloth', curve(points, steps), 1, 4, section=[(-w / 2, -t / 2), (w / 2, -t / 2), (w / 2, t / 2), (-w / 2, t / 2)], up=up)
    s.wear = 0
    return s


def bolt(x, y, z, r=6, axis='y', out=1, c=zinc):
    if not low():
        nut(c, x, y, z, r, r * .8, axis, out)


def label(text, x, y, z, h, w=None, back=0xd8d2c0, front=0x26282a, axis='z', side=1):
    """A printed plate: reads from +z (axis z), or from above (axis y)."""
    w = w or len(text) * h * .68 + h
    if axis == 'z':
        with at(x, y, z):
            flat(plate(back, 'paper', rounded(w, h * 1.7, h * .2, 3), 0, .6, 0, 'z'))
            print_(front, text, 0, 0, .8, h, 1, 'paper', axis='z')
    else:
        with at(x, y, z):
            flat(plate(back, 'paper', rounded(w, h * 1.7, h * .2, 3), 0, .6, 0, 'y'))
            print_(front, text, 0, .8, 0, h, 1, 'paper', axis='y')


# ---- aircraft equipment ---------------------------------------------------
def flamethrower():
    """A one-gallon fuel bottle, pump and wand, muzzle to -z. The pump's middle
    is near the origin."""
    red = 0xb3281c
    with at(20, 0, 0):
        dome = [(208 + 62 * sin(a), 62 * cos(a)) for a in (0, .4, .8, 1.15, 1.45)]
        lathe(red, 'enamel', [(-26, 3), (-22, 26), (-8, 50), (14, 61), (32, 62)] + dome, 'z', 32, smooth=.8)
        for z in (40, 200):
            lathe(graphite, 'steel', [(z - 9, 62.4), (z - 8, 65), (z + 8, 65), (z + 9, 62.4)], 'z', 32)
            block(graphite, 'steel', -52, 0, z, 44, 24, 18, 2)
            bolt(-62, 13, z, 6)
        lathe(0xb98f47, 'brass', [(262, 12), (276, 12), (277, 17), (292, 17), (293, 6)], 'z', 16)
        block(graphite, 'cast', 0, -4, -72, 74, 76, 84, 7, 2)
        for k in range(5):
            if not low():
                block(black, 'cast', 0, -4, -100 + k * 14, 80, 82, 5, 1)
        lathe(zinc, 'steel', [(-26, 20), (26, 20)], 'x', 20, x=52, y=-4, z=-72, bevel=2)
        # The wand in its heat shield, a pilot burner alongside.
        lathe(0x8f9699, 'bright', [(-520, 12), (-112, 12)], 'z', 16)
        lathe(graphite, 'steel', [(-420, 19), (-418, 21), (-190, 21), (-188, 19)], 'z', 20)
        if not low():
            for k in range(7):
                for a in range(6):
                    q = tau * (a + .5 * (k % 2)) / 6
                    pin(0x08090a, 'rubber', 20.6 * cos(q), 20.6 * sin(q), -210 - k * 31, 5, 1.6, 'x' if abs(cos(q)) > .7 else 'y', 10, 0)
        lathe(0x54585b, 'cast', [(-582, 25), (-578, 28), (-552, 24), (-520, 17), (-508, 15)], 'z', 24)
        lathe(0x070707, 'rubber', [(-583, 3), (-583, 22), (-570, 20)], 'z', 20)
        pipe(0xb0763a, 'brass', [(30, -30, -110), (34, -30, -170), (34, -26, -420), (30, -20, -530), (16, -10, -574)], 4, 8)
        pipe(black, 'rubber', [(36, 20, -90), (62, 38, -40), (62, 44, 60), (30, 58, 130)], 7, 8)
        block(sun, 'enamel', 0, 66.5, 120, 46, 3, 74, 1)
        print_(0x1b1c1d, 'HOT', 0, 68.2, 120, 24, 1, 'paint', axis='y')


def searchlight():
    """A finned lamp head on a yoke; its glass looks along -z, 101 in front."""
    lathe(graphite, 'cast', [(96, 40), (98, 62), (60, 74), (-40, 88), (-84, 92), (-96, 95), (-101, 95), (-101, 85), (-77, 73), (-52, 37), (-50, 4)], 'z', 36, smooth=.5)
    for k in range(6):
        lathe(graphite, 'cast', [(40 + k * 13, 60), (41 + k * 13, 86 - k * 3), (45 + k * 13, 86 - k * 3), (46 + k * 13, 60)], 'z', 32)
    # The reflector, open to the front, and the lamp in the middle of it.
    lathe(0xe4e8e8, 'bright', [(-54, 4), (-56.5, 32), (-79, 68), (-99, 83), (-100, 85), (-78, 71), (-55, 35), (-52.5, 4)], 'z', 32, smooth=.8)
    lathe(0xfff1cf, 'paint', [(-55, 9), (-66, 15), (-78, 13), (-84, 3)], 'z', 16, smooth=1)
    for a in range(6):
        q = tau * a / 6
        if not low():
            screw(zinc, 88.5 * cos(q), 88.5 * sin(q), -101, 4, 'z', -1)
    # Yoke and clamp to the side that meets the airframe.
    pipe(black, 'steel', [(100, 0, 0), (112, 0, 4), (112, -60, 6), (60, -112, 8), (0, -118, 8), (-60, -112, 8), (-112, -60, 6), (-112, 0, 4), (-100, 0, 0)], 8, 8, 3)
    for s in (-1, 1):
        pin(zinc, 'steel', s * 108, 0, 0, 15, 14, 'x', 14, 2)
    pipe(black, 'rubber', [(0, 40, 96), (0, 60, 130), (30, 40, 160), (70, 10, 150)], 6, 8)


def horn(c=0xd9d6cb, mouth=108, long=190, x=0, y=0, z=0):
    """A re-entrant loudspeaker horn: driver at the origin, mouth toward +z."""
    with at(x, y, z):
        lathe(graphite, 'cast', [(-72, 12), (-70, 42), (-56, 50), (-6, 50), (0, 40)], 'z', 24, smooth=.5)
        lathe(c, 'paint', [(-4, 34), (long * .3, 42), (long * .58, 60), (long * .82, 86), (long * .97, mouth), (long, mouth + 4), (long + 5, mouth + 2), (long + 4, mouth - 4), (long * .85, 78), (long * .62, 48)], 'z', 32, smooth=.8)
        lathe(0x101112, 'polymer', [(long * .6, 3), (long * .6, 50)], 'z', 24)
        lathe(c, 'paint', [(long * .58, 30), (long * .8, 28), (long * .9, 18), (long * .93, 3)], 'z', 20, smooth=.9)
        block(graphite, 'steel', 0, -54, -30, 60, 12, 40, 2)


def winch():
    """An electric drum winch across x, its middle at the origin; line leaves below."""
    for s in (-1, 1):
        plate(0x3f4447, 'cast', [(-70, -72), (70, -72), (78, -20), (58, 62), (-58, 62), (-78, -20)], *sorted((s * 96, s * 112)), 3, segments=2)
        lathe(zinc, 'steel', [(s * 112, 34), (s * 116, 30), (s * 117, 4)][::s], 'x', 20)
    # Steel rope wound on in two layers.
    thread = []
    n = 6 if low() else 23
    for k in range(n):
        q = -92 + k * 184 / n
        thread += [(q, 47), (q + 92 / n, 52), (q + 184 / n - .1, 47)]
    lathe(0x7f8689, 'wire', thread, 'x', 28, smooth=.3)
    lathe(black, 'enamel', [(116, 30), (118, 56), (214, 56), (226, 48), (228, 5)], 'x', 28)
    lathe(graphite, 'cast', [(-228, 5), (-226, 44), (-210, 58), (-150, 60), (-118, 46), (-116, 30)], 'x', 28)
    if not low():
        for k in range(8):
            lathe(black, 'enamel', [(128 + k * 10, 56), (129 + k * 10, 60), (133 + k * 10, 60), (134 + k * 10, 56)], 'x', 28)
    for z in (-60, 60):
        block(0x2b2f31, 'steel', 0, -76, z, 300, 10, 26, 2)
        for x in (-130, 130):
            bolt(x, -70, z, 9)


def hook(x=0, y=0, z=0, c=0xb98f2a):
    with at(x, y, z):
        sweep(c, 'enamel', curve([(0, 46, 0), (0, 20, 0), (16, 2, 0), (22, -22, 0), (6, -42, 0), (-18, -34, 0), (-24, -14, 0)], 5), [7.5] * 20 + [6, 5, 4, 3.5, 3], 10)
        lathe(zinc, 'steel', [(40, 10), (60, 11), (62, 6)], 'y', 14)
        bar(zinc, 'steel', (-20, -10, 0), (8, 16, 0), 2.6, 6)


def pack(w, h, d, text, c=0x2d3134, lamp=0x52e08a, trim=amber):
    """A battery: base at y 0. Ribbed case, handle, connector and charge lamps."""
    plate(c, 'polymer', rounded(w, d, 22, 5), 0, h, 7, 'y', segments=2)
    n = max(3, int(w / 60))
    for s in (-1, 1):
        for k in range(n):
            if low():
                continue
            x = (k - (n - 1) / 2) * (w - 50) / n
            block(0x3a3f43, 'polymer', x, h * .42, s * d / 2, (w - 50) / n - 16, h * .56, 7, 2.4)
    plate(0x23272a, 'polymer', rounded(w - 26, d - 26, 16, 4), h - 1, h + 7, 2.5, 'y')
    pipe(black, 'rubber', [(-w * .24, h + 5, 0), (-w * .22, h + 30, 0), (-w * .1, h + 38, 0), (w * .06, h + 38, 0), (w * .18, h + 30, 0), (w * .2, h + 5, 0)], 9, 10, 4)
    block(trim, 'polymer', w * .36, h + 14, -d * .16, 44, 22, 40, 4, 2)
    for k in (-1, 1):
        pin(0xc49a4e, 'brass', w * .36 + k * 10, h + 26, -d * .16, 5, 8, 'y', 10)
    if not low():
        # Between the two straps that hold it.
        with at(0, h * .42, d / 2 + 4):
            flat(plate(sun, 'paper', rounded(w * .5, h * .36, 4, 3), 0, .6, 0, 'z'))
            flat(print_(0x1c1d1f, text, 0, 0, .9, min(h * .2, w * .45 / (len(text) * .65)), 1, 'paper', axis='z'))
    for k in range(4):
        block(lamp, 'glow', w * .2 + k * 13, h * .8, d / 2 + 1.5, 8, 6, 3, 0)


def turret():
    """A gimballed camera ball, r 90, looking along -z; its deck is at y 95."""
    ball(0x3b4247, 'enamel', 0, 0, 0, 88, 40)
    lathe(0x24282b, 'enamel', [(-7, 89), (-5, 91.5), (5, 91.5), (7, 89)], 'x', 40)
    with at(-22, 8, -84, ry=.1):
        lathe(black, 'steel', [(-14, 26), (-13, 31), (6, 33)], 'z', 28)
        lathe(0x6a1a12, 'lens', [(-9, 3), (-12, 14), (-10, 26)], 'z', 24, smooth=.9)
    with at(36, 22, -76, ry=-.1):
        lathe(black, 'steel', [(-10, 14), (-9, 18), (8, 19)], 'z', 24)
        lathe(0x1b2a3a, 'lens', [(-6, 3), (-8, 8), (-7, 14)], 'z', 20, smooth=.9)
    with at(30, -26, -78, ry=-.1):
        lathe(black, 'steel', [(-6, 8), (-5, 11), (8, 12)], 'z', 18)
        lathe(0x1b2a3a, 'lens', [(-3, 2), (-4, 8)], 'z', 14)
    for s in (-1, 1):
        plate(graphite, 'cast', [(-34, -30), (-20, -44), (20, -44), (34, -30), (40, 70), (28, 88), (-28, 88), (-40, 70)], *sorted((s * 88, s * 104)), 4, segments=2)
        lathe(zinc, 'steel', [(s * 104, 20), (s * 108, 17), (s * 108.5, 3)][::s], 'x', 18)
    lathe(graphite, 'cast', [(72, 60), (74, 104), (88, 106), (96, 96), (97, 6)], 'y', 36)


def grenade():
    """An incendiary can: middle at the origin, spoon to +x."""
    lathe(0x74797b, 'enamel', [(-60, 6), (-60, 28), (-57, 32), (56, 32), (60, 28), (60, 6)], 'y', 24)
    lathe(0x6b3f86, 'enamel', [(25, 32.1), (25.5, 32.6), (46, 32.6), (46.5, 32.1)], 'y', 24)
    lathe(zinc, 'steel', [(60, 13), (64, 14), (78, 11), (82, 5)], 'y', 14)
    sweep(zinc, 'steel', curve([(4, 82, 0), (20, 80, 0), (33, 62, 0), (36, 20, 0), (35, -14, 0)], 3), (2, 7), 6)
    lathe(0xb8bcba, 'bright', [(-1.6, 10), (0, 12), (1.6, 10)], 'z', 14, x=-14, y=70)


def flare(c=0xc3271c, long=300):
    """A hand flare along x, its middle at the origin."""
    a = long / 2
    tint(lathe(c, 'paper', [(-a, 6), (-a, 21), (-a + 3, 23), (a * .62, 23), (a * .64, 22)], 'x', 20), lambda x, y, z: c)
    lathe(bone, 'polymer', [(a * .62, 25), (a * .64, 26), (a * .98, 26), (a, 23), (a, 5)], 'x', 20)
    lathe(0xe5dcc0, 'paper', [(-a * .5, 23.2), (-a * .5 + 1, 23.7), (a * .1, 23.7), (a * .1 + 1, 23.2)], 'x', 20)


def jerrycan(c=0xb3241a, s=1):
    """A pressed steel can: base at y 0, 330 wide, 165 deep, 440 high."""
    out = [(-165, 0), (165, 0), (165, 352), (96, 438), (-120, 438), (-165, 392)]
    plate(c, 'enamel', out, -74, 74, 24, 'z', segments=3)
    if not low():
        for z in (-1, 1):
            for a, b in (((-112, 56), (112, 316)), ((-112, 316), (112, 56))):
                with at(0, 0, z * 73.5):
                    dx, dy = b[0] - a[0], b[1] - a[1]
                    l, q = hypot(dx, dy), atan2(dy, dx)
                    with at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, rz=q):
                        plate(c, 'enamel', rounded(l, 30, 14, 5), -5, 5, 4, 'z', segments=2)
    for z in (-34, 0, 34):
        pipe(c, 'enamel', [(-96, 434, z), (-92, 462, z), (-70, 470, z), (30, 470, z), (54, 462, z), (58, 434, z)], 8, 8, 3)
    with at(122, 408, 0, rz=-.75):
        lathe(black, 'polymer', [(-6, 30), (0, 34), (26, 34), (30, 28), (31, 6)], 'y', 24, shape=lambda a, u: 1 + .03 * cos(a * 12))


def bottle():
    """A barbecue bottle: middle of the tank at the origin, r 145, 505 high."""
    white, band = 0xdcdad0, 0xb8261b
    R = 145
    up = [(100 + 85 * sin(a), R * max(.06, cos(a)) ** .85) for a in (pi / 2 * k / 7 for k in range(8))]
    down = [(-140 - 75 * sin(a), R * max(.06, cos(a)) ** .85) for a in (pi / 2 * k / 7 for k in range(8))][::-1]
    lathe(white, 'enamel', down + [(-90, R), (-74, R)], 'y', 40, smooth=.8)
    lathe(band, 'enamel', [(-74, R - .5), (-73, R + 1), (33, R + 1), (34, R - .5)], 'y', 40)
    lathe(white, 'enamel', [(34, R), (60, R)] + up, 'y', 40, smooth=.8)
    lathe(white, 'enamel', [(-242, 98), (-240, 106), (-200, 102), (-198, 94)], 'y', 32)
    for a in (.5, 2.07, 3.64, 5.21):
        with at(86 * sin(a), 214, 86 * cos(a), ry=a):
            block(white, 'enamel', 0, 0, 0, 62, 76, 8, 3, 2)
    sweep(white, 'enamel', [(88 * sin(tau * k / 28), 254, 88 * cos(tau * k / 28)) for k in range(28)], 9, 8, closed=True)
    lathe(0xb98f47, 'brass', [(180, 24), (206, 24), (208, 16), (232, 16)], 'y', 16)
    lathe(signal, 'polymer', [(232, 10), (234, 32), (246, 32), (250, 24), (251, 4)], 'y', 24, shape=lambda a, u: 1 + .08 * cos(a * 6))
    if not low():
        with at(0, -20, 0):
            curl(print_(0xf2ead2, 'PROPANE', 0, 0, 0, 44, axis='z', f='paint'), R + 1.2, 0, 0, .3)
            curl(print_(0xf2ead2, 'PROPANE', 0, 0, 0, 44, axis='z', f='paint'), R + 1.2, 0, pi, .3)


def rocket(c, long=330):
    """A sky rocket along z, nose at +z, its middle at the origin."""
    lathe(c, 'paper', [(-160, 10), (-160, 40), (-157, 42), (48, 42), (52, 40)], 'z', 20)
    lathe(0xf0e2ba, 'paper', [(-12, 42.2), (-11, 43), (20, 43), (21, 42.2)], 'z', 20)
    lathe(0xf0d28e, 'paper', [(48, 50), (51, 53), (54, 51), (150, 12), (178, 1)], 'z', 20)


def ducted_fan():
    """Four blades in a shroud, r 352, blowing along -z; hub at the origin."""
    n = 44
    shroud = [(-58, 344), (-62, 352), (-58, 362), (-20, 360), (40, 356), (60, 358), (62, 350), (56, 345), (0, 342)]
    lathe(0xb9bfc1, 'galvanised', shroud, 'z', n, smooth=.7)
    for z in (-60, 60):
        sweep(graphite, 'steel', [(357 * cos(tau * k / n), 357 * sin(tau * k / n), z) for k in range(n if not low() else 20)], 8, 6, closed=True)
    for z in (-68, 70):
        for r in (110, 190, 270):
            if not low():
                sweep(0x4a5054, 'wire', [(r * cos(tau * k / 32), r * sin(tau * k / 32), z) for k in range(32)], 2.4, 5, closed=True)
        for k in range(8):
            a = tau * k / 8
            bar(0x4a5054, 'wire', (40 * cos(a), 40 * sin(a), z), (356 * cos(a), 356 * sin(a), z * .9), 3.4, 6)
    lathe(graphite, 'cast', [(-76, 8), (-72, 42), (-40, 54), (54, 54), (64, 40), (66, 5)], 'z', 24)
    for k in range(4):
        with at(rz=tau * k / 4 + .3):
            X = lambda s, v: v * (44 - 12 * s)
            rows = []
            for i in range(7):
                s = i / 6
                r, w, q = 50 + 280 * s, 44 - 10 * s, .62 - .34 * s
                rows.append([(w * a * cos(q) - b * sin(q), r, w * a * sin(q) + b * cos(q)) for a, b in ((-1, 0), (-.4, 5), (.4, 4), (1, 0), (.4, -3), (-.4, -3))])
            tint(solid(0xe3ad32, 'paint', rows, 0, smooth=.9), lambda x, y, z: 0xb8261b if hypot(x, y) > 292 else 0xe3ad32)


def grapnel():
    """Four flukes under a shank; the shank's foot is the origin."""
    lathe(zinc, 'galvanised', [(0, 14), (6, 21), (380, 19), (392, 12)], 'y', 14)
    sweep(zinc, 'galvanised', [(0, 420 + 34 * sin(tau * k / 18), 34 * cos(tau * k / 18)) for k in range(18)], 8, 8, closed=True)
    for k in range(4):
        with at(ry=tau * (k + .5) / 4):
            sweep(zinc, 'galvanised', curve([(0, 36, 0), (0, 6, 40), (0, -4, 110), (0, 30, 180), (0, 110, 216), (0, 150, 214)], 4), [13] * 14 + [11, 10, 8, 7, 5, 3, 2], 8)


def rope_coil(r, turns, h, thick=11, c=0xcdbb8f, seed=1):
    """Coils of rope lying flat, the lowest on y 0."""
    n = 26 if low() else 54
    for k in range(turns):
        q, y = r - (k % 3) * thick * 1.7 + 5 * n3(k * 40, 0, 0, .1, seed), thick + (k // 3) * thick * 1.75
        sweep(mix(c, 0x9c8a5e, .3 * (k % 2)), 'cloth', [((q + 3 * sin(5 * a + k)) * cos(a), y + 2.5 * sin(3 * a + k), (q + 3 * sin(5 * a + k)) * sin(a)) for a in (tau * j / n for j in range(n))], thick, 7, closed=True)


# ---- the mounted gun ------------------------------------------------------
def m249(box=True, yoke=True):
    """The fixed machine gun: middle of the receiver at the origin, bore at
    y 12, muzzle at z -805. No stock; a 200-round box on the left."""
    metal, plastic = 0x2b2e31, 0x1f2224
    # Receiver: a pressed channel with rails, trunnion and end plate.
    body = plate(metal, 'steel', [(-172, -48), (150, -48), (196, -30), (206, 6), (206, 46), (-172, 46)], -31, 31, 3, segments=2)
    if not low():
        for s in (-1, 1):
            plate(metal, 'steel', [(-150, 6), (170, 6), (170, 20), (-150, 20)], *sorted((s * 30, s * 35)), 1.2)
            plate(metal, 'steel', [(-140, -40), (100, -40), (116, -16), (-140, -16)], *sorted((s * 30, s * 33.4)), 1.4)
            for z, y in ((-128, -29), (-40, -29), (60, -29), (150, -14), (184, 28), (-160, 34)):
                screw(0x565b5e, s * 33, y, z, 4.4, 'x', s)
    block(metal, 'steel', 0, 4, -176, 66, 92, 26, 3, 2)
    # Buffer and back plate with twin spade grips.
    lathe(metal, 'steel', [(204, 25), (246, 25), (252, 20), (253, 4)], 'z', 24)
    plate(metal, 'steel', rounded(76, 104, 14, 4), 206, 216, 2, 'z')
    for s in (-1, 1):
        pipe(plastic, 'polymer', [(s * 26, 40, 214), (s * 34, 44, 250), (s * 36, 34, 282), (s * 36, -34, 282), (s * 34, -44, 250), (s * 26, -40, 214)], 12.5, 12, 4)
    block(0x7b1d16, 'polymer', 0, 0, 262, 26, 34, 10, 3, 2)
    # Feed cover: ribbed lid on a hinge, a rail on top, a latch behind.
    lid = plate(metal, 'steel', [(-150, 46), (118, 46), (132, 56), (118, 78), (-132, 82), (-150, 70)], -35, 35, 4, segments=2)
    lathe(0x565b5e, 'steel', [(-39, 7), (39, 7)], 'x', 14, y=52, z=-154, bevel=1)
    block(metal, 'steel', 0, 84, -10, 22, 10, 210, 1.4)
    if not low():
        for k in range(17):
            block(metal, 'steel', 0, 90.5, -106 + k * 12, 21, 5, 6, .8)
        for s in (-1, 1):
            block(metal, 'steel', s * 24, 80, -10, 7, 5, 190, 1.6)
    for s in (-1, 1):
        block(plastic, 'polymer', s * 37, 60, 112, 9, 16, 26, 3)
    # Rear sight.
    for s in (-1, 1):
        block(metal, 'steel', s * 13, 104, 84, 5, 24, 22, 1.4)
    lathe(metal, 'steel', [(82, 5), (82, 10), (86, 10), (86, 5)], 'z', 18, y=104)
    pin(0x565b5e, 'steel', 24, 102, 84, 8, 10, 'x', 16)
    # Charging handle on the right.
    pipe(metal, 'steel', [(32, 12, 60), (46, 12, 62), (54, 8, 66), (76, 2, 72)], 6, 8, 3)
    ball(plastic, 'polymer', 80, 1, 73, 10, 14)
    # Heat shield, slotted, over the barrel.
    lathe(plastic, 'steel', [(-420, 21), (-418, 25), (-190, 27), (-186, 24)], 'z', 28, y=14)
    if not low():
        for k in range(8):
            for a in (.6, 1.57, 2.54):
                with at(0, 14, -214 - k * 25):
                    with at(25.6 * cos(a), 25.6 * sin(a), 0, rz=a - pi / 2):
                        plate(0x08090a, 'rubber', rounded(7, 15, 3.4, 4), -.6, .9, 0, 'y')
    # Barrel, gas tube and block, flash hider.
    lathe(0x34383b, 'steel', [(-742, 10.5), (-740, 12), (-560, 12.5), (-556, 15), (-520, 15), (-516, 13.5), (-190, 17)], 'z', 24, y=12)
    lathe(metal, 'steel', [(-545, 9), (-543, 12), (-200, 12)], 'z', 18, y=-24)
    plate(metal, 'steel', [(-562, -40), (-516, -40), (-510, -24), (-514, 34), (-562, 34)], -17, 17, 3, segments=2)
    lathe(0x565b5e, 'steel', [(-586, 6), (-584, 10), (-562, 11)], 'z', 14, y=-24)
    hider = lathe(metal, 'steel', [(-740, 15), (-744, 17.5), (-796, 18.5), (-805, 17.5), (-805, 10.5), (-780, 9)], 'z', 24, y=12)
    if not low():
        for a in range(5):
            q = pi / 2 + tau * a / 5 + .3
            with at(17.4 * cos(q), 12 + 17.4 * sin(q), -772, rz=q - pi / 2):
                plate(0x060606, 'rubber', rounded(5, 40, 2.4, 4), -.5, 1.3, 0, 'y')
    lathe(0x050505, 'rubber', [(-803, 2), (-803, 9.8)], 'z', 16, y=12)
    # Front sight between ears.
    block(metal, 'steel', 0, 30, -640, 26, 22, 24, 2)
    for s in (-1, 1):
        plate(metal, 'steel', [(-652, 36), (-626, 36), (-630, 78), (-644, 78)], *sorted((s * 11, s * 14)), 1)
    lathe(metal, 'steel', [(38, 2.4), (66, 2), (67, 1)], 'y', 10, z=-638)
    # Carrying handle.
    pipe(plastic, 'polymer', [(8, 30, -206), (16, 70, -214), (18, 92, -236), (18, 96, -290), (18, 92, -340)], 9.5, 12, 4)
    # Folded bipod.
    for s in (-1, 1):
        pipe(metal, 'steel', [(s * 15, -38, -536), (s * 19, -42, -470), (s * 19, -46, -330), (s * 17, -48, -250)], 6.5, 8, 3)
        block(plastic, 'rubber', s * 17, -49, -238, 18, 9, 30, 2.5)
    if box:
        c = 0x57613c
        plate(c, 'polymer', [(-128, -108), (44, -108), (52, -100), (52, 26), (44, 32), (-120, 32), (-128, 24)], -148, -52, 6, segments=2)
        plate(0x4a5434, 'polymer', [(-132, 24), (56, 24), (56, 40), (-132, 40)], -152, -48, 4, segments=2)
        if not low():
            for k in range(5):
                block(c, 'polymer', -148.5, -42, -106 + k * 34, 5, 104, 12, 2.4)
            with at(-151.4, -40, -38, ry=-pi / 2):
                flat(plate(0xcfc48e, 'paint', rounded(118, 40, 4, 3), 0, .5, 0, 'z'))
                flat(print_(0x23261c, '200 RDS', 0, 0, .8, 19, 1, 'paint', axis='z'))
        # The belt: cases, bullets and links, up out of the box and in.
        path = curve([(-104, 34, -36), (-98, 62, -36), (-80, 76, -36), (-58, 72, -36), (-40, 60, -36), (-30, 56, -36)], 6)
        run, last = [], None
        for p in path:
            if last is None or hypot(p[0] - last[0], p[1] - last[1]) > 12.4:
                run.append(p)
                last = p
        for x, y, z in run:
            lathe(0xb58a3e, 'brass', [(24, 4.2), (25, 5.6), (-14, 5.6), (-20, 3.8), (-25, 3.6)][::-1], 'z', 10, x=x, y=y, z=z)
            lathe(0xa85f38, 'brass', [(-46, .6), (-38, 2), (-25, 3.2)], 'z', 10, x=x, y=y, z=z)
            if not low():
                lathe(0x4e5356, 'steel', [(-6, 6.2), (2, 6.2)], 'z', 10, x=x, y=y, z=z)
    if yoke:
        for s in (-1, 1):
            plate(0x6f7679, 'cast', [(-90, -62), (-10, -62), (-14, 0), (-34, 26), (-66, 26), (-86, 0)], *sorted((s * 36, s * 46)), 2.4, segments=2)
            lathe(zinc, 'steel', [(s * 46, 13), (s * 51, 11), (s * 52, 3)][::s], 'x', 16, z=-50)
        block(0x6f7679, 'cast', 0, -60, -50, 92, 12, 80, 3, 2)
