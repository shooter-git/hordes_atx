"""The views from the driver's seat. The eye is the origin, looking toward -z,
and each opening keeps the size it has always had, so no more of the road is
hidden than before. Needles and steering wheels are parts of their own: the
game turns them about their pivots."""
import sys

import pickup
import sedan
import small
from common import *


def cab(**k):
    base = dict(w=.873, top=.704, belt=-.36, roof=.5, head=.5, floor=-1.1, front=-1.04, brow=-.60,
                sides=[(-1, -.56, .02, .02, 1), (.02, .02, .15, .15, 0), (.15, .15, .98, .8, 1), (.98, .8, 1.5, .9, 0)],
                rear=1.5, reartop=.9, inset=0., tall=False)
    base.update(k)
    return base


def bays(count, end):
    out, z = [], -1.
    for i in range(count):
        c = -.32 + 1.237 * i
        a, b = c - .54, c + .54
        if a > z:
            out.append((z, z, a, a, 0))
        out.append((max(a, z), max(a, z), b, b, 1))
        z = b
    out.append((z, z, end, end, 0))
    return out


CABS = {
    'sedan': cab(),
    'pickup': cab(sides=[(-1, -.56, .38, .38, 1), (.38, .38, .52, .52, 0)], rear=.52, reartop=.52, inset=.2),
    'bus': cab(w=1.2, top=1.18, belt=-.57, roof=.78, head=.57, floor=-1.4, front=-1.02, brow=-.98, sides=bays(9, 10.45), rear=10.45, reartop=10.45, inset=.25, tall=True),
    'fire': cab(w=1.2, top=1.18, belt=-.56, roof=.84, head=.58, floor=-1.3, front=-1.02, brow=-.98, sides=bays(2, 1.6), rear=1.6, reartop=1.6, inset=.3, tall=True),
}


def dial(model, fixed, x, y, z, tilt, r, uv, needle):
    """A dial in a bright ring; its needle is a part of its own."""
    R = turn(tilt)
    at = lambda *q: np.array([x, y, z]) + R @ np.array(q)
    a = 2 * pi * np.arange(33) / 32
    u0, v0, u1, v1 = uv
    rim = np.array([at(r * np.cos(k), r * np.sin(k), 0) for k in a])
    tuv = np.stack([u0 + (u1 - u0) * (.5 + .5 * np.cos(a)), v0 + (v1 - v0) * (.5 + .5 * np.sin(a))], 1)
    mid = np.broadcast_to(at(0, 0, 0), (32, 3))
    muv = np.broadcast_to([(u0 + u1) / 2, (v0 + v1) / 2], (32, 2))
    fixed.tris(np.stack([mid, rim[:-1], rim[1:]], 1), np.broadcast_to(R @ [0, 0, 1.], (32, 3, 3)), SCREEN, 1., np.stack([muv, tuv[:-1], tuv[1:]], 1))
    fixed.lathe([TRIM, CHROME, CHROME, GLOSS], [(-.004, r * 1.10), (.010, r * 1.08), (.014, r * 1.03), (.010, r * .985), (0, r * .975)], (x, y, z), R @ [0, 0, 1.], 32)
    n = model.part(needle, mirror=False, kind='moving', err=(0, 0, 0), far=0, at=[[float(k) for k in at(0, 0, .004)]], tilt=tilt)
    n.plate(RED, [(-r * .16, -.0035), (r * .82, -.0012), (r * .82, .0012), (-r * .16, .0035)], .0015, (0, 0, .002), r=.0002)
    n.lathe([GLOSS, GLOSS], [(0, r * .13), (.008, r * .11), (.009, 0)], (0, 0, 0), (0, 0, 1), 16)


def steering(model, at, r, tilt, big=False):
    """A stitched rim, three spokes and a padded boss with its switches."""
    s = model.part('steer', mirror=False, kind='moving', err=(.0004, .002, .01), far=0, at=[[float(k) for k in at]], tilt=tilt)
    a = 2 * pi * np.arange(48) / 48
    grip = .0150 + .0026 * (bump(np.cos(a) - .82, .22) * (np.sin(a) > 0) + bump(np.cos(a) + .82, .22) * (np.sin(a) > 0))
    s.tube(PANEL, np.stack([r * np.cos(a), r * np.sin(a), 0 * a], 1), grip, 12, closed=True)
    # The seam where the wrap is sewn, on the inside of the rim.
    for k in range(72):
        b = 2 * pi * k / 72
        s.box(VINYL, ((r - .0158) * np.cos(b), (r - .0158) * np.sin(b), .004), (.0022, .0075, .0016), .0005, turn(0, 0, b))
    dish = -.030
    for b, w in ((0, .030), (pi, .030), (-pi / 2, .036)):
        c, d = np.array([np.cos(b), np.sin(b), 0]), np.array([-np.sin(b), np.cos(b), 0])
        t = np.linspace(.05, r - .008, 6)
        rows = []
        for o, up in ((-1, -.010), (-.86, .004), (0, .008), (.86, .004), (1, -.010)):
            rows.append([c * q + d * o * w * (1 - .35 * (q / r)) + [0, 0, up + dish * (1 - (q / r) ** 3)] for q in t])
        s.grid(np.array(rows), TRIM)
        if abs(b) != pi / 2:
            q = c * r * .60 + [0, 0, dish * .78 + .010]
            s.box(GLOSS, q, (.055, .036, .006), .003)
            for m in (-1, 1):
                s.box(PANEL, q + [m * .013, 0, .004], (.020, .026, .004), .0015)
        else:
            s.box(ALLOY, c * r * .62 + [0, 0, dish * .7 + .012], (.040, .010, .004), .0015)
    boss = lambda x, y, z: smax(np.sqrt(x * x + (y + .004) ** 2 * 1.35 + 1e-9) - .066, np.abs(z - dish - .010 + 2.2 * (x * x + y * y)) - .020, .022)
    m = surface(boss, (-.09, -.09, dish - .03), (.09, .09, dish + .05), .006, half=False)
    m.seam(lambda x, y, z: np.hypot(x, y + .004) - .050, .010)
    s.mesh(m, PANEL)
    s.lathe([ALLOY, GLOSS, GLOSS], [(0, .014), (.002, .012), (.001, 0)], (0, -.003, dish + .028), (0, 0, 1), 20)


def vent(p, at, w, h, tilt=-.35):
    R = turn(tilt)
    c = np.asarray(at, float)
    p.box(GLOSS, c, (w + .016, h + .016, .02), .006, R)
    p.box(UNDER, c + R @ [0, 0, .009], (w, h, .004), .001, R)
    for k in range(4):
        y = h * (k / 3 - .5) * .78
        p.box(TRIM, c + R @ [0, y, .011], (w - .004, .0045, .014), .0015, R @ turn(.5))
    p.box(CHROME, c + R @ [0, 0, .019], (.012, .012, .008), .003, R)


def dash(model, c):
    """The dash itself: a padded top rolling into a shaped face."""
    w, belt, front = c['w'], c['belt'], c['front']
    tall = c['tall']
    low = belt - .012 if not tall else -.385

    def f(x, y, z):
        a = np.abs(x)
        crown = low - .10 * np.maximum(z + .86, 0) ** 1.4 * 3 - .010 * (a / w) ** 2
        lip = -.655 + .10 * np.maximum(-.47 - y, 0) - .05 * bump(a - w, .25)
        face = z - (lip - .055 * step(-.53, -.60, y))
        pad = smax((y - crown) * .95, face * .97, .075)
        # A sculpted ledge across the passenger side.
        pad = smax(pad, -(np.hypot((y + .505) / .7, (z + .645)) - .028) * .8, .02) if not tall else pad
        cowl = smax(smax(a - .232 + .20 * np.maximum(y + .36, 0), y + .252 + 1.1 * x * x + .22 * np.maximum(-.70 - z, 0), .07), np.maximum(z + .655 - .35 * (y + .36), -.98 - z), .025)
        g = smin(pad, cowl, .045)
        stack = smax(smax(np.abs(a - .415) - .150, y + .372, .05), z + .640 - .22 * (y + .40), .04)
        g = smin(g, smax(stack, -.95 - z, .02), .035)
        hollow = smax(smax(a - .208, np.abs(y + .362) - .092 + .9 * x * x, .03), -.772 - .10 * (y + .35) - z, .015)
        g = smax(g, -hollow, .010)
        return smax(smax(g, a - w + .004, .03), np.maximum(-.80 - y, front + .015 - z), .01)
    m = surface(f, (-w - .01, -.81, front), (w + .01, -.20, -.52), .0115 if tall else .0095, half=False)
    # Pad seams: the airbag lid, the glovebox and the split below the top.
    glove = poly(rounded([(.52, -.70), (.82, -.70), (.82, -.545), (.52, -.545)], .02))
    m.seam(lambda x, y, z: np.where((z > -.75) & (x > .4), glove(x, y), 1.), .010)
    lid = poly(rounded([(.50, -.98), (.80, -.98), (.80, -.78), (.50, -.78)], .02))
    m.seam(lambda x, y, z: np.where((y > low - .06) & (x > .3), lid(x, z), 1.), .010)
    trim = lambda x, y, z: np.where((z > -.80) & (np.abs(x) > .235), np.abs(y + .452 + .0 * x) - .011, 1.)
    m.cut(trim)
    m.paint(np.full(len(m.t), True), PANEL)
    m.paint(m.at(trim) < 0, c.get('strip', ALLOY))
    d = model.part('dash', mirror=False, err=(.0009, .004, .014), lift=.02)
    d.mesh(m)
    return f


def cabin(name, c):
    model = Model(name)
    w, top, belt, roof, head, floor, front, brow = (c[k] for k in ('w', 'top', 'belt', 'roof', 'head', 'floor', 'front', 'brow'))
    tall = c['tall']
    f = dash(model, c)
    d = model.part('fine', mirror=False, err=(.0005, .003, .01), lift=.015)
    face = lambda x, y: on(lambda a, b, q: -f(a, b, -q), x=x, y=y, z=None, side=1)

    def surf(x, y):
        """The dash face in front of the driver at (x, y)."""
        zs = np.linspace(-.52, -.90, 300)
        v = f(np.full(300, x), np.full(300, y), zs)
        k = int(np.argmax(v < 0))
        return np.array([x, y, zs[k]])
    del face
    # Dials, the little screen between them, warning lamps.
    for x, uv, n in ((-.107, SPEED, 'needle-speed'), (.107, HULL, 'needle-hull')):
        dial(model, d, x, -.364, -.760, -.22, .076, uv, n)
    R = turn(-.22)
    d.decal(SCREEN, [np.array([0, -.380, -.7585]) + R @ np.array(q) for q in ((-.026, -.020, 0), (.026, -.020, 0), (.026, .020, 0), (-.026, .020, 0))], LITTLE)
    steering(model, (0, -.408 if not tall else -.414, -.54), .212 if tall else .207, -.62 if tall else -.32)
    d.tube(TRIM, [(0, -.45, -.575), (0, -.52, -.70)], [.040, .055], 14)
    for s in (-1, 1):
        d.tube(TRIM, [(s * .03, -.432, -.60), (s * .125, -.414 + .012 * s, -.612), (s * .150, -.410 + .012 * s, -.612)], [.008, .0075, .010], 8)
    # Centre stack: vents, a dark screen, knobs, switches.
    if tall:
        slab = np.array([.435, -.312, -.735])
    else:
        slab = np.array([.415, -.334, -.728])
    R = turn(-.30)
    d.box(GLOSS, slab, (.232, .136, .014), .006, R)
    cell_ = CHART
    d.decal(SCREEN, [slab + R @ np.array(q) for q in ((-.106, -.060, .0076), (.106, -.060, .0076), (.106, .060, .0076), (-.106, .060, .0076))], cell_)
    for x in (.355, .475):
        p = surf(x, -.425)
        vent(d, p + [0, 0, .004], .092, .034)
    for k, x in enumerate((.345, .415, .485)):
        p = surf(x, -.492)
        d.lathe([CHROME, TRIM, TRIM, PANEL], [(0, .026), (.006, .025), (.026, .020), (.029, .017), (.029, 0)], p, (0, .30, 1), 22)
        d.box(LINER, p + [0, .019, .024], (.002, .010, .004), .0005)
    for k in range(6):
        p = surf(.315 + .040 * k, -.545)
        d.box(GLOSS if k != 2 else RED, p + [0, 0, .003], (.033, .020, .010), .003)
    for x in ((-.66, .70) if not tall else (-.92, .92)):
        vent(d, surf(x, -.425) + [0, 0, .004], .10, .042)
    p = surf(-.33, -.455)
    d.lathe([CHROME, TRIM, TRIM], [(0, .022), (.012, .020), (.014, 0)], p, (0, .2, 1), 18)
    d.tube(TRIM, [(.20, -.50, -.60), (.20, -.50, -.585)], .012, 8)

    # Glass: a bowed windscreen, side panes and the back light.
    glass = model.part('glass', kind='glass', mirror=False, err=(0, 0, 0))
    bow = .05 if not tall else .03
    rows = []
    for v in np.linspace(0, 1, 7):
        half = w + (top - w) * v
        rows.append([(half * u, belt + (roof - belt) * v, front + (brow - front) * v - bow * (1 - u * u)) for u in np.linspace(-1, 1, 11)])
    glass.grid(np.array(rows), GLASS, uv=True, flip=True)
    at = lambda s, y, zb, zt: np.array([s * (w + (top - w) * (y - belt) / (roof - belt)), y, zb + (zt - zb) * min(1, (y - belt) / (head - belt))])
    shell = model.part('shell', mirror=False, err=(.001, .006, .02), lift=.03)
    for s in (-1, 1):
        for b0, t0, b1, t1, clear in c['sides']:
            q = np.array([[at(s, belt, b0, t0), at(s, belt, b1, t1)], [at(s, head, b0, t0), at(s, head, b1, t1)]])
            if clear:
                glass.grid(q, GLASS, uv=True, flip=s > 0)
                # A rubber channel round each pane.
                edge = np.array([q[0, 0], q[0, 1], q[1, 1], q[1, 0]]) - [s * .006, 0, 0]
                shell.tube(RUBBER, edge, .008, 5, closed=True)
            else:
                inner = q - [s * .035, 0, 0]
                shell.grid(inner, LINER, flip=s > 0)
                for e in (0, 1):
                    shell.grid(np.array([q[:, e], inner[:, e]]), LINER, flip=(s > 0) == (e > 0))
        # Door trim: a padded top, an armrest with its switches, a pocket.
        z0, z1 = front + .02, min(c['rear'], 1.6 if not tall else c['rear'])
        prof = [(belt, w), (belt - .004, w - .030), (belt - .030, w - .045), (belt - .10, w - .035), (belt - .19, w - .045), (belt - .215, w - .105), (belt - .235, w - .115), (belt - .262, w - .100), (belt - .30, w - .035), (floor + .12, w - .025), (floor, w - .02)]
        prof = smooth(prof, 3)
        zs = np.linspace(z0, z1, 6)
        shell.grid(np.array([[(s * x, y, z) for z in zs] for y, x in prof]), PANEL, flip=s > 0)
        if not tall:
            shell.box(GLOSS, (s * (w - .092), belt - .213, -.45), (.05, .010, .20), .004)
            for k in range(3):
                shell.box(TRIM, (s * (w - .092), belt - .206, -.51 + .055 * k), (.026, .008, .034), .003)
            shell.tube(CHROME, smooth([(s * (w - .042), belt - .10, -.72), (s * (w - .062), belt - .105, -.70), (s * (w - .062), belt - .112, -.62), (s * (w - .042), belt - .115, -.60)], 3), .006, 6)
            shell.lathe(TRIM, [(0, .075), (.004, .072), (.003, 0)], (s * (w - .034), belt - .48, -.62), (-s, 0, 0), 20)
        # Front pillar: a trimmed post in line with the edge of the screen.
        a, b = np.array([s * w, belt, front]), np.array([s * top, roof + .03, brow])
        out = (b - a) / np.linalg.norm(b - a)
        side = np.array([s, 0, 0]) - out * out[0] * s
        side /= np.linalg.norm(side)
        deep = np.cross(out, side)
        ring = []
        for t in np.linspace(-.05, 1.05, 8):
            m = a + (b - a) * t
            half, thick = (.026 + .020 * (1 - t), .036) if not tall else (.036, .040)
            ring.append([m + side * half * np.sign(np.cos(k)) * abs(np.cos(k)) ** .6 + deep * thick * np.sign(np.sin(k)) * abs(np.sin(k)) ** .6 for k in np.linspace(0, 2 * pi, 14, endpoint=False)])
        shell.grid(np.array(ring), LINER if not tall else PANEL, closed=True, flip=s < 0)
        # The mirror outside.
        mz, mx = front + .24, s * (w + .17)
        h = .13 if not tall else .30
        shell.box(TRIM, (mx, belt + .08 + (h - .13) / 2, mz), (.215, h, .085), .030)
        shell.box(CHROME, (mx, belt + .08 + (h - .13) / 2, mz + .043), (.185, h - .03, .003), .001)
        shell.tube(TRIM, [(s * w, belt + .03, mz), (mx, belt + .07, mz)], .018, 8)

    # Headlining, header, visors, lamp, rear wall and floor.
    zr = c['reartop']
    P = [[(top * u, roof - .012 * u * u, z) for u in np.linspace(-1, 1, 7)] for z in np.linspace(brow, zr, 6)]
    shell.grid(np.array(P), LINER)
    shell.tube(LINER, [(-top, roof - .012, brow - .010), (0, roof - .004, brow - .010 - bow), (top, roof - .012, brow - .010)], .032, 10)
    y = roof - .058 if not tall else roof - .075
    for x in ((-.05, .40) if not tall else (-.45, .45)):
        if tall:
            shell.box(PANEL, (x, y, brow + .11), (.62, .012, .20), .005, turn(.10))
        else:
            shell.box(LINER, (x - .12 if x < 0 else x + .02, roof - .038, brow + .085), (.36, .014, .15), .006, turn(.10))
    shell.box(PANEL, (.0, roof - .020, brow + .32), (.16, .025, .11), .010)
    shell.box(CLEAR, (.0, roof - .034, brow + .32), (.10, .006, .06), .002)
    shell.quads([[-w, floor, front]], [[w, floor, front]], [[w, floor, c['rear']]], [[-w, floor, c['rear']]], UNDER, n=[0, 1, 0])
    zb = c['rear']
    k = c['inset']
    lean = lambda x, yy: np.array([x * (w + (top - w) * (yy - belt) / (roof - belt)), yy, zb + (zr - zb) * (yy - belt) / (roof - belt)])
    gt = head if zb == zr else roof
    pane = np.array([[lean(u * (1 - k), v) for u in np.linspace(-1, 1, 5)] for v in (belt, gt)])
    glass.grid(pane, GLASS, uv=True)
    for s in (-1, 1):
        if k:
            shell.grid(np.array([[lean(s * (1 - k), v), lean(s, v)] for v in (belt, gt)]), LINER, flip=s < 0)
    if gt < roof:
        shell.grid(np.array([[lean(u, v) for u in (-1, 0, 1)] for v in (gt, roof)]), LINER, flip=False)
    shell.quads([[-w, floor, zb]], [[w, floor, zb]], [[w, belt, zb]], [[-w, belt, zb]], PANEL, n=[0, 0, -1])
    # Seats at the driver's own place and beside.
    cushion(shell, 0, .10, .27, -.84)
    squab(shell, 0, .34, .27, .62, -.80, rest=False)
    if not tall:
        cushion(shell, .62, .08, .20, -.84)
        squab(shell, .62, .32, .20, .64, -.82)
        shell.box(PANEL, (.335, -.78, -.10), (.13, .16, .66), .03)
        shell.tube(CHROME, [(.335, -.70, -.33), (.335, -.60, -.36)], .009, 8)
        shell.box(TRIM, (.335, -.575, -.365), (.05, .075, .05), .018)
        # The mirror on the screen.
        shell.tube(TRIM, [(.364, .425, -.70), (.364, .33, -.745)], .008, 6)
        q = lambda x, y, z: smax(smax(np.abs(x - .364) - .118 + 1.5 * (y - .298) ** 2, np.abs(y - .298) - .034, .03), np.abs(z + .752) - .016, .014)
        m = surface(q, (.23, .25, -.79), (.50, .35, -.71), .006, half=False)
        shell.mesh(m, TRIM)
        shell.plate(CHROME, rounded([(-.108, -.026), (.108, -.026), (.108, .026), (-.108, .026)], .015), .002, (.364, .298, -.7345), r=.001)
    return model, d, shell, glass, surf


def bonnet(model, source, hinge, tip, span, nose_z, edge):
    """The painted bonnet ahead, taken from the real body and brought up to
    the height it has always shown at."""
    h = model.part('hood', mirror=True, err=(.0008, .004, .014), lift=.05)
    zs = np.linspace(-1.075, nose_z, 30)
    real = lambda x, z: source.bonnet(np.asarray(x, float), np.asarray(z, float))
    y0, y1 = float(real(0, -1.075)), float(real(0, nose_z))
    k = (hinge - tip) / (y0 - y1)
    xs = np.concatenate([np.linspace(0, 1, 22), [1.03, 1.06]])
    P, S = [], []
    for z in zs:
        half = float(span(z))
        row, sr = [], []
        for u in xs:
            y = hinge + (float(real(u * half, z)) - y0) * k - (max(u - 1, 0) * half * 1.4)
            row.append((u * half, y, z))
            sr.append(min(1., abs(u * half - edge(z)) / .014))
        P.append(row)
        S.append(sr)
    h.grid(np.array(P), PAINT, s=np.array(S))


def wipers(p, y, z, runs):
    for x0, x1 in runs:
        P = [(x, y + .018 + .012 * np.sin(pi * t), z - .035 * (1 - (x / .9) ** 2)) for t, x in zip(np.linspace(0, 1, 7), np.linspace(x0, x1, 7))]
        p.tube(TRIM, P, .006, 5)
        p.tube(TRIM, [(x0 + .10, y - .03, z - .02), P[3]], [.011, .006], 6)


def car():
    c = CABS['sedan']
    model, d, shell, glass, surf = cabin('sedan-cab', c)
    bonnet(model, sedan, -.378, -.515, lambda z: .84 + .02 * np.sin(z), -2.12, lambda z: .765 + .03 * step(-2., -1.1, z))
    wipers(shell, -.372, -1.075, ((-.62, .02), (.04, .62)))
    cushion(shell, 0, 1.02, .70, -.84)
    squab(shell, 0, 1.16, .70, .56, -.80)
    shell.grid(np.array([[(x, belt_, z) for x in (-.84, 0, .84)] for z, belt_ in ((1.22, -.37), (1.52, -.365))]), PANEL, flip=True)
    P = [[(x, -.372 - .03 * (x / .85) ** 2 - .05 * t * t, 1.5 + .6 * t) for x in np.linspace(-.85, .85, 9)] for t in np.linspace(0, 1, 5)]
    shell.grid(np.array(P), PAINT, flip=True)
    return model


def patrol():
    """Added to the sedan's cabin: radio, terminal, light switches, cage."""
    model = Model('police-cab')
    d = model.part('gear', mirror=False, err=(.0006, .003, .01), lift=.02)
    R = turn(-.34, -.22)
    p = np.array([.640, -.318, -.660])
    d.box(TRIM, p, (.250, .165, .018), .008, R)
    d.decal(SCREEN, [p + R @ np.array(q) for q in ((-.108, -.055, .0098), (.108, -.055, .0098), (.108, .066, .0098), (-.108, .066, .0098))], RADIO)
    d.box(TRIM, p + [.0, -.100, .060], (.250, .012, .150), .004, turn(.12, -.22))
    for i in range(4):
        d.box(PANEL, p + turn(.12, -.22) @ np.array([0, .008, -.045 + .028 * i]) + [.0, -.100, .060], (.225, .006, .022), .002, turn(.12, -.22))
    d.tube(STEEL, [p + [0, -.10, .02], (.64, -.72, -.60)], .014, 8)
    b = np.array([.335, -.600, -.50])
    d.box(PANEL, b, (.17, .13, .22), .012)
    d.box(GLOSS, b + [0, .055, .055], (.155, .012, .10), .004, turn(.5))
    for i in range(5):
        d.box((RED, BLUE_LIGHT, YELLOW, PANEL, PANEL)[i], b + [-.056 + .028 * i, .068, .05], (.020, .012, .026), .004, turn(.5))
    d.box(TRIM, (.245, -.470, -.600), (.045, .080, .030), .012)
    d.tube(TRIM, [(.245 + .012 * np.cos(t), -.515 - .004 * t, -.590 + .012 * np.sin(t)) for t in np.linspace(0, 9 * pi, 60)], .003, 4)
    for i in range(-6, 7):
        d.tube(STEEL, [(i * .125, -.52, .56), (i * .105, .47, .56)], .005, 5)
    for y in (-.5, -.05, .45):
        x = .83 - .16 * (y + .36)
        d.tube(STEEL, [(-x, y, .56), (x, y, .56)], .011, 6)
    return model


def truck():
    c = dict(CABS['pickup'], strip=WALNUT)
    model, d, shell, glass, surf = cabin('pickup-cab', c)
    bonnet(model, pickup, -.378, -.505, lambda z: .86, -2.66, lambda z: .80)
    wipers(shell, -.372, -1.075, ((-.62, .02), (.04, .62)))
    # A grab bar over the glovebox, a hanging tag, the bed behind.
    d.tube(TRIM, smooth([(.60, -.40, -.655), (.62, -.385, -.630), (.78, -.385, -.630), (.80, -.40, -.655)], 4), .011, 8)
    d.tube(LINER, [(.364, .262, -.745), (.364, .200, -.745)], .0012, 3)
    d.plate(YELLOW, rounded([(-.022, -.03), (.022, -.03), (.022, .03), (-.022, .03)], .008), .003, (.364, .170, -.743), u=turn(0, .5) @ [1, 0, 0], r=.0008, back=True)
    for s in (-1, 1):
        shell.box(PAINT, (s * .845, -.42, 1.64), (.10, .11, 2.1), .02)
    shell.quads([[-.85, -.95, .58]], [[.85, -.95, .58]], [[.85, -.95, 2.7]], [[-.85, -.95, 2.7]], TRIM, n=[0, 1, 0])
    shell.box(PAINT, (0, -.66, 2.68), (1.7, .58, .06), .015)
    shell.quads([[-.85, -.95, .56]], [[.85, -.95, .56]], [[.85, -.38, .56]], [[-.85, -.38, .56]], PAINT, n=[0, 0, 1])
    return model


def coach():
    model, d, shell, glass, surf = cabin('bus-cab', CABS['bus'])
    # Rocker rows, door lever, parking brake, fare box and the PA handset.
    for r in range(2):
        for k in range(7):
            p = surf(-.80 + .062 * k, -.485 - .062 * r)
            d.box(GLOSS, p + [0, 0, .003], (.048, .046, .010), .003)
            d.box((TRIM, TRIM, RED, TRIM, YELLOW, TRIM, TRIM)[(k + 3 * r) % 7], p + [0, .006, .010], (.034, .024, .008), .003, turn(-.2))
    d.tube(CHROME, [(-.98, -.40, -.62), (-.98, -.30, -.60)], .009, 8)
    d.lathe(RED, [(-.022, 0), (-.016, .018), (.010, .020), (.022, .010), (.024, 0)], (-.98, -.285, -.597), (0, 1, .2), 14)
    p = surf(.22, -.52)
    d.lathe([CHROME, YELLOW, YELLOW], [(0, .010), (.02, .026), (.034, .022), (.036, 0)], p, (0, .2, 1), 16)
    box = np.array([1.00, -.62, -.40])
    d.box(SILVER, box, (.26, .72, .26), .02)
    d.box(GLOSS, box + [0, .362, 0], (.20, .012, .20), .005)
    d.decal(SCREEN, [box + q for q in (np.array([-.131, .18, -.09]), np.array([-.131, .18, .09]), np.array([-.131, .29, .09]), np.array([-.131, .29, -.09]))], LITTLE)
    d.tube(TRIM, [(.62, .57, -.84), (.62, .50, -.84)], .010, 6)
    d.box(TRIM, (.62, .44, -.84), (.05, .13, .045), .015)
    wipers(shell, -.372, -1.10, ((-.95, -.12), (.10, .93)))
    s = model.part('saloon', mirror=False, err=(.004, .012, .03), lift=.05)
    fl = -1.4
    for i in range(11):
        z = 1.25 + i * .8
        for sx in (-1, 1):
            for x in (.90, .44):
                s.box(ACCENT, (sx * x, fl + .46, z), (.42, .09, .42), .03)
                s.box(ACCENT, (sx * x, fl + .80, z + .21), (.42, .62, .07), .03, turn(-.10))
            s.box(STEEL, (sx * .67, fl + .22, z), (.6, .42, .05), .01)
            if i % 3 == 1:
                s.tube(YELLOW, [(sx * .22, fl, z + .4), (sx * .22, .77, z + .4)], .018, 6)
    for sx in (-1, 1):
        s.tube(YELLOW, [(sx * .45, .70, 1.), (sx * .45, .70, 10.1)], .015, 6)
    s.box(PANEL, (-.72, -.62, .72), (.95, 1.5, .03), .01)
    s.tube(YELLOW, [(-.24, fl, .72), (-.24, .77, .72)], .018, 6)
    return model


def engine():
    model, d, shell, glass, surf = cabin('fire-cab', CABS['fire'])
    # The officer's console: guarded rockers, a siren box, a corded handset.
    con = np.array([.76, -.372, -.700])
    R = turn(.30)
    d.box(TRIM, con, (.34, .05, .20), .012, R)
    for k in range(5):
        p = con + R @ np.array([-.128 + .064 * k, .028, .035])
        d.box(GLOSS, p, (.050, .012, .062), .004, R)
        d.box(RED if k == 0 else YELLOW, p + R @ np.array([0, .010, 0]), (.034, .014, .040), .005, R @ turn(.18))
    d.box(GLOSS, con + R @ np.array([0, .028, -.050]), (.30, .010, .060), .004, R)
    q = con + R @ np.array([0, .034, -.050])
    d.decal(SCREEN, [q + R @ np.array(k) for k in ((-.10, 0, .024), (.10, 0, .024), (.10, 0, -.024), (-.10, 0, -.024))], RADIO)
    d.box(TRIM, (.235, -.440, -.605), (.045, .085, .030), .012)
    d.tube(TRIM, [(.235 + .012 * np.cos(t), -.485 - .004 * t, -.595 + .012 * np.sin(t)) for t in np.linspace(0, 9 * pi, 60)], .003, 4)
    for k in range(6):
        p = surf(-.72 + .062 * k, -.500)
        d.box(GLOSS, p + [0, 0, .003], (.048, .046, .010), .003)
        d.box(RED if k in (1, 2) else TRIM, p + [0, .006, .010], (.034, .024, .008), .003, turn(-.2))
    # Air horn cord, headset on its hook, map lamp on a stalk.
    d.tube(CHROME, [(-.36, roof_ - .03, -.72) for roof_ in (.84, .70)], .004, 5)
    d.lathe(RED, [(-.02, 0), (-.012, .014), (.012, .014), (.02, 0)], (-.36, .655, -.72), (0, 1, 0), 12)
    d.tube(TRIM, smooth([(1.10, -.40, -.80), (1.08, -.22, -.80), (1.0, -.14, -.78)], 5), .006, 6)
    d.lathe([TRIM, TRIM, CLEAR], [(-.03, .014), (.0, .022), (.012, .022), (.010, 0)], (.985, -.150, -.775), (-.5, -1, .2), 12)
    wipers(shell, -.372, -1.10, ((-.95, -.12), (.10, .93)))
    h = model.part('hood', mirror=False, err=(.001, .005, .02))
    h.box(CHECKER, (0, -.56, -1.34), (2.3, .02, .34), .006)
    s = model.part('crew', mirror=False, err=(.003, .01, .03), lift=.05)
    s.box(PANEL, (.62, -.72, -.10), (.44, .50, .80), .05)
    cushion(s, .92, .10, .22, -.84)
    squab(s, .92, .34, .22, .70, -.80)
    for x in (-.8, -.27, .27, .8):
        cushion(s, x, 1.18, .24, -.84)
        squab(s, x, 1.34, .24, .72, -.80)
    return model


def bike_view(make, name, drop=(0, -1.378, -.226)):
    """A cycle as its rider sees it: the same machine, bars near the chest."""
    model = make().fixed(drop)
    model.name = name
    return model


def cart_view():
    model = small.cart(ROOF=1.99, HELM=0.).fixed((0, -1.415, -.15))
    model.name = 'cart-cab'
    return model


def boat_view():
    model = small.pontoon(HELM=0., AHEAD=.50, TALL=1.17).fixed((0, -1.46, 0))
    model.name = 'pontoon-cab'
    return model


def paddle_view():
    model = small.kayak(stowed=False).fixed((0, -.90, -.10))
    model.name = 'kayak-cab'
    p = model.part('paddle', mirror=False, err=(.0006, .004, .012))
    a, b = np.array([-.86, -.215, -.67]), np.array([.82, -.375, -.67])
    p.tube(GLOSS, [a, b], .0145, 10)
    for t in (.36, .64):
        c = a + (b - a) * t
        p.tube(RUBBER, [c - (b - a) * .045, c + (b - a) * .045], .0175, 10)
    for e, s in ((a, -1), (b, 1)):
        blade = lambda x, y, z, e=e, s=s: smax(((x - e[0] - s * .20) / .23) ** 2 * .085 + ((z - e[2]) / .085) ** 2 * .085 - .085, np.abs(y - e[1] + .095 * (x - e[0]) - .3 * (z - e[2]) ** 2) - .007, .01)
        lo, hi = sorted((e[0], e[0] + s * .45))
        p.mesh(surface(blade, (lo - .02, e[1] - .10, e[2] - .11), (hi + .02, e[1] + .10, e[2] + .11), .009, half=False), YELLOW)
    return model


VIEWS = dict(sedan=car, police=patrol, pickup=truck, bus=coach, fire=engine, bike=lambda: bike_view(small.bike, 'bike-cab'),
             scooter=lambda: bike_view(small.scooter, 'scooter-cab'), pedicab=lambda: bike_view(small.pedicab, 'pedicab-cab'),
             cart=cart_view, kayak=paddle_view, pontoon=boat_view)

if __name__ == '__main__':
    for k in sys.argv[2:] or VIEWS:
        VIEWS[k]().save(sys.argv[1])
