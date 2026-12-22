"""Austin Fire Department's Engine 1: a white-over-red crew cab, a bright pump
panel and a body of red roller shutters. Drawn from looking at photographs
(docs/fleet.md)."""
from carbody import *

FRONT, REAR, R = -2.66, (1.43, 2.61), .497
BACK = -1.66

tuck = spline((.40, .05), (.55, .012), (.8, .0), (1.5, .0), (2.2, .03), (2.75, .075), (2.95, .11))
face = spline((.40, .10), (.6, .02), (.8, .0), (1.2, .0), (1.6, .02), (2.2, .09), (2.7, .17), (2.95, .25))


def cab(x, y, z):
    a = np.abs(x)
    side = a - (1.232 - tuck(y))
    top = y - (2.80 - .04 * (a / 1.2) ** 2 + .10 * step(-3.6, -3.0, z))
    f = (-4.44 + face(y) + .13 * (a / 1.23) ** 3.4) - z
    g = smax(side, f * .98, .30)
    g = smax(g, z - BACK, .05)
    g = smax(g, top, .24)
    return smax(g, .46 - y, .04)


def arch(y, z):
    return np.hypot(np.where(y < R, 0, y - R), z - FRONT)


def opening(x, y, z):
    return np.where(np.abs(x) > .6, arch(y, z) - .60, 1.)


def screen(x, y, z):
    a = np.abs(x)
    d = smax(smax(y - 2.50, 1.50 + .03 * a * a - y, .06), a - 1.06, .10)
    return np.where(z < -3.9, d, 1.)


def grille(x, y, z):
    return np.where(z < -4.0, smax(np.abs(x) - .50, np.abs(y - 1.14) - .23, .06), 1.)


def lamp_head(x, y, z):
    return np.where(z < -4.0, smax(np.abs(np.abs(x) - .81) - .225, np.abs(y - 1.14) - .15, .05), 1.)


def door_line(z0, z1):
    return line(rounded([(z0, .60), (z1, .60), (z1, 2.56), (z0, 2.56), (z0, .601)], .05, 4))


panes = [poly(rounded(q, .06)) for q in (
    [(-4.10, 1.60), (-3.24, 1.60), (-3.24, 2.44), (-3.93, 2.44)],
    [(-3.02, 1.60), (-2.02, 1.60), (-2.02, 2.44), (-3.02, 2.44)])]


def pane(x, y, z):
    return np.where(np.abs(x) > .9, np.minimum(panes[0](z, y), panes[1](z, y)), 1.)


WAIST = 1.50


def waist(x, y, z):
    """White above this line, red below; it dips across the nose."""
    return WAIST - .04 * step(-3.9, -4.4, z) - y


def stripes(x, y, z):
    """Two gold lines low on the cab, the lower one the broader."""
    up = np.where(z < -3.2, .10 * step(-3.3, -3.9, z), 0.)
    return np.minimum(np.abs(y - .80 - up) - .045, np.abs(y - .895 - up) - .020)


def build(folder):
    front = [[1.119 * s, R, FRONT] for s in (-1, 1)]
    rear = [[1.108 * s, R, z] for z in REAR for s in (-1, 1)]
    model = Model('fire')
    m = surface(cab, (0, .42, -4.52), (1.27, 2.95, BACK + .06), .02)
    m.cut(opening)
    m.drop(m.at(opening) < 0)
    lip = m.rim()
    holes = dict(head=lamp_head, grille=grille)
    for f in (pane, screen, *holes.values()):
        m.cut(f)
    for f in (pane, screen):
        m.cut(f, .03)
    m.cut(waist)
    m.cut(stripes)
    side = lambda q: lambda x, y, z: np.where(np.abs(x) > .9, q(z, y), 1.)
    for q in (door_line(-4.16, -3.18), door_line(-3.10, -1.94)):
        m.seam(lambda x, y, z, q=q: np.where((np.abs(x) > .9) & (arch(y, z) > .62), q(z, y), 1.), .018)
    m.seam(lambda x, y, z: np.where((z < -4.0) & (np.abs(x) < 1.0), y - .72, 1.), .018)
    m.edge(lamp_head, .018)
    m.edge(grille, .018)
    m.paint(m.at(waist) < 0, PAINT2)
    m.paint(m.at(stripes) < 0, GOLD)
    m.paint((m.at(pane) < .03) | (m.at(screen) < .03), GLOSS)
    part = split(m, (pane, screen), holes)

    out = model.part('body', lift=.07, err=(.0018, .006, .018))
    glass = model.part('glass', kind='glass', err=(.002, .006, .018))
    fine = model.part('fine', err=(.001, .005, .02), far=1)
    big = model.part('big', err=(.0022, .006, .02))
    lamps = model.part('lamps', err=(.001, .005, .02), far=1)
    beacons = model.part('beacons', err=(.001, .005, .016))
    under = model.part('under', err=(.003, .01, .03), far=1)
    out.mesh(part['shell'])
    glass.mesh(part['glass'], GLASS, .010)
    out.wall(part['glass'], .03, GLOSS)
    recessed(out, part, dict(head=(.05, CHROME, CHROME), grille=(.09, UNDER, CHROME)))
    # Paired lamps in bright housings; warning lamps outboard of them.
    for u in (.70, .86):
        p = on(cab, x=u, y=1.14, side=-1) + [0, 0, .035]
        lamp_round(lamps, CLEAR, p, (.04, 0, -1), .072)
    beacons.box(STROBE_RED, on(cab, x=.985, y=1.14, side=-1) + [0, 0, .035], (.075, .20, .05), .015)
    for i in range(7):
        h = .955 + .062 * i
        s = on(cab, x=.2, y=h, side=-1)
        fine.box(CHROME, (.245, h, s[2] + .02), (.49, .034, .05), .012, turn(-.3))
    ring = rounded([(-.50, .91), (.50, .91), (.50, 1.37), (-.50, 1.37)], .06)
    fine.tube(CHROME, [(q[0], q[1], on(cab, x=abs(q[0]), y=q[1], side=-1)[2] - .004) for q in ring if q[0] >= -.001], .014, 6)
    # The long bumper: a bright deck with a hose well, siren and tow eyes.
    bump = lambda x, y, z: smax(smax(np.abs(y - .60) - .15, -4.785 + .16 * (np.abs(x) / 1.22) ** 4 - z, .05), smax(np.abs(x) - 1.225, z + 4.30, .03), .05)
    s = surface(bump, (0, .42, -4.82), (1.26, .78, -4.26), .016)
    s.cut(lambda x, y, z: np.abs(y - .60) - .035)
    s.mat[:] = np.where(np.abs(s.centre()[:, 1] - .60) < .035, RED, CHROME)
    big.mesh(s)
    big.box(CHECKER, (.55, .757, -4.55), (1.1, .008, .38), .003)
    fine.lathe([CHROME, CHROME, UNDER, UNDER], [(-.03, .11), (.03, .11), (.02, .095), (-.01, .03), (-.01, 0)], (.52, .60, -4.775), (0, 0, -1), 20)
    fine.box(TRIM, (0, .80, -4.56), (.70, .09, .26), .02)
    for u in (.90,):
        fine.tube(YELLOW, smooth([(u, .47, -4.70), (u, .45, -4.80), (u, .50, -4.82), (u, .55, -4.78)], 4), .016, 6)
    a = m.p[lip[:, 0]]
    lip = lip[(a[:, 0] > .6) & (a[:, 2] < BACK - .1)]
    out.strip(m.p, m.p - [.03, 0, 0], lip[:, ::-1], CHROME)
    under.strip(m.p - [.03, 0, 0], m.p - [.42, 0, 0], lip[:, ::-1], UNDER)

    def flare(zc):
        b = np.linspace(-.06, pi + .06, 19)
        run = np.stack([np.full(19, 1.238), R + .615 * np.sin(b), zc + .615 * np.cos(b)], 1)
        big.tube(CHROME, run, .022, 6)
    flare(FRONT)

    # Pump panel: gauges, capped inlets and a hose tray behind the cab.
    z0, z1 = BACK + .05, -.98
    zc, d = (z0 + z1) / 2, z1 - z0
    big.box(CHECKER, (.60, 1.55, zc), (1.20, 1.95, d), .01)
    big.box(SILVER, (1.20, 1.62, zc), (.04, 1.55, d - .06), .01)
    for i, (h, zz) in enumerate(((2.18, -1.42), (2.18, -1.20), (1.98, -1.42), (1.98, -1.20))):
        fine.lathe([CHROME, CHROME, WHITE], [(-.01, .075), (.02, .075), (.014, .064), (.014, 0)], (1.222, h, zz), (1, 0, 0), 18)
        t = .6 + i
        fine.box(RED, (1.238, h + .02 * np.sin(t), zz + .02 * np.cos(t)), (.003, .05, .007), .001, turn(t))
    for h, zz, r in ((1.30, -1.40, .095), (1.30, -1.16, .07), (1.02, -1.28, .11)):
        fine.lathe([STEEL, CHROME, CHROME, CHROME, CHROME], [(-.02, r * 1.15), (.03, r * 1.15), (.035, r), (.10, r * .95), (.115, r * .7), (.115, 0)], (1.215, h, zz), (1, 0, 0), 18)
        for k in range(3):
            b = 2 * pi * k / 3
            fine.box(CHROME, (1.30, h + r * np.cos(b), zz + r * np.sin(b)), (.035, .05, .02), .006, turn(b))
    for k in range(5):
        zz = -1.49 + .10 * k
        fine.tube(CHROME, [(1.21, 1.74, zz), (1.27, 1.74, zz)], .007, 5)
        fine.lathe(RED if k % 2 else YELLOW, [(0, .018), (.03, .018), (.034, 0)], (1.265, 1.74, zz), (1, 0, 0), 10)
    for zz in (-1.55, -1.02):
        big.tube(ACCENT, smooth([(1.10, 2.56, zz), (1.16, 2.60, zz), (.6, 2.64, zz), (0, 2.65, zz)], 4), .045, 7)

    # The body box, its shutters and lockers.
    box = lambda x, y, z: smax(smax(np.abs(x) - 1.232, np.abs(y - 1.62) - 1.08, .05), np.abs(z - 1.76) - 2.71, .06)
    s = surface(box, (0, .50, -1.0), (1.27, 2.74, 4.52), .026)
    wells = lambda x, y, z: np.where(np.abs(x) > .7, np.hypot(np.where(y < R, 0, y - R), np.maximum(np.abs(z - 2.02) - .59, 0)) - .60, 1.)
    s.cut(wells)
    s.drop(s.at(wells) < 0)
    lip = s.rim()
    shut = [poly(rounded(q, .03)) for q in (
        [(-.88, .62), (.66, .62), (.66, 2.42), (-.88, 2.42)],
        [(.78, 1.22), (3.26, 1.22), (3.26, 2.42), (.78, 2.42)],
        [(3.38, .62), (4.34, .62), (4.34, 2.42), (3.38, 2.42)])]
    shutter = lambda x, y, z: np.where(np.abs(x) > 1.0, np.minimum(np.minimum(shut[0](z, y), shut[1](z, y)), shut[2](z, y)), 1.)
    s.cut(shutter)
    s.cut(shutter, .03)
    stern = lambda x, y, z: np.where(z > 4.3, smax(np.abs(x) - .56, np.abs(y - 1.60) - .72, .04), 1.)
    s.cut(stern)
    s.cut(stern, .10)
    for h in (2.50, 2.62):
        s.cut(lambda x, y, z, h=h: y - h)
    s.edge(stern, .02)
    s.cut(stripes)
    s.paint((s.at(stripes) < 0) & (np.abs(s.centre()[:, 0]) > .9), GOLD)
    s.paint(s.at(shutter) < .03, SILVER)
    s.paint(s.at(lambda x, y, z: y) < .60, CHECKER)
    part = split(s, (), dict(shutter=shutter, stern=stern))
    out.mesh(part['shell'])
    w = part['shutter']
    out.wall(w, .05, SILVER)
    for z0, z1, y0, y1 in ((-.88, .66, .62, 2.42), (.78, 3.26, 1.22, 2.42), (3.38, 4.34, .62, 2.42)):
        n = int((y1 - y0) / .06)
        hs = np.linspace(y0, y1, n * 4 + 1)
        xs = 1.186 + .010 * np.abs(np.sin(np.arange(n * 4 + 1) * pi / 4)) ** .5
        big.grid(np.array([[(q, h, z) for z in (z0, z1)] for q, h in zip(xs, hs)]), PAINT, flip=True)
        if y0 < .9:
            for a, b in ((.755, .845), (.875, .915)):
                big.grid(np.array([[(1.1985, h, z) for z in (z0, z1)] for h in np.linspace(a, b, 3)]), GOLD, flip=True)
        fine.tube(CHROME, [(1.20, y0 + .07, z0 + .12), (1.225, y0 + .07, z0 + .16), (1.225, y0 + .07, z1 - .16), (1.20, y0 + .07, z1 - .12)], .014, 6)
    a = s.p[lip[:, 0]]
    lip = lip[a[:, 0] > .7]
    out.strip(s.p, s.p - [.03, 0, 0], lip[:, ::-1], CHROME)
    under.strip(s.p - [.03, 0, 0], s.p - [.42, 0, 0], lip[:, ::-1], UNDER)
    b = np.linspace(-.06, pi / 2, 9)
    run = [(1.238, R + .615 * np.sin(k), 2.61 + .615 * np.cos(k)) for k in b] + [(1.238, R + .615 * np.sin(k), 1.43 + .615 * np.cos(k)) for k in np.linspace(pi / 2, pi + .06, 9)]
    big.tube(CHROME, run, .022, 6)

    # Rear: a shuttered locker, steps, grab rails, lamp stacks and the board.
    w = part['stern']
    shift = np.array([0, 0, -.05])
    out.wall(w, 0, SILVER, lambda p: p + shift)
    hs = np.linspace(.88, 2.32, 24 * 4 + 1)
    zz = 4.43 + .010 * np.abs(np.sin(np.arange(24 * 4 + 1) * pi / 4)) ** .5
    big.grid(np.array([[(x, h, q) for x in (0, .56)] for q, h in zip(zz, hs)]), SILVER)
    big.box(CHECKER, (.60, .56, 4.42), (1.20, .05, .28), .008)
    signs = model.part('chevrons', err=(0, 0, 0), far=2)
    zr = 4.4715
    for k in range(3):
        y0 = .62 + .59 * k
        signs.decal(DECAL, [(.60, y0, zr), (1.19, y0, zr), (1.19, y0 + .59, zr), (.60, y0 + .59, zr)], CHEVRONS_WHITE)
    signs.decal(DECAL, [(1.215, .47, -4.765), (.80, .47, -4.790), (.80, .73, -4.790), (1.215, .73, -4.765)], CHEVRONS)
    signs.decal(DECAL, [(1.2285, .47, -4.70), (1.2285, .47, -4.33), (1.2285, .73, -4.33), (1.2285, .73, -4.70)], CHEVRONS)
    for h, mat in ((.86, TAIL), (1.06, AMBER), (1.26, CLEAR), (1.50, STROBE_RED)):
        (beacons if mat == STROBE_RED else lamps).box(mat, (1.06, h, 4.475), (.17, .15, .03), .012)
        lamps.box(CHROME, (1.06, h, 4.468), (.20, .18, .02), .008)
    for x in (.72,):
        fine.tube(CHROME, smooth([(x, .80, 4.47), (x, .84, 4.535), (x, 2.30, 4.535), (x, 2.34, 4.47)], 3), .016, 6)
    beacons.lathe([TRIM, STROBE_RED, STROBE_RED, STROBE_RED], [(0, .10), (.03, .09), (.12, .085), (.15, .05), (.155, 0)], (1.05, 2.70, 4.28), (0, 1, 0), 16)
    # Roof: hose bed walls, the stowed ladder, light bar and air horns.
    big.box(PAINT, (1.13, 2.80, 1.76), (.07, .22, 5.2), .015)
    big.box(PAINT, (.55, 2.80, 4.36), (1.1, .22, .06), .015)
    for k in range(8):
        big.tube(ACCENT if k % 3 else YELLOW, smooth([(.10 + .12 * k, 2.74, -.80), (.10 + .12 * k, 2.77, 0), (.10 + .12 * k, 2.755, 2), (.10 + .12 * k, 2.77, 4.2)], 3), .06, 7)
    rungs = model.part('ladder', mirror=False, err=(.001, .008, .02))
    ladder(rungs, SILVER, (0, 2.99, -2.70), (0, 2.99, 4.30), (1, 0, 0), .62, .30, .034)
    ladder(rungs, SILVER, (0, 3.10, -2.55), (0, 3.10, 4.10), (1, 0, 0), .46, .30, .028)
    for zz in (-.9, 1.7, 4.1):
        rungs.box(STEEL, (0, 2.94, zz), (.80, .04, .08), .01)
    roof = lambda x, z: on(cab, x=x, z=z)[1]
    fine.box(SILVER, (0, roof(0, -2.25) + .11, -2.25), (.95, .20, .78), .05)
    fine.box(TRIM, (.20, roof(0, -2.25) + .11, -2.634), (.40, .012, .02), .004)
    # The booster reel, crossways behind the cab: across the middle, so not
    # in a mirrored part.
    reel = (0, 2.88, -1.28)
    for u in (-.36, .36):
        rungs.lathe(RED, [(u - .012, 0), (u - .012, .25), (u + .012, .25), (u + .012, 0)], reel, (1, 0, 0), 24)
    for k in range(9):
        b_ = 2 * pi * np.arange(22) / 22
        rungs.tube(RED, np.stack([0 * b_ - .30 + .075 * k, reel[1] + .19 * np.sin(b_), reel[2] + .19 * np.cos(b_)], 1), .036, 6, closed=True)
    for u in (-.40, .40):
        rungs.box(STEEL, (u, 2.76, -1.28), (.03, .30, .20), .008)
    h = roof(.6, -3.92)
    lens = lambda x, y, z: smax(smax(np.abs(x - .66) - .40, np.abs(z + 3.92) - .13, .05), np.abs(y - h - .085) - .062, .04)
    s = surface(lens, (.22, h, -4.10), (1.10, h + .18, -3.74), .012, half=False)
    s.mat[:] = STROBE_RED
    beacons.mesh(s)
    fine.box(TRIM, (.60, h + .012, -3.92), (.98, .03, .24), .01)
    beacons.box(CLEAR, (.12, h + .075, -3.92), (.20, .09, .20), .02)
    fine.lathe([CHROME, CHROME, CHROME, UNDER], [(-.55, .02), (-.1, .03), (0, .075), (-.005, .068), (-.06, 0)], (.22, roof(.2, -3.6) + .09, -3.45), (0, 0, -1), 14)
    fine.box(CHROME, (.22, roof(.2, -3.3) + .04, -3.25), (.04, .08, .06), .008)
    for u in (0, .25, .92):
        lamps.box(AMBER, on(cab, x=u, z=-4.10) + [0, .004, 0], (.09, .03, .05), .01)

    # Cab fittings: grab rails, handles, steps, mirrors, wipers.
    for zz in (-3.14, -1.86):
        fine.tube(CHROME, smooth([(1.215, 1.02, zz), (1.275, 1.05, zz), (1.265, 1.9, zz), (1.20, 1.94, zz)], 4), .016, 6)
    for zz in (-3.32, -2.12):
        fine.box(CHROME, (1.232, 1.47, zz), (.03, .05, .15), .012)
    big.box(CHECKER, (1.10, .50, -3.66), (.26, .05, .80), .01)
    big.box(CHECKER, (1.10, .50, -1.95), (.26, .05, .42), .01)
    mirror(model, (1.355, 1.98, -4.22), (.09, .20, .06), [(smooth([(1.16, 2.30, -4.10), (1.30, 2.32, -4.2), (1.355, 2.24, -4.22), (1.355, 2.14, -4.22)], 3), .016), (smooth([(1.18, 1.62, -4.12), (1.30, 1.62, -4.2), (1.355, 1.70, -4.22), (1.355, 1.82, -4.22)], 3), .016)], 0, mat=CHROME)
    wipe = model.part('wiper', mirror=False, err=(.001, .005, .02), far=0)
    for x0, x1 in ((-.95, -.12), (.10, .93)):
        P = [on(cab, x=v, y=1.60 + .10 * np.sin(pi * t), side=-1) + [0, 0, -.018] for t, v in zip(np.linspace(0, 1, 7), np.linspace(x0, x1, 7))]
        wipe.tube(TRIM, P, .009, 5)
        wipe.tube(TRIM, [on(cab, x=x0 + .15, y=1.44, side=-1) + [0, 0, -.016], P[3] + [0, 0, -.012]], [.018, .009], 6)

    words = model.part('letters', mirror=False, err=(.002, .004, .01), far=1)
    face_ = lambda x, y, z: np.abs(x) - 1.2345
    for side in (-1, 1):
        letter(words, cab, ENGINE, -2.80, -2.24, 1.355, 1.485, side, 6, .006)
        letter(words, cab, ONE, -2.635, -2.405, 1.120, 1.350, side, 4, .006)
        letter(words, cab, CROSS, -1.99, -1.71, 2.42, 2.70, side, 4, .006)
        letter(words, face_, FIRE, -.86, 4.36, 2.440, 2.690, side, 6, .004)
        letter(words, lambda x, y, z: np.abs(x) - 1.200, ONE, 3.62, 4.10, 1.36, 1.84, side, 3, .004)
    across(words, cab, ONE, -.055, .055, 1.388, 1.480, -1, 5, .006)
    zz = 4.445
    words.decal(DECAL, [(-.40, 2.05, zz), (.40, 2.05, zz), (.40, 2.25, zz), (-.40, 2.25, zz)], ENGINE)
    words.box(TRIM, (0, .70, 4.52), (.325, .155, .012), .003)
    words.decal(DECAL, [(-.155, .63, 4.528), (.155, .63, 4.528), (.155, .77, 4.528), (-.155, .77, 4.528)], PLATE)

    for hub in (FRONT, *REAR):
        under.box(UNDER, (.80, .78, hub), (.02, .85, 1.22), .004)
        under.tube(STEEL, [(0, .42, hub), (1.0, R, hub)], .07, 8)
        under.lathe(STEEL, [(-.2, 0), (-.2, .1), (-.08, .2), (.08, .2), (.2, .1), (.2, 0)], (0, .44, hub), n=12)
    under.box(UNDER, (.45, .52, 0), (.12, .20, 8.6), .01)
    under.box(UNDER, (.5, .58, .4), (1.0, .03, 7.8), .01)
    c = model.part('cabin', err=(.003, .01, .03), far=1)
    c.box(UNDER, (.58, .98, -3.0), (1.16, .04, 2.6), .01)
    c.box(PANEL, (.55, 1.40, -4.02), (1.10, .30, .40), .08)
    cushion(c, .55, -3.45, .27, 1.38)
    squab(c, .55, -3.22, .27, .72, 1.40)
    for u in (.30, .85):
        cushion(c, u, -2.32, .24, 1.38)
        squab(c, u, -2.10, .24, .70, 1.40)
    c.box(PANEL, (.5, 1.36, -2.95), (.6, .75, .30), .04)
    d = model.part('driver', mirror=False, err=(.002, .01, .03), far=1)
    a = 2 * pi * np.arange(20) / 20
    d.tube(TRIM, np.stack([.22 * np.cos(a), .22 * np.sin(a), 0 * a], 1) @ turn(-.9).T + [-.55, 1.66, -3.84], .016, 6, closed=True)
    truck_wheel(model, 'front', R, .30, front, .05, BRICK, .0021)
    truck_wheel(model, 'rear', R, .33, rear, .17, BRICK, .0021)
    model.save(folder)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
