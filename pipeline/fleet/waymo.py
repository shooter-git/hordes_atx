"""A driverless electric crossover in Waymo's white, with its sensors on: a
cab-forward body on big wheels, a pod in each corner and the roof stack."""
import sys

from carbody import *


def form():
    return Shape(
        breadth=spline((-2.42, .80), (-2.15, .890), (-1.85, .932), (-1.495, .948), (-.95, .925), (-.1, .915), (.7, .925), (1.495, .955), (1.85, .935), (2.12, .890), (2.42, .80)),
        tuck=spline((.18, .10), (.26, .05), (.36, .018), (.52, .006), (.68, .0), (.82, .002), (.94, .012)),
        shoulder=spline((-2.4, .80), (-1.5, .935), (-.4, .915), (.4, .935), (1.4, 1.02), (2.4, 1.03)),
        deck=spline((-2.5, .72), (-2.33, .838), (-2.1, .920), (-1.8, .970), (-1.5, 1.000), (-1.2, 1.022), (-.4, 1.02), (.6, 1.05), (1.3, 1.11), (1.8, 1.145), (2.15, 1.150), (2.42, 1.10)),
        nose=spline((.14, .19), (.24, .085), (.36, .025), (.50, .004), (.64, .0), (.76, .012), (.86, .045), (.96, .12), (1.06, .26)),
        tail=spline((.14, .22), (.28, .09), (.42, .03), (.6, .010), (.78, .004), (.92, .0), (1.05, .018), (1.15, .06)),
        roof=spline((-1.5, .92), (-1.28, 1.022), (-1.0, 1.165), (-.7, 1.320), (-.4, 1.448), (-.1, 1.522), (.2, 1.550), (.6, 1.545), (1.0, 1.512), (1.3, 1.470), (1.6, 1.395), (1.85, 1.290), (2.05, 1.180), (2.2, 1.06)),
        rail=spline((.95, .866), (1.06, .828), (1.2, .765), (1.35, .692), (1.47, .628), (1.62, .54)),
        front=-2.34, rear=2.34, zf=-1.495, zr=1.495, rf=.372, rr=.372, cowl=-1.20, waist=.50, foot=.19, base=.985,
        bow=(.36, 2.7), stern=(.22, 3.0), scoop=.020, hollow=.012, crease=.26, crown=.045, power=.020, flare=.026,
        round=dict(front=.20, rear=.14, top=.11, foot=.05, roof=.16, join=.035))


def pod(p, at, size, aim, mat=WHITE, face=GLOSS):
    """A sensor housing: a rounded white case with a dark window."""
    w, h, d = size
    R = turn(0, aim)
    f = lambda x, y, z: smax(smax(np.abs(x) - w, np.abs(y) - h, .04), np.abs(z) - d, .035)
    s = surface(f, (-w - .03, -h - .03, -d - .03), (w + .03, h + .03, d + .03), .010, half=False)
    win = lambda x, y, z: np.where(z < -d * .2, smax(np.abs(x) - w * .74, np.abs(y) - h * .72, .03), 1.)
    s.cut(win)
    hole = s.take(s.at(win) < 0)
    n0 = len(p.rows)
    s.mat[:] = mat
    p.mesh(s)
    p.inset(hole, .006, face, TRIM)
    for r in p.rows[n0:]:
        r[..., :3] = r[..., :3] @ R.T.astype(np.float32) + np.asarray(at, np.float32)
        r[..., 3:6] = r[..., 3:6] @ R.T.astype(np.float32)


def build():
    S = form()
    B = S.body
    belt = spline((-1.4, 1.015), (-.8, 1.030), (0, 1.045), (.9, 1.085), (1.6, 1.16))
    day = S.daylight(belt, .078, front=-1.02, rear=(1.50, 1.24, .70, .72))
    post = lambda a, b: lambda x, y, z: (z - (a + (b - a) * (y - 1.08) / .4)) * .95
    posts = [post(-.02, -.075), post(.07, .015), post(1.02, .84), post(1.055, .875)]
    wind = S.windscreen(-.37, -1.17)
    top = S.lid(-.20, .95, .040, low=1.2)
    back = S.lid(1.38, 1.98, .08, low=1.1)
    grille = front_shape([(-.30, .845), (-.375, .72), (-.30, .52), (.30, .52), (.375, .72), (.30, .845)], .05, -1.95)
    jaw = front_shape([(-.52, .43), (-.44, .28), (.44, .28), (.52, .43), (.30, .46), (-.30, .46)], .03, -1.9)
    blade = front_shape([(.70, .58), (.735, .36), (.80, .36), (.83, .60)], .02, -1.6, True)

    def lamp(x, y, z):
        u = np.abs(x) + .50 * (z - S.front - .10)
        g = smax(.735 + .05 * (u - .5) - y, y - (.805 + .115 * (u - .5)), .014)
        g = smax(g, .445 + .4 * (y - .74) - u, .02)
        return np.where(z < -1.6, smax(g, u - 1.13, .02), 1.)

    def rear_lamp(x, y, z):
        u = np.abs(x) + .55 * np.maximum(S.rear - .14 - z, 0)
        g = smax(np.abs(y - .985 - .02 * (u - .5)) - .045 - .02 * step(.6, .9, u), .50 - u, .02)
        return np.where(z > 1.6, smax(g, u - 1.12, .03), 1.)
    recess = rear_shape([(-.29, .66), (.29, .66), (.27, .835), (-.27, .835)], .03, 1.9)
    diff = rear_shape([(-.76, .22), (.76, .22), (.68, .43), (-.68, .43)], .04, 1.8)
    doors = [line(smooth([(-.955, .30), (-.99, .50), (-.985, .74), (-.95, .90), (-.935, 1.03)], 6)),
             line([(.045, .27), (.05, .75), (.035, 1.06), (-.035, 1.48)]),
             line(smooth([(.86, .30), (.90, .48), (1.00, .70), (1.12, .87), (1.19, 1.02), (1.19, 1.10)], 6)),
             line([(-.955, .295), (.86, .295)])]
    hood = [lambda x, y, z: np.where((y > .80) & (z < -1.06) & (z > S.front + .25) & (np.abs(x) > .55), np.abs(x) - (.735 + .075 * step(-2.0, -1.1, z)), 1.),
            lambda x, y, z: np.where((y > .80) & (z < -1.7) & (np.abs(x) < .745), z - S.front - .215 - .26 * (np.abs(x) / .9) ** 2.6, 1.),
            lambda x, y, z: np.where((y > .9) & (z < -.9) & (z > -1.5) & (np.abs(x) < .83), z + 1.205 - .14 * x * x, 1.)]
    boot = [lambda x, y, z: np.where((z > 1.75) & (y > .70) & (np.abs(x) > .40), np.abs(x) - (.690 - .10 * (1 - step(.76, 1.0, y))), 1.),
            lambda x, y, z: np.where((z > 1.9) & (np.abs(x) < .60), y - .635, 1.)]
    port = line(rounded([(-1.24, .80), (-1.06, .80), (-1.06, .95), (-1.24, .95)], .04, 3)[list(range(12)) + [0]])
    clad = lambda x, y, z: np.where(np.abs(z) < 1.08, y - .30 - .02 * step(0, .9, z), 1.)

    def tone(m):
        m.cut(clad)
        m.paint(m.at(clad) < 0, TRIM)
    model = Model('waymo', wheels=[[.812 * s, S.rf, z] for z in (S.zf, S.zr) for s in (-1, 1)])
    holes = dict(head=lamp, tail=rear_lamp, grille=grille, jaw=jaw, blade=blade, recess=recess, diff=diff)
    m, part, out, glass, lip = shell(model, S, ((0, .16, -2.40), (1.0, 1.60, 2.40)), S.opening(), (day, wind, back), holes,
                                     [side(q) for q in doors] + hood + boot + [side(port)], posts=posts, solid=(top,), sill=.235, paint=tone, edged=('head', 'tail', 'grille', 'jaw', 'recess'))
    wells(model, S, m, lip, out)
    fine = model.part('fine', err=(.0006, .004, .02), far=1)
    lamps = model.part('lamps', err=(.0006, .004, .02), far=1)
    w = part['head']
    glass.mesh(w, GLASS)
    off = np.array([-.015, 0, .055])
    out.wall(w, 0, GLOSS, lambda p: p + off)
    out.tris(w.p[w.t] + off, w.n[w.t], GLOSS)
    lamps.tube(BOWL, [on(B, x=x, y=y, side=-1) + [0, 0, .012] for x, y in ((.50, .755), (.62, .800), (.74, .826), (.83, .846))], .0065, 6)
    for x in (.57, .67, .76):
        p = on(B, x=x, y=.752 + .06 * (x - .5), side=-1) + [0, 0, .018]
        lamps.lathe([GLOSS, BOWL, CLEAR], [(-.03, .020), (-.004, .021), (-.008, .016), (.0, 0)], p, (.1, 0, -1), 12)
    out.inset(part['tail'], .004, TAIL, GLOSS)
    recessed(out, part, dict(grille=(.05, UNDER, GLOSS), jaw=(.06, UNDER, GLOSS), blade=(.03, UNDER, GLOSS), recess=(-.026, PAINT, PAINT), diff=(-.014, TRIM, TRIM)))
    # A mesh of small lozenges behind the grille's rim.
    inside = poly(rounded([(-.30, .845), (-.375, .72), (-.30, .52), (.30, .52), (.375, .72), (.30, .845)], .05))
    for i in range(9):
        for j in range(9):
            x, y = .038 * i + .019 * (j % 2), .545 + .034 * j
            if float(inside(np.array([x]), np.array([y]))[0]) < -.02:
                q = on(B, x=x, y=y, side=-1) + [0, 0, .028]
                k = np.arange(7) * pi / 3
                fine.grid(np.array([q + np.stack([a * np.cos(k), b * np.sin(k), 0 * k], 1) for a, b in ((.0135, .0115), (.0200, .0180))]), GLOSS)
    ring = [on(B, x=x, y=y, side=-1) + [0, 0, -.001] for x, y in ((0, .518), (.29, .518), (.345, .62), (.378, .72), (.345, .79), (.30, .848), (0, .850))]
    fine.tube(GLOSS, ring, .007, 6)
    fine.box(GLOSS, on(B, x=0, y=.70, side=-1) + [0, .0, -.012], (.13, .085, .05), .015)
    for k in range(4):
        fine.tube(TRIM, [on(B, x=x, y=.31 + .035 * k, side=-1) + [0, 0, .03] for x in np.linspace(0, .46, 7)], .005, 5)
    for z, y in ((-.10, .885), (.88, .925)):
        run = np.array([on(B, y=y, z=z + q) + [.001, 0, 0] for q in np.linspace(-.10, .10, 5)])
        fine.grid(np.array([run + [0, .015, 0], run + [.004, .010, 0], run + [.004, -.010, 0], run + [0, -.015, 0]]), PAINT, flip=True)
        fine.tube(GLOSS, run + [0, -.016, 0], .0025, 4)
    fine.grid(spread(B, -1.0, 1.35, lambda z: belt(z) - .006, ([-.004, .013, 0], [.005, .009, 0], [.0055, -.002, 0], [-.002, -.008, 0])), GLOSS, flip=True)
    mirror(model, (1.030, 1.105, -.90), (.105, .064, .055), [([(.845, 1.035, -.89), (.90, 1.05, -.895), (.95, 1.07, -.90)], [.030, .024, .022])], mat=None)
    wipe = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    for x0, x1, lift in ((-.62, .02, 0), (.02, .60, .024)):
        wipe.tube(TRIM, [on(B, x=x, z=-1.145 + .12 * x * x + lift) + [0, .009, 0] for x in np.linspace(x0, x1, 7)], .0055, 5)
    fine.grid(np.array([[on(B, x=x, z=-1.203 + .14 * x * x + q) + [0, .0015, 0] for x in np.linspace(0, .80, 9)] for q in (.012, .050)]), TRIM, flip=True)
    # A spoiler lip over the back glass.
    lipz = np.linspace(0, .56, 8)
    fine.grid(np.array([[on(B, x=x, z=1.30) + [0, .002 + a, b] for x in lipz] for a, b in ((0, 0), (.012, .07), (.0, .15), (-.022, .145))]), PAINT, flip=True)

    # Corner pods, front and rear, then the camera mast on the wing.
    pods = model.part('pods', err=(.0015, .005, .016))
    q = on(B, y=.88, z=-1.72)
    pod(pods, q + [.030, .055, 0], (.125, .085, .105), -1.15, WHITE)
    pod(pods, on(B, y=.93, z=-1.44) + [.02, .11, 0], (.045, .075, .05), -.9, WHITE)
    q = on(B, y=.86, z=2.02)
    pod(pods, q + [.015, .0, .02], (.095, .070, .080), -2.2, GLOSS)
    # The roof stack: a wide low tray on feet, a drum with its blue band and
    # the turning head above.
    top_y = on(B, x=0, z=-.02)[1]
    y = top_y + .115
    tray = lambda x, h_, z: smax(smax(np.abs(x) - .60 + .28 * np.maximum(z - .1, 0) ** 1.2, np.abs(z - .06) - .56, .20), np.abs(h_ - y + .035 * (np.abs(x) / .6) ** 2 + .10 * np.maximum(z - .2, 0) ** 1.5) - .055 + .055 * np.maximum(z - .0, 0), .05)
    s = surface(tray, (0, y - .16, -.55), (.65, y + .09, .68), .014)
    face_ = lambda x, h_, z: np.where(z < -.16 + .20 * step(.35, .6, np.abs(x)), h_ - y - .030 + .035 * (np.abs(x) / .6) ** 2, 1.)
    s.cut(face_)
    s.mat[:] = np.where(s.at(face_) < 0, GLOSS, WHITE)
    pods.mesh(s)
    for x in (.12, .36):
        fine.box(BOWL if x < .2 else UNDER, (x, y - .008, -.497 + .10 * (x / .6) ** 2), (.13, .062, .012), .012, turn(0, -.12 * x))
    for z in (-.22, .42):
        fine.tube(TRIM, smooth([(.40, y - .045, z), (.60, y - .055, z), (.655, y - .09, z), (.655, on(B, x=.60, z=z)[1] + .01, z)], 3), .028, 7)
    one = model.part('stack', mirror=False, err=(.0009, .005, .014))
    c = (0, y + .045, -.06)
    one.lathe([WHITE, SKY_BLUE, SKY_BLUE, GLOSS, GLOSS, GLOSS], [(-.03, .27), (.012, .245), (.014, .248), (.034, .246), (.10, .225), (.155, .195), (.165, 0)], c, (0, 1, 0), 40)
    for k in range(6):
        a = 2 * pi * k / 6 + .3
        one.box(UNDER, np.array(c) + [.222 * np.cos(a), .088, .222 * np.sin(a)], (.014, .055, .11), .010, turn(0, -a))
    one.lathe([GLOSS, GLOSS, GLOSS, WHITE, WHITE], [(.16, 0), (.165, .125), (.27, .115), (.305, .105), (.315, .095), (.316, 0)], c, (0, 1, 0), 32)
    one.box(STEEL, np.array(c) + [0, .225, -.112], (.13, .085, .02), .015)
    words = plate_pair(model, B, .675, .815, (.375,), rear_z=on(B, x=0, y=.75)[2] - .026)
    for sg in (-1, 1):
        letter(words, B, WAYMO, .22, .82, .61, .7225, sg, 9)
    on_top(words, lambda a, b, c_: s.f(a, b, c_), WAYMARK, -.05, .05, .32, .44)
    cabin(model, .46, .33, 1.05, -.18, screen=(0, .30, .17), dash_y=1.02, mat=SEAT, shelf=((1.16, 1.03), (1.80, 1.09)))
    spoke_wheel(model, 'wheel', S.rf, .255, None, 15, GLOSS, STEEL, .013, .70)
    return model


if __name__ == '__main__':
    build().save(sys.argv[1])
