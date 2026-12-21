"""What turns the sedan into a patrol car: added on top of sedan.fleet."""
from common import *
import sedan



def on_flank(z, y, lift=.003):
    p = sedan.on(sedan.body, y=y, z=z)
    return p + [lift, 0, 0]


def wrap(part, z0, z1, y0, y1, uv, side, n=10):
    """Lettering laid over the curve of the doors. side -1 is the left."""
    u = np.linspace(0, 1, n)
    v = np.linspace(0, 1, 5)
    z = z0 + (z1 - z0) * u
    P = np.array([[on_flank(a, y0 + (y1 - y0) * b) * [side, 1, 1] for a in (z if side < 0 else z[::-1])] for b in v])
    a, b, c, d = uv
    i0 = len(part.rows)
    part.grid(P, DECAL, uv=True, flip=False)
    for r in part.rows[i0:]:
        n_out = r[..., 3] * side < 0
        r[..., 3:6][n_out] *= -1
        r[..., 7] = a + (c - a) * r[..., 7]
        r[..., 8] = b + (d - b) * r[..., 8]


def build(folder):
    model = Model('police')
    top = lambda x, z: on(sedan.body, x=x, z=z)[1]
    # The light bar: two lens blocks over a black deck, on low feet.
    bar = model.part('bar', mirror=False, err=(.0006, .003, .010))
    y = top(0, .0) + .052
    lens = lambda x0, x1: lambda x, h, z: smax(smax(np.abs(x - (x0 + x1) / 2) - (x1 - x0) / 2, np.abs(z) - .125 + .10 * np.maximum(np.abs(x) - .40, 0) + .9 * np.maximum(h - y - .045, 0), .03), smax(y + .012 - h, h - y - .082, .012), .03)
    for x0, x1, mat in ((-.60, -.125, RED_LIGHT), (.125, .60, BLUE_LIGHT)):
        s = surface(lens(x0, x1), (x0 - .02, y - .01, -.16), (x1 + .02, y + .11, .16), .009, half=False)
        s.mat[:] = mat
        bar.mesh(s)
        for k in range(1, 4):
            x = x0 + (x1 - x0) * k / 4
            bar.box(GLOSS, (x, y + .046, 0), (.012, .076, .244), .002)
    bar.box(GLOSS, (0, y + .046, 0), (.26, .070, .20), .012)
    bar.box(TRIM, (0, y + .002, 0), (1.18, .024, .21), .008)
    for s in (-1, 1):
        bar.box(CLEAR, (s * .065, y + .05, -.102), (.085, .035, .006), .003)
        x = s * .50
        h = top(x, 0)
        bar.box(TRIM, (x, (h + y) / 2, 0), (.05, y - h + .02, .14), .006)
    # Push bar.
    push = model.part('push', err=(.001, .005, .02), far=1)
    for x in (.16, .40):
        push.box(TRIM, (x, .50, -2.335), (.035, .40, .055), .010)
        push.tube(STEEL, [(x, .40, -2.31), (x, .37, -2.12)], .02, 6)
    push.tube(TRIM, smooth([(0, .69, -2.35), (.40, .69, -2.35), (.56, .665, -2.31), (.60, .56, -2.285), (.56, .44, -2.30), (.40, .42, -2.345), (0, .42, -2.345)], 4), .020, 8)
    push.box(TRIM, (0, .555, -2.35), (.80, .055, .035), .010)
    for x in (.27,):
        push.box(RED_LIGHT if x < 0 else BLUE_LIGHT, (x, .625, -2.352), (.09, .035, .03), .006)
    # Pillar spotlight, aerials, boot lip lamp, cage behind the front seats.
    extra = model.part('extra', mirror=False, err=(.0008, .004, .02), far=1)
    q = np.array([-.845, 1.02, -.86])
    extra.lathe([CHROME, CHROME, CHROME, CLEAR], [(-.075, 0), (-.065, .035), (-.01, .062), (.012, .062), (.004, 0)], q + [-.05, .05, -.02], (-.12, .05, -1), 16)
    extra.tube(CHROME, [q + [.07, -.05, .05], q + [-.03, .0, .02]], .012, 6)
    for x, z, h in ((.28, 1.0, .46), (-.28, 1.0, .30)):
        t = top(x, z)
        extra.lathe(TRIM, [(0, .022), (.02, .018), (.04, .006)], (x, t - .004, z), (0, 1, 0), 10)
        extra.tube(TRIM, [(x, t + .03, z), (x, t + .03 + h, z + .10)], [.004, .0025], 5)
    cage = model.part('cage', err=(.001, .01, .03), far=0)
    for i in range(6):
        cage.tube(STEEL, [(.055 + i * .11, .92, .50), (.05 + i * .10, 1.36, .50)], .005, 5)
    for h in (.93, 1.15, 1.36):
        cage.tube(STEEL, [(0, h, .50), (.72 - .3 * (h - .93), h, .50)], .008, 5)
    letters = model.part('letters', mirror=False, err=(.002, .004, .01), far=1)
    for side in (-1, 1):
        wrap(letters, -.62, .60, .44, .745, LETTERS, side, 18)
        wrap(letters, 1.38, 1.76, .81, .92, UNIT, side, 6)
    model.save(folder)


if __name__ == '__main__':
    import sys
    build(sys.argv[1])
