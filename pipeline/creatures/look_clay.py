"""blender -b --factory-startup -P look_clay.py -- <creature> <sampled dir> <out dir> [view...]   clay renders to judge a sculpt"""
import importlib.util
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import bpy
import numpy as np

import fired
import preview as P

name, raw, out, *views = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(out, exist_ok=True)
spec = importlib.util.spec_from_file_location('form', f'{HERE}/{name}/form.py')
form = importlib.util.module_from_spec(spec)
spec.loader.exec_module(form)
bpy.ops.wm.read_factory_settings(use_empty=True)
P.studio((1000, 1300), 32)
for l in [o for o in bpy.data.objects if o.type == 'LIGHT']:
    l.data.energy *= 4
    l.location *= 1.8
TINT = dict(skin=(0.42, 0.38, 0.34), flaps=(0.5, 0.36, 0.30), trousers=(0.10, 0.12, 0.15), harness=(0.7, 0.2, 0.03), claws=(0.07, 0.06, 0.05), glass=(0.12, 0.3, 0.32), metal=(0.5, 0.5, 0.5), rope=(0.3, 0.27, 0.2), mouth=(0.15, 0.01, 0.01), upper=(0.6, 0.5, 0.3), lower=(0.6, 0.5, 0.3),
            sacs=(0.55, 0.30, 0.26), strings=(0.7, 0.6, 0.45), hollow=(0.20, 0.02, 0.02), shirt=(0.10, 0.10, 0.16), jeans=(0.10, 0.14, 0.22), boot=(0.12, 0.06, 0.03), hair=(0.05, 0.04, 0.03), cable=(0.03, 0.03, 0.03), bands=(0.5, 0.1, 0.3), bone=(0.6, 0.5, 0.35))


def painted(o, colour, rough):
    m = bpy.data.materials.new(o.name)
    m.use_nodes = True
    s = m.node_tree.nodes['Principled BSDF']
    s.inputs['Base Color'].default_value = (*colour, 1)
    s.inputs['Roughness'].default_value = rough
    o.data.materials.append(m)


for k in form.parts():
    f = f'{raw}/{name}-{k}.npz'
    if not os.path.exists(f):
        continue
    o = fired.mesh(k, *fired.surface(f))
    painted(o, TINT.get(k, (0.4, 0.4, 0.4)), {'glass': 0.05, 'metal': 0.25}.get(k, 0.5))
    print('CLAY', k, len(o.data.vertices), flush=True)
for e in form.EYES:
    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=form.EYE_R, location=(float(e[0]), -float(e[2]), float(e[1])))
    o = bpy.context.active_object
    o.data.shade_smooth()
    painted(o, (0.75, 0.76, 0.7), 0.08)
for v in views or form.VIEWS:
    eye, target, lens = form.VIEWS[v]
    P.shoot(f'{out}/{name}-{v}.png', eye, target, lens)
