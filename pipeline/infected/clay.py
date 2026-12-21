import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy
import numpy as np
from sdf import Field, ball
import anatomy as A
import preview as P

out = sys.argv[sys.argv.index('--') + 1]
os.makedirs(out, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
P.studio()
base = dict(shoulder=0.205, muscle=1.0, fat=0.0, female=0, claw=0.8, gaunt=0.5, stare=0.5, gape=0.6, face=0)
kinds = [dict(base), dict(base, face=4, female=1, shoulder=0.182, muscle=0.86, gaunt=0.3), dict(base, face=2, fat=0.8, gaunt=0, muscle=1.12, shoulder=0.215), dict(base, face=3, gaunt=1.0, muscle=0.82, shoulder=0.198)]
for i, b in enumerate(kinds):
    t = time.time()
    x = i * 1.0
    f = A.body_field(b)
    v, q = f.mesh()
    P.obj('body', v + (x, 0, 0), q)
    h, m = A.head_field(b)
    v, q = h.mesh()
    P.obj('head', v + (x, 0, 0), q)
    for s in (1, -1):
        g = Field((-0.02 + s * m['eye'], A.EYE_Y - 0.02, -0.11), (0.02 + s * m['eye'], A.EYE_Y + 0.02, -0.07), 0.001)
        g.add(ball((s * m['eye'], A.EYE_Y - 0.0005, -0.0905), 0.0124), 0)
        v, q = g.mesh()
        P.obj('eye', v + (x, 0, 0), q, (0.8, 0.78, 0.7), rough=0.1)
    g = Field((-0.045, m['lips'] - 0.03, -0.12), (0.045, m['lips'] + 0.03, -0.05), 0.0007)
    for s, up, tooth in A.teeth(m, b['gape'], i):
        g.add(s, 0.0004 if tooth else 0.002)
    v, q = g.mesh()
    P.obj('teeth', v + (x, 0, 0), q, (0.6, 0.5, 0.3), rough=0.3)
    print('BUILT', i, round(time.time() - t, 1))
bpy.context.scene.render.resolution_x = 1800
P.shoot(out + '/bodies.png', (1.5, 1.1, -6.4), (1.5, 0.9, 0), 60)
P.shoot(out + '/back.png', (2.6, 1.3, 6.2), (1.5, 0.9, 0), 60)
bpy.context.scene.render.resolution_x = 900
for i in range(4):
    P.shoot(out + f'/face{i}.png', (i, 1.63, -1.1), (i, 1.61, 0), 110)
    P.shoot(out + f'/three{i}.png', (i + 0.65, 1.66, -0.85), (i, 1.61, -0.02), 110)
P.shoot(out + '/hand.png', (0.95, 1.05, -0.8), (0.60, 0.98, 0), 90)
