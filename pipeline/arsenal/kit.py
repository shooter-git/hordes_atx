"""A small modelling kit for the arsenal: lofts, plates, lathes, sweeps and
cuts, each beveled with flat-shaded planes, plus the baker and exporter.

Measurements are millimetres in the game's own axes: x right, y up, z towards
the player, so a muzzle points down -z and a handle stands along y.
Every solid is a closed outer skin. Nothing inside an item is modelled.

A module of models ends with `items = {'Fire axe': fire_axe, ...}`; build.py
calls each function twice, once for the hands and once (low() is true) for the
copy that lies in the street, and writes raw/<slug>.npz for pack.mjs.
  layer('mag')            what follows belongs to that part
  mark('muzzle', x, y, z) a named point, or an axis with direction=(0, 0, -1)
  bloody(f), dusty(f)     f(x, y, z) in mm gives 0 to 1
  a colour                0xrrggbb, or f(x, y, z) giving one, for fades and prints
  skin.grain = 'y'        which way wood or brushing runs; the longest side if unset
  skin.rub = f            f(x, y, z) in mm, 0 to 1: paint worn through, not only at edges
"""
import json
from contextlib import contextmanager
from math import pi, sin, cos, atan2, hypot, copysign, tau
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

# Finish numbers are shared with src/arsenal.ts.
finishes = ['paint', 'steel', 'bright', 'enamel', 'polymer', 'rubber', 'wood', 'timber',
            'concrete', 'cloth', 'paper', 'galvanised', 'brass', 'cast', 'lens', 'leather',
            'glow', 'glass', 'wire', 'flesh', 'ground', 'liquid', 'chequer', 'knurl', 'stipple', 'cased']
# Drawn in a second pass, so what is behind them shows through.
clear = ('glass', 'liquid')


class Item:
    def __init__(self, name, low):
        self.name, self.low = name, low
        self.parts, self.pivots = {}, {}


item = None
part = 'shell'
frames = [Matrix()]
stain = None
dust = None


def low():
    return item.low


def seg(n, least=6):
    """Fewer sides on the copy that lies in the street."""
    return n if not item.low else max(least, int(n * .5))


@contextmanager
def layer(name):
    global part
    was, part = part, name
    yield
    part = was


@contextmanager
def at(x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    """Move, then turn (radians, y then x then z), everything made inside."""
    m = Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z')
    if s != 1:
        m = m @ (Matrix.Diagonal((*s, 1)) if isinstance(s, tuple) else Matrix.Scale(s, 4))
    frames.append(frames[-1] @ m)
    yield
    frames.pop()


@contextmanager
def bloody(f):
    """f(x, y, z) in item millimetres gives how much dried blood lands there."""
    global stain
    was, stain = stain, f
    yield
    stain = was


@contextmanager
def dusty(f):
    """The same for dirt and dust, on top of what settles in the corners."""
    global dust
    was, dust = dust, f
    yield
    dust = was


def mark(name, x, y, z, direction=None):
    """A pivot of the item: a point in millimetres and, for a hinge, its axis."""
    m = frames[-1]
    entry = dict(at=[round(c * .001, 6) for c in m @ Vector((x, y, z))])
    if direction:
        entry['axis'] = [round(c, 5) for c in (m.to_3x3() @ Vector(direction)).normalized()]
    item.pivots[name] = entry


class Skin:
    """One solid, held as a bmesh until the finish() that bevels it."""

    def __init__(self, bm, color, finish, bevel, segments, limit=.5, smooth=.62):
        self.bm, self.color, self.finish = bm, color, finishes.index(finish)
        self.bevel, self.segments, self.limit, self.smooth = bevel, segments, limit, smooth
        self.frame = frames[-1].copy()
        self.stain, self.dust = stain, dust
        # 0 keeps an edge as painted; above 1 rubs it further back.
        self.wear = 1
        self.grain = None
        # rub(x, y, z), 0 to 1: finish worn through away from any edge.
        self.rub = None
        # How far apart, in mm, the corners that hold its light and dirt may lie.
        self.fine = 7
        # Print and labels: too thin to keep light from what lies under them.
        self.flat = False
        # The body before anything was cut out of it: its shading stays true.
        self.whole = None
        # Where the middle of a bent stock lies, as (along, height) pairs.
        self.spine = None
        item.parts.setdefault(part, []).append(self)

    def cut(self, *tools):
        """Subtract other skins made with cutter()."""
        self.whole = self.whole or self.bm.copy()
        for tool in tools:
            tool.bm.transform(self.frame.inverted() @ tool.frame)
            a, b = mesh_of(self.bm), mesh_of(tool.bm)
            ob, cutter_ob = (bpy.data.objects.new(n, m) for n, m in (('A', a), ('B', b)))
            for o in (ob, cutter_ob):
                bpy.context.scene.collection.objects.link(o)
            m = ob.modifiers.new('Cut', 'BOOLEAN')
            m.operation, m.solver, m.object = 'DIFFERENCE', 'EXACT', cutter_ob
            graph = bpy.context.evaluated_depsgraph_get()
            out = ob.evaluated_get(graph).to_mesh()
            self.bm.free()
            self.bm = bmesh.new()
            self.bm.from_mesh(out)
            ob.evaluated_get(graph).to_mesh_clear()
            for o in (ob, cutter_ob):
                bpy.data.objects.remove(o)
            for m in (a, b):
                bpy.data.meshes.remove(m)
            bmesh.ops.remove_doubles(self.bm, verts=self.bm.verts, dist=.004)
            bmesh.ops.dissolve_limit(self.bm, angle_limit=.02, verts=self.bm.verts, edges=self.bm.edges)
            bmesh.ops.recalc_face_normals(self.bm, faces=self.bm.faces)
        return self


def mesh_of(bm):
    m = bpy.data.meshes.new('Tool')
    bm.to_mesh(m)
    return m


def raw(rows, closed=False):
    """A closed skin through rings of points that all have the same length."""
    n = len(rows[0])
    bm = bmesh.new()
    vs = [[bm.verts.new(p) for p in row] for row in rows]
    if not closed:
        for row in (vs[0], vs[-1]):
            if len({tuple(round(c, 4) for c in v.co) for v in row}) > 2:
                bm.faces.new(row)
    for k in range(len(vs) - (0 if closed else 1)):
        a, b = vs[k], vs[(k + 1) % len(vs)]
        for j in range(n):
            quad = [a[j], a[(j + 1) % n], b[(j + 1) % n], b[j]]
            bm.faces.new(quad)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return bm


def solid(c, f, rows, bevel=0, segments=1, closed=False, limit=.5, smooth=.62):
    return Skin(raw(rows, closed), c, f, bevel, segments, limit, smooth)


def place(points, u, axis):
    """Polygon points on the plane at u along an axis, in x, y, z."""
    if axis == 'x':
        return [(u, y, z) for z, y in points]
    if axis == 'y':
        return [(x, u, z) for x, z in points]
    return [(x, y, u) for x, y in points]


def plate(c, f, points, lo, hi, bevel=1, axis='x', segments=1, taper=None, limit=.5):
    """Extrude an outline: (z, y) along x, (x, z) along y or (x, y) along z."""
    if taper is None:
        rows = [place(points, u, axis) for u in (lo, hi)]
    else:
        # A crowned plate: the outline draws in at both faces.
        cx = sum(p[0] for p in points) / len(points)
        cy = sum(p[1] for p in points) / len(points)
        k, d = taper
        inner = [(cx + (a - cx) * k, cy + (b - cy) * k) for a, b in points]
        rows = [place(inner, lo, axis), place(points, lo + d, axis), place(points, hi - d, axis), place(inner, hi, axis)]
    return solid(c, f, rows, bevel, segments, limit=limit)


def both(c, f, points, x, depth, bevel=.6, segments=1):
    """The same raised panel on the left and right of an item."""
    for s in (-1, 1):
        plate(c, f, points, *sorted((x * s, (x + depth) * s)), bevel, segments=segments)


def block(c, f, x, y, z, w, h, d, bevel=1, segments=1, rx=0, ry=0, rz=0):
    with at(x, y, z, rx, ry, rz):
        return plate(c, f, [(-d / 2, -h / 2), (d / 2, -h / 2), (d / 2, h / 2), (-d / 2, h / 2)], -w / 2, w / 2, bevel,
                     segments=segments)


def rounded(w, h, r, n=5):
    """A rectangle with round corners, as (a, b) points."""
    out = []
    for cx, cy, start in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 1), (-w / 2 + r, -h / 2 + r, 2),
                          (w / 2 - r, -h / 2 + r, 3)):
        for i in range(n):
            a = (start + i / (n - 1)) * pi / 2
            out.append((cx + r * cos(a), cy + r * sin(a)))
    return out


def ring(r, n, k=1, turn=0):
    return [(r * cos(tau * (j + turn) / n), k * r * sin(tau * (j + turn) / n)) for j in range(n)]


def lathe(c, f, profile, axis='y', n=24, bevel=0, x=0, y=0, z=0, shape=None, exact=False, limit=.5, segments=1, smooth=.62):
    """Turn (along, radius) points about an axis. shape(angle) scales the radius."""
    n = n if exact else seg(n)
    rows = []
    for u, r in profile:
        rx, ry = r if isinstance(r, tuple) else (r, r)
        pts = []
        for j in range(n):
            a = tau * (j + .5) / n
            k = shape(a, u) if shape else 1
            pts.append((rx * k * cos(a), ry * k * sin(a)))
        if axis == 'x':
            pts = [(b, a) for a, b in pts]
        rows.append(place(pts, u, axis))
    with at(x, y, z):
        return solid(c, f, rows, bevel, segments, limit=limit, smooth=smooth)


def oval(c, f, rows, exponent=1, n=24, x=0, bevel=0):
    """Loft of superellipses along z: (z, y, half width, half height)."""
    g = lambda t: copysign(abs(t) ** exponent, t)
    n = seg(n, 12)
    skin = solid(c, f, [[(x + w * g(cos(a)), y + h * g(sin(a)), z) for a in (tau * (k + .5) / n for k in range(n))]
                        for z, y, w, h in rows], bevel)
    skin.grain, skin.spine = 'z', sorted((r[0], r[1]) for r in rows)
    return skin


def rod(c, f, z, y, r, d, x=0, n=20, edge=.5):
    """A turned rod along z with a small chamfer at each end."""
    e = min(edge, r * .4, d * .3)
    return lathe(c, f, [(z - d / 2, r - e), (z - d / 2 + e, r), (z + d / 2 - e, r), (z + d / 2, r - e)], 'z', n, x=x, y=y)


def pin(c, f, x, y, z, r, d, axis='x', n=12, edge=.35):
    e = min(edge, r * .4, d * .3)
    return lathe(c, f, [(-d / 2, r - e), (-d / 2 + e, r), (d / 2 - e, r), (d / 2, r - e)], axis, n, x=x, y=y, z=z)


def bore(c, z, y, r, wall=1.6, x=0, n=20, depth=9):
    """A muzzle: a rolled lip around a dark, shallow recess."""
    n = seg(n)
    rows = [[(x + q * cos(a), y + q * sin(a), z + u) for a in (tau * (j + .5) / n for j in range(n))]
            for u, q in ((depth, r + wall), (.6, r + wall), (0, r + wall - .5), (0, r + .25), (.5, r), (depth, r * .97))]
    solid(c, 'steel', rows)
    lathe(0x050505, 'rubber', [(z + depth - 1.2, r), (z + depth, r)], 'z', n, x=x, y=y, exact=True)


def screw(c, x, y, z, r, axis='x', out=1, slot=True, f='steel', turn=.4):
    """A domed fastener with a dark drive slot. out is the side it faces."""
    if low():
        return
    prof = [(-.4, r * 1.02), (.5, r), (.95, r * .72)] if out > 0 else [(.4, r * 1.02), (-.5, r), (-.95, r * .72)]
    lathe(c, f, prof, axis, 12, x=x, y=y, z=z, exact=True)
    if slot:
        pose = dict(x=(x + .92 * out, y, z), y=(x, y + .92 * out, z), z=(x, y, z + .92 * out))[axis]
        size = dict(x=(.3, .42 * r, 1.5 * r), y=(1.5 * r, .3, .42 * r), z=(1.5 * r, .42 * r, .3))[axis]
        spin = dict(x=dict(rx=turn), y=dict(ry=turn), z=dict(rz=turn))[axis]
        block(0x0b0b0c, 'rubber', *pose, *size, 0, **spin)


def screws(c, z, y, x, r=3, **k):
    for s in (-1, 1):
        screw(c, x * s, y, z, r, 'x', s, **k)


def frame_along(path, closed=False):
    """Tangents and a twist-free normal for each point of a path."""
    pts = [Vector(p) for p in path]
    n = len(pts)
    tan = []
    for i in range(n):
        a = pts[(i - 1) % n] if closed or i else pts[0]
        b = pts[(i + 1) % n] if closed or i < n - 1 else pts[-1]
        tan.append((b - a).normalized())
    up = Vector((0, 0, 1)) if abs(tan[0].z) < .9 else Vector((1, 0, 0))
    out = []
    for p, t in zip(pts, tan):
        up = (up - t * up.dot(t)).normalized()
        out.append((p, t, up.copy(), t.cross(up)))
    return out


def sweep(c, f, path, size, n=10, closed=False, up=None, bevel=0, section=None, limit=.5):
    """Sweep a round (or given) section along a path; size may vary per point."""
    n = seg(n, 5)
    outline = section or ring(1, n)
    rows = []
    for i, (p, t, u, v) in enumerate(frame_along(path, closed)):
        if up:
            u = Vector(up)
            u = (u - t * u.dot(t)).normalized()
            v = t.cross(u)
        s = size[min(i, len(size) - 1)] if isinstance(size, list) else size
        a, b = s if isinstance(s, tuple) else (s, s)
        rows.append([tuple(p + u * (q[0] * a) + v * (q[1] * b)) for q in outline])
    return solid(c, f, rows, bevel, closed=closed, limit=limit)


def curve(points, steps=6, closed=False):
    """Catmull-Rom through the points."""
    if item.low:
        steps = max(2, steps // 2)
    n = len(points)
    out = []
    for i in range(n if closed else n - 1):
        p = [Vector(points[(i + k) % n] if closed else points[min(n - 1, max(0, i + k))]) for k in (-1, 0, 1, 2)]
        for s in range(steps):
            t = s / steps
            out.append(tuple(.5 * ((2 * p[1]) + (p[2] - p[0]) * t + (2 * p[0] - 5 * p[1] + 4 * p[2] - p[3]) * t * t
                                   + (3 * p[1] - p[0] - 3 * p[2] + p[3]) * t ** 3)))
    if not closed:
        out.append(tuple(points[-1]))
    return out


def tower(c, f, rows, exponent=1, n=24, bevel=0, limit=.5):
    """Loft of superellipses up y: (y, z, half width, half depth)."""
    g = lambda t: copysign(abs(t) ** exponent, t)
    n = seg(n, 12)
    return solid(c, f, [[(w * g(cos(a)), y, z + d * g(sin(a))) for a in (tau * (k + .5) / n for k in range(n))]
                        for y, z, w, d in rows], bevel, limit=limit)


strokes = {
    'A': '0014 1420 0212', 'B': '0004 0414 1403 0212 1220 2000', 'C': '2414 1403 0301 0110 1020', 'D': '0004 0414 1423 2321 2110 1000',
    'E': '2404 0400 0020 0212', 'F': '0004 0424 0212', 'G': '2414 1403 0301 0110 1020 2022 2212', 'H': '0004 2024 0222', 'I': '1014',
    'J': '2421 2110 1001', 'K': '0004 0224 0220', 'L': '0400 0020', 'M': '0004 0412 1224 2420', 'N': '0004 0420 2024', 'O': '0004 0424 2420 2000',
    'P': '0004 0424 2422 2202', 'Q': '0004 0424 2420 2000 1120', 'R': '0004 0424 2422 2202 0220', 'S': '2404 0402 0222 2220 2000',
    'T': '0424 1410', 'U': '0400 0020 2024', 'V': '0410 1024', 'W': '0400 0012 1220 2024', 'X': '0024 0420', 'Y': '0412 1224 1210', 'Z': '0424 2400 0020',
    '0': '0004 0424 2420 2000 0024', '1': '0314 1410 0020', '2': '0424 2422 2202 0200 0020', '3': '0424 2420 2000 0222', '4': '0402 0222 2420',
    '5': '2404 0402 0222 2220 2000', '6': '2404 0400 0020 2022 2202', '7': '0424 2410', '8': '0004 0424 2420 2000 0222', '9': '2202 0204 0424 2420',
    '.': '1011', '-': '0222', '/': '0024', ' ': ''}


def stamp(c, text, x, y, z, height=2, side=1, f='steel', weight=.16, axis='x', turn=0):
    """Shallow lettering in strokes, reading rightward, centred on a point.

    axis is the way the face looks: 'x' with side 1 or -1, 'y' up, 'z' towards
    the player."""
    if low():
        return
    cell, adv = height / 4, height * .72
    start = -(len(text) * adv - .22 * height) / 2
    bm = bmesh.new()
    for i, ch in enumerate(text):
        for a in strokes[ch].split():
            p = Vector((start + i * adv + int(a[0]) * cell, int(a[1]) * cell - height / 2))
            q = Vector((start + i * adv + int(a[2]) * cell, int(a[3]) * cell - height / 2))
            d = (q - p).normalized() * weight * height / 2
            n = Vector((-d.y, d.x))
            bm.faces.new([bm.verts.new((*v, 0)) for v in (p - d - n, q + d - n, q + d + n, p - d + n)])
    face = dict(x=(0, side * pi / 2, 0), y=(-pi / 2, 0, 0), z=(0, 0, 0))[axis]
    with at(x, y, z, *face):
        with at(rz=turn):
            s = Skin(bm, c, f, 0, 1)
    s.wear = 0
    return s


def cutter(kind, *a, **k):
    """Build a shape to subtract without adding it to the item."""
    s = kind(0, 'steel', *a, **k)
    item.parts[part].remove(s)
    return s


rake = .24  # src/fit.ts leans the glove by the same


@contextmanager
def raked():
    """The grip leans back below the frame."""
    m = Matrix.Identity(4)
    m[2][1] = -rake
    m[2][3] = 2 - 60 * rake
    frames.append(frames[-1] @ m)
    yield
    frames.pop()


def grip(c, f, panel=None, pf=None, cap=None, bottom=-128):
    """The one grip every gun shares: src/fit.ts closes the right glove on it,
    within 20.5 mm either side and 32 mm fore and aft: below y -36 in front
    and, for the web of the thumb, below y -18 behind."""
    n, k = 30, .56
    rows = []
    for y, w, front, back in ((-13, 13, -24, 20), (-20, 13.6, -26, 24), (-28, 15, -28, 26.6), (-37, 16.4, -29, 28), (-46, 17.4, -30, 29.6), (-60, 18.6, -30.8, 30.8), (-78, 19.2, -31, 31.2),
                              (-98, 19, -30.8, 31), (-110, 18.5, -30.4, 30.4), (bottom + 4, 18, -30.6, 30.4), (bottom, 17, -29.6, 29.4)):
        g = lambda t: copysign(abs(t) ** k, t)
        rows.append([(w * g(cos(a)), y, (front + back) / 2 + (back - front) / 2 * g(sin(a))) for a in (tau * (j + .5) / seg(n, 12) for j in range(seg(n, 12)))])
    with raked():
        body = solid(c, f, rows, 1.2, 2)
        body.grain = 'y'
        if panel:
            for s in (-1, 1):
                p = plate(panel, pf or f, [(-19, -44), (-10, -41), (8, -41), (18, -46), (22, -58), (22.5, -106), (17, -118), (-14, -118), (-21, -111), (-23, -80), (-22, -56)],
                          *sorted((13 * s, 20 * s)), 1.6, segments=2)
                p.grain = 'y'
            if not low():
                screws(cap or 0x43484d, 0, -82, 19.9, 2.9)
    return body


# ---- finishing -----------------------------------------------------------
def beveled(skin):
    """The solid with its sharp edges chamfered, and which faces are chamfers.

    A cut can leave corners the bevel throws far off the body: every result is
    held against the solid it came from and tried again smaller."""
    low = item.low
    size = 0 if low and skin.bevel < .8 else skin.bevel
    skin.bm.normal_update()
    body = BVHTree.FromBMesh(skin.bm)
    while True:
        bm = skin.bm.copy()
        tag = bm.faces.layers.int.new('bevel')
        sharp = [e for e in bm.edges if len(e.link_faces) == 2 and e.calc_face_angle(0) > skin.limit]
        if size < .06 or not sharp:
            return bm, tag, 0
        out = bmesh.ops.bevel(bm, geom=sharp, offset=size, offset_type='OFFSET', segments=1 if low else skin.segments,
                              profile=.5, affect='EDGES', clamp_overlap=True, miter_outer='ARC', material=-1)
        for face in out['faces']:
            if face.is_valid:
                face[tag] = 1
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.004)
        if all((body.find_nearest(v.co)[3] or 0) < size * 1.6 + .02 for v in bm.verts):
            return bm, tag, size
        bm.free()
        size *= .55


def corner_normals(bm, tag, smooth):
    """Each corner's normal: the faces round it that turn gently, by area."""
    corner = {}
    for v in bm.verts:
        clusters = []
        for f in v.link_faces:
            if tag and f[tag]:
                continue
            near = [c for c in clusters if any(f.normal.angle(g.normal, 0) < smooth for g in c)]
            clusters = [c for c in clusters if c not in near] + [[f, *(g for c in near for g in c)]]
        for c in clusters:
            n = Vector()
            for f in c:
                n += f.normal * f.calc_area()
            for f in c:
                corner[v, f] = n.normalized() if n.length else f.normal
    return corner


def surface(bm, smooth):
    """The smooth normal of a body at any point, for faces left after a cut."""
    bm.normal_update()
    corner = corner_normals(bm, None, smooth)
    pts, tris, normals, flat = [], [], [], []
    for loops in bm.calc_loop_triangles():
        tris.append((len(pts), len(pts) + 1, len(pts) + 2))
        pts += [l.vert.co.copy() for l in loops]
        normals.append([corner[l.vert, l.face] for l in loops])
        flat.append(loops[0].face.normal.copy())
    tree = BVHTree.FromPolygons(pts, tris)

    def at_point(p, n):
        best = None
        for q, _, i, d in tree.find_nearest_range(p, .06):
            if flat[i].dot(n) > .94 and (best is None or flat[i].dot(n) > best[0]):
                a, b, c = (pts[k] for k in tris[i])
                w = barycentric(q, a, b, c)
                best = flat[i].dot(n), sum((normals[i][k] * w[k] for k in range(3)), Vector()).normalized()
        return best and best[1]

    return at_point


def barycentric(p, a, b, c):
    u, v, w = b - a, c - a, p - a
    uu, uv, vv, wu, wv = u.dot(u), u.dot(v), v.dot(v), w.dot(u), w.dot(v)
    d = uu * vv - uv * uv
    if abs(d) < 1e-12:
        return 1 / 3, 1 / 3, 1 / 3
    y, z = (vv * wu - uv * wv) / d, (uu * wv - uv * wu) / d
    return 1 - y - z, y, z


def finish(skin):
    """Bevel, and shade the planes flat. Returns triangles of (position, normal)
    in the item's space and the worn edges as pairs of points."""
    bm, tag, size = beveled(skin)
    bmesh.ops.dissolve_degenerate(bm, edges=bm.edges, dist=.002)
    bm.normal_update()
    plane = corner_normals(bm, tag, skin.smooth)
    corner = {}
    if skin.whole:
        sample = surface(skin.whole, skin.smooth)
        for f in bm.faces:
            if not f[tag]:
                for v in f.verts:
                    corner[v, f] = sample(v.co, f.normal) or f.normal
    else:
        corner = plane
    # Hardened normals: a chamfer takes the direction of the plane it meets.
    for v in bm.verts:
        flat = [corner[v, f] for f in v.link_faces if not f[tag]]
        for f in v.link_faces:
            if f[tag]:
                if flat:
                    corner[v, f] = min(flat, key=lambda n: n.angle(f.normal, 0))
                else:
                    n = Vector()
                    for g in v.link_faces:
                        n += g.normal
                    corner[v, f] = n.normalized() if n.length else f.normal
    m = skin.frame
    turn = m.to_3x3().inverted().transposed()
    flip = m.determinant() < 0
    tris = []
    for loops in bm.calc_loop_triangles():
        face = []
        for loop in loops:
            p = m @ loop.vert.co
            n = (turn @ corner[loop.vert, loop.face]).normalized()
            face.append((p, n))
        tris.append(face[::-1] if flip else face)
    # Wear starts along the chamfers, or the bare corner of what has none.
    rims = []
    if not item.low and skin.wear:
        for e in bm.edges:
            if len(e.link_faces) != 2:
                continue
            f, g = e.link_faces
            worn = (f[tag] or g[tag]) and e.is_convex if size else e.calc_face_angle(0) > max(.5, skin.smooth) and e.is_convex
            if worn:
                rims.append(tuple(m @ v.co for v in e.verts))
    bm.free()
    return tris, rims




# ---- baking ---------------------------------------------------------------
def directions(rays):
    out = []
    for i in range(rays):
        r = ((i + .5) / rays) ** .5
        a = i * 2.399963
        out.append((r * cos(a), r * sin(a), (1 - r * r) ** .5))
    return out


def shade(tree, p, n, dirs, reach=46, near=7):
    """Light that reaches a point (0 to 1), and how deep in a corner it lies."""
    side = n.cross(Vector((1, 0, 0)) if abs(n.y) > .8 else Vector((0, 1, 0))).normalized()
    other = n.cross(side)
    start = p + n * .12
    dark = close = 0
    for a, b, c in dirs:
        d = tree.ray_cast(start, side * a + other * b + n * c, reach)[3]
        if d is not None:
            dark += (1 - d / reach) ** 2
            if d < near:
                close += 1 - d / near
    k = len(dirs)
    return max(0, 1 - .9 * dark / k), min(1, 1.5 * close / k)


class Rims:
    """Distance to the nearest worn edge of one solid."""

    def __init__(self, rims):
        self.tree = BVHTree.FromPolygons([p for r in rims for p in (*r, r[1])], [(i * 3, i * 3 + 1, i * 3 + 2) for i in range(len(rims))]) if rims else None
        self.known = {}

    def __call__(self, p):
        if not self.tree:
            return 6
        key = tuple(round(c * 500) for c in p)
        if key not in self.known:
            d = self.tree.find_nearest(p, 6)[3]
            self.known[key] = 6 if d is None else d
        return self.known[key]


def split(tris, longest, rim):
    """Halve long edges, both neighbours alike, so shade and wear have corners
    to sit on: also those that cross a face from one worn edge to another."""
    def long(a, b):
        d = (a[0] - b[0]).length
        if d > longest:
            return True
        return d > 1.6 and rim.tree and rim((a[0] + b[0]) / 2) > max(rim(a[0]), rim(b[0])) + .5

    def middle(a, b):
        return (a[0] + b[0]) / 2, (a[1] + b[1]).normalized()

    done = []
    while tris:
        out = []
        for t in tris:
            cuts = [bool(long(t[i], t[(i + 1) % 3])) for i in range(3)]
            n = sum(cuts)
            if not n:
                done.append(t)
                continue
            mid = [middle(t[i], t[(i + 1) % 3]) if cuts[i] else None for i in range(3)]
            if n == 3:
                a, b, c = t
                ab, bc, ca = mid
                out += [(a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca)]
            else:
                # Turn it so the first edge is cut and, of two, the last is whole.
                i = next(i for i in range(3) if cuts[i] and (n == 1 or not cuts[(i + 2) % 3]))
                a, b, c = t[i], t[(i + 1) % 3], t[(i + 2) % 3]
                ab, bc = mid[i], mid[(i + 1) % 3]
                out += [(a, ab, c), (ab, b, c)] if n == 1 else [(ab, b, bc), (a, ab, bc), (a, bc, c)]
        tris = out
    return done


def rgb(c):
    return c >> 16 & 255, c >> 8 & 255, c & 255


def lie(spine, t):
    if t <= spine[0][0]:
        return spine[0][1]
    for (a, u), (b, v) in zip(spine, spine[1:]):
        if t <= b:
            return u + (v - u) * (t - a) / max(1e-6, b - a)
    return spine[-1][1]


def bake(it):
    """Finish every skin of an item. Returns arrays by part."""
    global item
    item = it
    meshes = {name: [(s, finish(s)) for s in skins] for name, skins in it.parts.items()}
    pts, faces = [], []
    for skins in meshes.values():
        for s, (tris, _) in skins:
            if s.flat or finishes[s.finish] in ('glow', *clear):
                continue
            for t in tris:
                faces.append((len(pts), len(pts) + 1, len(pts) + 2))
                pts.extend(v[0] for v in t)
    tree = BVHTree.FromPolygons(pts, faces)
    dirs = directions(24 if it.low else 48)
    out = {}
    for name, skins in meshes.items():
        rows, idx, seen, known = [], [], {}, {}
        for number, (s, (tris, rims)) in enumerate(skins):
            rim = Rims(rims)
            tris = split(tris, max(30, s.fine) if it.low else s.fine, rim)
            inverse = s.frame.inverted()
            size = [max(v[0][i] for t in tris for v in t) - min(v[0][i] for t in tris for v in t) for i in range(3)] if tris else [0]
            axis = 'xyz'.index(s.grain) if s.grain else size.index(max(size))
            lit = finishes[s.finish] in ('glow', *clear)
            for t in tris:
                for p, n in t:
                    key = (number, *(round(c * 500) for c in p), *(round(c * 500) for c in n))
                    if key not in seen:
                        seen[key] = len(rows)
                        spot = key[1:]
                        if spot not in known:
                            known[spot] = (1, 0) if lit else shade(tree, p, n, dirs)
                        ao, grime = known[spot]
                        q = inverse @ p
                        color = rgb(s.color(*p) if callable(s.color) else s.color)
                        lift = lie(s.spine, q.z if axis == 2 else q.y) if s.spine else 0
                        if s.dust:
                            grime = min(1, max(0, grime + s.dust(*p)))
                        rows.append((*(c * .001 for c in p), *n, *color, s.finish, axis, lift * .001, ao, min(1, (min(rim(p), 6 * (1 - s.rub(*p))) if s.rub else rim(p)) / 6 / max(.01, s.wear)),
                                     min(1, max(0, s.stain(*p))) if s.stain else 0, grime, (number * 47 + 13) % 256))
                    idx.append(seen[key])
        out[name] = np.array(rows, 'f4'), np.array(idx, 'u4')
    return out


def build(name, model, out):
    """raw/<slug>.npz: for each level and part the corners (see pack.mjs) and triangles."""
    global item, part, frames, stain, dust
    data = {}
    head = dict(name=name, levels={})
    for level in ('full', 'low'):
        for ob in list(bpy.data.objects):
            bpy.data.objects.remove(ob)
        item, part, frames, stain, dust = Item(name, level == 'low'), 'shell', [Matrix()], None, None
        model()
        made = bake(item)
        head['levels'][level] = list(made)
        if level == 'full':
            head['pivots'] = item.pivots
        for key, (v, i) in made.items():
            data[f'{level}.{key}.v'], data[f'{level}.{key}.i'] = v, i
        print('BUILT', name, level, {k: len(i) // 3 for k, (v, i) in made.items()})
    data['head'] = np.frombuffer(json.dumps(head).encode(), 'u1')
    path = Path(out) / (name.lower().replace(' ', '-') + '.npz')
    path.parent.mkdir(parents=True, exist_ok=True)
    np.savez(path, **data)


def grooves(body, centres, y0, y1, x, depth=.9, width=1.9, lean=0, wall=.5):
    """Grasping grooves milled into both sides: wide at the skin, narrow below."""
    if low():
        return
    tools = []
    for s in (-1, 1):
        for z in centres:
            with at(0, (y0 + y1) / 2, z, rx=lean):
                h = (y1 - y0) / 2
                outer, inner = x + 3, x - depth
                k = (outer - inner) / depth * wall
                ring = lambda w, u: [(s * u, -h, -w), (s * u, -h, w), (s * u, h, w), (s * u, h, -w)]
                tools.append(cutter(lambda c, f: solid(c, f, [ring(width / 2 - wall, inner), ring(width / 2 - wall + k, outer)])))
    body.cut(*tools)


def drilled(body, *holes):
    """Round holes: (axis, u, v, depth from, depth to, radius)."""
    body.cut(*[cutter(pin, *(dict(x=((b + e) / 2, v, u), y=(u, (b + e) / 2, v), z=(u, v, (b + e) / 2))[axis]), r, abs(e - b), axis, 24, 0)
               for axis, u, v, b, e, r in holes])


def rough(x, y, z, k=.05):
    return .5 + .5 * noise.noise(Vector((x * k, y * k, z * k)))
