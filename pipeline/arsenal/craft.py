"""Shapes the salvage items share, on top of kit.py: blades, dished sheet,
spiral wraps, decals that follow a round surface, dents and blood.

Same axes as the kit, in millimetres: x right, y up the handle, z towards the
player. A striking edge faces -x.
"""
from math import pi, sin, cos, tau, hypot, floor, exp
from types import SimpleNamespace

import bmesh
from mathutils import Vector, noise

import kit
from kit import *

# Colours the items have in common.
ink, coal, iron, steel_grey, bare, silver = 0x15161a, 0x26292c, 0x3a3d40, 0x5a5f63, 0x8d9296, 0xb4b8ba
hickory, ash, dark_wood, char = 0xa9713d, 0xb98a55, 0x5e3620, 0x3a2416
tape, friction, leather, cord = 0x1f2022, 0x2b2a28, 0x5a3a24, 0x2f3a2a
red_enamel, brass, rust = 0x9c1f18, 0xb98f47, 0x6b3a20


def mix(a, b, t):
    t = max(0, min(1, t))
    return sum(round((a >> s & 255) * (1 - t) + (b >> s & 255) * t) << s for s in (16, 8, 0))


def step(a, b, x):
    t = max(0, min(1, (x - a) / (b - a)))
    return t * t * (3 - 2 * t)


def n3(x, y, z, k=.02, seed=0):
    """Smooth noise, roughly -1 to 1."""
    return noise.noise(Vector((x * k + seed * 7.13, y * k - seed * 3.7, z * k + seed)))


def grain(x, y, z, k=.02, seed=0):
    return noise.fractal(Vector((x * k + seed * 7.13, y * k - seed * 3.7, z * k + seed)), 1, 2.1, 4)


def tint(skin, f):
    """Paint a skin per corner: f(x, y, z) in item millimetres gives a colour.

    Keep it to broad fades: the packer thins what is flat in shape and colour,
    and the shader adds grain, chips and blotches of its own."""
    skin.color = f
    return skin


def rubbed(skin, f):
    """Wear the finish through where f(x, y, z) nears 1, not only at edges."""
    skin.rub = f
    return skin


def carve(skin, bm):
    """Cut a loose bmesh, made in the skin's own coordinates, out of it."""
    for b in (skin.bm, bm):
        bmesh.ops.recalc_face_normals(b, faces=b.faces)
    return skin.cut(SimpleNamespace(bm=bm, frame=skin.frame))


def spatter(*spots):
    """Dried blood or dirt: spots of (x, y, z, radius, strength) that fade out."""
    def f(x, y, z):
        return max(s * step(1.15, .25, hypot(x - cx, y - cy, z - cz) / r) for cx, cy, cz, r, s in spots)
    return f


def body(c, f, X, Y, T, s0=0, s1=1, ns=10, nv=6, bevel=.6, segments=1, limit=.5, smooth=.62, lean=None):
    """A blade or forged head: stations s along it, v from -1 (bottom) to 1.

    X(s, v) and Y(s, v) place the profile, T(s, v) is half the thickness.
    """
    if low():
        ns, nv = max(2, ns // 2), max(2, nv // 2)
    rows = []
    for i in range(ns + 1):
        s = s0 + (s1 - s0) * i / ns
        vs = [1 - 2 * j / nv for j in range(nv + 1)]
        row = [(X(s, v), Y(s, v), (lean(s, v) if lean else 0) + T(s, v)) for v in vs]
        row += [(X(s, v), Y(s, v), (lean(s, v) if lean else 0) - T(s, v)) for v in reversed(vs)]
        rows.append(row)
    return solid(c, f, rows, bevel, segments, limit=limit, smooth=smooth)


def sheet(c, f, fn, nu, nv, t, bevel=.35, limit=.6, smooth=.7, closed=False):
    """Bent sheet metal: fn(u, v) is the middle surface, t its thickness."""
    if low():
        nu, nv = max(2, nu // 2), max(2, nv // 2)
    p = [[Vector(fn(i / nu, j / nv)) for j in range(nv + 1)] for i in range(nu + 1)]
    bm = bmesh.new()
    sides = []
    for sign in (1, -1):
        grid = []
        for i in range(nu + 1):
            row = []
            for j in range(nv + 1):
                a = p[min(nu, i + 1)][j] - p[max(0, i - 1)][j]
                b = p[i][min(nv, j + 1)] - p[i][max(0, j - 1)]
                n = a.cross(b)
                n = n.normalized() if n.length > 1e-9 else Vector((0, 0, 1))
                th = t(i / nu, j / nv) if callable(t) else t
                row.append(bm.verts.new(p[i][j] + n * (sign * th / 2)))
            grid.append(row)
        sides.append(grid)
    a, b = sides
    for i in range(nu):
        for j in range(nv):
            bm.faces.new((a[i][j], a[i + 1][j], a[i + 1][j + 1], a[i][j + 1]))
            bm.faces.new((b[i][j], b[i][j + 1], b[i + 1][j + 1], b[i + 1][j]))
    for i in range(nu):
        bm.faces.new((a[i][0], b[i][0], b[i + 1][0], a[i + 1][0]))
        bm.faces.new((a[i][nv], a[i + 1][nv], b[i + 1][nv], b[i][nv]))
    for j in range(nv):
        bm.faces.new((a[0][j], a[0][j + 1], b[0][j + 1], b[0][j]))
        bm.faces.new((a[nu][j], b[nu][j], b[nu][j + 1], a[nu][j + 1]))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.003)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return Skin(bm, c, f, bevel, 1, limit, smooth)


def wrap(c, f, y0, y1, section, pitch=17, width=23, t=.9, seed=1, jitter=.05, n=22, path=None):
    """A strip wound up a handle, each turn lying over the last.

    section(y) gives the half axes (x, z) of what is under it, path(y) its centre.
    """
    n = seg(n, 10)
    turns = (y1 - y0 - width) / pitch
    count = int(turns * n)
    rows = []
    for i in range(count + 1):
        a = tau * i / n
        wob = jitter * pitch * n3(cos(a) * 9 + i * .2, i * .31, seed, .5, seed)
        y = y0 + width / 2 + pitch * i / n + wob
        row = []
        # The lower rim tucks onto the handle; the upper one is lifted by the turn beneath.
        for v, lift in ((-.5, t * .15), (-.42, t * 1.25), (.42, t * .95), (.5, t * .1)) if not low() else ((-.5, t * .2), (0, t * 1.4), (.5, t * .1)):
            yy = y + v * width
            # A coarse strip cuts across the curve: lift it clear of the handle.
            rx, rz = (q * (1.06 if low() else 1) for q in section(yy))
            cx, cz = path(yy) if path else (0, 0)
            under = t * .8 if v < 0 and i > n else 0
            row.append((cx + (rx + lift + under) * cos(a), yy, cz + (rz + lift + under) * sin(a)))
        rx, rz = section(y)
        cx, cz = path(y) if path else (0, 0)
        row.append((cx + (rx - .8) * cos(a), y, cz + (rz - .8) * sin(a)))
        rows.append(row)
    return solid(c, f, rows, 0, smooth=.75)


def stave(c, f, rows, n=20, power=1, bevel=0, limit=.5, smooth=.62):
    """A handle up y: (y, x centre, z centre, half width x, half depth z)."""
    g = lambda t: copysign(abs(t) ** power, t)
    n = seg(n, 8)
    return solid(c, f, [[(cx + a * g(cos(q)), y, cz + b * g(sin(q))) for q in (tau * (k + .5) / n for k in range(n))]
                        for y, cx, cz, a, b in rows], bevel, limit=limit, smooth=smooth)


def lerp_rows(rows, step_mm):
    """Smooth a short table of stations into one every few millimetres."""
    if low():
        step_mm *= 2
    out = []
    n = len(rows)
    for i in range(n - 1):
        p = [rows[max(0, min(n - 1, i + k))] for k in (-1, 0, 1, 2)]
        m = max(1, round(abs(p[2][0] - p[1][0]) / step_mm))
        for s in range(m):
            t = s / m
            row = []
            for q in range(len(p[0])):
                d1 = (p[2][q] - p[0][q]) / max(1e-6, p[2][0] - p[0][0]) * (p[2][0] - p[1][0])
                d2 = (p[3][q] - p[1][q]) / max(1e-6, p[3][0] - p[1][0]) * (p[2][0] - p[1][0])
                row.append((2 * t ** 3 - 3 * t * t + 1) * p[1][q] + (t ** 3 - 2 * t * t + t) * d1 + (3 * t * t - 2 * t ** 3) * p[2][q] + (t ** 3 - t * t) * d2)
            out.append(tuple(row))
    out.append(tuple(rows[-1]))
    return out


def decal(c, f, outline, radius, y=0, turn=0, t=.18, n=0):
    """A flat outline (x along the curve, y up) laid on an upright cylinder."""
    bm = bmesh.new()
    pts = []
    for (ax, ay), (bx, by) in zip(outline, outline[1:] + outline[:1]):
        m = max(1, int(abs(bx - ax) / 4))
        pts += [(ax + (bx - ax) * k / m, ay + (by - ay) * k / m) for k in range(m)]
    r = radius if callable(radius) else lambda _: radius
    vs = [bm.verts.new((px, py, 0)) for px, py in pts]
    bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    # Cut to strips so the face bends with the surface.
    xs = [p[0] for p in pts]
    x = floor(min(xs) / 5) * 5
    while x < max(xs):
        x += 5
        bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(x, 0, 0), plane_no=(1, 0, 0), dist=.001)
    out = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:])
    for v in out['geom']:
        if isinstance(v, bmesh.types.BMVert):
            v.co.z = -1.2
    for v in bm.verts:
        a = v.co.x / r(y + v.co.y) + turn
        q = r(y + v.co.y) + t + v.co.z
        v.co = (q * sin(a), y + v.co.y, q * cos(a))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return flat(Skin(bm, c, f, 0, 1, .5, .62))


def crumble(skin, k, depth, seed=0, sharp=None):
    """Push a finely divided skin about with noise: cast concrete, bent metal."""
    skin.bm.normal_update()
    moves = []
    for v in skin.bm.verts:
        x, y, z = v.co
        d = grain(x, y, z, k, seed) * depth
        if sharp:
            d -= sharp(x, y, z)
        moves.append((v, v.normal * d))
    for v, d in moves:
        v.co += d
    return skin


def recast(skin, voxel, faces, rough=0, k=.05, seed=0):
    """Pour a solid again out of small cells: soft arrises, no slivers."""
    ob = bpy.data.objects.new('Cast', mesh_of(skin.bm))
    bpy.context.scene.collection.objects.link(ob)
    m = ob.modifiers.new('Cells', 'REMESH')
    m.mode, m.voxel_size = 'VOXEL', voxel
    if rough:
        def shift(bm):
            bm.normal_update()
            for v, d in [(v, v.normal * rough * grain(*v.co, k, seed)) for v in bm.verts]:
                v.co += d
    for stage in ('cells', 'fewer'):
        out = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
        bm = bmesh.new()
        bm.from_mesh(out)
        ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh_clear()
        if stage == 'cells':
            if rough:
                shift(bm)
            old = ob.data
            ob.modifiers.clear()
            ob.data = mesh_of(bm)
            bpy.data.meshes.remove(old)
            bmesh.ops.triangulate(bm, faces=bm.faces)
            d = ob.modifiers.new('Fewer', 'DECIMATE')
            d.ratio = min(1, faces / max(1, len(bm.faces)))
            bm.free()
    mesh = ob.data
    bpy.data.objects.remove(ob)
    bpy.data.meshes.remove(mesh)
    skin.bm.free()
    skin.bm = bm
    skin.bevel, skin.whole = 0, None
    return skin


def divide(skin, size):
    """Split long edges until none is longer than size."""
    bm = skin.bm
    if low():
        size *= 2.2
    bmesh.ops.triangulate(bm, faces=bm.faces)
    for _ in range(7):
        long = [e for e in bm.edges if e.calc_length() > size]
        if not long:
            break
        bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
        bmesh.ops.triangulate(bm, faces=bm.faces)
    return skin


def straight(a, b, n):
    return [tuple(p + (q - p) * i / n for p, q in zip(a, b)) for i in range(n + 1)]


def hexagon(r, turn=0):
    return [(r * cos(tau * (k + turn) / 6), r * sin(tau * (k + turn) / 6)) for k in range(6)]


def nut(c, x, y, z, r, h, axis='z', out=1, f='galvanised', stud=0):
    """A hex nut or bolt head sitting on a face, out along +/- axis."""
    pts = hexagon(r)
    at0 = dict(x=x, y=y, z=z)[axis]
    pos = dict(x=(0, y, z), y=(x, 0, z), z=(x, y, 0))[axis]
    with at(*pos):
        plate(c, f, pts, *sorted((at0 - .3 * out, at0 + h * out)), .5, axis)
    if stud:
        lo_, hi = sorted((at0 + h * out, at0 + (h + stud) * out))
        lathe(c, f, [(lo_, r * .5), (hi - .4, r * .5), (hi, r * .4)] if out > 0 else [(lo_, r * .4), (lo_ + .4, r * .5), (hi, r * .5)],
              axis, 12, **{k: v for k, v in zip('xyz', pos)})


def curl(skin, r, y=0, turn=0, lift=0):
    """Lay a flat skin (x across, y up, z out) round an upright cylinder."""
    bm = skin.bm
    xs = [v.co.x for v in bm.verts] or [0]
    x = floor(min(xs) / 4) * 4
    while x < max(xs):
        x += 4
        bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces], plane_co=(x, 0, 0), plane_no=(1, 0, 0), dist=.001)
    for v in skin.bm.verts:
        a = v.co.x / r + turn
        q = r + lift + v.co.z
        v.co = (q * sin(a), y + v.co.y, q * cos(a))
    return skin


def flat(skin):
    """Paint, print or inlay: it lies on a surface and does not shade it."""
    skin.flat, skin.wear = True, 0
    return skin


# Sign-painter's capitals: runs of points on a grid 4 wide and 6 tall.
capitals = {
    'A': '0,0 0,4 1.3,6 2.7,6 4,4 4,0|0,2.2 4,2.2', 'B': '0,0 0,6 3,6 4,5.2 4,4 3,3.2 0,3.2|3,3.2 4,2.4 4,.8 3,0 0,0', 'C': '4,4.7 2.9,6 1.1,6 0,4.7 0,1.3 1.1,0 2.9,0 4,1.3',
    'D': '0,0 0,6 2.7,6 4,4.6 4,1.4 2.7,0 0,0', 'E': '4,6 0,6 0,0 4,0|0,3.1 3.1,3.1', 'F': '4,6 0,6 0,0|0,3.1 3.1,3.1', 'G': '4,4.7 2.9,6 1.1,6 0,4.7 0,1.3 1.1,0 2.9,0 4,1.3 4,2.8 2.4,2.8',
    'H': '0,0 0,6|4,0 4,6|0,3 4,3', 'I': '2,0 2,6', 'L': '0,6 0,0 4,0', 'M': '0,0 0,6 2,2.8 4,6 4,0', 'N': '0,0 0,6 4,0 4,6', 'O': '1.2,0 0,1.4 0,4.6 1.2,6 2.8,6 4,4.6 4,1.4 2.8,0 1.2,0',
    'P': '0,0 0,6 3,6 4,5.1 4,3.6 3,2.7 0,2.7', 'Q': '1.2,0 0,1.4 0,4.6 1.2,6 2.8,6 4,4.6 4,1.4 2.8,0 1.2,0|2.6,1.6 4.2,-.3', 'R': '0,0 0,6 3,6 4,5.1 4,3.7 3,2.8 0,2.8|2.2,2.8 4,0',
    'S': '4,4.8 3,6 1,6 0,5.1 0,4 1,3.2 3,2.8 4,2 4,.9 3,0 1,0 0,1.2', 'T': '0,6 4,6|2,6 2,0', 'U': '0,6 0,1.3 1.1,0 2.9,0 4,1.3 4,6', 'V': '0,6 2,0 4,6', 'X': '0,0 4,6|0,6 4,0', 'Y': '0,6 2,3 4,6|2,3 2,0',
    '1': '.7,4.7 2.2,6 2.2,0', '5': '4,6 0,6 0,3.5 2.9,3.5 4,2.5 4,1.1 2.9,0 1,0 0,1', '6': '3.8,5.2 2.9,6 1.1,6 0,4.7 0,1.2 1.1,0 2.9,0 4,1.1 4,2.4 2.9,3.4 0,3.4', '7': '0,6 4,6 1.4,0',
    'J': '4,6 4,1.3 2.9,0 1.1,0 0,1.3', 'K': '0,0 0,6|4,6 .4,2.7|1.4,3.6 4,0', 'W': '0,6 .9,0 2,4.4 3.1,0 4,6', 'Z': '0,6 4,6 0,0 4,0', '-': '.6,3 3.4,3',
    '0': '1.2,0 0,1.4 0,4.6 1.2,6 2.8,6 4,4.6 4,1.4 2.8,0 1.2,0', '2': '0,4.8 1,6 3,6 4,5 4,3.9 0,0 4,0', '3': '0,6 4,6 2,3.6 4,2.4 4,1.1 2.9,0 1,0 0,1', '4': '3,0 3,6 0,1.7 4,1.7', '9': '.2,.8 1.1,0 2.9,0 4,1.3 4,4.8 2.9,6 1.1,6 0,4.9 0,3.6 1.1,2.6 4,2.6',
    '8': '1,3.2 .1,4 .1,5.2 1,6 3,6 3.9,5.2 3.9,4 3,3.2 1,3.2 0,2.3 0,.9 1,0 3,0 4,.9 4,2.3 3,3.2', ' ': ''}


def print_(c, text, x, y, z, height, side=1, f='paint', weight=.15, axis='x', wide=.5):
    """Printed lettering with mitred corners, placed like kit.stamp()."""
    if low():
        return
    half = weight * height / 2
    h = height - 2 * half
    gap = .15 * height
    # A W needs the room of a letter and a half.
    spans = [(1.55 if ch == 'W' else 1) * wide * height for ch in text]
    start = -(sum(spans) + gap * (len(text) - 1)) / 2 + half
    bm = bmesh.new()
    for i, ch in enumerate(text):
        left, w = start + sum(spans[:i]) + gap * i, spans[i] - 2 * half
        for run in filter(None, capitals[ch].split('|')):
            pts = [Vector((left + float(a) / 4 * w, float(b) / 6 * h - h / 2)) for a, b in (q.split(',') for q in run.split())]
            loop = (pts[0] - pts[-1]).length < 1e-6
            if loop:
                pts.pop()
            n = len(pts)
            rows = []
            for k, p in enumerate(pts):
                before = (p - pts[k - 1]).normalized() if k or loop else None
                after = (pts[(k + 1) % n] - p).normalized() if k < n - 1 or loop else None
                a, b = before or after, after or before
                m = Vector((-(a + b).y, (a + b).x)).normalized()
                m *= half / max(.5, m.dot(Vector((-a.y, a.x))))
                rows.append([bm.verts.new((*q, 0)) for q in (p - m, p + m)])
            for (a, b), (d, e) in zip(rows, rows[1:] + (rows[:1] if loop else [])):
                bm.faces.new((a, d, e, b))
    face = dict(x=(0, side * pi / 2, 0), y=(-pi / 2, 0, 0), z=(0, 0, 0))[axis]
    with at(x, y, z, *face):
        return flat(kit.Skin(bm, c, f, 0, 1))


def shell_from(points, x0, x1, c, f, crown=6, bevel=2, segments=2, axis='x'):
    """A moulded casing: an outline that draws in towards both faces."""
    return plate(c, f, points, x0, x1, bevel, axis, segments, taper=(1 - crown / 60, crown))


def ribbed_grip(c, f, rib=None, ribs=9, bottom=-122):
    """The shared grip (kit.grip) with moulded finger ribs round it."""
    grip(c, f)
    if rib and not low():
        with raked():
            for k in range(ribs):
                q = -32 - k * (bottom + 40) / -(ribs - 1)
                oval(rib, 'rubber', [(z, q, w * 1.01 + 1, 2.6) for z, w in ((-29.4, 11), (-24, 15.4), (-15, 18), (15, 18), (24, 15.4), (29.4, 11))], .4, 24)


def trigger(c, y=-22, z=-52, f='polymer', high=24):
    sweep(c, f, curve([(0, y + high * .5, z + 5), (0, y + high * .2, z + 1), (0, y - high * .2, z), (0, y - high * .5, z - 5)], 4), [(3, 4.6), (3, 4.6), (2.4, 4.2)], up=(0, 0, 1),
          section=rounded(2, 2, .8, 3))


@contextmanager
def plain(fine=34):
    """Slender or minor things: no worn edges, few corners."""
    before = {k: len(v) for k, v in kit.item.parts.items()}
    yield
    for k, v in kit.item.parts.items():
        for s in v[before.get(k, 0):]:
            s.wear, s.fine = 0, fine


soft = {finishes.index(k) for k in ('cloth', 'paper', 'paint', 'glow', 'glass', 'liquid', 'rubber')}


def tidy(items, wear=1, step=34, clean=()):
    """Spend corners where they show: soft stuff has no edges to wear bright,
    and long faces are cut across, every `step` mm, so that none is a sliver.
    A big thing takes a big step: its light and dirt are sampled as coarsely.
    Its worn edges would then be a hand wide: name the finishes to keep `clean`."""
    spared = {finishes.index(f) for f in clean}
    def wrapped(model):
        def make():
            model()
            for s in (s for v in kit.item.parts.values() for s in v):
                if low() and s.rub:
                    # Few corners spread the wear wide: hold it back.
                    s.rub = lambda x, y, z, f=s.rub: .6 * f(x, y, z)
                if s.finish in soft and not s.rub:
                    s.wear, s.fine = 0, max(s.fine, 20)
                elif s.fine == 7:
                    s.fine = max(11, step * .32)
                if s.finish in spared:
                    s.wear = 0
                if s.wear == 1 and s.finish == finishes.index('steel'):
                    s.wear = wear
                if (low() and s.finish != finishes.index('enamel')) or not s.wear:
                    continue
                for i in range(3):
                    at0 = [v.co[i] for v in s.bm.verts]
                    a, b = min(at0), max(at0)
                    if b - a < 60:
                        continue
                    m = round((b - a) / step)
                    no = [0, 0, 0]
                    no[i] = 1
                    for k in range(1, m):
                        co = [0, 0, 0]
                        co[i] = a + (b - a) * k / m + .013
                        bmesh.ops.bisect_plane(s.bm, geom=[*s.bm.verts, *s.bm.edges, *s.bm.faces], plane_co=co, plane_no=no, dist=.004)
        return make
    return {k: wrapped(v) for k, v in items.items()}
