"""The light vehicles: golf cart, pedicab, hire bike, scooter, party barge and
kayak. Their wheels stay where the simulation puts them."""
from common import *


def saddle(p, y, z, w=.085, long=.13):
    f = lambda x, h, q: smax(smax(np.abs(x) - (w * step(-long * 1.1, long * .7, q - z) + .022), np.abs(q - z) - long, .05), np.abs(h - y + .02 * np.cos((q - z) * 18)) - .024, .03)
    s = surface(f, (0, y - .09, z - long - .03), (w + .05, y + .07, z + long + .03), .008)
    p.mesh(s, VINYL)


def fender(p, r, z, a0, a1, w, mat, n=14, drop=.0, x=0.):
    a = np.linspace(a0, a1, n)
    rows = []
    for u in np.linspace(-1, 1, 5):
        q = r - .012 * u * u - drop
        rows.append(np.stack([np.full(n, x + u * w), z[1] + q * np.sin(a), z[2] + q * np.cos(a)], 1))
    p.grid(np.array(rows), mat, flip=True)
    p.grid(np.array(rows) * [1, 1, 1] - [0, .003, 0], TRIM)


def bike():
    R = .324
    model = Model('bike', wheels=[])
    f = model.part('frame', mirror=False, err=(.0005, .003, .01))
    d = model.part('fine', mirror=False, err=(.0004, .003, .01), far=1)
    bb, seat, head, crown = (0, .285, .033), (0, .80, .215), (0, 1.0, -.365), (0, .80, -.425)
    # A step-through hire frame: one deep curved beam and a light stay.
    f.tube(PAINT, smooth([(0, .93, -.385), (0, .70, -.26), (0, .47, -.12), bb], 6), np.linspace(.036, .046, 19), 12)
    f.tube(PAINT, [bb, seat], .021, 10)
    f.tube(PAINT, [head, crown], .026, 10)
    f.tube(PAINT, smooth([(0, .82, -.40), (0, .60, -.10), (0, .56, .125)], 5), .016, 8)
    for s in (-1, 1):
        f.tube(PAINT, smooth([(s * .02, .285, .06), (s * .055, .30, .30), (s * .062, R, .544)], 4), .011, 8)
        f.tube(PAINT, smooth([(s * .018, .74, .205), (s * .05, .54, .38), (s * .062, R, .544)], 4), .010, 8)
        f.tube(PAINT, smooth([(s * .02, .80, -.43), (s * .055, .72, -.45), (s * .06, R, -.544)], 5), .0125, 8)
        d.box(STEEL, (s * .062, R, .544), (.01, .045, .05), .004)
    f.box(PAINT, (0, .80, -.428), (.11, .04, .05), .016)
    d.tube(ALLOY, [seat, (0, .925, .258)], .0145, 8)
    saddle(d, .965, .262)
    d.tube(STEEL, [(-.03, .935, .20), (-.03, .930, .33)], .004, 5)
    d.tube(STEEL, [(.03, .935, .20), (.03, .930, .33)], .004, 5)
    d.tube(ALLOY, smooth([head, (0, 1.05, -.375), (0, 1.075, -.355)], 3), .017, 8)
    bars(d, 1.095, -.346, .34)
    # Cranks, chain, guard, pedals.
    d.lathe([STEEL, ALLOY, ALLOY, STEEL], [(-.05, 0), (-.05, .02), (.05, .02), (.05, 0)], bb, n=12)
    d.lathe(STEEL, [(.050, 0), (.050, .078), (.054, .082), (.058, .078), (.058, 0)], bb, n=28)
    guard = smooth([(.33, .375 - .285 + .285), (.52, .385), (.60, R), (.52, .268), (.10, .195), (-.055, .235), (-.07, .32), (.03, .385)], 4, True)
    d.plate(TRIM, [(-q, h) for q, h in guard], .006, (.066, 0, 0), u=(0, 0, -1), v=(0, 1, 0), r=.002, back=True)
    for s in (-1, 1):
        b = np.array(bb) + [s * .072, 0, 0]
        e = b + [s * .012, -s * .115, -s * .125]
        d.tube(ALLOY, [b, e], [.013, .010], 8, flat=.6)
        d.box(RUBBER, e + [s * .055, 0, 0], (.095, .026, .08), .006)
    d.lathe(STEEL, [(.045, 0), (.045, .038), (.052, .038), (.052, 0)], (0, R, .544), n=18)
    # Mudguards, stays, basket, lamps, bell, lock box.
    for z, a0, a1 in ((-.544, .55, 2.95), (.544, .05, 2.7)):
        fender(f, R + .030, (0, R, z), a0, a1, .034, PAINT)
        e = (0, R + (R + .03) * np.sin(a0 + .3), z + (R + .03) * np.cos(a0 + .3))
        for s in (-1, 1):
            d.tube(ALLOY, [(s * .064, R, z), (s * .033, e[1], e[2])], .0035, 4)
    y0, y1 = .90, 1.12
    for k in range(5):
        h = y0 + (y1 - y0) * k / 4
        g = .13 + .035 * k / 4
        e = .10 + .025 * k / 4
        d.tube(TRIM, [(x, h, -.545 + q) for x, q in rounded([(-g, -e), (g, -e), (g, e), (-g, e)], .03, 3)], .0035 if k < 4 else .006, 4, closed=True)
    for k in range(-4, 5):
        for s in (-1, 1):
            d.tube(TRIM, [(k * .031, y0, -.545 + s * .10), (k * .039, y1, -.545 + s * .125)], .0025, 3, cap=False)
    for k in range(-2, 3):
        for s in (-1, 1):
            d.tube(TRIM, [(s * .13, y0, -.545 + k * .04), (s * .165, y1, -.545 + k * .048)], .0025, 3, cap=False)
        d.tube(TRIM, [(-.13, y0, -.545 + k * .04), (.13, y0, -.545 + k * .04)], .0025, 3, cap=False)
    d.lathe([TRIM, CHROME, CLEAR], [(-.045, .018), (0, .036), (.004, .033), (.012, 0)], (0, .845, -.485), (0, 0, -1), 14)
    d.box(TRIM, (0, .530, .862), (.055, .055, .035), .008)
    d.box(TAIL, (0, .530, .880), (.045, .042, .016), .007)
    d.lathe([STEEL, CHROME, CHROME, CHROME], [(0, .02), (.012, .024), (.024, .018), (.030, 0)], (-.13, 1.105, -.325), (0, 1, 0), 14)
    d.box(TRIM, (0, .66, .50), (.12, .08, .10), .02)
    spoked(model, 'front', R, [[0, R, -.544]])
    spoked(model, 'rear', R, [[0, R, .544]])
    return model


def scooter():
    R = .127
    model = Model('scooter')
    f = model.part('frame', mirror=False, err=(.0005, .003, .01))
    d = model.part('fine', mirror=False, err=(.0004, .003, .01), far=1)
    f.box(PAINT, (0, .150, .03), (.165, .055, .72), .020)
    f.box(TRIM, (0, .119, .03), (.135, .018, .66), .008)
    f.box(RUBBER, (0, .1795, .03), (.145, .006, .66), .003)
    for k in range(17):
        d.box(RUBBER, (0, .1835, -.27 + .0375 * k), (.125, .004, .013), .0015)
    neck = smooth([(0, .155, -.30), (0, .185, -.385), (0, .30, -.452)], 5)
    f.tube(PAINT, neck, np.linspace(.040, .034, len(neck)), 12)
    f.tube(PAINT, [(0, .26, -.446), (0, .36, -.432)], .036, 12)
    f.box(TRIM, (0, .385, -.428), (.075, .05, .085), .014)
    f.tube(PAINT, [(0, .36, -.432), (0, 1.07, -.349)], .0275, 12)
    d.box(TRIM, (.0, .60, -.442), (.05, .30, .012), .005, turn(.115))
    f.tube(PAINT, smooth([(0, .28, -.45), (0, .285, -.50), (0, .262, -.535)], 3), .018, 6)
    for z, s in ((-.464, -1), (.464, 1)):
        for x in (-1, 1):
            d.tube(TRIM, smooth([(x * .012, .262, z - s * .03 if s < 0 else z - .10), (x * .042, .22, z - .02), (x * .046, R, z)], 3), .010, 6)
            d.lathe(STEEL, [(-.006, 0), (-.006, .016), (.008, .013), (.008, 0)], (x * .05, R, z), (x, 0, 0), 6)
    fender(f, R + .018, (0, R, -.464), .5, 2.7, .032, TRIM, 10)
    fender(f, R + .018, (0, R, .464), .15, 2.4, .032, TRIM, 10)
    d.box(TAIL, (0, .245, .555), (.05, .03, .022), .008, turn(-.5))
    d.tube(STEEL, [(-.07, .13, .12), (-.12, .012, .17)], .006, 5)
    bars(d, 1.095, -.346, .30, .012, .02)
    d.box(TRIM, (0, 1.105, -.350), (.085, .035, .075), .012, turn(.46))
    lean = turn(.46)
    d.decal(SCREEN, [np.array([0, 1.105, -.350]) + lean @ np.array(q) for q in ((-.032, .0185, .026), (.032, .0185, .026), (.032, .0185, -.026), (-.032, .0185, -.026))], LITTLE)
    d.lathe([TRIM, CHROME, CLEAR], [(-.03, .024), (0, .027), (.0, .023), (.006, 0)], (0, 1.02, -.392), (0, -.05, -1), 14)
    d.box(RED, (.14, 1.10, -.33), (.025, .02, .02), .005)
    for name, z in (('front', -.464), ('rear', .464)):
        t = model.part(name, mirror=False, kind='wheel', err=(.0005, .003, .01), at=[[0, R, z]])
        t.lathe(TYRE, [(-.018, .085), (-.026, .105), (-.020, .121), (-.009, R), (.009, R), (.020, .121), (.026, .105), (.018, .085)], n=28, sharp=60)
        for s in (-1, 1):
            t.lathe([STEEL, ALLOY, ALLOY], [(.034, 0), (.034, .02), (.020, .032), (.016, .086)][::-1], axis=(s, 0, 0), n=20)
            for k in range(5):
                b = 2 * pi * k / 5
                t.box(TRIM, (s * .019, .058 * np.cos(b), .058 * np.sin(b)), (.006, .03, .012), .002, turn(b))
    return model


def cart_wheel(model, r, width, at):
    t = model.part('wheel', mirror=False, kind='wheel', err=(.0007, .004, .012), at=at)
    w, rim, g = width / 2, r * .60, r - .008
    tread = [(-w, r - .03), (-w + .012, r - .004), (-w * .5, r), (-w * .45, g), (-w * .08, g), (-w * .05, r), (w * .05, r), (w * .08, g), (w * .45, g), (w * .5, r), (w - .012, r - .004), (w, r - .03)]
    t.lathe(TYRE, [(-w + .02, rim - .01), (-w, rim + .03)] + tread + [(w + .003, rim + .025), (w - .015, rim)], n=32, sharp=30)
    t.lathe([ALLOY, ALLOY, STEEL], [(w - .016, rim + .004), (w - .002, rim), (w - .012, rim - .01), (-w + .03, rim - .014)], n=32, sharp=40)
    t.lathe(UNDER, [(-.02, rim - .012), (-.02, 0)], n=16)
    for i in range(7):
        b = 2 * pi * i / 7
        u = np.linspace(.16, .97, 4) * rim
        rows = [np.stack([w - .018 - .02 * (1 - u / rim) - c, u * np.cos(b) - o * np.sin(b), u * np.sin(b) + o * np.cos(b)], 1) for o, c in ((-.018, .02), (-.014, 0), (.014, 0), (.018, .02))]
        t.grid(np.array(rows), ALLOY)
    t.lathe([ALLOY, GLOSS, GLOSS], [(w - .05, .036), (w - .024, .030), (w - .014, .022), (w - .014, 0)], n=16)


def cart(ROOF=1.845, HELM=-.29, wheel=True):
    F, B, HUB, R = -.91, .83, .574, .218
    model = Model('cart')
    arch = lambda y, z: np.hypot(np.maximum(y - R, 0), np.minimum(np.abs(z - F), np.abs(z - B)))
    top = spline((-1.25, .40), (-1.16, .56), (-1.0, .685), (-.80, .775), (-.62, .82), (-.50, .835))
    # The nose: a rounded cowl over the front wheels.
    nose = lambda x, y, z: smax(smax(smax(np.abs(x) - .635 + .10 * np.maximum(y - .45, 0) ** 1.3 + .05 * np.maximum(-z - .9, 0), (y - top(z) + .05 * (np.abs(x) / .6) ** 3) * .8, .10), -1.205 + .16 * (np.abs(x) / .6) ** 3 - z, .10), np.maximum(z + .56, .24 - y), .03)
    # The seat pod and tail over the rear wheels.
    tail_ = lambda x, y, z: smax(smax(np.abs(x) - .640 + .04 * np.maximum(y - .5, 0), y - .70 + .05 * step(.6, 1.2, z), .08), np.maximum(np.maximum(.16 + .25 * np.maximum(.55 - y, 0) - z, z - 1.17 + .15 * np.maximum(y - .5, 0)), .27 - y), .06)
    open_ = lambda x, y, z: np.where(np.abs(x) > .3, arch(y, z) - .265, 1.)
    b = model.part('body', lift=.05)
    d = model.part('fine', err=(.0007, .004, .014), far=1)
    u = model.part('under', err=(.002, .008, .02), far=1)
    lamp = lambda x, y, z: np.where(z < -.95, poly(rounded([(.26, .50), (.60, .50), (.60, .60), (.30, .585)], .03))(np.abs(x), y), 1.)
    for f, lo, hi in ((nose, (0, .22, -1.24), (.66, .86, -.54)), (tail_, (0, .25, .10), (.67, .73, 1.21))):
        s = surface(f, lo, hi, .011)
        s.cut(open_)
        s.drop(s.at(open_) < 0)
        lip = s.rim()
        if f is nose:
            s.cut(lamp)
            s.edge(lamp)
            hole = s.take(s.at(lamp) < 0)
            shift = np.array([-.01, 0, .035])
            b.wall(hole, 0, GLOSS, lambda p: p + shift)
            b.tris(hole.p[hole.t] + shift, hole.n[hole.t], GLOSS)
            g = model.part('glass', kind='glass')
            g.mesh(hole, GLASS)
            for x in (.36, .50):
                q = on(nose, x=x, y=.545, side=-1) + [0, 0, .02]
                d.lathe([BOWL, BOWL, CLEAR], [(-.03, .02), (0, .040), (.0, .034), (.008, 0)], q, (.05, 0, -1), 14)
            s.seam(lambda x, y, z: np.where(z < -.6, np.abs(x) - .40, 1.))
        s.cut(lambda x, y, z: y - .33)
        s.mat[:] = np.where(s.centre()[:, 1] < .33, TRIM, PAINT if f is not nose else PAINT)
        b.mesh(s)
        a = s.p[lip[:, 0]]
        lip = lip[(a[:, 0] > .3) & (arch(a[:, 1], a[:, 2]) < .275)]
        b.strip(s.p, s.p - [.02, 0, 0], lip[:, ::-1], TRIM)
        u.strip(s.p - [.02, 0, 0], s.p - [.24, 0, 0], lip[:, ::-1], UNDER)
    # Floor with a ribbed mat, sills, dash shelf.
    b.box(TRIM, (.30, .285, -.20), (.60, .05, .86), .012)
    for k in range(9):
        d.box(RUBBER, (.28, .314, -.56 + .075 * k), (.50, .010, .03), .004)
    b.box(ALLOY, (.615, .285, -.20), (.035, .07, .80), .010)
    dash = lambda x, y, z: smax(smax(np.abs(x) - .60, np.abs(y - .845) - .075, .06), np.abs(z + .53) - .10 + .4 * (y - .80), .05)
    b.mesh(surface(dash, (0, .73, -.70), (.64, .96, -.36), .011), PANEL)
    d.box(UNDER, (.30, .85, -.425), (.38, .075, .03), .012)
    # Bench: seat, split back, arm rails.
    pad = lambda x, y, z: smax(smax(np.abs(x) - .58, np.abs(z - .44) - .27, .06), np.abs(y - .775 + .02 * np.cos(x * 5.5) + .06 * np.abs(z - .44) ** 2) - .062, .05)
    back = lambda x, y, z: smax(smax(np.abs(x) - .58, np.abs(y - 1.10) - .19, .07), np.abs(z - .70 - .22 * (y - 1.10) + .02 * np.cos(x * 5.5)) - .045, .05)
    for f, lo, hi in ((pad, (0, .68, .12), (.62, .88, .76)), (back, (0, .86, .58), (.62, 1.33, .86))):
        s = surface(f, lo, hi, .012)
        s.seam(lambda x, y, z: np.abs(x) - .02)
        s.mat[:] = VINYL
        b.mesh(s)
    d.tube(TRIM, smooth([(.60, .72, .66), (.61, .95, .64), (.61, .98, .55), (.61, .97, .26), (.60, .90, .20), (.60, .72, .20)], 4), .014, 8)
    # Posts, roof and the folding screen.
    for run in (smooth([(.56, .80, -.74), (.565, 1.30, -.70), (.555, ROOF - .045, -.60)], 5), smooth([(.58, .66, .98), (.575, 1.30, .92), (.555, ROOF - .045, .80)], 5)):
        b.tube(TRIM, run, .0165, 8)
    roof = lambda x, y, z: smax(smax(np.abs(x) - .69, np.abs(z + .0) - 1.01, .16), np.abs(y - ROOF + .05 * (np.abs(x) / .69) ** 2.5 + .04 * (np.abs(z) / 1.) ** 4) - .022, .02)
    s = surface(roof, (0, ROOF - .14, -1.05), (.72, ROOF + .05, 1.05), .009)
    s.mat[:] = PAINT
    b.mesh(s)
    g = model.part('screen', kind='glass')
    q = [[(x, 1.02 + (ROOF - 1.135) * v, -.715 + .115 * v + .02 * (x / .53) ** 2) for x in np.linspace(0, .535, 4)] for v in np.linspace(0, 1, 4)]
    g.grid(np.array(q), GLASS, uv=True)
    g.grid(np.array(q) + [0, 0, .006], GLASS, flip=True, uv=True)
    d.tube(TRIM, [(0, 1.02, -.715), (.545, 1.02, -.695)], .010, 6)
    # Wheel, column, pedals, bag well with two bags, lamps, bumper.
    one = model.part('one', mirror=False, err=(.0007, .004, .014), far=1)
    a = 2 * pi * np.arange(20) / 20
    tilt = turn(-1.0)
    c = np.array([HELM, .998, -.376])
    if wheel:
        one.tube(TRIM, np.stack([.18 * np.cos(a), .18 * np.sin(a), 0 * a], 1) @ tilt.T + c, .013, 7, closed=True)
        for k in (0, 2.3, 4.0):
            one.tube(STEEL, [c, c + tilt @ np.array([.175 * np.cos(k), .175 * np.sin(k), 0])], .008, 5)
        one.tube(TRIM, [c, (HELM, .80, -.56)], .022, 8)
    for x in (-.36, -.22):
        one.box(RUBBER, (x, .39, -.55), (.08, .09, .015), .005, turn(-.6))
    for x, mat, h in ((-.24, ACCENT, .86), (.24, VINYL, .82)):
        one.lathe(mat, [(0, .0), (0, .115), (.06, .125), (.40, .115), (.42, .128), (h - .10, .125), (h - .08, .10)], (x, .62, 1.04), (0, 1, .10), 16)
        one.box(mat, (x, .95, 1.20), (.16, .34, .07), .03)
        for k in range(5):
            b2 = 1.3 * k
            e = np.array([x + .055 * np.cos(b2), .62 + h + .10 + .03 * (k % 3), 1.12 + .05 * np.sin(b2)])
            one.tube(STEEL, [(x, 1.2, 1.09), e], .006, 5)
            one.box(STEEL if k % 2 else GLOSS, e + [.02, .01, 0], (.09, .045, .035), .012)
    d.box(TRIM, (.36, .60, 1.08), (.62, .05, .20), .015)
    d.box(TAIL, (.50, .55, 1.172), (.13, .06, .03), .012)
    d.box(TRIM, (.30, .335, -1.195), (.60, .07, .05), .02)
    d.box(TRIM, (.30, .335, 1.175), (.60, .07, .05), .02)
    for z in (F, B):
        u.tube(STEEL, [(0, R, z), (HUB, R, z)], .025, 6)
    u.box(UNDER, (.22, .27, .0), (.30, .06, 2.1), .01)
    cart_wheel(model, R, .156, [[HUB * s, R, z] for z in (F, B) for s in (-1, 1)])
    return model


def pedicab():
    R = .324
    model = Model('pedicab')
    f = model.part('frame', mirror=False, err=(.0006, .003, .01))
    d = model.part('fine', mirror=False, err=(.0005, .003, .01), far=1)
    bb, head, crown = (0, .285, .033), (0, 1.0, -.365), (0, .80, -.425)
    f.tube(PAINT, smooth([(0, .93, -.385), (0, .66, -.22), (0, .47, -.10), bb], 6), np.linspace(.030, .036, 19), 10)
    f.tube(PAINT, [bb, (0, .82, .20)], .020, 10)
    f.tube(PAINT, [head, crown], .026, 10)
    f.tube(PAINT, [(0, .90, -.39), (0, .74, .17)], .018, 8)
    f.tube(PAINT, smooth([bb, (0, .30, .30), (0, .40, .52)], 4), .030, 10)
    for s in (-1, 1):
        f.tube(PAINT, smooth([(s * .02, .80, -.43), (s * .055, .72, -.45), (s * .06, R, -.544)], 5), .0125, 8)
        e = np.array(bb) + [s * .084, -s * .115, -s * .125]
        d.tube(ALLOY, [np.array(bb) + [s * .072, 0, 0], e], [.013, .010], 8, flat=.6)
        d.box(RUBBER, e + [s * .055, 0, 0], (.095, .026, .08), .006)
    d.tube(ALLOY, [(0, .82, .20), (0, .925, .248)], .0145, 8)
    saddle(d, .965, .252)
    d.tube(ALLOY, smooth([head, (0, 1.05, -.375), (0, 1.075, -.355)], 3), .017, 8)
    bars(d, 1.095, -.346, .35)
    for s in (-1, 1):
        d.tube(TRIM, smooth([(s * .30, 1.10, -.32), (s * .36, 1.18, -.36), (s * .40, 1.22, -.37)], 3), .005, 5)
        d.box(TRIM, (s * .41, 1.235, -.372), (.12, .075, .02), .010)
        d.box(CHROME, (s * .41, 1.235, -.361), (.105, .062, .004), .002)
    d.lathe(STEEL, [(.050, 0), (.050, .095), (.056, .095), (.056, 0)], bb, n=28)
    d.tube(TRIM, [(.053, .38, .04), (.053, .41, .88)], .005, 4)
    d.tube(TRIM, [(.053, .19, .04), (.053, .27, .88)], .005, 4)
    fender(f, R + .030, (0, R, -.544), .55, 2.95, .036, PAINT)
    d.lathe([TRIM, CHROME, CLEAR], [(-.05, .022), (0, .045), (.004, .041), (.014, 0)], (0, .865, -.485), (0, 0, -1), 16)
    # The cab: a curved tub, buttoned bench, mudguards and a bowed canopy.
    tub = lambda x, y, z: smax(smax(np.abs(x) - .535 + .10 * np.maximum(.62 - y, 0), np.abs(z - .93) - .555 + .25 * np.maximum(.60 - y, 0) + .10 * np.maximum(y - .9, 0) * (z > .9), .08), np.maximum(.40 - y, y - np.where(z > 1.18, 1.16, .60 + .42 * step(.50, 1.05, z))), .05)
    b = model.part('tub', lift=.05)
    m = surface(tub, (0, .37, .34), (.57, 1.20, 1.53), .013)
    hole = lambda x, y, z: smax(smax(np.abs(x) - .47, .46 - z, .05), np.maximum(z - 1.36, .50 - y), .04)
    ok = lambda x, y, z: hole(x, y, z)
    m.cut(ok)
    m.drop(m.at(ok) < 0)
    panel = lambda x, y, z: np.where(z > 1.3, poly(rounded([(-.40, .55), (.40, .55), (.40, 1.02), (-.40, 1.02)], .05))(x, y), 1.)
    m.seam(panel)
    m.mat[:] = PAINT
    b.mesh(m)
    inside = lambda x, y, z: smax(smax(smax(np.abs(x) - .47, .46 - z, .05), np.maximum(z - 1.36, .50 - y), .04), y - np.where(z > 1.18, 1.17, .62 + .42 * step(.50, 1.05, z)), .02)
    s = surface(inside, (0, .46, .40), (.50, 1.20, 1.40), .016)
    s.drop(s.at(lambda x, y, z: s.f(x, y + .03, z)) > 0)
    b.mesh(s, PANEL, flip=True)
    pad = lambda x, y, z: smax(smax(np.abs(x) - .455, np.abs(z - 1.06) - .27, .06), np.abs(y - .80 + .012 * np.cos(x * 27) * np.cos((z - 1.06) * 24)) - .075, .05)
    back = lambda x, y, z: smax(smax(np.abs(x) - .455, np.abs(y - 1.09) - .24, .07), np.abs(z - 1.315 - .14 * (y - 1.09) + .012 * np.cos(x * 27) * np.cos((y - 1.09) * 26)) - .06, .05)
    for q, lo, hi in ((pad, (0, .70, .75), (.50, .90, 1.38)), (back, (0, .80, 1.15), (.50, 1.37, 1.48))):
        b.mesh(surface(q, lo, hi, .011), ACCENT)
    g = model.part('rig', err=(.0007, .004, .012))
    for z0, z1 in ((.56, .52), (1.40, 1.36)):
        g.tube(ALLOY, smooth([(.515, .60, z0), (.535, 1.20, z0), (.53, 1.62, (z0 + z1) / 2), (.40, 1.765, z1), (0, 1.80, z1)], 5), .013, 8)
    g.cloth(ACCENT, lambda x, z: 1.812 - .20 * (x / .6) ** 2.6 - .03 * ((z - .94) / .6) ** 2 - .012 * np.sin((z - .52) / .84 * pi) ** 2, .61, .30, 1.56)
    a = np.linspace(.15, pi - .10, 12)
    rows = [np.stack([np.full(12, .578 + u * .05), R + (R + .04 - .012 * u * u) * np.sin(a), .884 + (R + .04 - .012 * u * u) * np.cos(a)], 1) for u in np.linspace(-1, 1, 5)]
    g.grid(np.array(rows), PAINT, flip=True)
    g.grid(np.array(rows) - [0, .004, 0], TRIM)
    g.box(CHECKER, (.27, .42, .46), (.54, .02, .26), .006)
    g.tube(STEEL, [(0, R, .884), (.55, R, .884)], .018, 8)
    g.box(TAIL, (.44, .62, 1.492), (.08, .10, .02), .008)
    g.box(AMBER, (.44, .50, 1.480), (.08, .06, .02), .008)
    spoked(model, 'front', R, [[0, R, -.544]])
    spoked(model, 'rear', R, [[-.578, R, .884], [.578, R, .884]])
    return model


def kayak(stowed=True):
    model = Model('kayak')
    half = spline((-1.88, .012), (-1.6, .125), (-1.1, .285), (-.5, .378), (.1, .398), (.6, .372), (1.1, .285), (1.6, .135), (1.88, .012))
    keel = spline((-1.9, .235), (-1.6, .085), (-1.2, .02), (-.5, .0), (.6, .0), (1.2, .02), (1.6, .085), (1.9, .235))
    rise = spline((-1.9, .43), (-1.5, .372), (-1.0, .325), (-.4, .298), (.5, .295), (1.1, .318), (1.5, .360), (1.9, .43))

    def hull(x, y, z):
        a = np.abs(x)
        w = np.maximum(half(z), .004)
        t = np.clip((y - keel(z)) / .24, 0, 1.4)
        side = a - w * (1 - .55 * np.maximum(1 - t, 0) ** 2.4)
        top = y - (rise(z) + .055 * (1 - (a / np.maximum(w, .03)) ** 2) * step(1.88, 1.2, np.abs(z)))
        return smax(smax(side, top, .045), keel(z) + .05 * a - y, .05)
    m = surface(hull, (0, -.03, -1.90), (.43, .52, 1.90), .012)
    well = lambda x, y, z: np.where(y > .2, smax(np.abs(x) - .235 + .05 * np.abs(z - .1), np.abs(z - .08) - .62, .12), 1.)
    m.cut(well)
    m.cut(well, .025)
    m.seam(lambda x, y, z: np.where(np.abs(x) > .01, y - rise(z) + .02, 1.), .012)
    for zc in (-1.12, 1.10):
        hatch = lambda x, y, z, zc=zc: np.where(y > .25, np.hypot(x, z - zc) - .115, 1.)
        m.cut(hatch)
        m.edge(hatch)
        m.paint(m.at(hatch) < 0, TRIM)
    m.paint((m.at(well) < .025) & (m.at(well) > 0), TRIM)
    hole = m.take(m.at(well) < 0)
    b = model.part('hull', lift=.05)
    b.mesh(m)
    down = lambda p: np.stack([p[:, 0] * .88, .09 + .02 * np.abs(p[:, 0]), .08 + (p[:, 2] - .08) * .95], 1)
    b.wall(hole, 0, PAINT, down)
    q = down(hole.p)
    b.tris(q[hole.t], np.broadcast_to([0, 1., 0], (len(hole.t), 3, 3)), PAINT)
    d = model.part('fine', mirror=False, err=(.0006, .004, .012), far=1)
    seat = lambda x, y, z: smax(smax(np.abs(x) - .19, np.abs(z - .30) - .19, .06), np.abs(y - .155 - .5 * x * x) - .035, .03)
    back = lambda x, y, z: smax(smax(np.abs(x) - .185, np.abs(y - .37) - .14, .06), np.abs(z - .545 - .25 * (y - .37) + .8 * x * x) - .025, .025)
    d.mesh(surface(seat, (-.22, .08, .06), (.22, .25, .55), .012, half=False), VINYL)
    d.mesh(surface(back, (-.22, .19, .38), (.22, .55, .66), .012, half=False), VINYL)
    y = lambda x, z: on(hull, x=abs(x), z=z)[1]
    def cord(points):
        d.tube(TRIM, [(x, on(lambda a, b, c: hull(a, b, c), x=abs(x) + 1e-4, z=z)[1] + .008, z) for x, z in points], .0045, 5)
    for s in (-1, 1):
        zs = [s * k for k in (.86, .94, 1.30, 1.38)] if s < 0 else [.90, .96, 1.32, 1.40]
        for k in (0, 1, 2):
            za, zb = zs[0] + (zs[-1] - zs[0]) * k / 3, zs[0] + (zs[-1] - zs[0]) * (k + 1) / 3
            w = .7 * float(half(za))
            v = .7 * float(half(zb))
            cord([(-w, za), (-w * .3, za * .6 + zb * .4), (v * .3, za * .3 + zb * .7), (v, zb)])
            cord([(w, za), (w * .3, za * .6 + zb * .4), (-v * .3, za * .3 + zb * .7), (-v, zb)])
        d.tube(TRIM, smooth([(0, .43, s * 1.70), (0, .475, s * 1.745), (0, .44, s * 1.80)], 4), .010, 6)
    # A paddle tucked along the deck.
    if not stowed:
        return model
    run = np.array([(.27, .352, -.95), (.29, .345, .85)])
    d.tube(GLOSS, run, .014, 8)
    for s, z in ((-1, -.95), (1, .85)):
        blade = lambda x, h, q, s=s, z=z: smax(((x - .275) / .085) ** 2 * .085 + ((q - z - s * .20) / .23) ** 2 * .085 - .085, np.abs(h - .365 - .05 * (np.abs(q) - .9) - .3 * (x - .275) ** 2) - .008, .01)
        d.mesh(surface(blade, (.17, .32, min(z, z + s * .46) - .02), (.38, .43, max(z, z + s * .46) + .02), .009, half=False), YELLOW)
    return model


def pontoon(HELM=-.52, AHEAD=0., TALL=1.44, wheel=True):
    model = Model('pontoon')
    b = model.part('body', lift=.05, err=(.0012, .005, .016))
    d = model.part('fine', err=(.001, .005, .016), far=1)
    # Tubes with rounded noses, strakes and welded brackets.
    n = np.linspace(0, 1, 8)
    prow = [(-3.02 + .62 * (1 - np.cos(t * pi / 2)), .275 * np.sin(t * pi / 2) ** .8) for t in n]
    b.lathe(ALLOY, prow + [(-1.2, .275), (-1.19, .278), (-1.18, .275), (.6, .275), (.61, .278), (.62, .275), (2.60, .275), (2.62, .26), (2.62, 0)], (.896, .21, 0), (0, 0, 1), 24)
    for z in np.arange(-2.2, 2.5, .62):
        d.box(ALLOY, (.896, .49, z), (.36, .055, .05), .008)
        d.box(ALLOY, (.40, .505, z), (.80, .05, .05), .006)
    # Planked deck inside a pressed edge.
    k = 9
    for i in range(k):
        x0, x1 = 1.17 * i / k, 1.17 * (i + 1) / k
        b.box(DECK, ((x0 + x1) / 2, .585, 0), (x1 - x0 - .006, .05, 5.14), .005)
    b.box(ALLOY, (1.19, .57, 0), (.045, .13, 5.24), .015)
    b.box(ALLOY, (.59, .57, -2.60), (1.18, .13, .045), .015)
    b.box(ALLOY, (.59, .57, 2.60), (1.18, .13, .045), .015)
    # Fence: rails, posts, skins with a stripe; a gate gap in the bow.
    for y in (.68, 1.27):
        d.tube(ALLOY, smooth([(1.13, y, 2.28), (1.13, y, 0), (1.13, y, -2.05), (1.06, y, -2.20), (.90, y, -2.24), (.45, y, -2.24)], 5), .018 if y > 1 else .014, 8)
    for z in np.linspace(-2.05, 2.28, 6):
        d.tube(ALLOY, [(1.13, .60, z), (1.13, 1.27, z)], .014, 6)
    d.tube(ALLOY, [(.45, .60, -2.24), (.45, 1.27, -2.24)], .014, 6)
    for z0, z1 in zip(np.linspace(-2.05, 2.28, 6)[:-1], np.linspace(-2.05, 2.28, 6)[1:]):
        b.box(ACCENT, (1.128, .975, (z0 + z1) / 2), (.012, .54, z1 - z0 - .03), .004)
        b.box(WHITE, (1.128, 1.16, (z0 + z1) / 2), (.016, .05, z1 - z0 - .03), .004)
    b.box(ACCENT, (.77, .975, -2.238), (.60, .54, .012), .004)
    # Couches with rounded cushions.
    def couch(z, long):
        base = lambda x, y, q: smax(smax(np.abs(x - .83) - .25, np.abs(q - z) - long, .03), np.abs(y - .74) - .13, .03)
        pad = lambda x, y, q: smax(smax(np.abs(x - .82) - .27, np.abs(q - z) - long, .06), np.abs(y - .925 + .010 * np.cos((q - z) * 2 * pi / .45)) - .060, .05)
        back = lambda x, y, q: smax(smax(np.abs(x - 1.03 - .16 * (y - 1.1)) - .065, np.abs(q - z) - long, .06), np.abs(y - 1.13) - .20, .06)
        for f, lo, hi, mt in ((base, (.55, .60, z - long - .03), (1.12, .90, z + long + .03), TRIM), (pad, (.52, .84, z - long - .03), (1.13, 1.02, z + long + .03), CREAM), (back, (.92, .90, z - long - .03), (1.16, 1.37, z + long + .03), CREAM)):
            b.mesh(surface(f, lo, hi, .02, half=False), mt)
    couch(-1.45, .62)
    couch(1.52, .66)
    # Bimini: two bows and a stretched cloth.
    b.cloth(ACCENT, lambda x, z: 2.437 - .10 * (x / 1.18) ** 2.4 - .022 * np.sin((z + .72) / 1.39 * pi) ** 2, 1.17, -.78, 2.11, .010, 13, 25)
    for z0, z1 in ((.55, -.72), (.75, 2.06), (.65, .67)):
        d.tube(ALLOY, smooth([(1.13, 1.24, z0), (1.15, 1.9, (z0 + z1) / 2), (1.13, 2.30, z1), (.9, 2.385, z1), (0, 2.42, z1)], 5), .014, 7)
    d.lathe([TRIM, CLEAR, CLEAR], [(0, .035), (.03, .035), (.05, .025), (.055, 0)], (.99, 1.285, -2.19), (0, 1, 0), 12)
    one = model.part('one', mirror=False, err=(.001, .005, .016))
    # Helm: a moulded console with a screen, wheel, throttle and chair.
    con = lambda x, y, z: smax(smax(np.abs(x - HELM) - .33, np.abs(z + .26 + AHEAD) - .22 + .35 * np.maximum(y - TALL + .24, 0), .07), np.maximum(.60 - y, y - TALL - .25 * (z + .26 + AHEAD)), .06)
    m = surface(con, (HELM - .37, .60, -.54 - AHEAD), (HELM + .38, TALL + .11, .02 - AHEAD), .016, half=False)
    m.mat[:] = WHITE
    one.mesh(m)
    one.box(GLOSS, (HELM, TALL - .11, -.075 - AHEAD), (.52, .16, .03), .02, turn(-.5))
    if wheel:
        for x, uv in ((-.13, SPEED), (.13, HULL)):
            q = np.array([HELM + x, TALL - .105, -.054 - AHEAD])
            tilt = turn(-.5)
            one.decal(SCREEN, [q + tilt @ np.array(k) for k in ((-.06, -.06, 0), (.06, -.06, 0), (.06, .06, 0), (-.06, .06, 0))], uv)
    g = model.part('glass', kind='glass', mirror=False)
    q = [[(HELM + .33 * u, TALL - .02 + .26 * v, -.42 - AHEAD - .06 * (1 - u * u) + .10 * v) for u in np.linspace(-1, 1, 7)] for v in np.linspace(0, 1, 3)]
    g.grid(np.array(q), GLASS, uv=True)
    g.grid(np.array(q) + [0, 0, .006], GLASS, flip=True, uv=True)
    a = 2 * pi * np.arange(20) / 20
    tilt, c = turn(-.793), np.array([HELM + .017, TALL - .06, .06 - AHEAD])
    if wheel:
        one.tube(GLOSS, np.stack([.18 * np.cos(a), .18 * np.sin(a), 0 * a], 1) @ tilt.T + c, .014, 7, closed=True)
        for k in range(5):
            t = 2 * pi * k / 5
            one.tube(CHROME, [c, c + tilt @ np.array([.175 * np.cos(t), .175 * np.sin(t), 0])], .007, 5)
    one.tube(STEEL, [(HELM + .28, TALL - .08, -.05 - AHEAD), (HELM + .30, TALL + .08, -.02 - AHEAD)], .012, 6)
    one.box(RED, (HELM + .30, TALL + .10, -.02 - AHEAD), (.05, .05, .05), .015)
    cushion(one, HELM + .017, .62, .24, 1.02, CREAM)
    squab(one, HELM + .017, .84, .24, .50, 1.04, CREAM, False)
    one.lathe(ALLOY, [(0, .18), (.02, .17), (.03, .05), (.40, .045)], (HELM + .017, .61, .62), (0, 1, 0), 14)
    # The outboard.
    cowl = lambda x, y, z: smax(smax(np.abs(x) - .175 + .10 * np.maximum(y - .95, 0), np.abs(z - 2.72 - .15 * (y - .8)) - .235, .10), np.abs(y - .88) - .20, .08)
    m = surface(cowl, (0, .62, 2.40), (.20, 1.12, 3.02), .012)
    m.seam(lambda x, y, z: y - .74)
    m.mat[:] = np.where(m.centre()[:, 1] > .74, GLOSS, TRIM)
    b.mesh(m)
    leg = lambda x, y, z: smax(smax(np.abs(x) - .055 + .03 * np.abs(z - 2.76) / .12, np.abs(z - 2.78) - .13, .05), np.abs(y - .28) - .46, .04)
    b.mesh(surface(leg, (0, -.22, 2.60), (.09, .78, 2.96), .012), GLOSS)
    b.lathe(GLOSS, [(-.22, 0), (-.14, .045), (.10, .05), (.16, .035), (.18, 0)], (0, -.10, 2.80), (0, 0, 1), 14)
    for k in range(3):
        t = 2 * pi * k / 3
        one.box(STEEL, (.075 * np.cos(t), -.10 + .075 * np.sin(t), 2.92), (.12, .07, .008), .003, turn(0, .5, t))
    d.box(ALLOY, (.10, .72, 2.60), (.20, .22, .05), .015)
    return model


if __name__ == '__main__':
    import sys
    for made in (bike, scooter, cart, pedicab, kayak, pontoon):
        if len(sys.argv) < 3 or made.__name__ in sys.argv[2:]:
            made().save(sys.argv[1])
