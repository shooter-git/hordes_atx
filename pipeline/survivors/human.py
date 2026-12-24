"""Six people from the MakeHuman base body (CC0), in the game's frame.

The base mesh and its shape targets come from a checkout of
github.com/makehumancommunity/makehuman (makehuman/data, CC0 1.0; ASSETS.md).
Points are metres: x right, y up, the face toward -z. MakeHuman's left hand is
at +x with the face toward +z; turned about y, left comes to -x as in the game.
"""
import os
from functools import lru_cache

import numpy as np

DATA = os.environ['HUMAN']


@lru_cache(None)
def base():
    v, vt, groups, faces, uvs = [], [], {}, [], []
    name = ''
    owner = []
    for line in open(f'{DATA}/3dobjs/base.obj'):
        t = line.split()
        if not t:
            continue
        if t[0] == 'v':
            v.append([float(x) for x in t[1:4]])
        elif t[0] == 'vt':
            vt.append([float(x) for x in t[1:3]])
        elif t[0] == 'g':
            name = t[1]
        elif t[0] == 'f':
            c = [p.split('/') for p in t[1:]]
            faces.append([int(p[0]) - 1 for p in c])
            uvs.append([int(p[1]) - 1 for p in c])
            owner.append(name)
            groups.setdefault(name, set()).update(faces[-1])
    return dict(v=np.array(v), vt=np.array(vt), faces=faces, uvs=uvs, owner=owner, groups={k: np.array(sorted(s)) for k, s in groups.items()})


@lru_cache(None)
def target(path):
    rows = [line.split() for line in open(f'{DATA}/targets/{path}.target') if line.strip() and line[0] != '#']
    a = np.array(rows, float).reshape(-1, 4)
    return a[:, 0].astype(int), a[:, 1:4]


def blend(low, mid, high, x):
    """Three weights for a slider from 0 to 1 with its middle at a half."""
    return {k: w for k, w in ((low, max(0, 1 - 2 * x)), (mid, 1 - abs(2 * x - 1)), (high, max(0, 2 * x - 1))) if w > 1e-6}


def shape(p):
    """All the base mesh's points for one person, in decimetres, MakeHuman's own way round."""
    v = base()['v'].copy()

    def add(path, w):
        if abs(w) > 1e-6:
            i, d = target(path)
            v[i] += d * w
    sex = {k: w for k, w in (('male', 1 - p['female']), ('female', p['female'])) if w}
    # 25 is young, 90 is old.
    old = min(1, max(0, (p['age'] - 25) / 65))
    age = {k: w for k, w in (('young', 1 - old), ('old', old)) if w}
    muscle = blend('minmuscle', 'averagemuscle', 'maxmuscle', p['muscle'])
    weight = blend('minweight', 'averageweight', 'maxweight', p['weight'])
    for s, a in sex.items():
        for y, b in age.items():
            for r, c in p['race'].items():
                add(f'macrodetails/{r}-{s}-{y}', a * b * c)
            for m, c in muscle.items():
                for w, d in weight.items():
                    k = a * b * c * d
                    add(f'macrodetails/universal-{s}-{y}-{m}-{w}', k)
                    h = p.get('height', 0.5) * 2 - 1
                    add(f'macrodetails/height/{s}-{y}-{m}-{w}-{"max" if h > 0 else "min"}height', k * abs(h))
                    q = p.get('proportion', 0.7) * 2 - 1
                    add(f'macrodetails/proportions/{s}-{y}-{m}-{w}-{"ideal" if q > 0 else "uncommon"}proportions', k * abs(q))
                    if s == 'female':
                        cup = p.get('cup', 0.4) * 2 - 1
                        add(f'breast/female-{y}-{m}-{w}-{"max" if cup > 0 else "min"}cup-averagefirmness', k * abs(cup))
    for path, w in p.get('detail', {}).items():
        if isinstance(w, tuple) or not os.path.exists(f'{DATA}/targets/{path}.target'):
            raise KeyError(path)
        add(path, w)
    return v


def joint(v, name):
    return v[base()['groups']['joint-' + name]].mean(0)


def turned(v, scale, ground):
    out = np.stack([-v[..., 0], v[..., 1] - ground, -v[..., 2]], -1) * scale
    return out


# ---- The game's bones ----
# The first thirteen are the ones src/horde.ts has always had, in its order.
BONES = ['pelvis', 'chest', 'head', 'armL', 'foreL', 'thighL', 'shinL', 'armR', 'foreR', 'thighR', 'shinR', 'footL', 'footR',
         'jaw', 'belly', 'neck', 'collarL', 'collarR', 'toeL', 'toeR', 'eyeL', 'eyeR', 'lidL', 'lidR']
PARENT = dict(chest='belly', head='neck', armL='collarL', foreL='armL', thighL='pelvis', shinL='thighL', armR='collarR', foreR='armR', thighR='pelvis', shinR='thighR',
              footL='shinL', footR='shinR', jaw='head', belly='pelvis', neck='chest', collarL='chest', collarR='chest', toeL='footL', toeR='footR', eyeL='head', eyeR='head', lidL='head', lidR='head')
# Which of MakeHuman's bones go with each.
RIG = {'root': 'pelvis', 'pelvis': 'pelvis', 'spine05': 'pelvis', 'spine04': 'belly', 'spine03': 'belly', 'spine02': 'chest', 'spine01': 'chest', 'breast': 'chest',
       'neck01': 'chest', 'neck02': 'neck', 'neck03': 'neck', 'clavicle': 'collar', 'shoulder01': 'collar', 'upperarm01': 'arm', 'upperarm02': 'arm', 'lowerarm01': 'fore', 'lowerarm02': 'fore',
       'upperleg01': 'thigh', 'upperleg02': 'thigh', 'lowerleg01': 'shin', 'lowerleg02': 'shin', 'foot': 'foot', 'jaw': 'jaw', 'oris': 'jaw', 'eye': 'eye', 'orbicularis': 'head'}


def bone_of(name):
    side = name[-1] if name[-2:] in ('.L', '.R') else ''
    stem = name[:-2] if side else name
    for k in (stem, stem.rstrip('0123456789-')):
        if k in RIG:
            b = RIG[k]
            break
    else:
        # The lower lip and the tongue go with the jaw, fingers and toes with their ends.
        b = 'jaw' if stem.startswith(('tongue', 'special04')) else 'toe' if stem.startswith('toe') else 'fore' if stem.startswith(('finger', 'metacarpal', 'wrist')) else 'head'
    if stem in ('oris05', 'oris06', 'oris07', 'oris01', 'oris02', 'oris03', 'oris04', 'risorius03', 'risorius02', 'levator05', 'levator06', 'levator02'):
        b = 'jaw' if stem in ('oris01', 'oris02', 'oris07', 'oris06') else 'head'
    return b + side if b + side in BONES else b


@lru_cache(None)
def weights():
    """(points, bones), from MakeHuman's own weights, and the lids from its blink."""
    import json
    w = np.zeros((len(base()['v']), len(BONES)))
    for name, rows in json.load(open(f'{DATA}/rigs/default_weights.mhw'))['weights'].items():
        k = BONES.index(bone_of(name))
        for i, x in rows:
            w[int(i), k] += x
    for s, word in (('L', 'left'), ('R', 'right')):
        i, d = target(f'expression/units/caucasian/eye-{word}-closure')
        # Down is shut: only the upper lid.
        go = np.clip(-d[:, 1] / np.max(-d[:, 1]), 0, 1)
        w[i, BONES.index('head')] -= go * w[i, BONES.index('head')]
        w[i, BONES.index('lid' + s)] += go
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


def joints(v):
    """Where each bone turns, for a body that already stands in the game's frame."""
    at = lambda n: joint(v, n)
    out = {'pelvis': (at('l-upper-leg') + at('r-upper-leg')) / 2, 'belly': at('spine-3'), 'chest': at('spine-2'), 'neck': at('neck'), 'head': at('head'), 'jaw': at('jaw') * (0, 1, 0) + at('head') * (0, 0, 1)}
    for s, k in (('L', 'l-'), ('R', 'r-')):
        for b, n in (('collar', 'clavicle'), ('arm', 'shoulder'), ('fore', 'elbow'), ('hand', 'hand'), ('thigh', 'upper-leg'), ('shin', 'knee'), ('foot', 'ankle'), ('toe', 'foot-1'), ('eye', 'eye')):
            out[b + s] = at(k + n)
        # The ball itself, not the joint of the bone behind it.
        out['eye' + s] = v[base()['groups'][f'helper-{k}eye']].mean(0)
        out['lid' + s] = out['eye' + s]
    return out


def person(p):
    v = shape(p)
    ground = v[base()['groups']['body'], 1].min()
    tall = v[base()['groups']['body'], 1].max() - ground
    return turned(v, p['tall'] / tall, ground)


# ---- Clothes ----
def garment(path):
    """An .mhclo and its .obj: points bound to three of the body's, and the faces with their own sheet."""
    d = os.path.dirname(path)
    rows, scales, obj, gone, mode = [], {}, None, set(), ''
    for line in open(path, encoding='utf8'):
        t = line.split()
        if not t or t[0].startswith('#'):
            continue
        if t[0] in ('x_scale', 'y_scale', 'z_scale'):
            scales['xyz'.index(t[0][0])] = (int(t[1]), int(t[2]), float(t[3]))
        elif t[0] == 'obj_file':
            obj = t[1]
        elif t[0] in ('verts', 'delete_verts', 'weights'):
            mode = t[0]
        elif mode == 'verts' and t[0].lstrip('-').isdigit():
            rows.append([int(t[0])] * 3 + [1, 0, 0, 0, 0, 0] if len(t) == 1 else [int(x) for x in t[:3]] + [float(x) for x in t[3:9]])
        elif mode == 'delete_verts' and t[0].isdigit():
            t = [int(x) if x.isdigit() else x for x in t]
            for i, x in enumerate(t):
                if x == '-':
                    gone.update(range(t[i - 1], t[i + 1] + 1))
                else:
                    gone.add(x)
    rows = np.array(rows, float)
    vt, faces, uvs = [], [], []
    for line in open(f'{d}/{obj}', encoding='utf8'):
        t = line.split()
        if t and t[0] == 'vt':
            vt.append([float(x) for x in t[1:3]])
        elif t and t[0] == 'f':
            c = [q.split('/') for q in t[1:]]
            faces.append([int(q[0]) - 1 for q in c])
            uvs.append([int(q[1]) - 1 for q in c])
    return dict(index=rows[:, :3].astype(int), part=rows[:, 3:6], off=rows[:, 6:9], scales=scales, vt=np.array(vt), faces=faces, uvs=uvs, gone=np.array(sorted(gone), int), dir=d)


def worn(g, v):
    """The garment's points on this body, and their weights."""
    size = [abs(v[a, k] - v[b, k]) / c if k in g['scales'] else 0.1 for k in range(3) for a, b, c in [g['scales'].get(k, (0, 0, 1))]]
    off = g['off'] * np.array(size) * (-1, 1, -1)
    at = np.einsum('ij,ijk->ik', g['part'], v[g['index']]) + off
    w = np.einsum('ij,ijk->ik', g['part'], weights()[g['index']])
    w = np.maximum(w, 0)
    return at, w / np.maximum(w.sum(1, keepdims=True), 1e-9)


if __name__ == '__main__':
    import people
    for k, p in enumerate(people.SIX):
        v = person(p)
        j = joints(v)
        leg = np.linalg.norm(j['thighR'] - j['shinR']) + np.linalg.norm(j['shinR'] - j['footR'])
        arm = np.linalg.norm(j['armR'] - j['foreR']) + np.linalg.norm(j['foreR'] - j['handR'])
        print(k, 'leg %.3f arm %.3f shoulder %.3f eye %s' % (leg, arm, j['armR'][0], np.round(j['eyeR'], 3)))
    w = weights()
    body = base()['groups']['body']
    print('unweighted', (w[body].sum(1) < 0.5).sum(), dict(zip(BONES, np.round(w[body].sum(0)).astype(int))))
