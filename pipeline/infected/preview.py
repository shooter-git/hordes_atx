"""Clay and textured renders to judge the sculpt: preview.py -- <out dir>"""
import sys, os
import bpy
import numpy as np


def obj(name, pts, faces, color=(0.5, 0.45, 0.4), smooth=True, rough=0.6):
    me = bpy.data.meshes.new(name)
    v = np.asarray(pts, np.float64)
    me.from_pydata(np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1).tolist(), [], faces)
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    if smooth:
        me.shade_smooth()
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*color, 1)
    s.inputs['Roughness'].default_value = rough
    me.materials.append(m)
    return o


def studio(res=(900, 1100), samples=48):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'OPTIX'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type != 'CPU'
    sc.cycles.device = 'GPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.view_settings.view_transform = 'AgX'
    w = bpy.data.worlds.new('w')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (0.45, 0.52, 0.62, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = 0.5
    sc.world = w
    for loc, e, size, c in (((-1.8, 2.4, 3.2), 120, 0.8, (1, 0.93, 0.82)), ((2.4, 1.2, 1.6), 25, 1.6, (0.7, 0.82, 1)), ((0.8, -2.4, 2.6), 90, 0.8, (1, 0.9, 0.8))):
        l = bpy.data.lights.new('l', 'AREA')
        l.energy, l.size, l.color = e, size, c
        o = bpy.data.objects.new('l', l)
        o.location = loc
        o.rotation_euler = (np.array((0, 0, 1.2)) - loc and None) if False else look(loc, (0, 0, 1.2))
        sc.collection.objects.link(o)
    cam = bpy.data.cameras.new('c')
    co = bpy.data.objects.new('c', cam)
    sc.collection.objects.link(co)
    sc.camera = co


def look(a, b):
    from mathutils import Vector
    return (Vector(b) - Vector(a)).to_track_quat('-Z', 'Y').to_euler()


def shoot(path, eye, target, lens=60):
    # Game coordinates in, Blender's frame out.
    f = lambda p: (p[0], -p[2], p[1])
    c = bpy.context.scene.camera
    c.data.lens = lens
    c.location = f(eye)
    c.rotation_euler = look(f(eye), f(target))
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
