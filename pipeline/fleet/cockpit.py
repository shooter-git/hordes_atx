"""The views from the driver's seat. The eye is the origin, looking toward -z,
and each opening keeps the size it has always had, so no more of the road is
hidden than before. Needles and steering wheels are parts of their own: the
game turns them about their pivots.

The driver sits on the left, straight behind the wheel. Everything on the dash
is laid out from there; the shell around it is laid out from the car's centre
line and moved over by `off` at the end (see `berth`)."""
import sys

import pickup
import sedan
import small
from common import *


def cab(**k):
    base = dict(w=.873, top=.704, belt=-.36, roof=.5, head=.5, floor=-1.1, front=-1.04, brow=-.60,
                sides=[(-1, -.56, .02, .02, 1), (.02, .02, .15, .15, 0), (.15, .15, .98, .8, 1), (.98, .8, 1.5, .9, 0)],
                rear=1.5, reartop=.9, inset=0., tall=False, off=.37, style='car')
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
    'pickup': cab(sides=[(-1, -.56, .38, .38, 1), (.38, .38, .52, .52, 0)], rear=.52, reartop=.52, inset=.2, off=.42),
    'bus': cab(w=1.2, top=1.18, belt=-.57, roof=.78, head=.57, floor=-1.4, front=-1.02, brow=-.98, sides=bays(9, 10.45), rear=10.45, reartop=10.45, inset=.25, tall=True, off=.55, style='bus'),
    'fire': cab(w=1.2, top=1.18, belt=-.56, roof=.84, head=.58, floor=-1.3, front=-1.02, brow=-.98, sides=bays(2, 1.6), rear=1.6, reartop=1.6, inset=.3, tall=True, off=.55, style='engine'),
    'tesla': cab(style='bare', skylight=True),
    'cybercab': cab(style='bare', w=.85, top=.62, sides=[(-1, -.56, .45, .40, 1), (.45, .40, .55, .50, 0), (.55, .50, 1.10, .80, 1), (1.10, .80, 1.45, .92, 0)], rear=1.45, reartop=.92, blind=True),
    'waymo': cab(style='ride'),
    'trooper': cab(w=1.0, top=.84, sides=[(-1, -.56, .06, .06, 1), (.06, .06, .18, .18, 0), (.18, .18, 1.20, 1.20, 1), (1.20, 1.20, 1.32, 1.32, 0), (1.32, 1.32, 2.45, 2.40, 1), (2.45, 2.40, 2.70, 2.62, 0)], rear=2.70, reartop=2.62, off=.44),
}


def berth(model, off):
    """Move what was laid out about the car's centre line to its place
    beside a driver sitting off that line."""
    for p in model.parts:
        if getattr(p, 'centred', False):
            for row in p.rows:
                row[..., 0] += off
    return model


def centred(model, name, **k):
    p = model.part(name, mirror=False, **k)
    p.centred = True
    return p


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


def steering(model, at, r, tilt, plain=False):
    """A stitched rim, three spokes and a padded boss with its switches."""
    s = model.part('steer', mirror=False, kind='moving', err=(.0002, .002, .01), far=0, at=[[float(k) for k in at]], tilt=tilt)
    a = 2 * pi * np.arange(48) / 48
    grip = .0150 + .0026 * (bump(np.cos(a) - .82, .22) * (np.sin(a) > 0) + bump(np.cos(a) + .82, .22) * (np.sin(a) > 0))
    s.tube(PANEL, np.stack([r * np.cos(a), r * np.sin(a), 0 * a], 1), grip, 12, closed=True)
    # The seam where the wrap is sewn, on the inside of the rim.
    for k in range(72):
        b = 2 * pi * k / 72
        s.box(VINYL, ((r - .0158) * np.cos(b), (r - .0158) * np.sin(b), .004), (.0022, .0075, .0016), .0005, turn(0, 0, b))
    dish = -.030
    for b, w in ((0, .030), (pi, .030)) + (() if plain else ((-pi / 2, .036),)):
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
    if plain:
        s.decal(DECAL, [(-.017, -.021, dish + .0315), (.017, -.021, dish + .0315), (.017, .013, dish + .0315), (-.017, .013, dish + .0315)], TEE)
    else:
        s.lathe([ALLOY, ALLOY, GLOSS, GLOSS], [(-.004, .017), (.003, .016), (.004, .013), (.003, 0)], (0, -.003, dish + .028), (0, 0, 1), 24)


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
    w, belt, front, off, style = c['w'], c['belt'], c['front'], c['off'], c['style']
    tall = c['tall']
    low = belt - .012 if not tall else -.385
    if style == 'bare':
        low = belt - .030

    def f(x, y, z):
        mid = np.abs(x - off)
        a = np.abs(x)
        crown = low - .30 * np.maximum(z + .86, 0) ** 1.4 - .010 * (mid / w) ** 2
        lip = -.655 + .10 * np.maximum(-.47 - y, 0) - .05 * bump(mid - w, .25)
        if style == 'bus':
            # Wrapped round the driver: the ends come back toward the seat.
            lip = lip - .06 + .16 * step(.20, .52, a) * step(1.2, .6, x)
        elif style == 'engine':
            lip = lip - .045 + .10 * step(.34, .46, x)
        face = z - (lip - .055 * step(-.53, -.60, y))
        pad = smax((y - crown) * .95, face * .97, .075 if style != 'engine' else .035)
        if style in ('car', 'ride', 'bare'):
            # A sculpted ledge along the face.
            pad = smax(pad, -(np.hypot((y + (.505 if style != 'bare' else .475)) / .7, (z + .645)) - .028) * .8, .02)
        g = pad
        if style == 'car':
            cowl = smax(smax(a - .232 + .20 * np.maximum(y + .36, 0), y + .252 + 1.1 * x * x + .22 * np.maximum(-.70 - z, 0), .07), np.maximum(z + .655 - .35 * (y + .36), -.98 - z), .025)
            hollow = smax(smax(a - .208, np.abs(y + .362) - .092 + .9 * x * x, .03), -.772 - .10 * (y + .35) - z, .015)
        elif style == 'bus':
            cowl = smax(smax(a - .345, y + .262 + .25 * x * x + .30 * np.maximum(-.74 - z, 0), .05), np.maximum(z + .668 - .30 * (y + .36), -.98 - z), .025)
            hollow = smax(smax(a - .320, np.abs(y + .370) - .092, .03), -.772 - .10 * (y + .35) - z, .015)
        elif style == 'engine':
            cowl = smax(smax(a - .300, y + .258 + .24 * np.maximum(-.72 - z, 0), .02), np.maximum(z + .668 - .45 * (y + .36), -.98 - z), .014)
            hollow = smax(smax(a - .278, np.abs(y + .368) - .092, .012), -.772 - .10 * (y + .35) - z, .012)
        elif style == 'ride':
            cowl = smax(smax(a - .185, y + .262 + .8 * x * x + .30 * np.maximum(-.70 - z, 0), .05), np.maximum(z + .690 - .35 * (y + .36), -.98 - z), .02)
            hollow = smax(smax(a - .160, np.abs(y + .345) - .060, .02), -.735 - .20 * (y + .35) - z, .012)
        if style != 'bare':
            g = smin(g, cowl, .045)
        if style in ('car', 'ride'):
            stack = smax(smax(np.abs(x - off - .045) - .150, y + .372, .05), z + .640 - .22 * (y + .40), .04)
            g = smin(g, smax(stack, -.95 - z, .02), .035)
        if style != 'bare':
            g = smax(g, -hollow, .010)
        return smax(smax(g, mid - w + .004, .03), np.maximum(-.80 - y, front + .015 - z), .01)
    m = surface(f, (off - w - .01, -.81, front), (off + w + .01, -.20, -.42 if style == 'bus' else -.50), .0115 if tall else .0095, half=False)
    # Pad seams: the glovebox and the airbag lid before the passenger.
    px = 2 * off
    if not tall:
        glove = poly(rounded([(px - .19, -.70), (px + .24, -.70), (px + .24, -.545), (px - .19, -.545)], .02))
        m.seam(lambda x, y, z: np.where((z > -.75) & (x > off + .1), glove(x, y), 1.), .010)
        lid = poly(rounded([(px - .16, -.98), (px + .16, -.98), (px + .16, -.80), (px - .16, -.80)], .02))
        if style != 'bare':
            m.seam(lambda x, y, z: np.where((y > low - .06) & (x > off), lid(x, z), 1.), .010)
    m.mat[:] = PANEL
    gap = .235 if style in ('car', 'ride') else .0
    if style != 'engine':
        wide = .011 if style != 'bare' else .020
        yy = .452 if style != 'bare' else .462
        trim = lambda x, y, z: np.where((z > -.80) & (np.abs(x) >= gap), np.abs(y + yy) - wide, 1.)
        m.cut(trim)
        m.paint(m.at(trim) < 0, c.get('strip', ALLOY))
    d = model.part('dash', mirror=False, err=(.0009, .004, .014), lift=.02)
    d.mesh(m)
    return f


def tablet(p, at, R, w, h, uv, frame_=.008):
    """A flat screen in a thin frame."""
    p.box(GLOSS, at, (w + 2 * frame_, h + 2 * frame_, .014), .006, R)
    p.decal(SCREEN, [at + R @ np.array(q) for q in ((-w / 2, -h / 2, .0076), (w / 2, -h / 2, .0076), (w / 2, h / 2, .0076), (-w / 2, h / 2, .0076))], uv)


def readout(model, at, tilt, size):
    """Where the game writes the speed in figures."""
    model.meta.setdefault('digits', []).append(dict(at=[float(k) for k in at], tilt=tilt, size=size))


def cabin(name, c):
    model = Model(name)
    w, top, belt, roof, head, floor, front, brow = (c[k] for k in ('w', 'top', 'belt', 'roof', 'head', 'floor', 'front', 'brow'))
    tall = c['tall']
    f = dash(model, c)
    d = model.part('fine', mirror=False, err=(.0005, .003, .01), lift=.015)
    style, off = c['style'], c['off']

    def surf(x, y):
        """The dash face in front of the driver at (x, y)."""
        zs = np.linspace(-.42, -.90, 360)
        v = f(np.full(360, x), np.full(360, y), zs)
        k = int(np.argmax(v < 0))
        return np.array([x, y, zs[k]])
    R = turn(-.22)
    if style in ('car', 'bus', 'engine'):
        # Dials, and the little screen between them.
        for x, uv, n in ((-.107, SPEED, 'needle-speed'), (.107, HULL, 'needle-hull')):
            dial(model, d, x, -.364, -.760, -.22, .076, uv, n)
        d.decal(SCREEN, [np.array([0, -.380, -.7585]) + R @ np.array(q) for q in ((-.026, -.020, 0), (.026, -.020, 0), (.026, .020, 0), (-.026, .020, 0))], LITTLE)
    if style in ('bus', 'engine'):
        for x, y in ((-.235, -.345), (.235, -.345), (-.235, -.410), (.235, -.410)):
            a = 2 * pi * np.arange(25) / 24
            u0, v0, u1, v1 = PRESSURE
            q = np.array([[x + .027 * np.cos(k), y + .027 * np.sin(k) * .976, -.757 + .027 * np.sin(k) * -.218] for k in a])
            uv = np.stack([u0 + (u1 - u0) * (.5 + .5 * np.cos(a)), v0 + (v1 - v0) * (.5 + .5 * np.sin(a))], 1)
            c0 = np.broadcast_to([x, y, -.757], (24, 3))
            uc = np.broadcast_to([(u0 + u1) / 2, (v0 + v1) / 2], (24, 2))
            d.tris(np.stack([c0, q[:-1], q[1:]], 1), np.broadcast_to(R @ [0, 0, 1.], (24, 3, 3)), SCREEN, 1., np.stack([uc, uv[:-1], uv[1:]], 1))
            d.lathe([CHROME, GLOSS], [(.004, .030), (.006, .028), (.0, .0265)], (x, y, -.757), R @ [0, 0, 1.], 24)
    if style == 'ride':
        at_ = np.array([0, -.345, -.728])
        d.decal(SCREEN, [at_ + R @ np.array(q) for q in ((-.142, -.045, 0), (.142, -.045, 0), (.142, .045, 0), (-.142, .045, 0))], STATUS)
        readout(model, at_ + R @ np.array([-.085, .004, .002]), -.22, .042)
    tilt = {'bus': -1.02, 'engine': -.80}.get(style, -.32)
    hub = {'bus': (0, -.468, -.50), 'engine': (0, -.452, -.52)}.get(style, (0, -.408, -.54))
    if c.get('steer', True):
        steering(model, hub, {'bus': .235, 'engine': .222}.get(style, .207), tilt, plain=style == 'bare')
        d.tube(TRIM, [np.array(hub) + [0, -.045, -.035], np.array(hub) + [0, -.115, -.16]], [.040, .055], 14)
        for s in (-1, 1):
            d.tube(TRIM, [(s * .03, hub[1] - .024, hub[2] - .06), (s * .125, hub[1] - .006 + .012 * s, hub[2] - .072), (s * .150, hub[1] - .002 + .012 * s, hub[2] - .072)], [.008, .0075, .010], 8)
    if style in ('car', 'ride'):
        # Centre stack: a dark screen, vents, knobs, switches.
        sx = off + .045
        tablet(d, np.array([sx, -.334, -.728]), turn(-.30), .212, .120, CHART if style == 'car' else RIDER)
        for x in (sx - .06, sx + .06):
            vent(d, surf(x, -.425) + [0, 0, .004], .092, .034)
        for x in (sx - .07, sx, sx + .07):
            p = surf(x, -.492)
            d.lathe([CHROME, TRIM, TRIM, PANEL], [(0, .026), (.006, .025), (.026, .020), (.029, .017), (.029, 0)], p, (0, .30, 1), 22)
            d.box(LINER, p + [0, .019, .024], (.002, .010, .004), .0005)
        for k in range(6):
            p = surf(sx - .10 + .040 * k, -.545)
            d.box(GLOSS if k != 2 else RED, p + [0, 0, .003], (.033, .020, .010), .003)
        for x in (off - w + .10, off + w - .14):
            vent(d, surf(x, -.425) + [0, 0, .004], .10, .042)
        p = surf(-.30, -.455)
        d.lathe([CHROME, TRIM, TRIM], [(0, .022), (.012, .020), (.014, 0)], p, (0, .2, 1), 18)
    if style == 'bare':
        # One long slot breathes across the whole dash; one wide screen.
        xs = np.linspace(off - w + .06, off + w - .06, 14)
        run = np.array([surf(x, -.430) + [0, 0, .002] for x in xs])
        d.tube(UNDER, run, .0065, 5)
        q = np.array([off + .062, -.352, -.665])
        tablet(d, q, turn(-.16), .345, .215, MAPSCREEN, .006)
        d.tube(TRIM, [q + [0, -.02, -.01], q + [0, -.06, -.10]], .022, 8)
        T = turn(-.16)
        readout(model, q + T @ np.array([-.1105, .050, .009]), -.16, .058)
        if not c.get('steer', True):
            d.decal(SCREEN, [q + T @ np.array(k) for k in ((-.1720, -.0415, .0088), (-.0490, -.0415, .0088), (-.0490, -.0165, .0088), (-.1720, -.0165, .0088))], HANDS_OFF)

    # Glass: a bowed windscreen, side panes and the back light.
    glass = centred(model, 'glass', kind='glass', err=(0, 0, 0))
    bow = .05 if not tall else .03
    rows = []
    for v in np.linspace(0, 1, 7):
        half = w + (top - w) * v
        rows.append([(half * u, belt + (roof - belt) * v, front + (brow - front) * v - bow * (1 - u * u)) for u in np.linspace(-1, 1, 11)])
    glass.grid(np.array(rows), GLASS, uv=True, flip=True)
    at = lambda s, y, zb, zt: np.array([s * (w + (top - w) * (y - belt) / (roof - belt)), y, zb + (zt - zb) * min(1, (y - belt) / (head - belt))])
    shell = centred(model, 'shell', err=(.001, .006, .02), lift=.03)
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
            half, thick = (.024 + .016 * (1 - t), .034) if not tall else (.032, .038)
            ring.append([m + side * half * np.sign(np.cos(k)) * abs(np.cos(k)) ** .6 + deep * thick * np.sign(np.sin(k)) * abs(np.sin(k)) ** .6 for k in np.linspace(0, 2 * pi, 14, endpoint=False)])
        shell.grid(np.array(ring), LINER if not tall else PANEL, closed=True, flip=s < 0)
        # The mirror outside.
        mz, mx = front + .24, s * (w + .17)
        h = .13 if not tall else .30
        shell.box(TRIM, (mx, belt + .08 + (h - .13) / 2, mz), (.215, h, .085), .014)
        looking(shell, (mx, belt + .08 + (h - .13) / 2, mz + .0438), .172, h - .044, (-off, 0, 0), s * .10)
        shell.tube(TRIM, [(s * w, belt + .03, mz), (mx, belt + .07, mz)], .018, 8)

    # Headlining, header, visors, lamp, rear wall and floor.
    zr = c['reartop']
    sheet_ = lambda x0, x1, za, zb_: np.array([[(x, roof - .012 * (x / top) ** 2, z) for x in np.linspace(x0, x1, 5)] for z in np.linspace(za, zb_, 5)])
    if c.get('skylight'):
        # A roof of glass between two rails and a crossbar.
        for x0, x1, za, zb_ in ((-top, -top + .10, brow, zr), (top - .10, top, brow, zr), (-top + .10, top - .10, brow, brow + .16), (-top + .10, top - .10, .20, .30)):
            shell.grid(sheet_(x0, x1, za, zb_), LINER)
        for za, zb_ in ((brow + .16, .20), (.30, zr)):
            glass.grid(sheet_(-top + .10, top - .10, za, zb_), GLASS, uv=True)
    else:
        shell.grid(sheet_(-top, top, brow, zr), LINER)
    shell.tube(LINER, [(-top, roof - .012, brow - .010), (0, roof - .004, brow - .010 - bow), (top, roof - .012, brow - .010)], .032, 10)
    y = roof - .058 if not tall else roof - .075
    for x in (-off, off):
        if tall:
            shell.box(PANEL, (x, y, brow + .11), (.62, .012, .20), .005, turn(.10))
        else:
            shell.box(LINER, (x, roof - .038, brow + .085), (.36, .014, .15), .006, turn(.10))
    shell.box(PANEL, (.0, roof - .020, brow + .32), (.16, .025, .11), .010)
    shell.box(CLEAR, (.0, roof - .034, brow + .32), (.10, .006, .06), .002)
    shell.quads([[-w, floor, front]], [[w, floor, front]], [[w, floor, c['rear']]], [[-w, floor, c['rear']]], UNDER, n=[0, 1, 0])
    zb = c['rear']
    k = c['inset']
    lean = lambda x, yy: np.array([x * (w + (top - w) * (yy - belt) / (roof - belt)), yy, zb + (zr - zb) * (yy - belt) / (roof - belt)])
    gt = head if zb == zr else roof
    pane = np.array([[lean(u * (1 - k), v) for u in np.linspace(-1, 1, 5)] for v in (belt, gt)])
    if c.get('blind'):
        shell.grid(pane, LINER)
    else:
        glass.grid(pane, GLASS, uv=True)
    for s in (-1, 1):
        if k:
            shell.grid(np.array([[lean(s * (1 - k), v), lean(s, v)] for v in (belt, gt)]), LINER, flip=s < 0)
    if gt < roof:
        shell.grid(np.array([[lean(u, v) for u in (-1, 0, 1)] for v in (gt, roof)]), LINER, flip=False)
    shell.quads([[-w, floor, zb]], [[w, floor, zb]], [[w, belt, zb]], [[-w, belt, zb]], PANEL, n=[0, 0, -1])
    # Seats at the driver's own place and beside.
    mat = c.get('seat', SEAT)
    cushion(shell, -off, .10, .25, -.84, mat)
    squab(shell, -off, .34, .25, .62, -.80, mat, rest=False)
    if not tall:
        cushion(shell, off, .08, .22, -.84, mat)
        squab(shell, off, .32, .22, .64, -.82, mat)
        shell.box(PANEL, (0, -.76, -.10), (.17, .16, .66), .03)
        if style != 'bare':
            shell.tube(CHROME, [(0, -.68, -.33), (0, -.58, -.36)], .009, 8)
            shell.box(TRIM, (0, -.555, -.365), (.05, .075, .05), .018)
        # The mirror on the screen.
        shell.tube(TRIM, [(0, .425, -.70), (0, .33, -.745)], .008, 6)
        q = lambda x, y, z: smax(smax(np.abs(x) - .118 + 1.5 * (y - .298) ** 2, np.abs(y - .298) - .034, .03), np.abs(z + .752) - .016, .014)
        m = surface(q, (-.14, .25, -.79), (.14, .35, -.71), .006, half=False)
        shell.mesh(m, TRIM)
        looking(shell, (0, .298, -.7345), .205, .050, (-off, 0, 0), 0)
    return model, d, shell, glass, surf


def looking(p, at, w, h, eye, aside):
    """Mirror glass. The pane lies in its housing; its normals are those of
    a slightly domed glass that the driver has set to see straight behind."""
    at = np.array(at, float)
    d = at - eye
    back = np.array([aside, .03, 1.])
    n = back / np.linalg.norm(back) - d / np.linalg.norm(d)
    n /= np.linalg.norm(n)
    corner = lambda u, v: at + [u * w / 2, v * h / 2, 0]
    bend = lambda u, v: (lambda m: m / np.linalg.norm(m))(n + [u * w / 2.2, v * h / 2.2, 0])
    q = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    i = np.array([[0, 1, 2], [0, 2, 3]])
    p.tris(np.array([corner(*c) for c in q])[i], np.array([bend(*c) for c in q])[i], MIRROR)


def scuttle(p, edge):
    """From the bonnet down behind the dash: the road would show between."""
    p.grid(np.array([np.array(edge) + o for o in ([0, -.002, 0], [0, -.012, .03], [0, -.16, .06])]), TRIM, flip=True)


def bonnet(model, source, hinge, tip, span, nose_z, edge, mat=PAINT):
    """The painted bonnet ahead, taken from the real body and brought up to
    the height it has always shown at."""
    h = centred(model, 'hood', err=(.0008, .004, .014), lift=.05)
    zs = np.linspace(-1.075, nose_z, 30)
    real = lambda x, z: source.bonnet(np.asarray(x, float), np.asarray(z, float))
    y0, y1 = float(real(0, -1.075)), float(real(0, nose_z))
    k = (hinge - tip) / (y0 - y1)
    xs = np.concatenate([[-1.06, -1.03], np.linspace(-1, 1, 43), [1.03, 1.06]])
    P, S = [], []
    for z in zs:
        half = float(span(z))
        row, sr = [], []
        for u in xs:
            y = hinge + (float(real(u * half, z)) - y0) * k - (max(abs(u) - 1, 0) * half * 1.4)
            row.append((u * half, y, z))
            sr.append(min(1., abs(abs(u) * half - edge(z)) / .014))
        P.append(row)
        S.append(sr)
    h.grid(np.array(P), mat, s=np.array(S))
    scuttle(h, P[0])


def wipers(p, y, z, runs):
    for x0, x1 in runs:
        P = [(x, y + .018 + .012 * np.sin(pi * t), z - .035 * (1 - (x / .9) ** 2)) for t, x in zip(np.linspace(0, 1, 7), np.linspace(x0, x1, 7))]
        p.tube(TRIM, P, .006, 5)
        p.tube(TRIM, [(x0 + .10, y - .03, z - .02), P[3]], [.011, .006], 6)


def finish(model, c):
    return berth(model, c['off'])


def car():
    c = CABS['sedan']
    model, d, shell, glass, surf = cabin('sedan-cab', c)
    bonnet(model, sedan, -.378, -.515, lambda z: .84 + .02 * np.sin(z), -2.12, lambda z: .765 + .03 * step(-2., -1.1, z))
    wipers(shell, -.372, -1.075, ((-.62, .02), (.04, .62)))
    back_seat(shell)
    P = [[(x, -.372 - .03 * (x / .85) ** 2 - .05 * t * t, 1.5 + .6 * t) for x in np.linspace(-.85, .85, 9)] for t in np.linspace(0, 1, 5)]
    shell.grid(np.array(P), PAINT, flip=True)
    return finish(model, c)


def back_seat(shell, w=.70, z=1.02, mat=None, shelf=True):
    cushion(shell, 0, z, w, -.84, mat)
    squab(shell, 0, z + .14, w, .56, -.80, mat)
    if shelf:
        shell.grid(np.array([[(x, y, q) for x in (-.84, 0, .84)] for q, y in ((1.22, -.37), (1.52, -.365))]), PANEL, flip=True)


def patrol(name='police-cab', uv=RADIO, off=.37, w=.83):
    """Added to a patrol car's cabin: terminal, light switches, radio, cage."""
    model = Model(name)
    d = model.part('gear', mirror=False, err=(.0006, .003, .01), lift=.02)
    R = turn(-.34, -.30)
    x0 = off + .30
    p = np.array([x0, -.322, -.655])
    d.box(TRIM, p, (.250, .165, .018), .008, R)
    d.decal(SCREEN, [p + R @ np.array(q) for q in ((-.108, -.055, .0098), (.108, -.055, .0098), (.108, .066, .0098), (-.108, .066, .0098))], uv)
    T = turn(.12, -.30)
    d.box(TRIM, p + [.0, -.100, .060], (.250, .012, .150), .004, T)
    for i in range(4):
        d.box(PANEL, p + T @ np.array([0, .008, -.045 + .028 * i]) + [.0, -.100, .060], (.225, .006, .022), .002, T)
    d.tube(STEEL, [p + [0, -.10, .02], (x0, -.72, -.60)], .014, 8)
    b = np.array([off, -.600, -.50])
    d.box(PANEL, b, (.17, .13, .22), .012)
    d.box(GLOSS, b + [0, .055, .055], (.155, .012, .10), .004, turn(.5))
    for i in range(5):
        d.box((RED, BLUE_LIGHT, YELLOW, PANEL, PANEL)[i], b + [-.056 + .028 * i, .068, .05], (.020, .012, .026), .004, turn(.5))
    d.box(TRIM, (off - .125, -.470, -.600), (.045, .080, .030), .012)
    d.tube(TRIM, [(off - .125 + .012 * np.cos(t), -.515 - .004 * t, -.590 + .012 * np.sin(t)) for t in np.linspace(0, 9 * pi, 60)], .003, 4)
    s = centred(model, 'cage', err=(.001, .006, .02))
    for i in range(-6, 7):
        s.tube(STEEL, [(i * .145 * w, -.52, .56), (i * .120 * w, .47, .56)], .005, 5)
    for y in (-.5, -.05, .45):
        x = w - .16 * (y + .36)
        s.tube(STEEL, [(-x, y, .56), (x, y, .56)], .011, 6)
    if name == 'police-cab':
        # The top of the city car's push guard stands above the bonnet's nose:
        # guard() in police.py, measured from that edge.
        g = centred(model, 'guard', err=(.001, .004, .014))
        rim = smooth([(z - 2.465, y - .993) for z, y in ((.015, .38), (.043, .445), (.080, .515), (.135, .580), (.172, .602), (.205, .610), (.236, .601), (.253, .572), (.255, .515))], 3)
        for x in (-.35, .35):
            g.tube(RUBBER, [(x, y - .012, z) for z, y in rim], .0190, 8)
            g.plate(TRIM, [(z, y - .014) for z, y in rim], .006, (x, 0, 0), (0, 0, 1), (0, 1, 0), r=.0008, back=True)
        g.tube(TRIM, [(-.35, -.436, -2.255), (.35, -.436, -2.255)], .0215, 10, cap=False)
    return berth(model, off)


def suv():
    import trooper
    c = CABS['trooper']
    model, d, shell, glass, surf = cabin('trooper-cab', c)
    S = trooper.form()
    bonnet(model, S, -.380, -.482, lambda z: .98, -2.52, lambda z: .88 + .03 * step(-2.3, -1.1, z), PAINT2)
    wipers(shell, -.372, -1.075, ((-.72, .02), (.04, .72)))
    back_seat(shell, .82, 1.05, shelf=False)
    # The push bar's hoops stand above the bonnet's nose.
    for s in (-1, 1):
        for x in (.395, .485):
            shell.tube(TRIM, smooth([(s * x, -.62, -2.64), (s * x, -.50, -2.65), (s * x, -.453, -2.60), (s * x, -.50, -2.55)], 4), .021, 8)
    return finish(model, c)


def truck():
    c = dict(CABS['pickup'], strip=WALNUT)
    model, d, shell, glass, surf = cabin('pickup-cab', c)
    off = c['off']
    bonnet(model, pickup, -.378, -.505, lambda z: .86, -2.66, lambda z: .80)
    wipers(shell, -.372, -1.075, ((-.62, .02), (.04, .62)))
    # A grab bar over the glovebox, a hanging tag, the bed behind.
    d.tube(TRIM, smooth([(2 * off - .10, -.40, -.655), (2 * off - .08, -.385, -.630), (2 * off + .08, -.385, -.630), (2 * off + .10, -.40, -.655)], 4), .011, 8)
    shell.tube(LINER, [(0, .262, -.745), (0, .200, -.745)], .0012, 3)
    shell.plate(YELLOW, rounded([(-.022, -.03), (.022, -.03), (.022, .03), (-.022, .03)], .008), .003, (0, .170, -.743), u=turn(0, .5) @ [1, 0, 0], r=.0008, back=True)
    for s in (-1, 1):
        shell.box(PAINT, (s * .845, -.42, 1.64), (.10, .11, 2.1), .02)
    shell.quads([[-.85, -.95, .58]], [[.85, -.95, .58]], [[.85, -.95, 2.7]], [[-.85, -.95, 2.7]], TRIM, n=[0, 1, 0])
    shell.box(PAINT, (0, -.66, 2.68), (1.7, .58, .06), .015)
    shell.quads([[-.85, -.95, .56]], [[.85, -.95, .56]], [[.85, -.38, .56]], [[-.85, -.38, .56]], PAINT, n=[0, 0, 1])
    return finish(model, c)


def rocker(d, p, mat, R=None):
    d.box(GLOSS, p + [0, 0, .003], (.048, .046, .010), .003, R)
    d.box(mat, p + [0, .006, .010], (.034, .024, .008), .003, turn(-.2) if R is None else R @ turn(-.2))


def coach():
    c = CABS['bus']
    model, d, shell, glass, surf = cabin('bus-cab', c)
    off = c['off']
    # Switches in the wings that wrap round the driver, door lever, brake.
    for r in range(3):
        for k in range(2):
            rocker(d, surf(-.50 + .062 * k, -.440 - .062 * r), (TRIM, RED, TRIM, YELLOW, TRIM, TRIM)[(k + 2 * r) % 6])
            rocker(d, surf(.43 + .062 * k, -.440 - .062 * r), (TRIM, TRIM, YELLOW, TRIM, RED, TRIM)[(k + 2 * r) % 6])
    d.box(PANEL, (-.57, -.500, -.36), (.14, .10, .34), .03)
    d.tube(CHROME, [(-.57, -.45, -.40), (-.57, -.375, -.41)], .009, 8)
    d.lathe(RED, [(-.022, 0), (-.016, .018), (.010, .020), (.022, .010), (.024, 0)], (-.57, -.360, -.412), (0, 1, .2), 14)
    d.lathe([CHROME, YELLOW, YELLOW], [(0, .010), (.02, .026), (.034, .022), (.036, 0)], (-.57, -.448, -.28), (0, 1, 0), 16)
    # The operator's terminal on a stalk, and the fare box by the door.
    q = np.array([.440, -.300, -.700])
    tablet(d, q, turn(-.25, -.28), .200, .092, BUSRADIO, .012)
    d.tube(TRIM, [q + [0, -.04, -.01], q + [.0, -.13, -.05]], .016, 8)
    box = np.array([off + .62, -.62, -.40])
    d.box(SILVER, box, (.26, .72, .26), .02)
    d.box(GLOSS, box + [0, .362, 0], (.20, .012, .20), .005)
    d.decal(SCREEN, [box + k for k in (np.array([-.131, .18, -.09]), np.array([-.131, .18, .09]), np.array([-.131, .29, .09]), np.array([-.131, .29, -.09]))], LITTLE)
    shell.tube(TRIM, [(.10, .57, -.84), (.10, .50, -.84)], .010, 6)
    shell.box(TRIM, (.10, .44, -.84), (.05, .13, .045), .015)
    wipers(shell, -.372, -1.10, ((-.95, -.12), (.10, .93)))
    s = centred(model, 'saloon', err=(.004, .012, .03), lift=.05)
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
    s.box(PANEL, (-.66, -.80, .72), (1.02, 1.16, .03), .01)
    s.tube(YELLOW, [(-.14, fl, .72), (-.14, .77, .72)], .018, 6)
    return finish(model, c)


def engine():
    c = CABS['fire']
    model, d, shell, glass, surf = cabin('fire-cab', c)
    off = c['off']
    # Left of the wheel: lights and brakes. Right: a raked console with the
    # siren, guarded rockers for the bars, the radio and its handset.
    for r in range(2):
        for k in range(4):
            rocker(d, surf(-.58 + .062 * k, -.455 - .062 * r), (TRIM, RED, TRIM, TRIM, YELLOW, TRIM, RED, TRIM)[(k + 4 * r) % 8])
    d.lathe([CHROME, YELLOW, YELLOW], [(0, .010), (.02, .030), (.036, .026), (.038, 0)], surf(.365, -.50), (0, .2, 1), 16)
    R = turn(-.95, -.18)
    con = np.array([.560, -.395, -.640])
    d.box(TRIM, con, (.40, .20, .10), .014, R)
    face = lambda x, y, z=.052: con + R @ np.array([x, y, z])
    for k in range(6):
        d.box(GLOSS, face(-.155 + .062 * k, -.055), (.050, .056, .010), .003, R)
        d.box(RED if k == 0 else YELLOW, face(-.155 + .062 * k, -.055, .060), (.032, .036, .014), .005, R @ turn(.18))
    d.box(GLOSS, face(-.055, .040), (.26, .092, .008), .004, R)
    d.decal(SCREEN, [face(x, y, .0575) for x, y in ((-.175, .000), (.065, .000), (.065, .080), (-.175, .080))], FIRERADIO)
    for y in (.020, .062):
        d.lathe([CHROME, TRIM, TRIM], [(0, .018), (.018, .015), (.020, 0)], face(.125, y), R @ [0, 0, 1.], 16)
    d.box(TRIM, face(.185, .02, .070), (.045, .085, .030), .012, R)
    e = face(.185, -.03, .070)
    d.tube(TRIM, [e + [.012 * np.cos(t), -.012 - .004 * t, .012 * np.sin(t)] for t in np.linspace(0, 9 * pi, 60)], .003, 4)
    # Air horn cord, map lamp, headset, the engine's hump between the seats.
    d.tube(CHROME, [(-.30, .80, -.72), (-.30, .69, -.72)], .004, 5)
    d.lathe(RED, [(-.02, 0), (-.012, .014), (.012, .014), (.02, 0)], (-.30, .665, -.72), (0, 1, 0), 12)
    d.tube(TRIM, smooth([(1.10, -.40, -.80), (1.08, -.22, -.80), (1.0, -.14, -.78)], 5), .006, 6)
    d.lathe([TRIM, TRIM, CLEAR], [(-.03, .014), (.0, .022), (.012, .022), (.010, 0)], (.985, -.150, -.775), (-.5, -1, .2), 12)
    wipers(shell, -.372, -1.10, ((-.95, -.12), (.10, .93)))
    h = centred(model, 'hood', err=(.001, .005, .02))
    h.box(CHECKER, (0, -.56, -1.34), (2.3, .02, .34), .006)
    s = centred(model, 'crew', err=(.003, .01, .03), lift=.05)
    s.box(PANEL, (0, -.74, .02), (.50, .46, 1.0), .06)
    s.box(TRIM, (0, -.500, .02), (.42, .02, .80), .008)
    s.box(RED, (.0, -.470, .10), (.22, .06, .30), .02)
    cushion(s, .55, .10, .24, -.84)
    squab(s, .55, .34, .24, .70, -.80)
    for x in (-.8, -.27, .27, .8):
        cushion(s, x, 1.18, .24, -.84)
        squab(s, x, 1.34, .24, .72, -.80)
        for q in (-.12, .12):
            s.box(YELLOW, (x + q, -.45, 1.36), (.04, .50, .012), .003, turn(-.24))
    return finish(model, c)


def electric():
    """Shared by the Model 3, Model Y and Cybertruck; each brings a bonnet."""
    c = dict(CABS['tesla'], strip=CREAM)
    model, d, shell, glass, surf = cabin('tesla-cab', c)
    wipers(shell, -.372, -1.075, ((-.62, .02), (.04, .62)))
    back_seat(shell)
    shell.box(GLOSS, (0, -.675, -.12), (.15, .012, .52), .004)
    return finish(model, c)


def electric_bonnet():
    import tesla
    model = Model('tesla-hood')
    bonnet(model, tesla.three(), -.382, -.560, lambda z: .84, -2.10, lambda z: .765)
    return berth(model, .37)


def tall_bonnet():
    """The Model Y's: short, and further below a driver who sits higher."""
    import tesla
    model = Model('modely-hood')
    bonnet(model, tesla.why(), -.396, -.590, lambda z: .87, -2.02, lambda z: .765)
    return berth(model, .37)


def wedge_bonnet():
    model = Model('cybertruck-hood')
    h = centred(model, 'hood', err=(.0008, .004, .014), lift=.05)
    rows = []
    for t in np.linspace(0, 1, 6):
        z, y, half = -1.075 - 1.55 * t, -.385 - .255 * t, .88 + .06 * t
        rows.append([(half * u, y - .012 * abs(u), z) for u in np.linspace(-1, 1, 9)])
    h.grid(np.array(rows), STAINLESS)
    scuttle(h, rows[0])
    return berth(model, .37)


def robocab():
    """No wheel came with it: a yoke on an arm and a tablet beside it."""
    import tesla
    c = dict(CABS['cybercab'], steer=False, strip=CREAM)
    model, d, shell, glass, surf = cabin('cybercab-cab', c)
    S = tesla.cab()
    bonnet(model, S, -.382, -.560, lambda z: .80, -1.98, lambda z: .73)
    wipers(shell, -.372, -1.075, ((-.56, .50),))
    P = [[(x, -.35 - .06 * (x / .8) ** 2, 1.45 + .5 * t) for x in np.linspace(-.8, .8, 5)] for t in (0, 1)]
    shell.grid(np.array(P), PAINT, flip=True)
    override(model, d)
    return finish(model, c)


def override(model, d, z=-.54, y=-.375):
    from tesla import yoke
    s = model.part('steer', mirror=False, kind='moving', err=(.0004, .002, .01), far=0, at=[[0, y, z]], tilt=-.32)
    yoke(s, np.zeros(3), np.eye(3), arm=False)
    d.lathe([STEEL, TRIM, TRIM], [(-.05, .024), (-.02, .026), (-.018, .02), (-.018, 0)], (0, y, z), turn(-.32) @ [0, 0, 1.], 14)
    d.tube(STEEL, smooth([(0, y - .010, z - .04), (0, y - .045, z - .11), (.02, -.56, z - .12), (.02, -.70, z - .10)], 5), .016, 8)
    d.box(TRIM, (.02, -.66, z - .10), (.10, .05, .08), .012)
    # A strip of tape over what the cable goes through.
    d.tube(TRIM, smooth([(-.03, -.45, z - .08), (-.10, -.47, z - .06), (-.20, -.42, z - .11)], 5), .004, 5)
    q = np.array([-.262, -.335, z - .13])
    R = turn(-.22, .16)
    tablet(d, q, R, .168, .122, OVERRIDE, .010)
    d.tube(STEEL, [q + [0, -.05, -.01], (-.10, -.52, z - .10)], .009, 7)
    readout(model, q + R @ np.array([0, .013, .009]), -.22, .040)


def ride():
    import waymo
    c = dict(CABS['waymo'], strip=GLOSS)
    model, d, shell, glass, surf = cabin('waymo-cab', c)
    S = waymo.form()
    bonnet(model, S, -.380, -.520, lambda z: .85, -2.05, lambda z: .765)
    wipers(shell, -.372, -1.075, ((-.62, .02), (.04, .62)))
    back_seat(shell)
    # The nose pods show past the bonnet; the tray's lip shows above.
    pods = centred(model, 'pods', err=(.001, .005, .016))
    for s in (-1, 1):
        n0 = len(pods.rows)
        waymo.pod(pods, np.array([1.02, -.40, -1.60]), (.11, .08, .10), -1.0, WHITE)
        if s < 0:
            for r in pods.rows[n0:]:
                r[..., [0, 3]] *= -1
    return finish(model, c)


def carriage():
    """Zoox: the coach itself seen from within, kneeling on its front bench."""
    import zoox
    model = zoox.build(override=False, view=True).fixed((0, -1.42, .72))
    model.name = 'zoox-cab'
    d = model.part('gear', mirror=False, err=(.0006, .003, .01), lift=.02)
    override(model, d, -.50, -.325)
    e = model.part('lining', mirror=False, err=(.001, .006, .02), lift=.03)
    for s in (-1, 1):
        e.tube(LINER, smooth([(s * .68, .28, -.30), (s * .68, .35, .2), (s * .68, .35, 1.3), (s * .68, .28, 1.8)], 5), .016, 7)
    e.box(PANEL, (0, .415, .80), (.30, .02, .50), .01)
    e.box(CLEAR, (0, .402, .80), (.20, .008, .36), .003)
    return model


def bike_view(make, name, drop=(0, -1.378, -.226)):
    """A cycle as its rider sees it: the same machine, bars near the chest."""
    model = make().fixed(drop)
    model.name = name
    return model


def cart_view():
    # Its own wheel and two small dials: the cart outside has only the wheel.
    model = small.cart(ROOF=1.99, HELM=-.29, wheel=False).fixed((.29, -1.415, -.15))
    model.name = 'cart-cab'
    d = model.part('gear', mirror=False, err=(.0006, .003, .01), lift=.02)
    d.box(TRIM, (0, -.455, -.665), (.32, .16, .06), .025, turn(-.35))
    for x, uv, n in ((-.075, SPEED, 'needle-speed'), (.075, HULL, 'needle-hull')):
        dial(model, d, x, -.448, -.628, -.35, .058, uv, n)
    steering(model, (0, -.470, -.500), .180, -.62)
    d.tube(TRIM, [(0, -.49, -.52), (0, -.62, -.70)], [.022, .030], 10)
    return model


def boat_view():
    model = small.pontoon(HELM=-.52, AHEAD=.42, TALL=1.13, wheel=False).fixed((.52, -1.46, 0))
    model.name = 'pontoon-cab'
    d = model.part('gear', mirror=False, err=(.0006, .003, .01), lift=.02)
    for x, uv, n in ((-.115, SPEED, 'needle-speed'), (.115, HULL, 'needle-hull')):
        dial(model, d, x, -.415, -.470, -.50, .062, uv, n)
    steering(model, (0, -.440, -.355), .185, -.72)
    d.tube(TRIM, [(0, -.45, -.37), (0, -.54, -.48)], [.022, .030], 10)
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


VIEWS = dict(sedan=car, police=patrol, trooper=suv, state=lambda: patrol('state-cab', STATERADIO, .44, .98), pickup=truck, bus=coach, fire=engine,
             bike=lambda: bike_view(small.bike, 'bike-cab'), scooter=lambda: bike_view(small.scooter, 'scooter-cab'), pedicab=lambda: bike_view(small.pedicab, 'pedicab-cab'),
             cart=cart_view, kayak=paddle_view, pontoon=boat_view, tesla=electric, teslahood=electric_bonnet, yhood=tall_bonnet, wedge=wedge_bonnet, cybercab=robocab, waymo=ride, zoox=carriage)

if __name__ == '__main__':
    for k in sys.argv[2:] or VIEWS:
        VIEWS[k]().save(sys.argv[1])
