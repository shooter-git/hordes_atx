"""Quick clay looks: blender -b --factory-startup -P clay.py -- <out dir> <step mm> form..."""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import kit as K  # noqa: E402
import bpy  # noqa: E402
import numpy as np  # noqa: E402

import flesh as F  # noqa: E402
import preview as P  # noqa: E402

out, mm, *forms = sys.argv[sys.argv.index('--') + 1:]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
P.studio((1100, 1100), 40)
for l in [o for o in bpy.data.objects if o.type == 'LIGHT']:
    l.data.energy *= 9
    l.location *= 3
    l.data.size *= 3
TIGHT = 0.10
for i, form in enumerate(forms):
    t = time.time()
    skin, base, crop, folk, ring = F.loft(form, float(mm) / 1000, TIGHT)
    v, q, tr = skin.mesh()
    head, face, place, size = F.skull(form, 0.0032)
    hv, hq, _ = head.mesh()
    objs = [P.obj('skin', v, q.tolist()), P.obj('head', hv, hq.tolist(), (0.55, 0.47, 0.40))]
    lo = np.array(F.J[form]['jaw']) - 1.1
    g = K.Grid(np.array(F.J[form]['jaw']) - (0.75, 0.55, 1.05), np.array(F.J[form]['jaw']) + (0.75, 0.25, 0.25), 0.004 if form != 'small' else 0.002)
    for s, tooth in F.teeth(form, face, place, size):
        g.add(s, 0.0005 if tooth else 0.003)
    tv, tq, _ = g.mesh()
    objs.append(P.obj('teeth', tv, tq.tolist(), (0.75, 0.68, 0.5), rough=0.3))
    print('BUILT', form, round(time.time() - t, 1), len(v), flush=True)
    h = F.J[form]['height']
    for name, eye in (('front', (0.9, h * 0.52, -h * 2.1)), ('side', (h * 2.1, h * 0.55, -h * 0.25)), ('back', (-h * 1.0, h * 0.75, h * 1.85)), ('quarter', (h * 1.3, h * 0.32, -h * 1.6))):
        P.shoot(f'{out}/{form}-{name}.png', eye, (0, h * 0.47, 0), 62)
    e = np.array(F.J[form]['head'])
    P.shoot(f'{out}/{form}-face.png', e + (0.35 * h / 3, -0.05, -0.62 * h / 2), e + (0, -0.10 * h / 2, 0), 60)
    for o in objs:
        bpy.data.objects.remove(o)
