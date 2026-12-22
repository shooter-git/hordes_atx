"""Sculpt, reduce, unwrap and bake one of the lake's or the lobby's bodies.

    blender -b --factory-startup -P build.py -- <brood|broodling|drowned> <out dir> [sheet size]

A sculpt.py lists its pieces in pieces(): each a Piece with its own Sculpt, how
fine to mesh it, how many triangles to keep and where its copies stand. Writes
<name>.npz (the game mesh) and <name>_{normal,where,info}.npy, for lair_paint.py.
"""
import importlib.util
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'infected'))
import bmesh
import bpy
import numpy as np

import charts
from noise import fbm, ridge

args = sys.argv[sys.argv.index('--') + 1:]
name, out = args[:2]
SIZE = int(args[2]) if len(args) > 2 else 2048
os.makedirs(out, exist_ok=True)
spec = importlib.util.spec_from_file_location('sculpt', os.path.join(HERE, name, 'sculpt.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
start = time.time()
say = lambda *a: print('BUILT', name, round(time.time() - start), *a, flush=True)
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


def mesh_object(title, pts, faces):
    me = bpy.data.meshes.new(title)
    me.from_pydata(to_b(np.asarray(pts, np.float64)).tolist(), [], faces)
    o = bpy.data.objects.new(title, me)
    bpy.context.collection.objects.link(o)
    me.shade_smooth()
    return o


def points(o):
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('co', v)
    return to_g(v.reshape(-1, 3)).astype(np.float32)


def normals(o):
    v = np.empty(len(o.data.vertices) * 3)
    o.data.vertices.foreach_get('normal', v)
    return to_g(v.reshape(-1, 3)).astype(np.float32)


def put(o, pts):
    o.data.vertices.foreach_set('co', to_b(np.asarray(pts, np.float64)).ravel())
    o.data.update()


def islands(o, least):
    """Drop crumbs the field left floating."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.verts.ensure_lookup_table()
    seen, drop = np.zeros(len(bm.verts), bool), []
    for v in bm.verts:
        if seen[v.index]:
            continue
        part, stack = [], [v]
        seen[v.index] = True
        while stack:
            a = stack.pop()
            part.append(a)
            for e in a.link_edges:
                b = e.other_vert(a)
                if not seen[b.index]:
                    seen[b.index] = True
                    stack.append(b)
        if len(part) < least:
            drop += part
    if drop:
        bmesh.ops.delete(bm, geom=drop, context='VERTS')
        bm.to_mesh(o.data)
    bm.free()


def reduce(o, tris):
    count = lambda: sum(len(p.vertices) - 2 for p in o.data.polygons)
    v = points(o)
    put(o, v + np.random.default_rng(7).normal(0, 0.00012, v.shape))
    for _ in range(5):
        n = count()
        if n <= tris * 1.04:
            break
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = max(tris / n, 0.02)
        ev = o.evaluated_get(bpy.context.evaluated_depsgraph_get())
        me = bpy.data.meshes.new_from_object(ev)
        o.modifiers.clear()
        o.data = me
    o.data.shade_smooth()
    return o


# ---- Pieces: high, low ----
plan = S.pieces()
highs, lows = [], []
for q in plan:
    if q.sculpt is not None:
        pts, faces = q.sculpt.field(q.step).mesh()
    else:
        pts, faces = q.mesh
    hi = mesh_object(q.name, pts, faces)
    islands(hi, q.least)
    if q.rough:
        # Folds, veins and pitting too fine to sculpt one by one.
        p, n = points(hi), normals(hi)
        d = q.rough * (0.9 * (fbm(p, 38 / q.grain, 4, 3) - 0.5) + 0.55 * (ridge(p, 24 / q.grain, 3, 9) - 0.62) + 0.35 * (fbm(p, 150 / q.grain, 2, 5) - 0.5))
        put(hi, p + n * d[:, None])
    lo = hi.copy()
    lo.data = hi.data.copy()
    lo.name = q.name + '_low'
    bpy.context.collection.objects.link(lo)
    reduce(lo, q.tris)
    highs.append(hi)
    lows.append(lo)
    say(q.name, len(hi.data.vertices), '->', sum(len(p.vertices) - 2 for p in lo.data.polygons))

# ---- Unwrap together ----
bpy.ops.object.select_all(action='DESELECT')
for lo in lows:
    lo.data.uv_layers.new(name='uv')
    lo.select_set(True)
bpy.context.view_layer.objects.active = lows[0]
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=np.radians(70), island_margin=0, scale_to_bounds=False, correct_aspect=False)
bpy.ops.object.mode_set(mode='OBJECT')
charts.chart(lows, [q.name for q in plan], say, lambda total: min(max(0.0045, total * 0.004), total * 0.08), lambda total: max(0.42, 0.35 * total ** 0.5))
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
STRIP = getattr(S, 'STRIP', 0.0)  # the top of the sheet, kept for weed and hair


def uvs(lo):
    uv = np.empty(len(lo.data.loops) * 2)
    lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
    return uv.reshape(-1, 2)


for lo, q in zip(lows, plan):
    lo.data.uv_layers['uv'].data.foreach_set('uv', (uvs(lo) * q.detail).ravel())
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.0030 if SIZE > 1024 else 0.0045, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
for lo in lows:
    lo.data.uv_layers['uv'].data.foreach_set('uv', (uvs(lo) * (1, 1 - STRIP)).ravel())
say('unwrapped')

# ---- Bake ----
for lo in lows:
    lo.hide_render = True
mat = bpy.data.materials.new('occlusion')
for o in highs:
    o.data.materials.clear()
    o.data.materials.append(mat)
    o.data.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT')
    o.data.color_attributes.active_color = o.data.color_attributes['ao']
sc.cycles.samples = 40
sc.world = bpy.data.worlds.new('w')
sc.world.light_settings.distance = S.AO if hasattr(S, 'AO') else 0.16
for o in highs:
    for x in highs:
        x.hide_render = x is not o
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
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
    a = o.data.attributes.new('info', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', q.ravel())
    a = o.data.attributes.new('where', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', points(o).ravel() + 8.0)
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
    for lo, o, q in zip(lows, highs, plan):
        for x in highs + lows:
            x.hide_render = True
        lo.hide_render = o.hide_render = False
        o.data.materials.clear()
        o.data.materials.append(m)
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', cage_extrusion=q.cage, max_ray_distance=q.cage * 2.4)
    a = np.empty(SIZE * SIZE * 4, np.float32)
    images[kind].pixels.foreach_get(a)
    np.save(f'{out}/{name}_{kind}.npy', a.reshape(SIZE, SIZE, 4)[..., :3].astype(np.float32 if kind == 'where' else np.float16))
say('baked')

# ---- Game mesh: every copy of every piece ----
bones = [b[0] for b in S.skeleton()]
P, N, UV, WT, PART, REGION, IDX, KIND = [], [], [], [], [], [], [], []
base = 0


def gather(p, n, uv, w, part, region, tri, kind):
    global base
    P.append(p); N.append(n); UV.append(uv); WT.append(w); KIND.append(np.full(len(p), kind))
    PART.append(np.broadcast_to(part, len(p))); REGION.append(np.broadcast_to(region, len(p))); IDX.append(tri + base)
    base += len(p)


for i, (lo, q) in enumerate(zip(lows, plan)):
    me = lo.data
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('loops', tri)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    uv = uvs(lo).astype(np.float32)
    key = np.column_stack([vi, np.round(uv * 16383).astype(np.int64)])
    _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True)
    tri = inv.reshape(-1)[tri].reshape(-1, 3)
    p, n, uv, v = points(lo), normals(lo), uv[first], vi[first]
    own, w = q.weights(p)
    for c in q.copies:
        r = c.place(p[v]) if c.place else p[v]
        m = c.turn(n[v]) if c.turn else n[v]
        full = np.zeros((len(v), len(bones)), np.float32)
        for j, b in enumerate(own):
            full[:, bones.index(c.bone(b))] += w[v, j]
        gather(r, m, uv, full, c.part, c.region(r) if callable(c.region) else c.region, tri[:, ::-1] if c.flip else tri, i)
for s in S.strips() if hasattr(S, 'strips') else []:
    full = np.zeros((len(s['pos']), len(bones)), np.float32)
    for j, b in enumerate(s['bones']):
        full[:, bones.index(b)] += s['weights'][:, j]
    uv = s['uv'] * (1, STRIP - 0.012) + (0, 1 - STRIP + 0.006)
    gather(s['pos'], s['nor'], uv, full, s['part'], s['region'], s['idx'], len(plan))
P, N, UV, WT, PART, REGION, IDX, KIND = (np.concatenate(x) for x in (P, N, UV, WT, PART, REGION, IDX, KIND))
np.savez_compressed(f'{out}/{name}.npz', pos=P.astype(np.float32), nor=N.astype(np.float32), uv=UV.astype(np.float32), weights=WT, part=PART.astype(np.uint8), region=REGION.astype(np.uint8), idx=IDX.astype(np.uint32), kind=KIND.astype(np.uint8), strip=STRIP, names=np.array([q.name for q in plan]))
say('vertices', len(P), 'triangles', len(IDX))
