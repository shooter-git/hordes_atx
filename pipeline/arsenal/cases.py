"""The upgrade kits as they wait in the street: a hard case in the colour of the
vehicle it fits, with the thing itself strapped to the lid and its name on it.

Ground at y 0, the lid at y 232, 680 by 480 on the ground. Nothing here is ever
nearer than a crouch, or the arms that carry it.
"""
from shapes import *
from shapes import pack as pack_

pack = 'gear'
top = 232

# The case says which vehicle: the same hues src/kitArt.ts gives its stand-ins.
coats = {
    'GRACKLE': 0x55684c, 'PARAMOTOR': 0x2f7d9e, 'FIRE TRUCK': 0xab2c21, 'POLICE': 0x30497c, 'CITY BUS': 0x4a8344,
    'PICKUP': 0xa56a30, 'SEDAN': 0x7a7e84, 'GOLF CART': 0x7f9136, 'E-SCOOTER': 0x5b5b78, 'BIKE': 0x35776f,
    'PEDICAB': 0x91487c, 'KAYAK': 0xcf7d22, 'PONTOON': 0x34659c, 'BALLOON': 0xa03460,
}


def case(vehicle, name):
    c = coats[vehicle]
    ink_ = 0xf0ead8
    dirt = lambda x, y, z: .5 * step(70, 0, y)
    with dusty(dirt):
        fade = lambda x, y, z: mix(c, mix(c, 0xffffff, .22), .5 + .5 * n3(x, y, z, .006, 3))
        tint(plate(c, 'polymer', rounded(648, 448, 34, 6), 6, 134, 8, 'y', segments=2), fade)
        plate(0x17191a, 'rubber', rounded(636, 436, 30, 5), 132, 144, 0, 'y')
        tint(plate(c, 'polymer', rounded(652, 452, 36, 6), 142, top, 9, 'y', segments=2), fade)
        # Corner posts take the knocks.
        for sx in (-1, 1):
            for sz in (-1, 1):
                with at(sx * 306, 0, sz * 206):
                    plate(0x25282a, 'rubber', rounded(56, 56, 17, 4), 0, 52, 5, 'y', segments=2)
                    plate(0x25282a, 'rubber', rounded(58, 58, 18, 4), 186, 226, 6, 'y', segments=2)
        if not low():
            for s in (-1, 1):
                for x in (-262, 262):
                    block(c, 'polymer', x, 70, s * 224, 30, 100, 12, 4, 2)
                for z in (-130, 130):
                    block(c, 'polymer', s * 324, 70, z, 12, 100, 30, 4, 2)
    for s in (-1, 1):
        for x in (-168, 168):
            # An over-centre latch.
            block(0x9aa1a4, 'steel', x, 120, s * 228, 52, 34, 7, 2)
            block(0x33373a, 'steel', x, 154, s * 231, 38, 58, 8, 2.5, 2)
            if not low():
                lathe(0x9aa1a4, 'steel', [(-24, 4), (24, 4)], 'x', 10, x=x, y=130, z=s * 234)
        pipe(0x202224, 'rubber', [(s * 326, 168, -74), (s * 346, 158, -66), (s * 352, 150, -40), (s * 352, 150, 40), (s * 346, 158, 66), (s * 326, 168, 74)], 9, 8, 3)
        with at(0, 0, 0, ry=0 if s > 0 else pi):
            h = min(46, 286 / (len(name) * .65 + name.count('W') * .28))
            print_(ink_, name, 0, 68, 224.6, h, 1, 'paint', axis='z')
    # Which vehicle, along the near edge of the lid.
    print_(ink_, vehicle, 0, top + .5, 202, 27, 1, 'paint', axis='y')


def lashed(xs, high, deep, w=34):
    """Two straps over what lies on the lid, down to its edges."""
    for x in xs:
        if low():
            continue
        with at(x):
            strap([(0, top + 1, deep + 34), (0, top + 6, deep + 16), (0, top + high * .55, deep + 3), (0, top + high - 4, deep * .82), (0, top + high + 2, 0),
                   (0, top + high - 4, -deep * .82), (0, top + high * .55, -deep - 3), (0, top + 6, -deep - 16), (0, top + 1, -deep - 34)], w)
            block(0x9aa1a4, 'steel', 0, top + high * .5, deep + 6, w + 12, 26, 8, 2)


def chocks(xs, z, h=26, d=40, c=0x2b2e30):
    for x in xs:
        block(c, 'rubber', x, top + h / 2, z, 44, h, d, 4, 2)


# ---- what is on each lid --------------------------------------------------
def flame():
    with at(40, top + 78, 0, ry=pi / 2):
        flamethrower()
    chocks((-20, 160), 0, 24, 96)


def pod():
    with at(-140, top + 128, -20, ry=.35):
        searchlight()
    block(graphite, 'steel', -140, top + 6, -12, 170, 12, 110, 3)
    with at(150, top + 68, -70, ry=.35):
        horn()
    chocks((150,), -70, 14, 90)


def winch_():
    with at(-40, top + 84, -20):
        winch()
    with at(210, top + 14, 110, rx=pi / 2, rz=.5):
        hook()
    pipe(0x7f8689, 'wire', [(40, top + 40, 40), (90, top + 10, 90), (150, top + 8, 120), (190, top + 14, 90)], 4, 7)


def cell():
    with at(0, top, -10):
        pack_(480, 190, 260, 'FLIGHT PACK')
    lashed((-150, 150), 198, 130)


def battery():
    with at(0, top, -10):
        pack_(400, 120, 200, 'SCOOTER 48V')
    lashed((-130, 130), 128, 102)
    pipe(black, 'rubber', [(150, top + 132, -44), (210, top + 120, -20), (250, top + 40, 40), (200, top + 10, 130), (90, top + 9, 150)], 7, 8)


def thermal():
    # Upside down as it was unbolted: its deck on the lid, the ball up.
    with at(0, top + 98, -10, rz=pi, ry=pi):
        turret()
    block(graphite, 'steel', 0, top + 4, -10, 250, 8, 220, 3)
    for x in (-108, 108):
        for z in (-100, 80):
            bolt(x, top + 8, z, 9)
    pipe(black, 'rubber', [(110, top + 20, -40), (190, top + 16, -80), (240, top + 9, 0), (190, top + 9, 90)], 7, 8)
    label('THERMAL', -215, top + .6, 120, 20, axis='y')


def speaker():
    for s in (-1, 1):
        with at(s * 138, top + 116, -60, ry=s * .12):
            horn(0xe9e6dc)
    block(graphite, 'steel', 0, top + 44, -92, 420, 14, 36, 3)
    for x in (-150, 150):
        block(graphite, 'steel', x, top + 20, -92, 50, 40, 60, 3)


def wing():
    """The big canopy, flaked and strapped, its lines coiled beside it."""
    layers = [0xe35a24, 0xf0b73c, 0xf4ecd6, 0xe35a24, 0x22334a, 0xf0b73c]
    y = top
    for k, c in enumerate(layers):
        h = 27
        w, d = 500 - 9 * abs(k - 2), 300 - 8 * abs(k - 2)
        with at(-20 + 6 * sin(k * 2.1), y + h / 2, -34 + 5 * cos(k * 1.7)):
            rows = []
            n = 5 if low() else 13
            for i in range(n + 1):
                u = i / n - .5
                q = 1 - .10 * (abs(u) * 2) ** 6
                fold = [(u * w, (h * .56 * q) * s_ + 2.6 * n3(u * 9, v * 5, k, 1, k), v * d) for v, s_ in ((-.47, 1), (-.25, 1), (0, 1), (.25, 1), (.47, 1), (.5, .45), (.5, -.45), (.47, -1), (0, -1), (-.47, -1), (-.5, -.45), (-.5, .45))]
                rows.append(fold)
            solid(c, 'cloth', rows, 0, smooth=1.1)
        y += h - 1
    lashed((-150, 110), y - top + 6, 152)
    with at(190, top, 140, s=.52):
        rope_coil(120, 6, 0, 9, 0xf0e2c0)


def flares():
    for k in range(5):
        with at(-14 + 4 * (k % 2), top + 27, -140 + k * 54):
            flare(0xc92d20, 380)
    for k in range(4):
        with at(8, top + 72, -113 + k * 54):
            flare(0xc92d20, 380)
    lashed((-110,), 98, 160, 40)


def can():
    with at(-60, top, -20, ry=.2, s=.86):
        jerrycan()
    # A funnel and a folded rag beside it.
    lathe(0xe0a91f, 'polymer', [(0, 14), (60, 18), (64, 26), (150, 82), (156, 84), (156, 78)], 'y', 28, x=200, y=top + 2, z=-20, smooth=.6)
    label('GASOLINE', 170, top + .6, 130, 22, axis='y')


def hose():
    """Lay-flat hose rolled on edge would hide itself: it lies in a flat roll."""
    c = 0xb52a1f
    n = 9
    for k in range(n):
        r = 60 + k * 15.5
        lathe(mix(c, 0x7d1b14, .35 * (k % 2)), 'cloth', [(4, r - 5.5), (2, r), (4, r + 5.5), (68, r + 5.5), (71, r), (68, r - 5.5)], 'y', 44, x=-110, y=top, z=-10, smooth=.9)
    lathe(0xc9cdce, 'bright', [(8, 30), (8, 46), (24, 50), (58, 50), (74, 44), (74, 32)], 'y', 28, x=-110, y=top, z=-10)
    pipe(c, 'cloth', [(60, top + 36, 60), (110, top + 34, 90), (150, top + 34, 60), (165, top + 34, 10)], 24, 12)
    with at(168, top + 40, -10, ry=.12):
        # A chrome branch with a red bail, muzzle to -z.
        lathe(0xc9cdce, 'bright', [(40, 26), (38, 36), (10, 38), (8, 30), (-20, 28), (-24, 34), (-50, 34)], 'z', 28)
        lathe(0x202224, 'rubber', [(-50, 36), (-54, 39), (-108, 39), (-112, 34)], 'z', 28, shape=lambda a, u: 1 + .03 * cos(a * 10))
        lathe(0xc9cdce, 'bright', [(-112, 32), (-190, 24), (-194, 28), (-206, 28), (-207, 18), (-190, 14)], 'z', 28)
        pipe(0xb52a1f, 'enamel', [(-40, 4, 0), (-46, 50, 22), (-40, 78, 34), (40, 78, 34), (46, 50, 22), (40, 4, 0)], 8, 8, 4)


def ladder():
    """Two fly sections of an aluminium aerial, nested."""
    al = 0xb9bfc2
    for w, y0, a, b in ((330, 30, -330, 330), (240, 76, -300, 350)):
        for s in (-1, 1):
            block(al, 'galvanised', (a + b) / 2, top + y0, s * w / 2 - 20, b - a, 44, 20, 3)
            block(al, 'galvanised', (a + b) / 2, top + y0 + 74, s * w / 2 - 20, b - a - 40, 14, 14, 2)
            n = 7
            for k in range(n):
                x0, x1 = a + 20 + (b - a - 40) * k / n, a + 20 + (b - a - 40) * (k + 1) / n
                bar(al, 'galvanised', (x0, top + y0 + (20 if k % 2 else 70), s * w / 2 - 20), (x1, top + y0 + (70 if k % 2 else 20), s * w / 2 - 20), 5, 6)
        for k in range(6):
            x = a + 55 + (b - a - 110) * k / 5
            lathe(0x202224, 'rubber', [(-w / 2 + 12, 13), (w / 2 - 12, 13)], 'z', 14, x=x, y=top + y0 + 4, z=-20)
    lashed((-210, 210), 160, 170, 30)


def foam():
    c = 0x2a5fa0
    with at(-70, top, -20):
        prof = [(2, 100), (0, 132), (8, 140), (100, 140), (106, 146), (120, 146), (126, 140), (232, 140), (238, 146), (252, 146), (258, 140), (348, 140), (358, 132), (356, 40)]
        lathe(0xe6e4da, 'polymer', prof, 'y', 44, smooth=.6)
        lathe(0x202224, 'polymer', [(356, 26), (372, 28), (376, 24), (377, 4)], 'y', 20, x=70, shape=lambda a, u: 1 + .05 * cos(a * 8))
        lathe(0x202224, 'polymer', [(356, 16), (366, 17), (368, 4)], 'y', 16, x=-76)
        if not low():
            curl(plate(c, 'paper', rounded(220, 82, 6, 3), 0, .5, 0, 'z'), 141, 180, 0, .4)
            curl(print_(0xf4f1e6, 'FOAM', 0, 0, 0, 50, axis='z', f='paper'), 141.4, 180, 0, 1.0)
            curl(print_(c, 'CLASS A', 0, 0, 0, 26, axis='z', f='paper'), 141, 70, 0, .5)
    # The pick-up tube and its wand.
    pipe(0xd7dcd8, 'polymer', [(6, top + 372, -20), (30, top + 420, -10), (110, top + 380, 20), (170, top + 180, 40), (190, top + 30, 90), (120, top + 13, 150), (30, top + 13, 160)], 12, 10)
    lathe(0xb98f47, 'brass', [(-70, 13), (-66, 17), (60, 17), (66, 12)], 'x', 18, x=200, y=top + 20, z=-110)


def bumper():
    """The ram lies on its back: two uprights, rubber faces up, and the hoop."""
    c = 0x2c2f31
    plate(c, 'steel', rounded(640, 150, 22, 5), top + 18, top + 60, 8, 'y', segments=2).grain = 'x'
    if not low():
        with at(0, top + 61, 0):
            print_(0xe8e4d6, 'POLICE', 0, 0, 0, 62, 1, 'paint', axis='y')
    for s in (-1, 1):
        x = s * 210
        block(0x3a3e41, 'steel', x, top + 40, -10, 66, 58, 380, 8, 2)
        block(0x17191a, 'rubber', x, top + 74, -10, 46, 16, 340, 5, 2)
        if not low():
            for z in (-150, -90, 80, 140):
                bolt(x, top + 82, z, 7)
        block(0x6f7679, 'steel', x, top + 12, -10, 40, 24, 120, 2)
    pipe(c, 'steel', [(-292, top + 40, 60), (-300, top + 40, -60), (-270, top + 40, -170), (-200, top + 40, -196), (200, top + 40, -196), (270, top + 40, -170), (300, top + 40, -60), (292, top + 40, 60)], 17, 12, 5)


def lights():
    """A slim light bar and the PA horn that goes with it."""
    y = top + 22
    plate(0x1d2022, 'polymer', rounded(620, 170, 60, 7), y - 10, y + 12, 6, 'y', segments=2)
    for s, c, d in ((-1, 0xe01c14, 0xff3a28), (1, 0x1f46d8, 0x3f74ff)):
        plate(c, 'glass', [(s * a, b) for a, b in ((40, -76), (232, -76), (282, -60), (302, -26), (302, 26), (282, 60), (232, 76), (40, 76))], y + 12, y + 78, 14, 'y', segments=3)
        for k in range(4):
            block(0xd9dddc, 'bright', s * (76 + k * 56), y + 40, 0, 40, 40, 96, 4, 1)
            block(d, 'glow', s * (76 + k * 56), y + 40, 0, 26, 24, 100, 3, 1)
    plate(0x2a2d30, 'polymer', rounded(76, 156, 14, 4), y + 12, y + 80, 7, 'y', segments=2)
    with at(-150, top + 62, -160, ry=pi / 2, s=.52):
        horn(0x2a2d30)
    for x in (-230, 230):
        block(0x9aa1a4, 'steel', x, top + 6, 0, 60, 14, 190, 2)
    pipe(black, 'rubber', [(40, y + 20, -80), (60, top + 30, -130), (130, top + 9, -170), (220, top + 9, -150), (270, top + 9, -60)], 7, 8)


def spikes():
    """Ten road flares in a printed carton with its lid torn off."""
    with at(0, top, -10):
        for s in (-1, 1):
            block(0xd9b98a, 'paper', 0, 46, s * 146, 420, 92, 6, 0)
            block(0xd9b98a, 'paper', s * 208, 46, 0, 6, 92, 286, 0)
        block(0xc9a878, 'paper', 0, 5, 0, 410, 6, 286, 0)
        for r in range(3):
            for k in range(5 - r % 2):
                with at(2 * (k % 2), 30 + r * 42, -104 + k * 52 + 26 * (r % 2)):
                    flare(0xc92d20, 400)
        if not low():
            print_(0xb0241a, 'ROAD FLARES', 0, 46, 149.6, 40, 1, 'paper', axis='z')
            with at(ry=pi):
                print_(0xb0241a, 'ROAD FLARES', 0, 46, 149.6, 40, 1, 'paper', axis='z')


def armor():
    """Cut plate, stacked, with angle brackets and a tin of bolts."""
    for k, (w, d, dx, dz, a) in enumerate(((600, 370, 0, -10, .0), (560, 350, 12, -4, .05), (520, 330, -16, -14, -.06))):
        y = top + 4 + k * 17
        with at(dx, 0, dz, ry=a):
            s = plate(0x6d767b, 'steel', rounded(w, d, 16, 3), y, y + 14, 2.4, 'y')
            s.grain = 'x'
            for x in (-1, 1):
                for z in (-1, 1):
                    if not low():
                        lathe(0x0b0c0d, 'rubber', [(y + 13, 11), (y + 14.3, 11), (y + 14.4, 2)], 'y', 16, x=x * (w / 2 - 34), z=z * (d / 2 - 34))
            if k == 2:
                # A firing slit through the top one, its edges flame-cut.
                block(0x0b0c0d, 'rubber', 0, y + 13.8, -30, 230, 1.4, 38, 0)
                for q in (-1, 1):
                    block(0x4a5156, 'steel', 0, y + 18, -30 + q * 28, 262, 12, 14, 2)
    for k in range(3):
        with at(-150 + k * 62, top + 56, 92, ry=.2 * k):
            plate(0x8f989c, 'steel', [(-26, 0), (26, 0), (26, 8), (-18, 8), (-18, 52), (-26, 52)], -22, 22, 1.4)
    lathe(0x9c2a20, 'enamel', [(top + 54, 40), (top + 54, 44), (top + 120, 44), (top + 121, 40), (top + 104, 39), (top + 104, 2)], 'y', 24, x=170, z=80)
    if not low():
        for k in range(7):
            with at(170 + 22 * cos(k * 2.4), top + 106, 80 + 22 * sin(k * 2.4), ry=k, rx=.8 * sin(k)):
                nut(zinc, 0, 0, 0, 9, 9, 'y', 1)


def plow():
    """A length of mouldboard on its back, the wear edge toward us."""
    c = 0xe6a81c
    n = 6 if low() else 14
    rows = []
    for i in range(n + 1):
        a = -.75 + 1.5 * i / n
        rows.append((300 * sin(a) - 14, top + 96 - 300 * (cos(a) - cos(.75)) * .82))
    prof = [(z, y) for z, y in rows] + [(z, y - 13) for z, y in reversed(rows)]
    s = plate(c, 'enamel', prof, -318, 318, 2.4, 'x')
    s.grain = 'x'
    rubbed(s, lambda x, y, z: .85 * step(120, 190, z) * (.6 + .5 * n3(x, y, z, .02, 4)))
    for x in (-250, -84, 84, 250):
        plate(c, 'enamel', [(z, y - 12) for z, y in rows] + [(150, top + 4), (-160, top + 4)], x - 7, x + 7, 2)
    block(0x7b8387, 'steel', 0, rows[-1][1] + 2, rows[-1][0] + 6, 640, 24, 34, 3)
    if not low():
        for k in range(8):
            bolt(-280 + k * 80, rows[-1][1] + 14, rows[-1][0] + 4, 9)
    for s_ in (-1, 1):
        bar(0xd84a1a, 'polymer', (s_ * 300, rows[0][1], rows[0][0] + 12), (s_ * 300, rows[0][1] + 190, rows[0][0] - 30), 9, 10)
        ball(0xd84a1a, 'polymer', s_ * 300, rows[0][1] + 196, rows[0][0] - 31, 17, 14)


def lamp():
    with at(-30, top + 176, -20, ry=.3, rx=.18, s=1.45):
        lathe(0x2a2e31, 'enamel', [(98, 4), (96, 40), (60, 74), (-40, 90), (-84, 95), (-96, 99), (-103, 99), (-103, 84)], 'z', 40, smooth=.8)
        lathe(0xc9cdce, 'bright', [(-86, 97), (-88, 101), (-104, 101), (-106, 97)], 'z', 40)
        lathe(0xd8dcdc, 'bright', [(-60, 6), (-62, 30), (-76, 62), (-95, 82)], 'z', 32, smooth=.8)
        lathe(0xf0eedd, 'lens', [(-99, 3), (-102, 50), (-98, 84)], 'z', 32, smooth=.9)
        pipe(0x202224, 'rubber', [(0, 84, 40), (0, 124, 46), (0, 132, 0), (0, 126, -46), (0, 92, -50)], 9, 10)
        pipe(0x3f4447, 'steel', [(98, 0, 0), (112, -20, 0), (108, -84, 0), (60, -112, 0), (-60, -112, 0), (-108, -84, 0), (-112, -20, 0), (-98, 0, 0)], 8, 8, 3)
    lathe(0x3f4447, 'cast', [(top, 84), (top + 8, 82), (top + 12, 40), (top + 22, 34)], 'y', 28, x=-30, z=-20)
    pipe(black, 'rubber', [(20, top + 150, 90), (120, top + 40, 110), (220, top + 9, 60), (250, top + 9, -80), (170, top + 9, -150)], 8, 8)
    block(signal, 'polymer', 150, top + 16, -160, 70, 30, 40, 5, 2)


def generator():
    y0, c = top, 0xe6a81c
    w, h, d = 270, 370, 178
    for z in (-d, d):
        pipe(c, 'enamel', [(-w, y0 + 18, z), (-w, y0 + h - 40, z), (-w + 34, y0 + h, z), (w - 34, y0 + h, z), (w, y0 + h - 40, z), (w, y0 + 18, z)], 14, 12, 4)
        bar(c, 'enamel', (-w, y0 + 22, z), (w, y0 + 22, z), 14, 10)
    for x in (-w, w):
        for y in (y0 + 22, y0 + h - 60):
            bar(c, 'enamel', (x, y, -d), (x, y, d), 12, 10)
        for z in (-120, 120):
            lathe(0x17191a, 'rubber', [(y0, 20), (y0 + 14, 18)], 'y', 16, x=x, z=z)
    # Tank, engine, alternator, panel.
    plate(0xb3281c, 'enamel', rounded(470, 280, 50, 6), y0 + 258, y0 + 346, 22, 'y', segments=3)
    lathe(0x17191a, 'polymer', [(y0 + 344, 34), (y0 + 362, 34), (y0 + 365, 28), (y0 + 365, 3)], 'y', 24, x=-110, shape=lambda a, u: 1 + .04 * cos(a * 10))
    lathe(0x8f969a, 'cast', [(-10, 10), (-10, 98), (150, 98), (170, 80), (190, 74), (191, 6)], 'x', 32, y=y0 + 138, x=40)
    if not low():
        for k in range(9):
            lathe(0x8f969a, 'cast', [(8 + k * 15, 97), (9 + k * 15, 104), (14 + k * 15, 104), (15 + k * 15, 97)], 'x', 32, y=y0 + 138, x=40)
    block(0x2b2f32, 'cast', -120, y0 + 140, 0, 180, 190, 200, 16, 2)
    for k in range(6):
        block(0x8f969a, 'cast', -120, y0 + 80 + k * 22, 0, 200, 7, 222, 1.5)
    lathe(0x17191a, 'polymer', [(-216, 6), (-222, 30), (-226, 78), (-212, 84)][::1], 'x', 28, y=y0 + 130)
    block(0x24282b, 'polymer', 90, y0 + 140, 172, 260, 180, 26, 8, 2)
    for k in range(3):
        lathe(0xd8d4c6, 'polymer', [(184, 30), (188, 32), (190, 28), (187, 24), (187, 3)], 'z', 22, x=20 + k * 72, y=y0 + 120)
    if not low():
        print_(0xeae5d6, '3500 W', 90, y0 + 196, 185.6, 26, 1, 'paint', axis='z')
    block(signal, 'polymer', 190, y0 + 192, 188, 24, 30, 10, 2)


def fob():
    """An alarm brain, its siren and the remote on a lanyard."""
    with at(-130, top, -40, ry=.12):
        plate(0x2f3437, 'polymer', rounded(230, 170, 14, 4), 0, 62, 6, 'y', segments=2)
        for k in range(6):
            if not low():
                block(0x3d4347, 'polymer', -80 + k * 32, 62, 0, 14, 5, 150, 2)
        for k in range(8):
            pipe([0xc0281e, 0xe0a91f, 0x2f6fc0, 0x2f8f57][k % 4], 'rubber', [(-70 + k * 20, 30, 85), (-72 + k * 20, 26, 112), (-50 + k * 16, 10, 134), (-20 + k * 12, 6, 170)], 4, 6)
        lathe(0x17191a, 'rubber', [(60, 7), (210, 3), (212, 1)], 'y', 10, x=98, z=-70)
    with at(110, top + 74, -90, ry=.3, s=.8):
        horn(0x24282b, 92, 130)
    # The remote, big as a hand: a red button and a lamp.
    with at(150, top + 12, 90, ry=-.35):
        plate(0x1b1d1f, 'polymer', rounded(92, 138, 34, 6), 0, 32, 10, 'y', segments=3)
        lathe(0xd2241a, 'rubber', [(30, 26), (38, 25), (42, 20), (43, 3)], 'y', 26, z=22)
        for s in (-1, 1):
            lathe(0xd9d4c6, 'rubber', [(30, 12), (36, 11), (37, 2)], 'y', 18, x=s * 20, z=-26)
        block(0xff5a3c, 'glow', 0, 33, -50, 12, 5, 6, 1)
        sweep(0xc9cdce, 'bright', [(18 * cos(tau * k / 20), 16, -84 + 18 * sin(tau * k / 20)) for k in range(20)], 3, 6, closed=True)
    pipe(0xe36a1f, 'cloth', [(178, top + 18, 4), (230, top + 8, -30), (262, top + 5, 60), (232, top + 5, 160), (90, top + 5, 172), (30, top + 5, 120)], 7, 6)


def runflat():
    """One tyre on its rim, flat on the lid, the run-flat ring showing."""
    tread = [(20, 188), (8, 214), (6, 246), (16, 272), (34, 284), (56, 290), (110, 290), (150, 290), (172, 284), (190, 272), (200, 246), (198, 214), (186, 188)]
    with at(0, top, -4):
        lathe(0x232526, 'rubber', tread, 'y', 64, smooth=.8)
        if not low():
            for k in range(44):
                a = tau * k / 44
                with at(289 * sin(a), 103, 289 * cos(a), ry=a):
                    for q, lean in ((-44, .3), (0, 0), (44, -.3)):
                        block(0x1b1d1e, 'rubber', 0, q, 0, 27, 38, 9, 2, rz=lean)
        lathe(0xb9bfc2, 'bright', [(180, 189), (194, 192), (198, 186), (190, 178), (120, 170), (110, 160)], 'y', 48, smooth=.6)
        lathe(0x202224, 'rubber', [(104, 4), (108, 172)], 'y', 40)
        for k in range(5):
            with at(ry=tau * k / 5):
                plate(0xb9bfc2, 'bright', [(-34, 30), (34, 30), (22, 100), (30, 176), (-30, 176), (-22, 100)], 128, 158, 7, 'y', segments=2)
        lathe(0xb9bfc2, 'bright', [(126, 60), (162, 58), (170, 46), (171, 34)], 'y', 32)
        lathe(0x202224, 'polymer', [(166, 34), (176, 32), (178, 3)], 'y', 24)
        for k in range(5):
            a = tau * (k + .5) / 5
            nut(zinc, 48 * sin(a), 164, 48 * cos(a), 8, 12, 'y', 1)
        with at(0, 0, 0):
            if not low():
                for t, a in (('RUN FLAT', 0), ('RUN FLAT', pi)):
                    for i, ch in enumerate(t):
                        q = a + (i - 3.5) * .115
                        with at(236 * sin(q), 200.6, 236 * cos(q), ry=q):
                            print_(0xdfdbce, ch, 0, 0, 0, 30, 1, 'paint', axis='y') if ch != ' ' else None


def silencer():
    """An electric motor half into its quilted jacket."""
    with at(-20, top + 118, -20):
        lathe(0x8f969a, 'cast', [(-210, 8), (-206, 88), (-190, 98), (-40, 98)], 'x', 40, smooth=.5)
        if not low():
            for k in range(16):
                a = tau * k / 16
                with at(-120, 0, 0, rx=a):
                    block(0x8f969a, 'cast', 0, 101, 0, 130, 14, 6, 1.4)
        lathe(zinc, 'steel', [(-262, 12), (-260, 16), (-208, 16)], 'x', 18)
        # The jacket: a quilted sleeve with hems and two buckled straps.
        quilt = lambda a, u: 1 + .035 * abs(sin(a * 5)) * abs(sin((u + 50) * pi / 62))
        n = 8 if low() else 24
        lathe(0x3f6680, 'cloth', [(-56, 100)] + [(-50 + 246 * k / n, 118) for k in range(n + 1)] + [(200, 104), (202, 30), (202, 4)], 'x', 50, shape=quilt, smooth=1.1)
        for x in (-54, 196):
            lathe(0x23303a, 'cloth', [(x - 8, 112), (x - 6, 121), (x + 6, 121), (x + 8, 112)], 'x', 40)
        for x in (10, 132):
            lathe(webbing_grey, 'cloth', [(x - 17, 120), (x - 16, 124), (x + 16, 124), (x + 17, 120)], 'x', 40)
            block(zinc, 'steel', x, 62, 108, 44, 34, 8, 2, rx=-.5)
    chocks((-150, 110), -20, 34, 150)


def trailer():
    """Knocked down: the tub, both wheels in it and the drawbar on top."""
    c = 0x5b6638
    with at(-10, top, -16):
        block(0x6f7679, 'steel', 0, 10, 0, 560, 16, 330, 3)
        for s in (-1, 1):
            block(c, 'enamel', 0, 66, s * 162, 560, 100, 6, 1.4)
            block(c, 'enamel', s * 278, 66, 0, 6, 100, 320, 1.4)
            bar(c, 'enamel', (-280, 118, s * 162), (280, 118, s * 162), 9, 8)
            bar(c, 'enamel', (s * 280, 118, -162), (s * 280, 118, 162), 9, 8)
        for s in (-1, 1):
            with at(s * 132, 62, 0, rz=s * .16):
                t = [(-34, 78), (-40, 98), (-38, 128), (-24, 140), (0, 142), (24, 140), (38, 128), (40, 98), (34, 78)]
                lathe(0x202224, 'rubber', t, 'y', 40, smooth=.8)
                lathe(0xc3c7c8, 'galvanised', [(16, 80), (24, 78), (8, 64), (10, 30), (26, 26), (28, 4)], 'y', 32, smooth=.5)
        pipe(0x6f7679, 'steel', [(-300, 132, 60), (-120, 134, 30), (120, 134, -10), (300, 132, -40)], 15, 10, 3)
        lathe(zinc, 'steel', [(118, 14), (118, 30), (150, 30), (152, 20)], 'y', 20, x=306, z=-41)


def rack():
    """A tubular carrier on its legs, bungees round it."""
    c = 0x2d3134
    y = top + 190
    pipe(c, 'steel', [(-250, y, -84), (210, y, -84), (246, y, -60), (250, y, 0), (246, y, 60), (210, y, 84), (-250, y, 84)], 9, 10, 4)
    for x in (-250, -150, -50, 50, 150, 236):
        bar(c, 'steel', (x, y, -84), (x, y, 84), 7, 8)
    for z in (-36, 36):
        bar(c, 'steel', (-250, y, z), (246, y, z), 6, 8)
    for s in (-1, 1):
        for x in (-170, 40, 190):
            bar(c, 'steel', (x, y - 4, s * 84), (30, top + 18, s * 98), 7, 8)
        block(zinc, 'steel', 30, top + 18, s * 98, 40, 40, 8, 2)
    block(0xc9271b, 'glass', 262, y - 12, 0, 12, 44, 90, 4, 2)
    for x, a in ((-100, .35), (100, -.35)):
        with at(x, 0, 0, ry=a):
            strap([(0, y - 60, 96), (0, y + 6, 98), (0, y + 15, 60), (0, y + 15, -60), (0, y + 6, -98), (0, y - 60, -96)], 13, 9, 0xe36a1f)


def seat():
    c, piping = 0xa8387c, 0xe9dfc8
    with at(0, top, -20):
        for s in (-1, 1):
            block(zinc, 'steel', s * 190, 20, 20, 30, 40, 260, 3)
        plate(c, 'leather', rounded(500, 300, 50, 6), 40, 128, 26, 'y', segments=4)
        with at(0, 116, -128, rx=-.22):
            with at(0, 140, 0):
                plate(c, 'leather', rounded(490, 270, 54, 6), -44, 34, 24, 'z', segments=4)
                if not low():
                    for x in (-150, -50, 50, 150):
                        for q in (-60, 40):
                            lathe(mix(c, 0, .3), 'leather', [(31, 14), (36, 11), (37, 2)], 'z', 14, x=x, y=q)
        ring_ = rounded(506, 306, 52, 6)
        sweep(piping, 'cloth', [(x, 84, z) for x, z in ring_], 6, 6, closed=True)
        strap([(-150, 60, 156), (-150, 118, 150), (-150, 132, 60), (-140, 134, -60)], 40, 4)
        strap([(150, 60, 156), (150, 118, 150), (150, 132, 60), (140, 134, -60)], 40, 4)
        block(signal, 'polymer', 150, 136, 40, 48, 16, 66, 4, 2)


def tackle():
    """A tackle box standing open, a rod and reel laid across it."""
    c = 0x2f7f6e
    with at(-90, top, -40):
        plate(c, 'polymer', rounded(330, 200, 18, 4), 0, 116, 7, 'y', segments=2)
        block(0x15181a, 'rubber', 0, 114, 0, 306, 6, 176, 1)
        with at(0, 118, -100, rx=-1.15):
            with at(0, 0, 100):
                plate(mix(c, 0xffffff, .1), 'polymer', rounded(330, 200, 18, 4), 0, 34, 7, 'y', segments=2)
        for k in range(5):
            block(0xd9d4c4, 'polymer', -122 + k * 61, 121, 0, 4, 18, 168, 0)
        block(0xd9d4c4, 'polymer', 0, 121, 0, 300, 18, 4, 0)
        lures = [0xe34a22, 0xf2c230, 0x3b8fd0, 0xd8dcdc, 0x5cb04a, 0xe34a22, 0xd8dcdc, 0xf2c230]
        for k, q in enumerate(lures):
            with at(-92 + (k % 4) * 61, 128, -44 if k < 4 else 44, ry=.5 + k):
                lathe(q, 'enamel', [(-26, 2), (-18, 8), (0, 11), (16, 8), (24, 3)], 'z', 12)
                if not low():
                    lathe(0xf4f1e6, 'enamel', [(9.6, 4), (10.4, 3), (10.6, 1)], 'y', 10, z=-10)
        block(zinc, 'steel', 0, 104, 102, 50, 30, 8, 2)
    a, b = (-318, top + 158, 130), (330, top + 120, 150)
    f = lambda t: tuple(p + (q - p) * t for p, q in zip(a, b))
    sweep(0xb98a55, 'wood', [f(0), f(.04), f(.2), f(.3)], [13, 16, 16, 12], 14)
    sweep(0x23282c, 'polymer', [f(.3), f(1)], [9, 4.5], 10)
    for t in (.5, .72, .97):
        x, y, z = f(t)
        sweep(0xc9cdce, 'bright', [(x, y - 14 + 11 * sin(tau * k / 14), z + 11 * cos(tau * k / 14)) for k in range(14)], 1.8, 5, closed=True)
    x, y, z = f(.24)
    with at(x, y - 46, z):
        lathe(0x24282b, 'cast', [(-30, 4), (-28, 36), (-18, 40), (18, 40), (28, 36), (30, 4)], 'z', 28)
        lathe(0xd9b34a, 'bright', [(28, 26), (34, 26), (36, 20), (36, 3)], 'z', 24)
        pipe(0xc9cdce, 'bright', [(0, 0, 36), (0, 0, 48), (30, -20, 52), (44, -30, 52)], 4, 8, 3)
        ball(0x17191a, 'polymer', 46, -32, 62, 11, 12)
        block(0x24282b, 'cast', 0, 36, 0, 16, 22, 12, 2)


def drybag():
    c = 0xf0bd20
    with at(-10, top + 104, -10):
        n = 8 if low() else 20
        body_ = lambda a, u: 1 + .018 * sin(a * 7 + u * .03) + .012 * sin(a * 11 - u * .05)
        lathe(c, 'polymer', [(-230, 30), (-226, 78), (-206, 100), (-190, 104)] + [(-180 + 320 * k / n, 104) for k in range(n + 1)] + [(160, 98), (186, 84), (206, 74)], 'x', 40, shape=body_, smooth=.9)
        # The roll-top: flattened, turned over and clipped into a ring.
        for k in range(3):
            block(mix(c, 0x9a6a00, .12 * k), 'polymer', 212 + k * 13, 0, 0, 15, 26 + k * 2, 210 - k * 8, 6, 2)
        for x in (-130, 90):
            lathe(webbing_grey, 'cloth', [(x - 18, 105), (x - 17, 109), (x + 17, 109), (x + 18, 105)], 'x', 40)
        pipe(webbing_grey, 'cloth', [(-130, 108, 0), (-90, 138, 0), (-20, 146, 0), (50, 138, 0), (90, 108, 0)], 9, 6, 4)
        block(0x202224, 'polymer', 246, 6, 0, 20, 30, 70, 5, 2)
        if not low():
            with at(-20, 0, 108.5, rx=0):
                print_(0x1d2022, 'DRY', 0, 10, 0, 70, 1, 'paint', axis='z')
    chocks((-150, 130), 92, 20, 30)
    chocks((-150, 130), -112, 20, 30)


def bowgun():
    """The gun, its shield and the post it stands on."""
    with at(20, top + 92, 40, ry=pi / 2 + .06, s=.66):
        m249()
    c = 0x5b6638
    with at(0, top + 5, -120, rx=-1.32):
        for s in (-1, 1):
            plate(c, 'enamel', [(s * a, b) for a, b in ((24, 0), (190, -20), (206, 120), (150, 186), (24, 186))], -5, 5, 2, 'z')
    lathe(zinc, 'steel', [(-190, 26), (-186, 30), (170, 30), (172, 44), (190, 44), (192, 20)], 'x', 24, x=-60, y=top + 34, z=160)


def grill():
    with at(-40, top + 170, -20):
        r = 182
        bowl = [(-150 * sin(a), r * cos(a)) for a in (pi / 2 * k / 9 for k in range(10))][::-1]
        lathe(0x1a1c1f, 'enamel', [(u, max(3, q)) for u, q in bowl] + [(6, r + 2), (8, r - 4)], 'y', 48, smooth=.8)
        lathe(0xc9cdce, 'bright', [(6, r + 1), (7, r + 5), (15, r + 5), (16, r + 1)], 'y', 48)
        lid_ = [(16 + 128 * sin(a), r * cos(a)) for a in (pi / 2 * k / 9 for k in range(10))]
        lathe(0x1a1c1f, 'enamel', [(u, max(3, q)) for u, q in lid_], 'y', 48, smooth=.8)
        for s in (-1, 1):
            bar(zinc, 'steel', (s * 44, 132, 0), (s * 44, 172, 0), 5, 8)
            pipe(0x9a6136, 'wood', [(s * (r + 2), 0, -46), (s * (r + 36), 2, -40), (s * (r + 40), 2, 0), (s * (r + 36), 2, 40), (s * (r + 2), 0, 46)], 9, 10, 4)
        lathe(0x9a6136, 'wood', [(-62, 10), (-58, 14), (58, 14), (62, 10)], 'x', 16, y=176)
    for k in range(3):
        bar(0xc3c7c8, 'galvanised', (-250 + 14 * k, top + 16 + 4 * k, 150 + k * 22), (260, top + 16, 150 + k * 22), 11, 10)
    # Tongs, for the look of the thing.
    for s in (-1, 1):
        pipe(0xc9cdce, 'bright', [(160, top + 8, -190), (210, top + 10, -100 + s * 10), (250, top + 10, 20 + s * 20), (262, top + 10, 60 + s * 14)], 6, 6, 4)


def jingle():
    """A pink chime horn beside the cone off the truck's roof."""
    with at(-150, top + 112, -70, ry=.2):
        horn(0xf0a6bf, 112, 190)
        # A cream lip, and cream down the throat.
        lathe(0xfff2dc, 'paint', [(194, 106), (198, 117), (203, 119), (207, 114), (206, 104), (162, 74), (121, 46)], 'z', 32, smooth=.8)
    block(0xf6efe0, 'enamel', -150, top + 24, -90, 90, 46, 90, 5, 2)
    with at(130, top, -10, rz=-.05):
        lathe(0xd79a4c, 'polymer', [(0, 30), (4, 40), (150, 92), (160, 104), (182, 106), (184, 90)], 'y', 28, smooth=.4)
        if not low():
            for k in range(9):
                for s in (-1, 1):
                    path = []
                    for i in range(9):
                        t = i / 8
                        a = tau * k / 9 + s * t * 1.1
                        q = 40 + 53 * t
                        path.append((q * cos(a), 6 + 146 * t, q * sin(a)))
                    sweep(0xb87a34, 'polymer', path, 3, 5)
        swirl = []
        n = 26 if low() else 74
        for k in range(n):
            t = k / (n - 1)
            a = t * tau * 3.4
            q = 62 * (1 - t) ** .8
            swirl.append((q * cos(a), 196 + 176 * t, q * sin(a)))
        sweep(0xfff0ea, 'enamel', swirl, [44 * (1 - k / (n - 1)) ** .6 + 4 for k in range(n)], 14)
        ball(0xc3201c, 'enamel', 0, 388, 0, 20, 18)
        for k in range(16):
            a = k * 2.4
            q = 88 - k * 3
            block([0xe8447a, 0x3b8fd0, 0xf2c230, 0x5cb04a][k % 4], 'polymer', q * cos(a), 214 + k * 7, q * sin(a), 22, 7, 7, 2, ry=a * 2, rz=.6) if not low() else None


def fortress():
    """Decking, sandbags and a rolled rope ladder."""
    for r in range(3):
        for k in range(3):
            s = tint(block(0x9a7850, 'timber', 6 * (r % 2), top + 13 + r * 27, -112 + k * 92 + 6 * r, 640 - 30 * r, 25, 84, 1.6), lambda x, y, z, q=r * 3 + k: mix(0xa9855a, 0x75573a, .5 + .5 * n3(x, y, z, .006, q)))
            s.grain = 'x'
    y = top + 82
    for k, (x, z, a, yy) in enumerate(((-160, -70, .1, 0), (-150, 60, -.08, 0), (-150, -6, .5, 62))):
        with at(x, y + 34 + yy, z, ry=a):
            n = 5 if low() else 12
            rows = []
            for i in range(n + 1):
                u = i / n * 2 - 1
                q = (1 - abs(u) ** 5) ** .5 * .9 + .1
                rows.append([(u * 140, 32 * q * copysign(abs(sin(t)) ** .7, sin(t)) + 3 * n3(u * 3, t, k, 1, k), (30 + 34 * q) * copysign(abs(cos(t)) ** .7, cos(t))) for t in (tau * (j + .5) / 16 for j in range(16))])
            solid(0xc3b088, 'cloth', rows, 0, smooth=1.1)
    with at(150, y, 0):
        rope_coil(118, 6, 0, 10)
        for k in range(5):
            with at(0, 16 + k * 17, 0, ry=.5 * k):
                lathe(0x8a6238, 'wood', [(-150, 11), (-147, 14), (147, 14), (150, 11)], 'x', 12)


def ejector():
    """A bucket seat with a rocket pack under it and the striped handle."""
    with at(0, top, -30, s=.62):
        c = 0x2a2d31
        for s in (-1, 1):
            block(0x6f7679, 'steel', s * 150, 20, 40, 34, 40, 440, 3)
            lathe(0xd8d4c8, 'enamel', [(-190, 10), (-186, 40), (120, 40), (150, 30), (170, 24)], 'z', 24, x=s * 62, y=66, z=10)
            lathe(0x7b1d16, 'enamel', [(60, 41), (62, 42), (90, 42), (92, 41)], 'z', 24, x=s * 62, y=66, z=10)
        plate(c, 'leather', rounded(400, 400, 70, 6), 116, 196, 26, 'y', segments=3)
        for s in (-1, 1):
            with at(s * 186, 200, 10):
                plate(0xb8261b, 'leather', [(-180, -70), (170, -70), (150, 20), (-60, 60), (-180, 90)], -26, 26, 20, 'x', segments=3)
        with at(0, 190, -170, rx=-.2):
            with at(0, 300, 0):
                plate(c, 'leather', [(-190, -290), (190, -290), (210, 60), (170, 190), (110, 250), (-110, 250), (-170, 190), (-210, 60)], -60, 40, 28, 'z', segments=3)
                for s in (-1, 1):
                    plate(0xb8261b, 'leather', [(s * a, b) for a, b in ((130, -270), (196, -270), (212, 60), (172, 184), (120, 160), (140, 40))], 20, 84, 20, 'z', segments=3)
                with at(0, 320, 10):
                    plate(c, 'leather', rounded(230, 130, 44, 5), -50, 40, 24, 'z', segments=3)
                for s in (-1, 1):
                    strap([(s * 60, 240, 44), (s * 60, 120, 52), (s * 50, -60, 56), (s * 34, -230, 62)], 46, 5, 0xc9c4b4)
        # The handle between the knees.
        path = curve([(-60, 196, 150), (-70, 250, 176), (-40, 300, 190), (40, 300, 190), (70, 250, 176), (60, 196, 150)], 6)
        tint(sweep(0xf0bd20, 'polymer', path, 15, 14), lambda x, y, z: 0x17191a if int((x + y * .9 + 900) / 17) % 2 else 0xf0bd20)


def duster():
    """Boom sections, their nozzles, and the slim tank that feeds them."""
    with at(0, top + 86, -86):
        lathe(0xe6e1cf, 'polymer', [(-250, 6), (-246, 50), (-226, 78), (-200, 84), (200, 84), (226, 78), (246, 50), (250, 6)], 'x', 36, smooth=.8)
        for x in (-140, 140):
            lathe(graphite, 'steel', [(x - 15, 84), (x - 14, 88), (x + 14, 88), (x + 15, 84)], 'x', 36)
        lathe(0x202224, 'polymer', [(80, 34), (104, 34), (108, 28), (108, 3)], 'y', 24, shape=lambda a, u: 1 + .05 * cos(a * 9))
        lathe(signal, 'enamel', [(-52, 85), (-51, 86), (51, 86), (52, 85)], 'x', 36)
    for k in range(3):
        z = 52 + k * 46
        bar(0xb9bfc2, 'galvanised', (-316, top + 22, z), (316, top + 22, z), 14, 14)
        for j in range(5):
            x = -240 + j * 120 + 12 * k
            lathe(0xb98f47, 'brass', [(20, 13), (34, 13), (36, 9), (56, 7), (57, 2)], 'y', 12, x=x, y=top + 10, z=z)
            lathe(0x202224, 'polymer', [(-19, 13), (-18, 18), (18, 18), (19, 13)], 'x', 14, x=x, y=top + 22, z=z)
    lathe(graphite, 'cast', [(-50, 6), (-46, 34), (36, 34), (44, 24), (60, 22), (61, 4)], 'z', 24, x=262, y=top + 50, z=-120)


def rimgun():
    with at(120, top + 104, -20, ry=-pi / 2 + .16, s=.8):
        m249()
    pipe(0xb9bfc2, 'galvanised', [(-318, top + 24, 172), (-150, top + 24, 150), (0, top + 24, 144), (150, top + 24, 150), (318, top + 24, 172)], 21, 14, 4)
    for x in (-180, 180):
        lathe(graphite, 'steel', [(-30, 22), (-28, 28), (28, 28), (30, 22)], 'x', 18, x=x, y=top + 24, z=153)


def bombs():
    for s in (-1, 1):
        with at(s * 152, top + 207, -20, ry=.3 * s, s=.86):
            bottle()
    for z in (-1, 1):
        block(0x8a6238, 'timber', 0, top + 16, -20 + z * 142, 600, 32, 26, 2)


def fireworks():
    paints = [0xd8362c, 0xf2b01e, 0x2f8f57, 0x2f6fc0, 0x8a3fa0]
    for n in range(5):
        with at(-220 + n * 110, top + 48, 0, ry=pi):
            rocket(paints[n])
    for n in range(4):
        with at(-165 + n * 110, top + 136, 0, ry=pi):
            rocket(paints[(n + 3) % 5])
    for z in (-110, 90):
        block(0x8a6238, 'timber', 0, top + 8, z, 590, 16, 28, 2)


def fans():
    with at(0, top + 66, -6, rx=-pi / 2, s=.62):
        ducted_fan()
    pipe(0xb9bfc2, 'galvanised', [(-300, top + 18, 190), (300, top + 18, 190)], 14, 12, 2)


def anchor():
    with at(-130, top, -10, s=1.05):
        rope_coil(150, 9, 0, 14)
    with at(150, top + 122, 150, rx=-pi / 2 + .12, ry=.12, s=.8):
        grapnel()


def tough():
    """A bolt of ripstop with its webbing bands, one turn loose."""
    c, band = 0xdc3f34, 0xf0e6cc
    with at(0, top + 106, -20):
        lathe(c, 'cloth', [(-262, 60), (-262, 100), (-258, 104), (258, 104), (262, 100), (262, 60)], 'x', 48, smooth=.9, shape=lambda a, u: 1 + .012 * sin(a * 9))
        for x in (-186, -62, 62, 186):
            lathe(band, 'cloth', [(x - 16, 104.6), (x - 15, 107), (x + 15, 107), (x + 16, 104.6)], 'x', 48)
        for s in (-1, 1):
            for r in (30, 48, 66, 84):
                if not low():
                    sweep(mix(c, 0, .35), 'cloth', [(s * 262, r * cos(tau * k / 30), r * sin(tau * k / 30)) for k in range(30)], 3, 5, closed=True)
            lathe(0xc9a878, 'paper', [(s * 256, 26), (s * 270, 26), (s * 270, 20), (s * 262, 18)][::s], 'x', 24)
        sheet(c, 'cloth', lambda u, v: ((v - .5) * 520, -100 + 6 * sin(v * 14) * u, 20 + 150 * u), 8, 14, 3, smooth=1.1)
    label('RIPSTOP', 180, top + 3, 168, 20, axis='y')


# kit, vehicle, name on the front, what is on the lid
table = [
    ('flame', 'GRACKLE', 'FLAMETHROWER', flame), ('pod', 'GRACKLE', 'SEARCHLIGHT', pod), ('winch', 'GRACKLE', 'CARGO WINCH', winch_),
    ('cell', 'GRACKLE', 'SPARE BATTERY', cell), ('thermal', 'GRACKLE', 'THERMAL CAMERA', thermal), ('speaker', 'GRACKLE', 'LOUDSPEAKER', speaker),
    ('wing', 'PARAMOTOR', 'LARGE WING', wing), ('flares', 'PARAMOTOR', 'HAND FLARES', flares), ('can', 'PARAMOTOR', 'SPARE FUEL', can),
    ('duster', 'PARAMOTOR', 'CROP DUSTER', duster),
    ('hose', 'FIRE TRUCK', 'CHARGED HOSE', hose), ('ladder', 'FIRE TRUCK', 'AERIAL LADDER', ladder), ('foam', 'FIRE TRUCK', 'FOAM TANK', foam),
    ('bumper', 'POLICE', 'PUSH BUMPER', bumper), ('lights', 'POLICE', 'LIGHT BAR', lights), ('spikes', 'POLICE', 'ROAD FLARES', spikes),
    ('jingle', 'POLICE', 'ICE CREAM JINGLE', jingle),
    ('armor', 'CITY BUS', 'ARMOR PLATE', armor), ('plow', 'CITY BUS', 'PLOW BLADE', plow), ('fortress', 'CITY BUS', 'FORTRESS DECK', fortress),
    ('lamp', 'PICKUP', 'SEARCHLIGHT', lamp), ('generator', 'PICKUP', 'GENERATOR', generator),
    ('fob', 'SEDAN', 'CAR ALARM', fob), ('runflat', 'SEDAN', 'RUN-FLAT TIRES', runflat), ('ejector', 'SEDAN', 'EJECTOR SEAT', ejector),
    ('silencer', 'GOLF CART', 'QUIET MOTOR', silencer), ('trailer', 'GOLF CART', 'AMMO TRAILER', trailer),
    ('battery', 'E-SCOOTER', 'BATTERY', battery), ('rack', 'BIKE', 'BIKE RACK', rack), ('seat', 'PEDICAB', 'PASSENGER SEAT', seat),
    ('tackle', 'KAYAK', 'FISHING TACKLE', tackle), ('drybag', 'KAYAK', 'DRY BAG', drybag),
    ('bowgun', 'PONTOON', 'BOW GUN', bowgun), ('grill', 'PONTOON', 'BARBECUE GRILL', grill),
    ('rimgun', 'BALLOON', 'RIM GUN', rimgun), ('bombs', 'BALLOON', 'PROPANE BOMBS', bombs), ('fireworks', 'BALLOON', 'FIREWORKS', fireworks),
    ('fans', 'BALLOON', 'STEERING FANS', fans), ('anchor', 'BALLOON', 'ANCHOR LINE', anchor), ('tough', 'BALLOON', 'TOUGH ENVELOPE', tough),
]


def filled(vehicle, name, what):
    def model():
        case(vehicle, name)
        what()
    return model


items = tidy({'Kit ' + kit_: filled(vehicle, name, what) for kit_, vehicle, name, what in table})
