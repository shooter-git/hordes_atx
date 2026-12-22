"""Pieces several vehicles share: seats, road wheels, mirrors, handles."""
from finish import *
from solid import *


def on(f, x=None, y=None, z=None, side=1):
    """A point of the surface along one axis through the given other two."""
    lo, hi = (.3, 1.4) if x is None else (.4, 3.4) if y is None else (0, side * 6.5)
    for _ in range(50):
        c = (lo + hi) / 2
        q = [c if x is None else x, c if y is None else y, c if z is None else z]
        v = float(np.asarray(f(*[np.array([k], float) for k in q]))[0])
        lo, hi = (c, hi) if v < 0 else (lo, c)
    return np.array(q, float)



def split(m, panes, holes, extra=None):
    """The shell, its glass and each named opening as separate meshes."""
    kind = np.zeros(len(m.t), int) if extra is None else extra.astype(int)
    for f in panes:
        kind[m.at(f) < 0] = 1
    for i, f in enumerate(holes.values()):
        kind[m.at(f) < 0] = 2 + i
    return {k: m.take_copy(kind == i) for i, k in enumerate(['shell', 'glass', *holes])}


def recessed(out, part, floors):
    """Set openings back along z: name -> (depth, floor, side)."""
    for k, (d, floor, side) in floors.items():
        w, shift = part[k], np.array([0, 0, d])
        out.wall(w, 0, side, lambda p, shift=shift: p + shift)
        out.tris(w.p[w.t] + shift, w.n[w.t], floor)


def handle(fine, f, z, y, reach=.024, half=.098, mat=None):
    """A pull handle over a dished cup in the door skin."""
    dz = [-half, -.62 * half, 0, .62 * half, half]
    hx = [on(f, y=y + .004, z=z + d)[0] for d in dz]
    off = (.002, .7 * reach, reach, .7 * reach, .002)
    fine.tube(PAINT2 if mat is None else mat, smooth([(h + o, y, z + d) for h, o, d in zip(hx, off, dz)], 3), .0125, 8, flat=.62)
    a = .72 * half
    ring = rounded([(z - a, y - .028), (z + a, y - .028), (z + a, y + .028), (z - a, y + .028)], .026, 4)
    dish = np.array([[on(f, y=v, z=u)[0] + .0012, v, u] for u, v in ring])
    c = np.broadcast_to([hx[2] + .0012, y, z], dish.shape)
    fine.tris(np.stack([c, np.roll(dish, -1, 0), dish], 1), np.broadcast_to([.94, .3, 0], (len(dish), 3, 3)), GLOSS)


def mirror(model, at, size, foot, tilt=.1, name='mirror', mat=None):
    """A door mirror about its centre, on a short foot from the door."""
    cx, cy, cz = at
    w, h, d = size
    pod = lambda x, y, z: smax(smax(np.abs(x - cx) - w, np.abs(y - cy - tilt * (x - cx)) - h, .06),
                               smax(z - cz - d, -(z - cz + d) + 2.2 * (y - cy) ** 2 + 1.2 * (x - cx + w * .4) ** 2, .02), .06)
    s = surface(pod, (cx - w - .03, cy - h - .04, cz - d - .03), (cx + w + .03, cy + h + .04, cz + d + .03), max(.006, h * .08), half=False)
    if mat is not None:
        s.mat[:] = mat
    e = .012
    shape = poly(rounded([(cx - w + e, cy - h + 2 * e), (cx + w - 2 * e, cy - h + 2 * e), (cx + w - 2 * e, cy + h - e), (cx - w + e, cy + h - 2 * e)], .25 * h))
    face = lambda x, y, z: np.where(z > cz + .3 * d, shape(x, y), 1.)
    s.cut(face)
    hole = s.take(s.at(face) < 0)
    p = model.part(name, err=(.0008, .004, .014))
    p.mesh(s)
    p.inset(hole, .010, CHROME, TRIM)
    for run, r in foot:
        p.tube(GLOSS if mat is None else mat, run, r, 8, flat=.6)
    return p


def spread(f, z0, z1, y, o, n=18):
    """A bright moulding along the flank at height y(z)."""
    run = np.array([on(f, y=float(y(z)), z=z) for z in np.linspace(z0, z1, n)])
    return np.array([run + k for k in o])


def cushion(c, x, z, w, y, mat=None):
    u = np.linspace(-1, 1, 7)
    rows = [[(x + w * a, y + .05 * abs(a) ** 3 + up, z + d) for a in u] for d, up in ((-.27, -.14), (-.27, -.02), (-.24, .02), (0, 0), (.25, -.01))]
    c.grid(np.array(rows), SEAT if mat is None else mat, flip=True)
    for s in (-1, 1):
        e = np.array([[r[0 if s < 0 else -1] for r in rows], [np.array(r[0 if s < 0 else -1]) - [0, .14, 0] for r in rows]])
        c.grid(e, SEAT if mat is None else mat, flip=s < 0)


def squab(c, x, z, w, h, y, mat=None, rest=True):
    mat = SEAT if mat is None else mat
    lean, u = .24, np.linspace(-1, 1, 7)
    rows = np.array([[(x + w * (1 - .16 * t * t) * a, y + h * t * .92, z + lean * h * t + .035 * (1 - a * a)) for a in u] for t in np.linspace(0, 1, 7)])
    deep = np.array([0, 0, .11])
    c.grid(rows, mat, flip=False)
    c.grid(rows + deep, mat, flip=True)
    c.grid(np.array([rows[-1], rows[-1] + [0, .025, .055], rows[-1] + deep]), mat, flip=False)
    c.grid(np.array([rows[:, 0], rows[:, 0] + deep]), mat, flip=False)
    c.grid(np.array([rows[:, -1], rows[:, -1] + deep]), mat, flip=True)
    if rest:
        top, back = y + h * .92, z + lean * h + .06
        c.box(mat, (x, top + .115, back + .02), (.25, .16, .085), .035)
        c.box(STEEL, (x, top + .02, back + .02), (.09, .06, .012), .002)


def wheel(model, name, r, width, spokes=5, split=True):
    """A road wheel about its own hub: the outer face toward +x."""
    t = model.part(name, mirror=False, kind='wheel', err=(.0011, .004, .012))
    w = width / 2
    rim = r * .70
    g = r - .007
    tread = [(-w, r - .03), (-w + .012, r - .006), (-w * .62, r), (-w * .60, g), (-w * .46, g), (-w * .44, r), (-w * .10, r), (-w * .08, g), (w * .08, g), (w * .10, r), (w * .44, r), (w * .46, g), (w * .60, g), (w * .62, r), (w - .012, r - .006), (w, r - .028)]
    wall = [(w + .006, r - .055), (w + .003, rim + .022), (w - .012, rim + .004)]
    inner = [(-w + .03, rim - .02), (-w + .01, rim), (-w - .004, r - .06)]
    t.lathe(TYRE, inner + tread + wall, n=40, sharp=30)
    t.lathe([ALLOY, ALLOY, STEEL, STEEL], [(w - .014, rim + .006), (w + .002, rim), (w - .004, rim - .012), (w - .05, rim - .022), (-w + .04, rim - .024)], n=40, sharp=40)
    t.lathe(UNDER, [(-w + .05, rim - .02), (-w + .05, 0)], n=24)
    t.lathe([DISC, DISC, STEEL, STEEL], [(-.02, rim * .80), (.0, rim * .80), (.0, rim * .42), (.02, rim * .40), (.02, 0)], n=32)
    a = np.linspace(.5, 1.35, 6)
    t.grid(np.array([[(x, k * np.cos(b), k * np.sin(b)) for b in a] for x, k in ((-.03, rim * .86), (.025, rim * .86), (.032, rim * .82), (.032, rim * .56), (.0, rim * .52))]), CALIPER)
    face = w - .006
    u = np.linspace(0, 1, 6)
    for i in range(spokes):
        for side in ((-1, 1) if split else (0,)):
            rad = rim * (.17 + .81 * u)
            mid = 2 * pi * i / spokes + side * (.055 + .20 * u ** 1.1)
            half = ((.030 - .010 * u) if split else (.044 - .012 * u)) * r / .33
            dish = face - .034 * (1 - u) ** 2 - .016 * np.sin(pi * u)
            rows = []
            for off, drop in ((-1.12, .035), (-1.0, .007), (-.72, 0), (.72, 0), (1.0, .007), (1.12, .035)):
                rows.append(np.stack([dish - drop, rad * np.cos(mid) - off * half * np.sin(mid), rad * np.sin(mid) + off * half * np.cos(mid)], 1))
            t.grid(np.array(rows), ALLOY)
    t.lathe([ALLOY, ALLOY, ALLOY, GLOSS, GLOSS], [(face - .075, rim * .30), (face - .034, rim * .27), (face - .022, rim * .20), (face - .018, .031), (face - .012, .028), (face - .012, 0)], n=20)
    for i in range(5):
        b = 2 * pi * (i + .5) / 5
        t.lathe(STEEL, [(-.012, .0095), (.002, .009), (.002, 0)], (face - .024, rim * .235 * np.cos(b), rim * .235 * np.sin(b)), n=6)



def truck_wheel(model, name, r, width, at, deep, mat=None, err=.0014):
    """A steel disc wheel with hand holes and a ring of nuts. deep is how far
    the disc sits inside the rim: little in front, a lot on a drive axle."""
    t = model.part(name, mirror=False, kind='wheel', err=(err, .005, .016), at=at)
    disc = ALLOY if mat is None else mat
    w, rim = width / 2, r * .56
    g = r - .012
    tread = [(-w, r - .05), (-w + .02, r - .008), (-w * .56, r), (-w * .53, g), (-w * .42, g), (-w * .39, r), (-w * .09, r), (-w * .06, g), (w * .06, g), (w * .09, r), (w * .39, r), (w * .42, g), (w * .53, g), (w * .56, r), (w - .02, r - .008), (w, r - .05)]
    wall = [(w + .008, r - .10), (w + .004, rim + .045), (w - .02, rim + .008)]
    t.lathe(TYRE, [(-w + .05, rim - .02), (-w - .004, r - .1)] + tread + wall, n=44, sharp=30)
    t.lathe([disc, disc, disc, STEEL], [(w - .022, rim + .012), (w + .006, rim + .004), (w - .006, rim - .016), (w - .05, rim - .03), (-w + .05, rim - .035)], n=40, sharp=40)
    x = w - deep
    # The disc, with its holes cut clean through.
    n, k = 60, 10
    a = 2 * pi * np.arange(n + 1) / n
    rows = [(x + .012, rim - .034), (x + .004, rim * .80), (x + .02, rim * .62), (x + .045, rim * .50), (x + .05, rim * .28)]
    P = np.array([[(d, q * np.cos(b), q * np.sin(b)) for b in a] for d, q in rows])
    for i in range(len(rows) - 1):
        if i == 1:
            for j in range(n):
                if j % (n // k) in (2, 3):
                    continue
                t.grid(P[i:i + 2, j:j + 2], disc)
        else:
            t.grid(P[i:i + 2], disc)
    t.lathe(UNDER, [(x - .05, rim - .034), (x - .06, 0)], n=20)
    t.lathe([ALLOY, STEEL, STEEL, STEEL], [(x + .045, rim * .30), (x + .095, rim * .27), (x + .115, rim * .20), (x + .12, 0)], n=20)
    for i in range(k):
        b = 2 * pi * (i + .5) / k
        t.lathe(CHROME, [(-.01, .017), (.028, .015), (.034, .008), (.034, 0)], (x + .046, rim * .40 * np.cos(b), rim * .40 * np.sin(b)), n=6, sharp=60)


def ladder(p, mat, a, b, across, w, pitch=.33, r=.022):
    """Two rails from a to b and the rungs between, w apart along across."""
    a, b, across = (np.asarray(q, float) for q in (a, b, across))
    for s in (-1, 1):
        p.tube(mat, [a + across * s * w / 2, b + across * s * w / 2], r, 6)
    n = int(np.linalg.norm(b - a) / pitch)
    for i in range(n):
        c = a + (b - a) * (i + .5) / n
        p.tube(mat, [c - across * w / 2, c + across * w / 2], r * .7, 5, cap=False)


def lamp_round(p, mat, at, aim, r):
    p.lathe([TRIM, CHROME, mat, mat], [(-.03, r * 1.12), (.012, r * 1.12), (.006, r * .95), (.018, r * .6), (.022, 0)], at, aim, 18)


def sheet(p, f, mat, z0, z1, y0, y1, lift, side=1, rows=7, columns=4, depth=.03):
    """A panel standing off a curved flank by lift, with closed edges."""
    zs, ys = np.linspace(z0, z1, columns), np.linspace(y0, y1, rows)
    base = np.array([[on(f, y=y, z=z) for z in zs] for y in ys])
    out = (base + [lift, 0, 0]) * [side, 1, 1]
    p.grid(out, mat, flip=side > 0)
    back = out - np.array([depth * side, 0, 0])
    for a, b, n in ((out[0], back[0], [0, -1, 0]), (out[-1], back[-1], [0, 1, 0]), (out[:, 0], back[:, 0], [0, 0, -1]), (out[:, -1], back[:, -1], [0, 0, 1])):
        p.quads(a[:-1], a[1:], b[1:], b[:-1], mat, n=n)


def spoked(model, name, r, at, fat=.022, spokes=20, disc=False):
    """A wire wheel: tyre, box rim, crossed spokes, hub."""
    t = model.part(name, mirror=False, kind='wheel', err=(.0005, .003, .01), at=at)
    a = np.linspace(-.5 * pi, 1.5 * pi, 9)
    q = r - fat
    t.lathe(TYRE, [(-fat * np.cos(b - pi / 2) * -1 * -1, q + fat * np.sin(b - pi / 2) * -1) for b in a], n=32, sharp=80)
    k = q - fat * .8
    t.lathe(ALLOY, [(-.6 * fat, k), (-.6 * fat, k + .5 * fat), (.6 * fat, k + .5 * fat), (.6 * fat, k), (0, k - .4 * fat), (-.6 * fat, k)], n=32, sharp=50)
    h = .030
    t.lathe([STEEL, ALLOY, ALLOY, STEEL], [(-.055, 0), (-.055, .008), (-h, .018), (h, .018), (.055, .008), (.055, 0)], n=12)
    for x in (-h, h):
        t.lathe(ALLOY, [(x - .002, 0), (x - .002, .030), (x + .002, .030), (x + .002, 0)], n=12)
    for i in range(spokes):
        s = 1 if i % 2 else -1
        b = 2 * pi * i / spokes
        c = b + (.45 if i % 4 < 2 else -.45)
        t.tube(CHROME, [(s * h, .028 * np.cos(c), .028 * np.sin(c)), (0, k * np.cos(b), k * np.sin(b))], .0021, 3, cap=False)
    if disc:
        t.lathe(DISC, [(-h - .008, .035), (-h - .008, .075), (-h - .005, .075), (-h - .005, .035)], n=20)
    return t


def bars(p, y, z, half, rise=.03, sweep=.05):
    """Handlebars with grips, brake levers and cables."""
    run = smooth([(-half, y, z + sweep), (-half * .55, y, z + sweep * .55), (-.07, y - rise, z), (.07, y - rise, z), (half * .55, y, z + sweep * .55), (half, y, z + sweep)], 5)
    p.tube(ALLOY, run, .0125, 8)
    for s in (-1, 1):
        a, b = np.array([s * half * .62, y, z + sweep * .62]), np.array([s * (half + .008), y, z + sweep * 1.01])
        k = np.linspace(0, 1, 9)[:, None]
        p.tube(RUBBER, a + (b - a) * k, .0175 + .0012 * (np.arange(9) % 2), 8)
        p.box(TRIM, a + [-s * .03, -.004, -.014], (.03, .03, .035), .008)
        p.tube(ALLOY, smooth([a + [-s * .03, -.01, -.03], a + [s * .01, -.014, -.062], a + [s * .09, -.02, -.058]], 4), .0058, 6)
        p.tube(TRIM, smooth([a + [-s * .035, -.01, -.03], [s * .06, y - .06, z - .075], [s * .012, y - .20, z - .03]], 5), .0032, 4)
