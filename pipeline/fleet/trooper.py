"""The Texas Highway Patrol's full-size SUV: long and tall, the glasshouse drawn
in and raked at the tail, black but for its white bonnet. The state's outline
and lettering are drawn, the seal left off."""
import sys

from carbody import *
from police import cage, lightbar, pushbar, spotlight


def form():
    return Shape(
        breadth=spline((-2.75, .955), (-2.45, 1.000), (-2.1, 1.018), (-1.535, 1.028), (-.9, 1.020), (0, 1.018), (1.0, 1.020), (1.535, 1.028), (2.2, 1.020), (2.75, 1.008)),
        tuck=spline((.34, .10), (.42, .04), (.52, .012), (.68, .0), (.90, .0), (1.05, .004), (1.18, .014), (1.32, .040)),
        shoulder=spline((-2.7, 1.150), (-1.5, 1.200), (0, 1.215), (2.7, 1.235)),
        deck=spline((-2.8, 1.140), (-2.66, 1.195), (-2.45, 1.232), (-2.1, 1.252), (-1.6, 1.266), (-1.2, 1.275), (-.6, 1.275), (.6, 1.285), (2.8, 1.295)),
        nose=spline((.32, .16), (.42, .070), (.54, .018), (.68, .0), (.86, .0), (1.02, .006), (1.14, .024), (1.24, .075), (1.36, .24)),
        tail=spline((.32, .16), (.44, .06), (.58, .012), (.74, .0), (1.0, .0), (1.2, .004), (1.36, .012)),
        roof=spline((-1.45, 1.11), (-1.22, 1.268), (-1.0, 1.445), (-.78, 1.622), (-.58, 1.772), (-.40, 1.862), (-.15, 1.910), (.2, 1.928), (.7, 1.930), (1.2, 1.920), (1.7, 1.898), (2.1, 1.868), (2.4, 1.838), (2.68, 1.804)),
        rail=spline((1.06, 1.000), (1.28, .966), (1.46, .928), (1.66, .880), (1.84, .828), (1.98, .770)),
        front=-2.675, rear=2.675, zf=-1.535, zr=1.535, rf=.432, rr=.432, cowl=-1.20, waist=.76, foot=.385, base=1.18, middle=.4, wrap=.03,
        bow=(.13, 5.0), stern=(.085, 5.5), scoop=.012, hollow=.008, crease=.18, crown=.022, power=.026, flare=.026, taper=.006, square=3.4,
        round=dict(front=.15, rear=.09, top=.075, foot=.04, roof=.15, join=.03), back=(2.655, .44, .10), bend=(.13, .8, 3),
        narrow=(.075, .9, 2.3), wall=.96, lean=.84)


def build():
    S = form()
    B = S.body
    belt = spline((-1.4, 1.292), (0, 1.310), (2.7, 1.322))
    # The side glass runs back to a slim pillar beside the back glass. A broad
    # painted pillar leans across it behind the rear door.
    band = S.daylight(belt, .105, front=-1.03, rear=(2.375, 1.36, .915, .403))
    pillar = lambda y, z: np.abs(z - (1.44 - .50 * (y - 1.33))) - .062
    day = lambda x, y, z: smax(band(x, y, z), -pillar(y, z), .03)
    post = lambda a, b: lambda x, y, z: (z - (a + (b - a) * (y - 1.31) / .5)) * .97
    posts = [post(.055, .0), post(.145, .09)]
    wind = S.windscreen(-.50, -1.18, bow=.10)
    back = rear_shape([(-.790, 1.396), (.790, 1.396), (.680, 1.790), (-.680, 1.790)], .06, 2.1)
    grille = front_shape([(-.52, 1.080), (-.54, .74), (.54, .74), (.52, 1.080)], .035, -2.1)
    jaw = front_shape([(-.66, .62), (-.58, .475), (.58, .475), (.66, .62)], .03, -2.1)

    def lamp(x, y, z):
        u = np.abs(x) + .7 * np.maximum(z - S.front - .13, 0)
        g = smax(np.abs(y - 1.020 - .02 * (u - .7)) - .055, .590 - u, .02)
        return np.where(z < -1.9, smax(g, u - 1.14, .02), 1.)
    run = lambda x, y, z: np.where(z < -1.9, smax(np.abs(y - .86) - .085, np.abs(np.abs(x) - .755) - .095, .03), 1.)

    # Slim upright lamps let into the corner below the glass: red over
    # clear over red, with dark bars between.
    def upright(x, y, z):
        u = np.abs(x) - .45 * np.maximum(S.rear - .02 - z, 0)
        return np.where((z > 2.45) & (np.abs(x) > .7), smax(.868 - u, 2.565 - z, .02), 1.)
    lens = lambda lo, hi: lambda x, y, z: smax(upright(x, y, z), np.abs(y - (lo + hi) / 2) - (hi - lo) / 2, .012)
    bezel = lens(.905, 1.345)
    recess = rear_shape([(-.30, .845), (.30, .845), (.28, 1.045), (-.28, 1.045)], .03, 2.2)
    doors = [line(smooth([(-.960, .515), (-.985, .70), (-.985, 1.00), (-.965, 1.20), (-.96, 1.31)], 6)),
             line([(.10, .47), (.105, 1.30), (.045, 1.86)]),
             line(smooth([(.955, .515), (.965, .72), (1.02, .92), (1.15, 1.10), (1.29, 1.22), (1.35, 1.33)], 6)),
             line([(-.960, .505), (.955, .505)])]
    hood = [lambda x, y, z: np.where((y > 1.06) & (z < -1.10) & (z > S.front + .13) & (np.abs(x) > .6), np.abs(x) - (.880 + .036 * step(-2.4, -1.2, z)), 1.),
            lambda x, y, z: np.where((z < -2.2) & (np.abs(x) < .89), y - 1.110, 1.),
            lambda x, y, z: np.where((y > 1.16) & (z < -.95) & (z > -1.5) & (np.abs(x) < .92), z + 1.225 - .10 * x * x, 1.)]
    gate = [lambda x, y, z: np.where((z > 2.25 - .44 * np.maximum(y - 1.36, 0)) & (y > .74) & (y < 1.80), np.abs(x) - (.845 - .24 * np.maximum(y - 1.36, 0)), 1.),
            lambda x, y, z: np.where((z > 2.3) & (np.abs(x) < .845), y - .745, 1.)]
    model = Model('trooper', wheels=[[.862 * s, S.rf, z] for z in (S.zf, S.zr) for s in (-1, 1)])
    # The deep rear bumper and the lower nose are bare dark plastic.
    bumper = lambda x, y, z: np.where(z > 1.9, y - .70, 1.)

    def tone(m):
        # Only the bonnet is white.
        x, y, z = m.centre().T
        lid = (np.abs(x) < .880 + .036 * step(-2.4, -1.2, z)) & (z < -1.225 + .10 * x * x) & (z > -2.75) & (y > 1.110)
        m.paint(lid, PAINT2)
        m.cut(bumper)
        m.paint(m.at(bumper) < 0, TRIM)
        m.cut(bezel)
        m.paint(m.at(bezel) < 0, GLOSS)
    lamps_ = dict(brake=lens(1.150, 1.330), reverse=lens(1.050, 1.135), turn=lens(.920, 1.035))
    m, part, out, glass, lip = shell(model, S, ((0, .35, -2.74), (1.08, 2.02, 2.74)), S.opening(.070), (day, wind, back),
                                     dict(head=lamp, run=run, **lamps_, grille=grille, jaw=jaw, recess=recess), [side(q, .7) for q in doors] + hood + gate,
                                     posts=posts, sill=.47, h=.0145, paint=tone, edged=('head', 'run', 'grille', 'recess'), privacy=.10)
    # The rounder tail costs triangles; more play in it and in the far wheels
    # pays for them.
    out.head['err'], glass.head['err'] = [.0016, .012, .08], [.0013, .008, .05]
    wells(model, S, m, lip, out, .60, GLOSS, .13)
    fine = model.part('fine', err=(.0008, .004, .02), far=1)
    lamps = model.part('lamps', err=(.0006, .004, .02), far=1)
    for k in ('head', 'run'):
        w = part[k]
        glass.mesh(w, GLASS)
        off = np.array([-.01, 0, .06])
        out.wall(w, 0, GLOSS, lambda p: p + off)
        out.tris(w.p[w.t] + off, w.n[w.t], GLOSS)
    lamps.tube(BOWL, [on(B, x=x, y=y, side=-1) + [0, 0, .014] for x, y in ((.62, 1.020), (.72, 1.022), (.82, 1.025), (.89, 1.028))], .010, 6)
    lamps.tube(BOWL, [on(B, x=x, y=y, side=-1) + [0, 0, .016] for x, y in ((.835, .935), (.835, .86), (.825, .79))], .008, 6)
    for x, y in ((.715, .895), (.715, .822), (.785, .895), (.785, .822)):
        p = on(B, x=x, y=y, side=-1) + [0, 0, .03]
        lamps.box(BOWL, p + [0, 0, .015], (.060, .060, .04), .010)
        lamps.lathe([GLOSS, CLEAR], [(-.004, .024), (.004, .022), (.012, 0)], p + [0, 0, -.004], (.05, 0, -1.), 12)
    for k, mat in (('brake', TAIL), ('reverse', CLEAR), ('turn', TAIL)):
        out.inset(part[k], .005, mat, GLOSS)
    recessed(out, part, dict(grille=(.08, UNDER, GLOSS), jaw=(.07, UNDER, TRIM), recess=(-.028, PAINT, PAINT)))
    for i in range(7):
        y = .765 + .050 * i
        bar = np.array([on(B, x=x, y=y, side=-1) + [0, 0, .012] for x in np.linspace(0, .515, 7)])
        fine.grid(np.array([bar + o for o in ([0, .012, .03], [0, .009, 0], [0, -.009, 0], [0, -.012, .03])]), GLOSS)
    ring = [on(B, x=x, y=y, side=-1) + [0, 0, -.002] for x, y in ((0, .738), (.51, .738), (.540, .76), (.530, .92), (.520, 1.060), (.49, 1.083), (0, 1.083))]
    fine.tube(GLOSS, ring, .010, 6)
    for k in range(3):
        fine.tube(TRIM, [on(B, x=x, y=.505 + .038 * k, side=-1) + [0, 0, .03] for x in np.linspace(0, .57, 6)], .007, 5)
    # Bright line under the glass, roof rails, running boards, handles.
    fine.grid(spread(B, -1.0, 1.98, lambda z: belt(z) - .006, ([-.004, .013, 0], [.007, .009, 0], [.008, -.002, 0], [-.002, -.008, 0]), 20), CHROME, flip=True)
    rail_ = [on(B, x=x, z=z) + [0, up, 0] for x, z, up in ((.74, -.10, 0), (.74, .12, .036), (.735, .7, .036), (.70, 1.4, .036), (.655, 2.0, .032), (.635, 2.22, 0))]
    fine.tube(GLOSS, smooth(rail_, 4), .017, 7)
    fine.tube(TRIM, smooth([(.90, .48, -1.00), (1.03, .420, -.92), (1.048, .410, -.6), (1.048, .410, .6), (1.03, .420, .92), (.90, .48, 1.00)], 5), .046, 8)
    fine.box(CHECKER, (1.048, .458, 0), (.088, .006, 1.68), .002)
    for z, y in ((-.045, 1.165), (.90, 1.172)):
        handle(fine, B, z, y, .026, .10, PAINT)
    # Flat black lips round the arches square them up.
    for zc in (S.zf, S.zr):
        a = np.linspace(-.02, pi + .02, 25)
        k = (np.abs(np.sin(a)) ** S.square + np.abs(np.cos(a)) ** S.square) ** (-1 / S.square) * (S.rf + .092)
        run_ = [on(B, y=float(np.clip(S.rf + r * np.sin(t), .44, 1.2)), z=float(zc + r * np.cos(t))) + [.004, 0, 0] for t, r in zip(a, k)]
        fine.tube(TRIM, run_, .024, 6, flat=.5)
    mirror(model, (1.150, 1.385, -.86), (.120, .105, .062), [([(.955, 1.295, -.85), (1.01, 1.315, -.855), (1.06, 1.335, -.86)], [.038, .030, .028])], .04)
    wipe = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    for x0, x1, lift in ((-.72, .02, 0), (.02, .70, .024)):
        wipe.tube(TRIM, [on(B, x=x, z=-1.155 + .10 * x * x + lift) + [0, .010, 0] for x in np.linspace(x0, x1, 7)], .006, 5)
    fine.grid(np.array([[on(B, x=x, z=-1.222 + .10 * x * x + q) + [0, .0015, 0] for x in np.linspace(0, .90, 9)] for q in (.012, .055)]), TRIM, flip=True)
    # Tail: a step along the bumper, the hitch, a lip over the glass with the
    # third brake lamp in it, and the exhaust.
    fine.box(TRIM, (.47, .655, 2.700), (.94, .150, .070), .022)
    fine.box(CHECKER, (.42, .733, 2.690), (.78, .006, .075), .002)
    fine.box(UNDER, (.055, .545, 2.690), (.11, .085, .06), .010)
    fine.box(CLEAR, (.60, .655, 2.737), (.11, .040, .008), .003)
    high = on(B, x=0, z=2.36)[1] - .012

    def over(x):
        # The lip runs on from the roof past the pillar, then closes on it.
        u = x / .70
        a, c = on(B, x=x, z=2.18), np.array([x, high - .050 * u * u, 2.530 - .095 * u ** 3])
        return a, (a + c) / 2 + [0, .010, 0], c, c - [0, .024, .005], on(B, x=x, y=float(c[1]) - .045)
    tip = on(B, x=.738, y=high - .075)
    lip_ = np.array([over(x) for x in (0, .14, .28, .40, .50, .58, .65, .70)] + [[tip] * 5]).transpose(1, 0, 2)
    fine.grid(lip_[:3] + [0, .002, 0], PAINT, flip=True)
    fine.grid(lip_[2:], PAINT, flip=True)
    lamps.tube(TAIL, [(p + q) / 2 for p, q in zip(lip_[2][:3], lip_[3][:3])], .009, 5)
    fine.tube(CHROME, smooth([(.66, .43, 2.1), (.70, .420, 2.45), (.72, .410, 2.66)], 4), .034, 10)
    # Patrol gear.
    top = lambda x, z: on(B, x=x, z=z)[1]
    lightbar(model.part('bar', mirror=False, err=(.0006, .003, .010)), top, .05, .68, .115)
    push = model.part('push', err=(.001, .005, .02), far=1)
    pushbar(push, -2.745, .15, .44, .79, .34)
    for x in np.linspace(.05, .37, 5):
        push.tube(TRIM, [(x, .66, -2.80), (x, 1.10, -2.80)], .007, 5)
    extra = model.part('extra', mirror=False, err=(.0008, .004, .02), far=1)
    spotlight(extra, np.array([-.955, 1.365, -.97]))
    for x, z, h in ((.35, 1.6, .52), (-.35, 1.6, .34), (0, 2.1, .22)):
        t = top(abs(x), z)
        extra.lathe(TRIM, [(0, .022), (.02, .018), (.04, .006)], (x, t - .004, z), (0, 1, 0), 10)
        extra.tube(TRIM, [(x, t + .03, z), (x, t + .03 + h, z + .10)], [.004, .0025], 5)
    cage(model.part('cage', err=(.001, .01, .03), far=0), .52, 1.28, 1.86, .88, .76)
    words = plate_pair(model, B, .875, 1.015, (.600,), rear_z=on(B, x=0, y=.945)[2] - .028)
    for s in (-1, 1):
        letter(words, B, TROOPER, -1.84, -1.00, 1.075, 1.180, s, 12, .006)
        letter(words, B, TEXAS, -.74, -.12, .690, 1.155, s, 12, .007, rows=8)
        letter(words, B, HIGHWAY, -.82, -.04, .545, .675, s, 10, .006)
        letter(words, B, UNIT, 2.10, 2.40, 1.10, 1.25, s, 6)
    across(words, B, TROOPER, -.42, .42, 1.120, 1.225, 1)
    cabin(model, .80, .61, 1.31, -.18, screen=(0, .30, .18), dash_y=1.275, w=.90, mat=SEAT)
    spoke_wheel(model, 'wheel', S.rf, .290, None, 12, GLOSS, STEEL, .020, .70)
    model.parts[-1].head['err'][2] = .04
    return model


if __name__ == '__main__':
    build().save(sys.argv[1])
