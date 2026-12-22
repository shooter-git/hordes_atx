"""The painted game mesh as Cycles sees it: blender -b -P preview_game.py -- <raw dir> <sheets dir> <name> <out.png>"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'infected'))
import bpy
import numpy as np

import preview as P

raw, sheets, name, out = sys.argv[sys.argv.index('--') + 1:][:4]
spec = importlib.util.spec_from_file_location('sculpt', os.path.join(HERE, name, 'sculpt.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
bpy.ops.wm.read_factory_settings(use_empty=True)
P.studio(getattr(S, 'FRAME', (760, 1080)), 48)
g = np.load(f'{raw}/{name}.npz')
keep = g['part'][g['idx']].max(1)
idx = g['idx'][(keep < 8) | (keep >= 16)]
o = P.obj(name, g['pos'], [tuple(int(i) for i in t) for t in idx], (0.5, 0.5, 0.5), True, 0.5)
me = o.data
uv = me.uv_layers.new(name='uv')
uv.data.foreach_set('uv', g['uv'][idx].reshape(-1, 2).ravel())
m = me.materials[0]
t = m.node_tree
s = t.nodes['Principled BSDF']
c = t.nodes.new('ShaderNodeTexImage')
c.image = bpy.data.images.load(f'{sheets}/{name}-whole_color.png')
c.image.alpha_mode = 'CHANNEL_PACKED'
n = t.nodes.new('ShaderNodeTexImage')
n.image = bpy.data.images.load(f'{sheets}/{name}-whole_normal.png')
n.image.colorspace_settings.name = 'Non-Color'
n.image.alpha_mode = 'CHANNEL_PACKED'
nm = t.nodes.new('ShaderNodeNormalMap')
t.links.new(c.outputs['Color'], s.inputs['Base Color'])
t.links.new(n.outputs['Color'], nm.inputs['Color'])
t.links.new(nm.outputs['Normal'], s.inputs['Normal'])
t.links.new(n.outputs['Alpha'], s.inputs['Roughness'])
for i, (eye, at, lens) in enumerate(S.VIEWS):
    P.shoot(f'{out[:-4]}-{i}.png', eye, at, lens)
