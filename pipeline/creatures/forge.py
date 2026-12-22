"""blender -b --factory-startup -P forge.py -- <creature> <sampled dir> <out dir>

Turns a sampled sculpt into the game's mesh: wrinkles the clay, reduces and
unwraps every part onto one sheet, binds it to the skeleton, and bakes relief,
position, occlusion and how thin the flesh is. paint.py takes it from there.
"""
import importlib.util
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import bmesh
import bpy
import numpy as np
from mathutils.kdtree import KDTree

import fired
from noise import fbm

name, raw, out = sys.argv[sys.argv.index('--') + 1:][:3]
SIZE = 2048
os.makedirs(out, exist_ok=True)
start = time.time()
say = lambda *a: print('FORGE', name, round(time.time() - start), *a, flush=True)
spec = importlib.util.spec_from_file_location('form', f'{HERE}/{name}/form.py')
form = importlib.util.module_from_spec(spec)
spec.loader.exec_module(form)

bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
prefs.compute_device_type = 'OPTIX'
prefs.get_devices()
for d in prefs.devices:
    d.use = d.type != 'CPU'
sc.cycles.device = 'GPU'


def copy(o, title):
    c = o.copy()
    c.data = o.data.copy()
    c.name = title
    bpy.context.collection.objects.link(c)
    return c


def reduce(o, tris):
    v = fired.points(o)
    fired.put(o, v + np.random.default_rng(7).normal(0, 0.00008, v.shape).astype(np.float32))
    for _ in range(5):
        n = sum(len(p.vertices) - 2 for p in o.data.polygons)
        if n <= tris * 1.04:
            break
        m = o.modifiers.new('d', 'DECIMATE')
        m.ratio = tris / n
        me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        o.modifiers.clear()
        o.data = me
    o.data.shade_smooth()
    return o


# ---- Parts ----
BONES = list(form.J)
index = {b: i for i, b in enumerate(BONES)}
head = np.stack([form.J[b][1] for b in BONES])
plan = []
for k, (_, h, tris, share, bone) in form.parts().items():
    o = fired.mesh(k, *fired.surface(f'{raw}/{name}-{k}.npz'))
    if hasattr(form, 'wrinkle'):
        p, n = fired.points(o), fired.normals(o)
        d = form.wrinkle(k, p)
        if d is not None:
            fired.put(o, p + n * d[:, None].astype(np.float32))
    plan.append([k, o, tris, share, bone])
for i, e in enumerate(form.EYES):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=form.EYE_R, location=(float(e[0]), -float(e[2]), float(e[1])), rotation=(np.pi / 2, 0, 0))
    o = bpy.context.active_object
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    o.data.shade_smooth()
    plan.append([f'eye{i}', o, 480, 1.6, 'head'])
for i, (_, bone, q, r) in enumerate(getattr(form, 'STUMPS', [])):
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=5, radius=1, location=(0, 0, 0))
    o = bpy.context.active_object
    v = fired.points(o)
    v = np.asarray(q, np.float32) + v * r * (0.8 + 0.5 * fbm(v, 2.6, 3, 9))[:, None]
    fired.put(o, v.astype(np.float32))
    o.data.shade_smooth()
    plan.append([f'stump{i}', o, 260, 1.0, bone])
names = [x[0] for x in plan]
lows = []
for k, o, tris, _, _ in plan:
    lows.append(reduce(copy(o, k + '_low'), tris))
say('reduced', {n: sum(len(p.vertices) - 2 for p in o.data.polygons) for n, o in zip(names, lows)})

# ---- Skin weights ----
children = {b: [c for c in BONES if form.J[c][0] == b] for b in BONES}
tails = dict(getattr(form, 'TAILS', {}))


def segment(b):
    a = head[index[b]]
    if b in tails:
        return a, np.asarray(tails[b], np.float32)
    kids = [c for c in children[b] if c not in getattr(form, 'LOOSE', ())]
    if kids:
        return a, head[index[kids[0]]]
    return a, a + (a - head[index[form.J[b][0]]]) * 0.8


def nearest(p, bones):
    best, who = np.full(len(p), 9.0), np.zeros(len(p), int)
    for b in bones:
        a, c = segment(b)
        ab = c - a
        t = np.clip(((p - a) @ ab) / max(float(ab @ ab), 1e-9), 0, 1)
        d = np.linalg.norm(p - a - t[:, None] * ab, axis=1) / form.GIRTH.get(b, 1.0)
        m = d < best
        best[m], who[m] = d[m], index[b]
    return who


def smooth(o, w, turns):
    e = np.empty(len(o.data.edges) * 2, np.int32)
    o.data.edges.foreach_get('vertices', e)
    e = e.reshape(-1, 2)
    n = np.zeros(len(w), np.float32)
    np.add.at(n, e[:, 0], 1)
    np.add.at(n, e[:, 1], 1)
    for _ in range(turns):
        s = np.zeros_like(w)
        np.add.at(s, e[:, 0], w[e[:, 1]])
        np.add.at(s, e[:, 1], w[e[:, 0]])
        w = 0.4 * w + 0.6 * s / np.maximum(n, 1)[:, None]
    return w


def bind(k, o, bone):
    p = fired.points(o)
    w = np.zeros((len(p), len(BONES)), np.float32)
    if bone:
        w[:, index[bone]] = 1
        return w
    chain = form.CHAINS.get(k)
    if k == 'skin' or chain:
        w[np.arange(len(p)), nearest(p, chain or [b for b in BONES if b not in form.LOOSE])] = 1
        w = smooth(o, w, form.SOFT.get(k, 8))
    else:
        for i, q in enumerate(p):
            hits = body.find_n(q, 4)
            f = np.array([1 / (h[2] + 1e-4) for h in hits])
            w[i] = (skin_w[[h[1] for h in hits]] * (f / f.sum())[:, None]).sum(0)
        if k in form.RIGID:
            top = w.argmax(1)
            w[:] = 0
            w[np.arange(len(p)), top] = 1
    if hasattr(form, 'bind'):
        w = form.bind(k, p, w, index)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-6)


weights = [None] * len(plan)
i = names.index('skin')
skin_w = weights[i] = bind('skin', lows[i], None)
body = KDTree(len(skin_w))
for j, q in enumerate(fired.points(lows[i])):
    body.insert(q, j)
body.balance()
for j, (k, _, _, _, bone) in enumerate(plan):
    if j != i:
        weights[j] = bind(k, lows[j], bone)
say('bound')

# ---- Unwrap ----
bpy.ops.object.select_all(action='DESELECT')
for lo in lows:
    lo.data.materials.clear()
    lo.data.uv_layers.new(name='uv')
    lo.select_set(True)
bpy.context.view_layer.objects.active = lows[0]
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=np.radians(70), island_margin=0, scale_to_bounds=False, correct_aspect=False)
bpy.ops.object.mode_set(mode='OBJECT')


def islands(o):
    """The island each face lies in, from its sewn edges."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    layer = bm.loops.layers.uv.active
    bm.faces.ensure_lookup_table()
    label = np.full(len(bm.faces), -1)
    for f in bm.faces:
        if label[f.index] >= 0:
            continue
        label[f.index] = f.index
        stack = [f]
        while stack:
            for l in stack.pop().loops:
                r = l.link_loop_radial_next
                if r.face is l.face or label[r.face.index] >= 0:
                    continue
                if (l[layer].uv - r.link_loop_next[layer].uv).length < 1e-6 and (l.link_loop_next[layer].uv - r[layer].uv).length < 1e-6:
                    label[r.face.index] = f.index
                    stack.append(r.face)
    bm.free()
    return label


def sew(o, label, least):
    """Crumbs join the neighbour they share most edge with, so long as no chart
    comes to face both ways (a closed tube can't lie flat)."""
    me = o.data
    nf = len(me.polygons)
    area, normal = np.empty(nf, np.float32), np.empty(nf * 3, np.float32)
    me.polygons.foreach_get('area', area)
    me.polygons.foreach_get('normal', normal)
    normal = normal.reshape(-1, 3)
    bm = bmesh.new()
    bm.from_mesh(me)
    links = {}
    for e in bm.edges:
        if len(e.link_faces) == 2:
            a, b = (f.index for f in e.link_faces)
            links.setdefault(a, []).append((b, e.calc_length()))
            links.setdefault(b, []).append((a, e.calc_length()))
    faces = {i: list(np.flatnonzero(label == i)) for i in np.unique(label)}
    size = {i: float(area[f].sum()) for i, f in faces.items()}
    label = label.copy()
    stuck = set()
    while True:
        todo = [i for i in faces if i not in stuck and size[i] < least]
        if not todo:
            break
        i = min(todo, key=size.get)
        border = {}
        for f in faces[i]:
            for g, l in links.get(f, ()):
                if label[g] != i:
                    border[label[g]] = border.get(label[g], 0) + l
        for j in sorted(border, key=border.get, reverse=True):
            both = np.array(faces[i] + faces[j])
            mean = (normal[both] * area[both, None]).sum(0)
            mean /= max(np.linalg.norm(mean), 1e-9)
            back = area[both][normal[both] @ mean < -0.05].sum() / max(area[both].sum(), 1e-12)
            if back < 0.03 or size[i] < least * 0.02:
                break
        else:
            stuck.add(i)
            continue
        label[faces[i]] = j
        faces[j] += faces.pop(i)
        size[j] += size.pop(i)
    for e in bm.edges:
        e.seam = len(e.link_faces) != 2 or label[e.link_faces[0].index] != label[e.link_faces[1].index]
    bm.to_mesh(me)
    bm.free()
    return label


def flat(o):
    """Each face's signed area in the sheet over its area in the world."""
    me = o.data
    out = np.empty(len(me.polygons), np.float32)
    uv = me.uv_layers['uv'].data
    for f in me.polygons:
        q = np.array([uv[l].uv for l in f.loop_indices])
        x, y = q[:, 0], q[:, 1]
        out[f.index] = 0.5 * (x @ np.roll(y, -1) - y @ np.roll(x, -1)) / max(f.area, 1e-12)
    return out


def middles(o):
    c = np.empty(len(o.data.polygons) * 3, np.float32)
    o.data.polygons.foreach_get('center', c)
    return c.reshape(-1, 3)


def halve(label, which, c):
    """Cuts each named chart in two across its longest way."""
    label, free = label.copy(), label.max() + 1
    for i in which:
        f = np.flatnonzero(label == i)
        if len(f) < 4:
            continue
        q = c[f] - c[f].mean(0)
        along = q @ np.linalg.svd(q, full_matrices=False)[2][0]
        label[f[along > np.median(along)]] = free
        free += 1
    return label


def seams(o, label):
    """Marks every chart's edge; a chart in several pieces becomes several."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    out = np.full(len(bm.faces), -1)
    for f in bm.faces:
        if out[f.index] >= 0:
            continue
        out[f.index] = f.index
        stack = [f]
        while stack:
            for e in stack.pop().edges:
                for g in e.link_faces:
                    if out[g.index] < 0 and label[g.index] == label[f.index]:
                        out[g.index] = f.index
                        stack.append(g)
    for e in bm.edges:
        e.seam = len(e.link_faces) != 2 or out[e.link_faces[0].index] != out[e.link_faces[1].index]
    bm.to_mesh(o.data)
    bm.free()
    return out


def long(o, label, most):
    c = middles(o)
    return [i for i in np.unique(label) if np.ptp((q := c[label == i] - c[label == i].mean(0)) @ np.linalg.svd(q, full_matrices=False)[2][0]) > most]


def unwrap():
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0)
    bpy.ops.object.mode_set(mode='OBJECT')


def folded(o, label):
    s, bad = flat(o), []
    for i in np.unique(label):
        t = s[label == i]
        t = t * np.sign(np.median(t) or 1)
        if (t <= 0).mean() > 0.02 or np.percentile(t, 95) > 14 * max(np.percentile(t, 5), 1e-9):
            bad.append(i)
    return bad


kept = []
for lo, (k, *_) in zip(lows, plan):
    uv = np.empty(len(lo.data.loops) * 2, np.float32)
    lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
    was = islands(lo)
    total = sum(f.area for f in lo.data.polygons)
    now = sew(lo, was, min(0.0045, total * 0.08))
    for _ in range(2):
        now = halve(now, long(lo, now, 0.42), middles(lo))
    kept.append((uv.reshape(-1, 2), was, seams(lo, now)))
for _ in range(5):
    unwrap()
    bad = [folded(lo, now) for lo, (_, _, now) in zip(lows, kept)]
    say('folded', [len(b) for b in bad])
    if not any(bad):
        break
    kept = [(uv, was, seams(lo, halve(now, b, middles(lo)))) for lo, (uv, was, now), b in zip(lows, kept, bad)]
unwrap()
for lo, (k, *_), (uv, was, now) in zip(lows, plan, kept):
    # A chart that folded over itself goes back to the pieces it was.
    s, bad = flat(lo), []
    got = np.empty(len(lo.data.loops) * 2, np.float32)
    lo.data.uv_layers['uv'].data.foreach_get('uv', got)
    got = got.reshape(-1, 2)
    for i in np.unique(now):
        f = np.flatnonzero(now == i)
        t = s[f] * np.sign(np.median(s[f]) or 1)
        if (t <= 0).mean() > 0.02 or np.percentile(t, 95) > 14 * max(np.percentile(t, 5), 1e-9):
            bad.append(i)
            for g in f:
                loops = list(lo.data.polygons[g].loop_indices)
                got[loops] = uv[loops]
    lo.data.uv_layers['uv'].data.foreach_set('uv', got.ravel())
    say('charts', k, len(np.unique(was)), '->', len(np.unique(now)), 'folded', len(bad))
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.average_islands_scale()
bpy.ops.object.mode_set(mode='OBJECT')
for lo, (k, _, _, share, _) in zip(lows, plan):
    uv = np.empty(len(lo.data.loops) * 2, np.float32)
    lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    grow = np.full(len(uv), share, np.float32)
    if hasattr(form, 'density'):
        # Whole islands only: take each face's own centre through its first loop.
        vi = np.empty(len(lo.data.loops), np.int32)
        lo.data.loops.foreach_get('vertex_index', vi)
        bm = bmesh.new()
        bm.from_mesh(lo.data)
        layer = bm.loops.layers.uv.active
        bm.faces.ensure_lookup_table()
        seen, p = np.full(len(bm.faces), -1), fired.points(lo)
        for f in bm.faces:
            if seen[f.index] >= 0:
                continue
            stack, isle = [f], []
            seen[f.index] = f.index
            while stack:
                g = stack.pop()
                isle.append(g)
                for l in g.loops:
                    r = l.link_loop_radial_next
                    if r.face is g or seen[r.face.index] >= 0:
                        continue
                    if (l[layer].uv - r.link_loop_next[layer].uv).length < 1e-6 and (l.link_loop_next[layer].uv - r[layer].uv).length < 1e-6:
                        seen[r.face.index] = f.index
                        stack.append(r.face)
            loops = [l.index for g in isle for l in g.loops]
            grow[loops] = share * form.density(k, p[vi[loops]].mean(0))
        bm.free()
    lo.data.uv_layers['uv'].data.foreach_set('uv', (uv * grow[:, None]).ravel())
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.select_all(action='SELECT')
bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=0.0016, shape_method='CONCAVE')
bpy.ops.object.mode_set(mode='OBJECT')
covered = sum(abs(flat(lo) * np.array([f.area for f in lo.data.polygons])).sum() for lo in lows)
say('unwrapped', 'sheet used', round(float(covered), 3), 'islands', sum(len(np.unique(islands(lo))) for lo in lows))
if '--uv' in sys.argv:
    sys.exit()

# ---- Bake ----
highs = [x[1] for x in plan]
w = bpy.data.worlds.new('w')
sc.world = w
sc.cycles.samples = 40


def occlusion(key, reach):
    mat = bpy.data.materials.new(key)
    w.light_settings.distance = reach
    bpy.ops.object.select_all(action='DESELECT')
    for lo in lows:
        lo.hide_render = True
    for o in highs:
        o.data.materials.clear()
        o.data.materials.append(mat)
        a = o.data.color_attributes.new(key, 'FLOAT_COLOR', 'POINT')
        o.data.color_attributes.active_color = a
        o.select_set(True)
    bpy.context.view_layer.objects.active = highs[0]
    bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    got = []
    for o in highs:
        c = np.empty(len(o.data.vertices) * 4, np.float32)
        o.data.color_attributes[key].data.foreach_get('color', c)
        got.append(c.reshape(-1, 4)[:, 0].copy())
    return got


ao = occlusion('ao', 0.22)
# Turned inside out, occlusion measures how far it is to the other side.
for o in highs:
    o.data.flip_normals()
thin = occlusion('thin', 0.05)
for o in highs:
    o.data.flip_normals()
say('occlusion')


def emitter(attribute):
    m = bpy.data.materials.new(attribute)
    m.use_nodes = True
    t = m.node_tree
    t.nodes.clear()
    a, e, o = (t.nodes.new(x) for x in ('ShaderNodeAttribute', 'ShaderNodeEmission', 'ShaderNodeOutputMaterial'))
    a.attribute_name = attribute
    t.links.new(a.outputs['Vector'], e.inputs[0])
    t.links.new(e.outputs[0], o.inputs[0])
    return m


for i, o in enumerate(highs):
    a = o.data.attributes.new('info', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', np.stack([ao[i], np.full(len(ao[i]), (i + 1) / 32, np.float32), thin[i]], 1).ravel())
    a = o.data.attributes.new('where', 'FLOAT_VECTOR', 'POINT')
    a.data.foreach_set('vector', fired.points(o).ravel() + 4.0)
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
plain = bpy.data.materials.new('plain')
for kind in images:
    tex.image = images[kind]
    m = plain if kind == 'normal' else emitter(kind)
    sc.cycles.samples = 8 if kind == 'normal' else 1
    for lo, o, k in zip(lows, highs, names):
        for x in highs + lows:
            x.hide_render = True
        lo.hide_render = o.hide_render = False
        o.data.materials.clear()
        o.data.materials.append(m)
        bpy.ops.object.select_all(action='DESELECT')
        o.select_set(True)
        lo.select_set(True)
        bpy.context.view_layer.objects.active = lo
        far = form.REACH.get(k, 0.006)
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', cage_extrusion=far, max_ray_distance=far * 2.4)
    a = np.empty(SIZE * SIZE * 4, np.float32)
    images[kind].pixels.foreach_get(a)
    np.save(f'{out}/{name}_{kind}.npy', a.reshape(SIZE, SIZE, 4)[..., :3].astype(np.float32 if kind == 'where' else np.float16))
say('baked')

# ---- Game mesh ----
P, N, UV, WT, PART, IDX = [], [], [], [], [], []
base = 0
for i, (lo, w) in enumerate(zip(lows, weights)):
    me = lo.data
    me.calc_loop_triangles()
    tri = np.empty(len(me.loop_triangles) * 3, np.int32)
    me.loop_triangles.foreach_get('loops', tri)
    vi = np.empty(len(me.loops), np.int32)
    me.loops.foreach_get('vertex_index', vi)
    uv = np.empty(len(me.loops) * 2, np.float32)
    me.uv_layers['uv'].data.foreach_get('uv', uv)
    uv = uv.reshape(-1, 2)
    _, first, inv = np.unique(np.column_stack([vi, np.round(uv * 16383).astype(np.int64)]), axis=0, return_index=True, return_inverse=True)
    v = vi[first]
    P.append(fired.points(lo)[v]); N.append(fired.normals(lo)[v]); UV.append(uv[first]); WT.append(w[v]); PART.append(np.full(len(v), i))
    IDX.append(inv.reshape(-1)[tri].reshape(-1, 3) + base)
    base += len(v)
P, N, UV, WT, PART, IDX = (np.concatenate(x) for x in (P, N, UV, WT, PART, IDX))
np.savez_compressed(f'{out}/{name}.npz', pos=P, nor=N, uv=UV, weights=WT.astype(np.float32), part=PART.astype(np.uint8), idx=IDX.astype(np.uint32), names=np.array(names),
                    bones=np.array(BONES), parents=np.array([index.get(form.J[b][0], -1) for b in BONES]), heads=head)
say('vertices', len(P), 'triangles', len(IDX))
