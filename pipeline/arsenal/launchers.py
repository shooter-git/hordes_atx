"""The two rocket launchers. Fictional designs: no maker's shape, name or mark,
only a warning arrow and a few plain words.

Both are a tube on the right shoulder, its axis 75 above the grip, with the
sights out to the left so that the eye passes beside it. The tubes are open
from end to end: an empty one shows daylight. The left glove holds a block
49 mm across, about (0, 12) at z -300 (src/fit.ts).
"""
from math import pi, sin, cos, tau, hypot, radians, ceil

from craft import *
from shapes import strap
from sidearms import guard, trigger, slate

A = 75
soot, bone, signal = 0x080807, 0xd8d2bb, 0xb8301c
walnut, hide, worn = 0x4b3423, 0x3a2a1d, 0x3b4028


# ---- shapes on a tube -----------------------------------------------------
def sleeve(c, f, rows, n=40, inside=False, smooth=.62):
    """The bare wall of a tube through (z, radius) points, without ends. A tube
    leaves out what a band covers, so that the band's shade stays under it."""
    n = seg(n, 16)
    bm = bmesh.new()
    rings = [[bm.verts.new((r * cos(tau * (j + .5) / n), A + r * sin(tau * (j + .5) / n), z)) for j in range(n)] for z, r in rows]
    for a, b in zip(rings, rings[1:]):
        for j in range(n):
            k = (j + 1) % n
            bm.faces.new((a[j], b[j], b[k], a[k]) if inside else (a[j], a[k], b[k], b[j]))
    return Skin(bm, c, f, 0, 1, smooth=smooth)


def bore(*rows):
    """The inside of a tube, sooted: the dullest finish there is and no dust, or
    the sky would shine in it and it would not look hollow."""
    with dusty(lambda x, y, z: -1):
        sleeve(soot, 'concrete', rows, inside=True)


def hoop(c, f, z0, z1, r, thick=1.6):
    """A rolled band round a tube of radius r, worn a little at its edges."""
    if low():
        # As many sides as the tube, or that would come through.
        return sleeve(c, f, [(z0, r + thick), (z1, r + thick)], 44)
    s = sleeve(c, f, [(z0 - .25, r - .5), (z0 + .7, r + thick), (z1 - .7, r + thick), (z1 + .25, r - .5)], 36, smooth=2)
    s.wear = .7
    return s


def between(z0, z1, bands):
    """The stretches from z0 to z1 that no band (from, to) lies over."""
    if low():
        return [(z0, z1)]
    out = []
    for a, b in sorted(bands):
        if a > z0:
            out.append((z0, a - .2))
        z0 = max(z0, b + .2)
    return out + [(z0, z1)] if z1 > z0 else out


def sooty(c, r):
    """The colour outside, powder black inside."""
    return lambda x, y, z: soot if hypot(x, y - A) < r else c


@contextmanager
def turned(degrees):
    """Work on the top of the tube, then turn it that far toward the left:
    x across, y out from the axis, z along."""
    with at(0, A, 0, rz=radians(degrees)):
        yield


def lay(skin, r, degrees, z, side=1, lift=.35):
    """Wrap a flat print round the tube: its x runs along the tube, its y round
    it, so that it reads from the left (side 1) or from the right (-1). It lies
    in narrow flat strips, which the packer keeps as sharp as it keeps letters."""
    if not skin:
        return
    bm, wide = skin.bm, 4
    first = min(v.co.y for v in bm.verts)
    lines = [first + wide * k for k in range(1, ceil((max(v.co.y for v in bm.verts) - first) / wide))]
    for y in lines:
        cut = bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(0, y, 0), plane_no=(0, 1, 0), dist=.001)
        bmesh.ops.split_edges(bm, edges=[e for e in cut['geom_cut'] if isinstance(e, bmesh.types.BMEdge)])

    def round_(y):
        a = radians(degrees) - side * y / r
        return Vector((-(r + lift) * sin(a), A + (r + lift) * cos(a)))

    places = {}
    for face in bm.faces:
        k = int((face.calc_center_median().y - first) / wide)
        a, b = round_(first + wide * k), round_(first + wide * (k + 1))
        for v in face.verts:
            # A hair apart, so that each strip is a piece of its own.
            t = max(.0008, min(.9992, (v.co.y - first) / wide - k))
            places[v] = (*a.lerp(b, t), z + side * v.co.x)
    for v, co in places.items():
        v.co = co
    return skin


def seat(points, r, half):
    """An outline that sits on the tube, for turned(): `points` from left to
    right over the top, closed along the wall below, so nothing shows inside."""
    n = 5 if low() else 9
    a = radians(half)
    return points + [(r * sin(a - 2 * a * k / (n - 1)), r * cos(a - 2 * a * k / (n - 1))) for k in range(n)]


def ahead(outline, side):
    """The same shape for either side, its -x toward the muzzle."""
    return outline if side > 0 else [(-x, y) for x, y in outline][::-1]


def aft(outline, side):
    return ahead(outline, -side)


def paint_on(c, outline, f='paint'):
    """A flat painted shape, its corners given anticlockwise."""
    bm = bmesh.new()
    bm.faces.new([bm.verts.new((x, y, 0)) for x, y in outline])
    bmesh.ops.triangulate(bm, faces=bm.faces)
    return flat(Skin(bm, c, f, 0, 1))


def words(c, text, h, r, degrees, z, side):
    return lay(print_(c, text, 0, 0, 0, h, axis='z', weight=.17), r, degrees, z, side, .5)


def arrow(long, h, bar=.36):
    """An arrow along x, pointing to -x, its middle at the origin."""
    a, b, k = long / 2, h / 2, h * bar / 2
    return [(-a, 0), (-a + h * .95, -b), (-a + h * .95, -k), (a, -k), (a, k), (-a + h * .95, k), (-a + h * .95, b)]


def box_(w, h, x=0, y=0):
    return [(x - w / 2, y - h / 2), (x + w / 2, y - h / 2), (x + w / 2, y + h / 2), (x - w / 2, y + h / 2)]


def wire(c, f, path, r, n=8, closed=False):
    """Bent rod or cable: round enough with few sides, its shade smooth."""
    s = sweep(c, f, path, r, n, closed=closed)
    s.smooth = 1
    return s


def circle(r, z, n):
    n = seg(n, 14)
    return [(r * cos(tau * k / n), A + r * sin(tau * k / n), z) for k in range(n)]


def peep(c, x, y, z, r):
    """The ring one looks through, r to its middle. The side toward the eye is a
    flat piece of its own, which the packer keeps round."""
    n = 18 if low() else 32
    wall = [(-1.4, .5), (1.4, .5), (1.4, -.5), (-1.4, -.5)]
    solid(c, 'steel', [[(x + (r + q) * cos(tau * j / n), y + (r + q) * sin(tau * j / n), z + u) for j in range(n)] for u, q in wall], closed=True)
    if low():
        return
    bm = bmesh.new()
    rims = [[bm.verts.new((x + q * cos(tau * j / n), y + q * sin(tau * j / n), z + 1.6)) for j in range(n)] for q in (r - .8, r + .8)]
    for j in range(n):
        k = (j + 1) % n
        bm.faces.new((rims[0][j], rims[1][j], rims[1][k], rims[0][k]))
    flat(Skin(bm, c, 'steel', 0, 1))


# ---- the rocket launcher --------------------------------------------------
def wound(shades, f, z0, z1, r):
    """Two glass tapes wound on side by side at a slant and set in resin, each
    of its own shade. Only their outer face."""
    if low():
        return [sleeve(shades[0], f, [(z0, r), (z1, r)])]
    n, width = 44, 62
    lead, hold = 2 * width, lambda z: max(z0, min(z1, z))
    tapes = []
    for s, shade in enumerate(shades):
        bm = bmesh.new()
        for i in range(-n, ceil((z1 - z0) / lead + 1) * n):
            ends = [(tau * k / n, z0 + lead * k / n + s * width) for k in (i, i + 1)]
            (a, za), (b, zb) = ends
            corners = [(a, hold(za)), (b, hold(zb)), (b, hold(zb + width)), (a, hold(za + width))]
            corners = [c for k, c in enumerate(corners) if c != corners[k - 1]]
            if len(corners) > 2:
                bm.faces.new([bm.verts.new((r * cos(a), A + r * sin(a), z)) for a, z in corners])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.003)
        tapes.append(Skin(bm, shade, f, 0, 1))
    return tapes


def lid(c, r, y, z, tilt, side):
    """An end cover hanging open from the hinge under a mouth, its ribbed face
    turned to `side` along z."""
    with at(0, y, z, rx=tilt):
        s = side
        cup = [(9, 3), (9, r - 6), (4, r), (-7, r), (-7, r - 3), (2, r - 4), (4.4, r - 9), (4.4, 3)]
        lathe(c, 'rubber', [(s * u, q) for u, q in cup], 'z', 32, y=-r - 5)
        block(c, 'rubber', 0, -4, 0, 25, 11, 8, 1.6, 2)
        lathe(slate, 'steel', [(-17, 1.8), (-16.4, 2.4), (16.4, 2.4), (17, 1.8)], 'x', 14)
        if not low():
            for k in range(4):
                with at(0, -r - 5, 0, rz=pi / 4 * k):
                    block(c, 'rubber', 0, 0, s * 9.2, 5, 2 * r - 15, 3.2, 1.2, 2)
            lathe(c, 'rubber', [(s * 8, 12), (s * 11.6, 11.4), (s * 12.4, 9.6), (s * 12.5, 2)], 'z', 28, y=-r - 5)


def rocket_launcher():
    """A light tube to fire once and throw away, drawn out to its full length:
    a wound glass-fibre outer tube, a metal one behind it, folding sights."""
    shell_, dark, metal = 0x6f6a45, 0x1d1f1d, 0x3f433a
    R, bore_, R2, bore2 = 40, 34, 36.4, 33
    front, joint, back = -472, 150, 428
    eye_x, eye_y = -106, 124
    mark('muzzle', 0, A, front - 4, (0, 0, -1))
    mark('breech', 0, A, back + 3, (0, 0, 1))
    mark('chamber', 0, A, 120)
    mark('rest', 0, A - R2, 200)
    mark('support', 0, -7, -300)
    grime = lambda x, y, z: .22 * step(.1, .8, grain(x, y, z, .012, 3)) + .2 * step(A, A - R, y)

    # The bore, black from end to end, and the outer tube in its winding.
    bore((front, bore_), (joint - 1, bore_), (joint, bore2), (back - 1, bore2))
    bands = [(z - 8, z + 8) for z in (-376, -84, 44)] + [(front + 64, front + 76)]
    with dusty(grime):
        for a, b in between(front + 29, joint - 30, bands):
            for tape in wound((shell_, 0x67633f), 'polymer', a, b, R):
                tape.rub = None if low() else lambda x, y, z: .8 * step(.18, .6, grain(x, y, z, .016, 8))
    # Rubber ring at the mouth, collar at the joint.
    lip = [(front + 1, bore_ - .1), (front - 4, 36), (front - 5, 39), (front - 3.4, 44), (front, 46), (front + 9, 46), (front + 11, 44.6), (front + 17, 44.6), (front + 19, 46), (front + 25, 46), (front + 29, R - 1)]
    sleeve(dark, 'rubber', lip, 44, smooth=1)
    collar = [(joint - 30, R - 1), (joint - 27, 44), (joint + 9, 44), (joint + 12, 42), (joint + 13, R2 - .4)] if low() else [(joint - 30, R - 1), (joint - 28, 43.4), (joint - 25, 44.6), (joint - 8, 44.6), (joint - 6, 43), (joint - 1, 43), (joint + 1, 44.6), (joint + 9, 44.6), (joint + 12, 42.4), (joint + 13, R2 - .4)]
    sleeve(dark, 'polymer', collar, 44)
    # The inner tube, drawn out, scored by its own travel.
    slide = sleeve(metal, 'enamel', [(joint + 13, R2), (back - 34, R2)])
    slide.rub = lambda x, y, z: .97 * step(.30, .55, n3(x * 7, (y - A) * 7, z * .1, .05, 2)) * step(back, joint + 60, z)
    sleeve(sooty(dark, bore2 + .4), 'polymer', [(back - 34, R2 - .4), (back - 33, 41), (back - 30, 42.4), (back - 6, 42.4), (back + 1, 41), (back + 3, 38.6), (back + 3, 36), (back - 2, bore2 - .1)], 44, smooth=1)
    with turned(0):
        # The rib that keeps the two in line, the catch that locks them open.
        block(metal, 'enamel', 0, R2 + .8, (joint + back) / 2 - 10, 6, 3, back - joint - 46, .8)
        plate(dark, 'polymer', [(-14, joint - 34), (14, joint - 34), (14, joint - 4), (9, joint + 6), (-9, joint + 6), (-14, joint - 4)], 42, 49, 2, 'y', segments=2)
        block(slate, 'steel', 0, 50, joint - 14, 13, 4.4, 20, 1.2, 2)
        if not low():
            for k in range(5):
                block(0x26282a, 'steel', 0, 52.4, joint - 21 + k * 3.4, 11, .8, 1.4, .2)
    # White lines that meet when it is drawn right out.
    for d in (62, -62):
        lay(paint_on(bone, box_(17, 3.4)), 44.6, d, joint - 16.5)
        lay(paint_on(bone, box_(15, 3.4)), R2, d, joint + 23)

    # A long rib under the tube carries the grip and the hand guard.
    plate(dark, 'polymer', [(-13, 27), (13, 27), (15, 31), (15, 39.6), (-15, 39.6), (-15, 31)], -386, 66, 1.4, 'z', segments=2)
    for z in (-376, -84, 44):
        hoop(dark, 'steel', z - 8, z + 8, R + .2, 1.9)
        for s in (-1, 1):
            with turned(180 + s * 27):
                block(dark, 'steel', 0, R + 4, z, 9, 7, 13, 1.2, 2)
                nut(slate, 0, R + 7.4, z, 3.4, 2.6, 'y', 1, f='steel')
    # Hand guard: a rounded block with a stop in front.
    out = lambda w, y0, y1, r, z: [(x, (y0 + y1) / 2 + y, z) for x, y in rounded(w, y1 - y0, r, 6)]
    solid(dark, 'polymer', [out(44, -4.4, 30, 11, -354), out(48.4, -7.2, 32, 12, -350), out(48.4, -7.2, 32, 12, -196), out(44, -4.4, 30, 11, -192)], .8, 2)
    solid(dark, 'polymer', [out(46, -10, 32, 12, -362), out(56, -14, 33, 14, -359), out(56, -14, 33, 14, -353), out(48, -9, 32, 12, -348)], .8, 2)
    for s in (-1, 1):
        plate(0x1a1b1a, 'stipple', [(-342 + a, 9 + b) for a, b in ((0, 5), (5, -9), (131, -9), (136, 5), (131, 13), (5, 13))], *sorted((s * 23.6, s * 24.6)), .4)
    # Trigger housing: an open frame, the grip on its hinge below.
    frame = plate(dark, 'polymer', [(60, 34), (54, 14), (45, 0), (36, -11), (22, -16), (-18, -26), (-28, -33), (-33, -16), (-88, -15), (-98, -6), (-104, 14), (-108, 34)], -11.6, 11.6, 2, segments=3)
    if not low():
        frame.cut(cutter(plate, [(-88, 25), (-94, 12), (-90, 0), (-62, 2), (-40, 8), (-34, 25)], -30, 30, 0))
        frame.bevel, frame.limit = 1.4, .6
    grip(0x20221f, 'polymer', 0x171917, 'stipple')
    guard([(-88, -13), (-94, -20), (-94, -30), (-85, -36), (-58, -36), (-40, -35.4), (-32, -31), (-27, -27)], dark, 'polymer', 6, 2.4)
    trigger(-54, -6, 25, 0x7a2417, w=4)
    lathe(slate, 'steel', [(-15, 6), (-13.4, 7.6), (13.4, 7.6), (15, 6)], 'x', 24, y=2, z=8)
    if not low():
        for s in (-1, 1):
            pin(0x0a0a0a, 'rubber', s * 15, 2, 8, 3.4, .5, n=6)
        for z, y in ((40, 17), (-98, 22), (-26, -16)):
            for s in (-1, 1):
                screw(slate, s * 11.6, y, z, 2.8, 'x', s, turn=z)
        # The bar that ties the trigger to the firing gear on top.
        wire(slate, 'steel', curve([(12.6, 20, -30), (15, 27, -31), (30, 38, -32), (42.6, 58, -33), (44.6, 78, -34), (39.6, 97, -35), (28, 109, -36)], 5), 2.2)
        lathe(slate, 'steel', [(11, 4.4), (14.4, 4.4), (15.2, 3.4)], 'x', 20, y=19, z=-30)

    # On top: the firing gear in its housing, a rubber bar over it, a safety.
    with turned(0):
        plate(dark, 'polymer', seat([(-25, 28), (-24, 36), (-14, 46), (-10, 48), (10, 48), (14, 46), (24, 36), (25, 28)], 36.6, 43), -204, 30, 2.4, 'z', segments=3)
    plate(0x121312, 'rubber', [(-168, 121), (-164, 128), (-156, 131.4), (-92, 131.4), (-84, 128), (-80, 121)], -10.5, 10.5, 3, segments=3)
    if not low():
        for k in range(9):
            block(0x0c0d0c, 'rubber', 0, 131.6, -153 + k * 7.2, 17, 1.6, 3.2, .7, 2)
    with at(0, 124.6, -46):
        # The safety lies back: armed.
        plate(slate, 'steel', [(-9, -14), (9, -14), (9, 6), (5, 14), (5, 44), (-5, 44), (-5, 14), (-9, 6)], -1.6, 1.8, .7, 'y', segments=2)
        lathe(0x2b2e31, 'steel', [(0, 7.4), (3.6, 7.4), (4.6, 6.2)], 'y', 24, z=-4)
        plate(signal, 'polymer', [(x, z + 43) for x, z in rounded(15, 13, 3, 4)], -1, 5.4, 1.4, 'y', segments=2)
    if not low():
        for z in (-190, 18):
            for s in (-1, 1):
                screw(slate, s * 8, 123, z, 2.8, 'y', turn=z * s)
        print_(bone, 'ARM', 0, 123.2, 14.5, 5.4, axis='y')

    folding_sights(dark, eye_x, eye_y)

    # Web sling, pulled up short along the right side.
    webbing, ends = 0x565238, []
    for z, r, s in ((front + 46, R, 1), (back - 52, R2, -1)):
        with turned(-96):
            block(slate, 'steel', 0, r + 2, z, 14, 6, 9, 1.2, 2)
            wire(slate, 'steel', [(x, r + 5.4, z + s * 9 + y) for x, y in rounded(38, 13, 5, 4)], 1.6, 7, True)
        # It goes round the far bar of the loop and back under itself.
        x, y, u = r + 5.4, 70.4, z + s * 15.5
        ends.append([(x - 2.8, y, u + s * 24), (x - 2.8, y, u + s * 5), (x - 1.8, y, u - s * 2), (x + 1.6, y, u - s * 2.4), (x + 3, y, u + s * 4)])
    middle = [(46.6, 68, -372), (45, 66, -300), (45.6, 64, -130), (49.4, 62.6, -33), (47.4, 62, 40), (48.8, 62.8, joint - 10), (46.4, 64.4, joint + 80)]
    strap(ends[0] + middle + ends[1][::-1], 32, 2.2, webbing, 4, up=(0, 1, 0)).fine = 16
    for z in (-236, -216):
        block(0x23251f, 'steel', 45.6, 65.2, z, 6, 38, 4.4, 1.2, 2)

    launcher_print(R, R2, joint, front)
    lid(dark, 45, A - 50, front + 8, .2, 1)
    lid(dark, 41, A - 46, back - 16, -.22, -1)

    with layer('load'):
        # Only what shows: the nose down the mouth, the tail in the breech.
        nose = [(-446, 1), (-445, 5), (-438, 7), (-432, 7.4), (-431, 11), (-418, 17.4), (-398, 24), (-376, 28.8), (-354, 31.4), (-334, 32.4), (-268, 32.4), (-264, 20)]
        lathe(lambda x, y, z: 0xb0924e if z < -431.4 else 0x4a4f36, 'enamel', nose, 'z', 36, y=A, smooth=.8)
        lathe(0x32352c, 'enamel', [(300, 18), (302, 27), (372, 27), (376, 25), (377, 20)], 'z', 36, y=A)
        lathe(0x8d8f8a, 'ground', [(360, 14), (377, 15), (394, 21.6), (396, 21), (396, 18.6), (381, 11), (380, 2)], 'z', 32, y=A)
        for k in range(6):
            with turned(60 * k + 30):
                # Blades folded forward along the motor, sprung to open.
                plate(0x55594d, 'enamel', [(318, 27), (322, 30.6), (384, 31.6), (392, 29), (392, 24), (376, 24)], -1, 1, .5)
        lathe(signal, 'polymer', [(382, 2), (383, 10.6), (391, 11.6), (392, 9), (392.4, 2)], 'z', 24, y=A)


def folding_sights(c, x, y):
    """Two sights on arms that fold out to the left: a ring behind, a frame
    with an aiming post and marks for longer shots in front."""
    mark('sight', x, y, 20, (0, 0, -1))
    mark('bead', x, y, -336)
    for z in (20, -336):
        # A clip-on bed on the tube, the arm on its pin.
        with turned(66):
            plate(c, 'polymer', seat([(-19, 33), (-16, 44.6), (16, 44.6), (19, 33)], 36.6, 31), z - 21, z + 21, 1.4, 'z', segments=2)
        for s in (-1, 1):
            plate(c, 'polymer', [(-33, 84), (-33, 100), (-40, 106), (-52, 105), (-56, 98), (-52, 90), (-42, 84)], *sorted((z + s * 12, z + s * 17)), 1, 'z', segments=2)
        lathe(slate, 'steel', [(z - 19, 2.6), (z - 18, 3.6), (z + 18, 3.6), (z + 19, 2.6)], 'z', 18, x=-47, y=98)
        arm = plate(c, 'steel', [(-43, 94.6), (-43, 102), (-52, 102.6), (x - 13, 99.4), (x - 15, 97), (x - 13, 94.6), (-60, 92.4)], z - 11, z + 11, 1, 'z', segments=2)
        if not low():
            arm.cut(cutter(plate, [(-90 + a, z + b) for a, b in rounded(17, 11, 3, 4)], 80, 110, 0, 'y'))
            arm.bevel, arm.limit = .6, .6
    # Behind: a thin wide ring on a stem, as little in the way as can be.
    plate(c, 'steel', [(x - 8, 97), (x + 8, 97), (x + 3.4, 103), (x + 2.4, y - 9), (x - 2.4, y - 9), (x - 3.4, 103)], 18.6, 21.4, .5, 'z', segments=2)
    peep(c, x, y, 20, 9.7)
    # In front: a rounded frame, the post up to the middle of it.
    z = -336
    rim = [(x + a, y + 1 + b, z) for a, b in rounded(31, 47, 8, 3 if low() else 5)]
    sweep(c, 'polymer', rim, (3.2, 1.5), closed=True, up=(0, 0, 1), section=rounded(2, 2, .7, 3))
    plate(c, 'steel', [(x - 1.1, 100), (x + 1.1, 100), (x + .75, y - .2), (x, y), (x - .75, y - .2)], z - .7, z + .7, .15, 'z')
    for k, w in ((1, 6.4), (2, 4.6)):
        block(c, 'steel', x, y - k * 7.4, z, w * 2, .9, 1.2, .1)
    lathe(0xe8642a, 'paint', [(z + .5, 1.3), (z + 1.3, 1.1), (z + 1.4, .2)], 'z', 14, x=x, y=y - 1.7)
    if not low():
        for s in (-1, 1):
            # A stub at either side of the frame to hold it level by.
            block(c, 'steel', x + s * 12.4, y, z, 5, 1.1, 1.2, .15)


def launcher_print(R, R2, joint, front):
    """A yellow band, which end is which, how it is used, what to keep clear of."""
    pale, black, yellow = 0xcfc48e, 0x1a1a17, 0xc49a22
    r = R + (1.2 if low() else .1)
    sleeve(yellow, 'paint', [(front + 64, r), (front + 76, r)], 44)
    for side in (1, -1):
        d, z = (82, -236) if side > 0 else (-42, -262)
        lay(paint_on(pale, ahead(arrow(118, 28), side)), R, d, z, side)
        words(black, 'FIRE THIS WAY', 6, R, d, z + 11, side)
        # Behind: which way the blast goes, and a warning about it.
        d, z = 70 if side > 0 else -44, joint + 128
        lay(paint_on(yellow, box_(170, 34)), R2, d, z, side)
        lay(paint_on(black, aft(arrow(44, 20), side)), R2, d, z + 52, side, .5)
        words(black, 'BACK BLAST', 9, R2, d - side * 9, z - 24, side)
        words(black, 'KEEP CLEAR', 6.4, R2, d + side * 8, z - 24, side)
        if not low():
            for q in (-14.6, 14.6):
                for k in range(12):
                    a = (k - 5.5) * 14
                    lay(paint_on(black, [(a - 5, q - 1.6), (a + 1, q - 1.6), (a + 4, q + 1.6), (a - 2, q + 1.6)]), R2, d, z, side, .5)
    if low():
        return
    # Four small pictures of what to do, on a pale panel behind the sight.
    z0, d = 82, 88
    lay(paint_on(pale, box_(66, 58)), R, d, z0)
    ink_ = lambda pts, dx, dy: lay(paint_on(black, [(x + dx, y + dy) for x, y in pts]), R, d, z0, 1, .5)
    for i, (dx, dy) in enumerate(((-16, 14), (16, 14), (-16, -14), (16, -14))):
        for w, hh, x, y in ((28, .9, 0, 12), (28, .9, 0, -12), (.9, 24, -14, 0), (.9, 24, 14, 0)):
            ink_(box_(w, hh, x, y), dx, dy)
        if i == 0:
            # Draw it out.
            ink_(box_(13, 6, -4, -2), dx, dy)
            ink_(box_(8, 4, 7, -2), dx, dy)
            ink_([(-a * .8 + 2, b * .8 + 6) for a, b in arrow(15, 6)][::-1], dx, dy)
        elif i == 1:
            # Raise the sights.
            ink_(box_(22, 5, 0, -5), dx, dy)
            ink_(box_(1.6, 10, -7, 2), dx, dy)
            ink_(box_(1.6, 10, 5, 2), dx, dy)
            ink_(box_(5, 1.6, -7, 7), dx, dy)
            ink_(box_(5, 1.6, 5, 7), dx, dy)
        elif i == 2:
            # On the shoulder.
            ink_(box_(23, 4, 0, 3), dx, dy)
            ink_([(3 + 3.6 * cos(tau * k / 10), 8 + 3 * sin(tau * k / 10)) for k in range(10)], dx, dy)
            ink_([(0, -9), (9, -9), (8, 0), (1, 0)], dx, dy)
        else:
            # Nobody behind.
            ink_(box_(12, 4, -7, 0), dx, dy)
            ink_([(0, 0), (12, -8), (12, 8)], dx, dy)


# ---- the bazooka ----------------------------------------------------------
def bazooka_rocket(tail=672, seated=False):
    """A finned rocket along the tube, its tail at z, its nose 500 ahead. Of one
    that is seated only the tail shows, and a dark nose far down the bore."""
    drab, motor, fin = 0x4c5132, 0x45483a, 0x7d7f70
    z = tail
    body = [(z - 500, 1.5), (z - 499, 5.4), (z - 492, 6.6), (z - 486, 6.8), (z - 485.6, 9.4), (z - 474, 14.6), (z - 456, 20.4), (z - 434, 25.2), (z - 410, 28.2), (z - 388, 29.2), (z - 300, 29.2), (z - 296, 28.4), (z - 262, 18.4), (z - 256, 17.4)]
    lathe(drab if seated else lambda x, y, u: 0x8f8a78 if u < z - 485.8 else drab, 'enamel', body, 'z', 24 if seated else 36, y=A, smooth=.8)
    lathe(motor, 'enamel', [(z - 262, 16.8), (z - 258, 18.6), (z - 250, 18.6), (z - 246, 16.6), (z - 26, 16.6), (z - 22, 15.6), (z - 21, 12)], 'z', 32, y=A)
    lathe(0x77786e, 'steel', [(z - 30, 11), (z - 12, 11.6), (z - 1, 14.6), (z, 14.2), (z, 12.6), (z - 14, 7), (z - 15, 1)], 'z', 28, y=A)
    lathe(signal, 'polymer', [(z - 14, 2), (z - 13.6, 6.4), (z - 9, 6.8), (z - 8.6, 2)], 'z', 20, y=A)
    if not seated:
        q = 30 if low() else 29.5
        flat(sleeve(0xb89a2e, 'paint', [(z - 352, q), (z - 338, q)], 36))
    # A ring fin on four webs.
    sleeve(fin, 'galvanised', [(z - 66, 27.6), (z - 66, 29.4), (z - 4, 29.4), (z - 4, 27.6), (z - 66, 27.6)], 36)
    for k in range(4):
        with turned(90 * k + 45):
            plate(fin, 'galvanised', [(z - 92, 16), (z - 66, 28.6), (z - 6, 28.6), (z - 6, 22), (z - 26, 16)], -.9, .9, .3)
    if not low() and not seated:
        for u, q in ((z - 302, 29.2), (z - 150, 16.6)):
            sleeve(0x2c2f22, 'enamel', [(u - 1.4, q - .3), (u, q + .6), (u + 1.4, q - .3)], 36, smooth=1.6)


def bazooka():
    """A shoulder tube of an older war: two lengths of steel locked together,
    a bell at the mouth, walnut to hold it by, wire contacts at the back."""
    drab, steel_ = 0x454a2d, 0x33363a
    R, bore_ = 33, 30.4
    front, back = -668, 690
    eye_x, eye_y = -101, 121
    mark('muzzle', 0, A, -738, (0, 0, -1))
    mark('breech', 0, A, back, (0, 0, 1))
    mark('rest', 0, A - R, 200)
    mark('support', 0, -7, -300)
    clips = (256, 372, 482, 566)
    grime = lambda x, y, z: .4 * step(.1, .8, grain(x, y, z, .01, 6)) + .25 * step(A, A - R, y)
    chips = lambda x, y, z: .9 * step(.34, .62, grain(x, y, z, .02, 4))
    bore((front, bore_), (back, bore_))
    bands = [(z - 6, z + 6) for z in (-349, -189)] + [(z - 7, z + 7) for z in (-610, 228)] + [(z - 8, z + 8) for z in (-82, 44)] + [(z - 9, z + 9) for z in (26, -520)] + [(z - 4, z + 4) for z in clips] + [(-172, -97), (584, 667)]
    with dusty(grime):
        for a, b in between(-656, back - 18, bands):
            sleeve(drab, 'enamel', [(a, R), (b, R)], 44).rub = None if low() else chips
    # The mouth: a pressed bell with a rolled lip.
    inside = [(-738, 58.4), (-726, 53.4), (-708, 44.6), (-690, 37), (-674, 32), (-662, bore_ - .6)]
    burnt = lambda x, y, z: mix(soot, drab, .8 * step(-716, -738, z)) if hypot(x, y - A) < lie(inside, z) + .8 else drab
    if low():
        sleeve(burnt, 'enamel', [(-660, bore_ - 1), (-690, 37), (-738, 57.6), (-738, 62), (-690, 42), (-664, 36)], 44, smooth=.8)
    else:
        sleeve(burnt, 'enamel', inside[::-1] + [(-737, 59.6), (-722, 53.6), (-704, 45), (-686, 37.6), (-664, 34.4)], 44, smooth=.8)
        wire(drab, 'enamel', circle(59.8, -737, 40), 2.5, 7, True)
    hoop(worn, 'enamel', -674, -656, 34.2, 1.4)
    # The joint: a knurled sleeve, a lug in its slot, a lever that locks it.
    sleeve(worn, 'enamel', [(-172, R - .4), (-170, 37), (-99, 37), (-97, R - .4)] if low() else [(-172, R - .4), (-171, 36.4), (-166, 37.6), (-154, 37.6), (-152, 36.6), (-116, 36.6), (-114, 38.6), (-100, 38.6), (-98, 36.6), (-97, R - .4)], 44)
    hoop(steel_, 'knurl', -150, -119, 36.6, 1.8)
    with turned(58):
        plate(steel_, 'steel', [(-5, -171), (5, -171), (5, -152), (-5, -152)], 37, 41, .8, 'y', segments=2)
        lathe(slate, 'steel', [(40, 5), (43, 5), (44, 4)], 'y', 20, z=-161)
        plate(steel_, 'steel', [(-6, -168), (6, -168), (6.5, -156), (4.4, -146), (4.4, -112), (6, -104), (4, -98), (-4, -98), (-6, -104), (-4.4, -112), (-4.4, -146), (-6.5, -156)], 40.4, 43.2, .8, 'y', segments=2)

    wood_guard()
    # One saddle welded under the tube takes the housing and the stock.
    with turned(180):
        plate(worn, 'enamel', seat([(-16, 27.4), (-15, 34), (15, 34), (16, 27.4)], 31.6, 30), -100, 190, .8, 'z')
    trigger_group(steel_)
    shoulder_stock()
    for z in (-610, 228):
        hoop(worn, 'enamel', z - 7, z + 7, R, 1.3)
        if not low():
            with turned(180):
                block(steel_, 'steel', 0, R + 3, z, 11, 8, 11, 1.4, 2)
                wire(slate, 'steel', [(a, R + 14 + b, z) for a, b in rounded(34, 17, 6, 4)], 1.7, 7, True)
    cheek_pad(hide, 78, 212, R)
    contacts(steel_, R, back, clips)
    ladder_sights(steel_, eye_x, eye_y, R)
    bazooka_print(R)
    mark('chamber', 0, A, 672 - 250)
    with layer('load'):
        bazooka_rocket(seated=True)
        # Its two wires, wound on the contacts.
        for s, c, end in ((-1, 0xa8632e, 602), (1, 0xb7a65c, 634)):
            wire(c, 'wire', curve([(s * 5, A + 2, 668), (s * 9, A + 14, 686), (s * 12, A + 28, 697), (s * 13, A + 36, 692), (s * 14, A + 39.5, 676), (s * 15, A + 40.4, 652), (s * 14.4, A + 41, end)], 4), .9, 5)


def wood_guard():
    """The front hand holds walnut, strapped up under the tube."""
    half = [(24.2, 6), (22.6, -.8), (18, -5.4), (11, -7.3)]
    # Its top follows the tube, inside the wall.
    over = [(-x, A - y) for x, y in seat([], 31.8, 49.5)]
    ring_ = half + [(-x, y) for x, y in half[::-1]] + over
    rows = [[(x * k, 22 + (y - 22) * k, z) if y < 40 else (x, y, z) for x, y in ring_] for z, k in ((-364, .8), (-360, .9), (-352, .97), (-342, 1), (-198, 1), (-188, .97), (-180, .9), (-177, .8))]
    body = solid(walnut, 'wood', rows, .9, 2, smooth=.9)
    body.grain, body.fine = 'z', 6
    if not low():
        body.cut(*[cutter(plate, [((-270) + a, y + b) for a, b in rounded(112, 3.4, 1.6, 5)], *sorted((s * 22.8, s * 30)), 0) for s in (-1, 1) for y in (10, 20, 30)])
        body.bevel, body.limit = .5, .6
    for z in (-349, -189):
        # Straps over the tube and down into the wood.
        hoop(worn, 'enamel', z - 6, z + 6, 33, 1.5)
        for s in (-1, 1):
            plate(worn, 'enamel', [(z - 6, 30), (z + 6, 30), (z + 6, 53), (z - 6, 53)], *sorted((s * 23.4, s * 25)), .4)
            screw(slate, s * 25, 36, z, 3.2, 'x', s, turn=z)


def trigger_group(steel_):
    """A pressed housing clamped under the tube, a walnut grip, a safety."""
    for z in (-82, 44):
        hoop(worn, 'enamel', z - 8, z + 8, 33, 1.6)
        for s in (-1, 1):
            with turned(180 + s * 40):
                block(worn, 'enamel', 0, 37, z, 8, 7, 15, 1.2, 2)
                nut(slate, 0, 40.2, z, 3.6, 2.8, 'y', 1, f='steel')
    plate(worn, 'enamel', [(64, 43.6), (62, 18), (52, 2), (37, -11), (22, -16), (-18, -26), (-28, -33), (-32, -16), (-86, -15), (-95, -7), (-97, 43.6)], -12.2, 12.2, 2.2, segments=3)
    grip(walnut, 'wood', walnut, 'chequer', slate)
    guard([(-86, -13), (-93, -20), (-93, -30), (-85, -36), (-58, -36), (-40, -35.4), (-32, -31), (-27, -27)], steel_, 'steel', 5, 1.9)
    trigger(-53, -6, 25, 0x2a2d30, w=3.8)
    if low():
        return
    both(worn, 'enamel', [(-84, -4), (-86, 34), (44, 34), (42, 16), (30, 2), (10, -6)], 11.9, 1.1, .8, 2)
    for z, y in ((-74, 26), (34, 24), (-6, 0)):
        for s in (-1, 1):
            screw(slate, s * 13, y, z, 3, 'x', s, turn=z * s)
    # Safety on the left, a red dot where it fires.
    lathe(steel_, 'steel', [(-12.6, 6.4), (-15, 6.4), (-16, 5.4)], 'x', 28, y=12, z=-34)
    with at(-16, 12, -34, rx=-.5):
        plate(steel_, 'steel', [(-3.4, -4), (3.4, -4), (2.6, 17), (0, 19.6), (-2.6, 17)], -2.4, .4, .7, segments=2)
    lathe(signal, 'paint', [(-13.1, 2.4), (-13.4, 2.3)], 'x', 16, y=28, z=-46)
    lathe(bone, 'paint', [(-13.1, 2.4), (-13.4, 2.3)], 'x', 16, y=28, z=-22)


def shoulder_stock():
    """Walnut behind the grip, hollowed to the shoulder, shod in steel."""
    out = [(68, 43.6), (68, 20), (76, 4), (92, -9), (116, -18), (146, -23), (172, -24), (184, -21), (187, -13), (180, 2), (176, 18), (178, 33), (184, 43.6)]
    body = plate(walnut, 'wood', out, -15.5, 15.5, 5, segments=4)
    body.grain = 'z'
    plate(worn, 'enamel', [(172, -25.4), (185, -22.6), (189.4, -13), (182.4, 2), (178.4, 18), (180.4, 33), (186.4, 43), (183, 43), (176.6, 33.4), (174.6, 18), (178.6, 1), (185, -13), (182.4, -19.4), (171.6, -22)], -13.6, 13.6, .8, segments=2)
    for z in (84, 166):
        for s in (-1, 1):
            # Ears down from the tube to a bolt through the wood.
            plate(worn, 'enamel', [(z - 9, 47), (z - 9, 32), (z - 5, 25), (z + 5, 25), (z + 9, 32), (z + 9, 47)], *sorted((s * 15, s * 17.4)), .7, segments=2)
            lathe(slate, 'steel', [(17, 4.6), (19, 4.6), (20, 3.4)] if s > 0 else [(-20, 3.4), (-19, 4.6), (-17, 4.6)], 'x', 20, y=33, z=z)


def cheek_pad(c, z0, z1, r):
    """Leather over the tube where the cheek lies, stitched and riveted."""
    n, m = (12, 1) if low() else (28, 3)
    a0, a1, thick = radians(-104), radians(116), 2.4

    def row(z, puff):
        turns = [a0 + (a1 - a0) * j / n for j in range(n + 1)]
        q = r + thick + puff
        return [(-q * sin(a), A + q * cos(a), z) for a in turns] + [(-(r - .3) * sin(a), A + (r - .3) * cos(a), z) for a in reversed(turns)]

    s = solid(c, 'leather', [row(z0 + (z1 - z0) * k / m, .6 * sin(pi * k / m)) for k in range(m + 1)], .8, 2)
    s.rub = lambda x, y, z: .8 * step(.1, .6, grain(x, y, z, .03, 9))
    if low():
        return
    q = r + thick + .3
    thread = lambda w, h, d, z: lay(paint_on(0xb39f74, box_(w, h), 'cloth'), q, d, z)
    for k in range(22):
        for z in (z0 + 5, z1 - 5):
            thread(1.1, 3.4, -98 + 208 * k / 21, z)
    for d in (-98, 110):
        for k in range(14):
            thread(5, 1.1, d, z0 + 10 + k * (z1 - z0 - 20) / 13)
    for a in (a0 + .3, a1 - .3):
        for z in (z0 + 13, z1 - 13):
            with at(0, A, 0, rz=a):
                lathe(brass, 'brass', [(q - .4, 4), (q + 1, 3.8), (q + 1.8, 2.4), (q + 2, .6)], 'y', 18, z=z)


def contacts(steel_, R, back, clips):
    """The back of the tube: bare wire wound on fibre for the rocket's leads, a
    cable forward to the trigger, a cage to guide the next one in, a catch."""
    hoop(0x241d18, 'polymer', 584, 656, R, 3)
    for z0 in (590, 622):
        # Two windings, one for each wire.
        c = 0xa8693a if z0 < 600 else 0xa9945a
        if low():
            hoop(c, 'wire', z0, z0 + 24, 36, 1.4)
            continue
        coil = [p for k in range(5) for p in ((z0 + 4.8 * k, 36.2), (z0 + 4.8 * k + 2.4, 37.8))]
        sleeve(c, 'wire', [(z0, 35.6)] + coil + [(z0 + 24, 36.2), (z0 + 24, 35.6)], 30, smooth=2.4)
    for s, z in ((-1, 602), (1, 634)):
        with turned(-s * 20):
            block(0x241d18, 'polymer', 0, 38, z, 9, 5, 9, 1, 2)
            nut(0xb98f47, 0, 40, z, 3.8, 2.6, 'y', 1, f='brass', stud=2.4)
    # The cable, clipped along the lower left.
    lie_ = lambda z, d=128, q=R + 3: (-q * sin(radians(d)), A + q * cos(radians(d)), z)
    run = [(-10, 28, 44), (-15, 28, 44), (-25, 38, 76), lie_(104, 134, R + 4), lie_(200, 134, R + 3.4), lie_(300), lie_(420, 129), lie_(540), lie_(572, 122), lie_(588, 100, R + 6), lie_(598, 60, R + 7), lie_(602, 24, R + 7)]
    wire(0x1c1a17, 'cloth', curve(run, 2 if low() else 5), 2.6)
    for z in clips:
        hoop(worn, 'enamel', z - 4, z + 4, R, 1.1)
        with turned(128):
            plate(worn, 'enamel', [(-7, R), (-4.6, R + 5.4), (-2, R + 6.8), (2, R + 6.8), (4.6, R + 5.4), (7, R)], z - 4, z + 4, .5, 'z')
    # Back edge and guide cage.
    sleeve(sooty(worn, 31.4), 'enamel', [(back - 18, R - .3), (back - 17, 35.8), (back, 35.8), (back + 3, 34.6), (back + 3, 32.4), (back - 2, 30.3)], 44, smooth=1)
    wide = 47
    wire(steel_, 'steel', circle(wide, back + 26, 32), 2.3, 7, True)
    for d in (45, 135, 225, 315):
        with turned(d):
            wire(steel_, 'steel', curve([(0, R + 3, 640), (0, R + 4.6, 660), (0, R + 5, 686), (0, 42, back + 12), (0, wide, back + 26)], 4), 2.3)
            block(worn, 'enamel', 0, R + 3.6, 661, 11, 5, 9, 1.4, 2)
    hoop(worn, 'enamel', 655, 667, R, 1.7)
    # The catch that holds a rocket by its tail until it goes.
    with turned(0):
        for s in (-1, 1):
            plate(worn, 'enamel', [(654, R - 1.6), (654, R + 9), (660, R + 14), (670, R + 14), (676, R + 8), (676, R - 1.6)], *sorted((s * 5, s * 8)), .8, segments=2)
        lathe(slate, 'steel', [(-10, 2.2), (-9.4, 3), (9.4, 3), (10, 2.2)], 'x', 16, y=R + 9, z=665)
        plate(steel_, 'steel', [(636, R + 13), (640, R + 16.4), (664, R + 13), (690, R + 9.4), (698, R + 6), (699, R - 6), (696, R - 6), (694.6, R + 2.4), (688, R + 5), (664, R + 7), (642, R + 11)], -4.4, 4.4, .7, segments=2)
        if not low():
            coil = [(5.4 * cos(tau * k / 7), R + 6 + 5.4 * sin(tau * k / 7) * .2 + k * .21, 646 + 5.4 * sin(tau * k / 7)) for k in range(25)]
            wire(slate, 'steel', coil, .9, 3)


def ladder_sights(steel_, x, y, R):
    """A ring at the back, a ladder in front with a rung for each hundred
    metres, both on arms that fold flat against the tube."""
    mark('sight', x, y, 26, (0, 0, -1))
    mark('bead', x, y, -520)
    for z in (26, -520):
        hoop(worn, 'enamel', z - 9, z + 9, R, 1.7)
        for s in (-1, 1):
            plate(worn, 'enamel', [(-24, 95), (-28, 104), (-37, 107), (-45, 103), (-46, 95), (-40, 86), (-31, 82)], *sorted((z + s * 5.4, z + s * 8.6)), .8, 'z', segments=2)
        lathe(slate, 'steel', [(z - 11.6, 3), (z - 11, 4), (z + 11, 4), (z + 11.6, 3)], 'z', 18, x=-38, y=98)
        # The arm: pressed steel with a rib down it.
        plate(steel_, 'steel', [(-33, 95), (-33, 101), (-42, 102.4), (x - 10, 98.6), (x - 13, 96.6), (x - 10, 94.6), (-46, 93.4)], z - 5, z + 5, .8, 'z', segments=2)
        if not low():
            plate(steel_, 'steel', [(-50, 94), (-50, 91.6), (x + 6, 93), (x + 6, 95)], z - 1.6, z + 1.6, .4, 'z')
            lathe(slate, 'knurl', [(z + 11, 5.4), (z + 17, 5.4), (z + 18, 4.4)], 'z', 24, x=-38, y=98)
    plate(steel_, 'steel', [(x - 7, 96), (x + 7, 96), (x + 3, 102), (x + 2.4, y - 10), (x - 2.4, y - 10), (x - 3, 102)], 24.6, 27.4, .5, 'z', segments=2)
    peep(steel_, x, y, 26, 10.8)
    # The ladder: two rails, a top bar, rungs, and a brass bead on the first.
    z = -520
    for s in (-1, 1):
        block(steel_, 'steel', x + s * 13, y + 2, z, 2.6, 56, 3, .5)
    block(steel_, 'steel', x, y + 30, z, 28.6, 2.6, 3, .5)
    block(steel_, 'steel', x, 97.4, z, 28.6, 5, 4.4, .6)
    for k in range(3):
        block(steel_, 'steel', x, y - k * 7.6, z, 24.4, 1, 1.4, .1)
    block(steel_, 'steel', x, (y + 98) / 2, z, .9, y - 98, 1.2, .1)
    lathe(0xe4c87a, 'brass', [(z - 1, 1), (z - .4, 1.9), (z + .8, 1.9), (z + 1.4, 1)], 'z', 16, x=x, y=y - 1.8)
    if not low():
        for k in range(3):
            stamp(bone, str(k + 1), x + 13, y - k * 7.6, z + 1.62, 3.4, 1, 'paint', axis='z')


def bazooka_print(R):
    """Stencils, thinned by years of hands."""
    c = 0xb9ad7c
    fade = lambda x, y, z: mix(c, 0x55583a, step(-.1, .55, grain(x, y, z, .04, 7)))
    def on(skin):
        if skin:
            tint(skin, fade)
    r = R + .1
    for side in (1, -1):
        d = 74 * side
        on(words(c, 'BACK BLAST', 13, r, d, 430, side))
        on(words(c, 'KEEP CLEAR', 9, r, d + 28 * side, 430, side))
        on(lay(paint_on(c, aft(arrow(56, 17), side)), r, d, 526, side))
        on(lay(paint_on(c, ahead(arrow(90, 22), side)), r, d, -440, side))


# The next rocket, for the left hand: baked by itself in open light, where the
# tube would have shaded it. add.mjs makes it a part of the Bazooka.
items = {'Rocket launcher': rocket_launcher, 'Bazooka': bazooka, 'Bazooka+loader': bazooka_rocket}
