"""What turns the sedan into a city police patrol car: added on top of sedan.bin.
Black, with white front and rear doors. The force and its badge are invented."""
from carbody import *
import sedan


# lightbar, pushbar, spotlight and cage are the state trooper's too (trooper.py).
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


# --- The city's own (docs/fleet.md) ------------------------------------------
HANDLES = ((-.195, .800), (.850, .815))   # where each door's handle starts, and its height
CUP = .112                                # from there to the middle of its cup
CUT = .0495                               # and that cup's edge: src/fleetShade.ts cuts the door there
LOCK = .0335                              # how far the driver's key lock stands out from the door


def cut_wheel(model, r, width):
    """A black pressed steel wheel with five large holes and a bright cap."""
    t = model.part('wheel', mirror=False, kind='wheel', err=(.0005, .0034, .015))
    w, rim, g = width / 2, r * .677, r - .007
    tread = [(-w, r - .03), (-w + .012, r - .006), (-w * .52, r), (-w * .50, g), (-w * .30, g), (-w * .28, r), (w * .28, r), (w * .30, g), (w * .50, g), (w * .52, r), (w - .012, r - .006), (w, r - .028)]
    # The side wall swells, with a rib where a tyre carries its lettering.
    wall = [(w + .0065, r - .052), (w + .0050, r - .056), (w + .0065, r - .076), (w + .003, rim + .012), (w - .012, rim + .002)]
    t.lathe(TYRE, [(-w + .03, rim - .02), (-w - .004, r - .06)] + tread + wall, n=36, sharp=30)
    # A plain rolled lip, then a deep channel round the raised disc.
    edge = .1800
    t.lathe(GLOSS, [(w - .012, rim + .003), (w + .001, rim), (w + .003, rim - .004), (w + .001, rim - .009), (w - .006, rim - .0118), (w - .042, rim - .0155), (w - .046, edge + .006), (w - .020, edge)], n=40, sharp=50)
    t.lathe(GLOSS, [(w - .042, rim - .0155), (-w + .04, rim - .024)], n=16)

    def face(q):
        return w - .015 - .012 * (np.maximum(.160 - q, 0) / .088) ** 1.3 - 14 * np.maximum(q - .160, 0) ** 2
    gap = poly(rounded([(.1025, -.0325), (.1705, -.0545), (.1705, .0545), (.1025, .0325)], .023, 7))
    fifth = lambda y, z: (np.arctan2(z, y) + pi / 5) % (2 * pi / 5) - pi / 5

    def holes(x, y, z):
        q, b = np.hypot(y, z), fifth(y, z)
        return gap(q * np.cos(b), q * np.sin(b))
    ring = lambda x, y, z: np.hypot(y, z)
    roll = .0065

    def disc(x, y, z):
        # Each hole has a frame pressed up round it, so that what is left
        # between two of them is a rounded rib.
        q = np.hypot(y, z)
        return (x - face(q) - .0068 * (1 - step(.010, .030, holes(x, y, z))) * step(.082, .098, q) * (1 - step(.168, .179, q))) * .85
    m = surface(disc, (w - .055, -.19, -.19), (w + .01, .19, .19), .0062, half=False)
    for field, level, keep in ((ring, edge, -1), (ring, .070, 1), (holes, roll, 1)):
        m.cut(field, level)
        m.drop((m.at(field) - level) * keep < 0)
    m.mat[:] = GLOSS
    t.mesh(m)
    # The metal rolls in round each hole and catches a line of light.
    e = m.rim()
    e = e[np.abs(holes(*m.p[e[:, 0]].T) - roll) < .003]
    into = -m.grad(m.p, holes)
    into[:, 0] = 0
    into /= np.maximum(np.linalg.norm(into, axis=1), 1e-9)[:, None]
    out = np.array([1., 0, 0])
    rows = [(m.p + roll * (np.sin(a) * into - (1 - np.cos(a)) * out), np.cos(a) * out + np.sin(a) * into) for a in np.linspace(0, pi / 2, 4)]
    rows.append((rows[-1][0] - [.014, 0, 0], rows[-1][1]))
    for (p0, n0), (p1, n1) in zip(rows[:-1], rows[1:]):
        for tri in ((0, 1, 2), (0, 2, 3)):
            pick = lambda A, B: np.stack([(A[e[:, 0]], A[e[:, 1]], B[e[:, 1]], B[e[:, 0]])[k] for k in tri], 1)
            t.tris(pick(p0, p1), pick(n0, n1), GLOSS)
    # Behind them, the brake disc in the dark.
    t.lathe(UNDER, [(-w + .05, rim - .02), (-w + .05, 0)], n=12)
    t.lathe(DISC, [(.012, .160), (.012, .085)], n=20)
    # The cap: a shallow bright dome with five bolts, each on the line of a hole
    # and standing in a round dish that runs out toward the edge.
    size, high, x0 = .080, .021, face(.080)

    def dome(y, z):
        q, b = np.hypot(y, z), fifth(y, z)
        along, over = q * np.cos(b) - .055, q * np.sin(b)
        dish = 1 - step(.0085, .0180, np.hypot(along * np.where(along > 0, .62, 1), over))
        return x0 + high * np.maximum(1 - (np.minimum(q, size) / size) ** 2.4, 1e-6) ** .8 - .0052 * dish * (1 - step(.066, .079, q))
    c = surface(lambda x, y, z: (x - dome(y, z)) * .7, (x0 + .0008, -.084, -.084), (x0 + .026, .084, .084), .0042, half=False)
    c.cut(ring, .0792)
    c.drop(c.at(ring) > .0792)
    c.mat[:] = CHROME
    t.mesh(c)
    for i in range(5):
        b = 2 * pi * i / 5
        y, z = .055 * np.cos(b), .055 * np.sin(b)
        t.lathe(CHROME, [(-.003, .0106), (.0030, .0102), (.0058, .0084), (.0074, .0050), (.0079, 0)], (dome(y, z), y, z), n=12, sharp=60)
    t.lathe(CHROME, [(x0 - .004, size + .0014), (x0 + .0012, size + .0008), (x0 + .0030, .0788), (x0 + .0034, .0772)], n=30, sharp=60)
    # A balance weight clipped to the lip.
    a = np.linspace(2.05, 2.23, 4)
    t.grid(np.array([[(x, q * np.cos(b), q * np.sin(b)) for b in a] for x, q in ((w - .002, rim - .0145), (w + .0050, rim - .0120), (w + .0068, rim - .005), (w + .001, rim + .002))]), ALLOY, flip=True)
    mark(t, 0, (GLOSS, CHROME), 1)
    return t


def mark(p, first, mats, u, v=0.):
    """Tell src/fleetShade.ts, by the sheet's place that only lettering uses,
    which of a part's metal and black is the city car's own polish or silver."""
    for r, m in zip(p.rows[first:], p.m[first:]):
        r[np.isin(m, mats), :, 7:] = u, v


def ribbon(p, mat, path, x, wide, thick):
    """A rounded strip along a run of (z, y) points, wide across the car."""
    P = np.asarray(path, float)
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    N = np.stack([-T[:, 1], T[:, 0]], 1)
    a = 2 * pi * np.arange(10) / 10
    c, s = (np.sign(k) * np.abs(k) ** .72 for k in (np.cos(a), np.sin(a)))
    ring = np.array([[(x + wide / 2 * u, q[1] + thick / 2 * v * n[1], q[0] + thick / 2 * v * n[0]) for u, v in zip(c, s)] for q, n in zip(P, N)])
    p.grid(ring, mat, closed=True)
    for r, out in ((ring[0], -T[0]), (ring[-1], T[-1])):
        p.tris(np.stack([np.broadcast_to(r.mean(0), r.shape), r, np.roll(r, -1, 0)], 1), np.broadcast_to([0, out[1], out[0]], (len(r), 3, 3)), mat)


def guard(p, front=-2.465, foot=.20, x=.35):
    """The push guard: two upright plates set fore and aft in a thick rubber
    edge, joined by a round bar at the top and a flat shelf below."""
    # How far each edge stands back from the foremost point, in centimetres, by
    # its height above the foot.
    fore = [(12, 0), (6.2, 1.8), (3.3, 5), (1, 10.5), (0, 20), (.3, 28.5), (1.5, 38), (4.3, 44.5), (8, 51.5), (13.5, 58), (17.2, 60.2), (20.5, 61), (23.6, 60.1), (25.3, 57.2)]
    aft = [(25.5, 51.5), (24, 44.5), (20, 38), (18.5, 28.5), (18, 20), (19.5, 10.5), (21, 5), (21, 0)]
    at = lambda q: np.array([front, foot]) + np.asarray(q, float) / 100
    rim = smooth([(20, 0)] + fore + [(25.5, 51.5), (24.3, 45.2)], 5)
    T = np.gradient(rim, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    # Inward is to the right of the way it runs: back along the foot, up the front.
    inner = np.stack([T[:, 1], -T[:, 0]], 1)
    ribbon(p, RUBBER, at(rim + 1.25 * inner), x, .043, .025)
    # Each plate, with a half-moon left open behind the rubber near its ends.
    run = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(rim, axis=0), axis=1))])
    holes = [np.interp(h, rim[:, 1][run < 70], run[run < 70]) for h in (4, 45)]
    each = np.unique(np.concatenate([np.linspace(0, run[-1], 60)] + [h + 2.6 * np.sin(np.linspace(-pi / 2, pi / 2, 13)) for h in holes]))
    plate = []
    for u in each:
        q, n = (np.array([np.interp(u, run, k) for k in v.T]) for v in (rim, inner))
        near = min(abs(u - h) for h in holes) / 2.6
        plate.append(q + n / np.linalg.norm(n) * (2.3 + 2.7 * np.sqrt(1 - near ** 2) if near < .999 else 1.2))
    plate += list(smooth(aft[1:], 3)[1:])
    p.plate(TRIM, at(plate), .006, (x - .003, 0, 0), (0, 0, 1), (0, 1, 0), r=.0008, back=True)
    for h in (32, 13):
        for d in (10.5, 14):
            z, y = at((d, h))
            p.lathe([STEEL, STEEL, UNDER], [(0, .0085), (.0050, .0078), (.0056, .0034), (.0036, 0)], (x + .003, y, z), (1, 0, 0), 8)
        # An angle bolted inside each plate, and its arm back into the nose.
        z, y = at((12.2, h))
        p.box(TRIM, (x - .006, y, z), (.006, .046, .076), .0015)
        reach = -2.195 if h == 32 else -2.155
        p.box(TRIM, (x - .027, y - .020, (z - .038 + reach) / 2), (.044, .006, reach - z + .038), .0015)
    z, y = at((12.2, 25))
    p.lathe(UNDER, [(.0002, .0035), (.0004, 0)], (x + .003, y, z), (1, 0, 0), 8)
    p.tube(TRIM, [(0, .757, -2.255), (x - .003, .757, -2.255)], .0215, 12, cap=False)
    # The shelf: its flat top takes the light.
    a = np.linspace(0, pi / 2, 5)
    top, z0, z1, r = .510, -2.437, -2.340, .013
    lip = [(z0 + r - r * np.cos(b), top - r + r * np.sin(b)) for b in a]
    section = [(z0 + .005, top - .040), (z0, top - .036)] + lip + [(z1, top), (z1, top - .005), (z0 + .008, top - .005), (z0 + .006, top - .040)]
    for i in range(len(section) - 1):
        (za, ya), (zb, yb) = section[i:i + 2]
        n = np.array([[0, zb - za, ya - yb]] * 4)
        if 2 <= i + 1 <= len(lip) + 1:
            soft = lambda k: [0, np.sin(a[min(max(k, 0), 4)]), -np.cos(a[min(max(k, 0), 4)])]
            n = np.array([soft(i - 2), soft(i - 2), soft(i - 1), soft(i - 1)])
        n = n / np.linalg.norm(n, axis=1)[:, None]
        c = np.array([(0, ya, za), (x - .003, ya, za), (x - .003, yb, zb), (0, yb, zb)])
        for tri in ((0, 1, 2), (0, 2, 3)):
            p.tris(c[list(tri)][None], n[list(tri)][None], TRIM)


def roof_bar(p, feet, f, z0=.05):
    """The light bar: a thin silver slab, square along its front and rear and
    rounded at its ends as seen from above, on a low black bracket at each end.
    Each lens carries where it lies in its block, for src/fleetShade.ts to
    light."""
    low, high, half, deep, block = 1.470, 1.529, .58, .145, .106
    a = np.linspace(0, pi / 2, 9)
    # Its outline from the middle of the front round to that of the rear.
    side, flat = 4 * block + .020, .030
    round_ = lambda b, d=0.: (side + (half - side - d) * np.sin(b), (deep - flat) * np.cos(b) + flat - d * np.cos(b))
    corner = np.array([round_(b) for b in a])
    ends = np.concatenate([[(x, -z) for x, z in corner], [(x, z) for x, z in corner[::-1]]])
    slab = lambda plan, y, thick, r: p.plate(ALLOY, np.asarray(plan) * [1, -1], thick, (0, y, z0), (1, 0, 0), (0, 0, -1), r=r, back=True)
    slab([(-.01, -deep), *ends, (-.01, deep)], low + .010, .010, .001)
    # A ribbed middle between two smooth caps that stand a little higher.
    slab([(side - .004, -deep), *ends, (side - .004, deep)], high, .013, .0035)
    first = len(p.rows)
    slab([(-.01, -deep), (side - .001, -deep), (side - .001, deep), (-.01, deep)], high - .0022, .0108, .0030)
    ribbed = p.rows[first:first + 1]
    y0, y1 = low + .010, high - .013
    for s in (-1, 1):
        face = z0 + s * (deep - .006)
        n = [0, 0, s]
        # Dark between and behind the lenses.
        p.quads([[0, y0, face - s * .002]], [[side, y0, face - s * .002]], [[side, y1, face - s * .002]], [[0, y1, face - s * .002]], GLOSS, n=n)
        for k in range(4):
            u0, u1 = k * block + .0045, (k + 1) * block - .0045
            if k == 0 and s < 0:
                # Two white lamps in the middle of the front, of three eyes each,
                # behind the same clear front.
                p.quads([[u0, y0 + .002, face]], [[u1, y0 + .002, face]], [[u1, y1 - .002, face]], [[u0, y1 - .002, face]], CLEAR, n=n)
                for i in range(3):
                    at = (u0 + (u1 - u0) * (i + .5) / 3, (y0 + y1) / 2, face)
                    p.lathe([ALLOY, CLEAR, CLEAR], [(0, .0150), (.0032, .0142), (.0020, .0122), (.0008, 0)], at, (0, 0, -1), 12)
                continue
            q = np.array([(u0, y0 + .002, face), (u1, y0 + .002, face), (u1, y1 - .002, face), (u0, y1 - .002, face)])
            uv = np.array([(0, 0), (1, 0), (1, 1), (0, 1)], float)
            for tri in ((0, 1, 2), (0, 2, 3)):
                p.tris(q[list(tri)][None], np.broadcast_to([0., 0, s], (1, 3, 3)), STROBE_BLUE, 1., uv[list(tri)][None])
        for k in (0, 1, 2, 3):
            p.box(ALLOY, (k * block, (y0 + y1) / 2, face - s * .001), (.0075, y1 - y0 + .002, .012), 0)
        p.box(ALLOY, (4 * block + .010, (y0 + y1) / 2, face - s * .002), (.022, y1 - y0 + .002, .014), 0)
        # The long corner lens in its silver frame, with a dark line round it and
        # a bright screw at each end.
        v = np.array([y0, y1])
        rows = lambda b, d, lo, hi: np.array([[(x, y, z0 + s * z) for x, z in (round_(c, d) for c in b)] for y in (lo, hi)])
        p.grid(rows(a, .005, y0, y1), ALLOY, flip=s < 0)
        p.grid(rows(np.linspace(.165, pi / 2 - .125, 9), .0040, y0 + .0012, y1 - .0012), GLOSS, flip=s < 0)
        p.grid(rows(np.linspace(.19, pi / 2 - .15, 9), .0030, y0 + .0032, y1 - .0032), STROBE_BLUE, uv=True, flip=s < 0)
        for b in (.10, pi / 2 - .07):
            x, z = round_(b, .004)
            out = np.array([np.sin(b) * (deep - flat), 0, s * np.cos(b) * (half - side)])
            p.lathe(CHROME, [(-.001, .0042), (.0016, .0038), (.0022, 0)], (x, (y0 + y1) / 2, z0 + s * z), out, 6)
    # The flat end between them, with three small lamps.
    p.quads([[half - .0045, y0, z0 - flat]], [[half - .0045, y0, z0 + flat]], [[half - .0045, y1, z0 + flat]], [[half - .0045, y1, z0 - flat]], CLEAR, n=[1, 0, 0])
    first = len(p.rows)
    for y, z in ((-.0065, -.0155), (-.0065, .0155), (.0075, 0)):
        p.lathe([ALLOY, STROBE_BLUE, STROBE_BLUE], [(-.001, .0088), (.0035, .0084), (.0035, .0070), (.0045, 0)], (half - .0045, (y0 + y1) / 2 + y, z0 + z), (1, 0, 0), 8)
    for r in p.rows[first:]:
        # The middle of a lamp, wherever it is asked.
        r[..., 7:] = (21 / 255, .5)
    # Its silver and what is clear: pale in daylight, and the middle's top in
    # fine ribs along it. The lenses keep their own marks.
    mark(p, 0, (ALLOY, CLEAR), 1)
    for r in ribbed:
        r[..., 8] = 1.
    bracket(feet, f, z0, low)


def bracket(p, f, z0, low, x0=.496, x1=.558):
    """What each end of the light bar stands on: a solid middle under the bar,
    an arm fore and aft down to where the white of the roof ends, and a strap
    from under it over the black rail to the top of the door gap."""
    up = lambda x, z: on(f, x=x, z=z)[1]
    # By how far along the car: its top below the bar, how thick it is, and how
    # much narrower. The arms run out thin and flat on the roof.
    d = np.array([0, .034, .046, .060, .078, .096, .114, .130, .147])
    fall = np.interp(d, [0, .034, .060, .096, .130, .147], [0, 0, .006, .0255, .0465, .0545])
    thick = np.interp(d, [0, .034, .060, .096, .130, .147], [.031, .031, .029, .0215, .0110, .0050])
    slim = step(.05, .147, d) * .011
    run = [(-d[i], i) for i in range(len(d) - 1, 0, -1)] + [(d[i], i) for i in range(len(d))]
    xs = lambda i: np.linspace(x0 + slim[i] * 1.5, x1 - slim[i], 4)
    lies = lambda x, k, i: max(low - fall[i], up(x, z0 + k) + thick[i] - .0008)
    top = np.array([[(x, lies(x, k, i) if i > 5 else low - fall[i], z0 + k) for x in xs(i)] for k, i in run])
    foot = np.array([[(x, max(q[1] - thick[i], up(x, z0 + k) - .0008), z0 + k) for x, q in zip(xs(i), row)] for (k, i), row in zip(run, top)])
    p.grid(top, TRIM, flip=True)
    p.grid(foot, TRIM)
    p.grid(np.array([top[:, 0], foot[:, 0]]), TRIM, flip=True)
    p.grid(np.array([top[:, -1], foot[:, -1]]), TRIM)
    for i, n in ((0, -1), (-1, 1)):
        p.quads(top[i][:-1], top[i][1:], foot[i][1:], foot[i][:-1], TRIM, n=[0, 0, n])
    # The knob it is tightened with.
    p.lathe([TRIM, TRIM], [(-.002, .0105), (.0085, .0100), (.0105, .0075), (.0105, 0)], (x1, low - .0150, z0), (1, 0, 0), 10)
    skin = [on(f, x=x, z=z0) for x in (.545, .556, .567)] + [on(f, y=y, z=z0) for y in (1.378, 1.368, 1.360)]
    line_ = smooth([(x1 - .030, low - .026, z0), (x1 - .012, low - .033, z0), (x1 + .0005, low - .050, z0)] + [q + [.0030, .0030, 0] for q in skin[1:]], 2)
    T = np.gradient(line_, axis=0)
    N = np.stack([-T[:, 1], T[:, 0], 0 * T[:, 0]], 1)
    N /= np.linalg.norm(N, axis=1)[:, None]
    # Held clear of the skin by its own thickness, with both its edges closed.
    around = [(-.0325, -.0028), (-.0325, .0006), (-.0315, .0016), (.0315, .0016), (.0325, .0006), (.0325, -.0028)]
    p.grid(np.array([[q + n * h + [0, 0, d] for d, h in around] for q, n in zip(line_, N)]), RUBBER, flip=True)


def pull(p, cups, f, z0, y, long=.240):
    """A black door handle clear of the white cup that is pressed in the door
    behind it. The cup's edge goes under the skin, which src/fleetShade.ts
    cuts away over it."""
    skin = spline(*[(z, on(f, y=y, z=z)[0]) for z in np.linspace(z0 - .01, z0 + long + .01, 9)])
    a = 2 * pi * np.arange(12) / 12
    c, s = (np.sign(k) * np.abs(k) ** .78 for k in (np.cos(a), np.sin(a)))
    joint, ring = long - .047, []
    for d in (0, .0014, .0050, .0100, .0165, .030, .044, .060, .092, .124, .156, .180, joint - .0014, joint - .0008, joint + .0008, joint + .0014, .213, .226, .2325, .2375, .2395, long):
        u, z = d / long, z0 + d
        # Growing toward the rear, round at the front and blunter behind.
        tall = (.0305 + .0125 * step(.0, .85, u)) / 2
        tip = min(np.sqrt(1 - max(1 - d / .0165, 0) ** 2), np.sqrt(1 - max(1 - (long - d) / .0110, 0) ** 2) * .4 + .6 if d < long else .55)
        tall *= max(tip, .12)
        if abs(d - joint) < .001:
            tall *= .90
        # Bowed out, and down to the door at both ends: a finger's room between.
        out = skin(z) + .040 - .013 * abs(2 * u - 1) ** 3.2 - .013 * (1 - max(tip, .12))
        back = skin(z) - .004 + .026 * step(.02, .18, u) * (1 - step(.78, .93, u))
        if abs(d - joint) < .001:
            out -= .0012
        ring.append([((out + back) / 2 + (out - back) / 2 * i, y + tall * j, z) for i, j in zip(c, s)])
    ring = np.array(ring)
    p.grid(ring, GLOSS, closed=True)
    for r, n in ((ring[0], -1), (ring[-1], 1)):
        p.tris(np.stack([np.broadcast_to(r.mean(0), r.shape), r, np.roll(r, -1, 0)], 1), np.broadcast_to([0., 0, n], (len(r), 3, 3)), GLOSS)
    middle = z0 + CUP
    rings = [(0, .0200), (.012, .0196), (.023, .0178), (.032, .0142), (.039, .0092), (.0445, .0044), (CUT, .0006), (.0535, .0016), (.060, .0060)]
    a = 2 * pi * np.arange(28) / 28
    dish = np.array([[on(f, y=y + q * np.sin(b), z=middle + q * np.cos(b)) - [d, 0, 0] for b in a] for q, d in rings])
    first = len(cups.rows)
    cups.grid(dish, PAINT2, closed=True)
    for r in cups.rows[first:]:
        q = np.hypot(r[..., 1] - y, r[..., 2] - middle)
        fall = np.interp(q, [k for k, _ in rings], np.gradient([d for _, d in rings], [k for k, _ in rings])) / np.maximum(q, 1e-6)
        r[..., 3], r[..., 4], r[..., 5] = 1., fall * (r[..., 1] - y), fall * (r[..., 2] - middle)
        r[..., 3:6] /= np.linalg.norm(r[..., 3:6], axis=-1, keepdims=True)
        # For src/fleetShade.ts: this is the cup and not the door, and how much
        # of the light the handle and its own sides keep from it.
        r[..., 7] = 1.
        r[..., 8] = (1 - step(.018, CUT, q)) * (.55 + .45 * np.exp(-((r[..., 1] - y) / .024) ** 2))


def ball_lamp(p, q, r=.075, aim=(.60, -.50, -.62)):
    """The lamp at the foot of the driver's windscreen pillar: a black ball on a
    short chrome arm, parked with its glass turned down over the bonnet."""
    a = np.linspace(pi, .86, 11)
    ball = [(r * np.cos(b), r * np.sin(b)) for b in a]
    x, y = ball[-1]
    p.lathe([GLOSS] * 10 + [CHROME, CHROME, CHROME, CHROME, STEEL, ALLOY, ALLOY], [*ball, (x + .004, y + .0012), (x + .008, y - .0015), (x + .003, y - .006), (x - .016, y * .55), (x - .018, .014), (x - .010, .010), (x - .009, 0)], q, aim, 20)
    foot = q + [.030, -.150, .085]
    p.tube(CHROME, smooth([q + [.040, -.010, .048], q + [.062, -.020, .072], q + [.058, -.062, .085], foot], 3), .0085, 8)
    p.lathe(CHROME, [(-.020, 0), (-.017, .010), (0, .0155), (.017, .010), (.020, 0)], q + [.056, -.016, .066], (.75, -.2, .6), 10)
    p.lathe([TRIM, TRIM], [(-.010, .026), (.010, .022), (.018, .012)], foot, (0, 1, 0), 12)


def front_plate(p, y=.351, z=-2.336):
    """The number plate, brought forward to hang just behind and below the
    guard's shelf, where all of it shows."""
    p.box(TRIM, (0, y, z), (.325, .155, .010), .003)
    for x in (-.09, .09):
        p.box(TRIM, (x, y, (z - 2.25) / 2), (.030, .040, -2.25 - z), 0)
    p.decal(DECAL, [(.155, y - .07, z - .0072), (-.155, y - .07, z - .0072), (-.155, y + .07, z - .0072), (.155, y + .07, z - .0072)], PLATE)


def number(p, f, side, middle=1.57, low=.847, tall=.073, long=.260):
    """The car's number on the rear flank. The sheet draws it leaning, so its
    panel leans back as far and it stands upright. The cell starts and ends on
    whole bytes (pack.mjs), so that no figure is wider than the next."""
    px, py = long / 103., tall / 34.5    # a dot of the sheet, in metres
    # The figures' middle is at 1216, 34.6 in the sheet.
    u0, u1, v0, v1 = 144, 159, 239, 255
    left, right, head, base = u0 / 255 * 2048, u1 / 255 * 2048, (1 - v1 / 255) * 1024, (1 - v0 / 255) * 1024
    y0 = low + tall / 2 - (base - 34.6) * py
    y1 = low + tall / 2 + (34.6 - head) * py
    s = -side
    ends = sorted(middle + s * (k - 1216) * px for k in (left, right))
    first = len(p.rows)
    letter(p, f, (u0 / 255, v0 / 255, u1 / 255, v1 / 255), *ends, y0, y1, side, 6, .008, rows=5)
    for r in p.rows[first:]:
        r[..., 2] += side * .13 * px / py * (r[..., 1] - low - tall / 2)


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
    # Its feet are left out far off, where they would only blink on the white.
    roof_bar(model.part('bar', err=(.0005, .003, .010)), model.part('feet', err=(.0005, .003, .010), far=1), B)
    guard(model.part('push', err=(.0008, .004, .018)))
    front_plate(model.part('plate', mirror=False, err=(0, 0, 0), far=1))
    doors, cups = model.part('handles', err=(.0004, .003, .008)), model.part('cups', err=(.00018, .002, .006), lift=.06)
    for z, y in HANDLES:
        pull(doors, cups, B, z, y)
    extra = model.part('extra', mirror=False, err=(.0008, .004, .02), far=1)
    ball_lamp(extra, np.array([-.795, 1.045, -1.0]))
    for x, z, h in ((.28, 1.0, .46), (-.28, 1.0, .30)):
        t = top(x, z)
        extra.lathe(TRIM, [(0, .022), (.02, .018), (.04, .006)], (x, t - .004, z), (0, 1, 0), 10)
        extra.tube(TRIM, [(x, t + .03, z), (x, t + .03 + h, z + .10)], [.004, .0025], 5)
    # A key lock in the driver's own handle and no other.
    z, y = HANDLES[0]
    q = on(B, y=y, z=z + .218)[0]
    model.part('lock', mirror=False, err=(0, 0, 0), far=0).lathe([ALLOY, ALLOY, UNDER], [(-.004, .0088), (.0012, .0084), (.0012, .0032), (.0008, 0)], (-q - LOCK, y, z + .218), (-1, 0, 0), 14)
    cage(model.part('cage', err=(.001, .01, .03), far=0), .50, .92, 1.36, .72, .58)
    words = model.part('letters', mirror=False, err=(.002, .004, .01), far=1)
    for s in (-1, 1):
        # The badge itself is 31 cm high and 21 wide.
        letter(words, B, BADGE, -.851, -.600, .429, .743, s, 5, .008, rows=6)
        letter(words, B, POLICE, -.585, .495, .455, .725, s, 18, .008)
        number(words, B, s)
    across(words, B, BOOT, -.32, .32, .805, .965, 1)
    # The roof is white, with the number on it twice: src/fleetShade.ts.
    cut_wheel(model, .33, .225)
    model.save(folder)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
