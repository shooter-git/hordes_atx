"""Upgrade kits as fitted to the modelled bodies. One file; each part is a
kit's name, or name:piece for what comes and goes with the simulation."""
import sys

import bus
import sedan
import trooper
from common import *


def bolts(p, points, axis, r=.014):
    for q in points:
        p.lathe(STEEL, [(-.004, r), (.007, r * .9), (.009, 0)], q, axis, 6)


def plating(m):
    """Bus armour: welded plate over the window band, with firing slits."""
    p = m.part('armor', err=(.0015, .006, .02))
    zs = np.linspace(-4.42, 5.05, 8)
    for z0, z1 in zip(zs[:-1], zs[1:]):
        a, b = z0 + .02, z1 - .02
        for y0, y1 in ((1.52, 2.10), (2.22, 2.74)):
            sheet(p, bus.body, STEEL, a, b, y0, y1, .052, rows=4, columns=3, depth=.012)
        for z in (a + .05, b - .05):
            run = [on(bus.body, y=y, z=z) + [.062, 0, 0] for y in (1.42, 1.8, 2.16, 2.5, 2.84)]
            p.tube(STEEL, run, .020, 5)
            bolts(p, [on(bus.body, y=y, z=z + .06 * (1 if z < (a + b) / 2 else -1)) + [.052, 0, 0] for y in (1.60, 2.02, 2.30, 2.66)], (1, 0, 0))
    # Bars across the screen leave the driver a view.
    for y in (1.35, 1.62, 2.38, 2.56):
        p.tube(STEEL, [on(bus.body, x=x, y=y, side=-1) + [0, 0, -.10] for x in np.linspace(0, 1.12, 7)], .018, 6)
    for x in (.18, .54, .90, 1.10):
        p.tube(STEEL, [on(bus.body, x=x, y=y, side=-1) + [0, 0, -.115] for y in np.linspace(1.18, 2.62, 5)], .012, 5)


def plow(m):
    p = m.part('plow', err=(.0015, .006, .02))
    a = np.linspace(-.55, 1.05, 10)
    prof = np.stack([.62 + .62 * np.sin(a), -6.10 - .62 * np.cos(a) + .18], 1)
    xs = np.linspace(0, 1.48, 9)
    sweep_ = .16
    face = np.array([[(x, y, z + sweep_ * (x / 1.48) ** 2) for x in xs] for y, z in prof])
    p.grid(face, YELLOW, flip=True)
    p.grid(face + [0, 0, .025], YELLOW)
    p.tube(STEEL, face[0], .026, 6)
    p.tube(YELLOW, face[-1] + [0, 0, .012], .028, 6)
    p.tube(YELLOW, face[:, -1] + [0, 0, .012], .022, 6)
    for x in (.12, .55, .98, 1.38):
        i = np.argmin(np.abs(xs - x))
        rib = face[:, i]
        p.grid(np.array([rib + [0, 0, .02], rib + [0, 0, .11]]), YELLOW)
        p.grid(np.array([rib + [.02, 0, .02], rib + [.02, 0, .11]]), YELLOW, flip=True)
    p.tube(TRIM, [(.62, .50, -6.36), (.62, .46, -5.60)], .055, 8)
    p.tube(TRIM, [(.62, .50, -6.36), (1.05, .46, -5.62)], .035, 8)
    p.tube(TRIM, [(0, .50, -6.36), (.62, .50, -6.36)], .055, 8)
    p.tube(CHROME, [(.30, .86, -6.42), (.30, .60, -5.95)], .022, 8)
    p.tube(TRIM, [(.30, .60, -6.0), (.30, .47, -5.66)], .040, 8)
    p.box(RED, (1.30, 1.36, -6.32), (.03, .34, .03), .008)


def fortress(m):
    p = m.part('fortress', err=(.0015, .008, .025))
    top, half, z0, z1 = 3.44, 1.36, -5.70, 5.15
    n = 9
    for i in range(n):
        x0, x1 = half * i / n, half * (i + 1) / n
        p.box(DECK, ((x0 + x1) / 2, top, (z0 + z1) / 2), (x1 - x0 - .010, .045, z1 - z0 - .03 * (i % 3)), .006)
    for z in np.linspace(z0 + .3, z1 - .3, 9):
        p.box(STEEL, (half / 2, top - .055, z), (half, .06, .07), .008)
    r = .023
    for h in (.32, .62, .95):
        p.tube(STEEL, [(0, top + h, z0 + .05), (half - .10, top + h, z0 + .05), (half - .04, top + h, z0 + .11), (half - .04, top + h, z1 - .11), (half - .10, top + h, z1 - .05), (0, top + h, z1 - .05)], r if h > .9 else r * .7, 6)
    zs = np.linspace(z0 + .08, z1 - .08, 9)
    for z in zs:
        p.tube(STEEL, [(half - .04, top - .05, z), (half - .04, top + .95, z)], r, 6)
    for x in (.05, .70):
        for z in (z0 + .05, z1 - .05):
            p.tube(STEEL, [(x, top - .05, z), (x, top + .95, z)], r, 6)
    # Shields of ply and sheet, sandbags at the corners.
    for a, b, mat in ((0, 1, DECK), (2, 3, SILVER), (5, 6, DECK), (7, 8, SILVER)):
        zc, w = (zs[a] + zs[b]) / 2, zs[b] - zs[a] - .05
        p.box(mat, (half - .075, top + .40, zc), (.022, .66, w), .005)
    g = np.random.default_rng(5)
    for c, k in ((z0 + .75, 4), (z1 - .75, 4)):
        for row in range(3):
            for i in range(k - row % 2):
                p.box(CREAM, (half - .26 + .02 * g.uniform(-1, 1), top + .085 + .115 * row, c + (i - k / 2 + .5 * (row % 2)) * .42), (.27, .125, .43), .055, turn(0, .08 * g.uniform(-1, 1)))
    # Rope ladders down both flanks.
    for zc in (-1.5, 2.3):
        for d in (-.22, .22):
            p.tube(CREAM, smooth([(half - .03, top + .05, zc + d), (half + .04, top - .10, zc + d), (1.31, 2.4, zc + d), (1.315, 1.2, zc + d), (1.32, .30, zc + d)], 3), .015, 5)
        for y in np.arange(.40, 3.35, .33):
            p.box(DECK, (1.33 + .05 * (y > 3.1), y, zc), (.045, .035, .50), .008)


def hose(m):
    p = m.part('hose', mirror=False, err=(.001, .005, .016))
    z = -1.2
    p.lathe([TRIM, TRIM, CHROME, CHROME, CHROME], [(2.62, 0), (2.62, .13), (2.70, .13), (2.72, .075), (3.14, .070), (3.16, .10), (3.26, .10), (3.28, 0)], (0, 0, z), (0, 1, 0), 18)
    q = np.array([0, 3.32, z])
    p.tube(CHROME, smooth([q + [0, -.05, 0], q + [.16, .02, 0], q + [.16, .10, .02], q + [0, .10, -.04]], 5), .055, 10)
    aim = np.array([0, np.sin(.25), -np.cos(.25)])
    b = q + [0, .10, -.04]
    p.lathe([CHROME, CHROME, RED, RED, TRIM, TRIM, UNDER], [(0, .05), (.10, .062), (.55, .042), (.56, .060), (.70, .060), (.71, .072), (.80, .078), (.78, .035), (.70, 0)], b, aim, 16)
    p.tube(TRIM, [b + [0, .02, .02], b + [.0, .13, .22]], .014, 6)
    p.tube(TRIM, [b + [-.16, .13, .22], b + [.16, .13, .22]], .016, 6)
    for k in range(5):
        a = 2 * pi * np.arange(28) / 28
        r = .16 + .062 * k
        p.tube(RED, np.stack([-.62 + r * np.cos(a), 0 * a + 2.80 + .01 * (k % 2), z + .15 + r * np.sin(a) * .85], 1), .032, 6, closed=True)


def aerial(m):
    p = m.part('ladder', mirror=False, err=(.0012, .006, .02))
    z = 3.16
    p.lathe([TRIM, STEEL, STEEL, STEEL], [(2.70, .42), (3.12, .42), (3.13, .50), (3.24, .50), (3.24, 0)], (0, 0, z), (0, 1, 0), 28)
    for s in (-1, 1):
        p.box(RED, (s * .50, 3.40, z), (.05, .44, .55), .02)
        p.tube(CHROME, [(s * .44, 3.26, z - .30), (s * .44, 3.46, z - 1.35)], .035, 8)
    for w, y0, a, b in ((.84, 3.48, 3.30, -4.05), (.64, 3.60, 3.0, -4.30)):
        for s in (-1, 1):
            lo, hi = np.array([s * w / 2, y0, a]), np.array([s * w / 2, y0, b])
            p.tube(SILVER, [lo, hi], .032, 6)
            p.tube(SILVER, [lo + [0, .24, 0], hi + [0, .24, .3]], .024, 6)
            n = 14
            for i in range(n):
                u, v = lo + (hi - lo) * i / n, lo + (hi - lo) * (i + .5) / n
                w_ = lo + (hi - lo) * (i + 1) / n
                p.tube(SILVER, [u, v + [0, .24, 0], w_], .012, 4, cap=False)
        for t in np.arange(b + .15, a, .33):
            p.tube(SILVER, [(-w / 2, y0, t), (w / 2, y0, t)], .017, 5, cap=False)


def foam(m):
    p = m.part('foam', mirror=False, err=(.001, .006, .02))
    c = np.array([.78, 3.0, 1.2])
    dome = [(-.80 + .14 * (1 - np.cos(t)), .24 * np.sin(t)) for t in np.linspace(0, pi / 2, 7)]
    p.lathe(WHITE, dome + [(-a, r) for a, r in dome[::-1]], c, (0, 0, 1), 24)
    for z in (-.45, .45):
        p.lathe(TRIM, [(z - .03, .243), (z - .028, .252), (z + .028, .252), (z + .03, .243)], c, (0, 0, 1), 24)
        p.box(TRIM, c + [0, -.25, z], (.40, .06, .08), .01)
    p.lathe([CHROME, RED, RED], [(.22, .05), (.28, .05), (.281, .075), (.30, .075), (.30, 0)], c + [0, 0, -.2], (0, 1, 0), 14)
    p.box(RED, c + [.235, 0, 0], (.012, .16, .55), .004)
    p.tube(YELLOW, smooth([c + [0, -.1, .80], c + [0, -.1, .96], c + [.2, -.35, 1.0], c + [.38, -.6, 1.0]], 4), .028, 7)


def ram(m):
    """The troopers'. The city's car has a guard of its own to build on: wrap."""
    p = m.part('bumper', err=(.001, .005, .016))
    f = lambda x, y, z: smax(smax(np.abs(y - .52) - .155 - .02 * np.cos(x * 7), np.abs(z + 2.46 - .34 * np.maximum(np.abs(x) - .45, 0) ** 1.4 - .15 * (y - .52)) - .035, .03), np.abs(x) - .92, .04)
    s = surface(f, (0, .33, -2.55), (.96, .72, -2.18), .011)
    s.mat[:] = TRIM
    s.seam(lambda x, y, z: np.abs(y - .52) - .085, .012)
    p.mesh(s)
    for x in (.20, .52):
        p.box(TRIM, (x, .70, -2.445), (.055, .56, .06), .015)
        p.box(RUBBER, (x, .70, -2.482), (.040, .46, .018), .006)
        p.box(STEEL, (x, .42, -2.28), (.06, .10, .34), .010)
    p.tube(TRIM, smooth([(0, .97, -2.44), (.52, .97, -2.44), (.72, .92, -2.40), (.82, .72, -2.33), (.84, .62, -2.31)], 4), .026, 8)
    p.tube(TRIM, [(0, .82, -2.44), (.74, .82, -2.39)], .018, 6)
    for y in (.46, .58):
        bolts(p, [(x, y, -2.500 + .34 * max(x - .45, 0) ** 1.4) for x in (.34, .68)], (0, 0, -1), .018)


def wrap(m):
    """Bolted to the city car's push guard (police.py): a ram beam across the
    front of its plates, and a rail round each head lamp, as its bigger cars
    have. The lamps stay clear."""
    p = m.part('bumper', err=(.001, .005, .016))
    back = lambda x: .50 * np.maximum(np.abs(x) - .40, 0) ** 1.25
    f = lambda x, y, z: smax(smax(np.abs(y - .415) - .080, np.abs(z + 2.508 - back(x)) - .040, .03), np.abs(x) - .87, .04)
    s = surface(f, (0, .32, -2.57), (.90, .51, -2.24), .011)
    s.mat[:] = TRIM
    p.mesh(s)
    # Rubber along its face, and the bolts through to the plates.
    xs = np.linspace(.03, .80, 9)
    p.grid(np.array([[(x, .415 + dy, -2.548 - dz + back(x)) for x in xs] for dy, dz in ((-.030, -.004), (-.026, .010), (.026, .010), (.030, -.004))]), RUBBER, flip=True)
    bolts(p, [(x, y, -2.547 + back(x)) for x in (.318, .382) for y in (.360, .470)], (0, 0, -1), .013)
    for y in (.360, .470):
        p.box(STEEL, (.350, y, -2.452), (.085, .030, .050), .006)
    hoop = [(.35, .735, -2.335), (.50, .745, -2.325), (.68, .742, -2.255), (.83, .725, -2.135), (.905, .660, -2.030), (.918, .560, -2.010), (.905, .465, -2.060), (.868, .425, -2.235), (.845, .415, -2.370)]
    p.tube(TRIM, smooth(hoop, 5), .021, 9)
    p.tube(TRIM, smooth([(.35, .560, -2.330), (.52, .548, -2.330), (.72, .540, -2.235), (.86, .535, -2.105), (.915, .550, -2.018)], 5), .016, 8)
    for y, r in ((.735, .034), (.560, .028)):
        p.lathe([STEEL, STEEL], [(0, r), (.010, r), (.012, 0)], (.350, y, -2.332), (1, 0, 0), 12)


def horns(m):
    """What the kit adds to the city car's own light bar: a horn and a beacon on
    top of it, and two strobes behind the grille's edge."""
    p = m.part('lights', err=(.0008, .004, .014))
    y, z = 1.529, .05
    p.lathe([TRIM, TRIM, TRIM, UNDER, UNDER], [(-.13, .03), (-.06, .035), (.04, .085), (.05, .088), (.03, .07), (-.05, .02), (-.05, 0)], (.20, y + .098, z), (0, 0, -1), 18)
    p.box(TRIM, (.20, y + .034, z + .02), (.08, .068, .10), .012)
    p.box(TRIM, (.44, y + .012, z), (.16, .024, .12), .008)
    p.box(STROBE_BLUE, (.44, y + .046, z), (.15, .05, .10), .018)
    # A piece by itself: it goes back with the nose (src/kitArt.ts).
    p = m.part('lights:nose', err=(.0008, .004, .014))
    for x in (.24, .62):
        q = on(sedan.body, x=x, y=.705, side=-1)
        p.box(STROBE_RED, q + [0, 0, -.012], (.11, .028, .03), .008)


def lightbar(m):
    """The troopers' car has its bar already; the kit adds the horns."""
    p = m.part('lights', err=(.0008, .004, .014))
    y = on(sedan.body, x=0, z=.02)[1] + .145
    p.lathe([TRIM, TRIM, TRIM, UNDER, UNDER], [(-.13, .03), (-.06, .035), (.04, .085), (.05, .088), (.03, .07), (-.05, .02), (-.05, 0)], (.20, y + .085, .02), (0, 0, -1), 18)
    p.box(TRIM, (.20, y + .01, .04), (.08, .05, .10), .012)
    p.box(TRIM, (.44, y + .02, .0), (.16, .05, .12), .016)
    p.box(STROBE_BLUE, (.44, y + .065, .0), (.15, .05, .10), .018)


def flares(m):
    p = m.part('spikes', mirror=False, err=(.0008, .004, .014))
    y = on(sedan.body, x=0, z=1.86)[1]
    p.box(TRIM, (0, y + .030, 1.86), (.74, .05, .26), .012)
    for i in range(9):
        x = -.31 + .0775 * i
        for k in range(2):
            p.lathe([RED, RED, CREAM, CREAM], [(-.11, 0), (-.11, .017), (.07, .017), (.071, .019), (.105, .019), (.105, 0)], (x + .02 * k, y + .072 + .030 * k, 1.86), (0, 0, 1), 9)
    for x in (-.24, .24):
        p.tube(CREAM, smooth([(x, y + .02, 1.72), (x, y + .13, 1.79), (x, y + .135, 1.92), (x, y + .02, 2.0)], 4), .008, 5)


def jingle(m):
    p = m.part('jingle', mirror=False, err=(.0008, .004, .014))
    y = on(sedan.body, x=0, z=.52)[1]
    p.box(STEEL, (0, y + .02, .52), (.44, .03, .22), .010)
    for x in (-.15, .15):
        c = (x, y + .17, .52)
        p.lathe([CREAM, CREAM, RED, RED, CREAM, CREAM], [(-.17, 0), (-.16, .055), (-.06, .06), (-.02, .05), (.06, .075), (.14, .135), (.15, .14), (.145, .125), (.05, .055), (.05, 0)], c, (0, 0, -1), 20)
        p.box(STEEL, (x, y + .07, .54), (.05, .10, .04), .008)


def searchlight(m):
    p = m.part('lamp', mirror=False, err=(.0008, .004, .014))
    c = np.array([.40, 1.87, -.30])
    p.lathe([TRIM, TRIM, TRIM, CHROME, CHROME, CLEAR, CLEAR], [(-.15, 0), (-.14, .06), (-.06, .115), (.06, .125), (.075, .132), (.085, .126), (.075, .112), (.085, .06), (.088, 0)], c, (0, 0, -1), 24)
    for k in range(4):
        p.lathe(TRIM, [(-.12 + .022 * k, .08), (-.118 + .022 * k, .122), (-.112 + .022 * k, .122), (-.110 + .022 * k, .08)], c, (0, 0, -1), 20)
    p.tube(STEEL, smooth([c + [.14, 0, 0], c + [.145, -.10, .01], c + [0, -.165, .02], c + [-.145, -.10, .01], c + [-.14, 0, 0]], 5), .012, 6)
    p.lathe(TRIM, [(-.18, .05), (-.155, .045), (-.15, 0)], c, (0, 1, 0), 14)
    p.tube(TRIM, smooth([c + [0, -.02, .15], c + [.05, -.12, .24], c + [.10, -.17, .5]], 5), .008, 5)


def generator(m):
    p = m.part('generator', mirror=False, err=(.001, .005, .016))
    c = np.array([0, .77, 1.70])
    for x in (-.36, .36):
        for z in (-.25, .25):
            p.tube(YELLOW, [c + [x, .02, z], c + [x, .52, z]], .017, 8)
        p.tube(YELLOW, [c + [x, .52, -.25], c + [x, .52, .25]], .017, 8)
        p.tube(YELLOW, [c + [x, .03, -.25], c + [x, .03, .25]], .017, 8)
        p.box(RUBBER, c + [x, .01, 0], (.05, .02, .40), .005)
    for z in (-.25, .25):
        for y in (.03, .52):
            p.tube(YELLOW, [c + [-.36, y, z], c + [.36, y, z]], .017, 8)
    p.box(YELLOW, c + [0, .43, 0], (.60, .17, .40), .05)
    p.lathe([TRIM, TRIM], [(0, .04), (.025, .04), (.03, 0)], c + [-.12, .515, 0], (0, 1, 0), 14)
    p.lathe([STEEL, STEEL, TRIM], [(-.17, 0), (-.17, .13), (.12, .13), (.15, .10), (.15, 0)], c + [.12, .19, 0], (1, 0, 0), 20)
    p.box(TRIM, c + [-.18, .18, 0], (.20, .24, .26), .03)
    for k in range(5):
        p.box(STEEL, c + [-.18, .10 + .035 * k, .0], (.23, .008, .29), .002)
    p.box(PANEL, c + [.14, .22, -.235], (.34, .20, .03), .010)
    for x in (.05, .14, .23):
        p.lathe([CHROME, UNDER], [(0, .024), (.008, .022), (.004, 0)], c + [x, .20, -.250], (0, 0, -1), 12)
    p.lathe([CHROME, CHROME], [(-.10, 0), (-.10, .045), (.10, .045), (.10, 0)], c + [-.22, .22, .20], (1, 0, 0), 14)


def trailer(m):
    b = m.part('trailer', err=(.0012, .005, .016))
    z0 = 1.2 + 1.35
    b.box(STEEL, (.26, .36, z0), (.52, .06, 1.30), .012)
    b.box(CHECKER, (.26, .395, z0), (.50, .012, 1.28), .003)
    for y in (.56, .74):
        b.tube(OLIVE, [(0, y, z0 - .65), (.52, y, z0 - .65), (.52, y, z0 + .65), (0, y, z0 + .65)], .016, 6)
    for z in (-.65, -.22, .22, .65):
        b.tube(OLIVE, [(.52, .36, z0 + z), (.52, .74, z0 + z)], .016, 6)
    b.box(OLIVE, (.508, .52, z0), (.010, .28, 1.26), .003)
    b.box(OLIVE, (.26, .52, z0 - .64), (.50, .28, .010), .003)
    b.box(OLIVE, (.26, .52, z0 + .64), (.50, .28, .010), .003)
    b.tube(STEEL, [(.40, .35, z0 - .62), (.03, .34, 1.30), (0, .34, 1.18)], .022, 7)
    b.tube(STEEL, [(0, .24, z0), (.62, .24, z0)], .02, 7)
    r, x = .24, .60
    t = [(-.06, .13), (-.068, .17), (-.066, .215), (-.05, .236), (0, r), (.05, .236), (.066, .215), (.068, .17), (.058, .13)]
    b.lathe(TYRE, t, (x, r, z0), (1, 0, 0), 28)
    b.lathe([ALLOY, ALLOY, STEEL, STEEL], [(.052, .137), (.062, .13), (.03, .11), (.035, .05), (.055, .04), (.06, 0)], (x, r, z0), (1, 0, 0), 24)
    a = np.linspace(.15, pi - .15, 12)
    fl = np.array([np.stack([np.full(12, x + u * .085), r + (r + .045) * np.sin(a), z0 + (r + .045) * np.cos(a)], 1) for u in (-1, 0, 1)])
    b.grid(fl, OLIVE, flip=True)
    b.grid(fl - [0, .006, 0], TRIM)
    b.box(TAIL, (.44, .44, z0 + .665), (.10, .06, .02), .008)
    c = m.part('trailer:cargo', mirror=False, err=(.001, .005, .016))
    q = np.array([0, .40, z0])
    c.box(OLIVE, q + [0, .22, 0], (.62, .42, .46), .012)
    for x in (-.24, .24):
        c.box(TRIM, q + [x, .22, 0], (.035, .435, .475), .005)
        c.box(STEEL, q + [x, .36, -.238], (.05, .08, .016), .005)
    c.box(YELLOW, q + [0, .435, 0], (.40, .006, .06), .002)
    c.box(YELLOW, q + [0, .22, -.232], (.30, .10, .006), .002)
    for x in (-.32, .32):
        c.tube(CREAM, smooth([q + [x, .32, -.10], q + [x * 1.09, .26, 0], q + [x, .32, .10]], 4), .012, 6)


def rack(m):
    p = m.part('rack', mirror=False, err=(.0006, .004, .012))
    y = .745
    for x in (-.075, .075):
        p.tube(TRIM, [(x, y, .30), (x, y, .86)], .0075, 6)
        p.tube(TRIM, [(x * .9, y, .78), (x * .85, .33, .545)], .006, 6)
        p.tube(TRIM, [(x, y, .42), (x * .85, .33, .545)], .006, 6)
    for z in np.linspace(.30, .86, 6):
        p.tube(TRIM, [(-.075, y, z), (.075, y, z)], .006, 6)
    q = m.part('rack:load', mirror=False, err=(.0008, .005, .016))
    f = lambda x, h, z: smax(smax(np.abs(x) - .23, np.abs(z - .60) - .16, .09), np.abs(h - y - .125 + .018 * np.cos(x * 15)) - .105, .08)
    s = surface(f, (-.27, y, .40), (.27, y + .27, .80), .014, half=False)
    s.mat[:] = OLIVE
    q.mesh(s)
    for x in (-.11, .11):
        q.tube(TRIM, smooth([(x, y, .43), (x, y + .235, .52), (x, y + .24, .68), (x, y, .77)], 5), .008, 5)


def seat(m):
    """A second rider's place: a padded gun rest, straps and a foot rail."""
    p = m.part('seat', err=(.0008, .004, .014))
    rest = smooth([(.50, .72, .56), (.50, 1.00, .52), (.46, 1.05, .50), (0, 1.05, .48)], 5)
    p.tube(STEEL, rest, .017, 8)
    p.tube(RED, [(0, 1.05, .48), (.40, 1.05, .494)], .036, 10)
    for x in (.12, .30):
        p.box(TRIM, (x, 1.12, 1.255), (.045, .40, .012), .004, turn(.14))
        p.tube(TRIM, smooth([(x, .90, 1.20), (x, .885, 1.0), (x, .85, .82)], 4), .012, 5, flat=.4)
    p.box(STEEL, (0.0, .888, 1.0), (.07, .02, .05), .006)
    p.tube(STEEL, [(0, .50, .44), (.42, .50, .44)], .014, 6)


def boat(m):
    g = m.part('bowgun', mirror=False, err=(.0008, .004, .014))
    z = -2.86
    g.box(STEEL, (0, .60, -2.66), (.46, .05, .36), .010)
    g.tube(STEEL, [(-.20, .60, -2.52), (0, .92, z)], .020, 7)
    g.tube(STEEL, [(.20, .60, -2.52), (0, .92, z)], .020, 7)
    g.lathe([STEEL, STEEL, TRIM, TRIM], [(.60, 0), (.60, .055), (1.16, .045), (1.17, .075), (1.22, .070), (1.24, 0)], (0, 0, z), (0, 1, 0), 16)
    y = 1.38
    g.box(TRIM, (0, 1.29, z), (.10, .10, .16), .015)
    g.box(TRIM, (0, y, z + .04), (.075, .115, .50), .014)
    g.box(TRIM, (0, y + .070, z + .02), (.060, .025, .32), .008)
    g.lathe([TRIM, TRIM, TRIM, UNDER], [(0, .022), (.40, .017), (.41, .026), (.50, .026), (.50, 0)], (0, y + .01, z - .20), (0, 0, -1), 12)
    for k in range(5):
        g.lathe(TRIM, [(.05 + .05 * k, .018), (.053 + .05 * k, .028), (.075 + .05 * k, .028), (.078 + .05 * k, .018)], (0, y + .01, z - .20), (0, 0, -1), 12)
    for x in (-.055, .055):
        g.tube(TRIM, smooth([(x, y + .04, z + .30), (x, y, z + .40), (x, y - .06, z + .40)], 4), .014, 7)
    g.box(OLIVE, (.125, 1.33, z + .02), (.13, .17, .20), .012)
    g.tube(YELLOW, smooth([(.11, 1.42, z + .02), (.07, 1.44, z + .02), (.03, y + .03, z + .02)], 4), .020, 5)
    for s in (-1, 1):
        g.plate(OLIVE, [(s * .05, -.12), (s * .34, -.16), (s * .36, .20), (s * .24, .30), (s * .05, .30)], .010, (0, y, z - .14), u=(-1, 0, 0), v=(0, 1, 0), r=.002, back=True)
    p = m.part('grill', mirror=False, err=(.0008, .004, .014))
    c = np.array([-.60, .98, 2.36])
    p.lathe([GLOSS], [(-.20 * np.cos(t), .23 * np.sin(t)) for t in np.linspace(.05, pi / 2, 9)], c, (0, 1, 0), 22)
    p.lathe([CHROME, GLOSS], [(0, .235), (.012, .235)] + [(.012 + .17 * np.sin(t), .23 * np.cos(t)) for t in np.linspace(0, pi / 2, 9)], c, (0, 1, 0), 22)
    p.tube(DECK, smooth([c + [-.07, .18, 0], c + [-.06, .24, 0], c + [.06, .24, 0], c + [.07, .18, 0]], 4), .012, 7)
    for k in range(3):
        a = 2 * pi * k / 3 + .5
        p.tube(STEEL, [c + [.12 * np.cos(a), -.17, .12 * np.sin(a)], c + [.24 * np.cos(a), -.37, .24 * np.sin(a)]], .011, 6)
    p.box(DECK, c + [.36, -.02, 0], (.24, .02, .26), .005)


def paddler(m):
    p = m.part('tackle', mirror=False, err=(.0005, .003, .01))
    a, b = np.array([.25, .42, 1.0]), np.array([.30, 1.72, -.62])
    p.tube(TRIM, [a, a + (b - a) * .32], [.013, .010], 8)
    p.tube(RUBBER, [a, a + (b - a) * .13], .017, 8)
    p.tube(GLOSS, [a + (b - a) * .32, b], [.0075, .002], 6)
    c = a + (b - a) * .20 + [0, -.045, -.03]
    p.lathe([ALLOY, GLOSS, ALLOY], [(-.030, 0), (-.030, .034), (-.020, .034), (-.019, .022), (.019, .022), (.020, .034), (.030, .034), (.030, 0)], c, (1, 0, 0), 16)
    p.tube(TRIM, [c + [.03, 0, 0], c + [.05, .0, 0], c + [.05, -.045, 0]], .004, 5)
    for t in (.42, .60, .78, .93):
        q = a + (b - a) * t
        p.tube(CHROME, [q + [.0, -.010 + .010 * np.sin(k), .010 * np.cos(k)] for k in np.linspace(0, 2 * pi, 8, endpoint=False)], .0015, 4, closed=True)
    q = m.part('drybag', mirror=False, err=(.0008, .004, .014))
    e = np.array([0, .47, 1.12])
    q.lathe([YELLOW, YELLOW, YELLOW, TRIM, TRIM], [(-.24, 0), (-.235, .10), (-.22, .118), (.18, .118), (.23, .085), (.29, .045), (.29, 0)], e, (1, 0, .05), 20)
    for x in (-.13, .10):
        q.lathe(TRIM, [(x - .015, .118), (x - .013, .124), (x + .013, .124), (x + .015, .118)], e, (1, 0, .05), 20)


def battery(m):
    p = m.part('battery', mirror=False, err=(.0005, .003, .01))
    p.box(GLOSS, (0, .225, .20), (.125, .080, .26), .016)
    p.box(YELLOW, (0, .266, .20), (.05, .004, .16), .0015)
    for z in (.10, .30):
        p.box(TRIM, (0, .225, z), (.135, .088, .022), .006)
    p.tube(TRIM, smooth([(.05, .22, .07), (.06, .21, -.08), (.03, .25, -.30), (.025, .40, -.40)], 5), .007, 6)


def for_the_suv(m, fit, *moves):
    """The same patrol kit moved to the troopers' taller body."""
    n = len(m.parts)
    fit(m)
    for p in m.parts[n:]:
        p.head['name'] += '@State trooper SUV'
        for row in p.rows:
            row[..., 0] *= moves[0]
            row[..., 1] += moves[1]
            row[..., 2] += moves[2]


if __name__ == '__main__':
    model = Model('kits')
    for fit in (plating, plow, fortress, hose, aerial, foam, wrap, horns, flares, jingle, searchlight, generator, trailer, rack, seat, boat, paddler, battery):
        fit(model)
    top = lambda z: on(trooper.form().body, x=0, z=z)[1]
    was = lambda z: on(sedan.body, x=0, z=z)[1]
    for_the_suv(model, ram, 1.10, .17, -.36)
    for_the_suv(model, lightbar, 1.06, top(.05) - was(.02), .05)
    for_the_suv(model, flares, 1.0, top(2.05) - was(1.86), .19)
    for_the_suv(model, jingle, 1.0, top(.95) - was(.52), .43)
    model.save(sys.argv[1])
