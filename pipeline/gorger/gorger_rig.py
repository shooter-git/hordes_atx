# Gorger, stage 2: bake the sculpt onto a game mesh, rig and animate it,
# render key poses, and export glTF (separate .gltf/.bin and JPEG maps).
# Run: blender -b -P gorger_rig.py -- <form.blend> <outdir>
import bpy, bmesh, json, math, sys, os
from mathutils import Vector, Matrix, Quaternion

args = sys.argv[sys.argv.index('--') + 1:]
src, out = args[0], args[1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=src)
scene = bpy.context.scene
J = {k: Vector(v) for k, v in json.loads(scene['joints']).items()}

def activate(o, *more):
    if bpy.context.object and bpy.context.object.mode != 'OBJECT':
        bpy.ops.object.mode_set(mode='OBJECT')
    for x in bpy.context.selected_objects: x.select_set(False)
    for x in more: x.select_set(True)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)

def apply_all(o):
    activate(o)
    for m in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=m.name)

body, head = bpy.data.objects['body'], bpy.data.objects['head']
tongue, mouth = bpy.data.objects['tongue'], bpy.data.objects['mouth']
parts = [o for o in scene.objects if o.type == 'MESH' and (o.name.startswith('Cone') or o.name.startswith('rib'))]
high = [body, head, tongue, mouth] + parts

def dup(o):
    c = o.copy(); c.data = o.data.copy(); scene.collection.objects.link(c)
    return c

# ---- Game mesh: the body decimated, everything else as built ----
body_low = dup(body)
dec = body_low.modifiers.new('dec', 'DECIMATE'); dec.ratio = 11000 / len(body.data.polygons)
apply_all(body_low)
lows = [body_low] + [dup(o) for o in [head, tongue, mouth] + parts]

# ---- Rig ----
arm = bpy.data.armatures.new('rig')
rig = bpy.data.objects.new('rig', arm)
scene.collection.objects.link(rig)
activate(rig)
bpy.ops.object.mode_set(mode='EDIT')
def eb(name, a, b, parent=None):
    e = arm.edit_bones.new(name); e.head = a; e.tail = b; e.roll = 0
    if parent: e.parent = arm.edit_bones[parent]
mid = lambda *ps: sum(ps, Vector()) / len(ps)
eb('root', Vector((0, 0.1, 0)), Vector((0, 0.1, 0.3)))
eb('hips', J['pelvis'], J['lumbar'], 'root')
eb('spine', J['lumbar'], J['thorax'], 'hips')
eb('chest', J['thorax'], J['withers'], 'spine')
eb('neck', J['withers'], J['neck'], 'chest')
eb('head', J['neck'], J['snout'], 'neck')
for s, X in ((1, 'R'), (-1, 'L')):
    eb('jaw.' + X, Vector((s * 0.08, -0.80, 1.50)), Vector((s * 0.22, -1.30, 1.22)), 'head')
    eb('shoulder.' + X, J['withers'], J['sho' + X], 'chest')
    eb('upper.' + X, J['sho' + X], J['elb' + X], 'shoulder.' + X)
    eb('fore.' + X, J['elb' + X], J['wri' + X], 'upper.' + X)
    eb('hand.' + X, J['wri' + X], J['pal' + X], 'fore.' + X)
    eb('fingers.' + X, J['pal' + X], mid(*[J['ft%d%s' % (k, X)] for k in range(4)]), 'hand.' + X)
    eb('thigh.' + X, J['hip' + X], J['kne' + X], 'hips')
    eb('shin.' + X, J['kne' + X], J['hoc' + X], 'thigh.' + X)
    eb('foot.' + X, J['hoc' + X], J['toe' + X], 'shin.' + X)
bpy.ops.object.mode_set(mode='OBJECT')
segments = {b.name: (b.head_local.copy(), b.tail_local.copy()) for b in arm.bones if b.name != 'root'}

def nearest_bone(p, allowed=None):
    best, name = 1e9, None
    for n, (a, b) in segments.items():
        if allowed and n not in allowed: continue
        ab = b - a; t = max(0, min(1, (p - a).dot(ab) / ab.length_squared))
        d = (a + ab * t - p).length
        if d < best: best, name = d, n
    return name

# Body: automatic (heat) weights.
activate(body_low, rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
print('BODY GROUPS', len(body_low.vertex_groups))
# Rigid parts: each island to its nearest bone. The head's islands are the
# skull (head) and the two mandibles (jaws).
headish = {'head', 'jaw.L', 'jaw.R', 'neck'}
for o in lows[1:]:
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table()
    seen = set()
    for v in bm.verts:
        if v.index in seen: continue
        island, stack = [], [v]
        while stack:
            x = stack.pop()
            if x.index in seen: continue
            seen.add(x.index); island.append(x.index)
            stack.extend(e.other_vert(x) for e in x.link_edges)
        c = o.matrix_world @ (sum((bm.verts[i].co for i in island), Vector()) / len(island))
        # Teeth to the head and jaws, claws to the hands and feet, and the
        # ribs, spines and shards to the spine alone, so none drifts off
        # with a limb.
        near_head = (c - J['skull']).length < 0.55
        if near_head: allowed = headish
        elif c.z < 0.32: allowed = {'fingers.L', 'fingers.R', 'hand.L', 'hand.R', 'foot.L', 'foot.R'}
        else: allowed = {'hips', 'spine', 'chest'}
        name = nearest_bone(c, allowed)
        if o.name.startswith('tongue') or o.name.startswith('mouth'): name = 'head'
        g = o.vertex_groups.get(name) or o.vertex_groups.new(name=name)
        g.add(island, 1.0, 'REPLACE')
    bm.free()

# ---- One mesh, one UV map ----
activate(body_low, *lows[1:])
bpy.ops.object.join()
gor = bpy.context.active_object; gor.name = 'gorger'
for uv in list(gor.data.uv_layers): gor.data.uv_layers.remove(uv)
gor.data.uv_layers.new(name='UVMap')
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=0.003)
bpy.ops.object.mode_set(mode='OBJECT')
print('GAME TRIS', sum(len(p.vertices) - 2 for p in gor.data.polygons))

# ---- Bake colour, normals and roughness from the sculpt ----
def image(name, size, data):
    im = bpy.data.images.new(name, size, size, alpha=False, float_buffer=False)
    im.colorspace_settings.name = 'Non-Color' if data else 'sRGB'
    return im
col, nrm, rgh = image('gorger_color', 2048, False), image('gorger_normal', 1024, True), image('gorger_rough', 512, True)
mat = bpy.data.materials.new('gorger'); mat.use_nodes = True
nt = mat.node_tree; bsdf = nt.nodes['Principled BSDF']
tc = nt.nodes.new('ShaderNodeTexImage'); tc.image = col
tn = nt.nodes.new('ShaderNodeTexImage'); tn.image = nrm
tr = nt.nodes.new('ShaderNodeTexImage'); tr.image = rgh
gor.data.materials.clear(); gor.data.materials.append(mat)
for p in gor.data.polygons: p.material_index = 0
r = scene.render.bake
r.use_selected_to_active = True; r.cage_extrusion = 0.015; r.max_ray_distance = 0.06; r.margin = 6
scene.cycles.samples = 16
for node, kind in ((tc, 'DIFFUSE'), (tn, 'NORMAL'), (tr, 'ROUGHNESS')):
    nt.nodes.active = node
    activate(gor, *high)
    bpy.ops.object.bake(type=kind, pass_filter={'COLOR'} if kind == 'DIFFUSE' else set())
for im in (col, nrm, rgh):
    im.filepath_raw = os.path.join(out, im.name + '.jpg'); im.file_format = 'JPEG'; im.save()
L = nt.links
L.new(tc.outputs['Color'], bsdf.inputs['Base Color'])
nm = nt.nodes.new('ShaderNodeNormalMap'); L.new(tn.outputs['Color'], nm.inputs['Color']); L.new(nm.outputs['Normal'], bsdf.inputs['Normal'])
L.new(tr.outputs['Color'], bsdf.inputs['Roughness'])
for o in high: bpy.data.objects.remove(o)

# ---- Animation ----
scene.render.fps = 30
for pb in rig.pose.bones: pb.rotation_mode = 'QUATERNION'
rest = {b.name: b.matrix_local.to_3x3() for b in arm.bones}
AX = {'x': Vector((1, 0, 0)), 'y': Vector((0, 1, 0)), 'z': Vector((0, 0, 1))}
# Rotations given about armature axes, carried into each bone's own frame.
# Facing -Y: +x pitches a bone forward and down; for a limb hanging down,
# -x swings it forward.
def pose(f, rot, lift=0.0, drop=None):
    for pb in rig.pose.bones:
        q = Quaternion()
        for axis, ang in rot.get(pb.name, ()):
            m = rest[pb.name]
            q = Quaternion(m.inverted() @ AX[axis], ang) @ q
        pb.rotation_quaternion = q
        pb.keyframe_insert('rotation_quaternion', frame=f)
    hips = rig.pose.bones['root']
    # Given in armature space; a bone's location is in its own frame.
    hips.location = rest['root'].inverted() @ Vector(drop or (0, 0, 0))
    hips.keyframe_insert('location', frame=f)

def action(name, frames, fn, loop=True):
    a = bpy.data.actions.new(name); a.use_fake_user = True
    rig.animation_data_create(); rig.animation_data.action = a
    for f in range(frames + (1 if loop else 0)):
        fn(f, f / frames)
    return a

S = lambda x: math.sin(x * math.tau)
C = lambda x: math.cos(x * math.tau)
def both(rot, base, angL, angR, axis='x'):
    rot.setdefault(base + '.L', []).append((axis, angL)); rot.setdefault(base + '.R', []).append((axis, angR))

def idle(f, t):
    r = {'chest': [('x', 0.03 * S(t))], 'neck': [('z', 0.12 * S(t * 0.5))], 'head': [('x', 0.05 * S(t + 0.2)), ('z', 0.08 * S(t))]}
    both(r, 'jaw', 0.12 + 0.06 * S(t), 0.12 + 0.06 * S(t))
    both(r, 'jaw', -0.05, 0.05, 'z')
    both(r, 'upper', 0.04 * S(t), -0.04 * S(t))
    pose(f, r, drop=(0, 0, -0.01 + 0.01 * S(t)))
action('idle', 60, idle)

def walk(f, t):
    # Diagonal gait: each arm moves with the opposite leg; the body drops onto
    # every footfall and rolls over the planted side.
    s, c = S(t), C(t)
    r = {'hips': [('y', 0.07 * s)], 'chest': [('y', -0.05 * s), ('x', 0.04 * abs(s))], 'neck': [('x', -0.05 * abs(s))], 'head': [('z', 0.1 * s), ('x', 0.06 * c)]}
    both(r, 'thigh', -0.45 * s, 0.45 * s)
    both(r, 'shin', 0.5 * max(0, c), 0.5 * max(0, -c))
    both(r, 'foot', -0.3 * max(0, c), -0.3 * max(0, -c))
    both(r, 'upper', 0.4 * s, -0.4 * s)
    both(r, 'fore', -0.35 * max(0, -c), -0.35 * max(0, c))
    both(r, 'fingers', 0.4 * max(0, -c), 0.4 * max(0, c))
    both(r, 'jaw', 0.15 + 0.1 * abs(s), 0.15 + 0.1 * abs(s))
    pose(f, r, drop=(0, 0, -0.05 * abs(s)))
action('walk', 32, walk)

def attack(f, t):
    # Rears back with both arms overhead and its jaws flung wide, then
    # hammers the arms down and snaps forward.
    up = min(1, t / 0.42) if t < 0.42 else max(0, 1 - (t - 0.42) / 0.12)
    down = 0 if t < 0.42 else min(1, (t - 0.42) / 0.1) * max(0, 1 - max(0, t - 0.7) / 0.3)
    r = {'spine': [('x', -0.18 * up + 0.3 * down)], 'chest': [('x', -0.2 * up + 0.35 * down)], 'neck': [('x', -0.15 * up + 0.2 * down)], 'head': [('x', -0.25 * up)]}
    # Arms flung wide and forward, elbows bent, claws out: then down.
    both(r, 'upper', -1.35 * up + 0.35 * down, -1.35 * up + 0.35 * down)
    both(r, 'upper', 0.75 * up, -0.75 * up, 'y')
    both(r, 'fore', -1.0 * up, -1.0 * up)
    both(r, 'fingers', 0.6 * up, 0.6 * up)
    both(r, 'jaw', 0.15 + 0.75 * up + 0.2 * down, 0.15 + 0.75 * up + 0.2 * down)
    both(r, 'jaw', -0.35 * up, 0.35 * up, 'z')
    both(r, 'thigh', 0.25 * up, 0.25 * up)
    pose(f, r, drop=(0, 0.06 * up - 0.12 * down, 0.06 * up - 0.08 * down))
action('attack', 40, attack, loop=False)

def eat(f, t):
    # Bent to the ground over the dead, tearing with its jaws, scooping with
    # its hands.
    r = {'spine': [('x', 0.3)], 'chest': [('x', 0.35)], 'neck': [('x', 0.45 + 0.1 * S(t * 2))], 'head': [('x', 0.35 + 0.15 * S(t * 3)), ('z', 0.2 * S(t * 2))]}
    both(r, 'jaw', 0.3 + 0.35 * max(0, S(t * 3)), 0.3 + 0.35 * max(0, S(t * 3)))
    both(r, 'jaw', -0.25, 0.25, 'z')
    both(r, 'upper', -0.5 + 0.35 * S(t * 2), -0.5 - 0.35 * S(t * 2))
    both(r, 'fore', -0.4, -0.4)
    both(r, 'thigh', -0.35, -0.35)
    both(r, 'shin', 0.6, 0.6)
    pose(f, r, drop=(0, 0, -0.22))
action('eat', 60, eat)

def die(f, t):
    # Staggers, then topples forward onto its side, limbs going slack.
    k = min(1, t / 0.7); fall = k * k
    r = {'root': [('x', 1.35 * fall), ('y', 0.5 * fall)], 'spine': [('x', -0.2 * fall)], 'chest': [('y', 0.3 * fall)], 'neck': [('x', -0.5 * fall)], 'head': [('z', 0.4 * fall)]}
    both(r, 'jaw', 0.2 + 0.6 * fall, 0.2 + 0.6 * fall)
    both(r, 'upper', -1.2 * fall, -0.5 * fall)
    both(r, 'upper', -0.6 * fall, 0.9 * fall, 'y')
    both(r, 'thigh', -0.9 * fall, -0.3 * fall)
    both(r, 'shin', 0.8 * fall, 0.4 * fall)
    pose(f, r, drop=(0, -0.25 * fall, -0.05 * fall))
action('die', 60, die, loop=False)

# ---- Check renders of key poses ----
scene.cycles.samples = 24
cam = scene.camera
target = Vector((0, -0.4, 1.0))
def shoot(name, act, frame, ang=-35, el=8, d=5.6):
    rig.animation_data.action = bpy.data.actions[act]
    scene.frame_set(frame)
    a = math.radians(ang)
    cam.location = target + Vector((math.sin(a) * d, -math.cos(a) * d, math.tan(math.radians(el)) * d))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
scene.render.resolution_x = scene.render.resolution_y = 700
shoot('pose_idle', 'idle', 0)
shoot('pose_walk', 'walk', 8, -80)
shoot('pose_attack_up', 'attack', 16, -40)
shoot('pose_attack_down', 'attack', 22, -40)
shoot('pose_eat', 'eat', 15, -60)
shoot('pose_die', 'die', 60, -30, 20)

# ---- Export ----
rig.animation_data.action = bpy.data.actions['idle']
scene.frame_set(0)
activate(rig, gor)
bpy.ops.export_scene.gltf(filepath=os.path.join(out, 'gorger.gltf'), export_format='GLTF_SEPARATE', use_selection=True,
    export_image_format='JPEG', export_jpeg_quality=85, export_animations=True, export_animation_mode='ACTIONS',
    export_skins=True, export_yup=True, export_apply=False, export_force_sampling=True, export_optimize_animation_size=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'gorger_rig.blend'))
print('DONE')
