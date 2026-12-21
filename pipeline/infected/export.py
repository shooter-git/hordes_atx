"""python3 export.py <raw dir> <out dir> name...  plain arrays for pack.mjs"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import anatomy as A
from cast import CAST
from sheet import EYE, HAIR_SPAN

raw, out, *names = sys.argv[1:]
os.makedirs(out, exist_ok=True)
index = {}
for name in names:
    g = np.load(f'{raw}/{name}.npz', allow_pickle=False)
    parts = [str(x) for x in g['names']]
    n = len(g['pos'])
    # Both eyes look out of one square at the end of the hair strip.
    uv, part, pos = g['uv'].copy(), g['part'], g['pos']
    if 'hair' in parts:
        uv[part == parts.index('hair'), 0] *= HAIR_SPAN
    m = part == parts.index('eyes')
    e = A.face(CAST[name]['face'])['eye']
    d = np.stack([pos[m, 0] - np.sign(pos[m, 0]) * e, pos[m, 1] - A.EYE_Y], 1)
    uv[m] = np.array(EYE[:2]) + d / 0.0135 * EYE[2]
    w = g['weights']
    top = np.argsort(-w, 1)[:, :4]
    k = np.take_along_axis(w, top, 1)
    k[k < 0.02] = 0
    k = k / k.sum(1, keepdims=True)
    q = np.floor(k * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    top[q == 0] = 0
    g['pos'].astype('<f4').tofile(f'{out}/{name}.pos')
    g['nor'].astype('<f4').tofile(f'{out}/{name}.nor')
    uv.astype('<f4').tofile(f'{out}/{name}.uv')
    top.astype(np.uint8).tofile(f'{out}/{name}.joint')
    q.astype(np.uint8).tofile(f'{out}/{name}.weight')
    g['part'].astype(np.uint8).tofile(f'{out}/{name}.part')
    g['idx'].astype('<u4').tofile(f'{out}/{name}.idx')
    index[name] = dict(vertices=n, indices=int(g['idx'].size), parts=parts, shoulder=CAST[name]['shoulder'], hair=float(g['hair']))
json.dump(index, open(f'{out}/index.json', 'w'))
