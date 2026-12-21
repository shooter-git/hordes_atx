"""The city bus: a low-floor transit coach with a deep black window band."""
from common import *

FRONT, REAR, R = -3.95, 3.90, .497

tuck = spline((.28, .05), (.42, .012), (.7, .0), (1.6, .0), (2.4, .018), (2.95, .05), (3.2, .09))
face = spline((.28, .13), (.45, .03), (.7, .0), (1.0, .006), (1.4, .035), (2.1, .115), (2.8, .235), (3.15, .33))
stern = spline((.28, .08), (.5, .012), (.8, .0), (1.6, .0), (2.4, .03), (3.0, .09), (3.2, .14))


def body(x, y, z):
    a = np.abs(x)
    side = a - (1.235 - tuck(y))
    top = y - (3.125 - .045 * (a / 1.2) ** 2 - .02 * step(4.2, 5.7, z))
    f = (-5.735 + face(y) + .20 * (a / 1.23) ** 3.2) - z
    b = z - (5.735 - stern(y) - .06 * (a / 1.2) ** 5)
    g = smax(side, f * .97, .42)
    g = smax(g, b, .26)
    g = smax(g, top, .34)
    return smax(g, .31 - y, .05)


def arch(y, z):
    d = np.minimum(np.abs(z - FRONT), np.abs(z - REAR))
    return np.hypot(np.where(y < R, 0, y - R), d)


def opening(x, y, z):
    return np.where(np.abs(x) > .6, arch(y, z) - .605, 1.)


def screen(x, y, z):
    a = np.abs(x)
    d = smax(smax(y - 2.60, 1.09 + .06 * a * a - y, .06), a - 1.075, .12)
    return np.where(z < -5.0, d, 1.)


def sign(x, y, z):
    return np.where(z < -5.0, smax(np.abs(x) - .90, np.abs(y - 2.80) - .125, .05), 1.)


def band(x, y, z):
    """The black band the side windows sit in."""
    d = smax(np.abs(y - 2.16) - .70, np.maximum(-5.16 + .14 * (y - 2.1) - z, z - 5.28), .10)
    return np.where(np.abs(x) > 1.0, d, 1.)


PITCH, FIRST = 1.42, -4.93


def pane(x, y, z):
    u = z - FIRST
    k = np.clip(np.floor(u / PITCH), 0, 6)
    d = smax(np.abs(u - (k + .5) * PITCH) - (PITCH / 2 - .035), np.abs(y - 2.15) - .60, .07)
    return np.where(np.abs(x) > 1.0, d, 1.)


def lamp_head(x, y, z):
    a = np.abs(x) + .5 * np.maximum(z + 5.6, 0)
    d = smax(np.abs(y - (.86 + .10 * (a - .8))) - (.085 + .03 * (a - .6)), np.maximum(.60 + .3 * (y - .8) - a, a - 1.27), .03)
    return np.where(z < -5.0, d, 1.)


def louvre(x, y, z):
    return np.where(z > 5.0, smax(np.abs(x) - .78, np.abs(y - 1.10) - .33, .05), 1.)


def rear_pane(x, y, z):
    return np.where(z > 5.0, smax(np.abs(x) - .92, np.abs(y - 2.27) - .38, .12), 1.)


sweep = lambda z: .50 + .95 * step(-5.4, 5.2, z) ** 1.6


def livery(x, y, z):
    """The coloured sweep that climbs toward the tail."""
    return np.where((z < 5.35) | (np.abs(x) > 1.0), y - sweep(z), y - 1.45)


def pin(x, y, z):
    return np.abs(livery(x, y, z) - .075) - .018


def skirts(x, y, z):
    u = (z + 5.3) / 1.18
    return np.where((np.abs(x) > 1.0) & (y < .95) & (np.abs(z) < 5.2) & (arch(y, z) > .7), (u - np.round(u)) * 1.18, 1.)


def skirt_top(x, y, z):
    return np.where((np.abs(x) > 1.0) & (np.abs(z) < 5.2) & (arch(y, z) > .66), y - .95, 1.)


def bumper_front(x, y, z):
    return np.where(z < -4.75, y - .635, 1.)


def bumper_rear(x, y, z):
    return np.where(z > 4.75, y - .66, 1.)


def build(folder):
    hubs = {'front': [[1.119 * s, R, FRONT] for s in (-1, 1)], 'rear': [[1.108 * s, R, REAR] for s in (-1, 1)]}
    model = Model('bus')
    m = surface(body, (0, .28, -5.8), (1.27, 3.17, 5.8), .024)
    m.cut(opening)
    m.drop(m.at(opening) < 0)
    lip = m.rim()
    holes = dict(head=lamp_head, louvre=louvre, sign=sign)
    for f in (band, pane, screen, rear_pane, *holes.values(), livery):
        m.cut(f)
    m.cut(screen, .03)
    m.cut(pin)
    for f in (skirts, skirt_top, bumper_front, bumper_rear):
        m.seam(f, .02)
    m.edge(lamp_head, .02)
    m.cut(lambda x, y, z: y - .40)
    x, y, z = m.centre().T
    m.paint(m.at(livery) < 0, PAINT2)
    m.paint(m.at(pin) < 0, ACCENT)
    m.paint(y < .40, TRIM)
    m.paint((m.at(bumper_front) < 0) | (m.at(bumper_rear) < 0), TRIM)
    m.paint((m.at(band) < 0) | (m.at(screen) < .03) | (m.at(rear_pane) < 0), GLOSS)
    part = split(m, (pane, screen), holes)

    out = model.part('body', lift=.08, err=(.002, .006, .018))
    glass = model.part('glass', kind='glass', err=(.002, .006, .018))
    fine = model.part('fine', err=(.001, .005, .02), far=1)
    lamps = model.part('lamps', err=(.001, .005, .02), far=1)
    under = model.part('under', err=(.003, .01, .03), far=1)
    out.mesh(part['shell'])
    glass.mesh(part['glass'], GLASS, .010)
    out.wall(part['glass'], .03, GLOSS)
    w = part['head']
    glass.mesh(w, GLASS)
    back = np.array([-.02, 0, .10])
    out.wall(w, 0, GLOSS, lambda p: p + back)
    out.tris(w.p[w.t] + back, w.n[w.t], GLOSS)
    for u, r in ((.71, .062), (.875, .062), (1.02, .05)):
        p = on(body, x=u, y=.87 + .10 * (u - .8), side=-1) + [0, 0, .035]
        lamps.lathe([BOWL, GLOSS, BOWL, BOWL], [(-.02, r * 1.05), (-.006, r), (-.012, r * .9), (-.05, r * .7), (-.06, r * .35)], p, (.08, 0, -1), 16)
        lamps.lathe(CLEAR, [(-.055, r * .5), (-.035, r * .42), (-.02, r * .25), (-.016, 0)], p, (.08, 0, -1), 12)
    recessed(out, part, dict(louvre=(-.06, UNDER, TRIM), sign=(.03, GLOSS, GLOSS)))
    for i in range(9):
        h = .82 + .07 * i
        s = on(body, x=0, y=h)[2]
        fine.box(TRIM, (.385, h, s - .025), (.77, .012, .07), .003, turn(.5))
    a = m.p[lip[:, 0]]
    lip = lip[a[:, 0] > .6]
    out.strip(m.p, m.p - [.03, 0, 0], lip[:, ::-1], TRIM)
    under.strip(m.p - [.03, 0, 0], m.p - [.42, 0, 0], lip[:, ::-1], UNDER)
    fine.tube(TRIM, [(1.236, R + .625 * np.sin(b), FRONT + .625 * np.cos(b)) for b in np.linspace(-.1, pi + .1, 15)], .018, 5)
    fine.tube(TRIM, [(1.236, R + .625 * np.sin(b), REAR + .625 * np.cos(b)) for b in np.linspace(-.1, pi + .1, 15)], .018, 5)

    # Roof: cooling pod, hatches, a gutter line and marker lamps.
    pod = lambda x, y, z: smax(smax(np.abs(x) - .90 + .25 * np.maximum(y - 3.2, 0), np.maximum(-1.6 + .8 * np.maximum(y - 3.1, 0) - z, z - 3.75 + .4 * np.maximum(y - 3.1, 0)), .12), y - 3.405 + .02 * x * x, .08)
    s = surface(pod, (0, 3.05, -1.75), (.98, 3.45, 3.85), .03)
    s.drop(s.at(lambda x, y, z: y) < 3.06)
    for q in (-.1, 1.2, 2.5):
        s.seam(lambda x, y, z, q=q: z - q, .03)
    out.mesh(s, WHITE)
    for zc in (.55, 1.85):
        fine.lathe([TRIM, TRIM, UNDER], [(0, .34), (.02, .34), (.025, .30), (.004, 0)], (.42, 3.40, zc), (0, 1, 0), 24)
        for k in range(4):
            r = .06 + .07 * k
            b = 2 * pi * np.arange(16) / 16
            fine.tube(TRIM, np.stack([.42 + r * np.cos(b), 0 * b + 3.424, zc + r * np.sin(b)], 1), .005, 4, closed=True)
    for zc in (-3.4, 4.4):
        fine.box(WHITE, (0, 3.135, zc), (.75, .07, .75), .03)
    for u in (0, .22, 1.02):
        lamps.box(AMBER, on(body, x=u, z=-5.18) + [0, .006, 0], (.10, .03, .05), .01)
        lamps.box(TAIL, on(body, x=u, z=5.40) + [0, .006, 0], (.10, .03, .05), .01)
    # Tail lamps, plate, number.
    for h, mat in ((.86, TAIL), (1.03, AMBER), (1.20, TAIL), (1.37, CLEAR)):
        p = on(body, x=1.0, y=h)
        lamp_round(lamps, mat, p, (.05, 0, 1), .062)
    plates = model.part('plates', mirror=False, err=(0, 0, 0), far=1)
    z = on(body, x=0, y=.52)[2] + .012
    plates.box(TRIM, (0, .52, z - .008), (.325, .155, .012), .003)
    plates.decal(DECAL, [(-.155, .45, z), (.155, .45, z), (.155, .59, z), (-.155, .59, z)], PLATE)
    for h, zz, k in ((.99, on(body, x=0, y=.99, side=-1)[2] - .004, -1), (2.78, on(body, x=0, y=2.80)[2] + .012, 1)):
        plates.decal(DECAL, [(-.16 * k, h - .08, zz), (.16 * k, h - .08, zz), (.16 * k, h + .08, zz), (-.16 * k, h + .08, zz)], NUMBER)
    lo, hi = on(body, x=0, y=2.72, side=-1)[2], on(body, x=0, y=2.88, side=-1)[2]
    q = .016
    plates.decal(SCREEN, [(.80, 2.70, lo + q), (-.80, 2.70, lo + q), (-.80, 2.90, hi + q), (.80, 2.90, hi + q)], DESTINATION)
    for side in (-1, 1):
        xx = (on(body, y=1.27, z=-2.)[0] + .004) * side
        a, b = (-3.05, -.95) if side < 0 else (-.95, -3.05)
        plates.decal(DECAL, [(xx, 1.10, a), (xx, 1.10, b), (xx, 1.42, b), (xx, 1.42, a)], RIVERLINE)

    # The two doorways on the kerb side: glazed leaves over the body.
    doors = model.part('doors', mirror=False, err=(.001, .006, .02))
    for zc, w in ((-5.03, .82), (.911, 1.18)):
        sheet(doors, body, GLOSS, zc - w / 2, zc + w / 2, .38, 2.83, .010)
        for k in (-1, 1):
            z0 = zc + k * w / 4
            half = w / 4 - .012
            sheet(doors, body, TRIM, z0 - half, z0 + half, .41, 2.80, .026)
            sheet(doors, body, GLOSS, z0 - half + .045, z0 + half - .045, .52, 2.70, .033)
            zz = zc + k * .055
            xx = [on(body, y=h, z=zz)[0] for h in (.98, 1.05, 1.75, 1.82)]
            doors.tube(YELLOW, [(xx[0] + .03, .98, zz), (xx[1] + .062, 1.05, zz), (xx[2] + .062, 1.75, zz), (xx[3] + .03, 1.82, zz)], .012, 6)

    # Mirrors hung from the brow, and the long wipers.
    mirror(model, (1.36, 2.22, -5.72), (.095, .19, .07), [(smooth([(1.02, 2.92, -5.36), (1.24, 2.90, -5.58), (1.36, 2.72, -5.72), (1.36, 2.42, -5.72)], 4), .022)], 0, mat=TRIM)
    for x0, x1 in ((.98, .30), (.06, -.62)):
        P = [on(body, x=v, y=1.17 + .75 * t, side=-1) + [0, 0, -.022] for t, v in zip(np.linspace(0, 1, 7), np.linspace(x0 - .25, x1 + .15, 7))]
        fine.tube(TRIM, P, .010, 5)
        fine.tube(TRIM, [on(body, x=x0 - .1, y=1.02, side=-1) + [0, 0, -.02], P[3] + [0, 0, -.016]], [.02, .010], 6)
        break
    fine.box(TRIM, (.20, .355, -5.70), (.40, .05, .05), .01)

    # Underneath.
    for hub in (FRONT, REAR):
        under.box(UNDER, (.80, .75, hub), (.02, .95, 1.25), .004)
        under.tube(STEEL, [(0, .42, hub), (1.0, R, hub)], .07, 8)
        under.lathe(STEEL, [(-.2, 0), (-.2, .1), (-.08, .2), (.08, .2), (.2, .1), (.2, 0)], (0, .44, hub), n=12)
    under.box(UNDER, (.55, .34, 0), (1.1, .06, 10.8), .01)

    # The saloon: floor, seats on both sides, poles, driver's place.
    c = model.part('cabin', err=(.004, .012, .03), far=1)
    c.box(LINER, (.58, .72, 0), (1.16, .04, 10.9), .01)
    c.box(LINER, (.55, 2.90, 0), (1.10, .03, 10.6), .01)
    for i in range(10):
        z = -3.0 + i * .82
        if abs(z - REAR) < .5 or abs(z - FRONT) < .5:
            continue
        for u in (.98, .56):
            c.box(ACCENT, (u, 1.20, z), (.40, .09, .42), .03)
            c.box(ACCENT, (u, 1.56, z + .22), (.40, .66, .07), .03, turn(-.12))
        c.box(STEEL, (.77, .95, z), (.70, .42, .06), .01)
        if i % 3 == 0:
            c.tube(YELLOW, [(.36, .74, z + .3), (.36, 2.90, z + .3)], .018, 6)
    c.tube(YELLOW, [(.45, 2.72, -3.6), (.45, 2.72, 5.0)], .016, 6)
    d = model.part('driver', mirror=False, err=(.002, .01, .03), far=1)
    d.box(PANEL, (0, 1.06, -5.10), (2.1, .28, .42), .08)
    cushion(d, -.55, -4.62, .24, 1.12)
    squab(d, -.55, -4.42, .24, .72, 1.14)
    d.box(PANEL, (-.62, 1.5, -4.08), (.95, 1.5, .04), .01)
    a = 2 * pi * np.arange(20) / 20
    tilt = turn(-1.0)
    d.tube(TRIM, np.stack([.23 * np.cos(a), .23 * np.sin(a), 0 * a], 1) @ tilt.T + [-.55, 1.36, -4.98], .016, 6, closed=True)

    truck_wheel(model, 'front', R, .30, hubs['front'], .05)
    truck_wheel(model, 'rear', R, .33, hubs['rear'], .17)
    model.save(folder)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
