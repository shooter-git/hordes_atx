"""A firefighter's thermal imaging camera. A fictional design: no maker's shape,
name or mark, and only the outside.

The right glove closes on the shared grip (kit.grip). The lens looks along -z.
The screen, a part of its own, faces the player from the bottom of a deep
rubber hood: src/hands.ts paints its picture and puts it out with the battery.
"""
from shapes import *

pack = 'gear'

yellow, soot, mould = 0xd0b41c, 0x2b2822, 0x202224
skin_, lifted = 0x191b1c, 0x2a2d2f
silver_tape, red = 0xa9ada6, 0xb3241a
# The middle of the screen, and how wide and high its glass is.
MIDDLE, GLASS, W, H = 50, 43, 88, 66


def tube(c, f, rows, bevel=1, segments=2, n=6, closed=False, limit=.5, smooth=.62, lean=0):
    """Loft of round-cornered rectangles along z: (z, y, width, height, corner).
    lean slants each ring, millimetres of z for one of height."""
    if low():
        n = 3
    return solid(c, f, [[(x, y + cy, z + lean * k * y) for x, y in rounded(w, h, r, n)] for z, cy, w, h, r, k in ((*q, 1)[:6] for q in rows)],
                 bevel, segments, closed, limit, smooth)


def smoke(x, y, z):
    """How much soot has settled: from the front, on top, in clouds."""
    front = step(0, -84, z + 34 * n3(x, y, z, .021, 3)) * step(0, 80, y + 26 * n3(x, y, z, .03, 5))
    return min(1, front + .55 * step(.05, .6, n3(x, y, z, .034, 9)) + .4 * step(20, 2, y))


def painted(x, y, z):
    return mix(yellow, soot, .8 * smoke(x, y, z))


def thermal_imager():
    mark('muzzle', 0, 46, -132, (0, 0, -1))
    mark('sight', 0, MIDDLE, GLASS, (0, 0, -1))
    mark('support', -60, 40, -40, (0, 1, 0))
    grime = spatter((0, 96, -100, 90, .4), (0, -150, 10, 60, .4))
    with dusty(grime):
        handle()
        housing()
        nose()
        hood()
        chin()
        top()
        sides()
    screen()


def handle():
    ribbed_grip(mould, 'rubber', skin_, 9)
    # The neck the housing stands on, clear of the web of the thumb.
    neck = [(-12.5, -10, 33, 46, 11), (-9, -10, 37, 52, 13), (-4, -12, 54, 74, 18), (2, -14, 74, 92, 22)]
    solid(mould, 'polymer', [[(x, y, z + cz) for x, z in rounded(w, d, r, 3 if low() else 6)] for y, cz, w, d, r in neck], .8, 2, smooth=.9)
    # The battery in the foot of the grip, its latch, and the reel of a lanyard.
    plate(mould, 'polymer', [(-10, -108), (34, -108), (42, -128), (46, -133), (46, -138), (-26, -138), (-26, -133), (-16, -128)], -21, 21, 3, segments=2)
    plate(lifted, 'polymer', [(-30, -138), (50, -138), (53, -142), (53, -157), (48, -163), (-26, -163), (-32, -157), (-32, -142)], -25, 25, 3.6, segments=2)
    plate(yellow, 'polymer', [(-26, -145.5), (47, -145.5), (47, -150.5), (-26, -150.5)], -25.8, 25.8, .8)
    block(red, 'polymer', 0, -143, 53, 20, 9, 4.6, 1.6, 2)
    if not low():
        for k in range(3):
            block(mix(red, 0, .3), 'polymer', 0, -145.4 + k * 2.4, 55.4, 15, 1, .8, .25)
        for s in (-1, 1):
            for z in (-20, 42):
                screw(0x5a5f63, 25 * s, -155, z, 2.6, 'x', s)
    pin(lifted, 'polymer', 27, -128, 24, 13, 12, 'x', 28, 1.6)
    pin(0x5a5f63, 'steel', 33.6, -128, 24, 6.5, 1.6, 'x', 20, .5)
    # Its ring hangs free below the foot.
    pin(0x7f8588, 'bright', 27, -143, 24, 3, 7, 'y', 12, .6)
    n = 10 if low() else 26
    sweep(0x9aa1a4, 'bright', [(27, -157 + 11 * cos(tau * k / n), 24 + 11 * sin(tau * k / n)) for k in range(n)], 1.5, 7, closed=True)
    # A strap before the knuckles, from the foot up to the neck, with room under
    # it for both hands.
    guard = strap([(0, 6, -46), (0, -4, -66), (0, -20, -85), (0, -48, -94), (0, -86, -91), (0, -118, -78), (0, -138, -57), (0, -147, -30)], 17, 3, 0x26292b, 5)
    guard.fine = 14
    if not low():
        for y, z, a in ((-20, -87.5, .6), (-124, -74.5, -.75)):
            with at(0, y, z, rx=a):
                block(lifted, 'polymer', 0, 0, 0, 23, 9, 7, 1.6, 2)


def housing():
    body = tube(painted, 'polymer', [(40, 46, 108, 88, 18), (36, 46, 116, 96, 21), (-30, 46, 116, 96, 21), (-78, 46, 111, 92, 22), (-98, 46, 102, 86, 23), (-104, 46, 92, 78, 22)], 1.2, 2)
    # Rubbed pale where it has been set down and dragged past door frames.
    rubbed(body, lambda x, y, z: .9 * step(.32, .6, n3(x, y, z, .05, 2)) * step(48, 57, abs(x)) * step(10, 0, abs(abs(y - 46) - 40)))
    body.fine = 9
    if not low():
        # The seam between its two halves, and the screws that hold them.
        seam = cutter(tube, [(-34, 46, 140, 120, 30), (-36, 46, 140, 120, 30)], 0)
        core = cutter(tube, [(-30, 46, 113.6, 93.6, 20), (-40, 46, 113.6, 93.6, 20)], 0)
        seam.cut(core)
        body.cut(seam)
        for s in (-1, 1):
            for z, y in ((24, 78), (24, 14), (-58, 78), (-58, 14)):
                screw(0x3a3e40, 58 * s if z > 0 else 56.6 * s, y, z, 3.6, 'x', s)


def nose():
    """The front bumper, and the lens deep in its ring."""
    front = tube(skin_, 'rubber', [(-72, 46, 112, 93, 22), (-75, 46, 121, 101, 25), (-88, 46, 121, 101, 25), (-108, 46, 112, 94, 25), (-122, 46, 98, 84, 24), (-126, 46, 88, 74, 22)], 1.6, 2)
    if not low():
        front.cut(cutter(lathe, [(-140, 41), (-126, 39), (-108, 30)], 'z', 48, y=46, exact=True))
        # Pads at the corners take the knocks.
        for sx in (-1, 1):
            for sy in (-1, 1):
                with at(sx * 47, 46 + sy * 38, -84, rz=atan2(sy, sx)):
                    for k in range(3):
                        block(skin_, 'rubber', 5, 0, -8 + k * 9, 8, 27, 5.6, 1.8, 2)
        # Bars along the cheeks, to pull it back out of a tight place.
        for s in (-1, 1):
            for q in (-15, 0, 15):
                sweep(lifted, 'rubber', curve([(s * 59.5, 46 + q, -76), (s * 60.6, 46 + q, -90), (s * 56, 46 + q * .94, -108), (s * 49.5, 46 + q * .88, -121)], 3), (3.4, 2.4), up=(0, 1, 0), section=rounded(2, 2, .8, 3))
    # A ring of dark metal round the glass, standing proud of it.
    lathe(0x34393c, 'steel', [(-106, 27), (-128, 27.4), (-131, 28.4), (-132, 30), (-131.4, 33.6), (-129, 35), (-108, 35.6)], 'z', 56, y=46, bevel=.5)
    if not low():
        lathe(0x15171a, 'steel', [(-104, 27), (-126, 28), (-125, 26.6), (-117, 23.4), (-112, 21), (-105, 20)], 'z', 48, y=46, smooth=.4)
        for k in range(3):
            sweep(0x2a2d30, 'steel', [((23.6 + k * 1.3) * cos(tau * j / 40), 46 + (23.6 + k * 1.3) * sin(tau * j / 40), -117.4 - k * 3.2) for j in range(40)], .7, 5, closed=True)
        for k in range(6):
            a = tau * (k + .5) / 6
            screw(0x7f8588, 31.6 * cos(a), 46 + 31.6 * sin(a), -131.8, 2, 'z', -1)
        # A red arrowhead, to be set level.
        flat(plate(red, 'paint', [(-4, 86.4), (4, 86.4), (0, 80.6)], -125.9, -126.5, 0, 'z'))
    # Germanium: a coated, bulging glass that shows no way in. The light copy has
    # no hole for it to lie in: there it stands before the rubber and fills the ring.
    ahead, wide = (8.5, 1.28) if low() else (0, 1)
    lathe(0x59606b, 'bright', [(z - ahead, r * wide) for z, r in ((-121, .5), (-120.4, 6.5), (-118, 13), (-114, 18.6), (-110, 21))], 'z', 40, y=46, smooth=1)


def hood():
    """Deep rubber round the screen: longest above it, where the light comes from."""
    y = MIDDLE
    lean = .2
    wall = tube(skin_, 'rubber', [(26, 46, 119, 99, 23, 0), (29, 46, 124, 104, 26, 0), (42, 46, 124, 104, 26, 0), (46, y - 1, 116, 95, 21, 0), (54, y, 109, 86, 17, .3),
                                  (67, y, 113, 90, 19, 1), (71, y, 114, 91, 20, 1), (73, y, 111, 88, 18, 1), (72, y, 107, 84, 16, 1), (64, y, 102, 79, 13, .8), (49, y, 98, 76, 11, .1), (44, y, 97, 75, 10, 0), (38, y, 97, 75, 10, 0)],
                1, 2, closed=True, lean=lean)
    wall.wear = .7
    if not low():
        # Folds that let it give against a mask, and pads on the corners.
        for z, w, h, r in ((56.4, 111.2, 88.2, 18), (61, 112.6, 89.6, 18.4)):
            k = .35 + (z - 54) * .03
            ring_ = [(x, q + y, z + lean * k * q) for x, q in rounded(w, h, r, 6)]
            sweep(skin_, 'rubber', ring_, (1.5, 1.5), 6, closed=True)
        for sx in (-1, 1):
            for sy in (-1, 1):
                with at(sx * 49, 46 + sy * 39, 35, rz=atan2(sy, sx)):
                    for k in range(2):
                        block(skin_, 'rubber', 6, 0, -4 + k * 8, 8, 26, 5, 1.7, 2)


def screen():
    """The glass, 4 by 3, on a black surround. Its light falls on the lip."""
    y, z = MIDDLE, GLASS
    # The surround stands before the housing's end wall.
    with at(0, y, 0):
        plate(0x0b0c0d, 'polymer', rounded(97, 75, 9, 4), z - 5, z - 1.4, 0, 'z')
    with layer('screen'):
        n, m = (8, 6) if low() else (24, 18)
        rows = []
        for j in range(m + 1):
            v = j / m
            rows.append([((i / n - .5) * W, y + (v - .5) * H, z + .9 * (1 - (2 * i / n - 1) ** 2) * (1 - (2 * v - 1) ** 2)) for i in range(n + 1)])
        bm = bmesh.new()
        vs = [[bm.verts.new(p) for p in row] for row in rows]
        for a, b in zip(vs, vs[1:]):
            for i in range(n):
                bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
        Skin(bm, picture, 'glow', 0, 1, smooth=1).fine = 40


def picture(x, y, z):
    """Cold blocks along a street, dark sky above, and noise over all of it."""
    u, v = x / W + .5, (y - MIDDLE) / H + .5
    block_ = int(u * 7.3 + 20)
    roof = .5 + .3 * abs(n3(block_ * 37, 0, 0, .31, 4)) + .1 * abs(u - .5)
    c = mix(0x05080b, 0x0b1217, v) if v > roof else mix(0x26323a, 0x3b4a53, abs(n3(block_ * 17, 3, 0, .3, 1))) if v > .4 else mix(0x46555d, 0x232e35, v * 2.2)
    return mix(c, 0x6f838c, .16 * max(0, n3(x, y, 0, .4, 8)))


def chin():
    """Below the screen: the one button, wide enough for a glove."""
    with at(0, -2.6, 37, rx=.5):
        plate(mould, 'polymer', rounded(62, 25, 8, 5), -8, 4, 1.6, 'z', segments=2)
        if not low():
            sweep(skin_, 'rubber', [(x, y, 4) for x, y in rounded(37, 21, 9.4, 6)], (1.6, 1.4), 6, closed=True)
            for s in (-1, 1):
                # Plain marks: a sun for hot, and lines that step from dark to pale.
                if s < 0:
                    flat(lathe(0xd7dcd8, 'paint', [(4.1, 2.1), (4.25, 2)], 'z', 14, x=-24.5))
                    for k in range(8):
                        a = tau * k / 8
                        with at(-24.5 + 3.9 * cos(a), 3.9 * sin(a), 4.2, rz=a):
                            flat(block(0xd7dcd8, 'paint', 0, 0, 0, 1.9, .7, .25, 0))
                else:
                    for k, c in enumerate((0x4a4e50, 0x8b908e, 0xd7dcd8)):
                        flat(block(c, 'paint', 21.4 + k * 3.2, 0, 4.2, 2.4, 8, .25, 0))
    mark('button', 0, -2.6, 37, (0, sin(-.5), cos(-.5)))
    with layer('button'), at(0, -2.6, 37, rx=.5):
        plate(red, 'rubber', rounded(33, 17.4, 8, 6), 2, 8.4, 2, 'z', segments=3)
        if not low():
            with at(0, 0, 8.4):
                # A ring broken by a bar: on.
                a0, turn = pi / 2 + .5, tau - 1
                flat(sweep(0xe8e2d6, 'paint', [(4.4 * cos(a0 + turn * k / 18), 4.4 * sin(a0 + turn * k / 18), 0) for k in range(19)], (.7, .3), 6, up=(0, 0, 1), section=[(-.4, -1), (.4, -1), (.4, 1), (-.4, 1)]))
                flat(block(0xe8e2d6, 'paint', 0, 3.6, .1, 1.4, 5, .3, 0))


def top():
    pad = plate(skin_, 'rubber', rounded(66, 92, 14, 5), 91, 97.6, 2, 'y', segments=2)
    pad.wear = .6
    if not low():
        for k in range(7):
            block(0x222526, 'rubber', 0, 97.6, -34 + k * 8.4, 50, 3.2, 4.4, 1.4, 2)


def sides():
    for s in (-1, 1):
        # Tape that shines back, with what the thing is for.
        flat(plate(silver_tape, 'paper', [(-68, 63), (16, 63), (16, 80), (-68, 80)], *sorted((s * 57.6, s * 58.25)), 0))
        print_(0x23262a, 'THERMAL', s * 58.45, 71.5, -26, 11, s, 'paint', .17)
        # A webbing strap for the other hand, through a loop at each end.
        side = strap([(s * 58, 38, 22), (s * 63, 38, 14), (s * 67.5, 38, -8), (s * 68.5, 38, -28), (s * 66, 38, -50), (s * 60, 38, -68), (s * 55, 38, -76)], 25, 2.6, 0x2a2d2f, 4, (0, 1, 0))
        side.fine = 14
        if not low():
            for z, x in ((17.5, 61.5), (-63.5, 62)):
                block(lifted, 'polymer', x * s, 38, z, 8, 33, 8, 2, 2)
                for q in (-1, 1):
                    screw(0x5a5f63, (x + 3.4) * s, 38 + q * 14.4, z, 1.7, 'x', s)


items = tidy({'Thermal imager': thermal_imager}, .3)
