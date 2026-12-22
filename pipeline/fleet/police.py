"""What turns the sedan into an Austin Police patrol car: added on top of
sedan.bin. Black, with white front and rear doors; the shield is our own."""
from carbody import *
import sedan


def lightbar(p, top, z0, half=.60, deep=.125):
    """A slim clear bar that only shows its colours when it flashes."""
    y = top(0, z0) + .052
    lens = lambda x0, x1: lambda x, h, z: smax(smax(np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2, np.abs(z - z0) - deep + .10 * np.maximum(np.abs(x) - half * .66, 0) + .9 * np.maximum(h - y - .035, 0), .03), smax(y + .012 - h, h - y - .066, .012), .03)
    for x0, x1, mat in ((-half, -.105, STROBE_RED), (.105, half, STROBE_BLUE)):
        s = surface(lens(x0, x1), (x0 - .02, y - .01, z0 - deep - .035), (x1 + .02, y + .09, z0 + deep + .035), .009, half=False)
        s.mat[:] = mat
        p.mesh(s)
        for k in range(1, 5):
            x = x0 + (x1 - x0) * k / 5
            p.box(GLOSS, (x, y + .038, z0), (.010, .060, 2 * deep - .006), .002)
    p.box(GLOSS, (0, y + .038, z0), (.22, .056, 2 * deep - .05), .012)
    p.box(TRIM, (0, y + .002, z0), (2 * half - .02, .022, 2 * deep - .04), .008)
    for s in (-1, 1):
        p.box(CLEAR, (s * .058, y + .042, z0 - deep + .022), (.075, .030, .006), .003)
        x = s * half * .84
        h = top(x, z0)
        p.box(TRIM, (x, (h + y) / 2, z0), (.05, y - h + .02, .14), .006)


def pushbar(p, z, lift=0., wide=.36, tall=.62, low=.30):
    """Two tall hoops joined by bars, the bumper's own height and half again."""
    top, foot = low + tall + lift, low + lift
    hoop = lambda x: smooth([(x, foot + .06, z + .10), (x, foot, z + .03), (x, foot + .02, z - .035), (x, (top + foot) / 2, z - .060), (x, top - .06, z - .040), (x, top, z + .025), (x, top - .05, z + .10)], 5)
    for x in (wide - .045, wide + .045):
        p.tube(TRIM, hoop(x), .021, 8)
    for y in np.linspace(foot + .08, top - .08, 4):
        p.box(TRIM, (wide, y, z - .046), (.10, .030, .030), .008)
    for y, r in ((foot + .10, .018), ((top + foot) / 2 - .02, .018), (top - .12, .018)):
        p.tube(TRIM, [(0, y, z - .045), (wide, y, z - .045)], r, 8)
    p.box(TRIM, (wide, foot + .16, z + .12), (.045, .10, .22), .010)
    p.box(STROBE_BLUE, (.15, (top + foot) / 2 + .055, z - .058), (.11, .032, .028), .006)


def spotlight(p, q):
    p.lathe([GLOSS, GLOSS, CHROME, CLEAR], [(-.075, 0), (-.065, .035), (-.01, .062), (.012, .062), (.004, 0)], q + [-.05, .05, -.02], (-.12, .05, -1), 16)
    p.tube(CHROME, [q + [.07, -.05, .05], q + [-.03, .0, .02]], .012, 6)


def steel_wheel(model, r, width, at=None, holes=8):
    """A pressed steel wheel, black, with a small bright cap."""
    t = model.part('wheel', mirror=False, kind='wheel', err=(.0010, .005, .020), at=at)
    w, rim, g = width / 2, r * .70, r - .007
    tread = [(-w, r - .03), (-w + .012, r - .006), (-w * .62, r), (-w * .60, g), (-w * .46, g), (-w * .44, r), (-w * .10, r), (-w * .08, g), (w * .08, g), (w * .10, r), (w * .44, r), (w * .46, g), (w * .60, g), (w * .62, r), (w - .012, r - .006), (w, r - .028)]
    t.lathe(TYRE, [(-w + .03, rim - .02), (-w + .01, rim), (-w - .004, r - .06)] + tread + [(w + .006, r - .055), (w + .003, rim + .022), (w - .012, rim + .004)], n=44, sharp=30)
    t.lathe([GLOSS, GLOSS, GLOSS, GLOSS], [(w - .014, rim + .006), (w + .002, rim), (w - .004, rim - .012), (w - .045, rim - .022), (-w + .04, rim - .024)], n=44, sharp=40)
    n = holes * 6
    a = 2 * pi * np.arange(n + 1) / n
    x = w - .040
    rows = [(x + .004, rim - .022), (x + .010, rim * .80), (x + .026, rim * .60), (x + .030, rim * .42), (x + .012, rim * .30)]
    P = np.array([[(d, q * np.cos(b), q * np.sin(b)) for b in a] for d, q in rows])
    for i in range(4):
        if i == 1:
            for j in range(n):
                if j % 6 in (2, 3):
                    for e, fl in ((j, False), (j + 1, True)):
                        if (e % 6 == 2) or (e % 6 == 4):
                            edge = P[i:i + 2, e]
                            t.grid(np.array([edge, edge - [.02, 0, 0]]), GLOSS, flip=fl)
                    continue
                t.grid(P[i:i + 2, j:j + 2], GLOSS)
        else:
            t.grid(P[i:i + 2], GLOSS)
    t.lathe(UNDER, [(x - .05, rim - .024), (x - .06, 0)], n=20)
    t.lathe([CHROME] * 5, [(x + .010, rim * .30), (x + .030, rim * .285), (x + .046, rim * .22), (x + .052, rim * .10), (x + .052, 0)], n=24)
    for i in range(5):
        b = 2 * pi * (i + .5) / 5
        t.lathe(STEEL, [(-.004, .010), (.010, .009), (.012, 0)], (x + .026, rim * .365 * np.cos(b), rim * .365 * np.sin(b)), n=6)
    return t


def cage(p, z, y0, y1, w0, w1, n=6):
    at = lambda u, y: u * (w0 + (w1 - w0) * (y - y0) / (y1 - y0))
    for i in range(n):
        u = (i + .5) / n
        p.tube(STEEL, [(at(u, y0), y0, z), (at(u, y1), y1, z)], .005, 5)
    for y in (y0 + .01, (y0 + y1) / 2, y1):
        p.tube(STEEL, [(0, y, z), (at(1, y), y, z)], .008, 5)


def build(folder):
    B = sedan.body
    model = Model('police', wheels=[[.818 * s, .33, z] for z in (-1.43, 1.42) for s in (-1, 1)])
    top = lambda x, z: on(B, x=x, z=z)[1]
    lightbar(model.part('bar', mirror=False, err=(.0006, .003, .010)), top, .0)
    push = model.part('push', err=(.001, .005, .02), far=1)
    pushbar(push, -2.315)
    extra = model.part('extra', mirror=False, err=(.0008, .004, .02), far=1)
    spotlight(extra, np.array([-.845, 1.02, -.86]))
    for x, z, h in ((.28, 1.0, .46), (-.28, 1.0, .30)):
        t = top(x, z)
        extra.lathe(TRIM, [(0, .022), (.02, .018), (.04, .006)], (x, t - .004, z), (0, 1, 0), 10)
        extra.tube(TRIM, [(x, t + .03, z), (x, t + .03 + h, z + .10)], [.004, .0025], 5)
    cage(model.part('cage', err=(.001, .01, .03), far=0), .50, .92, 1.36, .72, .58)
    words = model.part('letters', mirror=False, err=(.002, .004, .01), far=1)
    for s in (-1, 1):
        letter(words, B, BADGE, -.815, -.645, .480, .6925, s, 4, .008)
        letter(words, B, POLICE, -.585, .495, .455, .725, s, 18, .008)
        letter(words, B, UNIT, 1.44, 1.70, .805, .935, s, 6)
    across(words, B, AUSTIN, -.32, .32, .805, .965, 1)
    # The number again at the top of the screen, for the crews overhead.
    on_top(words, B, UNIT, -.13, .13, -.455, -.345, turned=True)
    steel_wheel(model, .33, .225)
    model.save(folder)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
