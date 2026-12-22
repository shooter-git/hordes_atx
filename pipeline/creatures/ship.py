"""Write one form of a creature as plain arrays for pack.mjs.

    from ship import ship
    ship('out/arrays', 'gorger', 'small', pos, nor, uv, weights, part, region, idx,
         bones=[('hips', None, (0, 1.0, 0)), ('spine', 'hips', (0, 0.2, 0)), ...], pores=9)

pos, nor   (n, 3) metres and unit vectors in the game's frame: x right, y up, the face toward -z
uv         (n, 2) with v up, as Blender has it; vertices already split at the seams
weights    (n, bones); the four largest are kept
part       (n,) 0-7 can be torn off; 8-15 show only once part-8 is gone; 16 and up always show (17 cut out by the colour sheet's alpha, 18 lit)
region     (n,) 0-7: which of the creature's wounds opens this skin
bones      name, parent's name and offset from the parent, all resting unturned
pores      repeats of the skin detail tile across the sheet
"""
import json
import os

import numpy as np


def ship(out, creature, form, pos, nor, uv, weights, part, region, idx, bones, pores=9.0):
    os.makedirs(out, exist_ok=True)
    names = [b[0] for b in bones]
    assert weights.shape == (len(pos), len(bones)), 'a column of weights for each bone'
    assert len(set(names)) == len(names) and len(names) < 256
    top = np.argsort(-weights, 1)[:, :4]
    k = np.take_along_axis(weights, top, 1)
    k[k < 0.02] = 0
    k = k / np.maximum(k.sum(1, keepdims=True), 1e-9)
    q = np.floor(k * 255 + 0.5).astype(int)
    q[:, 0] += 255 - q.sum(1)
    top = np.where(q == 0, 0, top)
    stem = f'{out}/{creature}-{form}'
    np.asarray(pos, '<f4').tofile(stem + '.pos')
    np.asarray(nor, '<f4').tofile(stem + '.nor')
    np.asarray(uv, '<f4').tofile(stem + '.uv')
    top.astype(np.uint8).tofile(stem + '.joint')
    q.astype(np.uint8).tofile(stem + '.weight')
    np.stack([part, region], 1).astype(np.uint8).tofile(stem + '.part')
    np.asarray(idx, '<u4').tofile(stem + '.idx')
    head = dict(
        vertices=len(pos),
        height=float(pos[:, 1].max()),
        pores=float(pores),
        bones=[dict(name=n, parent=-1 if p is None else names.index(p), at=[round(float(x), 5) for x in a]) for n, p, a in bones],
    )
    json.dump(head, open(stem + '.json', 'w'))
