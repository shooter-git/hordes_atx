"""One recipe for a passenger-car shell, given its curves: the newer cars in
the street (tesla.py, waymo.py, trooper.py) differ only in these and in what
is cut from them."""
from common import *


class Shape:
    """breadth, deck, roof, shoulder run along z; tuck, nose, tail, rail up y."""

    def __init__(self, **k):
        self.wrap, self.middle, self.lean, self.base = .115, .3, .84, .89
        self.crease, self.hollow, self.scoop, self.flare = .30, .010, 0., .017
        self.round = dict(front=.22, rear=.15, top=.13, foot=.05, roof=.17, join=.035)
        self.crown, self.power, self.back, self.wall = .045, .0, None, .92
        # taper: how much the cabin narrows to its ends. square: 2 is a round
        # wheel arch, more a squarer one.
        self.taper, self.square = .035, 2.
        # bend: how far the back glass curves round the tail. narrow: how much
        # the glasshouse draws in towards the roof, from one z to another.
        self.bend, self.narrow = (.05, .8, 4), None
        self.__dict__.update(k)

    def arch(self, y, z):
        return np.minimum(self.far(y - self.rf, z - self.zf), self.far(y - self.rr, z - self.zr) - (self.rr - self.rf))

    def far(self, dy, dz):
        p = self.square
        return np.hypot(dy, dz) if p == 2 else (np.abs(dy) ** p + np.abs(dz) ** p) ** (1 / p)

    def flank(self, y, z):
        s = self.breadth(z) - self.tuck(y)
        over = y - self.shoulder(z)
        s = s - self.crease * np.logaddexp(0, over / .010) * .010 - .85 * np.maximum(over - .055, 0) ** 1.35
        s = s - self.hollow * bump(over + .05, .035)
        mid = step(self.zf + .42, self.zf + .9, z) * (1 - step(self.zr - .9, self.zr - .42, z))
        s = s - self.scoop * mid * bump(y - self.waist - .03 * z, .075)
        d = self.arch(y, z)
        return s + self.flare * bump(np.maximum(d - self.rf - .075, 0), .06) * step(.2, .3, y)

    def bonnet(self, x, z):
        a = np.abs(x)
        w = float(self.breadth(0.))
        y = self.deck(z) - self.crown * (a / w) ** 2.6
        front = 1 - step(self.cowl, self.cowl + .3, z)
        return y + front * self.power * (step(.30, .42, a) - .5 * step(.52, .85, a)) * step(self.front + .1, self.front + .5, z)

    def lower(self, x, y, z):
        a = np.abs(x)
        r = self.round
        w = float(self.breadth(0.))
        side = a - self.flank(y, z)
        top = (y - self.bonnet(x, z)) * .96
        cf, pf = self.bow
        cr, pr = self.stern
        f = (self.front + self.nose(y) + cf * (a / w) ** pf) - z
        b = z - (self.rear - self.tail(y) - cr * (a / w) ** pr)
        g = smax(side, f * .93, r['front'])
        g = smax(g, b * .95, r['rear'])
        g = smax(g, top, r['top'])
        return smax(g, self.foot - y, r['foot'])

    def q(self, x, z):
        return self.middle + (z - self.middle) * (1 + self.wrap * (np.abs(x) / .72) ** 2.2)

    def house(self, x, y, z):
        a = np.abs(x)
        top = (y - (self.roof(self.q(x, z)) - .028 * (a / .6) ** 2.5)) * self.lean
        side = a - self.rail(y) * (1 - self.taper * ((z - self.middle) / 1.3) ** 2) + .012
        if self.narrow is not None:
            by, z0, z1 = self.narrow
            side = side + by * step(z0, z1, z) * np.clip((y - self.base - .10) / .6, 0, 1.2)
        g = smax(top, side * self.wall, self.round['roof'])
        if self.back is not None:
            z0, rake, k = self.back
            by, w, p = self.bend
            g = smax(g, z - (z0 - rake * (y - self.base) - by * (a / w) ** p), k)
        # A raked back glass closes the tail by itself.
        ends = np.abs(z - (self.rear + self.front) / 2) if self.back is None else (self.rear + self.front) / 2 - z
        reach = (self.rear - self.front) / 2 - .10
        return np.maximum(g, np.maximum(self.base - y, ends - reach))

    def body(self, x, y, z):
        return smin(self.lower(x, y, z), self.house(x, y, z), self.round['join'])

    def opening(self, r=.055):
        def f(x, y, z):
            def one(h, zc):
                return np.where(y < h, np.abs(z - zc), self.far(y - h, z - zc)) - h - r
            return np.where(np.abs(x) > .45, np.minimum(one(self.rf, self.zf), one(self.rr, self.zr)), 1.)
        return f

    def daylight(self, belt, drop=.083, front=None, rear=None):
        """The band of side glass: below the roof rail, above the belt."""
        def f(x, y, z):
            d = smax((y - self.roof(self.q(x, z)) + drop) * .86, belt(z) - y, .035)
            if front is not None:
                d = smax(d, front - z, .02)
            if rear is not None:
                zc, yc, u, v = rear
                d = smax(d, (z - zc) * u + (y - yc) * v, .05)
            return np.where(np.abs(x) > .45, d, 1.)
        return f

    def windscreen(self, top, foot, bow=.13, side=.03):
        def f(x, y, z):
            a = np.abs(x)
            d = smax(a - self.rail(y) * .905 + side, z - top + .10 * a * a, .05)
            d = smax(d, foot + bow * a * a - z, .03)
            return np.where((z < top + .3) & (y > float(self.deck(foot)) - .10), d, 1.)
        return f

    def lid(self, z0, z1, side=.055, k=.06, low=1.0):
        """A pane or panel in the roof or tail between z0 and z1."""
        def f(x, y, z):
            a = np.abs(x)
            d = smax(a - self.rail(y) * .90 + side, z0 + .05 * a * a - z, k)
            d = smax(d, z - z1 + .10 * a * a, .05)
            return np.where((y > low) & (z > z0 - .4), d, 1.)
        return f


def side(curve, x0=.62):
    return lambda x, y, z: np.where(np.abs(x) > x0, curve(z, y), 1.)


def front_shape(points, r, zmax, fold=False):
    q = poly(rounded(points, r))
    return lambda x, y, z: np.where(z < zmax, q(np.abs(x) if fold else x, y), 1.)


def rear_shape(points, r, zmin, fold=False):
    q = poly(rounded(points, r))
    return lambda x, y, z: np.where(z > zmin, q(np.abs(x) if fold else x, y), 1.)


def shell(model, S, bounds, opening, panes, holes, seams, posts=(), sealed=.020, h=.0125, paint=None, solid=(), sill=None, edged=None, privacy=None):
    """Mesh the body, cut everything out of it and lay down shell and glass.
    sealed: how wide the gloss rim round each pane is. solid: panes drawn as gloss black, which nobody needs to see through.
    privacy: glass behind this z is tinted dark."""
    lo, hi = bounds
    m = surface(S.body, lo, hi, h)
    m.cut(opening)
    m.drop(m.at(opening) < 0)
    lip = m.rim()
    for f in (*panes, *solid, *holes.values()):
        m.cut(f)
    for f in (*panes, *solid) if sealed else ():
        m.cut(f, sealed)
    for q in posts:
        m.cut(lambda x, y, z, q=q: np.where(panes[0](x, y, z) < .03, q(x, y, z), 1.))
    for f in seams:
        m.seam(f)
    for k in (holes if edged is None else edged):
        m.edge(holes[k])
    if sill is not None:
        m.cut(lambda x, y, z: y - sill)
    if paint:
        paint(m)
    if sill is not None:
        m.paint(m.at(lambda x, y, z: y) < sill, TRIM)
    for f in (*panes, *solid):
        m.paint(m.at(f) < sealed, GLOSS)
    x, y, z = m.centre().T
    pane = np.zeros(len(m.t), bool)
    if posts:
        q = [p(x, y, z) for p in posts]
        gap = np.zeros(len(m.t), bool)
        for i in range(0, len(q), 2):
            gap |= (q[i] > 0) & (q[i + 1] < 0)
        pane = (panes[0](x, y, z) < 0) & ~gap
    part = split(m, panes[1:] if posts else panes, holes, pane)
    out = model.part('body', lift=.07)
    glass = model.part('glass', kind='glass')
    out.mesh(part['shell'])
    pane = part['glass']
    pane.mat[:] = GLASS if privacy is None else np.where(pane.centre()[:, 2] > privacy, PRIVACY, GLASS)
    if privacy is not None:
        # A nearly flat back pane shows every wobble of its few corners.
        tail_ = pane.n[:, 2] > .7
        n = np.stack([.16 * pane.p[:, 0], .0 * pane.p[:, 0] + S.back[1], .0 * pane.p[:, 0] + 1], 1)
        pane.shade = np.where(tail_[:, None], n / np.linalg.norm(n, axis=1)[:, None], pane.n)
    glass.mesh(pane, None, .006)
    out.wall(pane, .012, GLOSS)
    return m, part, out, glass, lip


def wells(model, S, m, lip, out, inner=.56, trim=PAINT, r=.075):
    """The rolled lip of each wheel opening and the housing behind it."""
    under = model.part('under', err=(.002, .008, .02), far=1)
    a = m.p[lip[:, 0]]
    near = np.minimum(np.hypot(a[:, 1] - S.rf, a[:, 2] - S.zf) - S.rf, np.hypot(a[:, 1] - S.rr, a[:, 2] - S.zr) - S.rr)
    lip = lip[near < (.13 if S.square == 2 else .24)]
    out.strip(m.p, m.p - [.022, 0, 0], lip[:, ::-1], trim)
    under.strip(m.p - [.022, 0, 0], m.p - [.34, 0, 0], lip[:, ::-1], UNDER)
    for hub, h in ((S.zf, S.rf), (S.zr, S.rr)):
        a = np.linspace(-.15, pi + .15, 15)
        q = h + r
        face = np.stack([np.full(15, inner), h + q * np.sin(a), hub + q * np.cos(a)], 1)
        c = np.broadcast_to([inner, h, hub], (14, 3))
        under.quads(face[:-1], c, c, face[1:], UNDER, n=[1, 0, 0])
        under.tube(STEEL, [(0, h - .02, hub), (inner + .14, h, hub)], .035, 8)
    y = S.foot + .02
    under.box(UNDER, (.30, y, (S.zf + S.zr) / 2), (.62, .05, S.rear - S.front - .75), .01)
    return under


def cabin(model, seat, floor, belt, z, screen=None, wheel=(-.37, 0, 0), dash_y=.93, w=.80, rear=True, mat=None, shelf=None):
    """What shows through the glass. seat: height of the cushion; z: the
    front seats' place along the car."""
    mat = SEAT if mat is None else mat
    c = model.part('cabin', err=(.002, .008, .02), far=1)
    c.box(UNDER, (.36, floor, z + .2), (.72, .05, 2.3), .01)
    run = smooth([(z - .95, dash_y - .04), (z - .70, dash_y), (z - .56, dash_y - .01), (z - .50, dash_y - .08), (z - .53, dash_y - .22), (z - .65, dash_y - .34)], 3)
    c.grid(np.array([[(x, y, q + .08 * (x / .74) ** 2) for x in np.linspace(0, w - .06, 5)] for q, y in run]), PANEL, flip=True)
    cushion(c, .37, z, .24, seat, mat)
    squab(c, .37, z + .22, .24, .62, seat + .02, mat)
    if rear:
        cushion(c, .32, z + 1.02, .31, seat, mat)
        squab(c, .32, z + 1.16, .31, .50, seat + .01, mat)
    if shelf:
        c.grid(np.array([[(x, y, q) for x in (0, .35, .66)] for q, y in shelf]), PANEL, flip=True)
    c.quads([[w, floor + .1, z - .75]], [[w, floor + .1, z + 1.25]], [[w - .03, belt, z + 1.25]], [[w - .03, belt, z - .75]], PANEL, n=[-1, 0, 0])
    one = model.part('wheelhand', mirror=False, err=(.001, .006, .02), far=0)
    if wheel:
        a = 2 * pi * np.arange(20) / 20
        tilt = turn(-.42)
        at = [wheel[0], dash_y - .01, z - .40]
        one.tube(TRIM, np.stack([.18 * np.cos(a), .18 * np.sin(a), 0 * a], 1) @ tilt.T + at, .014, 6, closed=True)
        one.box(PANEL, np.array(at) - [0, 0, .01], (.34, .05, .03), .01, tilt)
    if screen:
        sx, sw, sh = screen
        tilt = turn(-.2)
        at = np.array([sx, dash_y + .02, z - .50])
        one.box(GLOSS, at, (sw, sh, .02), .006, tilt)
        one.decal(SCREEN, [at + tilt @ np.array(q) for q in ((-sw / 2 + .01, -sh / 2 + .01, .0115), (sw / 2 - .01, -sh / 2 + .01, .0115), (sw / 2 - .01, sh / 2 - .01, .0115), (-sw / 2 + .01, sh / 2 - .01, .0115))], CHART)
    return c, one


def aero_wheel(model, name, r, width, at, spokes=10, cover=ALLOY, face=TRIM, slots=True):
    """A wheel dressed in a flat cover, slotted round its edge."""
    t = model.part(name, mirror=False, kind='wheel', err=(.0008, .004, .014), at=at)
    w, rim, g = width / 2, r * .73, r - .006
    tread = [(-w, r - .03), (-w + .012, r - .005), (-w * .62, r), (-w * .60, g), (-w * .46, g), (-w * .44, r), (-w * .08, r), (-w * .06, g), (w * .06, g), (w * .08, r), (w * .44, r), (w * .46, g), (w * .60, g), (w * .62, r), (w - .012, r - .005), (w, r - .026)]
    wall = [(w + .005, r - .05), (w + .002, rim + .016), (w - .012, rim + .003)]
    t.lathe(TYRE, [(-w + .03, rim - .02), (-w + .01, rim), (-w - .004, r - .055)] + tread + wall, n=44, sharp=30)
    t.lathe([cover, cover, STEEL, STEEL], [(w - .012, rim + .005), (w + .002, rim), (w - .004, rim - .012), (w - .05, rim - .02), (-w + .04, rim - .022)], n=44, sharp=40)
    t.lathe(UNDER, [(-w + .05, rim - .018), (-w + .05, 0)], n=20)
    x = w - .008
    if slots:
        a = np.linspace(0, 1, 7)
        for i in range(spokes):
            b0 = 2 * pi * i / spokes
            for lo, hi in ((.14, .86),):
                u = np.linspace(lo, hi, 6) * 2 * pi / spokes + b0
                rows = []
                for q, d in ((.985, .010), (.94, .002), (.60, -.004), (.42, -.002)):
                    sweep = .20 * (1 - q)
                    rows.append(np.stack([np.full(6, x - d), rim * q * np.cos(u * 1. + sweep), rim * q * np.sin(u + sweep)], 1))
                P = np.array(rows)
                t.grid(P, face)
                for e in (0, -1):
                    edge = P[:, e]
                    t.grid(np.array([edge, edge - [.03, 0, 0]]), face, flip=e == 0)
        del a
        t.lathe([face, face, face, cover, cover], [(x - .03, rim * .44), (x + .002, rim * .43), (x + .006, rim * .30), (x + .007, .034), (x + .012, .030), (x + .012, 0)], n=24)
        t.lathe([DISC, DISC, STEEL], [(-.02, rim * .82), (.0, rim * .82), (.0, rim * .45), (.01, 0)], n=28)
    else:
        t.lathe([face] * 6, [(x - .004, rim * .985), (x + .006, rim * .95), (x + .010, rim * .55), (x + .004, rim * .50), (x + .012, rim * .20), (x + .014, .02), (x + .014, 0)], n=44, sharp=20)
    return t


def spoke_wheel(model, name, r, width, at, spokes=15, mat=GLOSS, hub=STEEL, wide=.016, rimr=.72):
    """Many slim spokes, or a few broad ones."""
    t = model.part(name, mirror=False, kind='wheel', err=(.0015 if spokes > 8 else .0009, .004, .014), at=at)
    w, rim, g = width / 2, r * rimr, r - .007
    tread = [(-w, r - .03), (-w + .012, r - .006), (-w * .62, r), (-w * .60, g), (-w * .46, g), (-w * .44, r), (-w * .10, r), (-w * .08, g), (w * .08, g), (w * .10, r), (w * .44, r), (w * .46, g), (w * .60, g), (w * .62, r), (w - .012, r - .006), (w, r - .028)]
    t.lathe(TYRE, [(-w + .03, rim - .02), (-w + .01, rim), (-w - .004, r - .06)] + tread + [(w + .006, r - .055), (w + .003, rim + .02), (w - .012, rim + .004)], n=44, sharp=30)
    t.lathe([mat, mat, STEEL, STEEL], [(w - .014, rim + .006), (w + .002, rim), (w - .004, rim - .012), (w - .05, rim - .022), (-w + .04, rim - .024)], n=44, sharp=40)
    t.lathe(UNDER, [(-w + .05, rim - .02), (-w + .05, .0)], n=20)
    t.lathe([DISC, DISC, STEEL, STEEL], [(-.02, rim * .80), (.0, rim * .80), (.0, rim * .42), (.02, rim * .40), (.02, 0)], n=28)
    x = w - .010
    u = np.linspace(.14, .985, 5)
    for i in range(spokes):
        b = 2 * pi * i / spokes
        rad, half = rim * u, wide * r / .37 * (1 - .15 * u)
        dish = x - .040 * (1 - u) ** 2 - .008 * np.sin(pi * u)
        rows = [np.stack([dish - drop, rad * np.cos(b) - o * half * np.sin(b), rad * np.sin(b) + o * half * np.cos(b)], 1) for o, drop in ((-1.15, .030), (-1, .006), (-.6, 0), (.6, 0), (1, .006), (1.15, .030))]
        t.grid(np.array(rows), mat)
    t.lathe([mat, mat, mat, hub, hub], [(x - .08, rim * .24), (x - .034, rim * .22), (x - .026, rim * .16), (x - .020, .034), (x - .010, .030), (x - .008, 0)], n=20)
    return t


def letter(p, f, uv, z0, z1, y0, y1, side_, n=10, lift=.004, mat=DECAL, rows=5):
    """Lettering laid over a flank so that it reads along the car."""
    v = np.linspace(0, 1, rows)
    z = z0 + (z1 - z0) * np.linspace(0, 1, n)
    P = np.array([[(on(f, y=y0 + (y1 - y0) * b, z=a) + [lift, 0, 0]) * [side_, 1, 1] for a in (z if side_ < 0 else z[::-1])] for b in v])
    a, b, c, d = uv
    first = len(p.rows)
    p.grid(P, mat, uv=True)
    for r in p.rows[first:]:
        out = r[..., 3] * side_ < 0
        r[..., 3:6][out] *= -1
        r[..., 7] = a + (c - a) * r[..., 7]
        r[..., 8] = b + (d - b) * r[..., 8]


# Letters of a few straight strokes, on a grid 8 wide and 12 high.
GLYPHS = dict(
    C=[[(8, 12), (2, 12), (0, 10), (0, 2), (2, 0), (8, 0)]],
    Y=[[(0, 12), (4, 5.5), (8, 12)], [(4, 5.5), (4, 0)]],
    B=[[(0, 0), (0, 12), (6, 12), (7.5, 10.5), (7.5, 7.5), (6, 6), (0, 6)], [(5, 6), (6, 6), (8, 4), (8, 2), (6, 0), (0, 0)]],
    E=[[(8, 12), (0, 12), (0, 0), (8, 0)], [(0, 6), (6.5, 6)]],
    R=[[(0, 0), (0, 12), (6, 12), (8, 10), (8, 8), (6, 6), (0, 6)], [(3.5, 6), (8, 0)]],
    A=[[(0, 0), (4, 12), (8, 0)], [(1.4, 3.8), (6.6, 3.8)]])


def clipped(poly_, lo, hi):
    """A polygon cut off level at the foot and head of the line."""
    for sign, edge in ((1, lo), (-1, hi)):
        out = []
        for a, b in zip(poly_, poly_[1:] + poly_[:1]):
            da, db = sign * (a[1] - edge), sign * (b[1] - edge)
            if da >= 0:
                out.append(a)
            if da * db < 0:
                out.append(a + (b - a) * da / (da - db))
        poly_ = out
    return poly_


def cut_letters(p, place, word, width, height, bold, mat):
    """A word as cut vinyl: real strokes on the panel, so their edges stay
    clean however close. place(u, v) is the panel, u along the word from its
    middle and v up from its foot, both in metres."""
    pitch = width / (len(word) - .27)
    kx, ky, hw = pitch * .73 / 8, height / 12, bold / 2
    for i, ch in enumerate(word):
        for run in GLYPHS[ch]:
            q = np.array(run, float) * [kx, ky] + [i * pitch - width / 2, 0]
            t = np.diff(q, axis=0)
            t /= np.linalg.norm(t, axis=1)[:, None]
            # Level and upright strokes end square; the rest run on to be
            # cut off by the line, unless they start inside a letter.
            for end, d, inside in ((0, -t[0], run[0][1]), (-1, t[-1], run[-1][1])):
                level = min(abs(d)) < 1e-6
                q[end] += d * (hw if level else 3 * hw if inside in (0, 12) else 0)
            n = np.stack([-t[:, 1], t[:, 0]], 1)
            m = np.vstack([n[:1], n[:-1] + n[1:], n[-1:]])
            m /= np.linalg.norm(m, axis=1)[:, None]
            m *= (hw / (m * np.vstack([n, n[-1:]])).sum(1))[:, None]
            for a, b, ma, mb in zip(q[:-1], q[1:], m[:-1], m[1:]):
                k = max(1, int(np.ceil(np.linalg.norm(b - a) / .035)))
                for j in range(k):
                    e = [(a + (b - a) * f, ma + (mb - ma) * f) for f in (j / k, (j + 1) / k)]
                    c = clipped([e[0][0] - e[0][1], e[1][0] - e[1][1], e[1][0] + e[1][1], e[0][0] + e[0][1]], -hw, height + hw)
                    if len(c) < 3:
                        continue
                    P = np.array([place(*v) for v in c])
                    o = np.array(place(*(sum(c) / len(c)), .01)) - place(*(sum(c) / len(c)))
                    o /= np.linalg.norm(o)
                    if np.cross(P[1] - P[0], P[2] - P[0]) @ o < 0:
                        P = P[::-1]
                    T = np.array([[P[0], P[f], P[f + 1]] for f in range(1, len(P) - 1)])
                    p.tris(T, np.broadcast_to(o, T.shape), mat)


def across(p, f, uv, x0, x1, y0, y1, end, n=9, lift=.004, mat=DECAL):
    """Lettering across the nose (end -1) or tail (end 1)."""
    v = np.linspace(0, 1, 3)
    x = np.linspace(x0, x1, n) if end > 0 else np.linspace(x1, x0, n)
    P = np.array([[on(f, x=abs(q) + 1e-4, y=y0 + (y1 - y0) * b, side=end) * [np.sign(q) or 1, 1, 1] + [0, 0, end * lift] for q in x] for b in v])
    a, b, c, d = uv
    first = len(p.rows)
    p.grid(P, mat, uv=True)
    for r in p.rows[first:]:
        out = r[..., 5] * end < 0
        r[..., 3:6][out] *= -1
        r[..., 7] = a + (c - a) * r[..., 7]
        r[..., 8] = b + (d - b) * r[..., 8]


def on_top(p, f, uv, x0, x1, z0, z1, lift=.004, mat=DECAL, turned=False, n=7, rows=5):
    """Lettering on an upper surface, read from behind (or from ahead)."""
    xs, zs = np.linspace(x0, x1, n), np.linspace(z1, z0, rows)
    P = np.array([[on(f, x=abs(q) + 1e-4, z=z) * [np.sign(q) or 1, 1, 1] + [0, lift, 0] for q in xs] for z in zs])
    if turned:
        P = P[::-1, ::-1]
    a, b, c, d = uv
    first = len(p.rows)
    p.grid(P, mat, uv=True)
    for r in p.rows[first:]:
        out = r[..., 4] < 0
        r[..., 3:6][out] *= -1
        r[..., 7] = a + (c - a) * r[..., 7]
        r[..., 8] = b + (d - b) * r[..., 8]


def plate_pair(model, f, y0, y1, front=True, rear_z=None, front_z=None):
    p = model.part('plates', mirror=False, err=(0, 0, 0), far=1)
    z = (on(f, x=0, y=(y0 + y1) / 2)[2] if rear_z is None else rear_z) + .010
    p.box(TRIM, (0, (y0 + y1) / 2, z - .007), (.325, .155, .012), .003)
    p.decal(DECAL, [(-.155, y0, z), (.155, y0, z), (.155, y1, z), (-.155, y1, z)], PLATE)
    if front:
        fy = front[0] if isinstance(front, tuple) else .36
        z = (on(f, x=0, y=fy, side=-1)[2] if front_z is None else front_z) - .012
        p.box(TRIM, (0, fy, z + .007), (.325, .155, .012), .003)
        p.decal(DECAL, [(.155, fy - .07, z), (-.155, fy - .07, z), (-.155, fy + .07, z), (.155, fy + .07, z)], PLATE)
    return p
