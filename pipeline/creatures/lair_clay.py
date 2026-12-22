"""Quick clay renders of a sculpt: blender -b -P lair_clay.py -- drowned out.png [step]"""
import importlib.util
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, '..', 'infected'))
import bpy
import numpy as np

import flesh as F
import preview as P

args = sys.argv[sys.argv.index('--') + 1:]
which, out = args[:2]
STEP = float(args[2]) if len(args) > 2 else 0.006
spec = importlib.util.spec_from_file_location('sculpt', os.path.join(HERE, which, 'sculpt.py'))
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)
bpy.ops.wm.read_factory_settings(use_empty=True)
P.studio(getattr(S, 'FRAME', (760, 1080)), 40)
t = time.time()
TONE = {'skin': (0.50, 0.47, 0.40), 'bone': (0.75, 0.68, 0.5), 'lung': (0.72, 0.42, 0.40), 'weed': (0.10, 0.16, 0.05), 'metal': (0.30, 0.55, 0.12), 'rubber': (0.04, 0.04, 0.045), 'vest': (0.80, 0.22, 0.03), 'web': (0.6, 0.5, 0.42), 'nail': (0.2, 0.16, 0.1), 'lamp': (0.9, 0.9, 0.8), 'flesh': (0.35, 0.08, 0.07), 'core': (0.9, 0.5, 0.1), 'sac': (0.8, 0.55, 0.25), 'cloth': (0.1, 0.14, 0.25), 'hair': (0.05, 0.04, 0.03), 'tooth': (0.6, 0.5, 0.3), 'shell': (0.12, 0.09, 0.05), 'cloth0': (0.16, 0.20, 0.30), 'cloth1': (0.42, 0.40, 0.36), 'cloth2': (0.28, 0.10, 0.09), 'cloth3': (0.12, 0.13, 0.12)}


def show(name, pts, faces, sc=None, color=(0.5, 0.45, 0.4)):
    o = P.obj(name, pts, faces, color, True, 0.45)
    if sc is not None:
        me = o.data
        names, d = sc.nearest(np.asarray(pts, np.float32), 3)
        w = np.exp(-(d - d.min(1, keepdims=True)) / 0.004)
        w /= w.sum(1, keepdims=True)
        c = np.ones((len(pts), 4), np.float32)
        c[:, :3] = w @ np.array([TONE.get(n, (0.5, 0.45, 0.4)) for n in names], np.float32)
        a = me.color_attributes.new('c', 'FLOAT_COLOR', 'POINT')
        a.data.foreach_set('color', c.ravel())
        m = me.materials[0].node_tree
        v = m.nodes.new('ShaderNodeVertexColor')
        v.layer_name = 'c'
        m.links.new(v.outputs[0], m.nodes['Principled BSDF'].inputs['Base Color'])
    return o


if hasattr(S, 'preview'):
    S.preview(show, STEP)
else:
    sc = S.build()
    pts, faces = sc.field(STEP).mesh()
    show('body', pts, faces, sc)
    print('meshed', round(time.time() - t, 1), len(pts), flush=True)
if hasattr(S, 'EYES'):
    sc = S.head()
    show('head', *sc.field(0.0022).mesh(), sc)
    for c in S.EYES.values():
        bpy.ops.mesh.primitive_uv_sphere_add(radius=S.EYE_R, location=(c[0], -c[2], c[1]))
views = getattr(S, 'VIEWS', [((1.2, 1.3, -3.6), (0, 0.98, 0), 55), ((-3.6, 1.3, -0.6), (0, 0.98, 0), 55), ((1.2, 1.7, 3.6), (0, 0.98, 0), 55), ((0.35, 1.62, -1.1), (0, 1.52, 0), 60)])
for i, (eye, at, lens) in enumerate(views):
    P.shoot(f'{out[:-4]}-{i}.png', eye, at, lens)
print('CLAY', round(time.time() - t, 1), flush=True)
