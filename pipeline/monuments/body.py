"""A person who can be posed to the fingertips, from the MakeHuman base body (CC0).

The shapes, clothes and frame are those of pipeline/survivors/human.py: metres,
x right, y up, the face toward -z, the left hand at -x. Here the hands and
fingers have joints of their own, children have children's bodies, and arms and
legs are put where they should end.
"""
import json
import os
import sys
from functools import lru_cache

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'survivors'))
import human as H

FINGERS = [f'finger{a}-{b}' for a in range(1, 6) for b in range(1, 4)]
BONES = ['pelvis', 'belly', 'chest', 'neck', 'head'] + [b + s for s in 'LR' for b in ['collar', 'arm', 'fore', 'turn', 'hand', *FINGERS, 'thigh', 'shin', 'foot', 'toe']]
AT = {b: i for i, b in enumerate(BONES)}
STEM = {'root': 'pelvis', 'pelvis': 'pelvis', 'spine05': 'pelvis', 'spine04': 'belly', 'spine03': 'belly', 'spine02': 'chest', 'spine01': 'chest', 'breast': 'chest', 'neck01': 'chest', 'neck02': 'neck',
        'neck03': 'neck', 'clavicle': 'collar', 'shoulder01': 'collar', 'upperarm01': 'arm', 'upperarm02': 'arm', 'lowerarm01': 'fore', 'lowerarm02': 'turn', 'wrist': 'hand', 'upperleg01': 'thigh',
        'upperleg02': 'thigh', 'lowerleg01': 'shin', 'lowerleg02': 'shin', 'foot': 'foot'}
unit = lambda a: np.asarray(a, float) / (np.linalg.norm(a) + 1e-12)


def bone_of(name):
    side = name[-1] if name[-2:] in ('.L', '.R') else ''
    stem = name[:-2] if side else name
    if stem in FINGERS:
        return stem + side
    b = STEM.get(stem) or ('hand' if stem.startswith('metacarpal') else 'toe' if stem.startswith('toe') else 'head')
    return b + side if b + side in AT else b


@lru_cache(None)
def weights():
    w = np.zeros((len(H.base()['v']), len(BONES)))
    for name, rows in json.load(open(f'{H.DATA}/rigs/default_weights.mhw'))['weights'].items():
        rows = np.array(rows)
        w[rows[:, 0].astype(int), AT[bone_of(name)]] += rows[:, 1]
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)


@lru_cache(None)
def closed():
    """The base body's triangles with its lips and eyelids shut: the lining of the mouth and the sockets
    are patches of their own in the texture's layout, and each gives way to a lid across its edge."""
    b = H.base()
    up = {}

    def root(a):
        while up.setdefault(a, a) != a:
            up[a] = up[up[a]]
            a = up[a]
        return a
    body = [(f, u) for f, u, o in zip(b['faces'], b['uvs'], b['owner']) if o == 'body']
    for _, u in body:
        for q in u[1:]:
            up[root(u[0])] = root(q)
    patches = {}
    for f, u in body:
        patches.setdefault(root(u[0]), []).append(f)
    out = []
    for fs in patches.values():
        y = b['v'][np.unique(np.concatenate(fs)), 1]
        if y.min() < 6.2 or len(fs) > 500:
            out += [(f[0], f[i], f[i + 1]) for f in fs for i in range(1, len(f) - 1)]
            continue
        # Its edges, each walked the way the patch's own faces do, meet in one middle point.
        edge = {}
        for f in fs:
            for i in range(len(f)):
                a, c = f[i], f[(i + 1) % len(f)]
                if edge.pop((c, a), None) is None:
                    edge[a, c] = True
        rim = np.unique(list(edge))
        mid = rim[np.argmin(np.linalg.norm(b['v'][rim] - b['v'][rim].mean(0), axis=1))]
        out += [(a, c, mid) for a, c in edge if mid not in (a, c)]
    return np.array(out)


def shape(p):
    """Like human.shape, with childhood too: 1 to 12 years is baby to child, on to 25 is child to grown."""
    if p['age'] >= 25:
        return H.shape(p)
    v = H.base()['v'].copy()
    a = p['age']
    ages = {'baby': (12 - a) / 11, 'child': (a - 1) / 11} if a < 12 else {'child': (25 - a) / 13, 'young': (a - 12) / 13}

    def add(path, w):
        i, d = H.target(path)
        v[i] += d * w
    for s, k in (('male', 1 - p['female']), ('female', p['female'])):
        for y, b in ages.items():
            if k * b < 1e-6:
                continue
            for r, c in p['race'].items():
                add(f'macrodetails/{r}-{s}-{y}', k * b * c)
            for m, c in H.blend('minmuscle', 'averagemuscle', 'maxmuscle', p['muscle']).items():
                for w, d in H.blend('minweight', 'averageweight', 'maxweight', p['weight']).items():
                    add(f'macrodetails/universal-{s}-{y}-{m}-{w}', k * b * c * d)
    return v


def frame(along, pole):
    """Axes with the first along a limb and the second as near the pole as it can be."""
    x = unit(along)
    y = np.asarray(pole, float) - x * (x @ np.asarray(pole, float))
    if np.linalg.norm(y) < 1e-4:
        y = np.cross(x, (0, 1, 0) if abs(x[1]) < 0.9 else (1, 0, 0))
    y = unit(y)
    return np.stack([x, y, np.cross(x, y)], 1)


def spin(axis, a):
    x, y, z = unit(axis)
    c, s = np.cos(a), np.sin(a)
    k = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]])
    return np.eye(3) * c + s * k + (1 - c) * np.outer((x, y, z), (x, y, z))


def tilt(lean=0, turn=0, side=0):
    """Degrees: lean bends forward, turn looks to the right, side drops the right shoulder."""
    a, b, c = np.radians((lean, turn, side))
    return spin((0, 1, 0), -b) @ spin((1, 0, 0), -a) @ spin((0, 0, 1), -c)


class Person:
    def __init__(self, tall=1.8, female=0, age=35, muscle=0.6, weight=0.5, race=None, wear=(), detail=None):
        p = dict(tall=tall, female=female, age=age, muscle=muscle, weight=weight, race=race or {'caucasian': 1.0}, detail=detail or {})
        v = shape(p)
        g = H.base()['groups']
        low = v[g['body'], 1].min()
        self.v = H.turned(v, tall / (v[g['body'], 1].max() - low), low)
        self.tall, self.wear = tall, list(wear)
        at = lambda n: H.joint(self.v, n)
        self.j = {'pelvis': (at('l-upper-leg') + at('r-upper-leg')) / 2, 'belly': at('spine-3'), 'chest': at('spine-2'), 'neck': at('neck'), 'head': at('head')}
        for s, k in (('L', 'l-'), ('R', 'r-')):
            for b, n in (('collar', 'clavicle'), ('arm', 'shoulder'), ('fore', 'elbow'), ('hand', 'hand'), ('thigh', 'upper-leg'), ('shin', 'knee'), ('foot', 'ankle'), ('toe', 'foot-1')):
                self.j[b + s] = at(k + n)
            self.j['turn' + s] = (self.j['fore' + s] + self.j['hand' + s]) / 2
            for a in range(1, 6):
                for b in range(1, 5):
                    self.j[f'finger{a}-{b}{s}'] = at(f'{k}finger-{a}-{b}')

    def pose(self, pelvis=None, hips=(0, 0, 0), belly=(0, 0, 0), chest=(0, 0, 0), neck=(0, 0, 0), head=(0, 0, 0), handL=None, handR=None, footL=None, footR=None):
        """Puts the body into a pose, and says where its joints came to.

        pelvis: where the middle of the hips goes (standing height left to the feet when None).
        hips, belly, chest, neck, head: degrees (lean, turn, side), each on top of the one below.
        hand*: dict(at, elbow=pole, along=direction of the fingers, palm=direction it faces, curl=0..1).
        foot*: dict(at=ankle, knee=pole, turn=degrees outward, pitch=degrees toes down).
        """
        j, R, P = self.j, {}, {}

        def put(b, parent, r):
            R[b] = R[parent] @ r if parent else r
            P[b] = P[parent] + R[parent] @ (j[b] - j[parent]) if parent else np.array(pelvis if pelvis is not None else j['pelvis'], float)
        put('pelvis', None, tilt(*hips))
        put('belly', 'pelvis', tilt(*belly))
        put('chest', 'belly', tilt(*chest))
        put('neck', 'chest', tilt(*neck))
        put('head', 'neck', tilt(*head))

        def limb(root, a, b, end, to, rest, pole):
            """Two bones from where root is to a point; bends toward the pole."""
            l, m = np.linalg.norm(j[b] - j[a]), np.linalg.norm(j[end] - j[b])
            d = np.asarray(to, float) - P[a]
            n = min(np.linalg.norm(d), (l + m) * 0.9995)
            d = unit(d)
            c = (l * l + n * n - m * m) / (2 * l * n)
            side = frame(d, pole)[:, 1]
            P[b] = P[a] + d * l * c + side * l * np.sqrt(max(0, 1 - c * c))
            P[end] = P[a] + d * n
            for x, y in ((a, b), (b, end)):
                R[x] = frame(P[y] - P[x], pole) @ frame(j[y] - j[x], rest).T
        for s, k in (('L', -1), ('R', 1)):
            h = dict(elbow=(k * 0.35, -0.3, 1), curl=0.35, lift=0)
            h.update((handL if s == 'L' else handR) or {})
            put('collar' + s, 'chest', spin((0, 0, 1), np.radians(k * h['lift'])))
            P['arm' + s] = P['collar' + s] + R['collar' + s] @ (j['arm' + s] - j['collar' + s])
            to = h.get('at')
            if to is None:
                to = P['arm' + s] + R['chest'] @ np.array((k * 0.12, -0.98, -0.06)) * np.linalg.norm(j['fore' + s] - j['arm' + s]) * 1.88
            limb('collar' + s, 'arm' + s, 'fore' + s, 'hand' + s, to, (0, 0, 1), h['elbow'])
            # The rest hand: its fingers' way and the way its palm faces.
            knuckles = j[f'finger3-1{s}'] - j['hand' + s]
            across = j[f'finger2-1{s}'] - j[f'finger5-1{s}']
            palm = unit(np.cross(knuckles, across)) * k
            along = np.asarray(h['along'], float) if 'along' in h else R['fore' + s] @ knuckles
            R['hand' + s] = frame(along, h['palm'] if 'palm' in h else R['fore' + s] @ palm) @ frame(knuckles, palm).T
            # Half of a wrist's twist is in the forearm.
            d = unit(P['hand' + s] - P['fore' + s])
            a, b = R['fore' + s] @ palm, R['hand' + s] @ palm
            a, b = a - d * (a @ d), b - d * (b @ d)
            t = np.arctan2(np.cross(a, b) @ d, a @ b) if np.linalg.norm(b) > 0.2 else 0
            R['turn' + s] = spin(d, t * 0.55) @ R['fore' + s]
            P['turn' + s] = (P['fore' + s] + P['hand' + s]) / 2
            for f in range(1, 6):
                last = 'hand' + s
                for q in range(1, 4):
                    b = f'finger{f}-{q}{s}'
                    P[b] = P[last] + R[last] @ (j[b] - j[last])
                    way = j[f'finger{f}-{q + 1}{s}'] - j[b]
                    hinge = np.cross(way, palm)
                    c = np.radians((28 if f == 1 else 82) * h['curl'] * (0.75 if q == 1 else 1.1))
                    R[b] = R[last] @ spin(hinge, c)
                    last = b
            f = dict(knee=(k * 0.12, 0, -1), turn=8, pitch=0)
            f.update((footL if s == 'L' else footR) or {})
            P['thigh' + s] = P['pelvis'] + R['pelvis'] @ (j['thigh' + s] - j['pelvis'])
            limb('pelvis', 'thigh' + s, 'shin' + s, 'foot' + s, f.get('at', j['foot' + s]), (0, 0, -1), f['knee'])
            R['foot' + s] = tilt(0, k * f['turn']) @ tilt(f['pitch'])
            if 'ride' in f:
                R['foot' + s] = f['ride']
            P['toe' + s] = P['foot' + s] + R['foot' + s] @ (j['toe' + s] - j['foot' + s])
            R['toe' + s] = R['foot' + s] @ tilt(-f.get('toes', 0))
        self.R, self.P = np.stack([R[b] for b in BONES]), np.stack([P[b] for b in BONES])
        self.rest = np.stack([j[b] for b in BONES])
        return {b: P[b] for b in BONES}

    def skin(self, v, w):
        out = np.zeros_like(v)
        for b in np.flatnonzero(w.sum(0) > 1e-6):
            out += w[:, b, None] * ((v - self.rest[b]) @ self.R[b].T + self.P[b])
        return out

    def body(self):
        """The posed skin as points and triangles, closed."""
        return self.skin(self.v, weights()), closed()

    def eyes(self):
        """Centres of the eyeballs and their size."""
        g, h, at = H.base()['groups'], AT['head'], lambda q: self.P[h] + self.R[h] @ (q - self.rest[h])
        out = []
        for k in 'lr':
            p = self.v[g[f'helper-{k}-eye']]
            out.append((at(p.mean(0)), np.ptp(p[:, 1]) / 2 * 1.02))
        return out

    def garment(self, path):
        g = H.garment(path)
        size = [abs(self.v[a, k] - self.v[b, k]) / c if k in g['scales'] else 0.1 for k in range(3) for a, b, c in [g['scales'].get(k, (0, 0, 1))]]
        at = np.einsum('ij,ijk->ik', g['part'], self.v[g['index']]) + g['off'] * np.array(size) * (-1, 1, -1)
        w = np.maximum(np.einsum('ij,ijk->ik', g['part'], weights()[g['index']]), 0)
        w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
        t = [(f[0], f[i], f[i + 1]) for f in g['faces'] for i in range(1, len(f) - 1)]
        return self.skin(at, w), np.array(t)

    def point(self, bone, offset):
        """Where a point stands that hangs on a bone, offset in the rest frame."""
        b = AT[bone]
        return self.P[b] + self.R[b] @ np.asarray(offset, float)
