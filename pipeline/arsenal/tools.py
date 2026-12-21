"""Hand tools and other things to swing. Fictional pieces, modelled from
measurements typical of their kind; no maker's shape, name or mark.

The right hand closes round the handle between y -110 and y -20, where every
handle is about 16 mm in radius (src/carry.ts).
"""
from craft import *

poses = {}
closeups = {}
pivots = {}


# ---- small parts ---------------------------------------------------------
def rivet(c, x, y, z, r, axis='z', out=1, h=1.6, f='steel'):
    a = dict(x=x, y=y, z=z)
    u = a.pop(axis)
    prof = [(u - out, r), (u + out * h * .35, r * .96), (u + out * h * .8, r * .7), (u + out * h, r * .3)]
    if out < 0:
        prof = prof[::-1]
    lathe(c, f, prof, axis, 14, **a)


def stroke(c, f, path, w, z0, z1, closed=False):
    """A flat ribbon of width w along a 2D path: painted letters, stripes."""
    n = len(path)
    rows = []
    for i, (x, y) in enumerate(path):
        a = path[(i - 1) % n] if closed or i else path[0]
        b = path[(i + 1) % n] if closed or i < n - 1 else path[-1]
        d1, d2 = (x - a[0], y - a[1]), (b[0] - x, b[1] - y)
        l1, l2 = hypot(*d1) or 1, hypot(*d2) or 1
        if not closed and i == 0:
            d1, l1 = d2, l2
        if not closed and i == n - 1:
            d2, l2 = d1, l1
        tx, ty = d1[0] / l1 + d2[0] / l2, d1[1] / l1 + d2[1] / l2
        l = hypot(tx, ty) or 1
        nx, ny = -ty / l, tx / l
        k = w / 2 / max(.5, nx * -d1[1] / l1 + ny * d1[0] / l1)
        rows.append([(x + nx * k, y + ny * k, z1), (x - nx * k, y - ny * k, z1), (x - nx * k, y - ny * k, z0), (x + nx * k, y + ny * k, z0)])
    return solid(c, f, rows, 0, closed=closed)


def fold(skin, px, py, nx, ny, angle):
    """Bend what lies past the line through (px, py) across (nx, ny) about it."""
    bm = skin.bm
    bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(px, py, 0), plane_no=(nx, ny, 0), dist=.001)
    l = hypot(nx, ny)
    nx, ny = nx / l, ny / l
    m = Matrix.Translation((px, py, 0)) @ Matrix.Rotation(angle, 4, Vector((-ny, nx, 0))) @ Matrix.Translation((-px, -py, 0))
    for v in bm.verts:
        if (v.co.x - px) * nx + (v.co.y - py) * ny > .001:
            v.co = m @ v.co
    return skin


def handle(c, rows, step_mm=26, n=22, f='timber', power=1):
    return stave(c, f, lerp_rows(rows, step_mm), n, power)


def worn_wood(base, dark=char, grip=(-150, 60), seed=1):
    """Hands darken and polish a handle; knocks leave grey dents."""
    def f(x, y, z):
        t = .34 * step(grip[0] - 60, grip[0] + 20, y) * step(grip[1] + 90, grip[1] - 20, y)
        return mix(base, dark, t)
    return f


def forged(c, f, rows, y0, x0, x1, ns, nv, bow=lambda x, v: 0, thin=0, bevel=1.4, crown=.1, segments=2, **k):
    """A head lofted along x from a table (x, top, bottom, half thickness)."""
    rows = sorted(rows)

    def at_x(x):
        for a, b in zip(rows, rows[1:]):
            if x <= b[0]:
                break
        i = rows.index(a)
        p = [rows[max(0, i - 1)], a, b, rows[min(len(rows) - 1, i + 2)]]
        t = (x - a[0]) / (b[0] - a[0])
        out = []
        for q in (1, 2, 3):
            d1 = (p[2][q] - p[0][q]) / (p[2][0] - p[0][0]) * (b[0] - a[0])
            d2 = (p[3][q] - p[1][q]) / (p[3][0] - p[1][0]) * (b[0] - a[0])
            out.append((2 * t ** 3 - 3 * t * t + 1) * a[q] + (t ** 3 - 2 * t * t + t) * d1 + (3 * t * t - 2 * t ** 3) * b[q] + (t ** 3 - t * t) * d2)
        return out

    def X(s, v):
        x = x0 + (x1 - x0) * s
        return x + bow(x, v)

    def Y(s, v):
        top, bottom, _ = at_x(x0 + (x1 - x0) * s)
        return y0 + (top + bottom) / 2 + v * (top - bottom) / 2

    def T(s, v):
        return max(.12, at_x(x0 + (x1 - x0) * s)[2] * (1 - crown * v ** 4) - thin)
    return body(c, f, X, Y, T, 0, 1, ns, nv, bevel, segments, **k)


# ---- the tools -----------------------------------------------------------
def bat():
    mark('support', 0, 40, 0, (0, 1, 0))
    mark('strike', -33, 540, 0)
    base = 0xc79a5e
    prof = [(-190, 5), (-189, 15), (-186, 21.5), (-181, 24.2), (-176, 24), (-170, 20.5), (-162, 16), (-150, 13.6), (-130, 12.8),
            (-60, 12.6), (0, 12.8), (60, 13.8), (120, 15.6), (170, 18), (220, 21.2), (270, 24.8), (320, 28), (370, 30.6), (420, 32.2),
            (470, 33), (520, 33.2), (560, 33), (590, 32.3), (612, 30.8), (628, 27.8), (637, 23.5), (641, 17), (639.5, 11), (636, 5)]
    if not low():
        fine = []
        for a, b in zip(prof, prof[1:]):
            m = max(1, round((b[0] - a[0]) / 16))
            fine += [(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m) for k in range(m)]
        prof = fine + [prof[-1]]
    r = lambda y: next((a[1] + (b[1] - a[1]) * (y - a[0]) / (b[0] - a[0]) for a, b in zip(prof, prof[1:]) if a[0] <= y <= b[0]), 13)

    def paint(x, y, z):
        # Pine tar above the grip; the barrel is grey where it has met the ball.
        c = mix(base, 0x3b2415, .7 * step(290, 110, y + 30 * n3(x, y, z, .02)))
        return mix(c, 0x6d6557, .45 * step(330, 470, y) * step(-5, 30, z))
    with bloody(spatter((-20, 560, 22, 120, .85), (10, 480, 30, 60, .6), (-30, 420, 0, 70, .5))):
        tint(lathe(base, 'timber', prof, 'y', 32, smooth=.8), paint)
        for y, w in ((372, 3.4), (380, 1.6)):
            lathe(0x2a1810, 'timber', [(y - w / 2, r(y) + .12), (y + w / 2, r(y) + .12)], 'y', 32)
        if not low():
            oval_ = lambda a, b: [(a * cos(tau * k / 36), b * sin(tau * k / 36)) for k in range(36)]
            decal(0x2a1810, 'timber', oval_(31, 17), r, 470, .25, .12)
            decal(0xbb8c50, 'timber', oval_(28.5, 14.6), r, 470, .25, .2)
            star = [((11 if k % 2 else 4.6) * sin(tau * k / 10), (11 if k % 2 else 4.6) * cos(tau * k / 10)) for k in range(10)]
            decal(0x2a1810, 'timber', star, r, 470, .25, .28)
    with bloody(spatter((14, 60, 14, 50, .35))):
        # A split under the barrel, closed with a few turns of electrical tape.
        wrap(0x17181a, 'polymer', 196, 262, lambda y: (r(y), r(y)), 9, 19, .5, 4)
        wrap(0xb9b2a0, 'cloth', -164, 96, lambda y: (max(12.6, r(y)), max(12.6, r(y))), 16.5, 25, 1.1, 2)
    if not low():
        lathe(0xa8a08e, 'cloth', [(84, r(84) + .8), (86, r(86) + 2.1), (95, r(95) + 2), (97, r(97) + .4)], 'y', 24)
closeups['Baseball bat'] = ((.18, .75, .5), (0, .47, 0))


def fire_axe():
    mark('support', 3, 260, 0, (0, 1, 0))
    mark('strike', -146, 566, 0)
    y0 = 566
    handle_rows = [(-298, 15, 0, 14, 10), (-290, 14, 0, 21, 13.4), (-268, 11, 0, 23.5, 14.4), (-236, 5, 0, 19.5, 13.8), (-180, -1, 0, 17, 13.2), (-60, 0, 0, 16.8, 13.4),
                   (90, 4, 0, 16.6, 13), (300, 3, 0, 17.4, 12.8), (460, 0, 0, 19.5, 12.6), (530, 0, 0, 20.5, 12), (609, 0, 0, 19.6, 11)]
    head = [(-132, 66, -84, .2), (-126, 65, -82, 2.4), (-112, 61, -75, 4.4), (-90, 54, -63, 7), (-62, 45, -49, 10.6), (-36, 38, -38, 15.6), (-20, 36, -36, 19.4), (0, 35.5, -36, 21),
            (20, 35, -35, 19.2), (34, 30, -30, 15), (56, 21, -22, 11.4), (92, 11, -16, 8.4), (124, 0, -16, 5.4), (146, -10, -18, 2.6), (156, -16, -19.5, .5)]
    bow = lambda x, v: -(15 * (1 - v * v) * step(-55, -128, x)) + 2.4 * n3(v * 40, x * .0, 3, .1) * step(-90, -108, x) * step(-131, -116, x)

    with bloody(spatter((-128, y0 - 20, 6, 95, 1), (-70, y0 + 30, 10, 50, .6), (0, y0 - 60, 10, 60, .5))):
        rubbed(forged(red_enamel, 'enamel', head, y0, -106, 156, 30, 8, bow, bevel=2), lambda x, y, z: .97 * max(step(-60, -108, x), step(90, 150, x)))
        forged(silver, 'ground', head, y0, -132, -106, 7, 12, bow, thin=.25, bevel=.25, segments=1, limit=.9)
        tint(handle(hickory, handle_rows), worn_wood(hickory, seed=3))
        # A steel wedge driven into the end grain.
        block(0x6f7376, 'steel', 0, 609.4, 0, 3, 2.4, 19, .4, ry=.5)
        block(char, 'timber', 0, 609, 0, 36, 1.6, 1.4, 0)
    sec = lambda y: (17.6 if y > 300 else 16.9, 12.9)
    where = lambda y: (3 if y > 60 else 0, 0)
    wrap(friction, 'cloth', 452, 526, lambda y: (19.7 + (y - 460) * .012, 12.7), 15, 24, 1, 5)
    wrap(friction, 'cloth', -168, 58, sec, 17, 25, 1.1, 6, path=lambda y: (max(0, (y + 60) * .024), 0))
    # Two painted bands round the shaft.
    if not low():
        for y in (400, 416):
            stave(0xd8d2c0, 'paint', [(y, 1.4, 0, 18.7, 12.95), (y + 9, 1.2, 0, 18.8, 12.95)], 22)
closeups['Fire axe'] = ((-.12, .72, .42), (0, .55, 0))


def sledgehammer():
    mark('support', 0, 250, 0, (0, 1, 0))
    mark('strike', -97, 574, 0)
    y0 = 574
    dark = 0x2b2d30

    def oct_(x, h, d):
        return [(x, y0 + a, b) for a, b in rounded(2 * h, 2 * d, min(h, d) * .42, 2)]

    with bloody(spatter((-95, y0, 10, 75, 1), (-40, y0 + 25, 20, 45, .6), (90, y0 - 10, 10, 40, .4))):
        rows = [(-84, 27.6, 27.6), (-74, 27.6, 27.6), (-66, 25, 25), (-44, 25.4, 25.4), (-33, 27.5, 28), (-24, 30, 33), (0, 31, 34.5), (24, 30, 33), (33, 27.5, 28), (44, 25.4, 25.4),
                (66, 25, 25), (74, 27.6, 27.6), (84, 27.6, 27.6)]
        rubbed(solid(dark, 'enamel', [oct_(*r) for r in rows], 1.6, 2), lambda x, y, z: .95 * step(50, 84, abs(x)))
        for s in (-1, 1):
            # Struck faces: crowned, ground bright, the rim rolled over by use.
            prof = [(84, 26.6), (87, 27.8), (91, 28.2), (94, 27), (95.6, 23), (96.6, 14), (97, 3)]
            sh = lambda a, u: 1 + .03 * n3(cos(a) * 30, sin(a) * 30, u * s, .05, 4 + s) + .05 * cos(4 * a) ** 2
            lathe(bare, 'ground', [(s * u, r) for u, r in (prof if s > 0 else prof[::-1])], 'x', 28, y=y0, shape=sh, smooth=.5)
        if not low():
            # The weight, stamped in the cheek.
            print_(0x121314, '8', 55, y0, 25.55, 17, axis='z', weight=.17)
    y = 0
    fg = 0xd39a1e
    stave(fg, 'polymer', lerp_rows([(-60, 0, 0, 14, 12), (70, 0, 0, 15, 12.6), (300, 0, 0, 16.4, 13), (470, 0, 0, 18, 13.6), (606, 0, 0, 18.4, 14)], 40), 22)
    lathe(0x101112, 'rubber', [(604, (15, 11)), (608, (14.4, 10.6)), (609, (10, 8))], 'y', 20)
    # Overstrike collar, moulded over the neck.
    rows = [(436, 0, 0, 17.6, 13.4), (440, 0, 0, 20, 16)]
    for k in range(7):
        q = 446 + k * 14
        rows += [(q, 0, 0, 21.4 + k * .3, 17.4 + k * .3), (q + 9, 0, 0, 21.6 + k * .3, 17.6 + k * .3), (q + 10.5, 0, 0, 19.8 + k * .3, 15.8 + k * .3), (q + 12.5, 0, 0, 19.8 + k * .3, 15.8 + k * .3)]
    stave(0x1c1d1e, 'rubber', rows if not low() else [rows[0], rows[1], (545, 0, 0, 23, 19)], 24, .85)
    # The grip: soft rubber with a flared end and moulded ribs.
    rows = [(-322, 0, 0, 14, 12), (-318, 0, 0, 21, 18), (-306, 0, 0, 23, 19.6), (-292, 0, 0, 20, 17), (-270, 0, 0, 17, 14.8)]
    if low():
        rows += [(60, 0, 0, 17, 15), (72, 0, 0, 15, 12.8)]
    else:
        q = -262
        while q < 50:
            rows += [(q, 0, 0, 17.2, 15), (q + 6.4, 0, 0, 17.2, 15), (q + 7.4, 0, 0, 16.1, 13.9), (q + 9.6, 0, 0, 16.1, 13.9)]
            q += 10.8
        rows += [(54, 0, 0, 17.4, 15.2), (66, 0, 0, 17.4, 15.2), (72, 0, 0, 15.2, 12.8)]
    stave(0x1b1c1d, 'rubber', rows, 22, .9)
closeups['Sledgehammer'] = ((-.22, .74, .4), (0, .55, 0))


def shovel():
    mark('support', 0, 210, 0, (0, 1, 0))
    mark('strike', -90, 690, 0)
    top, tip = 478, 772
    green = 0x35523c
    half = lambda u: 104 * (1 - max(0, (u - .3) / .7) ** 2.3) ** .7 * (.97 + .03 * min(1, u / .2))
    frog = lambda x, u: 13 * exp(-(x / (15 - 7 * u)) ** 2) * step(.62, .05, u)

    def face(u, v):
        x = half(min(u, .9999)) * (2 * v - 1)
        return x, top + (tip - top) * u, 15 * (x / 104) ** 2 * (1 - .4 * u) - 24 * u * u + 10 * u + frog(x, u) - 3
    earth = spatter((0, 780, 0, 150, .7), (-50, 620, 0, 110, .55), (60, 520, 0, 80, .5))
    worn = lambda x, y, z: step(520, 640, y + .2 * abs(x))
    with bloody(spatter((-60, 730, 0, 80, .85), (40, 660, 0, 50, .45))), dusty(earth):
        rubbed(sheet(green, 'enamel', face, 28, 24, lambda u, v: 2.4 - 1.4 * u), worn)
        # Foot treads: the top edge is rolled forward on each side.
        for s in (-1, 1):
            def tread(u, v, s=s):
                x = s * (24 + 78 * u)
                a = min(1, v / .5) * 1.5
                r = 6
                base_z = 15 * (x / 104) ** 2 - 3
                return x, top + 2 - r * 0 + r * sin(a) * .8, base_z + r * (1 - cos(a)) + max(0, v - .5) * 22
            sheet(green, 'enamel', tread, 8, 8, 2.4)
        # Socket: a tapered tube that opens into the ridge of the blade.
        tube = lerp_rows([(330, 0, 0, 20.4, 20.4), (400, 0, 0, 20.2, 20.2), (450, 0, 1, 19.6, 18), (486, 0, 4, 18.4, 12.6), (520, 0, 5.6, 16.4, 7.4), (552, 0, 6.2, 13, 4)], 12)
        stave(green, 'enamel', tube, 24, limit=.4)
        lathe(green, 'enamel', [(327, 20.6), (328, 22), (334, 22), (336, 20.4)], 'y', 24)
        for y in (352, 408):
            for s in (-1, 1):
                rivet(0x7b7f82, 0, y, s * 20.2, 4.6, 'z', s, 2.4)
    rows = [(-392, 0, 0, 10, 10), (-388, 0, 0, 15.5, 15.5), (-376, 0, 0, 17.6, 17.6), (-200, 0, 0, 17, 17), (0, 0, 0, 16.4, 16.4), (200, 0, 0, 17.6, 17.6), (331, 0, 0, 18.8, 18.8)]
    tint(handle(ash, rows, 30), worn_wood(ash, 0x54381f, seed=6))
    wrap(0x8a8d8c, 'cloth', -152, 34, lambda y: (16.5, 16.5), 19, 26, .9, 8)
closeups['Shovel'] = ((-.15, .95, .5), (0, .6, 0))


def golf_club():
    mark('support', 0, 60, 0, (0, 1, 0))
    mark('strike', -50, 720, 10)
    y1 = 690
    chrome = 0xb9bdbf
    # Stepped steel shaft.
    prof = [(100, 7.7)]
    r = 7.7
    for k in range(12):
        y = 150 + k * 40
        prof += [(y, r), (y + 1.2, r - .25)]
        r -= .25
    prof += [(612, r)]
    lathe(chrome, 'bright', prof if not low() else [prof[0], prof[-1]], 'y', 18, smooth=.3)
    lathe(0x151617, 'polymer', [(592, 4.9), (600, 6), (613, 6.7), (614, 6.7)], 'y', 18)
    if not low():
        lathe(chrome, 'bright', [(604, 6.55), (606, 6.6)], 'y', 18)
    with bloody(spatter((-56, y1 + 34, 10, 34, .9))):
        lathe(chrome, 'bright', [(613.6, 6.2), (614.6, 6.9), (640, 7), (668, 7.2), (690, 8), (704, 9), (712, 7)], 'y', 20)
        tilt = -.49
        k = .62
        with at(0, y1, 0, 0, 0, tilt):
            # Heel (x 8) to toe (x -84); v runs from the top line to the sole.
            topl = lambda x: 4 - 24 * step(10, -80, x) - 8 * sin(pi * step(-10, -84, x))
            sole = lambda x: 27 + 3.5 * sin(pi * step(12, -84, x))
            toe = lambda s, v: 8 - 82 * s - 13 * (1 - v * v) * step(.62, 1, s)

            def Y(s, v):
                x = 8 - 88 * s
                q = step(.72, 1.06, s) * .5 + .3 * step(.16, 0, s)
                a, b = topl(x), sole(x)
                m = (a + b) / 2
                return m + (b - a) / 2 * v * (1 - q)
            lean = lambda s, v: k * (Y(s, v) - 14) - (2 + 4.4 * (v * .5 + .5))
            T = lambda s, v: (2.3 + 5.4 * step(-.1, .9, v) + 1.6 * step(.2, 0, s)) * (1 - .25 * step(.86, 1, s))
            body(0xa9adaf, 'ground', toe, Y, T, ns=22, nv=12, bevel=.5, lean=lean)
            face_z = lambda y: k * (y - 14) + .6
            if not low():
                for j in range(11):
                    y = -8 + j * 3
                    x0, x1 = -66, -13
                    a, b = max(x0, -66), x1
                    while topl(a) > y - 4 and a < b:
                        a += 1
                    while topl(b) > y - 4 and b > a:
                        b -= 1
                    if b - a < 8:
                        continue
                    rows = [[(x, y - .55, face_z(y - .55) + d), (x, y + .55, face_z(y + .55) + d), (x, y + .55, face_z(y + .55) - 1), (x, y - .55, face_z(y - .55) - 1)] for x in (a, b) for d in (.16,)]
                    solid(0x17181a, 'steel', rows)
    # Rubber grip: a taper cut with dashes, and a cap with a vent.
    rows = []
    prof = [(-262, 6), (-261, 12.6), (-257, 14.6), (-250, 14.8)]
    y = -244
    if low():
        prof += [(90, 11.6)]
    else:
        while y < 90:
            q = 14.7 - 3.1 * (y + 250) / 340
            prof += [(y, q), (y + 5.6, q - .06), (y + 6.2, q - .75), (y + 7.8, q - .75), (y + 8.4, q - .08)]
            y += 9
    prof += [(100, 11.4), (106, 10), (108, 8)]
    sh = lambda a, u: 1 - (.035 if u < 90 and u > -250 and cos(a * 9) > .82 else 0)
    lathe(0x1a1b1c, 'rubber', prof, 'y', 36, shape=sh if not low() else None, smooth=.35)
    if not low():
        for y in (92, 97):
            lathe(0x8c1d17, 'paint', [(y - 1, 11.75), (y + 1, 11.7)], 'y', 24)
closeups['Golf club'] = ((-.1, .8, .32), (-.02, .69, 0))


def crowbar():
    mark('support', 0, 150, 0, (0, 1, 0))
    mark('strike', -118, 468, 0)
    red = 0x8c2219
    r = 10.4
    bend = 44
    path, size = [], []
    for k in range(5):
        path.append((0, 30 + 113 * k, 0))
        size.append((r, r))
    top = 482
    n = 12 if not low() else 6
    for k in range(1, n + 1):
        a = 2.62 * k / n
        path.append((-bend + bend * cos(a), top + bend * sin(a), 0))
        t = k / n
        size.append((r + 7 * t ** 2, r - 2.6 * t))
    a = 2.62
    dx, dy = -sin(a), cos(a)
    ex, ey, _ = path[-1]
    for d, w, t in ((14, 18.4, 7), (30, 19.4, 5), (46, 19.8, 3), (58, 19.6, 1.1)):
        # The claw flattens and kicks up a little.
        path.append((ex + dx * d - d * d * .004, ey + dy * d + d * d * .0016, 0))
        size.append((w, t))
    six = [(cos(tau * (k + .5) / 6) * 1.1, sin(tau * (k + .5) / 6) * 1.1) for k in range(6)]

    scuffed = lambda x, y, z: .97 * max(step(470, 540, y) * step(-10, -80, x), step(-230, -300, y), .82 * step(420, 470, y))
    with bloody(spatter((-95, 470, 0, 60, .95), (-20, 520, 0, 40, .5))):
        claw = sweep(red, 'enamel', path, size, section=six, bevel=1.1, up=(0, 0, 1), limit=.45)
        # A V between the two prongs.
        tx, ty, _ = path[-1]
        bx, by, _ = path[-4]
        ux, uy = tx - bx, ty - by
        l = hypot(ux, uy)
        ux, uy = ux / l, uy / l
        vee = [(l + 9, 8.2), (l + 9, -8.2), (4, -1.6), (0, 0), (4, 1.6)]
        carve(claw, raw([[(bx + ux * a - uy * h, by + uy * a + ux * h, w) for a, w in vee] for h in (-26, 26)]))
        rubbed(claw, scuffed)
        # The straight end: drawn out to a chisel and set over a little.
        path2 = [(0, 34, 0), (0, -120, 0), (0, -240, 0), (0, -272, 0), (3, -298, 0), (8, -322, 0), (13, -342, 0)]
        size2 = [(r, r), (r, r), (r, r), (r + 1.5, r - 1), (r + 5, 6.4), (r + 7.5, 3.4), (r + 8, .9)]
        rubbed(sweep(red, 'enamel', path2, size2, section=six, bevel=1.1, up=(0, 0, 1), limit=.45), scuffed)
    wrap(friction, 'cloth', -146, 40, lambda y: (12.4, 12.4), 15, 23, 1.2, 3)
    wrap(friction, 'cloth', -128, 22, lambda y: (14, 14), 17, 24, 1.1, 5)
closeups['Crowbar'] = ((-.22, .62, .36), (-.03, .47, 0))


def machete():
    mark('strike', -38, 400, 0)
    spine = [(34, 19), (60, 20), (200, 20.4), (340, 21), (420, 20), (468, 15), (496, 5), (508, -7)]
    edge = [(34, -14), (60, -17), (200, -22), (330, -31), (420, -39), (468, -41), (496, -33), (508, -18)]

    def on(table, y):
        for a, b in zip(table, table[1:]):
            if y <= b[0]:
                t = (y - a[0]) / (b[0] - a[0])
                return a[1] + (b[1] - a[1]) * t
        return table[-1][1]
    soft = lambda table, y: sum(on(table, max(34, min(508, y + d))) for d in (-12, -6, 0, 6, 12)) / 5 if y < 480 else on(table, y)
    nick = lambda y: sum(d * exp(-((y - a) / w) ** 2) for a, d, w in ((262, 2.4, 3), (341, 1.7, 2.2), (352, 2.8, 2.6), (418, 1.6, 3)))
    yy = lambda s, v: 34 + 474 * s + 3 * (1 - v * v) * step(.96, 1, s)
    grind = 10
    k = lambda y: step(34, 74, y)

    with bloody(spatter((-34, 440, 0, 70, .85), (-28, 330, 0, 36, .6), (-10, 200, 0, 40, .45))), dusty(spatter((10, 70, 0, 60, .6), (14, 300, 0, 60, .35))):
        X = lambda s, v: soft(edge, yy(s, v)) + grind * k(yy(s, v)) + (v * .5 + .5) * (soft(spine, yy(s, v)) - soft(edge, yy(s, v)) - grind * k(yy(s, v)))
        rubbed(body(0x33363a, 'steel', X, yy, lambda s, v: 1.55 - .45 * s, ns=44, nv=6, bevel=.35), lambda x, y, z: .8 * step(10, -20, x) * step(120, 300, y))
        X2 = lambda s, v: soft(edge, yy(s, v)) + (nick(yy(s, v)) + grind * k(yy(s, v)) * (v * .5 + .5) if v < .99 else grind * k(yy(s, v)))
        body(silver, 'ground', X2, yy, lambda s, v: .12 + (1.4 - .4 * s) * (v * .5 + .5), .04, 1, 64, 3, 0)
    # Full tang between two riveted scales.
    side = [(16, 38), (18, 24), (16.5, 4), (15, -20), (16.5, -46), (17.4, -72), (15.6, -100), (17, -124), (24, -144), (27, -156), (22, -165), (6, -166), (-6, -160), (-13, -146),
            (-15, -124), (-16.6, -100), (-18, -72), (-17, -46), (-14.6, -22), (-15.6, 0), (-19.5, 14), (-20, 28), (-15, 38)]
    fine = [(x, y) for x, y, _ in curve([(x, y, 0) for x, y in side], 3, closed=True)]
    cx, cy = 1, -62
    plate(0x4b4e50, 'steel', [(cx + (x - cx) * 1.03, cy + (y - cy) * 1.008) for x, y in fine], -1.5, 1.5, .3, 'z')
    for s in (-1, 1):
        rows = []
        for u, q, qy in ((1.4, 1, 1), (8, 1, 1), (11.4, .93, .985), (13.4, .8, .955), (14.2, .6, .9)):
            rows.append([(cx + (x - cx) * q, cy + (y - cy) * qy, s * u) for x, y in fine])
        solid(0x553420, 'timber', rows if s > 0 else rows[::-1], 0, smooth=.8).grain = 'y'
        for y in (18, -58, -136):
            x = 1 if y > -100 else 4
            lathe(brass, 'brass', [(s * u, r) for u, r in ((12, 5), (14.3, 5), (14.9, 3.8), (15, .6))][::s], 'z', 16, x=x, y=y)
    if not low():
        # A boot-lace lanyard.
        loop = curve([(16, -152, 0), (24, -160, 8), (20, -186, 14), (2, -214, 6), (-12, -232, -4), (-2, -238, -8), (10, -222, -6), (20, -190, -10), (22, -162, -8)], 5, closed=True)
        sweep(cord, 'cloth', loop, 2, 8, closed=True)
closeups['Machete'] = ((-.2, .4, .42), (0, .22, 0))


def octagon(r, soft=9):
    """Corners of a stop sign with flats at r, rounded off."""
    pts = []
    k = r / cos(pi / 8)
    m = 2 if low() else 4
    for i in range(8):
        a = tau * (i + .5) / 8
        for j in range(m):
            b = a + pi / 8 * (2 * j / (m - 1) - 1)
            d = soft / cos(pi / 8)
            pts.append(((k - d) * cos(a) + soft * cos(b), (k - d) * sin(a) + soft * sin(b)))
    return pts


def road_sign():
    mark('support', 0, 170, 0, (0, 1, 0))
    mark('strike', -200, 500, 9)
    y0, r = 500, 200
    # U-channel post: a rolled steel hat section, punched every inch.
    pr = [(-24, 7), (-13.5, 7), (-8, -9), (8, -9), (13.5, 7), (24, 7), (24, 3.6), (16, 3.6), (10.6, -12.4), (-10.6, -12.4), (-16, 3.6), (-24, 3.6)]
    ys = [-330] + ([] if low() else [k * 60 - 300 for k in range(16)]) + [660]
    post = solid(0x5d6b60, 'galvanised', [[(x, y, z) for x, z in pr] for y in ys], .5, limit=.3)
    holes = [y for y in range(-300, 660, 25) if y < -150 or y > 45]
    if not low():
        joined = bmesh.new()
        for y in holes:
            for_ = raw([[(4.6 * cos(tau * j / 12), y + 4.6 * sin(tau * j / 12), z) for j in range(12)] for z in (-20, 0)])
            m = bpy.data.meshes.new('t')
            for_.to_mesh(m)
            joined.from_mesh(m)
            bpy.data.meshes.remove(m)
        carve(post, joined)
    post.color = 0x5a6e60
    folds = [(150, 640, .72, .7, -.42), (-128, 372, -.75, -.66, .22), (0, 676, .05, 1, .06)]

    def bent(skin):
        for px, py, nx, ny, a in folds:
            fold(skin, px, py, nx, ny, a)
        return skin
    oct_ = lambda q: [(x, y0 + y) for x, y in octagon(q, 14)]
    with bloody(spatter((-130, 600, 10, 85, .85), (-40, 400, 10, 40, .5))):
        with plain():
            bent(plate(0x9ba09f, 'galvanised', oct_(r), 8, 9.8, .4, 'z'))
        white, crimson = 0xd9d8d0, 0xa81c1c
        flat(bent(plate(white, 'paint', oct_(r - 1.2), 9.7, 10, 0, 'z')))
        flat(bent(tint(plate(crimson, 'paint', oct_(r - 10), 9.9, 10.3, 0, 'z'), lambda x, y, z: mix(crimson, 0xb85a50, .55 * step(-60, 170, x + .4 * (y - y0))))))
        # Highway lettering: four strokes, 128 mm tall.
        h, w, t = 64, 31, 19.5
        arc = lambda cx, cy, rx, ry, a, b, n: [(cx + rx * cos(a + (b - a) * k / n), cy + ry * sin(a + (b - a) * k / n)) for k in range(n + 1)]
        q = 5 if low() else 9
        xs = (-111, -37, 37, 111)
        c = t / 2
        rx, ry = w - c, 27
        O = arc(0, h - c - ry, rx, ry, 0, pi, 2 * q) + arc(0, -h + c + ry, rx, ry, pi, tau, 2 * q)
        S = arc(0, h - c - ry, rx, ry, .32, pi, 2 * q) + arc(0, h - c - ry, rx, ry - 1, pi, pi * 1.36, q)[1:] + [(0, 1), ] + arc(0, -h + c + ry, rx, ry - 1, pi * .36, 0, q)[:-1] + arc(0, -h + c + ry, rx, ry, 0, -pi + .32, 2 * q)
        bowl = [(-w + t, h - c)] + arc(w - c - 20, h - c - 20, 20, 20, pi / 2, 0, q) + arc(w - c - 20, 2 + 17, 20, 18, 0, -pi / 2, q) + [(-w + t, 1)]
        for x, paths in zip(xs, ([(S, 0)], [([(-w, h - c), (w, h - c)], 0), ([(0, h - t + .5), (0, -h)], 0)], [(O, 1)], [([(-w + c, h), (-w + c, -h)], 0), (bowl, 0)])):
            for p, closed in paths:
                flat(bent(stroke(white, 'paint', [(x + a, y0 + b) for a, b in p], t, 10.2, 10.62, bool(closed))))
        # Two bolts through sheet and post; three stray shots.
        for y in (y0 + 152, y0 - 152):
            nut(0x8a8d8c, 0, y, 10.4, 7.4, 4.6, 'z', 1)
            lathe(0x8a8d8c, 'galvanised', [(10.2, 10.4), (11.4, 10.4), (11.6, 9.8)], 'z', 20, y=y)
            if not low():
                nut(0x6d706f, 0, y, -13, 7.4, 6, 'z', -1, stud=7)
        for x, y, s in ((62, 596, 4.6), (-88, 432, 4.2), (24, 398, 3.4)):
            if low():
                continue
            lathe(0xa7a9a7, 'steel', [(10.5, s * 1.9), (10.9, s * 1.5), (11.4, s * 1.15), (10.8, s)], 'z', 14, x=x, y=y, shape=lambda a, u: 1 + .16 * sin(a * 5 + x))
            lathe(0x0a0a0a, 'rubber', [(10.6, s * 1.05), (10.95, s * 1.02)], 'z', 14, x=x, y=y)
    wrap(0x24344a, 'cloth', -152, 40, lambda y: (20, 12.6), 21, 30, 1.6, 7, path=lambda y: (0, -2.6))
    if not low():
        wrap(0x17181a, 'polymer', 6, 42, lambda y: (22, 14.6), 7, 19, .5, 9, path=lambda y: (0, -2.6))
        wrap(0x17181a, 'polymer', -150, -118, lambda y: (22, 14.6), 7, 19, .5, 10, path=lambda y: (0, -2.6))
closeups['Road sign'] = ((.25, .62, .62), (0, .48, 0))


# ---- guitar --------------------------------------------------------------
def bouts(n):
    """Half a dreadnought's outline from the neck to the tail, evenly spaced."""
    segs = [((0, 134), (89, 134), (136, 170), (136, 239)), ((136, 239), (136, 280), (107, 295), (109, 348)), ((109, 348), (111, 394), (180, 404), (180, 499)), ((180, 499), (180, 582), (97, 617), (0, 617))]
    pts = []
    for a, b, c, d in segs:
        for k in range(60):
            t = k / 60
            pts.append(tuple((1 - t) ** 3 * p + 3 * t * (1 - t) ** 2 * q + 3 * t * t * (1 - t) * r + t ** 3 * s for p, q, r, s in zip(a, b, c, d)))
    pts.append((0, 617))
    dist = [0]
    for p, q in zip(pts, pts[1:]):
        dist.append(dist[-1] + hypot(q[0] - p[0], q[1] - p[1]))
    out, j = [], 0
    for k in range(n + 1):
        d = dist[-1] * k / n
        while j < len(dist) - 2 and dist[j + 1] < d:
            j += 1
        t = (d - dist[j]) / (dist[j + 1] - dist[j])
        out.append((pts[j][0] + (pts[j + 1][0] - pts[j][0]) * t, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * t))
    return out + [(-x, y) for x, y in out[-2:0:-1]]


def guitar():
    mark('support', 0, 60, 0, (0, 1, 0))
    mark('strike', -170, 520, -45)
    half = bouts(18 if low() else 52)
    n = len(half)
    top, back = 3, -96
    hole = (0, 336)
    # Unit normals of the outline, to inset it evenly.
    nor = []
    for i in range(n):
        a, b = half[i - 1], half[(i + 1) % n]
        dx, dy = b[0] - a[0], b[1] - a[1]
        l = hypot(dx, dy)
        nor.append((dy / l, -dx / l))
    if half[n // 4][0] * nor[n // 4][0] < 0:
        nor = [(-a, -b) for a, b in nor]
    off = lambda d: [(x + a * d, y + b * d) for (x, y), (a, b) in zip(half, nor)]
    ringz = lambda pts, z: [(x, y, z) for x, y in pts]
    towards = lambda pts, t, r: [((x + (hole[0] + (x - hole[0]) * r / hypot(x - hole[0], y - hole[1]) - x) * t), (y + (hole[1] + (y - hole[1]) * r / hypot(x - hole[0], y - hole[1]) - y) * t)) for x, y in pts]
    rim = [Vector((x, y, 0)) for x, y in half]
    from mathutils.kdtree import KDTree
    tree = KDTree(n)
    for i, p in enumerate(rim):
        tree.insert(p, i)
    tree.balance()

    def burst(x, y, z):
        d = tree.find((x, y, 0))[2]
        c = mix(0x2a0f0a, 0x8a3514, step(1, 22, d))
        c = mix(c, 0xd98a34, step(14, 52, d))
        c = mix(c, 0xe8b264, step(40, 95, d))
        return c
    ivory, rose, ebony = 0xe0d3ae, 0x4a2417, 0x1d1614
    red = 0x54210f
    with bloody(spatter((-130, 540, top, 90, .9), (-60, 590, top, 50, .6), (150, 420, top, 40, .4))):
        inner = off(-3)
        solid(red, 'timber', [ringz(half, z) for z in (back + 5, (top + back) / 2, top - 6)] + [ringz(inner, z) for z in (top - 6, back + 5)], closed=True)
        tint(solid(red, 'timber', [ringz(off(-1.5), back), ringz(off(.1), back + 1.6), ringz(off(.1), back + 5.5), ringz(off(-2), back + 6)]), lambda x, y, z: 0x1c0d07 if z > back + 5.8 else red)
        with plain():
            solid(ivory, 'polymer', [ringz(off(-3), back + 2), ringz(off(.35), back + 2), ringz(off(.5), back + 2.6), ringz(off(.5), back + 6.4), ringz(off(.35), back + 7), ringz(off(-3), back + 7)], closed=True)
        tube = [ringz(off(-2.6), top - 6.6), ringz(off(.5), top - 6.4), ringz(off(.5), top - 1.4), ringz(off(-.9), top), ringz(off(-2.6), top)]
        with plain():
            solid(ivory, 'polymer', tube, closed=True)
        rows = [ringz(off(-2.5), top - 2.6), ringz(off(-2.5), top + .02)] + [ringz(towards(off(-2.5), t, 50), top + .02) for t in ((.12, .25, .4, .58, .78, 1) if not low() else (.2, .5, 1))]
        rows += [ringz(towards(off(-2.5), 1, 50), top - 2.6)]
        tint(solid(0xe8b264, 'timber', rows, closed=True), burst)
        # Rosette and purfling, let in flush.
        rr = 28 if low() else 48
        for r0, r1, c in ((53, 54.6, ebony), (54.6, 57.4, ivory), (57.4, 60.8, 0x7c3b22), (60.8, 63.6, ivory), (63.6, 65, ebony)):
            flat(solid(c, 'timber', [[(hole[0] + r * cos(tau * j / rr), hole[1] + r * sin(tau * j / rr), z) for j in range(rr)] for r, z in ((r0, top - 1), (r0, top + .14), (r1, top + .14), (r1, top - 1))], closed=True))
        if not low():
            pur = [ringz(off(-3.6), top - .5), ringz(off(-3.6), top + .1), ringz(off(-4.8), top + .1), ringz(off(-4.8), top - .5)]
            flat(solid(ebony, 'polymer', pur, closed=True))
            # Bracing and a label, seen through the sound hole.
            for y in (280, 392):
                block(0x9c7a4a, 'timber', 0, y, back + 12, 210, 9, 12, 1)
            block(0x8d8468, 'paper', 0, 336, back + 6.6, 66, 44, .6, 0)
            for k in range(3):
                block(0x4b4034, 'paper', 0, 348 - k * 9, back + 7.1, 48 - k * 8, 1.6, .3, 0)
            # Pick guard and pick wear.
            g = [(52, 300), (66, 318), (69, 344), (62, 370), (76, 398), (104, 420), (112, 400), (104, 372), (98, 344), (100, 316), (92, 292), (72, 286)]
            pts = [(x, y) for x, y, _ in curve([(x, y, 0) for x, y in g], 4, closed=True)]
            plate(0x2a1510, 'polymer', pts, top - .2, top + 1.1, .4, 'z')
        # Bridge: a rosewood block with a bone saddle and six pins.
        br = [(-76, 454), (-70, 446), (-40, 444), (40, 444), (70, 446), (76, 454), (76, 470), (66, 476), (-66, 476), (-76, 470)]
        plate(rose, 'timber', br, top - .5, top + 7, 2.2, 'z', segments=2)
        block(ivory, 'polymer', 0, 452, top + 7.6, 74, 2.6, 5, .5, rz=-.035)
    sx = [(j - 2.5) * 10.4 for j in range(6)]
    for j, x in enumerate(sx):
        if not low():
            lathe(ivory, 'polymer', [(top + 6, 2), (top + 7.6, 3.2), (top + 9.4, 3), (top + 10.4, 1.4)], 'z', 12, x=x, y=465)
    # Neck: half round behind, flat under the board, swelling into a heel.
    nut_y, scale = -240, 696
    fret = lambda i: nut_y + scale * (1 - 2 ** (-i / 12))
    wide = lambda y: 21.6 + 5.6 * step(-240, 300, y) if y < 300 else 27.2

    def dee(y, d, w=None):
        w = w or wide(y)
        m = 7 if low() else 14
        return [(-w, y, 2.6), (w, y, 2.6)] + [(w * cos(a) * (1 - .04 * sin(a)), y, 2.6 - (d + 2.6) * sin(a) ** .86) for a in (pi * k / m for k in range(1, m))][0:]
    rows = [dee(y, d, w) for y, d, w in ((-243, 11.5, None), (-200, 11, None), (-60, 11.4, None), (60, 12.4, None), (96, 15, None), (112, 24, 26), (124, 44, 24), (134, 78, 20), (137, 84, 18))]
    solid(0x4a2213, 'wood', rows, smooth=.8)
    board = [[(-wide(y), y, 2.4), (wide(y), y, 2.4), (wide(y), y, 7.4), (wide(y) * .5, y, 8.5), (0, y, 8.9), (-wide(y) * .5, y, 8.5), (-wide(y), y, 7.4)] for y in (-238, 20, 284)]
    solid(ebony, 'timber', board, .5)
    for s in (-1, 1):
        if not low():
            with plain():
              solid(ivory, 'polymer', [[(s * (wide(y) + a), y, z) for a, z in ((-.4, 2.6), (.45, 2.6), (.45, 7.2), (-.4, 7.5))] for y in (-238, 20, 284)])
    for i in range(1, 21):
        y = fret(i)
        w = wide(y) - .6
        if not low():
            sweep(0xb8b6a4, 'bright', [(-w, y, 7.7), (-w * .5, y, 8.8), (0, y, 9.2), (w * .5, y, 8.8), (w, y, 7.7)], (.9, 1.1), 6, up=(0, 0, 1))
        if i in (3, 5, 7, 9, 12, 15, 17) and not low():
            for x in ((-9, 9) if i == 12 else (0,)):
                lathe(ivory, 'polymer', [(8, 3.2), (9.02 - .0014 * x * x, 3.2)], 'z', 16, x=x, y=(fret(i - 1) + y) / 2)
    block(ivory, 'polymer', 0, -241.5, 7.4, 43.4, 5, 7.6, .8)
    # Headstock, set back, with open-geared machines.
    with at(0, -243, 2.6, .25):
        hs = [(-21.5, 2), (21.5, 2), (25, -18), (33, -30), (35.5, -60), (34.5, -124), (22, -131), (8, -127), (0, -132), (-8, -127), (-22, -131), (-34.5, -124), (-35.5, -60), (-33, -30), (-25, -18)]
        plate(0x5b2c18, 'timber', hs, -14, 0, 1, 'z')
        plate(ebony, 'timber', [(x * .985, y) for x, y in hs], -.2, 1.6, .4, 'z')
        for j in range(6):
            s = -1 if j < 3 else 1
            y = -44 - (j % 3) * 34
            lathe(0x9c9a90, 'bright', [(1, 5), (2.4, 5), (2.6, 3.1), (9, 3), (10, 2.4)], 'z', 14, x=s * 21, y=y)
            sweep(0x9c9a90, 'bright', [(s * 30, y, -7), (s * 44, y, -7)], 2.2, 8)
            lathe(0xd8cda8, 'polymer', [(s * u, r) for u, r in ((42, (3, 4)), (45, (4.4, 8)), (54, (4.8, 9.6)), (58, (3, 7)))][::s], 'x', 14, y=y, z=-7)
            if not low():
                block(0x8f8d84, 'steel', s * 22, y, -15.2, 18, 24, 2.4, .5)
    with layer('string'), plain(60):
        for j, x in enumerate(sx):
            r = (1.05, .9, .74, .6, .46, .4)[j] * 1.15
            c, f = (0xa8793c, 'brass') if j < 4 else (0xc2c4c2, 'bright')
            nx = (j - 2.5) * 7
            s = -1 if j < 3 else 1
            k = j % 3 if j < 3 else 2 - (j % 3)
            py = -44 - (2 - k if j < 3 else 2 - k) * 34
            post = Matrix.Translation((0, -243, 2.6)) @ Matrix.Rotation(.25, 4, 'X') @ Vector((s * 18, py, 5))
            path = [tuple(post), (nx, -243, 11.4), (nx, -239, 11.6), (x, 452, top + 10.4), (x, 463, top + 7.4)]
            sweep(c, f, path, r, 6)
    if not low():
        lathe(0x9c9a90, 'bright', [(616, 3), (620, 3), (623, 7), (628, 7.6), (631, 6)], 'y', 16, z=-46)
closeups['Guitar'] = ((.18, .3, .75), (0, .36, 0))


items = tidy({'Baseball bat': bat, 'Fire axe': fire_axe, 'Sledgehammer': sledgehammer, 'Shovel': shovel, 'Golf club': golf_club, 'Crowbar': crowbar, 'Machete': machete, 'Road sign': road_sign, 'Guitar': guitar})
