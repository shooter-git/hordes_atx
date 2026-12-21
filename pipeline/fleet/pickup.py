"""The pickup: a two-seat work truck with a square nose and an open bed."""
from common import *

FRONT, REAR, HUB, R = -1.67, 1.65, .898, .395

breadth = spline((-2.7, .90), (-2.4, .955), (-1.67, .985), (-.8, .978), (.6, .978), (1.65, .985), (2.4, .975), (2.7, .962))
tuck = spline((.34, .075), (.42, .03), (.52, .010), (.68, .0), (.85, .0), (.97, .006), (1.05, .022), (1.14, .055))
deck = spline((-2.75, .93), (-2.6, 1.015), (-2.4, 1.075), (-2.0, 1.118), (-1.4, 1.142), (-.95, 1.150), (-.6, 1.142), (.3, 1.135), (.7, 1.135), (2.7, 1.135))
nose = spline((.3, .16), (.45, .07), (.6, .035), (.75, .012), (.9, .010), (1.0, .03), (1.08, .075), (1.2, .2))
roof = spline((-1.35, .93), (-1.1, 1.105), (-.86, 1.30), (-.62, 1.485), (-.40, 1.625), (-.22, 1.682), (.05, 1.712), (.35, 1.705), (.52, 1.672), (.60, 1.60))
rail = spline((1.0, .915), (1.12, .893), (1.35, .828), (1.55, .765), (1.7, .705))


def arch(y, z):
    d = np.minimum(np.abs(z - FRONT), np.abs(z - REAR))
    u = np.maximum(y - R, 0)
    return np.cbrt(d ** 3 + u ** 3 + 1e-9)


def flank(y, z):
    s = breadth(z) - tuck(y)
    # One long shoulder fold with a shallow channel below it.
    s = s + .012 * bump(y - .955, .022) - .011 * bump(y - .885, .05)
    mid = step(-1.1, -.75, z) * (1 - step(.95, 1.2, z))
    s = s - .016 * mid * bump(y - .56, .07)
    d = arch(y, z)
    return s + .030 * step(.60, .515, d) * step(.35, .45, y + .1)


def bonnet(x, z):
    a = np.abs(x)
    y = deck(z) - .035 * (a / .95) ** 4
    front = 1 - step(-1.15, -.9, z)
    return y + front * (.030 * (1 - step(.42, .56, a)) - .018 * bump(a - .70, .1)) * step(-2.6, -2.1, z)


def lower(x, y, z):
    a = np.abs(x)
    side = a - flank(y, z)
    top = (y - bonnet(x, z)) * .97
    f = (-2.625 + nose(y) + .17 * (a / .96) ** 4) - z
    b = z - (2.615 - .03 * (a / .96) ** 6 - .10 * np.maximum(.55 - y, 0))
    f = smax(side, f * .96, .20)
    f = smax(f, b, .07)
    f = smax(f, top, np.where(z > .5, .035, .10))
    return smax(f, .36 - y, .04)


def house(x, y, z):
    a = np.abs(x)
    q = z * (1 + .09 * (a / .8) ** 2.4 * (z < 0))
    top = (y - (roof(q) - .03 * (a / .7) ** 2.6)) * .80
    side = a - rail(y)
    back = z - (.595 - .10 * (y - 1.12) - .035 * (a / .8) ** 4)
    f = smax(top, side * .95, .13)
    return np.maximum(smax(f, back, .10), 1.0 - y)


def body(x, y, z):
    return smin(lower(x, y, z), house(x, y, z), .03)


def daylight(x, y, z):
    d = smax((y - roof(z * 1.09) + .085) * .8, 1.165 - y, .03)
    d = smax(d, z - .455 + .10 * (y - 1.2), .05)
    d = smax(d, -.80 - z, .02)
    return np.where(np.abs(x) > .5, d, 1.)


def screen(x, y, z):
    a = np.abs(x)
    d = smax(a - rail(y) * .905 + .02, z + .435 + .08 * a * a, .05)
    d = smax(d, -(z + 1.03 - .10 * a * a), .03)
    return np.where((z < -.2) & (y > 1.05), d, 1.)


back_shape = poly(rounded([(-.62, 1.24), (.62, 1.24), (.56, 1.60), (-.56, 1.60)], .05))


def backlight(x, y, z):
    return np.where(z > .35, back_shape(x, y), 1.)


def front_shape(points, r, fold=False):
    q = poly(rounded(points, r))
    return lambda x, y, z: np.where(z < -2.0, q(np.abs(x) if fold else x, y), 1.)


grille = front_shape([(-.60, .985), (-.565, .72), (.565, .72), (.60, .985)], .035)
head_shape = poly(rounded([(.635, .995), (.615, .735), (1.2, .78), (1.2, 1.0)], .03))


def lamp_head(x, y, z):
    d = smax(head_shape(np.abs(x), y - .04 * np.maximum(z + 2.5, 0)), z + 2.30 + .25 * (.98 - y), .02)
    return np.where(z < -2.0, d, 1.)


tail_shape = poly(rounded([(2.44, .72), (2.9, .72), (2.9, 1.10), (2.49, 1.10)], .02))


def lamp_tail(x, y, z):
    return np.where((np.abs(x) > .845) & (z > 1.9), smax(tail_shape(z, y), .855 - np.abs(x), .01), 1.)


tray_shape = poly(rounded([(-.835, .70), (.835, .70), (.835, 2.50), (-.835, 2.50)], .05))


def tray(x, y, z):
    return np.where(y > 1.0, tray_shape(x, z), 1.)


def opening(x, y, z):
    side = np.minimum(np.abs(z - FRONT), np.abs(z - REAR))
    return np.where(np.abs(x) > .5, np.where(y < R, side, arch(y, z)) - .465, 1.)


front_door = line(smooth([(-.80, .42), (-.845, .55), (-.86, .8), (-.835, 1.05), (-.82, 1.15)], 6))
rear_door = line([(.50, .42), (.505, 1.15), (.475, 1.24), (.44, 1.60)])
door_foot = line([(-.80, .42), (.50, .42)])
bed_edge = line([(.665, .30), (.665, 1.2)])
flap = line(rounded([(1.10, .86), (1.26, .86), (1.26, 1.01), (1.10, 1.01)], .03)[list(range(20)) + [0]])


def side_only(curve):
    return lambda x, y, z: np.where(np.abs(x) > .70, curve(z, y), 1.)


def hood_side(x, y, z):
    d = np.abs(x) - (.835 + .035 * step(-2.4, -1.2, z))
    return np.where((y > .95) & (z < -.98) & (z > -2.53) & (np.abs(x) > .6), d, 1.)


def hood_front(x, y, z):
    return np.where((z < -2.2) & (np.abs(x) < .85), y - 1.018, 1.)


def cowl(x, y, z):
    return np.where((y > 1.0) & (z < -.85) & (np.abs(x) < .88), z + 1.10 - .10 * x * x, 1.)


def gate_side(x, y, z):
    return np.where((z > 2.3) & (y > .60), np.abs(x) - .815, 1.)


def gate_foot(x, y, z):
    return np.where((z > 2.3) & (np.abs(x) < .82), y - .60, 1.)


def bumper(z0, side):
    """A pressed steel bumper wrapping the corner; side is -1 at the front."""
    def f(x, y, z):
        a = np.abs(x)
        u = (z - z0) * side + .13 * (a / .98) ** 4 + 1.2 * (y - .56) ** 2
        g = smax(u, -u - .11, .02)
        return smax(smax(g, np.abs(y - .555) - .115 + .03 * (a / .98) ** 6, .05), a - .985, .04)
    return f


def build(folder):
    model = Model('pickup', wheels=[[HUB * s, R, z] for z in (FRONT, REAR) for s in (-1, 1)])
    m = surface(body, (0, .33, -2.72), (1.06, 1.76, 2.70), .0135)
    m.cut(opening)
    m.drop(m.at(opening) < 0)
    lip = m.rim()
    band = lambda x, y, z: np.where(np.abs(x) > .5, np.where(y < R, np.minimum(np.abs(z - FRONT), np.abs(z - REAR)), arch(y, z)) - .535, 1.)
    holes = dict(head=lamp_head, tail=lamp_tail, grille=grille, tray=tray)
    panes = (daylight, screen, backlight)
    for f in (*panes, *holes.values()):
        m.cut(f)
    for f in panes:
        m.cut(f, .022)
    for f in (side_only(front_door), side_only(rear_door), side_only(door_foot), side_only(bed_edge),
              hood_side, hood_front, cowl, gate_side, gate_foot):
        m.seam(f)
    m.seam(band)
    for k in ('head', 'tail', 'grille'):
        m.edge(holes[k])
    m.paint(m.at(band) < 0, TRIM)
    for f in panes:
        m.paint(m.at(f) < .022, GLOSS)
    part = split(m, panes, holes)

    out = model.part('body', lift=.07)
    glass = model.part('glass', kind='glass')
    fine = model.part('fine', err=(.0008, .004, .02), far=1)
    lamps = model.part('lamps', err=(.0006, .004, .02), far=1)
    under = model.part('under', err=(.002, .008, .02), far=1)
    out.mesh(part['shell'])
    glass.mesh(part['glass'], GLASS, .006)
    out.wall(part['glass'], .012, GLOSS)
    w = part['head']
    glass.mesh(w, GLASS)
    back = np.array([-.02, 0, .08])
    out.wall(w, 0, GLOSS, lambda p: p + back)
    out.tris(w.p[w.t] + back, w.n[w.t], GLOSS)
    for y in (.90, .815):
        for u in (.70, .81):
            p = on(body, x=u, y=y, side=-1) + [0, 0, .03]
            lamps.box(BOWL, p + [0, 0, .02], (.095, .070, .05), .012)
            lamps.lathe([GLOSS, CLEAR], [(-.004, .031), (.004, .028), (.014, 0)], p + [0, 0, -.004], (.05, 0, -1.), 12)
    lamps.tube(BOWL, [on(body, x=u, y=v, side=-1) + [0, 0, .012] for u, v in ((.90, .965), (.75, .965), (.655, .962), (.642, .86), (.638, .765))], .008, 6)
    lamps.box(AMBER, (.925, .87, -2.365), (.03, .13, .06), .008)
    out.inset(part['tail'], .004, TAIL, GLOSS)
    recessed(out, part, dict(grille=(.08, UNDER, GLOSS)))
    # Grille: a heavy frame, two broad bars and a fine mesh behind them.
    for h, t in ((.80, .024), (.905, .024)):
        bar = np.array([on(body, x=x, y=h, side=-1) for x in np.linspace(0, .575 + .03 * (h - .72) / .26, 9)])
        fine.grid(np.array([bar + o for o in ([0, t, .05], [0, t * .8, .004], [0, 0, -.006], [0, -t * .8, .004], [0, -t, .05])]), CHROME)
    for i in range(9):
        h = .738 + .029 * i
        bar = np.array([on(body, x=x, y=h, side=-1) + [0, 0, .05] for x in np.linspace(0, .57, 5)])
        fine.tube(GLOSS, bar, .006, 5)
    for i in range(10):
        x = .03 + .058 * i
        fine.tube(GLOSS, [on(body, x=x, y=y, side=-1) + [0, 0, .048] for y in (.725, .85, .98)], .005, 5)
    ring = [on(body, x=x, y=y, side=-1) + [0, 0, -.003] for x, y in ((0, .712), (.28, .712), (.54, .714), (.572, .735), (.585, .85), (.605, .965), (.585, .990), (.3, .994), (0, .994))]
    fine.tube(CHROME, ring, .011, 6)

    # The bed: ribbed floor, inner walls, wheel boxes and a capped rail.
    w = part['tray']
    floor = .74
    down = lambda p: np.stack([p[:, 0], np.full(len(p), floor), p[:, 2]], 1)
    bed = model.part('bed', err=(.0015, .005, .016))
    bed.wall(w, 0, PAINT, down)
    f = np.linspace(0, .835, 57)
    ribs = floor + .012 * np.clip(np.sin(f * 2 * pi / .139) * 3, -1, 1)
    bed.grid(np.array([np.stack([f, ribs, np.full(57, z)], 1) for z in (.68, 1.6, 2.52)]), PAINT, flip=True)
    bed.box(PAINT, (.735, .86, REAR), (.22, .26, 1.02), .04)
    bed.box(TRIM, (.895, 1.142, 1.60), (.115, .018, 1.86), .007)
    bed.box(TRIM, (.42, 1.142, 2.545), (.84, .018, .085), .007)
    bed.box(TRIM, (.42, 1.142, .675), (.84, .018, .05), .007)
    # Tailgate pull, bumpers, side step.
    fine.box(TRIM, (.07, 1.02, 2.602), (.14, .075, .03), .012)
    fine.box(GLOSS, (.045, 1.018, 2.618), (.09, .03, .01), .004)
    for z0, side in ((-2.685, -1), (2.695, 1)):
        g = bumper(z0, side)
        s = surface(g, (0, .40, min(z0, z0 - side * .28)), (1.02, .70, max(z0, z0 - side * .28)), .009)
        holesz = poly(rounded([(-.42, .505), (.42, .505), (.40, .605), (-.40, .605)], .02)) if side < 0 else poly(rounded([(-.20, .47), (.20, .47), (.20, .66), (-.20, .66)], .015))
        cut = lambda x, y, z: np.where((z - z0) * side > -.07, holesz(x, y), 1.)
        s.cut(cut)
        hole = s.take(s.at(cut) < 0)
        s.mat[:] = CHROME if side < 0 else SILVER
        hole.mat[:] = UNDER
        b = model.part('bumper' + str(side), err=(.0012, .005, .016))
        b.mesh(s)
        shift = np.array([0, 0, -side * .03])
        b.wall(hole, 0, UNDER, lambda p: p + shift)
        b.tris(hole.p[hole.t] + shift, hole.n[hole.t], TRIM if side > 0 else UNDER)
    lamps.lathe([TRIM, BOWL, CLEAR], [(-.03, .045), (.006, .045), (.0, .038), (-.008, 0)], (.66, .555, -2.665), (.12, 0, -1), 14)
    fine.tube(STEEL, smooth([(.50, .47, -2.62), (.50, .455, -2.70), (.50, .49, -2.735), (.50, .53, -2.70)], 4), .012, 6)
    fine.box(CHECKER, (.5, .676, 2.655), (.86, .008, .09), .002)
    fine.tube(STEEL, [(0, .40, 2.66), (0, .40, 2.74)], .03, 8)
    fine.tube(TRIM, smooth([(.80, .40, -.98), (.955, .345, -.88), (.965, .335, -.5), (.965, .335, .25), (.955, .345, .56), (.80, .40, .68)], 5), .038, 8)
    fine.box(CHECKER, (.968, .372, -.18), (.075, .006, .55), .002)

    # Lip, housings, frame, springs and exhaust.
    a = m.p[lip[:, 0]]
    lip = lip[np.minimum(np.abs(a[:, 2] - FRONT), np.abs(a[:, 2] - REAR)) < .50]
    out.strip(m.p, m.p - [.025, 0, 0], lip[:, ::-1], TRIM)
    under.strip(m.p - [.025, 0, 0], m.p - [.40, 0, 0], lip[:, ::-1], UNDER)
    for hub in (FRONT, REAR):
        under.box(UNDER, (.585, .62, hub), (.02, .55, 1.0), .004)
        under.tube(STEEL, [(0, .37, hub), (.80, R, hub)], .042, 8)
        under.lathe(STEEL, [(-.12, 0), (-.12, .06), (-.05, .13), (.05, .13), (.12, .06), (.12, 0)], (0, .37, hub), n=12)
        under.tube(STEEL, smooth([(.62, .52, hub - .6), (.62, .40, hub), (.62, .52, hub + .6)], 5), .025, 6)
    under.box(UNDER, (.45, .43, 0), (.10, .12, 5.0), .01)
    under.box(UNDER, (.35, .47, -.2), (.70, .03, 1.7), .01)
    under.box(UNDER, (.30, .46, 2.35), (.5, .2, .4), .04)
    fine.tube(CHROME, smooth([(.70, .38, 2.0), (.74, .36, 2.35), (.80, .345, 2.60)], 4), .034, 10)

    f = body
    mirror(model, (1.075, 1.27, -.70), (.105, .115, .055), [([(.90, 1.15, -.72), (.955, 1.175, -.72), (1.0, 1.20, -.71)], [.034, .026, .024])], .02, mat=TRIM)
    handle(fine, f, .36, 1.045, .028, .105, TRIM)
    fine.grid(spread(f, -.80, .49, lambda z: 1.143, ([-.004, .012, 0], [.007, .008, 0], [.008, -.002, 0], [-.002, -.008, 0])), TRIM, flip=True)
    wipe = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    for x0, x1, lift in ((-.70, .02, 0), (.02, .68, .024)):
        P = [on(f, x=x, z=-.985 + .09 * x * x + lift) + [0, .010, 0] for x in np.linspace(x0, x1, 7)]
        wipe.tube(TRIM, P, .006, 5)
        wipe.tube(TRIM, [on(f, x=x0, z=-1.07) + [0, .012, 0], P[3] + [0, .010, 0]], [.012, .006], 6)
    fine.grid(np.array([[on(f, x=x, z=-1.095 + .10 * x * x + d) + [0, .0015, 0] for x in np.linspace(0, .86, 9)] for d in (.012, .055)]), TRIM, flip=True)
    # Cab marker lamps and a whip aerial.
    for x in (0, .30, .56):
        q = on(f, x=x, z=-.30)
        lamps.box(AMBER, q + [0, .008, 0], (.075, .022, .045), .008)
    whip = model.part('whip', mirror=False, err=(.001, .006, .02), far=0)
    whip.tube(TRIM, [(.80, 1.12, -1.25), (.81, 1.65, -1.05)], [.006, .003], 5)
    plates = model.part('plates', mirror=False, err=(0, 0, 0), far=1)
    plates.decal(DECAL, [(-.155, .495, 2.678), (.155, .495, 2.678), (.155, .635, 2.678), (-.155, .635, 2.678)], PLATE)
    plates.decal(DECAL, [(.155, .485, -2.70), (-.155, .485, -2.70), (-.155, .625, -2.70), (.155, .625, -2.70)], PLATE)
    plates.box(TRIM, (0, .555, -2.692), (.325, .155, .012), .003)

    c = model.part('cabin', err=(.002, .008, .02), far=1)
    c.box(UNDER, (.42, .55, -.2), (.84, .04, 1.5), .01)
    dash = smooth([(-1.0, 1.08), (-.80, 1.115), (-.66, 1.10), (-.60, 1.03), (-.63, .88), (-.75, .74)], 3)
    c.grid(np.array([[(x, y, z) for x in np.linspace(0, .84, 4)] for z, y in dash]), PANEL, flip=True)
    cushion(c, .20, .02, .26, .82)
    cushion(c, .62, .02, .20, .82)
    squab(c, .20, .22, .26, .62, .84, rest=False)
    squab(c, .62, .22, .20, .62, .84)
    c.quads([[.89, .55, -.85]], [[.89, .55, .52]], [[.87, 1.14, .52]], [[.87, 1.14, -.85]], PANEL, n=[-1, 0, 0])
    c.quads([[0, .55, .52]], [[.86, .55, .52]], [[.86, 1.24, .53]], [[0, 1.24, .53]], LINER, n=[0, 0, -1])
    hand = model.part('wheelhand', mirror=False, err=(.001, .006, .02), far=0)
    a = 2 * pi * np.arange(20) / 20
    tilt = turn(-.5)
    hand.tube(TRIM, np.stack([.19 * np.cos(a), .19 * np.sin(a), 0 * a], 1) @ tilt.T + [-.42, 1.12, -.47], .015, 6, closed=True)
    hand.box(PANEL, (-.42, 1.12, -.48), (.36, .05, .03), .01, tilt)
    wheel(model, 'wheel', R, .248, 6, False)
    model.save(folder)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
