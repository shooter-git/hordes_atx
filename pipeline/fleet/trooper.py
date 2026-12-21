"""The Texas Highway Patrol's full-size SUV: long, tall and square, black but
for its white bonnet. The state's outline and lettering are drawn, the seal
left off."""
import sys

from carbody import *
from police import cage, lightbar, pushbar, spotlight


def form():
    return Shape(
        breadth=spline((-2.75, .93), (-2.45, .985), (-2.1, 1.012), (-1.535, 1.026), (-.9, 1.016), (0, 1.014), (1.0, 1.016), (1.535, 1.026), (2.2, 1.012), (2.75, .985)),
        tuck=spline((.30, .10), (.38, .04), (.48, .012), (.64, .0), (.85, .0), (1.0, .006), (1.12, .020), (1.26, .055)),
        shoulder=spline((-2.7, 1.06), (-1.5, 1.115), (0, 1.13), (2.7, 1.15)),
        deck=spline((-2.8, 1.04), (-2.66, 1.110), (-2.45, 1.160), (-2.1, 1.190), (-1.6, 1.208), (-1.2, 1.215), (-.6, 1.21), (.6, 1.22), (2.8, 1.23)),
        nose=spline((.26, .18), (.36, .085), (.48, .025), (.62, .0), (.78, .0), (.94, .012), (1.06, .040), (1.16, .11), (1.28, .28)),
        tail=spline((.26, .20), (.40, .08), (.54, .02), (.7, .0), (1.0, .005), (1.2, .02), (1.3, .03)),
        roof=spline((-1.45, 1.05), (-1.22, 1.205), (-1.0, 1.375), (-.78, 1.545), (-.58, 1.690), (-.38, 1.795), (-.12, 1.862), (.2, 1.890), (.8, 1.905), (1.5, 1.900), (2.1, 1.888), (2.45, 1.870), (2.65, 1.84)),
        rail=spline((1.0, .985), (1.22, .948), (1.4, .902), (1.6, .845), (1.78, .790), (1.95, .72)),
        front=-2.675, rear=2.675, zf=-1.535, zr=1.535, rf=.412, rr=.412, cowl=-1.20, waist=.70, foot=.33, base=1.12, middle=.4, wrap=.05,
        bow=(.17, 4.0), stern=(.10, 5.0), scoop=.014, hollow=.008, crease=.20, crown=.030, power=.022, flare=.022,
        round=dict(front=.20, rear=.12, top=.09, foot=.04, roof=.13, join=.03), back=(2.665, .16, .10), wall=.95, lean=.80)


def build():
    S = form()
    B = S.body
    belt = spline((-1.4, 1.225), (0, 1.245), (2.7, 1.262))
    day = S.daylight(belt, .105, front=-1.03, rear=(2.44, 1.3, .98, .20))
    post = lambda a, b: lambda x, y, z: (z - (a + (b - a) * (y - 1.25) / .5)) * .97
    posts = [post(.055, .0), post(.145, .09), post(1.075, 1.02), post(1.185, 1.13)]
    wind = S.windscreen(-.50, -1.18, bow=.10)
    back = rear_shape([(-.76, 1.29), (.76, 1.29), (.66, 1.74), (-.66, 1.74)], .06, 2.2)
    grille = front_shape([(-.50, 1.005), (-.53, .70), (.53, .70), (.50, 1.005)], .04, -2.1)
    jaw = front_shape([(-.66, .565), (-.58, .42), (.58, .42), (.66, .565)], .03, -2.1)

    def lamp(x, y, z):
        u = np.abs(x) + .7 * np.maximum(z - S.front - .16, 0)
        g = smax(np.abs(y - .925 - .03 * (u - .7)) - .055, .575 - u, .02)
        return np.where(z < -1.9, smax(g, u - 1.12, .02), 1.)
    run = lambda x, y, z: np.where(z < -1.9, smax(np.abs(y - .79) - .070, np.abs(np.abs(x) - .715) - .105, .03), 1.)
    tail_shape = poly(rounded([(2.34, .92), (2.9, .92), (2.9, 1.52), (2.50, 1.52), (2.44, 1.20)], .03))
    tail = lambda x, y, z: np.where((np.abs(x) > .70) & (z > 2.0), smax(tail_shape(z, y), .80 - .30 * np.maximum(y - 1.2, 0) - np.abs(x), .012), 1.)
    recess = rear_shape([(-.28, .80), (.28, .80), (.26, .985), (-.26, .985)], .03, 2.2)
    doors = [line(smooth([(-.965, .46), (-1.0, .62), (-1.0, .92), (-.975, 1.12), (-.965, 1.24)], 6)),
             line([(.10, .42), (.105, 1.24), (.045, 1.80)]),
             line(smooth([(.965, .46), (.99, .66), (1.06, .90), (1.13, 1.08), (1.145, 1.26)], 6)),
             line([(-.965, .455), (.965, .455)])]
    hood = [lambda x, y, z: np.where((y > .98) & (z < -1.10) & (z > S.front + .13) & (np.abs(x) > .6), np.abs(x) - (.860 + .040 * step(-2.4, -1.2, z)), 1.),
            lambda x, y, z: np.where((z < -2.2) & (np.abs(x) < .87), y - 1.022, 1.),
            lambda x, y, z: np.where((y > 1.1) & (z < -.95) & (z > -1.5) & (np.abs(x) < .90), z + 1.225 - .10 * x * x, 1.)]
    gate = [lambda x, y, z: np.where((z > 2.3) & (y > .66), np.abs(x) - (.80 - .12 * step(1.2, 1.75, y)), 1.),
            lambda x, y, z: np.where((z > 2.3) & (np.abs(x) < .80), y - .665, 1.)]
    model = Model('trooper', wheels=[[.862 * s, S.rf, z] for z in (S.zf, S.zr) for s in (-1, 1)])

    def tone(m):
        # Only the bonnet is white.
        x, y, z = m.centre().T
        lid = (np.abs(x) < .860 + .040 * step(-2.4, -1.2, z)) & (z < -1.225 + .10 * x * x) & (z > -2.75) & (y > 1.022)
        m.paint(lid, PAINT2)
    m, part, out, glass, lip = shell(model, S, ((0, .30, -2.74), (1.08, 1.96, 2.74)), S.opening(.075), (day, wind, back),
                                     dict(head=lamp, run=run, tail=tail, grille=grille, jaw=jaw, recess=recess), [side(q, .7) for q in doors] + hood + gate,
                                     posts=posts, sill=.42, h=.0145, paint=tone, edged=('head', 'run', 'tail', 'grille', 'recess'))
    wells(model, S, m, lip, out, .60, GLOSS, .09)
    fine = model.part('fine', err=(.0008, .004, .02), far=1)
    lamps = model.part('lamps', err=(.0006, .004, .02), far=1)
    for k in ('head', 'run'):
        w = part[k]
        glass.mesh(w, GLASS)
        off = np.array([-.01, 0, .06])
        out.wall(w, 0, GLOSS, lambda p: p + off)
        out.tris(w.p[w.t] + off, w.n[w.t], GLOSS)
    lamps.tube(BOWL, [on(B, x=x, y=y, side=-1) + [0, 0, .014] for x, y in ((.60, .925), (.70, .930), (.80, .934), (.87, .938))], .010, 6)
    lamps.tube(BOWL, [on(B, x=x, y=y, side=-1) + [0, 0, .016] for x, y in ((.815, .855), (.815, .79), (.80, .73))], .008, 6)
    for x in (.665, .755):
        p = on(B, x=x, y=.79, side=-1) + [0, 0, .03]
        lamps.box(BOWL, p + [0, 0, .015], (.075, .085, .04), .010)
        lamps.lathe([GLOSS, CLEAR], [(-.004, .028), (.004, .026), (.012, 0)], p + [0, 0, -.004], (.05, 0, -1.), 12)
    out.inset(part['tail'], .004, TAIL, GLOSS)
    recessed(out, part, dict(grille=(.08, UNDER, GLOSS), jaw=(.07, UNDER, TRIM), recess=(-.028, PAINT, PAINT)))
    for i in range(6):
        y = .725 + .050 * i
        bar = np.array([on(B, x=x, y=y, side=-1) + [0, 0, .012] for x in np.linspace(0, .505, 7)])
        fine.grid(np.array([bar + o for o in ([0, .012, .03], [0, .009, 0], [0, -.009, 0], [0, -.012, .03])]), GLOSS)
    ring = [on(B, x=x, y=y, side=-1) + [0, 0, -.002] for x, y in ((0, .698), (.50, .698), (.528, .72), (.515, .86), (.500, .985), (.47, 1.008), (0, 1.008))]
    fine.tube(GLOSS, ring, .010, 6)
    for k in range(3):
        fine.tube(TRIM, [on(B, x=x, y=.45 + .038 * k, side=-1) + [0, 0, .03] for x in np.linspace(0, .57, 6)], .007, 5)
    # Bright line under the glass, roof rails, running boards, handles.
    fine.grid(spread(B, -1.0, 2.36, lambda z: belt(z) - .006, ([-.004, .013, 0], [.007, .009, 0], [.008, -.002, 0], [-.002, -.008, 0]), 22), CHROME, flip=True)
    rail_ = [on(B, x=.70, z=z) + [0, .035 if .1 < z < 2.2 else .0, 0] for z in (-.15, .10, .7, 1.4, 2.1, 2.35)]
    fine.tube(GLOSS, smooth(rail_, 4), .017, 7)
    fine.tube(TRIM, smooth([(.90, .42, -1.02), (1.02, .365, -.94), (1.035, .355, -.6), (1.035, .355, .6), (1.02, .365, .94), (.90, .42, 1.02)], 5), .045, 8)
    fine.box(CHECKER, (1.035, .402, 0), (.085, .006, 1.7), .002)
    for z, y in ((-.045, 1.090), (.93, 1.100)):
        handle(fine, B, z, y, .026, .10, PAINT)
    mirror(model, (1.135, 1.300, -.86), (.120, .095, .060), [([(.94, 1.225, -.85), (1.0, 1.24, -.855), (1.05, 1.26, -.86)], [.036, .028, .026])], .04)
    wipe = model.part('wiper', mirror=False, err=(.0008, .004, .02), far=0)
    for x0, x1, lift in ((-.72, .02, 0), (.02, .70, .024)):
        wipe.tube(TRIM, [on(B, x=x, z=-1.155 + .10 * x * x + lift) + [0, .010, 0] for x in np.linspace(x0, x1, 7)], .006, 5)
    fine.grid(np.array([[on(B, x=x, z=-1.222 + .10 * x * x + q) + [0, .0015, 0] for x in np.linspace(0, .88, 9)] for q in (.012, .055)]), TRIM, flip=True)
    fine.box(TRIM, (.42, .60, 2.70), (.84, .11, .05), .015)
    fine.box(CHECKER, (.42, .658, 2.675), (.80, .006, .09), .002)
    fine.tube(CHROME, smooth([(.66, .40, 2.1), (.70, .385, 2.45), (.72, .375, 2.68)], 4), .036, 10)
    # Patrol gear.
    top = lambda x, z: on(B, x=x, z=z)[1]
    lightbar(model.part('bar', mirror=False, err=(.0006, .003, .010)), top, .05, .66, .115)
    push = model.part('push', err=(.001, .005, .02), far=1)
    pushbar(push, -2.745, .12, .44, .74, .34)
    for x in np.linspace(.05, .37, 5):
        push.tube(TRIM, [(x, .60, -2.80), (x, 1.02, -2.80)], .007, 5)
    extra = model.part('extra', mirror=False, err=(.0008, .004, .02), far=1)
    spotlight(extra, np.array([-.945, 1.29, -.97]))
    for x, z, h in ((.35, 1.6, .52), (-.35, 1.6, .34), (0, 2.1, .22)):
        t = top(abs(x), z)
        extra.lathe(TRIM, [(0, .022), (.02, .018), (.04, .006)], (x, t - .004, z), (0, 1, 0), 10)
        extra.tube(TRIM, [(x, t + .03, z), (x, t + .03 + h, z + .10)], [.004, .0025], 5)
    cage(model.part('cage', err=(.001, .01, .03), far=0), .52, 1.22, 1.80, .88, .72)
    words = plate_pair(model, B, .82, .96, (.545,), rear_z=on(B, x=0, y=.89)[2] - .028)
    for s in (-1, 1):
        letter(words, B, TROOPER, -1.80, -1.02, .985, 1.0825, s, 12, .006)
        letter(words, B, TEXAS, -.74, -.12, .625, 1.09, s, 12, .006)
        letter(words, B, HIGHWAY, -.82, -.04, .485, .615, s, 10, .006)
        letter(words, B, UNIT, 2.02, 2.28, 1.02, 1.15, s, 6)
    across(words, B, TROOPER, -.42, .42, 1.055, 1.16, 1)
    cabin(model, .74, .55, 1.24, -.18, screen=(0, .30, .18), dash_y=1.21, w=.90, mat=SEAT)
    spoke_wheel(model, 'wheel', S.rf, .275, None, 12, GLOSS, STEEL, .020, .70)
    return model


if __name__ == '__main__':
    build().save(sys.argv[1])
