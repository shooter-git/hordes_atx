# Gorger, stage 1: the form and its surface, rendered from three sides.
# Run: blender -b -P gorger_form.py -- <outdir>
import bpy, bmesh, math, sys, os
from mathutils import Vector

out = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else '/tmp/gorger'
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def activate(o):
    for x in bpy.context.selected_objects: x.select_set(False)
    bpy.context.view_layer.objects.active = o
    o.select_set(True)

def apply_all(o):
    activate(o)
    for m in list(o.modifiers):
        bpy.ops.object.modifier_apply(modifier=m.name)

# ---- Skeleton for the skin modifier: (name, position, radius), edges ----
# Metres; the creature faces -Y. Hunched far forward: shoulders well ahead
# of the hips, head slung low in front of them.
P = {}
E = []
def v(name, x, y, z, r):
    P[name] = ((x, y, z), r)
def chain(*names):
    for a, b in zip(names, names[1:]): E.append((a, b))

# Spine
v('pelvis', 0, 0.10, 0.98, 0.26)
v('lumbar', 0, 0.00, 1.22, 0.30)
v('thorax', 0, -0.22, 1.50, 0.34)
v('withers', 0, -0.42, 1.66, 0.30)
v('neck', 0, -0.66, 1.62, 0.15)
v('skull', 0, -0.84, 1.55, 0.13)
v('snout', 0, -1.06, 1.46, 0.075)
chain('pelvis', 'lumbar', 'thorax', 'withers', 'neck', 'skull', 'snout')
for s, side in ((1, 'R'), (-1, 'L')):
    # Long, gaunt arms: bone and sinew, ending in hands that drag.
    v('sho' + side, s * 0.50, -0.46, 1.58, 0.17)
    v('elb' + side, s * 0.78, -0.50, 1.02, 0.105)
    v('wri' + side, s * 0.74, -0.80, 0.42, 0.075)
    v('pal' + side, s * 0.74, -0.92, 0.20, 0.085)
    chain('withers', 'sho' + side, 'elb' + side, 'wri' + side, 'pal' + side)
    for k in range(4):
        a = (k - 1.5) * 0.11
        v('kn%d%s' % (k, side), s * (0.74 + a), -1.02, 0.12, 0.035)
        v('ft%d%s' % (k, side), s * (0.74 + a * 1.5), -1.22, 0.03, 0.022)
        chain('pal' + side, 'kn%d%s' % (k, side), 'ft%d%s' % (k, side))
    # Digitigrade legs, bent back at the hock.
    v('hip' + side, s * 0.27, 0.12, 0.92, 0.19)
    v('kne' + side, s * 0.36, -0.16, 0.58, 0.14)
    v('hoc' + side, s * 0.34, 0.20, 0.24, 0.075)
    v('toe' + side, s * 0.36, -0.10, 0.05, 0.07)
    chain('pelvis', 'hip' + side, 'kne' + side, 'hoc' + side, 'toe' + side)

names = list(P)
me = bpy.data.meshes.new('skel')
me.from_pydata([P[n][0] for n in names], [(names.index(a), names.index(b)) for a, b in E], [])
skel = bpy.data.objects.new('skel', me)
scene.collection.objects.link(skel)
skin = skel.modifiers.new('Skin', 'SKIN')
for i, n in enumerate(names):
    r = P[n][1]
    me.skin_vertices[0].data[i].radius = (r, r)
me.skin_vertices[0].data[names.index('pelvis')].use_root = True
skel.modifiers.new('Sub', 'SUBSURF').levels = 2
apply_all(skel)

# ---- The fused hump: metaball masses heaped on the back and shoulders ----
mb = bpy.data.metaballs.new('hump')
mb.resolution = 0.04
hump = bpy.data.objects.new('hump', mb)
scene.collection.objects.link(hump)
masses = [
    ((0, -0.18, 1.62), (0.42, 0.40, 0.30)),
    ((0.22, -0.34, 1.72), (0.30, 0.30, 0.26)),
    ((-0.26, -0.28, 1.70), (0.32, 0.28, 0.25)),
    ((0.05, 0.08, 1.45), (0.36, 0.34, 0.28)),
    ((0.40, -0.45, 1.64), (0.22, 0.22, 0.22)),
    ((-0.42, -0.40, 1.62), (0.24, 0.22, 0.22)),
    ((0.12, -0.05, 1.82), (0.22, 0.24, 0.18)),
    ((-0.15, 0.12, 1.66), (0.24, 0.22, 0.2)),
    # Bulging thighs and the gut sagging under the ribs.
    ((0.30, 0.02, 0.78), (0.17, 0.16, 0.22)),
    ((-0.30, 0.02, 0.78), (0.17, 0.16, 0.22)),
    ((0, -0.18, 1.0), (0.26, 0.24, 0.26)),
]
# Tumorous growths heaped on top of the hump.
import random
random.seed(7)
for k in range(14):
    a = random.uniform(0, math.tau); r = random.uniform(0.15, 0.45)
    masses.append(((math.cos(a) * r, -0.2 + math.sin(a) * r * 0.7, 1.78 + random.uniform(-0.12, 0.12)), (random.uniform(0.09, 0.16),) * 3))
for i, ((x, y, z), (a, b, c)) in enumerate(masses):
    e = mb.elements.new(type='ELLIPSOID')
    # The fused mass is a third bigger than a body's back; limbs stay gaunt.
    k = 1.3 if i < 8 else 1.0
    e.co = (x * (1.1 if i < 8 else 1), y, z + (0.08 if i < 8 else 0))
    e.size_x, e.size_y, e.size_z = a * k, b * k, c * k
    e.radius = 1.0
    e.stiffness = 2.0
activate(hump)
bpy.ops.object.convert(target='MESH')
hump = bpy.context.active_object

# ---- Join, unify with a voxel remesh, then shape the surface ----
activate(skel)
hump.select_set(True)
bpy.ops.object.join()
body = bpy.context.active_object
body.name = 'body'
body.data.remesh_voxel_size = 0.012
bpy.ops.object.voxel_remesh()
sm = body.modifiers.new('Smooth', 'CORRECTIVE_SMOOTH')
sm.iterations = 6
apply_all(body)

# Sunken chest and torn gut: push the front of the chest in, between the
# arms, so the ribs stand proud.
bm = bmesh.new(); bm.from_mesh(body.data)
for vert in bm.verts:
    x, y, z = vert.co
    # Chest: front faces below the withers.
    w = max(0, 1 - ((x / 0.32) ** 2 + ((z - 1.32) / 0.22) ** 2)) * max(0, min(1, (-0.25 - y) * 6))
    vert.co.y += w * 0.08
    # Gut wound: a deep tear in the belly.
    g = max(0, 1 - ((x / 0.16) ** 2 + ((z - 1.0) / 0.13) ** 2)) * max(0, min(1, (-0.3 - y) * 8))
    vert.co.y += g * 0.12
bm.to_mesh(body.data); bm.free()

# Fine surface: folds, sinew and lumps from procedural displacement.
def displace(o, kind, size, strength, mid=0.5, **kw):
    t = bpy.data.textures.new(kind + str(size), kind)
    t.noise_scale = size
    for k, val in kw.items(): setattr(t, k, val)
    d = o.modifiers.new('D' + kind, 'DISPLACE')
    d.texture = t; d.strength = strength; d.mid_level = mid
displace(body, 'CLOUDS', 0.22, 0.04)
try:
    displace(body, 'MUSGRAVE', 0.07, 0.014, musgrave_type='RIDGED_MULTIFRACTAL')
except Exception as e:
    print('no musgrave', e); displace(body, 'CLOUDS', 0.07, 0.012)
displace(body, 'CLOUDS', 0.03, 0.006)
apply_all(body)

# ---- Bone: ribs, spine spikes, teeth, claws ----
bones = []
def bone_mesh(o):
    bones.append(o)
    return o
def cone(loc, rot, r, h):
    bpy.ops.mesh.primitive_cone_add(vertices=8, radius1=r, radius2=0.002, depth=h, location=loc, rotation=rot)
    return bone_mesh(bpy.context.active_object)
def rib(side, z, reach):
    # A curved tube from the spine round the flank toward the sunken chest.
    c = bpy.data.curves.new('rib', 'CURVE'); c.dimensions = '3D'
    c.bevel_depth = 0.015; c.bevel_resolution = 2
    sp = c.splines.new('BEZIER'); sp.bezier_points.add(2)
    # Just proud of the flank, ending short or broken.
    pts = [(side * 0.30, -0.12, z + 0.06), (side * 0.36, -0.30, z), (side * (0.24 + reach), -0.45 + reach, z - 0.1)]
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    o = bpy.data.objects.new('rib', c); scene.collection.objects.link(o)
    activate(o); bpy.ops.object.convert(target='MESH')
    return bone_mesh(bpy.context.active_object)
for side in (1, -1):
    for k, z in enumerate((1.40, 1.30, 1.21)):
        rib(side, z + (0.03 if side < 0 else 0), (0.06, 0.0, 0.1)[k] * (1 if side > 0 else 0.6))
# Vertebrae breaking through the back, largest over the hump.
# Vertebrae along the back: found by casting down onto the hump, so each
# one stands out of the surface, raking back.
from mathutils.bvhtree import BVHTree
tree = BVHTree.FromObject(body, bpy.context.evaluated_depsgraph_get())
for k in range(15):
    t = k / 14
    y = 0.42 - t * 0.95
    hit = tree.ray_cast(Vector((math.sin(k * 2.1) * 0.04, y, 3.0)), Vector((0, 0, -1)))
    if not hit[0]: continue
    p = hit[0]; h = 0.18 + 0.26 * math.sin(t * math.pi)
    cone((p.x, p.y + 0.04, p.z + h * 0.32), (-0.75, 0, math.sin(k * 1.3) * 0.2), 0.04 + 0.035 * math.sin(t * math.pi), h)

# Claws on every finger and toe.
for s, side in ((1, 'R'), (-1, 'L')):
    for k in range(4):
        (x, y, z), _ = P['ft%d%s' % (k, side)]
        cone((x, y - 0.06, z + 0.01), (math.radians(95), 0, 0), 0.022, 0.16)
    (x, y, z), _ = P['toe' + side]
    for k in (-1, 0, 1):
        cone((x + k * 0.05, y - 0.1, z), (math.radians(100), 0, 0), 0.02, 0.12)

# ---- Head: a long eyeless skull, mandibles that splay, needle teeth ----
def ellipsoid(name, loc, scale, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, location=loc, rotation=rot)
    o = bpy.context.active_object; o.name = name; o.scale = scale
    return o
skull = ellipsoid('skull', (0, -0.92, 1.62), (0.16, 0.32, 0.14), (math.radians(-14), 0, 0))
# The mouth's wet interior between the mandibles.
mouth = ellipsoid('mouth', (0, -1.02, 1.44), (0.1, 0.26, 0.06), (math.radians(20), 0, 0))
mand = []
for s in (1, -1):
    # Each mandible hangs from below the skull and splays out to the side.
    # Each mandible drops open and splays to its side.
    m = ellipsoid('mand', (s * 0.15, -1.04, 1.36), (0.05, 0.34, 0.055), (math.radians(34), 0, math.radians(s * 22)))
    mand.append(m)
    for k in range(11):
        t = k / 10
        cone((s * (0.10 + 0.13 * t), -0.80 - 0.5 * t, 1.46 - 0.22 * t), (math.radians(180 + 25), math.radians(s * 25), 0), 0.016, 0.16 - 0.05 * t)
    # Upper jaw: long teeth hanging from the skull's edge.
    for k in range(10):
        t = k / 9
        cone((s * (0.12 - 0.05 * t), -0.78 - 0.44 * t, 1.53 - 0.08 * t), (0, math.radians(s * 10), 0), 0.015, 0.17 - 0.05 * t)
activate(skull)
for m in mand: m.select_set(True)
bpy.ops.object.join()
head = bpy.context.active_object; head.name = 'head'
displace(head, 'CLOUDS', 0.05, 0.012)
apply_all(head)
# A long tongue hanging out between the mandibles.
c = bpy.data.curves.new('tongue', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = 0.025
sp = c.splines.new('BEZIER'); sp.bezier_points.add(2)
for bp, p in zip(sp.bezier_points, [(0, -0.86, 1.45), (0.03, -1.18, 1.26), (-0.04, -1.2, 0.92)]):
    bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
tongue = bpy.data.objects.new('tongue', c); scene.collection.objects.link(tongue)
c.bevel_depth = 0.03
activate(tongue); bpy.ops.object.convert(target='MESH'); tongue = bpy.context.active_object

# ---- Materials ----
def material(name, build):
    m = bpy.data.materials.new(name); m.use_nodes = True
    nt = m.node_tree; build(nt, nt.nodes['Principled BSDF'])
    return m
def node(nt, kind, **kw):
    n = nt.nodes.new(kind)
    for k, val in kw.items(): setattr(n, k, val)
    return n
def flesh(nt, bsdf):
    L = nt.links
    coord = node(nt, 'ShaderNodeTexCoord')
    # Skin: dead grey-olive, mottled with bruise.
    mott = node(nt, 'ShaderNodeTexNoise'); mott.inputs['Scale'].default_value = 5; mott.inputs['Detail'].default_value = 10; mott.inputs['Roughness'].default_value = 0.6
    L.new(coord.outputs['Object'], mott.inputs['Vector'])
    ramp = node(nt, 'ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    e[0].position = 0.3; e[0].color = (0.035, 0.03, 0.03, 1)
    e[1].position = 0.7; e[1].color = (0.20, 0.19, 0.14, 1)
    mid = e.new(0.5); mid.color = (0.11, 0.07, 0.07, 1)
    L.new(mott.outputs['Fac'], ramp.inputs['Fac'])
    # Veins: thin, branching dark lines from a ridged noise.
    vn = node(nt, 'ShaderNodeTexNoise'); vn.inputs['Scale'].default_value = 9; vn.inputs['Detail'].default_value = 6; vn.inputs['Distortion'].default_value = 0.6
    L.new(coord.outputs['Object'], vn.inputs['Vector'])
    vr = node(nt, 'ShaderNodeValToRGB')
    v0 = vr.color_ramp.elements
    v0[0].position = 0.47; v0[0].color = (0, 0, 0, 1)
    v0[1].position = 0.53; v0[1].color = (0, 0, 0, 1)
    peak = v0.new(0.5); peak.color = (1, 1, 1, 1)
    L.new(vn.outputs['Fac'], vr.inputs['Fac'])
    veins = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    veins.inputs['B'].default_value = (0.06, 0.012, 0.03, 1)
    fv = node(nt, 'ShaderNodeMath', operation='MULTIPLY'); fv.inputs[1].default_value = 0.8
    L.new(vr.outputs['Color'], fv.inputs[0])
    L.new(ramp.outputs['Color'], veins.inputs['A']); L.new(fv.outputs['Value'], veins.inputs['Factor'])
    # Raw flesh and blood where the mask says: the gut wound, the seams of
    # the hump, the mouth and the claws.
    mask = node(nt, 'ShaderNodeVertexColor', layer_name='mask')
    sep = node(nt, 'ShaderNodeSeparateColor')
    L.new(mask.outputs['Color'], sep.inputs['Color'])
    rawn = node(nt, 'ShaderNodeTexNoise'); rawn.inputs['Scale'].default_value = 24; rawn.inputs['Detail'].default_value = 8
    L.new(coord.outputs['Object'], rawn.inputs['Vector'])
    rawc = node(nt, 'ShaderNodeValToRGB')
    r0 = rawc.color_ramp.elements
    r0[0].color = (0.05, 0.004, 0.006, 1); r0[1].color = (0.30, 0.03, 0.03, 1)
    L.new(rawn.outputs['Fac'], rawc.inputs['Fac'])
    torn = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    L.new(veins.outputs['Result'], torn.inputs['A']); L.new(rawc.outputs['Color'], torn.inputs['B'])
    L.new(sep.outputs['Red'], torn.inputs['Factor'])
    # Blood: dried near black, wet dark red, smeared by noise.
    blood = node(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MIX')
    blood.inputs['B'].default_value = (0.09, 0.005, 0.008, 1)
    bn = node(nt, 'ShaderNodeTexNoise'); bn.inputs['Scale'].default_value = 7
    L.new(coord.outputs['Object'], bn.inputs['Vector'])
    bm = node(nt, 'ShaderNodeMath', operation='MULTIPLY')
    L.new(sep.outputs['Green'], bm.inputs[0]); L.new(bn.outputs['Fac'], bm.inputs[1])
    bc = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD', use_clamp=True); bc.inputs[1].default_value = 3.0; bc.inputs[2].default_value = -0.6
    L.new(bm.outputs['Value'], bc.inputs[0])
    L.new(torn.outputs['Result'], blood.inputs['A']); L.new(bc.outputs['Value'], blood.inputs['Factor'])
    L.new(blood.outputs['Result'], bsdf.inputs['Base Color'])
    # Wet where raw or bloody, dull elsewhere.
    wet = node(nt, 'ShaderNodeMath', operation='MAXIMUM')
    L.new(sep.outputs['Red'], wet.inputs[0]); L.new(bc.outputs['Value'], wet.inputs[1])
    rough = node(nt, 'ShaderNodeMath', operation='MULTIPLY_ADD'); rough.inputs[1].default_value = -0.42; rough.inputs[2].default_value = 0.66
    L.new(wet.outputs['Value'], rough.inputs[0]); L.new(rough.outputs['Value'], bsdf.inputs['Roughness'])
    bsdf.inputs['Subsurface Weight'].default_value = 0.05
    bsdf.inputs['Subsurface Radius'].default_value = (0.6, 0.15, 0.1)

def paint_mask(o):
    # Red: raw flesh. Green: blood.
    me = o.data
    attr = me.color_attributes.new('mask', 'FLOAT_COLOR', 'POINT')
    for i, vert in enumerate(me.vertices):
        x, y, z = o.matrix_world @ vert.co
        raw = 0.0
        raw = max(raw, 1.2 - math.hypot(x / 0.2, (z - 1.0) / 0.16) - max(0, y + 0.25) * 6)   # gut wound
        # Ragged splits where the hump has fused onto the shoulders.
        wob = math.sin(y * 23 + z * 17) * 0.04 + math.sin(y * 51 - x * 37) * 0.02
        raw = max(raw, 1 - abs(abs(x) - 0.40 - wob) / 0.035 - abs(z - 1.62) / 0.2 - max(0, abs(y + 0.3) - 0.2) * 5)
        raw = max(0, min(1, raw))
        blood = 0.0
        blood = max(blood, 1 - math.hypot(x / 0.25, (y + 1.0) / 0.35, (z - 1.4) / 0.3))          # mouth and chin
        blood = max(blood, (0.24 - z) / 0.2 if abs(x) > 0.45 and y < -0.75 else 0)               # fingers and claws
        blood = max(blood, 0.8 - math.hypot(x / 0.3, (z - 1.15) / 0.3) - max(0, y + 0.3) * 4)  # down the chest from the mouth
        blood = max(0, min(1, blood))
        attr.data[i].color = (raw, blood, 0, 1)

skinmat = material('flesh', flesh)
bonemat = material('bone', lambda nt, b: (b.inputs['Base Color'].__setattr__('default_value', (0.42, 0.36, 0.25, 1)), b.inputs['Roughness'].__setattr__('default_value', 0.45)))
gummat = material('gum', lambda nt, b: (b.inputs['Base Color'].__setattr__('default_value', (0.16, 0.01, 0.02, 1)), b.inputs['Roughness'].__setattr__('default_value', 0.22)))
for o in (body, head):
    o.data.materials.append(skinmat)
    paint_mask(o)
for o in bones: o.data.materials.append(bonemat)
tongue.data.materials.append(gummat)
mouth.data.materials.append(gummat)
for o in [body, head] + bones + [tongue, mouth]:
    activate(o); bpy.ops.object.shade_smooth()

# ---- Stage, lights, cameras; render three views ----
bpy.ops.mesh.primitive_plane_add(size=30)
ground = bpy.context.active_object
gm = material('ground', lambda nt, b: (b.inputs['Base Color'].__setattr__('default_value', (0.07, 0.07, 0.075, 1)), b.inputs['Roughness'].__setattr__('default_value', 0.8)))
ground.data.materials.append(gm)
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.35, 0.4, 0.48, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.6
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 4; sun.angle = math.radians(4)
so = bpy.data.objects.new('sun', sun); scene.collection.objects.link(so); so.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
scene.render.engine = 'CYCLES'
prefs = bpy.context.preferences.addons['cycles'].preferences
try:
    prefs.compute_device_type = 'CUDA'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    scene.cycles.device = 'GPU'
except Exception as e:
    print('GPU unavailable', e)
scene.cycles.samples = 48; scene.cycles.use_denoising = True
scene.render.resolution_x = 900; scene.render.resolution_y = 900
scene.view_settings.view_transform = 'AgX'
cam = bpy.data.cameras.new('cam'); cam.lens = 50
co = bpy.data.objects.new('cam', cam); scene.collection.objects.link(co); scene.camera = co
target = Vector((0, -0.4, 1.0))
for name, ang, el in (('front', -25, 8), ('side', -95, 5), ('back', 150, 15), ('low', -10, -4)):
    a = math.radians(ang)
    d = 5.2
    co.location = target + Vector((math.sin(a) * d, -math.cos(a) * d, math.tan(math.radians(el)) * d))
    co.rotation_euler = (target - co.location).to_track_quat('-Z', 'Y').to_euler()
    scene.render.filepath = os.path.join(out, name + '.png')
    bpy.ops.render.render(write_still=True)
tris = sum(len(o.data.polygons) for o in [body, head] + bones + [tongue])
print('FACES', tris)
import json
scene['joints'] = json.dumps({n: P[n][0] for n in P})
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out, 'gorger_form.blend'))
