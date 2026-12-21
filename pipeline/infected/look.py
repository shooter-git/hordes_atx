"""Render finished bodies: look.py -- <raw> <textures> <out dir> name..."""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np

import preview as P

raw, tex, out, *names = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
P.studio((1000, 1500), 40)
DYE = {'top': (0.20, 0.23, 0.26), 'bottom': (0.10, 0.14, 0.22), 'hair': (0.10, 0.07, 0.05), 'collar': (0.20, 0.23, 0.26), 'hivis': (0.75, 0.25, 0.03), 'hardhat': (0.85, 0.55, 0.05)}
for i, name in enumerate(names):
    g = np.load(f'{raw}/{name}.npz')
    pos, idx, uv, part, nor = g['pos'], g['idx'], g['uv'], g['part'], g['nor']
    me = bpy.data.meshes.new(name)
    v = np.stack([pos[:, 0] + i, -pos[:, 2], pos[:, 1]], 1)
    me.from_pydata(v.tolist(), [], idx.tolist())
    me.shade_smooth()
    me.normals_split_custom_set_from_vertices(np.stack([nor[:, 0], -nor[:, 2], nor[:, 1]], 1).tolist())
    layer = me.uv_layers.new(name='uv')
    layer.data.foreach_set('uv', uv[idx.ravel()].ravel())
    c = me.color_attributes.new('dye', 'FLOAT_COLOR', 'POINT')
    col = np.ones((len(pos), 4), np.float32)
    for k, n in enumerate(g['names']):
        col[part == k, :3] = DYE.get(str(n), (1, 1, 1))
    c.data.foreach_set('color', col.ravel())
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    t = m.node_tree
    s = t.nodes['Principled BSDF']
    a, n, d, mul, nm = (t.nodes.new(x) for x in ('ShaderNodeTexImage', 'ShaderNodeTexImage', 'ShaderNodeVertexColor', 'ShaderNodeMix', 'ShaderNodeNormalMap'))
    a.image = bpy.data.images.load(os.path.abspath(f'{tex}/{name}_color.png'))
    a.image.alpha_mode = 'CHANNEL_PACKED'
    n.image = bpy.data.images.load(os.path.abspath(f'{tex}/{name}_normal.png'))
    n.image.colorspace_settings.name = 'Non-Color'
    n.image.alpha_mode = 'CHANNEL_PACKED'
    d.layer_name = 'dye'
    mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
    t.links.new(a.outputs['Alpha'], mul.inputs[0])
    t.links.new(a.outputs['Color'], mul.inputs[6])
    t.links.new(d.outputs['Color'], mul.inputs[7])
    t.links.new(mul.outputs[2], s.inputs['Base Color'])
    t.links.new(n.outputs['Color'], nm.inputs['Color'])
    t.links.new(nm.outputs[0], s.inputs['Normal'])
    t.links.new(n.outputs['Alpha'], s.inputs['Roughness'])
    me.materials.append(m)
r = bpy.context.scene.render
for i, name in enumerate(names):
    r.resolution_x, r.resolution_y = 1000, 1500
    P.shoot(f'{out}/{name}-front.png', (i + 0.5, 1.25, -3.6), (i, 0.90, 0), 62)
    P.shoot(f'{out}/{name}-back.png', (i - 0.9, 1.35, 3.4), (i, 0.90, 0), 62)
    r.resolution_x, r.resolution_y = 1100, 1100
    P.shoot(f'{out}/{name}-face.png', (i + 0.28, 1.62, -1.0), (i, 1.58, -0.02), 85)
