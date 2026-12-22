"""Zoox's carriage: the same at both ends, doors in the middle of each side,
a sensor cluster on every upper corner and nothing to steer with."""
import sys

from carbody import *

Z, R, HUB = 1.325, .365, .800


def body(x, y, z):
    a, b = np.abs(x), np.abs(z)
    side = a - (.835 - .085 * np.maximum(y - .95, 0) ** 1.6 - .05 * np.maximum(.42 - y, 0) - .22 * step(.86, 1.24, b) * (1 - step(.74, 1.02, y)))
    end = b - (1.665 - .30 * np.maximum(y - .92, 0) ** 1.75 - .10 * np.maximum(.45 - y, 0) - .07 * (a / .8) ** 3)
    top = y - (1.905 - .045 * (a / .8) ** 2.2 - .035 * (b / 1.5) ** 2.4)
    g = smax(side, end, .20)
    g = smax(g, top, .26)
    return smax(g, .20 - y, .05)


def build(override=True, view=False):
    """view: as seen from inside, with nothing on the front pane."""
    model = Model('zoox', wheels=[[HUB * s, R, z] for z in (-Z, Z) for s in (-1, 1)])
    m = surface(body, (0, .17, -1.72), (.88, 1.95, 1.72), .0135)
    fold = lambda q: lambda x, y, z: np.where(np.abs(x) > .45, q(np.abs(z), y), 1.)
    # The doors' dark glass, wider above than below, and each end's screen.
    door = fold(poly(rounded([(-.9, .30), (.56, .30), (.60, .62), (.86, .80), (.90, 1.10), (.84, 1.66), (.70, 1.735), (-.9, 1.735)], .10)))
    end = lambda x, y, z: np.where(np.abs(z) > .9, smax(smax(np.abs(x) - .665 + .10 * np.maximum(y - 1.2, 0), .985 - y, .10), y - 1.72, .09), 1.)
    strip = lambda x, y, z: np.where(np.abs(z) > .9, smax(np.abs(y - 1.555) - .012, np.abs(x) - .56, .006), 1.)
    jaw = lambda x, y, z: np.where((np.abs(z) > 1.05), y - .955 + .10 * step(.62, .80, np.abs(x)), 1.)
    grille = lambda x, y, z: np.where(np.abs(z) > 1.3, smax(np.abs(x) - .31, np.abs(y - .775) - .062, .05), 1.)
    lamp = lambda x, y, z: np.where(np.abs(z) > 1.2, smax(np.abs(np.abs(x) - .455) - .062, np.abs(y - .775) - .062, .028), 1.)
    well = lambda x, y, z: np.where(np.abs(x) > .50, np.hypot(np.maximum(y - R, 0), np.abs(z) - Z) - R - .05, 1.)
    for f in (well,):
        m.cut(f)
        m.drop(m.at(f) < 0)
    lip = m.rim()
    for f in (door, end, jaw, lamp, grille, strip):
        m.cut(f)
    m.cut(door, .022)
    m.seam(lambda x, y, z: np.where((np.abs(x) > .5) & (y > .30) & (y < 1.74) & (np.abs(z) < .3), z, 1.))
    m.seam(lambda x, y, z: np.where((np.abs(x) > .5) & (y > .30) & (y < 1.735) & (np.abs(np.abs(z) - .44) < .2), np.abs(z) - .44, 1.))
    m.seam(lambda x, y, z: np.where((np.abs(x) > .5) & (np.abs(z) < .56), y - .72, 1.))
    m.seam(lambda x, y, z: np.where((np.abs(z) > 1.2), y - .52, 1.))
    m.edge(lamp)
    m.edge(grille)
    x, y, z = m.centre().T
    m.mat[:] = PAINT
    m.paint(m.at(jaw) < 0, TRIM)
    m.paint((m.at(end) < .0) | (m.at(door) < .022), GLOSS)
    m.paint(y < .28, TRIM)
    # Glass above the waist of the doors and in the end screens.
    clear = lambda x, y, z: np.where(np.abs(x) > .45, smax(door(x, y, z) + .02, .78 - y, .03), 1.)
    m.cut(clear)
    clear_end = (lambda x, y, z: smax(end(x, y, z) + .03, 1.02 - y, .03)) if view else (lambda x, y, z: smax(smax(end(x, y, z) + .03, 1.02 - y, .03), y - 1.50, .03))
    m.cut(clear_end)
    part = split(m, (clear, clear_end), dict(lamp=lamp, grille=grille, strip=strip))
    out = model.part('body', lift=.07)
    glass = model.part('glass', kind='glass')
    fine = model.part('fine', err=(.0008, .004, .016), far=1)
    under = model.part('under', err=(.002, .008, .02), far=1)
    out.mesh(part['shell'])
    glass.mesh(part['glass'], GLASS, .004)
    out.wall(part['glass'], .010, GLOSS)
    if view:
        glass.mesh(part['strip'], GLASS, .004)
    else:
        out.inset(part['strip'], .002, CLEAR, GLOSS)
    for k, d, mat, wall in (('lamp', .035, BOWL, TRIM), ('grille', .05, UNDER, TRIM)):
        w = part[k]
        push = lambda p, d=d: p - np.stack([0 * p[:, 2], 0 * p[:, 2], np.sign(p[:, 2]) * d], 1)
        out.wall(w, 0, wall, push)
        out.tris(push(w.p)[w.t], w.n[w.t], mat)
        if k == 'lamp':
            glass.mesh(w, GLASS)
    # The rear end shows red: a thin frame inside its lamps.
    for sgn, mat in ((-1, CLEAR), (1, TAIL)):
        ring = rounded([(.405, .725), (.505, .725), (.505, .825), (.405, .825)], .02, 3)
        fine.tube(mat, [on(body, x=u, y=v, side=sgn) - [0, 0, sgn * .012] for u, v in ring], .009, 6, closed=True)
        fine.box(GLOSS, on(body, x=.0, y=.775, side=sgn) - [0, 0, sgn * .03], (.52, .018, .02), .006)
        fine.box(TRIM, on(body, x=.40, y=.44, side=sgn) + [0, 0, sgn * .002], (.05, .075, .012), .012)
        fine.box(AMBER, on(body, x=.60, y=1.06, side=sgn) + [0, 0, sgn * -.012], (.012, .045, .014), .004)
    a = m.p[lip[:, 0]]
    lip = lip[np.abs(np.hypot(np.maximum(a[:, 1] - R, 0), np.abs(a[:, 2]) - Z) - R - .05) < .02]
    under.strip(m.p, m.p - [.18, 0, 0], lip[:, ::-1], UNDER)
    # Each wheel sits outside the tub under its own black mudguard.
    guard = model.part('guards', err=(.0010, .004, .014))
    for zc in (-Z, Z):
        f = lambda x, y, z, zc=zc: np.maximum(smax(np.abs(np.hypot(y - R, z - zc) - R - .055) - .020, np.abs(x - .795) - .135 + .10 * np.maximum(np.hypot(y - R, z - zc) - R - .03, 0) * 2, .035), .36 - y - .9 * np.maximum((z - zc) * np.sign(zc), 0))
        s = surface(f, (.62, .02, zc - .50), (.98, .86, zc + .50), .0125, half=False)
        s.mat[:] = TRIM
        guard.mesh(s)
        under.tube(STEEL, [(.30, R, zc), (.72, R, zc)], .05, 8)
        under.box(UNDER, (.52, R, zc), (.10, .20, .30), .02)
    under.box(UNDER, (.36, .24, 0), (.72, .07, 2.9), .02)
    # Corner clusters on stub arms, and the two domes on the roof.
    for zc in (-1, 1):
        q = np.array([.735, 1.745, 1.30 * zc])
        guard.tube(TRIM, [q - [.10, .03, .10 * zc], q + [.035, .0, .035 * zc]], .036, 8)
        guard.lathe([TRIM, GLOSS, GLOSS, TRIM, TRIM], [(-.075, 0), (-.07, .060), (.055, .060), (.060, .068), (.085, .066), (.090, 0)], q + [.075, .070, .075 * zc], (0, 1, 0), 20)
        for u in (-1, 1):
            c = q + [.085 + .055 * (u > 0), -.035, zc * (.085 + .055 * (u < 0))]
            guard.lathe([TRIM, TRIM, GLOSS], [(-.05, 0), (-.045, .036), (.03, .034), (.032, 0)], c, (.4 + u * .6, -.1, zc * (.4 - u * .6)), 14)
        guard.lathe([TRIM, TRIM, GLOSS], [(0, .075), (.03, .07), (.055, .045), (.062, 0)], (0, on(body, x=0, z=.98 * zc)[1] - .004, .98 * zc), (0, 1, 0), 20)
    for s_ in (.70, .30):
        fine.box(AMBER, on(body, y=1.20, z=1.0) + [.001, 0, 0], (.008, .05, .016), .003)
        break
    words = model.part('words', mirror=False, err=(0, 0, 0), far=1)
    for sg in (-1, 1) if not view else ():
        q = [on(body, y=v, z=w_) + [.006, 0, 0] for v, w_ in ((1.10, -.30 * sg * -1), (1.10, -.12 * sg * -1), (1.26, -.12 * sg * -1), (1.26, -.30 * sg * -1))]
        zs = (.62, .78) if sg < 0 else (.78, .62)
        x0, x1 = on(body, y=1.02, z=.70)[0] + .006, on(body, y=1.18, z=.70)[0] + .006
        words.decal(DECAL, [(sg * x0, 1.02, zs[0]), (sg * x0, 1.02, zs[1]), (sg * x1, 1.18, zs[1]), (sg * x1, 1.18, zs[0])], ZOOX)
        del q
        zz = [on(body, x=.30, y=v, side=sg)[2] + sg * .006 for v in (1.04, 1.16)]
        xs = (.24, .36) if sg > 0 else (.36, .24)
        words.decal(DECAL, [(xs[0], 1.04, zz[0]), (xs[1], 1.04, zz[0]), (xs[1], 1.16, zz[1]), (xs[0], 1.16, zz[1])], ZOOX)
        zz = on(body, x=0, y=.455, side=sg)[2] + sg * .010
        words.box(TRIM, (0, .455, zz - sg * .007), (.325, .155, .012), .003)
        xs = (-.155, .155) if sg > 0 else (.155, -.155)
        words.decal(DECAL, [(xs[0], .385, zz), (xs[1], .385, zz), (xs[1], .525, zz), (xs[0], .525, zz)], PLATE)
        # A line of light over each end says what has happened to the service.
        zt = [on(body, x=.0, y=v, side=sg)[2] + sg * .004 for v in (1.395, 1.475)]
        xs = (-.30, .30) if sg > 0 else (.30, -.30)
        words.decal(SCREEN, [(xs[0], 1.395, zt[0]), (xs[1], 1.395, zt[0]), (xs[1], 1.475, zt[1]), (xs[0], 1.475, zt[1])], PAUSED)
    # Two benches face each other.
    c = model.part('cabin', err=(.002, .008, .02), far=1)
    c.box(LINER, (.38, .335, 0), (.76, .03, 2.5), .01)
    c.box(LINER, (.34, 1.84, 0), (.68, .02, 2.2), .01)
    for s_ in (-1, 1):
        n0 = len(c.rows)
        cushion(c, .34, .98, .31, .78, OLIVE)
        if not (view and s_ < 0):
            squab(c, .34, 1.14, .31, .60, .80, OLIVE)
        c.box(PANEL, (.36, .53, 1.12), (.72, .40, .50), .05)
        if s_ < 0:
            for r in c.rows[n0:]:
                r[..., [2, 5]] *= -1
    if override:
        from tesla import yoke
        yoke(model.part('override', mirror=False, err=(.001, .006, .02), far=0), np.array([0, .98, -1.02]), turn(-.4))
    aero_wheel(model, 'wheel', R, .215, None, 4, GLOSS, ALLOY)
    return model


if __name__ == '__main__':
    build().save(sys.argv[1])
