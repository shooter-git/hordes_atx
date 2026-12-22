"""Build one of the infected: sculpt, dress, drape, reduce, unwrap and bake.

blender -b --factory-startup -P build.py -- <out dir> <name> [--fast]

Writes <name>.npz (the game mesh) and <name>_*.npy (baked maps), which
paint.py turns into textures.
"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bmesh
import bpy
import numpy as np

import anatomy as A
import dress as D
import rig as R
from cast import CAST
from noise import step
from sdf import Field, ball

args = sys.argv[sys.argv.index('--') + 1:]
out, name = args[0], args[1]
SIZE = 2048
os.makedirs(out, exist_ok=True)
b = CAST[name]
start = time.time()
say = lambda *a: print('BUILT', name, round(time.time() - start), *a, flush=True)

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
    """Delete the vertices a mask leaves out."""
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


def apply(o):
    ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
    me = bpy.data.meshes.new_from_object(ev)
    o.modifiers.clear()
    o.data = me


def reduce(o, tris):
    count = lambda: sum(len(p.vertices) - 2 for p in o.data.polygons)
    # Exactly flat facets leave the reducer's error with no minimum, and it
    # throws spikes; a tenth of a millimetre of noise settles it.
    v = D.points(o)
    D.put(o, v + np.random.default_rng(7).normal(0, 0.00012, v.shape))
    for _ in range(4):
        n = count()
        if n <= tris * 1.04:
            break
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = tris / n
        apply(o)
    o.data.shade_smooth()
    return o


# ---- Sculpt ----
f = A.body_field(b, 0.0036)
for c, r in D.wound_spots(b):
    for i, (dx, dy, k) in enumerate(((0, 0, 1), (0.5, 0.6, 0.6), (-0.6, 0.35, 0.55), (0.2, -0.75, 0.6))):
        q = c + np.array([dx * r, dy * r, 0])
        f.cut(ball(q, (0.62 * r * k, 0.55 * r * k, 0.50 * r * k)), 0.006)
skin = D.mesh_object('skin', *f.mesh())
h, face = A.head_field(b, 0.0014)
for c, r in [(np.array(c), r) for w, c, r in b['wounds'] if w == 'head']:
    n = c - np.array([0, 1.63, -0.01])
    n /= np.linalg.norm(n)
    for dx, dy, k in ((0, 0, 1), (0.45, 0.5, 0.6), (-0.5, 0.4, 0.5), (0.1, -0.7, 0.55)):
        h.cut(ball(c + np.array([dx * r, dy * r, 0]) + n * 0.004, (0.60 * r * k, 0.52 * r * k, 0.44 * r * k)), 0.004)
head = D.mesh_object('head', *h.mesh())
say('sculpted')

# ---- Clothes ----
solid = reduce(copy(skin, 'solid'), 16000)
crop(solid, D.points(solid)[:, 1] < 1.53)
bottom = D.garment(b, b['bottom'], True)
bad = [D.drape(bottom, solid, b, b['bottom'], True)]
top = None
if b['top']:
    bottom.modifiers.new('collide', 'COLLISION')
    bottom.collision.thickness_outer = 0.003
    top = D.garment(b, b['top'], False)
    bad.append(D.drape(top, solid, b, b['top'], False))
    bottom.modifiers.clear()
bpy.data.objects.remove(solid)
say('draped', bad)
extra = {k: D.mesh_object(k, *v) for k, v in D.extras(b, top or bottom).items()}
band = D.collar(b, b['top'], top)
if band:
    extra['collar'] = D.mesh_object('collar', *band)
for o, lower in ((bottom, True), (top, False)):
    if o:
        D.tear(o, b, b['bottom'] if lower else b['top'], lower)
        D.hemmed(o)

# ---- Hide what the clothes cover ----
p = D.points(skin)
t, perp = D.along_arm(b, p)
arm = (t > 0.02) & (perp < 0.10) & (np.abs(p[:, 0]) > 0.1)
near = np.zeros(len(p), bool)
for c, r in D.wound_spots(b):
    near |= np.linalg.norm(p - c, axis=1) < r * 2.6
covered = np.zeros(len(p), bool)
if b['top']:
    low_neck = b['neckline'] - 0.045 - (0.075 if b['top'] in ('tank', 'scrubs') else 0.02) * (p[:, 2] < 0)
    covered |= ~arm & (p[:, 1] > b['hem'] + 0.05) & (p[:, 1] < low_neck)
    covered |= arm & (t < b['sleeve'] - (0.055 if b['sleeve'] > 0.4 else 0.105))
if b['bottom'] == 'rags':
    covered |= ~arm & (p[:, 1] < 0.93) & (p[:, 1] > 0.62)
else:
    covered |= ~arm & (p[:, 1] < (b['hem'] + 0.08 if b['top'] else 0.93)) & (p[:, 1] > b['legs'] + 0.055)
# The belly shows where a short top rides up.
if b['top'] and b['top'] not in ('coat', 'scrubs'):
    covered &= ~((p[:, 1] > b['hem'] - 0.02) & (p[:, 1] < b['hem'] + 0.09))
if b['shoes']:
    covered |= p[:, 1] < {'boot': 0.18, 'sneaker': 0.075, 'dress': 0.07, 'clog': 0.05}[b['shoes']]
    if b['shoes'] == 'boot':
        covered |= p[:, 1] < 0.3
else:
    covered |= p[:, 1] < 0.105
keep = (~covered | near) & (p[:, 1] < 1.474)
if b['bottom'] in ('jeans', 'rags'):
    keep |= (np.abs(p[:, 1] - 0.478) < 0.06) & (p[:, 2] < 0)
# The body's neck tucks 2 mm under the head's, so the join never shows a gap.
nrm = np.empty(len(skin.data.vertices) * 3)
skin.data.vertices.foreach_get('normal', nrm)
D.put(skin, p - D.to_g(nrm.reshape(-1, 3)) * (0.0022 * step(1.448, 1.460, p[:, 1]))[:, None])
crop(skin, keep)
crop(head, D.points(head)[:, 1] > 1.455)

# Hands are their own part, so they keep enough triangles to show fingers.
hands = copy(skin, 'hands')
q = D.points(hands)
t, perp = D.along_arm(b, q)
is_hand = (perp < 0.20) & (np.abs(q[:, 0]) > 0.3)
crop(hands, is_hand & (t > 0.515))
q = D.points(skin)
t, perp = D.along_arm(b, q)
crop(skin, ~((perp < 0.20) & (np.abs(q[:, 0]) > 0.3) & (t > 0.519)))

# ---- Small solids ----
gape = b['gape']
bits = {'upper': [], 'lower': []}
for s, upper, tooth in A.teeth(face, gape, b['seed']):
    bits['upper' if upper else 'lower'].append((s, 0.0004 if tooth else 0.002))
teeth = {}
for k, shapes in bits.items():
    f = Field((-0.040, face['lips'] - 0.034, -0.116), (0.040, face['lips'] + 0.034, -0.050), 0.0007)
    for s, r in shapes:
        f.add(s, r)
    if k == 'lower':
        f.add(ball((0.002, face['lips'] - 0.012, -0.078), (0.017, 0.0055, 0.022)), 0.002)
    teeth[k] = D.mesh_object(k, *f.mesh())
eyes = []
for s in (-1, 1):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=12, radius=0.0124, location=(s * face['eye'], 0.0905, A.EYE_Y - 0.0005))
    o = bpy.context.active_object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    crop(o, D.points(o)[:, 2] < -0.0865)
    eyes.append(o)
feet = [D.mesh_object('shoes', *D.shoe_field(b['shoes'], 1).mesh())]
v = D.points(feet[0]) * (-1, 1, 1)
feet.append(D.mesh_object('shoes', v, [tuple(reversed(q.vertices)) for q in feet[0].data.polygons]))

def join(objs, title):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = title
    return o


scalp_v = D.points(head)
nrm = np.empty(len(head.data.vertices) * 3)
head.data.vertices.foreach_get('normal', nrm)
nrm = D.to_g(nrm.reshape(-1, 3))
locks = D.hair(b, scalp_v, nrm)

# ---- Parts: high, low, triangles, UV weight ----
plan = [('head', head, 4200, 2.5), ('skin', skin, 1900, 1.0), ('hands', hands, 2600, 1.15), ('bottom', bottom, 1900, 0.85), ('shoes', join(feet, 'shoes'), 900, 0.8),
        ('upper', teeth['upper'], 420, 1.4), ('lower', teeth['lower'], 460, 1.4), ('eyes', join(eyes, 'eyes'), 400, 2.6)]
if top:
    plan.append(('top', top, 2400, 1.0))
for k, o in extra.items():
    plan.append((k, o, {'armour': 1500, 'hivis': 1100, 'belt': 700, 'hardhat': 900, 'hat': 1100, 'helmet': 1000, 'tie': 240, 'badge': 40, 'collar': 1000}[k], {'tie': 1.2, 'badge': 2.2, 'collar': 1.2}.get(k, 1.0)))
names = [x[0] for x in plan]
lows = []
for k, o, tris, scale in plan:
    lo = reduce(copy(o, k + '_low'), tris)
    lows.append(lo)
say('reduced', {o.name: sum(len(p.vertices) - 2 for p in o.data.polygons) for o in lows})

# ---- Unwrap together ----
bpy.ops.object.select_all(action='DESELECT')
for lo in lows:
    lo.data.uv_layers.new(name='uv')
    lo.select_set(True)
bpy.context.view_layer.objects.active = lows[0]
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=np.radians(72), island_margin=0, scale_to_bounds=False, correct_aspect=False)
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
for lo, (k, o, tris, scale) in zip(lows, plan):
    uv = np.empty(len(lo.data.loops) * 2)
    lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    if k == 'head':
        # The face gets twice the detail of the scalp and neck.
        pass
    lo.data.uv_layers['uv'].data.foreach_set('uv', (uv * scale).ravel())
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.0022, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
HAIR = 0.06  # The top strip of the sheet holds hair.
for lo in lows:
    uv = np.empty(len(lo.data.loops) * 2)
    lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2) * (1, 1 - HAIR)
    lo.data.uv_layers['uv'].data.foreach_set('uv', uv.ravel())
say('unwrapped')

# ---- Bake ----
highs = [x[1] for x in plan]
for lo in lows:
    lo.hide_render = True
mat = bpy.data.materials.new('occlusion')
for o in highs:
    o.data.materials.clear()
    o.data.materials.append(mat)
    o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = o.data.color_attributes['ao']
sc.cycles.samples = 48
w = bpy.data.worlds.new('w')
sc.world = w
w.light_settings.distance = 0.16
bpy.ops.object.select_all(action='DESELECT')
for o in highs:
    o.select_set(True)
bpy.context.view_layer.objects.active = highs[0]
bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
say('occlusion')


def emitter(attribute):
    m = bpy.data.materials.new(attribute)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    a, e, o = t.nodes.new('ShaderNodeAttribute'), t.nodes.new('ShaderNodeEmission'), t.nodes.new('ShaderNodeOutputMaterial')
    a.attribute_name = attribute
    t.links.new(a.outputs['Color' if attribute != 'where' else 'Vector'], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    return m


for i, o in enumerate(highs):
    n = len(o.data.vertices)
    ao = np.empty(n * 4, np.float32)
    o.data.color_attributes['ao'].data.foreach_get('color', ao)
    ao = ao.reshape(-1, 4)
    q = np.ones((n, 4), np.float32)
    q[:, 0], q[:, 1] = ao[:, 0], (i + 1) / 32
    a = o.data.attributes.new('info', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', q[:, :3].ravel())
    a = o.data.attributes.new('where', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', D.points(o).ravel() + 2.0)
images = {k: bpy.data.images.new(k, SIZE, SIZE, float_buffer=True, alpha=True, is_data=True) for k in ('normal', 'where', 'info')}
target = bpy.data.materials.new('target')
target.use_nodes = True
tex = target.node_tree.nodes.new('ShaderNodeTexImage')
target.node_tree.nodes.active = tex
for lo in lows:
    lo.data.materials.clear()
    lo.data.materials.append(target)
sc.cycles.samples = 1
sc.render.bake.margin = 6
sc.render.bake.use_clear = False
sc.render.bake.use_selected_to_active = True
for kind in ('normal', 'where', 'info'):
    tex.image = images[kind]
    m = emitter(kind) if kind != 'normal' else mat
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
        far = {'eyes': 0.003, 'nails': 0.002, 'upper': 0.0025, 'lower': 0.0025, 'head': 0.006}.get(k, 0.010)
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', cage_extrusion=far, max_ray_distance=far * 2.4)
    a = np.empty(SIZE * SIZE * 4, np.float32)
    images[kind].pixels.foreach_get(a)
    np.save(f'{out}/{name}_{kind}.npy', a.reshape(SIZE, SIZE, 4)[..., :3].astype(np.float32 if kind == 'where' else np.float16))
say('baked')

# ---- Game mesh ----
P, N, UV, WT, PART, IDX = [], [], [], [], [], []
base = 0


def gather(pts, nor, uv, w, part, tri):
    global base
    P.append(pts); N.append(nor); UV.append(uv); WT.append(w); PART.append(np.full(len(pts), part)); IDX.append(tri + base)
    base += len(pts)


for i, (lo, k) in enumerate(zip(lows, names)):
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
    q = D.points(lo)
    w = R.weights(q, b, k)
    r = R.relax(q, w, b)
    n = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('normal', n)
    n = D.to_g(n.reshape(-1, 3))
    # Turn the arms' normals back with them.
    m = np.zeros_like(n)
    for side, bones in ((-1, (3, 4, 14, 16)), (1, (7, 8, 15, 17))):
        a = w[:, bones].sum(1, keepdims=True)
        m += a * (n @ A.swing(side) - n)
    n = n + m
    n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    v = vi[first]
    gather(r[v], n[v], uv[first], w[v], i, inv.reshape(-1)[tri].reshape(-1, 3))
if locks:
    v, F_, u = locks
    c = np.array([0, 1.66, 0.0])
    n = v - c
    n /= np.linalg.norm(n, axis=1, keepdims=True)
    tri = np.array([t for q in F_ for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))])
    # Wind each strip to face away from the skull.
    fn = np.cross(v[tri[:, 1]] - v[tri[:, 0]], v[tri[:, 2]] - v[tri[:, 0]])
    flip = (fn * n[tri[:, 0]]).sum(1) < 0
    tri[flip] = tri[flip][:, ::-1]
    lane = (np.arange(len(v)) // 2 // 7) * 0.61803 % 1
    uv = np.column_stack([0.004 + (0.93 * lane + 0.055 * u[:, 0]), 1 - HAIR + 0.006 + (HAIR - 0.012) * u[:, 1]])
    names.append('hair')
    gather(v, n, uv, R.weights(v, b, 'hair'), len(names) - 1, tri)
P, N, UV, WT, PART, IDX = (np.concatenate(x) for x in (P, N, UV, WT, PART, IDX))
np.savez_compressed(f'{out}/{name}.npz', pos=P.astype(np.float32), nor=N.astype(np.float32), uv=UV.astype(np.float32), weights=WT.astype(np.float32), part=PART.astype(np.uint8), idx=IDX.astype(np.uint32), names=np.array(names), hair=HAIR)
say('vertices', len(P), 'triangles', len(IDX))
if '--keep' in args:
    bpy.ops.wm.save_as_mainfile(filepath=f'{os.path.abspath(out)}/{name}.blend')
