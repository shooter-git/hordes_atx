"""Night vision goggles, and the open case a flight crew left them in. A
fictional design: no maker's shape, name or mark, and only the outside.

Worn: the origin lies midway between the eyes, the lenses look along -z, and
the whole turns up about `hinge`, whose two pins sit on either side of a
headlamp's case, so that the lamp shines out between the arms. The case is an
item of its own, the ground at y 0 and its front to +z, with a second pair in
the foam: the two would shade each other if they were baked together.
"""
from shapes import *

pack = 'gear'

shell_, rubber_, metal, screw_ = 0x1d2022, 0x141617, 0x34393d, 0x7f868a
tape_, ink_ = 0xd2cab2, 0x2b2c2a
foam, hollow = 0x9fa29b, 0x7b7f79
# Half the way between the eyes, and the pin over the brow.
EYE, PIN = 32, (62, -50)
# Where the arms are screwed to the bridge.
FOOT = (28, -68)


def turned(c, f, rows, n=28, shape=None, smooth=.62, bevel=0):
    """Turn (z, radius) points about z, without ends: nobody sees those."""
    # The plain copy has one count all along, so that no ring gapes at the next.
    n = n if not low() else 14 if n > 24 else 8
    bm = bmesh.new()
    rings = [[bm.verts.new((r * (shape(j) if shape and k not in (0, len(rows) - 1) else 1) * cos(tau * (j + .5) / n),
                            r * (shape(j) if shape and k not in (0, len(rows) - 1) else 1) * sin(tau * (j + .5) / n), z)) for j in range(n)]
             for k, (z, r) in enumerate(rows)]
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            k = (j + 1) % n
            bm.faces.new((a[j], b[j], b[k], a[k]))
    bm.normal_update()
    # From the back rim to the front one the faces look outward.
    return Skin(bm, c, f, bevel, 1, smooth=smooth)


def capsule(a, b, ra, rb, n=7):
    """The outline round two circles, as (z, y) points."""
    if low():
        n = 3
    way = atan2(b[1] - a[1], b[0] - a[0])
    out = []
    for (z, y), r, start in ((b, rb, -pi / 2), (a, ra, pi / 2)):
        out += [(z + r * cos(way + start + pi * k / (n - 1)), y + r * sin(way + start + pi * k / (n - 1))) for k in range(n)]
    return out


def tube(taped):
    """One of the two, its axis on z: the cup at the eye, the lens in front."""
    cup = turned(rubber_, 'rubber', [(-40, 12.6), (-34, 14.4), (-28.6, 17.6), (-28, 18.4), (-28.8, 19), (-32, 18.4), (-38, 17), (-42, 18), (-46, 16.6), (-52, 16.2)] if not low()
                 else [(-38, 12), (-28, 18.6), (-34, 18.2), (-52, 16.4)], 28, smooth=1)
    cup.wear = 0
    turned(0x14241a, 'lens', [(-38.6, .4), (-38.9, 7), (-40, 12.8)], 18 if not low() else 28, smooth=1.2)
    # For the eye that needs glasses: a fine ring of bare metal.
    fine_ = turned(metal, 'knurl', [(-51.6, 15.5), (-52, 17.4), (-59, 17.4), (-59.5, 15.6)] if not low() else [(-52, 17.6), (-59.5, 17.6)], 28, smooth=.9)
    fine_.wear, fine_.fine = 0, 20
    body = turned(shell_, 'polymer', [(-59, 16.2), (-60, 16.6), (-84, 16.6), (-86, 17.4)] if not low() else [(-52, 16.6), (-86, 16.8)], 28)
    body.wear, body.fine = 0, 20
    # The one that is turned to see near or far: grooves for a gloved finger.
    ring_ = turned(0x1a1c1e, 'rubber', [(-85.6, 18), (-86.6, 21.8), (-102.6, 21.8), (-103.6, 19)] if not low() else [(-85.6, 17), (-87, 21.4), (-103, 21.4)],
                   54 if not low() else 28, (lambda j: 1 if j % 3 else .92) if not low() else None, smooth=.4 if not low() else 1)
    ring_.fine = 24
    # The front ring and its glass, set back where a thumb does not reach it.
    front = turned(shell_, 'polymer', [(-103, 19.6), (-104.4, 21.4), (-116.8, 23), (-118, 22.2), (-117.4, 20.4), (-110.6, 18.2)] if not low()
                   else [(-102.6, 21.3), (-116, 23), (-118, 22), (-112, 18.4)], 32, smooth=.7)
    front.fine = 14
    if not low():
        # Its lip is the first to touch whatever they are laid on.
        turned(0x8b9194, 'steel', [(-117.4, 22.75), (-118.15, 22.2), (-118, 21.5)], 32, smooth=1.4)
    turned(0x203a30, 'lens', [(-110.8, 18.6), (-112.6, 13.6), (-113.8, 7), (-114.2, .4)] if not low() else [(-111.8, 19.4), (-114, .4)], 30, smooth=1.4)
    if taped:
        # A turn of pale tape, to tell them from another pair in the dark.
        flat(turned(tape_, 'paper', [(-65.4, 17), (-65.5, 17.6), (-82.4, 17.6), (-82.5, 17)] if not low() else [(-64, 17.6), (-83, 17.8)], 28, smooth=1.2))
    if low():
        return
    if taped:
        # Its end has come away a little.
        with at(rz=-2.5):
            flat(plate(tape_, 'paper', [(16.6, 1), (17.4, -4), (18.6, -7.4), (18.9, -7.2), (17.8, -3.8), (17.2, 1)], -82.3, -65.6, 0, 'z'))
    for a, z in ((-.5, -62.5), (pi + .5, -62.5)):
        with at(rz=a):
            screw(screw_, 16.5, 0, z, 1.7, 'x', 1)
    # Marks to set it by.
    for k in range(5):
        with at(rz=1.1 + k * .2):
            flat(block(0xd7dcd8, 'paint', 17.5, 0, -57.4 + (k % 2) * .5, .2, .7, 2.4 - (k % 2), 0))


def arms(folded):
    """The fork that holds the bridge to the brow, on a pin and a bolt."""
    (py, pz), (fy, fz) = PIN, FOOT
    with at(0, fy, fz, rx=.93 if folded else 0):
        top = (pz - fz, py - fy)
        for s in (-1, 1):
            bar_ = plate(shell_, 'enamel', capsule((0, 0), top, 7.6, 9), *sorted((s * 28, s * 33)), 1, segments=2)
            bar_.wear, bar_.fine = .16, 9
            if not low():
                # A slot milled through it, to save weight.
                bar_.cut(cutter(plate, capsule((3.6, 9.6), (13.2, 25.6), 2.7, 2.7, 5), *sorted((s * 26, s * 35)), 0))
            # The knuckle: a drum on the lamp's side, a slotted bolt outside.
            pin(metal, 'steel', s * 27, top[1], top[0], 6.6, 2.4, 'x', 20)
            pin(metal, 'knurl', s * 35, top[1], top[0], 7.4, 4, 'x', 26, .8)
            if low():
                continue
            pin(screw_, 'steel', s * 37.2, top[1], top[0], 4.4, 1.2, 'x', 16, .4)
            block(0x0b0b0c, 'rubber', s * 37.9, top[1], top[0], .3, 1.3, 7, 0, rx=.6)
            screw(screw_, s * 33, 0, 0, 3.6, 'x', s)


def pair(folded=False):
    for s in (-1, 1):
        with at(s * EYE):
            tube(s < 0)
        # Each slides on two rods, for eyes nearer or further apart.
        lug = plate(shell_, 'enamel', [(20.4, 8), (20.4, 22), (23.4, 25), (39, 25), (43.6, 20), (43.6, 8)] if s > 0 else [(-43.6, 8), (-43.6, 20), (-39, 25), (-23.4, 25), (-20.4, 22), (-20.4, 8)],
                    -80, -61, 1.1, 'z', segments=2)
        lug.wear, lug.fine = .16, 9
        if not low():
            for z in (-65, -76):
                pin(screw_, 'steel', s * 44, 17, z, 2.9, 1.6, 'x', 14)
                block(0x0b0b0c, 'rubber', s * 44.9, 17, z, .25, .9, 4.4, 0, rx=.5 + z)
    if not low():
        for z in (-65, -76):
            pin(0x9aa1a4, 'bright', 0, 17, z, 2.2, 86, 'x', 10)
    middle = plate(shell_, 'enamel', [(-14, 7), (14, 7), (18.8, 11), (18.8, 22.6), (14.4, 27), (-14.4, 27), (-18.8, 22.6), (-18.8, 11)], -82.6, -58, 1.5, 'z', segments=2)
    middle.wear, middle.fine = .16, 9
    # The lid over its battery, opened with a coin.
    lathe(metal, 'steel', [(-82, 8), (-86.4, 8), (-87.2, 7.2), (-87.2, .4)], 'z', 24, y=17)
    if not low():
        block(0x0b0b0c, 'rubber', 0, 17, -87.3, 10.5, 1.7, .3, 0, rz=.35)
        # Off, on, and on with its own lamp: a knob with one pale line.
        lathe(metal, 'knurl', [(26.6, 7), (27, 7.4), (32.4, 7), (33, 6.2), (33, .4)], 'y', 24, z=-71)
        flat(block(0xe8e2d6, 'paint', 0, 33.15, -74, 1.2, .25, 5, 0))
        for k in range(3):
            a = -.7 + .7 * k
            flat(block(0xe8e2d6, 'paint', 10.4 * sin(a), 27.1, -71 - 10.4 * cos(a), 1, .25, 1.9, 0, ry=-a))
    # Its lamp, which only they can see by.
    turned(shell_, 'polymer', [(-62, 6), (-63, 8), (-94, 8), (-98.4, 9.4), (-101, 9.4), (-101.6, 8.6), (-100.6, 7.4)] if not low() else [(-62, 8), (-96, 8), (-101, 9), (-100, 7)], 22)
    turned(0x3a1211, 'lens', [(-99.8, 7.6), (-101, 4), (-101.4, .3)], 16, smooth=1.4)
    arms(folded)


# ---- the case --------------------------------------------------------------
W, D, H = 292, 172, 78
# Its middle, so that box and lid together lie round the origin.
BACK = 24
TOP = 71


def ground(w, d, r, *rows, n=5):
    """A tray or a lid: rounded rectangles one over the other, (y, less)."""
    k = 3 if low() else n
    return [[(x, y, z) for x, z in rounded(w - 2 * less, d - 2 * less, r - less * .5, k)] for y, less in rows]


def scuffed(x, y, z):
    return .75 * step(.25, .6, n3(x, y, z, .05, 4)) * step(H, H - 22, y) * step(120, 142, abs(x))


def buried(before, y):
    """Take away what the foam hides of whatever was laid in it since."""
    for s in kit.item.parts[kit.part][before:]:
        gone = [f for f in s.bm.faces if all((s.frame @ v.co).y < y for v in f.verts)]
        bmesh.ops.delete(s.bm, geom=gone, context='FACES')


def box():
    c = 0x24282b
    tray = solid(c, 'polymer', ground(W, D, 20, (0, 9), (5, 2), (62, 1), (64, -3), (70, -3), (72, 0), (H, 0), (H, 4.5), (TOP - 6, 5.5)), 1.1, 2)
    rubbed(tray, scuffed)
    for sx in (-1, 1):
        for sz in (-1, 1):
            with at(sx * (W / 2 - 17), 0, sz * (D / 2 - 17)):
                plate(rubber_, 'rubber', rounded(40, 40, 13, 3), 0, 30, 3, 'y', segments=2)
    if not low():
        for s in (-1, 1):
            for x in (-112, -38, 38, 112):
                block(c, 'polymer', x, 34, s * (D / 2 - .6), 13, 52, 5, 1.8, 2)
            for z in (-36, 36):
                block(c, 'polymer', s * (W / 2 - .6), 34, z, 5, 52, 13, 1.8, 2)
    # Tape along the front, with what is inside.
    flat(plate(tape_, 'paper', [(-104, 6.6), (104.6, 6), (105.4, 9), (104.2, 26.6), (-104.6, 27.4), (-105, 17)], D / 2 + 2.2, D / 2 + 2.7, 0, 'z'))
    print_(ink_, 'NIGHT VISION', 0, 16.8, D / 2 + 2.9, 13.4, 1, 'paint', axis='z')
    for x in (-88, 88):
        # Over-centre latches, thrown open.
        block(metal, 'steel', x, 57, D / 2 + 3, 32, 20, 5, 1.4)
        if not low():
            block(c, 'polymer', x, 51, D / 2 + 8.4, 27, 4, 15, 1.4, 2, rx=.5)
            pin(screw_, 'bright', x, 58, D / 2 + 6.4, 1.9, 30, 'x', 8)
    pipe(rubber_, 'rubber', [(-42, 60, D / 2 + 1), (-42, 57, D / 2 + 6), (-36, 50, D / 2 + 9), (36, 50, D / 2 + 9), (42, 57, D / 2 + 6), (42, 60, D / 2 + 1)], 4.2, 8, 3)
    if not low():
        for s in (-1, 1):
            block(metal, 'steel', s * 42, 60, D / 2 + 3, 14, 12, 7, 1.4)
        # Lets the air in after a flight.
        lathe(metal, 'steel', [(0, 6), (3, 6), (3.6, 5.2), (3.6, .4)], 'z', 14, x=118, y=57, z=D / 2)


def bed():
    """Foam cut to fit what lies in it."""
    slab = plate(lambda x, y, z: foam if y > TOP - .6 else hollow, 'rubber', rounded(W - 10, D - 10, 15, 3 if low() else 5), 34, TOP, 0, 'y')
    slab.fine = 16
    if low():
        return
    # The two tubes, the bridge with room for a finger on either side, three
    # cells and the place of a fourth, and the caps for the lenses.
    holes = []
    with at(-60, 0, 0):
        for s in (-1, 1):
            with at(s * EYE):
                holes.append(cutter(plate, rounded(50, 104, 14, 4), 46, 90, 0, 'y'))
        holes.append(cutter(plate, rounded(132, 34, 12, 4), 52, 90, 0, 'y'))
    for k in range(4):
        with at(78, 0, -56 + k * 21):
            holes.append(cutter(plate, rounded(60, 17.6, 3, 3), 57, 90, 0, 'y'))
    with at(78, 0, 46):
        holes.append(cutter(plate, rounded(100, 52, 25, 5), 60, 90, 0, 'y'))
    slab.cut(*holes)


def contents():
    before = len(kit.item.parts[kit.part])
    # Lenses to the front, the arms folded back over the tubes.
    with at(-60, 73, -71, ry=pi + .012):
        pair(True)
    buried(before, 60)
    if low():
        return
    for k in range(3):
        # Plain cells, two of them put back the other way round.
        with at(78, 65.6, -56 + k * 21, ry=pi if k else 0):
            lathe(0x2f3a33, 'paint', [(-25, 7.6), (-24.6, 8), (12, 8)], 'x', 16)
            lathe(0xa87546, 'brass', [(12, 8), (24, 8), (24.8, 7.4), (24.8, 2.8), (26.6, 2.6), (26.6, .3)], 'x', 16)
    for s in (-1, 1):
        with at(78 + s * 24.6, 0, 46 + s * 1.2):
            cap = lathe(rubber_, 'rubber', [(60, 23), (71.6, 23.4), (73, 22.4), (73, 19), (71.6, 18), (71.6, .4)], 'y', 28)
            cap.wear = 0
            lathe(0x202325, 'rubber', [(71.4, 9), (72.6, 8.4), (72.6, .3)], 'y', 16)
    # The cord that keeps the two together.
    pipe(0x4b5a3c, 'cloth', [(58, 73.6, 40), (70, 76, 60), (84, 74.4, 66), (96, 76.4, 54), (99, 73.6, 45)], 1.3, 5, 4)


def lid():
    """Thrown back past upright, on a stay, its foam in soft points."""
    c = 0x24282b
    with at(0, H, -D / 2 + 1, rx=-1.72):
        with at(0, 0, D / 2 + 1):
            top = solid(c, 'polymer', ground(W, D, 20, (6, 6), (0, 4.5), (0, 0), (5, 0), (7, -3), (12, -3), (14, 1), (29, 3), (34, 9)), 1.1, 2)
            top.wear = .8
            n, m = (6, 4) if low() else (24, 14)
            w, d = W - 11, D - 11
            bm = bmesh.new()
            grid = [[bm.verts.new((-w / 2 + w * i / n, 4, -d / 2 + d * j / m)) for j in range(m + 1)] for i in range(n + 1)]
            if not low():
                for i in range(1, n):
                    for j in range(1, m):
                        grid[i][j].co.y = 5 - 10 * (i % 2) * (j % 2)
            for a, b in zip(grid, grid[1:]):
                for j in range(m):
                    bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
            points = Skin(bm, foam, 'rubber', 0, 1, smooth=1.6)
            points.fine = 16
            if not low():
                for x in (-88, 88):
                    # What the latches catch on.
                    block(metal, 'steel', x, 10, D / 2 + 2, 26, 7, 6, 1.2)
                for x in (-112, -38, 38, 112):
                    block(c, 'polymer', x, 33, 0, 13, 5, 132, 1.8, 2)
    for x in (-92, 92):
        pin(metal, 'steel', x, H - 1, -D / 2 - 2, 4.4, 44, 'x', 12)
    if not low():
        # A thin steel stay on the right.
        bar(screw_, 'steel', (W / 2 - 7, H - 4, -14), (W / 2 - 7, H + 62, -D / 2 - 4), 1.7, 6)
        for y, z in ((H - 4, -14), (H + 62, -D / 2 - 4)):
            pin(metal, 'steel', W / 2 - 7, y, z, 4, 4, 'x', 12)


def open_case():
    mark('hinge', 0, *PIN, (1, 0, 0))
    grime = spatter((0, 0, 130, 120, .5), (-140, 0, 20, 70, .5))
    with layer('case'), at(0, 0, BACK):
        with dusty(lambda x, y, z: .4 * step(34, 0, y) + .5 * grime(x, y, z)):
            box()
        bed()
        contents()
        lid()


items = tidy({'Night vision goggles': open_case, 'Night vision goggles+tubes': pair}, .5)
