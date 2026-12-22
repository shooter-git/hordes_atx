"""The stainless pickup: flat planes meeting at hard edges."""
import sys

from carbody import *

ZF, ZR, R, HUB = -1.818, 1.818, .445, .862
FRONT, REAR = -2.84, 2.84


def plane(z0, y0, z1, y1):
    """Signed distance above the line from (z0, y0) to (z1, y1)."""
    d = np.hypot(z1 - z0, y1 - y0)
    n = (-(y1 - y0) / d, (z1 - z0) / d)
    return lambda y, z: (z - z0) * n[0] + (y - y0) * n[1]


ramp = plane(-2.72, 1.035, -.42, 1.795)
fall = plane(-.42, 1.795, 2.70, 1.270)
belt = lambda z: 1.045 + .072 * (z + 2.7) / 5.4


def body(x, y, z):
    a = np.abs(x)
    b = belt(z)
    # Below the belt the flank leans out to it, above it leans in to the roof.
    low = (a - (1.012 - .085 * (b - y) - .20 * np.maximum(np.abs(z) - 2.25, 0) ** 1.6)) * .99
    high = (a - (1.012 - .515 * (y - b) - .20 * np.maximum(np.abs(z) - 2.25, 0) ** 1.6)) * .89
    k = .010
    g = smax(low, high, k)
    vee = .055 * a
    g = smax(g, ramp(y, z - vee), k)
    g = smax(g, fall(y, z), k)
    g = smax(g, (-2.72 - .115 * np.clip((1.035 - y) / .375, -1, 1) + .13 * a * a) - z, k)
    g = smax(g, z - (2.80 + .10 * (y - .8)), k)
    return smax(g, .36 - y, .02)


def build():
    model = Model('cybertruck', wheels=[[HUB * s, R, z] for z in (ZF, ZR) for s in (-1, 1)])
    m = surface(body, (0, .33, -2.92), (1.05, 1.83, 2.92), .0145)
    pts = lambda zc: poly([(zc - .66, .10), (zc - .60, .70), (zc - .36, 1.005), (zc + .36, 1.005), (zc + .60, .70), (zc + .66, .10)])
    inner = [poly([(zc - .54, .10), (zc - .50, .66), (zc - .30, .925), (zc + .30, .925), (zc + .50, .66), (zc + .54, .10)]) for zc in (ZF, ZR)]
    outer = [pts(zc) for zc in (ZF, ZR)]
    well = lambda x, y, z: np.where(np.abs(x) > .5, np.minimum(inner[0](z, y), inner[1](z, y)), 1.)
    flare = lambda x, y, z: np.where(np.abs(x) > .5, np.minimum(outer[0](z, y), outer[1](z, y)), 1.)
    m.cut(well)
    m.drop(m.at(well) < 0)
    lip = m.rim()
    # Side glass between the belt and the roof's two slopes.
    day = lambda x, y, z: np.where((np.abs(x) > .45), np.maximum(np.maximum(belt(z) + .018 - y, np.maximum(ramp(y, z - .05), fall(y, z)) + .085), np.maximum(-1.62 - z, z - 1.02 - .30 * (y - 1.2))), 1.)
    posts = [lambda x, y, z: z - .015 + .10 * (y - 1.1), lambda x, y, z: z - .10 + .10 * (y - 1.1)]
    glassy = lambda x, y, z: np.where((y > 1.18) & (z < .1), np.maximum(np.maximum(np.abs(x) - (.90 - .60 * (y - 1.18)), -1.98 + .04 * np.abs(x) - z), z + .47), 1.)
    top = lambda x, y, z: np.where((y > 1.4) & (z > -.6), np.maximum(np.maximum(np.abs(x) - (.93 - .60 * (y - 1.18)), -.40 - z), z - .92), 1.)
    cover = lambda x, y, z: np.where((y > 1.15) & (z > .7), np.maximum(np.maximum(np.abs(x) - (.915 - .52 * (y - 1.18)), 1.00 - z), z - 2.70), 1.)
    bar = lambda x, y, z: np.where(z < -2.0, np.maximum(np.abs(y - 1.012 + .035 * np.abs(x)) - .014, np.abs(x) - .97), 1.)
    seat_ = lambda x, y, z: np.where(z < -2.0, np.maximum(np.abs(y - 1.004 + .035 * np.abs(x)) - .034, np.abs(x) - 1.2), 1.)
    tail = lambda x, y, z: np.where(z > 2.6, np.maximum(np.abs(y - 1.205) - .012, np.abs(x) - .93), 1.)
    clad = lambda x, y, z: y - (.60 - .02 * step(0, 1, np.abs(z)))
    lower_lamp = lambda x, y, z: np.where(z < -2.3, np.maximum(np.abs(y - .618) - .018, np.abs(np.abs(x) - .70) - .20), 1.)
    slot = lambda x, y, z: np.where(z < -2.3, smax(np.abs(y - .47) - .042, np.abs(x) - .60, .02), 1.)
    for f in (day, glassy, top, cover, bar, seat_, tail, lower_lamp, slot, flare, clad):
        m.cut(f)
    for f in (day, glassy):
        m.cut(f, .018)
    for q in posts:
        m.cut(lambda x, y, z, q=q: np.where(day(x, y, z) < .03, q(x, y, z), 1.))
    doors = [line([(-.98, .60), (-1.02, 1.09)]), line([(.045, .60), (.050, 1.12)]), line([(1.02, .60), (1.12, 1.13)])]
    for q in doors:
        m.seam(side(q, .7))
    m.seam(lambda x, y, z: np.where((np.abs(x) < 1.0) & (z < -1.6) & (y > .9), z + 2.02 - .04 * np.abs(x), 1.))
    m.seam(lambda x, y, z: np.where(z > 2.6, np.abs(x) - .80, 1.))
    m.seam(cover)
    x, y, z = m.centre().T
    m.mat[:] = STAINLESS
    m.paint((m.at(clad) < 0) | (m.at(flare) < 0), TRIM)
    m.paint((m.at(day) < .018) | (m.at(glassy) < .018) | (m.at(top) < 0) | (m.at(seat_) < 0), GLOSS)
    m.paint(m.at(cover) < 0, TRIM)
    pane = (m.at(day) < 0) & ~((posts[0](x, y, z) > 0) & (posts[1](x, y, z) < 0))
    part = split(m, (glassy,), dict(bar=bar, tail=tail, lower=lower_lamp, slot=slot), pane)
    out = model.part('body', lift=.07)
    glass = model.part('glass', kind='glass')
    fine = model.part('fine', err=(.0008, .004, .02), far=1)
    under = model.part('under', err=(.002, .008, .02), far=1)
    out.mesh(part['shell'])
    glass.mesh(part['glass'], GLASS, .005)
    out.wall(part['glass'], .010, GLOSS)
    out.inset(part['bar'], .004, BOWL, GLOSS)
    out.inset(part['tail'], .004, TAIL, GLOSS)
    out.inset(part['lower'], .006, CLEAR, GLOSS)
    w = part['slot']
    out.wall(w, 0, TRIM, lambda p: p + [0, 0, .08])
    out.tris(w.p[w.t] + [0, 0, .08], w.n[w.t], UNDER)
    for k in range(3):
        fine.tube(TRIM, [on(body, x=x, y=.445 + .026 * k, side=-1) + [0, 0, .03] for x in np.linspace(0, .56, 5)], .006, 5)
    # The flares stand proud of the flank as thick black plates.
    for q, zc in ((outer[0], ZF), (outer[1], ZR)):
        run = [(zc - .60, .60), (zc - .575, .70), (zc - .345, .99), (zc + .345, .99), (zc + .575, .70), (zc + .60, .60)]
        inn = [(zc - .525, .60), (zc - .50, .66), (zc - .30, .925), (zc + .30, .925), (zc + .50, .66), (zc + .525, .60)]
        outp = np.array([on(body, y=v, z=u) + [.030, 0, 0] for u, v in run])
        innp = np.array([on(body, y=v - .001, z=u) + [.040, 0, 0] for u, v in inn])
        for i in range(5):
            A, B_, C, D = outp[i], outp[i + 1], innp[i + 1], innp[i]
            out.quads([A], [B_], [C], [D], TRIM, n=[1, .1, 0])
            n = np.cross([1, 0, 0], B_ - A)
            n = n if n[1] > 0 or abs(n[1]) < 1e-9 else -n
            out.quads([A], [B_], [B_ - [.05, 0, 0]], [A - [.05, 0, 0]], TRIM, n=n)
            out.quads([D], [C], [C - [.12, 0, 0]], [D - [.12, 0, 0]], TRIM, n=-n)
    a = m.p[lip[:, 0]]
    lip = lip[a[:, 0] > .5]
    under.strip(m.p, m.p - [.40, 0, 0], lip[:, ::-1], UNDER)
    for hub in (ZF, ZR):
        under.box(UNDER, (.585, .66, hub), (.02, .60, 1.12), .004)
        under.tube(STEEL, [(0, .42, hub), (.80, R, hub)], .045, 8)
    under.box(UNDER, (.40, .385, 0), (.80, .06, 5.0), .01)
    # Wedge mirrors on arms, one great wiper, tow hooks, handles that aren't.
    mir = model.part('mirror', err=(.0008, .004, .014))
    c = np.array([1.095, 1.205, -.86])
    mir.plate(TRIM, [(-.17, -.055), (.10, -.075), (.10, .085), (-.05, .075)], .16, c + [-.08, 0, 0], u=(0, 0, 1), v=(0, 1, 0), r=.010, back=True)
    mir.box(CHROME, c + [0, .004, .103], (.13, .125, .004), .001)
    mir.tube(TRIM, [(.955, 1.115, -.86), (1.05, 1.165, -.86)], [.035, .028], 8, flat=.6)
    one = model.part('one', mirror=False, err=(.0008, .004, .02), far=1)
    one.tube(TRIM, [on(body, x=.80, z=-1.93) + [0, .012, 0], on(body, x=.62, z=-.95) + [0, .014, 0], on(body, x=.56, z=-.62) + [0, .012, 0]], [.014, .010, .007], 6)
    fine.box(GLOSS, on(body, y=1.02, z=-.92), (.006, .035, .035), .002)
    fine.box(GLOSS, on(body, y=1.05, z=.12), (.006, .035, .035), .002)
    fine.box(TRIM, (.60, .46, -2.845), (.05, .05, .06), .012)
    p = plate_pair(model, body, .50, .64, (.47,), rear_z=on(body, x=0, y=.57)[2])
    across(p, body, TEE, -.05, .05, .80, .90, 1)
    c_, wheel_ = cabin(model, .70, .52, 1.10, -.22, screen=(0, .40, .24), dash_y=1.12, w=.86, mat=LINER)
    c_.quads([[0, .5, 1.0]], [[.88, .5, 1.0]], [[.70, 1.5, .96]], [[0, 1.52, .96]], PANEL, n=[0, 0, -1])
    aero_wheel(model, 'wheel', R, .275, None, 6, GLOSS, TRIM)
    return model


if __name__ == '__main__':
    build().save(sys.argv[1])
