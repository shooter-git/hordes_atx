"""Set people into the Gorger's skin: python3 place.py  (rewrites eaten.py)

Each comes out through him at a turn round his body (degrees, 0 ahead, 90 his
right) and a height, facing straight out, with a roll of their own.
"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import flesh as F  # noqa: E402
import kit as K  # noqa: E402
from forms import J, HOODIE, OFFICE, POLO, RUNNER, SCRUBS, TEE, WORKER  # noqa: E402,F401

# build, clothes, pose, turn, height, depth of the breastbone, roll, sunk, bone
WHO = dict(
    small=[
        ('OFFICE', 'office', 'through', 176, 1.46, 0.025, 6, 0.38, 'spine', 0.90),
    ],
    grown=[
        ('POLO', 'polo', 'claw', 8, 2.70, 0.08, 172, 0.95, 'hump', 1.12),
        ('TEE', 'tee', 'through', 116, 2.52, 0.08, -18, 0.38, 'rider1', 1.12),
        ('WORKER', 'worker', 'push', 238, 2.50, 0.07, 24, 0.38, 'rider2', 1.12),
        ('SCRUBS', 'scrubs', 'claw', 104, 2.06, 0.08, 158, 0.48, 'rider3', 1.10),
        ('HOODIE', 'hoodie', 'through', 178, 2.06, 0.06, -14, 0.40, 'rider4', 1.12),
        ('RUNNER', 'runner', 'push', 262, 1.92, 0.09, -46, 0.50, 'spine', 1.10),
        ('OFFICE', 'hoodie', 'push', 172, 2.74, 0.08, 96, 0.43, 'hump', 1.12),
        ('SCRUBS', 'worker', 'through', 314, 2.56, 0.09, -30, 0.48, 'hump', 1.08),
        ('OFFICE', 'office', 'rise', 14, 1.46, F.PRESS, -8, 0.35, 'crop2', 1.05),
    ],
    huge=[
        ('POLO', 'polo', 'claw', 6, 3.80, 0.09, 170, 0.95, 'hump', 1.30),
        ('TEE', 'tee', 'through', 112, 3.62, 0.09, -20, 0.36, 'rider1', 1.30),
        ('WORKER', 'worker', 'push', 240, 3.52, 0.08, 22, 0.36, 'rider2', 1.30),
        ('SCRUBS', 'scrubs', 'claw', 98, 2.80, 0.09, 160, 0.43, 'rider3', 1.28),
        ('HOODIE', 'hoodie', 'through', 186, 2.80, 0.07, 12, 0.38, 'rider4', 1.30),
        ('OFFICE', 'office', 'push', 168, 3.66, 0.08, -16, 0.43, 'hump', 1.28),
        ('RUNNER', 'runner', 'through', 62, 3.26, 0.10, 28, 0.43, 'hump', 1.25),
        ('SCRUBS', 'worker', 'claw', 300, 3.28, 0.10, -34, 0.46, 'hump', 1.25),
        ('WORKER', 'polo', 'through', 138, 2.46, 0.09, 74, 0.50, 'spine', 1.28),
        ('TEE', 'hoodie', 'push', 262, 2.72, 0.09, -150, 0.48, 'spine', 1.28),
        ('HOODIE', 'tee', 'claw', 30, 3.96, 0.10, 118, 0.43, 'hump', 1.25),
        ('RUNNER', 'polo', 'push', 330, 3.90, 0.10, -128, 0.43, 'hump', 1.25),
        ('POLO', 'scrubs', 'through', 210, 4.02, 0.10, 150, 0.43, 'hump', 1.25),
        ('OFFICE', 'worker', 'claw', 148, 3.06, 0.09, -60, 0.43, 'rider3', 1.25),
        ('OFFICE', 'office', 'rise', 16, 1.84, F.PRESS, -10, 0.35, 'crop2', 1.45),
        ('RUNNER', 'runner', 'sink', -58, 1.62, F.PRESS, 26, 0.40, 'crop2', 1.40),
        ('TEE', 'scrubs', 'sink', 34, 1.14, F.PRESS, -72, 0.40, 'crop3', 1.35),
    ],
)
lines = []
for form, who in WHO.items():
    lines.append(f"    {form}=[")
    step = 0.02 if form == 'small' else 0.03
    lo, hi = {'small': ((-0.5, 0.8, -0.6), (0.5, 2.1, 0.5)), 'grown': ((-1.1, 0.8, -1.6), (1.1, 3.4, 1.3)), 'huge': ((-1.7, 0.6, -2.4), (1.7, 4.8, 2.2))}[form]
    body, bag = K.Grid(lo, hi, step), K.Grid(lo, hi, step)
    # The trunk alone: nobody comes out of an arm.
    far = {'small': 0.2, 'grown': 0.62, 'huge': 0.95}[form]
    for shape, k in F.frame_shapes(form):
        if abs((shape[0][0] + shape[1][0]) / 2) < far * 0.55:
            body.add(shape, k)
    for shape, k in F.crop_shapes(form)[1]:
        bag.add(shape, k)
    trunk = np.array([J[form][k] for k in ('hips', 'spine', 'chest', 'hump')], float)
    sack = np.array([J[form][k] for k in ('crop3', 'crop2', 'crop1')], float) + (0, 0, 0.1)
    for name, clothes, pose, turn, y, depth, roll, sunk, bone, size in who:
        field, axis = (bag, sack) if bone.startswith('crop') else (body, trunk)
        c = np.array([0, y, np.interp(y, axis[:, 1], axis[:, 2])])
        a = np.radians(turn)
        out = np.array([np.sin(a), 0, -np.cos(a)])
        t = np.arange(0, 3, step / 2)
        d = field.at((c + t[:, None] * out).astype(np.float32), 9.0)
        skin = t[np.nonzero(d < 0)[0].max()]
        p = c + out * skin
        e = 0.06
        n = np.array([float(field.at((p + v).astype(np.float32)[None], 9.0)[0] - field.at((p - v).astype(np.float32)[None], 9.0)[0]) for v in np.eye(3) * e])
        n = n / np.linalg.norm(n) if np.abs(n).max() < 4 else out
        n = n * (1, 0 if bone.startswith('crop') else 0.6, 1)
        n /= np.linalg.norm(n)
        up = np.array([0, 1.0, 0]) - n * n[1]
        up /= np.linalg.norm(up)
        r = np.radians(roll)
        up = up * np.cos(r) + np.cross(n, up) * np.sin(r)
        at = p - n * depth
        nice = lambda v: '(' + ', '.join(f'{x:.3f}' for x in v) + ')'
        lines.append(f"        (dict({name}, size={size}), '{clothes}', '{pose}', {nice(n)}, {nice(up)}, {nice(at)}, {sunk}, '{bone}'),")
    lines.append('    ],')
open(os.path.join(K.HERE, 'eaten.py'), 'w').write('"""Written by place.py: whom each body has eaten, and where they come through."""\nfrom forms import HOODIE, OFFICE, POLO, RUNNER, SCRUBS, TEE, WORKER\n\nEATEN = dict(\n' + '\n'.join(lines) + '\n)\n')
print('\n'.join(lines))
