"""Sculpt, dress, drape, reduce, unwrap and bake everything the living wear.

blender -b --factory-startup -P pipeline/survivors/build.py -- <out dir>

Writes parts.npz (the game's meshes, all on one sheet) and the baked maps that
paint.py colours. The tools are the infected's (pipeline/infected).
"""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import anatomy as A
import dress as D
import rig as R
import unwrap as U
from dress_hairline import hairline
from noise import step
from people import HEADS, LOWER, STRAPS, TOPS
from sdf import Field, ball, bone, slab

out = sys.argv[sys.argv.index('--') + 1]
SIZE = 2048
os.makedirs(out, exist_ok=True)
start = time.time()
say = lambda *a: print('BUILT', round(time.time() - start), *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type != 'CPU'
sc.cycles.device = 'GPU'


def crop(o, keep):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    bmesh.ops.delete(bm, geom=[bm.verts[i] for i in np.nonzero(~keep)[0]], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()


def copy(o, title):
    c = o.copy()
    c.data = o.data.copy()
    c.name = title
    bpy.context.collection.objects.link(c)
    for m in list(c.modifiers):
        c.modifiers.remove(m)
    return c


def reduce(o, tris):
    # Open edges stay as they were cut: a hem is a line, not a fringe.
    count = lambda: sum(len(p.vertices) - 2 for p in o.data.polygons)
    v = D.points(o)
    D.put(o, v + np.random.default_rng(7).normal(0, 0.00012, v.shape))
    for _ in range(4):
        n = count()
        if n <= tris * 1.04:
            break
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = tris / n
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = bpy.data.meshes.new_from_object(ev)
        o.modifiers.clear()
        o.data = me
    o.data.shade_smooth()
    return o


def half(o):
    """Keep the right side; the game mirrors it."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    bmesh.ops.bisect_plane(bm, geom=geom, plane_co=(0, 0, 0), plane_no=(-1, 0, 0), clear_outer=True, dist=1e-5)
    bm.to_mesh(o.data)
    bm.free()
    o.data.shade_smooth()


# ---- Heads: one mesh fitted to six skulls ----
def head_of(b, grid=0.0014):
    f, q = A.head_field(b, grid)
    # Cropped hair stands off the scalp.
    skull = np.linalg.norm((f.p - (0, 1.672, -0.004)) / (0.0735, 0.083, 0.094), axis=-1)
    f.d = f.d - b['thick'] * step(-0.004, 0.008, hairline(b, f.p)) * (skull > 0.8) * step(1.600, 1.625, f.p[..., 1])
    return f, q


def sample(f, p):
    g = np.clip((p - f.lo) / f.step, 0, np.array(f.d.shape) - 1.001)
    i = np.floor(g).astype(int)
    t = g - i
    r = 0
    for a in (0, 1):
        for c in (0, 1):
            for e in (0, 1):
                w = (t[:, 0] if a else 1 - t[:, 0]) * (t[:, 1] if c else 1 - t[:, 1]) * (t[:, 2] if e else 1 - t[:, 2])
                r = r + w * f.d[i[:, 0] + a, i[:, 1] + c, i[:, 2] + e]
    return r


def settle(f, p):
    """Slide points down the field onto its surface."""
    p = p.copy()
    h = 0.0012
    for _ in range(14):
        d = sample(f, p)
        g = np.stack([sample(f, p + h * e) - sample(f, p - h * e) for e in np.eye(3)], 1)
        g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
        p -= g * np.clip(d, -0.004, 0.004)[:, None] * 0.8
    return p


def marks(q):
    """Heights of a face's landmarks, and the half widths that go with them."""
    lift = lambda k, a, c: q[k] if k in q else a + c
    return [(1.36, [0.06]), (q['chin'], [q['point']]), (q['lips'], [q['mouth'], q['jaw']]), (q['nose'], [q['nostril'], q['cheek'] * 0.98]),
            (A.EYE_Y, [q['eye'], q['cheek']]), (q['brow'], [q['eye'], q['cheek']]), (1.76, [q['cheek'] * 0.8])]


def refit(p, a, b):
    """Carry points on one face to the matching places on another."""
    ma, mb = marks(a), marks(b)
    ya, yb = [m[0] for m in ma], [m[0] for m in mb]
    y = np.interp(p[:, 1], ya, yb)
    x = np.zeros(len(p))
    share = np.zeros(len(p))
    for i, ((h, wa), (_, wb)) in enumerate(zip(ma, mb)):
        lo = ya[i - 1] if i else h - 1
        hi = ya[i + 1] if i < len(ma) - 1 else h + 1
        w = np.clip(np.minimum((p[:, 1] - lo) / (h - lo), (hi - p[:, 1]) / (hi - h)), 0, 1)
        x += w * np.interp(np.abs(p[:, 0]), [0, *wa, wa[-1] + 0.1], [0, *wb, wb[-1] + 0.1])
        share += w
    return np.stack([np.sign(p[:, 0]) * x / np.maximum(share, 1e-6), y, p[:, 2]], 1)


base = HEADS[2]
field, face = head_of(base)
head = D.mesh_object('head', *field.mesh())
crop(head, D.points(head)[:, 1] > 1.372)
say('head')


# ---- Clothes ----
def body_of(b):
    o = D.mesh_object('solid', *A.body_field(b, 0.0045).mesh())
    reduce(o, 16000)
    crop(o, D.points(o)[:, 1] < 1.53)
    return o


solid = body_of(LOWER)
bottom = D.garment(LOWER, 'jeans', True)
bad = [D.drape(bottom, solid, LOWER, 'jeans', True)]
tops = {}
for name, b in TOPS.items():
    body = body_of(b)
    bottom.modifiers.new('collide', 'COLLISION')
    bottom.collision.thickness_outer = 0.003
    o = D.garment(b, b['top'], False)
    bad.append(D.drape(o, body, b, b['top'], False))
    bottom.modifiers.clear()
    for x in bpy.data.objects:
        if x.name.startswith('solid') and x is not solid:
            bpy.data.objects.remove(x)
    tops[name] = o
say('draped', bad)
half(bottom)
plan = [('bottom', 'lower', bottom, 1050, 0.9), ('boots', 'lower', D.mesh_object('boots', *D.shoe_field('boot', 1).mesh()), 430, 0.8)]


def straps(o, x0):
    """Webbing over the shoulders, laid on the draped cloth itself."""
    tree = BVHTree.FromObject(o, bpy.context.evaluated_depsgraph_get())
    f = Field((-0.15, 1.02, -0.24), (0.15, 1.56, 0.24), 0.003)
    for side in (1, -1):
        path = []
        for a in np.radians(np.linspace(-62, 214, 30)):
            d = np.array([0.0, np.sin(a), -np.cos(a)])
            x = side * (x0 + 0.018 * step(0.2, -1.0, np.sin(a)))
            c = np.array([x, 1.27, 0.0])
            hit = tree.ray_cast(Vector(D.to_b((c + d * 0.6)[None])[0]), Vector(D.to_b(-d[None])[0]))
            if hit[0] is not None:
                path.append(D.to_g(np.array(hit[0])[None])[0] + d * 0.005)
        path = np.array(path)
        for _ in range(2):
            path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
        for p, q in zip(path, path[1:]):
            f.add(bone(p, q, 0.0050, 0.0050, (4.6, 1, 1)), 0.004)
        # The buckle where the webbing is cinched.
        f.add(slab(path[4] + (0, 0, -0.004), (0.024, 0.017, 0.006), 0.003), 0.002)
    # A strap across the chest keeps them there.
    front = lambda x, y: D.to_g(np.array(tree.ray_cast(Vector(D.to_b(np.array([[x, y, -0.6]]))[0]), Vector(D.to_b(np.array([[0, 0, 1.0]]))[0]))[0])[None])[0] + (0, 0, -0.006)
    row = [front(x, 1.305) for x in np.linspace(-x0, x0, 9)]
    for p, q in zip(row, row[1:]):
        f.add(bone(p, q, 0.0034, 0.0034, (1, 3.2, 1)), 0.002)
    return f.mesh()


for name, b in TOPS.items():
    o = tops[name]
    extra = D.extras(b, o)
    if name in STRAPS:
        extra['straps'] = straps(o, STRAPS[name])
    extra['collar'] = D.collar(b, b['top'], o)
    if name == 'shirt':
        # Bare forearms below rolled sleeves.
        skin = D.mesh_object('skin', *A.body_field(b, 0.004).mesh())
        p = D.points(skin)
        t, perp = D.along_arm(b, p)
        crop(skin, (np.abs(p[:, 0]) > 0.1) & (perp < 0.09) & (t > b['sleeve'] - 0.06) & (t < 0.535))
        plan.append(('forearms', name, skin, 380, 0.8))
    plan.append(('top', name, o, {'jacket': 2500, 'hoodie': 2200, 'shirt': 2300}[name], 1.0))
    for k, m in extra.items():
        plan.append((k, name, D.mesh_object(k, *m), {'armour': 1000, 'straps': 640, 'collar': 520}[k], {'collar': 1.0, 'straps': 0.9}.get(k, 0.95)))

# ---- Worn on the back and the head ----
f = Field((-0.24, 0.84, 0.05), (0.24, 1.48, 0.36), 0.004)
f.add(slab((0, 1.165, 0.205), (0.138, 0.185, 0.066), 0.045), 0)
f.add(ball((0, 1.10, 0.225), (0.135, 0.15, 0.085)), 0.03)
f.add(slab((0, 1.352, 0.200), (0.128, 0.034, 0.078), 0.028, (0.16, 0, 0)), 0.008)
f.add(slab((0, 1.085, 0.292), (0.096, 0.088, 0.026), 0.022), 0.006)
for s in (1, -1):
    f.add(ball((s * 0.152, 1.075, 0.200), (0.034, 0.088, 0.048)), 0.006)
    f.add(bone((s * 0.070, 1.385, 0.215), (s * 0.070, 1.225, 0.292), 0.0035, 0.0035, (3.4, 1, 1)), 0.003)
    f.add(slab((s * 0.070, 1.205, 0.288), (0.016, 0.012, 0.008), 0.004), 0.002)
    # Straps round the bedroll.
    f.add(bone((s * 0.095, 0.925, 0.142), (s * 0.095, 0.926, 0.262), 0.060, 0.060, (0.22, 1, 1)), 0.002)
f.add(bone((-0.175, 0.925, 0.200), (0.175, 0.925, 0.200), 0.056, 0.056), 0.004)
f.add(bone((-0.03, 1.402, 0.135), (0.03, 1.402, 0.135), 0.007, 0.007), 0.01)
plan.append(('pack', 'pack', D.mesh_object('pack', *f.mesh()), 820, 0.8))

f = Field((-0.13, 1.62, -0.22), (0.13, 1.81, 0.15), 0.0025)
p = f.p
dome = (np.linalg.norm((p - (0, 1.690, -0.002)) / (0.0835, 0.0790, 0.1060), axis=-1) - 1) * 0.088
edge = 1.690 - 0.020 * step(0.0, 0.09, p[..., 2])
d = np.maximum(D.shell(dome, -0.0045, 0.0), edge - p[..., 1])
rim = np.hypot(p[..., 0] / 0.079, (p[..., 2] + 0.080) / 0.100)
sag = 1.694 - 1.9 * p[..., 0] ** 2 - 0.16 * np.maximum(0, -p[..., 2] - 0.09)
brim = np.maximum(np.maximum((rim - 1) * 0.08, np.abs(p[..., 1] - sag) - 0.0020), np.maximum(-dome - 0.004, p[..., 2] + 0.045))
f.d = np.minimum(d, brim).astype(np.float32)
f.add(ball((0, 1.770, -0.002), (0.007, 0.0045, 0.007)), 0.002)
plan.append(('cap', 'cap', D.mesh_object('cap', *f.mesh()), 460, 0.9))

f = Field((-0.13, 1.60, -0.14), (0.13, 1.83, 0.15), 0.0025)
p = f.p
dome = (np.linalg.norm((p - (0, 1.690, -0.001)) / (0.0850, 0.0980, 0.1070), axis=-1) - 1) * 0.090
low = 1.680 - 0.022 * step(-0.02, 0.09, p[..., 2])
d = np.maximum(D.shell(dome, -0.0060, 0.0), low - p[..., 1])
cuff = np.maximum(D.shell(dome, -0.002, 0.0062), np.abs(p[..., 1] - low - 0.018) - 0.020)
f.d = np.minimum(d, cuff).astype(np.float32)
plan.append(('beanie', 'beanie', D.mesh_object('beanie', *f.mesh()), 460, 0.9))

f = Field((-0.06, 1.44, 0.04), (0.06, 1.74, 0.19), 0.0025)
path = [(0, 1.690, 0.080, 0.019), (0, 1.694, 0.112, 0.021), (0, 1.668, 0.138, 0.024), (0.003, 1.620, 0.145, 0.024), (0.004, 1.565, 0.141, 0.020), (0.002, 1.515, 0.136, 0.013), (0, 1.480, 0.134, 0.005)]
for q, r in zip(path, path[1:]):
    f.add(bone(q[:3], r[:3], q[3], r[3]), 0.010)
plan.append(('tail', 'tail', D.mesh_object('tail', *f.mesh()), 220, 0.7))
plan.insert(0, ('head', 'head', head, 2350, 1.3))
lows = [reduce(copy(o, k + '_low'), tris) for k, _, o, tris, _ in plan]
half_seam = lambda v: np.abs(v[:, 0]) < 2e-4
say('reduced', [(k, sum(len(p.vertices) - 2 for p in o.data.polygons)) for (k, *_), o in zip(plan, lows)])

# ---- Unwrap together ----
def uvs(o):
    uv = np.empty(len(o.data.loops) * 2)
    o.data.uv_layers['uv'].data.foreach_get('uv', uv)
    return uv.reshape(-1, 2)


for lo, (k, group, *_) in zip(lows, plan):
    q = D.points(lo)
    arm = R.weights(q, TOPS[group], 'top' if k == 'top' else 'skin')[:, [3, 4, 7, 8, 14, 15, 16, 17]].sum(1) if k in ('top', 'forearms') else np.zeros(len(q))
    say(k, 'cut in', U.seams(lo, k, D.to_g, D.to_g, arm))
U.lay_flat(lows, [scale for *_, scale in plan])
say('unwrapped')

# ---- Bake: each set of clothes on its own, or they would shade each other ----
highs = [x[2] for x in plan]
mat = bpy.data.materials.new('occlusion')
for o in highs:
    o.data.materials.clear()
    o.data.materials.append(mat)
    o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = o.data.color_attributes['ao']
w = bpy.data.worlds.new('w')
sc.world = w
w.light_settings.distance = 0.13
sc.cycles.samples = 48
for lo in lows:
    lo.hide_render = True
for group in sorted({g for _, g, *_ in plan}):
    mine = [o for _, g, o, *_ in plan if g == group]
    # The head and the trousers shade nothing but take shade from the jacket.
    also = [o for k, g, o, *_ in plan if (group in ('head', 'lower') and g == 'jacket') or (group in TOPS and k == 'bottom')]
    for o in highs:
        o.hide_render = o not in mine and o not in also
    bpy.ops.object.select_all(action='DESELECT')
    for o in mine:
        o.select_set(True)
    bpy.context.view_layer.objects.active = mine[0]
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
say('occlusion')


def emitter(attribute):
    m = bpy.data.materials.new(attribute)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    a, e, o = t.nodes.new('ShaderNodeAttribute'), t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial')
    a.attribute_name = attribute
    t.links.new(a.outputs['Vector'], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    return m


for i, o in enumerate(highs):
    n = len(o.data.vertices)
    ao = np.empty(n * 4, np.float32)
    o.data.color_attributes['ao'].data.foreach_get('color', ao)
    q = np.ones((n, 3), np.float32)
    q[:, 0], q[:, 1] = ao.reshape(-1, 4)[:, 0], (i + 1) / 32
    o.data.attributes.new('info', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', q.ravel())
    o.data.attributes.new('where', 'FLOAT_VECTOR', 'POINT').data.foreach_set('vector', D.points(o).ravel() + 2.0)
images = {k: bpy.data.images.new(k, SIZE, SIZE, float_buffer=True, alpha=True, is_data=True) for k in ('normal', 'where', 'info')}
target = bpy.data.materials.new('target')
target.use_nodes = True
tex = target.node_tree.nodes.new('ShaderNodeTexImage')
target.node_tree.nodes.active = tex
for lo in lows:
    lo.data.materials.clear()
    lo.data.materials.append(target)
sc.render.bake.margin = 6
sc.render.bake.use_clear = False
sc.render.bake.use_selected_to_active = True
for kind in ('normal', 'where', 'info'):
    tex.image = images[kind]
    m = emitter(kind) if kind != 'normal' else mat
    sc.cycles.samples = 8 if kind == 'normal' else 1
    for lo, (k, _, o, *_) in zip(lows, plan):
        for x in highs + lows:
            x.hide_render = True
        lo.hide_render = o.hide_render = False
        o.data.materials.clear()
        o.data.materials.append(m)
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo
        far = 0.006 if k == 'head' else 0.010
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', cage_extrusion=far, max_ray_distance=far * 2.4)
    a = np.empty(SIZE * SIZE * 4, np.float32)
    images[kind].pixels.foreach_get(a)
    np.save(f'{out}/{kind}.npy', a.reshape(SIZE, SIZE, 4)[..., :3].astype(np.float32 if kind == 'where' else np.float16))
say('baked')

# ---- Game meshes ----
made = {}
for i, (lo, (k, group, *_)) in enumerate(zip(lows, plan)):
    b = HEADS[2] if group == 'head' else LOWER if group == 'lower' else TOPS.get(group, TOPS['jacket'])
    me = lo.data
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('loops', tri)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    uv = uvs(lo)
    key = np.column_stack([vi, np.round(uv * 16383).astype(np.int64)])
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    q = D.points(lo)
    n = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('normal', n)
    n = D.to_g(n.reshape(-1, 3))
    if k == 'bottom':
        # Both halves share the seam's normals, or it would show.
        n[half_seam(q)] *= (0, 1, 1)
        q[half_seam(q)] *= (0, 1, 1)
    part = {'boots': 'shoes', 'forearms': 'skin', 'straps': 'armour', 'pack': 'armour', 'cap': 'hat', 'beanie': 'hat', 'tail': 'hat'}.get(k, k)
    w = R.weights(q, b, part)
    if k in ('collar',) and b['top'] == 'hoodie':
        # The hood lies on the back and stays there.
        w[:] = 0
        w[:, 1] = 1
    if k == 'head':
        w[:, 2] += w[:, 13]
        w[:, 13] = 0
    if k == 'tail':
        t = step(1.62, 1.50, q[:, 1]) * 0.6
        w[:] = 0
        w[:, 2], w[:, 1] = 1 - t, t
    r = R.relax(q, w, b)
    if k in ('top', 'straps'):
        # Lowering the arms lifts what lies on the inside of the shoulder.
        r[:, 1] = np.minimum(r[:, 1], 1.490 + (0.008 if k == 'straps' else 0) - 0.55 * np.maximum(0, np.abs(r[:, 0]) - 0.058))
    m = np.zeros_like(n)
    for side, bones in ((-1, (3, 4, 14, 16)), (1, (7, 8, 15, 17))):
        a = w[:, bones].sum(1, keepdims=True)
        m += a * (n @ A.swing(side) - n)
    n = n + m
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    v = vi[first]
    made.update({f'{k}_{group}_pos': r[v], f'{k}_{group}_nor': n[v], f'{k}_{group}_uv': uv[first], f'{k}_{group}_w': w[v], f'{k}_{group}_idx': inv.reshape(-1)[tri].reshape(-1, 3)})
    if k == 'head':
        at, hairy, seen, normals = [], [], [], []
        for b in HEADS:
            f, face_b = head_of(b)
            p = settle(f, refit(q, face, face_b) if b is not base else q)
            # Down in the collar every neck is the same, or it would come through.
            keep = step(1.415, 1.455, q[:, 1])[:, None]
            p = q + (p - q) * keep
            h = 0.0016
            g = np.stack([sample(f, p + h * e) - sample(f, p - h * e) for e in np.eye(3)], 1)
            g /= np.linalg.norm(g, axis=1, keepdims=True) + 1e-9
            normals.append(g[v])
            at.append(p[v])
            hairy.append((step(-0.005, 0.005, hairline(b, p)) * step(1.592, 1.630, p[:, 1]))[v])
            L = face_b['L']
            x, y = np.abs(p[:, 0]) / A.PX, L['eyeline'] - (p[:, 1] - A.EYE_Y) / A.PX
            s = step(0.012, -0.045, p[:, 2] + 0.35 * np.maximum(0, np.abs(p[:, 0]) - 0.055)) * step(L['cheek'] + 14, L['cheek'] - 16, x)
            seen.append((s * step(26, 60, y) * step(L['chin'] + 14, L['chin'] - 8, y) * step(0.0, -0.30, g[:, 2]))[v])
        made.update(heads=np.array(at), hairy=np.array(hairy), seen=np.array(seen), heads_nor=np.array(normals))
np.savez_compressed(f'{out}/parts.npz', plan=np.array([f'{k}_{g}' for k, g, *_ in plan]), **made)
say('vertices', sum(len(made[f'{k}_{g}_pos']) for k, g, *_ in plan))
if '--keep' in sys.argv:
    bpy.ops.wm.save_as_mainfile(filepath=f'{os.path.abspath(out)}/survivors.blend')
