"""Sculpt one of the Gorger's bodies, reduce it, unwrap it and bake it.

blender -b --factory-startup -P build.py -- <work dir> <form> [step mm]

Writes arrays/gorger-<form>.* for pack.mjs and raw/<form>_*.npy for paint.py.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import bmesh  # noqa: E402,F401
import bpy  # noqa: E402
import numpy as np  # noqa: E402

sys.path.insert(0, os.path.join(K.HERE, '..'))
import flesh as F  # noqa: E402
import rig as R  # noqa: E402
from eaten import EATEN  # noqa: E402
from forms import BONES, J, joints  # noqa: E402
from noise import fbm  # noqa: E402
from ship import ship  # noqa: E402

args = sys.argv[sys.argv.index('--') + 1:]
out, form = args[0], args[1]
STEP = float(args[2]) / 1000 if len(args) > 2 else {'small': 0.0042, 'grown': 0.0066, 'huge': 0.0092}[form]
SHEET = 2048
TRIS = {'small': 21000, 'grown': 31000, 'huge': 36000}[form]
raw = f'{out}/raw'
os.makedirs(raw, exist_ok=True)
start = time.time()
say = lambda *a: print('BUILT', form, round(time.time() - start), *a, flush=True)
to_b = lambda v: np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)
to_g = lambda v: np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type != 'CPU'
sc.cycles.device = 'GPU'


def solid(name, pts, quads, tris=()):
    faces = np.concatenate([np.asarray(quads).reshape(-1, 4)[:, [0, 1, 2]], np.asarray(quads).reshape(-1, 4)[:, [0, 2, 3]], np.asarray(tris).reshape(-1, 3)]).astype(np.int32)
    me = bpy.data.meshes.new(name)
    me.vertices.add(len(pts))
    me.vertices.foreach_set('co', to_b(pts).astype(np.float32).ravel())
    me.loops.add(len(faces) * 3)
    me.loops.foreach_set('vertex_index', faces.ravel())
    me.polygons.add(len(faces))
    me.polygons.foreach_set('loop_start', np.arange(0, len(faces) * 3, 3, dtype=np.int32))
    me.update(calc_edges=True)
    me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def points(o):
    v = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('co', v)
    return to_g(v.reshape(-1, 3))


def normals(o):
    v = np.empty(len(o.data.vertices) * 3, np.float32)
    o.data.vertices.foreach_get('normal', v)
    return to_g(v.reshape(-1, 3))


def reduced(o, tris):
    c = o.copy()
    c.data = o.data.copy()
    c.name = o.name + '_low'
    bpy.context.collection.objects.link(c)
    v = np.empty(len(c.data.vertices) * 3, np.float32)
    c.data.vertices.foreach_get('co', v)
    c.data.vertices.foreach_set('co', v + np.random.default_rng(3).normal(0, STEP * 0.02, len(v)).astype(np.float32))
    for _ in range(4):
        n = len(c.data.polygons)
        if n <= tris * 1.03:
            break
        m = c.modifiers.new('d', 'DECIMATE')
        m.ratio = max(tris / n, 0.02)
        me = bpy.data.meshes.new_from_object(c.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        c.modifiers.clear()
        c.data = me
    c.data.shade_smooth()
    return c


def largest(o, keep=0.004):
    """Drops crumbs the sculpt left floating."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    seen, islands = np.zeros(len(bm.verts), bool), []
    for v in bm.verts:
        if seen[v.index]:
            continue
        stack, one = [v], []
        seen[v.index] = True
        while stack:
            u = stack.pop()
            one.append(u)
            for e in u.link_edges:
                w = e.other_vert(u)
                if not seen[w.index]:
                    seen[w.index] = True
                    stack.append(w)
        islands.append(one)
    most = max(len(i) for i in islands)
    bmesh.ops.delete(bm, geom=[v for i in islands if len(i) < most * keep for v in i], context='VERTS')
    bm.to_mesh(o.data)
    bm.free()


# ---- Sculpt ----
skin, base, crop, folk, ring = F.loft(form, STEP, 0.10)
del base, crop, folk
o_skin = solid('skin', *skin.mesh())
largest(o_skin)
del skin
say('skin', len(o_skin.data.polygons))
fine = {'small': 0.0018, 'grown': 0.0022, 'huge': 0.0026}[form]
head, face, place, size = F.skull(form, fine)
o_head = solid('head', *head.mesh())
largest(o_head)
jaw = np.array(J[form]['jaw'])
reach = {'small': (0.20, 0.20, 0.40), 'grown': (0.55, 0.45, 0.80), 'huge': (0.80, 0.60, 1.10)}[form]
g = K.Grid(jaw - reach, jaw + np.array([reach[0], 0.22 * R.SIZE[form] + 0.08, 0.30 * R.SIZE[form]]), fine * 0.8)
for shape, tooth in F.teeth(form, face, place, size):
    g.add(shape, 0.0004 if tooth else 0.003)
o_teeth = solid('teeth', *g.mesh())
# Who is in the bag, seen once it has torn.
inside = next((e for e in EATEN[form] if e[7] == 'crop2'), None)
if inside:
    b, _, pose, front, up, at, *_ = inside
    # Well inside: only the tear shows them.
    shapes = [(s, k) for s, k, _ in K.person(b, pose, front, up, np.array(at) - np.array(front) * 0.20 * R.SIZE[form], only=F.out_of(form))]
else:
    c = np.array(J[form]['crop2'], float)
    shapes = [(s, k) for d in ((-0.03, 0.10), (0.035, 0.05)) for s, k, _ in K.limb({}, 'arm', c + (d[0], d[1], 0.05), c + (d[0] * 1.4, d[1] - 0.24, 0.01), curl=0.7)]
g = K.Grid(np.min([s[0] for s, _ in shapes], 0) - 0.03, np.max([s[1] for s, _ in shapes], 0) + 0.03, 0.006 if inside else 0.003)
for s, k in shapes:
    g.add(s, k)
for w in g.slabs():
    p = g.points(w)
    g.d[w] += 0.004 + 0.008 * (fbm(p, 24, 3, 3) - 0.5)
o_in = solid('contents', *g.mesh())
# Stumps: a ragged end with the bone in it.
v, q, n = [], [], 0
for side in 'rl':
    c, along, r = R.stump(form, side)
    g = K.Grid(c - r * 1.9, c + r * 1.9, r / 16)
    g.add(K.ball(c - along * r * 0.35, r * 0.93), 0)
    for w in g.slabs():
        g.d[w] += r * 0.55 * (fbm(g.points(w), 2.6 / r, 3, 8) - 0.5)
    g.add(K.bone(c, c + along * r * 1.05, r * 0.24, r * 0.17), r * 0.06)
    a, b, _ = g.mesh()
    v.append(a)
    q.append(b + n)
    n += len(a)
o_stump = solid('stump', np.concatenate(v), np.concatenate(q))
say('sculpted')

plan = [('skin', o_skin, TRIS, 1.0), ('head', o_head, 3600, 2.3), ('teeth', o_teeth, 3000 if form != 'small' else 1800, 1.0), ('contents', o_in, 2200 if inside else 900, 0.55), ('stump', o_stump, 700, 0.6)]
lows = [reduced(o, t) for _, o, t, _ in plan]
say('reduced', [len(o.data.polygons) for o in lows])

# ---- Unwrap ----
bpy.ops.object.select_all(action='DESELECT')
for lo in lows:
    lo.data.uv_layers.new(name='uv')
    lo.select_set(True)
bpy.context.view_layer.objects.active = lows[0]
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=np.radians(74), island_margin=0, scale_to_bounds=False, correct_aspect=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
for lo, (_, _, _, scale) in zip(lows, plan):
    uv = np.empty(len(lo.data.loops) * 2, np.float32)
    lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
    lo.data.uv_layers['uv'].data.foreach_set('uv', uv * scale)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.0018, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
say('unwrapped')

# ---- Bake ----
highs = [x[1] for x in plan]
for lo in lows:
    lo.hide_render = True
clay = bpy.data.materials.new('clay')
for o in highs:
    o.data.materials.append(clay)
    o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = o.data.color_attributes['ao']
o_in.hide_render = o_stump.hide_render = True
sc.cycles.samples = 40
world = bpy.data.worlds.new('w')
sc.world = world
world.light_settings.distance = 0.30 * R.SIZE[form]
bpy.ops.object.select_all(action='DESELECT')
for o in highs[:3]:
    o.select_set(True)
bpy.context.view_layer.objects.active = o_skin
bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
say('occlusion')


def emitter(name):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    a, e, o = t.nodes.new('ShaderNodeAttribute'), t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial')
    a.attribute_name = name
    t.links.new(a.outputs['Vector'], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    return m


for i, o in enumerate(highs):
    n = len(o.data.vertices)
    ao = np.empty(n * 4, np.float32)
    o.data.color_attributes['ao'].data.foreach_get('color', ao)
    ao = ao.reshape(-1, 4)[:, 0] if i < 3 else np.full(n, 0.7, np.float32)
    a = o.data.attributes.new('info', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', np.stack([ao, np.full(n, (i + 1) / 16, np.float32), np.ones(n, np.float32)], 1).ravel())
    a = o.data.attributes.new('where', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', (points(o) + 8.0).astype(np.float32).ravel())
images = {k: bpy.data.images.new(k, SHEET, SHEET, float_buffer=True, alpha=True, is_data=True) for k in ('normal', 'where', 'info')}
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
    m = emitter(kind) if kind != 'normal' else clay
    sc.cycles.samples = 8 if kind == 'normal' else 1
    for lo, (k, o, *_) in zip(lows, plan):
        for x in highs + lows:
            x.hide_render = True
        lo.hide_render = o.hide_render = False
        o.data.materials.clear()
        o.data.materials.append(m)
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo
        far = {'skin': 0.030, 'head': 0.010, 'teeth': 0.006, 'contents': 0.02, 'stump': 0.02}[k] * R.SIZE[form]
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', cage_extrusion=far, max_ray_distance=far * 2.4)
    a = np.empty(SHEET * SHEET * 4, np.float32)
    images[kind].pixels.foreach_get(a)
    np.save(f'{raw}/{form}_{kind}.npy', a.reshape(SHEET, SHEET, 4)[..., :3].astype(np.float32 if kind == 'where' else np.float16))
say('baked')

# ---- Game mesh ----
cols = {k: [] for k in ('pos', 'nor', 'uv', 'w', 'part', 'region', 'idx')}
n0 = 0
for lo, (k, *_) in zip(lows, plan):
    me = lo.data
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('loops', tri)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers['uv'].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    key = np.column_stack([vi, np.round(uv * 16383).astype(np.int64)])
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    p, nor = points(lo), normals(lo)
    if k == 'stump':
        w = np.zeros((len(p), len(BONES)), np.float32)
        names = [b[0] for b in BONES]
        for side, i in (('r', 0), ('l', 1)):
            m = p[:, 0] > 0 if side == 'r' else p[:, 0] < 0
            w[m, names.index(f'fore_{side}')] = 1
        part, region = np.where(p[:, 0] > 0, 8, 9), np.where(p[:, 0] > 0, 4, 5)
    else:
        w = R.weights(p, form, k)
        part, region = R.labels(p, nor, form, k)
    v = vi[first]
    for name, a in (('pos', p[v]), ('nor', nor[v]), ('uv', uv[first]), ('w', w[v]), ('part', part[v]), ('region', region[v]), ('idx', inv.reshape(-1)[tri].reshape(-1, 3) + n0)):
        cols[name].append(a)
    n0 += len(v)
c = {k: np.concatenate(v) for k, v in cols.items()}
j = joints(form)
bones = [(n, p, tuple(j[n] - (j[p] if p else 0))) for n, p in BONES]
ship(f'{out}/arrays', 'gorger', form, c['pos'], c['nor'], c['uv'], c['w'], c['part'], c['region'], c['idx'].ravel(), bones, pores={'small': 18, 'grown': 34, 'huge': 54}[form])
say('vertices', len(c['pos']), 'triangles', len(c['idx']))
