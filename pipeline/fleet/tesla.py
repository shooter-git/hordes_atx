"""The electric cars built across town: Model 3, Model Y and the two-seat
Cybercab. Drawn from their proportions and from looking at photographs
(docs/fleet.md lists them); nothing is traced or sampled."""
import sys

from carbody import *


def three():
    return Shape(
        breadth=spline((-2.45, .77), (-2.15, .868), (-1.85, .908), (-1.44, .925), (-.9, .908), (0, .905), (.8, .912), (1.44, .926), (1.8, .905), (2.1, .855), (2.42, .755)),
        tuck=spline((.14, .09), (.20, .045), (.28, .018), (.42, .006), (.56, .0), (.70, .002), (.80, .012)),
        shoulder=spline((-2.4, .62), (-1.4, .775), (0, .835), (1.3, .880), (2.4, .885)),
        deck=spline((-2.5, .47), (-2.34, .575), (-2.1, .680), (-1.8, .770), (-1.45, .846), (-1.1, .898), (-.4, .93), (.6, .950), (1.3, .982), (1.7, 1.004), (2.0, 1.020), (2.2, 1.024), (2.45, .99)),
        nose=spline((.1, .15), (.18, .06), (.28, .012), (.40, .0), (.52, .010), (.62, .040), (.70, .095), (.85, .24)),
        tail=spline((.1, .34), (.20, .215), (.30, .115), (.40, .048), (.50, .012), (.58, .0), (.68, .020), (.80, .052), (.90, .048), (.97, .022), (1.02, .016), (1.10, .04)),
        roof=spline((-1.35, .80), (-1.15, .902), (-.9, 1.048), (-.6, 1.225), (-.3, 1.362), (0, 1.428), (.25, 1.442), (.5, 1.434), (.8, 1.399), (1.1, 1.338), (1.4, 1.254), (1.7, 1.160), (1.95, 1.070), (2.12, 1.000), (2.25, .93)),
        rail=spline((.85, .84), (.95, .802), (1.1, .732), (1.25, .656), (1.38, .588), (1.5, .52)),
        front=-2.36, rear=2.36, zf=-1.4375, zr=1.4375, rf=.334, rr=.334, cowl=-1.10, waist=.45, foot=.155,
        bow=(.40, 2.5), stern=(.30, 2.7), scoop=.015, hollow=.006, crease=.22, crown=.030, power=-.016)


def why():
    """Taller, on bigger wheels: a short bonnet, a high arched cabin and one
    fast hatch from the roof to a raised lip."""
    return Shape(
        breadth=spline((-2.45, .82), (-2.15, .912), (-1.85, .950), (-1.445, .968), (-.9, .952), (0, .948), (.8, .954), (1.445, .970), (1.8, .956), (2.1, .920), (2.45, .85)),
        tuck=spline((.22, .10), (.30, .05), (.40, .018), (.55, .006), (.72, .0), (.88, .002), (1.0, .012)),
        shoulder=spline((-2.4, .815), (-1.4, .975), (0, 1.035), (1.3, 1.085), (2.4, 1.085)),
        deck=spline((-2.55, .70), (-2.38, .820), (-2.14, .930), (-1.84, 1.020), (-1.5, 1.080), (-1.26, 1.110), (-.4, 1.135), (.6, 1.155), (1.3, 1.195), (1.7, 1.212), (2.0, 1.225), (2.2, 1.226), (2.45, 1.195)),
        nose=spline((.18, .15), (.28, .055), (.40, .010), (.55, .0), (.70, .008), (.82, .034), (.92, .085), (1.07, .22)),
        tail=spline((.20, .24), (.32, .12), (.46, .045), (.62, .010), (.78, .0), (.93, .022), (1.06, .030), (1.15, .008), (1.25, .014)),
        roof=spline((-1.52, .99), (-1.32, 1.098), (-1.05, 1.262), (-.75, 1.440), (-.45, 1.585), (-.15, 1.672), (.15, 1.708), (.5, 1.712), (.85, 1.692), (1.15, 1.652), (1.45, 1.585), (1.75, 1.478), (2.0, 1.360), (2.18, 1.252), (2.3, 1.13)),
        rail=spline((1.04, .888), (1.14, .858), (1.28, .808), (1.42, .752), (1.56, .690), (1.78, .60)),
        front=-2.395, rear=2.395, zf=-1.445, zr=1.445, rf=.378, rr=.378, cowl=-1.28, waist=.60, foot=.235, base=1.07,
        bow=(.38, 2.6), stern=(.22, 3.2), scoop=.015, hollow=.006, crease=.22, crown=.035, power=-.016, square=2.4)


def cab():
    return Shape(
        breadth=spline((-2.3, .76), (-2.05, .842), (-1.75, .875), (-1.42, .888), (-.9, .866), (0, .852), (.7, .862), (1.40, .890), (1.75, .880), (2.0, .84), (2.3, .74)),
        tuck=spline((.14, .10), (.22, .06), (.32, .022), (.46, .008), (.62, .0), (.76, .004), (.86, .016)),
        shoulder=spline((-2.3, .66), (-1.4, .835), (0, .86), (1.3, .915), (2.3, .90)),
        deck=spline((-2.35, .53), (-2.18, .640), (-1.95, .742), (-1.65, .826), (-1.3, .884), (-1.0, .915), (-.4, .935), (.5, .955), (1.2, .992), (1.7, 1.000), (2.05, .955), (2.3, .905)),
        nose=spline((.1, .16), (.2, .055), (.30, .012), (.42, .0), (.54, .012), (.63, .045), (.71, .11), (.85, .26)),
        tail=spline((.1, .20), (.22, .07), (.32, .02), (.46, .0), (.62, .010), (.76, .035), (.88, .070), (1.0, .13)),
        roof=spline((-1.32, .82), (-1.10, .930), (-.85, 1.072), (-.55, 1.232), (-.25, 1.346), (.05, 1.400), (.3, 1.410), (.6, 1.394), (.95, 1.336), (1.3, 1.246), (1.6, 1.140), (1.85, 1.035), (2.0, .950), (2.1, .87)),
        rail=spline((.85, .800), (.95, .768), (1.08, .712), (1.22, .642), (1.34, .575), (1.45, .51)),
        front=-2.225, rear=2.225, zf=-1.42, zr=1.42, rf=.345, rr=.365, cowl=-1.05, waist=.45, foot=.16,
        bow=(.42, 2.5), stern=(.26, 2.8), scoop=.0, hollow=.003, crease=.14, crown=.05, flare=.012)


def saloon(name, S, hatch, wheel_):
    """Model 3 and Model Y: one face, two heights."""
    up = 1 if hatch else 0
    B = S.body
    d = .190 * up
    # The windscreen starts further forward on the taller car.
    fwd = .17 * up
    belt = spline((-1.3, .915 + d), (-.8, .937 + d), (0, .962 + d), (1.0, 1.002 + d), (1.9, 1.05 + d))
    day = S.daylight(belt, .075, front=-.90 - .13 * up, rear=(1.60 + .12 * up, 1.10 + d + .03 * up, .62, .78))
    post = lambda a, b: lambda x, y, z: (z - (a + (b - a) * (y - .98 - d) / .4)) * .95
    posts = [post(.035, -.02), post(.115, .055), post(1.03, .86), post(1.065, .895)]
    wind = S.windscreen(-.27 - .06 * up, -1.07 - fwd)
    top = S.lid(-.10, .74 + .22 * up, .035)
    back = S.lid(.86 + .22 * up, 1.86 + .26 * up, .06)
    h = lambda y: y + .165 * up
    # What is let into the tail sits lower on the saloon.
    g_ = lambda y: h(y) - .052 + .010 * up

    def lamp(x, y, z):
        """A thin wedge, sharp at the nose and rising along the wing."""
        u = np.abs(x) + .50 * (z - S.front - .10)
        lo = h(.555) + .085 * (u - .5) + .10 * np.maximum(u - .85, 0)
        hi = h(.598) + .175 * (u - .5) + .05 * np.maximum(u - .85, 0)
        g = smax(lo - y, y - hi, .010)
        g = smax(g, .505 + .5 * (y - h(.56)) - u, .02)
        g = smax(g, u - 1.12, .02)
        return np.where(z < -1.5, g, 1.)

    def rear_lamp(x, y, z):
        """A bracket round the corner of the tail."""
        u = np.abs(x) + .55 * np.maximum(S.rear - .14 - z, 0)
        g = smax(g_(.845) + .015 * (u - .5) - y, y - g_(.965) - .035 * (u - .5), .018)
        g = smax(g, .56 + .9 * np.maximum(g_(.90) - y, 0) - u, .02)
        g = smax(g, u - 1.13, .03)
        return np.where(z > 1.6, g, 1.)
    slot = front_shape([(-.56, h(.265)), (-.50, h(.215)), (.50, h(.215)), (.56, h(.265)), (.50, h(.300)), (-.50, h(.300))], .015, -1.95)
    recess = rear_shape([(-.27, g_(.60)), (.27, g_(.60)), (.25, g_(.775)), (-.25, g_(.775))], .03, 1.9)
    diff = rear_shape([(-.72, h(.15)), (.72, h(.15)), (.60, h(.355)), (-.60, h(.355))], .03, 1.7)
    doors = [line(smooth([(-.875, h(.25)), (-.905, h(.45)), (-.90, h(.68)), (-.865, h(.83)), (-.85, .945 + d)], 6)),
             line([(.095, h(.22)), (.10, h(.7)), (.085, .97 + d), (.02, 1.40 + d)]),
             line(smooth([(.90, h(.25)), (.93, h(.42)), (1.02, h(.62)), (1.13, h(.78)), (1.20, .93 + d), (1.205, 1.02 + d)], 6)),
             line([(-.875, h(.245)), (.90, h(.245))])]

    def hood_side(x, y, z):
        g = np.abs(x) - (.735 + .075 * step(-2.0, -1.0, z))
        return np.where((y > h(.62)) & (z < -.97 - fwd) & (z > S.front + .27) & (np.abs(x) > .55), g, 1.)

    def hood_front(x, y, z):
        return np.where((y > h(.56)) & (z < -1.6) & (np.abs(x) < .745), z - S.front - .245 - .28 * (np.abs(x) / .9) ** 2.6, 1.)

    def cowl(x, y, z):
        return np.where((y > h(.8)) & (z < -.8 - fwd) & (z > -1.4 - fwd) & (np.abs(x) < .83), z + 1.105 + fwd - .14 * x * x, 1.)
    boot = [lambda x, y, z: np.where((z > 1.72) & (y > g_(.62)) & (np.abs(x) > .40), np.abs(x) - (.665 + .03 * up - .10 * (1 - step(g_(.70), g_(.95), y))), 1.),
            lambda x, y, z: np.where((z > 1.9) & (np.abs(x) < .575), y - g_(.585), 1.)]
    if not hatch:
        boot.append(lambda x, y, z: np.where((y > .93) & (z > 1.7) & (np.abs(x) < .665), z - 1.905 + .10 * x * x, 1.))
    port = line(rounded([(1.62, h(.84)), (1.80, h(.845)), (1.80, h(.90)), (1.62, h(.895))], .02, 3)[list(range(12)) + [0]])

    def clad(x, y, z):
        """Dark sills; on the taller car also round the arches and along the
        foot of both bumpers."""
        if not hatch:
            return np.where(np.abs(z) < 1.05, y - .232, 1.)
        foot = y - .430 + .015 * step(1.7, 2.2, z) + .06 * step(-1.9, -2.3, z)
        return np.where(np.abs(x) > .62, smin(foot, S.arch(y, z) - S.rf - .118, .05), foot)

    def tone(m):
        m.cut(clad)
        m.paint(m.at(clad) < 0, TRIM)
    holes = dict(head=lamp, tail=rear_lamp, slot=slot, recess=recess, diff=diff)
    model = Model(name, wheels=[[S.track * s, S.rf, z] for z in (S.zf, S.zr) for s in (-1, 1)])
    m, part, out, glass, lip = shell(
        model, S, ((0, .13, S.front - .06), (1.02, 1.48 + .29 * up, S.rear + .06)), S.opening(), (day, wind, back), holes,
        [side(q) for q in doors] + [hood_side, hood_front, cowl, *boot, side(port)], posts=posts, solid=(top,), sill=h(.178), paint=tone,
        edged=('head', 'tail', 'recess'))
    under = wells(model, S, m, lip, out)
    fine = model.part('fine', err=(.0006, .004, .02), far=1)
    lamps = model.part('lamps', err=(.0006, .004, .02), far=1)
    # Lamps: a dark pocket with one blade of light and two small projectors.
    w = part['head']
    glass.mesh(w, GLASS)
    back_ = np.array([-.015, 0, .05])
    out.wall(w, 0, GLOSS, lambda p: p + back_)
    out.tris(w.p[w.t] + back_, w.n[w.t], GLOSS)
    run = [(u, h(.592) + .165 * (u - .5)) for u in np.linspace(.56, .80, 6)]
    lamps.tube(BOWL, [on(B, x=x, y=y - .010, side=-1) + [0, 0, .012] for x, y in run], .0055, 6)
    for x in (.63, .74):
        p = on(B, x=x, y=h(.585) + .10 * (x - .5), side=-1) + [0, 0, .016]
        lamps.lathe([GLOSS, BOWL, CLEAR], [(-.03, .017), (-.004, .018), (-.008, .014), (.0, 0)], p, (.1, 0, -1), 12)
    out.inset(part['tail'], .004, TAIL, GLOSS)
    recessed(out, part, dict(slot=(.06, UNDER, GLOSS), recess=(-.026, PAINT, PAINT), diff=(-.012, TRIM, TRIM)))
    for k in range(3):
        y = h(.235) + .023 * k
        fine.tube(TRIM, [on(B, x=x, y=y, side=-1) + [0, 0, .028] for x in np.linspace(0, .49, 7)], .004, 5)
    # Flush handles: a slim dark bar let into the door.
    for z, y in ((-.02, h(.795)), (.93, h(.825))):
        run = np.array([on(B, y=y, z=z + q) + [.001, 0, 0] for q in np.linspace(-.105, .105, 5)])
        fine.grid(np.array([run + [0, .013, 0], run + [.003, .009, 0], run + [.003, -.009, 0], run + [0, -.013, 0]]), PAINT, flip=True)
        fine.tube(GLOSS, run + [0, -.014, 0], .0025, 4)
    q = on(B, y=h(.755), z=-1.02)
    fine.box(GLOSS, q, (.012, .030, .075), .004)
    # Black window trim, mirrors, wipers, plates and lettering.
    fine.grid(spread(B, -.86 - .12 * up, 1.30 + .1 * up, lambda z: belt(z) - .006, ([-.004, .013, 0], [.005, .009, 0], [.0055, -.002, 0], [-.002, -.008, 0])), GLOSS, flip=True)
    mirror(model, (S.half + .085, 1.005 + d, -.80), (.100, .058, .058), [([(S.half - .09, .945 + d, -.80), (S.half - .04, .955 + d, -.80), (S.half + .02, .975 + d, -.805)], [.030, .024, .022])])
    wipe = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    for x0, x1, lift in ((-.62, .02, 0), (.02, .60, .024)):
        P = [on(B, x=x, z=-1.045 - fwd + .12 * x * x + lift) + [0, .009, 0] for x in np.linspace(x0, x1, 7)]
        wipe.tube(TRIM, P, .0055, 5)
    fine.grid(np.array([[on(B, x=x, z=-1.103 - fwd + .14 * x * x + q) + [0, .0015, 0] for x in np.linspace(0, .80, 9)] for q in (.012, .050)]), TRIM, flip=True)
    plates = plate_pair(model, B, g_(.615), g_(.755), (h(.355),), rear_z=on(B, x=0, y=g_(.69))[2] - .026)
    across(plates, B, TESLA, -.25, .25, g_(.815), g_(.915), 1)
    on_top(plates, B, TEE, -.045, .045, S.front + .29, S.front + .37, turned=True)
    if hatch:
        # A black lip where the glass ends: the only tail it has.
        xs = np.linspace(0, .70, 9)
        lip_z = lambda x: 2.150 - .16 * (x / .70) ** 2.4
        rows = [[on(B, x=x, z=lip_z(x) + b) + [0, a, 0] for x in xs] for a, b in ((.001, -.10), (.020, -.03), (.034, .045))]
        rows.append([p + [0, -.016, .006] for p in rows[-1]])
        rows.append([on(B, x=x, z=lip_z(x) + .03) + [0, .001, 0] for x in xs])
        fine.grid(np.array(rows), GLOSS, flip=True)
    cabin(model, .37 + .10 * up, .27 + d * .6, .955 + d, -.10 - .03 * up, screen=(0, .36, .21), dash_y=.92 + d, mat=SEAT, shelf=((1.24, .96 + d), (1.72, .975 + d)))
    del under
    wheel_(model, S)
    return model


def model_three():
    S = three()
    S.track, S.half = .795, .905
    return saloon('model3', S, False, lambda m, S: aero_wheel(m, 'wheel', S.rf, .235, None, 10, TRIM, GLOSS))


def model_y():
    S = why()
    S.track, S.half = .818, .940
    return saloon('modely', S, True, lambda m, S: spoke_wheel(m, 'wheel', S.rf, .265, None, 5, GLOSS, ALLOY, .062, .78))


def cybercab():
    S = cab()
    B = S.body
    belt = spline((-1.2, .900), (-.7, .925), (0, .945), (.7, .985), (1.2, 1.04))
    day = S.daylight(belt, .070, front=-.86, rear=(1.02, 1.12, .70, .72))
    post = lambda a, b: lambda x, y, z: (z - (a + (b - a) * (y - .98) / .4)) * .95
    posts = [post(.395, .345), post(.470, .415)]
    wind = S.windscreen(-.22, -1.02)
    bar = lambda x, y, z: np.where(z < -1.6, smax(np.abs(y - .560 - .055 * step(.45, .85, np.abs(x)) - .030 * np.maximum(z + 2.0, 0) * 2) - .0135, z + 1.78, .01), 1.)
    pocket = lambda x, y, z: np.where(z < -1.6, smax(np.abs(y - .542 - .055 * step(.45, .85, np.abs(x)) - .030 * np.maximum(z + 2.0, 0) * 2) - .040, z + 1.74, .015), 1.)
    glow = lambda x, y, z: np.where(z > 1.6, smax(np.abs(y - .800 + .03 * step(.5, .85, np.abs(x))) - .016, 1.80 - z, .01), 1.)
    under_glow = lambda x, y, z: np.where(z > 1.6, smax(np.abs(y - .770 + .03 * step(.5, .85, np.abs(x))) - .055, 1.77 - z, .015), 1.)
    door = line(smooth([(.44, .27), (.455, .55), (.45, .80), (.43, .93), (.34, 1.16), (.20, 1.34)], 6))
    front_cut = line(smooth([(-.93, .27), (-.985, .48), (-.965, .70), (-.90, .86), (-.86, .925)], 6))
    foot = line([(-.93, .265), (.44, .265)])
    # Black lower cladding, stepping up between the wheels.
    clad = lambda x, y, z: y - (.255 + .075 * step(1.7, 2.1, np.abs(z)) + .02 * step(.3, .9, z))
    tailgate = [lambda x, y, z: np.where((z > 1.0) & (y > .84) & (np.abs(x) > .3), np.abs(x) - .600 + .03 * (z - 1.2), 1.),
                lambda x, y, z: np.where((y > 1.0) & (z > .6) & (np.abs(x) < .60), z - 1.10 + .08 * x * x, 1.)]
    hood = [lambda x, y, z: np.where((y > .58) & (z < -.93) & (z > -1.96) & (np.abs(x) > .5), np.abs(x) - (.690 + .07 * step(-1.9, -1.0, z)), 1.),
            lambda x, y, z: np.where((y > .56) & (z < -1.5) & (np.abs(x) < .70), z + 1.985 - .26 * (np.abs(x) / .85) ** 2.6, 1.)]
    model = Model('cybercab')

    def tone(m):
        m.cut(clad)
        m.paint(m.at(clad) < 0, TRIM)
    m, part, out, glass, lip = shell(model, S, ((0, .13, -2.28), (.94, 1.45, 2.28)), S.opening(.045), (day, wind), dict(bar=bar, glow=glow),
                                     [side(q, .58) for q in (door, front_cut, foot)] + tailgate + hood, posts=posts, solid=(pocket, under_glow), paint=tone, sealed=.004, edged=())
    wells(model, S, m, lip, out, .53, TRIM, .060)
    out.inset(part['bar'], .004, BOWL, GLOSS)
    out.inset(part['glow'], .003, TAIL, GLOSS)
    fine = model.part('fine', err=(.0006, .004, .02), far=1)
    # The cameras: one in the wing, one in the pillar.
    fine.box(GLOSS, on(B, y=.74, z=-1.08), (.012, .028, .07), .004)
    fine.lathe([GLOSS, GLOSS], [(-.01, .02), (.003, .016), (.004, 0)], on(B, x=0, y=.45, side=-1), (0, 0, -1), 14)
    fine.box(CLEAR, on(B, x=.62, y=.40, side=-1) + [0, 0, .004], (.10, .016, .014), .005, turn(0, .52))
    fine.box(AMBER, on(B, x=.58, y=.36) + [0, 0, -.005], (.12, .016, .014), .005, turn(0, .40))
    wipe = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    wipe.tube(TRIM, [on(B, x=x, z=-.985 + .12 * x * x) + [0, .009, 0] for x in np.linspace(-.56, .50, 9)], .0055, 5)
    words = plate_pair(model, B, .365, .505, False)
    for s in (-1, 1):
        door = lambda u, v, lift=0., s=s: (on(B, y=.555 + v, z=-.24 - s * u) + [.007 + lift, 0, 0]) * [s, 1, 1]
        cut_letters(words, door, 'CYBERCAB', .92, .150, .025, LETTERING)
    lid = lambda u, v, lift=0.: on(B, x=abs(u) + 1e-4, z=1.665 - v) * [np.sign(u) or 1, 1, 1] + [0, .007 + lift, 0]
    cut_letters(words, lid, 'CYBERCAB', .66, .115, .020, LETTERING)
    on_top(words, B, TEE, -.04, .04, -1.90, -1.83, turned=True)
    c, one = cabin(model, .33, .25, .93, .10, screen=(0, .42, .25), wheel=None, dash_y=.885, w=.76, rear=False, mat=SEAT)
    c.box(PANEL, (0, .40, .05), (.24, .16, .5), .04)
    # The override: a yoke on an arm clamped to the left of the shelf.
    yoke(one, np.array([-.37, .86, -.36]), turn(-.35))
    front = [[.765 * s, S.rf, S.zf] for s in (-1, 1)]
    rear = [[.765 * s, S.rr, S.zr] for s in (-1, 1)]
    aero_wheel(model, 'front', S.rf, .215, front, 0, PAINT, PAINT, False)
    aero_wheel(model, 'rear', S.rr, .235, rear, 0, PAINT, PAINT, False)
    return model


def yoke(p, at, R, arm=True, scale=1., pivot=True):
    """A cut-down wheel for a cab that never had one."""
    q = lambda *v: at + R @ (np.array(v, float) * scale)
    for s in (-1, 1):
        p.tube(RUBBER, [q(*k) for k in smooth([(s * .115, -.075, 0), (s * .150, -.045, 0), (s * .155, .035, 0), (s * .135, .085, 0)], 5)], .0175 * scale, 9)
        p.tube(TRIM, [q(*k) for k in ((s * .125, -.066, 0), (s * .04, -.045, -.012))], .011 * scale, 7)
        p.box(PANEL, q(s * .085, .0, -.006), np.array((.075, .055, .016)) * scale, .005, R)
        p.box(GLOSS, q(s * .092, .008, .004), np.array((.030, .024, .006)) * scale, .002, R)
    p.box(TRIM, q(0, -.012, -.010), np.array((.15, .085, .035)) * scale, .012, R)
    if arm:
        p.tube(STEEL, [q(0, -.01, -.03), q(0, -.03, -.13), at + [0, -.10, -.22 * scale]], .016 * scale, 8)


if __name__ == '__main__':
    made = dict(model3=model_three, modely=model_y, cybercab=cybercab)
    for k in sys.argv[2:] or made:
        made[k]().save(sys.argv[1])
