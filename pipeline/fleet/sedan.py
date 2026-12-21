"""The sedan: four doors, a cab-forward glasshouse and a clipped tail. The
police cruiser wears the same body (see police.py)."""
from common import *

FRONT, REAR, HUB, R = -1.43, 1.42, .818, .33

# Half width along the car, at the widest height.
breadth = spline((-2.3, .80), (-2.05, .872), (-1.75, .912), (-1.43, .926), (-.9, .915), (0, .912), (.8, .918), (1.42, .932), (1.8, .912), (2.1, .872), (2.3, .81))
# How far the flank falls in from that, by height: sill, belly, shoulder, rail.
tuck = spline((.16, .085), (.22, .046), (.30, .02), (.42, .009), (.56, .0), (.68, .003), (.78, .012))
shoulder = spline((-2.3, .705), (-1.4, .775), (0, .815), (1.3, .86), (2.3, .875))
deck = spline((-2.4, .60), (-2.22, .676), (-2.02, .745), (-1.7, .815), (-1.35, .872), (-1.0, .918), (-.4, .945), (.6, .985), (1.3, 1.03), (1.75, 1.062), (2.05, 1.072), (2.3, 1.05))
nose = spline((.1, .135), (.2, .048), (.32, .012), (.46, .0), (.6, .008), (.70, .035), (.78, .09), (.9, .2))
tail = spline((.1, .15), (.22, .06), (.34, .012), (.5, .0), (.62, .008), (.75, .045), (.9, .075), (1.0, .065), (1.1, .07))
roof = spline((-1.35, .80), (-1.12, .915), (-.9, 1.045), (-.66, 1.196), (-.42, 1.33), (-.18, 1.418), (.08, 1.452), (.4, 1.456), (.7, 1.433), (1.0, 1.375), (1.28, 1.28), (1.55, 1.168), (1.8, 1.055), (2.0, .96))
rail = spline((.85, .838), (.95, .800), (1.1, .735), (1.25, .668), (1.38, .610), (1.5, .555))


def arch(y, z):
    a = np.hypot(y - .33, z - FRONT)
    b = np.hypot(y - .33, z - REAR)
    return np.minimum(a, b)


def flank(y, z):
    s = breadth(z) - tuck(y)
    # The shoulder line: a crisp turn into a hollowed panel above it.
    over = y - shoulder(z)
    s = s - .30 * np.logaddexp(0, over / .010) * .010 - .85 * np.maximum(over - .055, 0) ** 1.35
    s = s - .010 * bump(over + .05, .035)
    # A light-catching scoop along the doors, fading at the wheels.
    mid = step(-1.02, -.55, z) * (1 - step(.55, 1.0, z))
    s = s - .017 * mid * bump(y - .375 - .03 * z, .062) + .008 * mid * bump(y - .285, .03)
    d = arch(y, z)
    return s + .017 * bump(np.maximum(d - .405, 0), .055) * step(.2, .3, y)


def bonnet(x, z):
    a = np.abs(x)
    y = deck(z) - .045 * (a / .9) ** 2.6
    # Two soft creases run up the bonnet.
    front = 1 - step(-1.1, -.8, z)
    return y + front * .012 * (step(.30 - .05 * z, .40 - .05 * z, a) - .45 * step(.52, .85, a)) * step(-2.2, -1.8, z)


def lower(x, y, z):
    a = np.abs(x)
    side = a - flank(y, z)
    top = (y - bonnet(x, z)) * .96
    f = (-2.265 + nose(y) + .33 * (a / .93) ** 2.7) - z
    b = z - (2.245 - tail(y) - .19 * (a / .93) ** 3.2)
    f = smax(side, f * .93, .22)
    f = smax(f, b * .95, .15)
    f = smax(f, top, .13)
    return smax(f, .175 - y, .05)


def house(x, y, z):
    a = np.abs(x)
    # The glass wraps back at its edges, so shift the profile outward there.
    q = .3 + (z - .3) * (1 + .115 * (a / .72) ** 2.2)
    top = (y - (roof(q) - .028 * (a / .6) ** 2.5)) * .84
    side = a - (rail(y) * (1 - .035 * ((z - .25) / 1.2) ** 2)) + .012
    # Kept inside the lower body, clear of its own tail.
    return np.maximum(smax(top, side * .92, .17), np.maximum(.89 - y, np.abs(z - .3) - 1.72))


def body(x, y, z):
    return smin(lower(x, y, z), house(x, y, z), .035)


# Openings: each is negative inside, and 1 wherever it does not apply.
belt = spline((-1.3, .925), (-.8, .945), (0, .972), (1.0, 1.008), (1.7, 1.045))


def daylight(x, y, z):
    q = .3 + (z - .3) * (1 + .115 * (np.abs(x) / .72) ** 2.2)
    d = smax((y - roof(q) + .083) * .86, belt(z) + .012 - y, .035)
    d = smax(d, (z - 1.36) * .7 + (y - 1.12) * .7, .05)
    d = smax(d, -.88 - z, .02)
    return np.where(np.abs(x) > .45, d, 1.)


def post(a, b):
    """A line across the side glass from z = a at the belt to b at the rail."""
    return lambda x, y, z: (z - (a + (b - a) * (y - .98) / .4)) * .95


def screen(x, y, z):
    a = np.abs(x)
    d = smax(a - rail(y) * .905 + .03, (z + .335 + .10 * a * a), .05)
    d = smax(d, -(z + 1.045 - .13 * a * a), .03)
    return np.where((z < -.1) & (y > .87), d, 1.)


def backlight(x, y, z):
    a = np.abs(x)
    d = smax(a - rail(y) * .90 + .055, .93 + .05 * a * a - z, .06)
    d = smax(d, z - 1.655 + .10 * a * a, .05)
    return np.where((z > .6) & (y > 1.0), d, 1.)


def lamp_head(x, y, z):
    """A slim lamp sweeping from the grille round onto the wing."""
    u = np.abs(x) + .55 * (z + 2.26)
    lo = .585 + .055 * (u - .4)
    hi = .672 + .085 * (u - .4) + .02 * step(.5, .9, u)
    d = smax(lo - y, y - hi, .018)
    d = smax(d, .43 + .35 * (y - .6) - u, .02)
    d = smax(d, (u - 1.085) * .8 + (y - .64) * .3, .03)
    return np.where(z < -1.55, d, 1.)


def lamp_tail(x, y, z):
    u = np.abs(x) + .6 * np.maximum(2.2 - z, 0)
    d = smax(.80 + .01 * (u - .5) - y, y - .905 - .035 * (u - .5), .018)
    d = smax(d, .40 - u + .4 * (y - .85), .02)
    d = smax(d, u - 1.09 - .5 * (y - .85), .03)
    return np.where(z > 1.6, d, 1.)


def front_shape(points, r, zmax=-1.9, fold=False):
    q = poly(rounded(points, r))
    return lambda x, y, z: np.where(z < zmax, q(np.abs(x) if fold else x, y), 1.)


def rear_shape(points, r):
    q = poly(rounded(points, r))
    return lambda x, y, z: np.where(z > 1.9, q(x, y), 1.)


grille = front_shape([(-.40, .655), (-.335, .455), (.335, .455), (.40, .655), (.34, .690), (-.34, .690)], .03)
intake = front_shape([(-.60, .385), (-.52, .245), (.52, .245), (.60, .385), (.42, .405), (-.42, .405)], .03)
vent = front_shape([(.655, .40), (.655, .29), (.80, .33), (.835, .47), (.80, .50)], .02, -1.6, True)
recess = rear_shape([(-.29, .60), (.29, .60), (.25, .765), (-.25, .765)], .025)
valance = rear_shape([(-.66, .20), (.66, .20), (.60, .345), (-.60, .345)], .03)

# Panel gaps in the side view, (z, y).
front_door = line(smooth([(-.86, .27), (-.905, .45), (-.915, .66), (-.89, .80), (-.86, .905), (-.855, .95)], 6))
middle = line([(.115, .235), (.12, .7), (.10, .97), (.055, 1.40)])
rear_door = line(smooth([(.90, .262), (.93, .42), (1.01, .60), (1.12, .755), (1.20, .88), (1.215, 1.0)], 6))
sill = line([(-.86, .262), (.90, .262)])
wing = line(smooth([(-1.76, .60), (-1.86, .615), (-2.02, .625)], 4))
quarter = line(smooth([(1.80, .50), (1.86, .62), (1.90, .74), (1.95, .80)], 5))


def side_only(curve):
    return lambda x, y, z: np.where(np.abs(x) > .62, curve(z, y), 1.)


def hood_side(x, y, z):
    d = np.abs(x) - (.765 + .055 * step(-2.0, -1.0, z))
    return np.where((y > .70) & (z < -.95) & (z > -2.09) & (np.abs(x) > .6), d, 1.)


def hood_front(x, y, z):
    d = z + 2.075 - .27 * (np.abs(x) / .93) ** 2.7
    return np.where((y > .64) & (z < -1.6) & (np.abs(x) < .775), d, 1.)


def cowl(x, y, z):
    d = z + 1.115 - .15 * x * x
    return np.where((y > .8) & (z < -.8) & (z > -1.4) & (np.abs(x) < .83), d, 1.)


def boot_side(x, y, z):
    d = np.abs(x) - (.70 - .1 * (1 - step(.7, 1.0, y)))
    return np.where((z > 1.70) & (y > .60) & (np.abs(x) > .4), d, 1.)


def boot_front(x, y, z):
    d = z - 1.735 + .10 * x * x
    return np.where((y > .98) & (z > 1.5) & (np.abs(x) < .70), d, 1.)


def boot_foot(x, y, z):
    return np.where((z > 1.95) & (np.abs(x) < .61), y - .585, 1.)


def bumper_rear(x, y, z):
    return np.where((z > 1.95) & (np.abs(x) > .60), y - .70, 1.)


def roof_ditch(x, y, z):
    return np.where((y > 1.36) & (z > -.35) & (z < 1.0), np.abs(x) - .545 + .03 * (z - .3) ** 2, 1.)


def opening(x, y, z):
    """The wheel cut-outs, straight-sided below the axle."""
    side = np.minimum(np.abs(z - FRONT), np.abs(z - REAR))
    return np.where(np.abs(x) > .45, np.where(y < .33, side, arch(y, z)) - .388, 1.)


def build(folder):
    model = Model('sedan', wheels=[[HUB * s, R, z] for z in (FRONT, REAR) for s in (-1, 1)])
    m = surface(body, (0, .15, -2.33), (1.0, 1.5, 2.33), .0125)
    m.cut(opening)
    m.drop(m.at(opening) < 0)
    lip = m.rim()
    holes = dict(head=lamp_head, tail=lamp_tail, grille=grille, intake=intake, vent=vent, recess=recess, valance=valance)
    panes = (daylight, screen, backlight)
    for f in (*panes, *holes.values()):
        m.cut(f)
    for f in panes:
        m.cut(f, .020)
    posts = [post(.035, -.005), post(.135, .085), post(1.02, .90), post(1.055, .93)]
    for q in posts:
        m.cut(lambda x, y, z, q=q: np.where(daylight(x, y, z) < .03, q(x, y, z), 1.))
    for f in (side_only(front_door), side_only(rear_door), side_only(sill), side_only(wing), side_only(quarter),
              hood_side, hood_front, cowl, boot_side, boot_front, boot_foot, bumper_rear, roof_ditch):
        m.seam(f)
    m.seam(side_only(middle), where=lambda x, y, z: y < .965)
    for k in ('head', 'tail', 'grille', 'intake', 'vent', 'recess'):
        m.edge(holes[k])
    m.cut(lambda x, y, z: y - .20)
    x, y, z = m.centre().T
    day = daylight(x, y, z)
    # Doors take the second colour, which only the cruiser tells apart.
    door = (x > .62) & (front_door(z, y) > 0) & (rear_door(z, y) < 0) & (y > .262)
    m.paint(door & (day > 0), PAINT2)
    m.paint(y < .20, TRIM)
    for f in panes:
        m.paint(m.at(f) < .020, GLOSS)
    q = [p(x, y, z) for p in posts]
    pane = (day < 0) & ((q[0] < 0) | ((q[1] > 0) & (q[2] < 0)) | (q[3] > 0))
    part = split(m, (screen, backlight), holes, pane)

    out = model.part('body', lift=.07)
    glass = model.part('glass', kind='glass')
    fine = model.part('fine', err=(.0006, .004, .02), far=1)
    lamps = model.part('lamps', err=(.0006, .004, .02), far=1)
    out.mesh(part['shell'])
    glass.mesh(part['glass'], GLASS, .006)
    out.wall(part['glass'], .012, GLOSS)

    # Head lamps: a deep dark bowl of bright projectors behind a clear cover.
    w = part['head']
    glass.mesh(w, GLASS)
    back = np.array([-.02, 0, .06])
    out.wall(w, 0, GLOSS, lambda p: p + back)
    out.tris(w.p[w.t] + back, w.n[w.t], GLOSS)
    for u in (.50, .645, .79):
        p = on(body, x=u, y=.632 + .075 * (u - .4), side=-1) + [0, 0, .016]
        aim = (.12, 0, -1.)
        lamps.lathe([BOWL, GLOSS, BOWL, BOWL], [(-.02, .036), (-.006, .034), (-.012, .031), (-.045, .024), (-.055, .012)], p, aim, 14)
        lamps.lathe(BOWL, [(-.045, .019), (-.032, .017), (-.022, .010), (-.02, 0)], p, aim, 12)
    lamps.tube(BOWL, [on(body, x=u, y=.600 + .055 * (u - .4), side=-1) + [0, 0, .014] for u in np.linspace(.47, .86, 9)], .0065, 6)
    out.inset(part['tail'], .004, TAIL, GLOSS)
    # Grille and intakes: dark boxes with their bars set inside.
    recessed(out, part, dict(grille=(.07, UNDER, GLOSS), intake=(.09, UNDER, GLOSS), vent=(.05, UNDER, GLOSS), valance=(-.015, TRIM, TRIM), recess=(-.028, PAINT, PAINT)))
    for i in range(6):
        h = .478 + .036 * i
        half = .325 + .062 * (h - .455) / .2 - .012 - .3 * max(h - .655, 0)
        bar = np.array([on(body, x=x, y=h, side=-1) + [0, 0, .018] for x in np.linspace(0, half, 9)])
        fine.grid(np.array([bar + o for o in ([0, .0085, .012], [0, .0065, -.002], [0, 0, -.006], [0, -.0055, -.002], [0, -.007, .016])]), CHROME if i % 5 == 0 else GLOSS)
    for h in (.285, .325, .365):
        bar = np.array([on(body, x=x, y=h, side=-1) + [0, 0, .03] for x in np.linspace(0, .52 + .55 * (h - .285), 9)])
        fine.grid(np.array([bar + o for o in ([0, .008, .02], [0, .006, 0], [0, -.006, 0], [0, -.008, .02])]), TRIM)
    fine.tube(CHROME, [on(body, x=x, y=y, side=-1) + [0, 0, -.001] for x, y in ((0, .452), (.17, .452), (.31, .453), (.343, .470), (.40, .650))], .005, 6)
    lamps.lathe([TRIM, BOWL, CLEAR], [(-.05, .046), (.0, .046), (-.004, .038), (-.016, 0)], on(body, x=.745, y=.40, side=-1) + [0, 0, .025], (.1, 0, -1), 14)

    # Wheel housings behind the rolled lip of each opening.
    under = model.part('under', err=(.002, .008, .02), far=1)
    a = m.p[lip[:, 0]]
    lip = lip[np.hypot(a[:, 1] - .33, np.minimum(np.abs(a[:, 2] - FRONT), np.abs(a[:, 2] - REAR))) < .45]
    out.strip(m.p, m.p - [.022, 0, 0], lip[:, ::-1], PAINT)
    under.strip(m.p - [.022, 0, 0], m.p - [.34, 0, 0], lip[:, ::-1], UNDER)
    for hub in (FRONT, REAR):
        a = np.linspace(-.15, pi + .15, 15)
        face = np.stack([np.full(15, .56), .33 + .40 * np.sin(a), hub + .40 * np.cos(a)], 1)
        c = np.broadcast_to([.56, .33, hub], (14, 3))
        under.quads(face[:-1], c, c, face[1:], UNDER, n=[1, 0, 0])
        under.tube(STEEL, [(0, .30, hub), (.70, .33, hub)], .035, 8)
        under.tube(RUBBER, [(.55, .28, hub + .09), (.55, .70, hub + .05)], .035, 8)
    under.box(UNDER, (.3, .195, 0), (.62, .05, 3.9), .01)
    under.tube(STEEL, smooth([(.25, .20, -.8), (.25, .19, .6), (.42, .22, 1.5), (.46, .235, 1.95)], 5), .028, 8)
    fine.lathe([CHROME, CHROME, UNDER, UNDER], [(-.10, .040), (.045, .042), (.045, .034), (-.08, .030), (-.08, 0)], (.47, .275, 2.17), (0, 0, 1), 16)

    fittings(model, fine)
    cabin(model)
    wheel(model, 'wheel', R, .225)
    model.save(folder)


def fittings(model, fine):
    f = body
    mirror(model, (1.012, 1.035, -.815), (.108, .062, .05), [([(.835, .955, -.80), (.875, .975, -.805), (.93, 1.0, -.81)], [.030, .024, .022])])
    for z in (-.05, .92):
        handle(fine, f, z, .80 + .02 * (z > 0))
    # Bright belt moulding.
    mould = np.array([on(f, y=float(belt(z)) - .004, z=z) for z in np.linspace(-.87, 1.22, 18)])
    fine.grid(np.array([mould + o for o in ([-.004, .013, 0], [.006, .009, 0], [.0065, -.002, 0], [-.002, -.008, 0])]), CHROME, flip=True)
    # Wipers parked across the foot of the screen, and the cowl grille.
    w = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    for x0, x1, lift in ((-.62, .02, 0), (.02, .60, .024)):
        P = [on(f, x=x, z=-1.005 + .12 * x * x + lift) + [0, .010, 0] for x in np.linspace(x0, x1, 7)]
        w.tube(TRIM, P, .0055, 5)
        a = on(f, x=x0, z=-1.09) + [0, .012, 0]
        w.tube(TRIM, [a, P[3] + [0, .010, 0]], [.011, .006], 6)
    fine.grid(np.array([[on(f, x=x, z=-1.112 + .15 * x * x + d) + [0, .0015, 0] for x in np.linspace(0, .80, 9)] for d in (.012, .055)]), TRIM, flip=True)
    # Plates and the aerial fin.
    plates = model.part('plates', mirror=False, err=(0, 0, 0), far=1)
    a, b = (max(on(f, x=0, y=y)[2] for y in q) - .024 for q in ((.612, .66), (.70, .752)))
    plates.decal(DECAL, [(-.155, .612, a), (.155, .612, a), (.155, .752, b), (-.155, .752, b)], PLATE)
    plates.box(TRIM, (0, .385, -2.272), (.325, .155, .012), .003)
    plates.decal(DECAL, [(.155, .315, -2.280), (-.155, .315, -2.280), (-.155, .455, -2.280), (.155, .455, -2.280)], PLATE)
    fin = lambda x, y, z: smax(np.abs(x) - .3 * np.maximum(1.51 - y, 0) - .004, smax(y - 1.505, y - 1.447 - .62 * (z - .92), .02), .01)
    end = lambda x, y, z: z - 1.04 + .3 * (y - 1.45)
    s = surface(fin, (0, 1.40, .84), (.05, 1.52, 1.08), .006)
    s.cut(end)
    s.drop(s.at(end) > 0)
    fine.mesh(s, GLOSS)


def cabin(model):
    """What can be seen through the glass."""
    c = model.part('cabin', err=(.002, .008, .02), far=1)
    c.box(UNDER, (.36, .30, .1), (.72, .05, 2.3), .01)
    dash = smooth([(-1.05, .90), (-.80, .945), (-.66, .935), (-.60, .87), (-.63, .72), (-.75, .60)], 3)
    c.grid(np.array([[(x, y, z + .08 * (x / .74) ** 2) for x in np.linspace(0, .74, 5)] for z, y in dash]), PANEL, flip=True)
    c.grid(np.array([[(x, y, z) for x in (0, .35, .66)] for z, y in ((1.20, .95), (1.65, 1.02))]), PANEL, flip=True)
    cushion(c, .37, -.10, .24, .56)
    squab(c, .37, .12, .24, .62, .58)
    cushion(c, .32, .98, .31, .55)
    squab(c, .32, 1.10, .31, .48, .56)
    c.quads([[.80, .40, -.85]], [[.80, .40, 1.15]], [[.77, .955, 1.15]], [[.77, .93, -.85]], PANEL, n=[-1, 0, 0])
    w = model.part('wheelhand', mirror=False, err=(.001, .006, .02), far=0)
    a = 2 * pi * np.arange(20) / 20
    tilt = turn(-.42)
    w.tube(TRIM, np.stack([.18 * np.cos(a), .18 * np.sin(a), 0 * a], 1) @ tilt.T + [-.37, .93, -.50], .014, 6, closed=True)
    w.box(PANEL, (-.37, .93, -.51), (.34, .05, .03), .01, tilt)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
