"""Shape, dress, equip and weight the six who are alive.

blender -b --factory-startup -P pipeline/survivors/build.py -- <out dir>

Bodies, clothes and hair are MakeHuman's (CC0; human.py, ASSETS.md); the pack,
its straps, the plate carrier and the hats are made here. Writes pieces.npz: every
piece of every person with its weights, contact shading and the sheet it is drawn
on, for sheets.py. All points are in the game's frame, metres.
"""
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, '..', 'infected')]
import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import human as H
from noise import step
from people import SIX
from sdf import Field, ball, bone, slab, smin

out = sys.argv[sys.argv.index('--') + 1]
ASSETS = os.environ['ASSETS']
os.makedirs(out, exist_ok=True)
start = time.time()
say = lambda *a: print('BUILT', round(time.time() - start), *a, flush=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = np.random.default_rng(3)
B = {n: i for i, n in enumerate(H.BONES)}
unit = lambda a: a / (np.linalg.norm(a, axis=-1, keepdims=True) + 1e-12)


def fan(faces, uvs, vt):
    """Triangles, and the sheet's coordinates at their corners."""
    t, c = [], []
    for f, u in zip(faces, uvs):
        for i in range(1, len(f) - 1):
            t.append((f[0], f[i], f[i + 1]))
            c.append((u[0], u[i], u[i + 1]))
    return np.array(t, int).reshape(-1, 3), vt[np.array(c, int).reshape(-1, 3)]


def normals(v, t):
    n = np.zeros_like(v)
    a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
    f = np.cross(b - a, c - a)
    for k in range(3):
        np.add.at(n, t[:, k], f)
    return unit(n)


def tree(v, t):
    return BVHTree.FromPolygons(v.tolist(), t.tolist())


def nearest(bvh, p):
    """Signed distance from each point to a surface, outside being where it faces."""
    d = np.empty(len(p), np.float32)
    for i, q in enumerate(p.tolist()):
        at, n, _, far = bvh.find_nearest(q)
        d[i] = far if (Vector(q) - at).dot(n) >= 0 else -far
    return d


def coarse(bvh, f, every=2):
    """The same over a whole field, from every other sample."""
    ax = [np.arange(0, n + every, every) for n in f.n]
    g = np.stack(np.meshgrid(*[f.lo[i] + f.step * ax[i] for i in range(3)], indexing='ij'), -1)
    d = nearest(bvh, g.reshape(-1, 3)).reshape(g.shape[:3])
    for i in range(3):
        x = np.arange(f.n[i]) / every
        a = np.floor(x).astype(int)
        w = (x - a).reshape([-1 if k == i else 1 for k in range(3)]).astype(np.float32)
        d = np.take(d, a, i) * (1 - w) + np.take(d, a + 1, i) * w
    return d


def soften(d, times):
    for _ in range(times):
        for i in range(3):
            q = np.pad(d, [(1, 1) if k == i else (0, 0) for k in range(3)], 'edge')
            n = d.shape[i]
            d = 0.5 * d + 0.25 * (np.take(q, range(n), i) + np.take(q, range(2, n + 2), i))
    return d


def made(field, tris, title):
    """A sculpted field as a light mesh with a sheet of its own."""
    me = bpy.data.meshes.new(title)
    pts, faces = field.mesh()
    me.from_pydata(np.asarray(pts, float).tolist(), [], faces)
    o = bpy.data.objects.new(title, me)
    bpy.context.collection.objects.link(o)
    m = o.modifiers.new('d', 'DECIMATE')
    m.ratio = tris / sum(len(p.vertices) - 2 for p in me.polygons)
    o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    o.modifiers.clear()
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.004)
    bpy.ops.object.mode_set(mode='OBJECT')
    me = o.data
    me.calc_loop_triangles()
    v = np.array([x.co for x in me.vertices])
    t = np.array([x.vertices for x in me.loop_triangles])
    loops = np.array([x.loops for x in me.loop_triangles])
    uv = np.array([x.uv for x in me.uv_layers.active.data])
    say(title, len(t))
    return dict(v=v, t=t, uv=uv[loops], sheet=title)


# ---- Made once, and fitted to each back and head ----
def pack():
    f = Field((-0.24, 0.84, 0.05), (0.24, 1.48, 0.36), 0.004)
    f.add(slab((0, 1.165, 0.205), (0.138, 0.185, 0.066), 0.045), 0)
    f.add(ball((0, 1.10, 0.225), (0.135, 0.15, 0.085)), 0.03)
    # The lid, a front pocket, two at the sides, and the straps that hold it shut.
    f.add(slab((0, 1.352, 0.200), (0.128, 0.034, 0.078), 0.028, (0.16, 0, 0)), 0.008)
    f.add(slab((0, 1.085, 0.292), (0.096, 0.088, 0.026), 0.022), 0.006)
    for s in (1, -1):
        f.add(ball((s * 0.152, 1.075, 0.200), (0.034, 0.088, 0.048)), 0.006)
        f.add(bone((s * 0.070, 1.385, 0.215), (s * 0.070, 1.225, 0.292), 0.0035, 0.0035, (3.4, 1, 1)), 0.003)
        f.add(slab((s * 0.070, 1.205, 0.288), (0.016, 0.012, 0.008), 0.004), 0.002)
        f.add(bone((s * 0.095, 0.925, 0.142), (s * 0.095, 0.926, 0.262), 0.060, 0.060, (0.22, 1, 1)), 0.002)
    f.add(bone((-0.175, 0.925, 0.200), (0.175, 0.925, 0.200), 0.056, 0.056), 0.004)
    f.add(bone((-0.03, 1.402, 0.135), (0.03, 1.402, 0.135), 0.007, 0.007), 0.01)
    return made(f, 1000, 'pack')


def scalp(v):
    """The skull's middle and half sizes above the brow."""
    e = H.joints(v)['eyeR'][1]
    top = v[H.base()['groups']['body']]
    top = top[top[:, 1] > e + 0.045]
    lo, hi = top.min(0), top.max(0)
    return np.array([0, e, (lo[2] + hi[2]) / 2]), np.array([(hi[0] - lo[0]) / 2, hi[1] - e, (hi[2] - lo[2]) / 2])


def hat(v, bvh, kind):
    c, r = scalp(v)
    f = Field(c - (0.13, 0.05, 0.23), c + (0.13, 0.19, 0.14), 0.0028)
    p = f.p - c
    d = soften(coarse(bvh, f), 7)
    if kind == 'cap':
        # A crown that stands clear of the skull at the front, and a bent brim.
        egg = ((np.abs(p / (r + (0.013, 0.007, 0.015))) ** 2.5).sum(-1) ** 0.4 - 1) * 0.09
        dome = np.where(p[..., 1] > 0, np.minimum(d - 0.010, np.maximum(egg, d - 0.028)), d - 0.010)
        dome = soften(dome, 2)
        edge = 0.043 - 0.030 * step(-0.02, 0.09, p[..., 2])
        shut = np.maximum(np.maximum(dome, -0.004 - dome), edge - p[..., 1])
        front = -r[2] - 0.006
        rim = np.hypot(p[..., 0] / 0.079, (p[..., 2] - front - 0.012) / 0.082)
        sag = edge + 0.010 - 2.6 * p[..., 0] ** 2 - 0.20 * np.maximum(0, front - p[..., 2])
        brim = np.maximum(np.maximum((rim - 1) * 0.08, np.abs(p[..., 1] - sag) - 0.0022), np.maximum(-dome - 0.004, p[..., 2] - front - 0.055))
        f.d = np.minimum(shut, brim).astype(np.float32)
        f.add(ball(c + (0, r[1] + 0.0065, 0.002), (0.007, 0.0035, 0.007)), 0.002)
        g = made(f, 760, 'cap')
    else:
        slack = 0.010 + 0.020 * step(0.05, 0.15, p[..., 1]) * step(-0.08, 0.06, p[..., 2])
        dome = soften(d - slack, 3)
        low = 0.036 - 0.040 * step(-0.05, 0.07, p[..., 2])
        shut = np.maximum(np.maximum(dome, -0.006 - dome), low - p[..., 1])
        cuff = np.maximum(np.maximum(dome - 0.0055, -0.002 - dome), np.abs(p[..., 1] - low - 0.018) - 0.021)
        f.d = np.minimum(shut, cuff).astype(np.float32)
        g = made(f, 560, 'beanie')
    g['skull'] = (c, r)
    return g


def curls(v, bvh):
    """Close curls: a soft lumpy shell from the hairline to the nape."""
    c, r = scalp(v)
    f = Field(c - (0.14, 0.08, 0.17), c + (0.14, 0.20, 0.18), 0.003)
    p = f.p - c
    x, y, z = (p[..., i] for i in range(3))
    low = 0.064 - 0.066 * step(-0.075, -0.012, z) - 0.050 * step(0.015, 0.055, z)
    lumps = np.sin(x * 210 + 2 * np.sin(z * 90)) * np.sin(y * 190 + 2 * np.sin(x * 80)) * np.sin(z * 200)
    d = soften(coarse(bvh, f), 4)
    dome = d - 0.004 - 0.028 * step(-0.004, 0.045, y - low) + 0.0050 * lumps
    # Not over the ears.
    dome = np.maximum(dome, np.abs(x) - r[0] - 0.008 - 0.030 * step(0.0, 0.05, y))
    f.d = np.maximum(np.maximum(dome, -0.014 - dome), low - y).astype(np.float32)
    g = made(f, 1300, 'curls')
    return dict(g, w=np.tile(np.eye(24)[B['head']], (len(g['v']), 1)), part='hair')


def refit(g, v):
    """The same hat on another skull."""
    (a, r), (c, s) = g['skull'], scalp(v)
    return dict(g, v=(g['v'] - a) * (s + 0.012) / (r + 0.012) + c)


def vest(bvh, j, size):
    f = Field((-0.27, 0.95 * size, -0.27), (0.27, 1.50 * size, 0.27), 0.005)
    p = f.p
    y = p[..., 1] / size
    x = np.abs(p[..., 0])
    d = soften(coarse(bvh, f), 10)
    body = np.maximum(d - 0.022, 0.001 - d)
    plate = np.maximum(np.maximum(body, 1.075 - y), y - 1.405)
    plate = np.maximum(plate, x - (0.150 - 0.055 * step(1.25, 1.37, y)))
    plate = np.maximum(plate, -(np.hypot(p[..., 0], y - 1.452) - 0.088))
    # Sides of webbing, and what goes over the shoulders.
    side = np.maximum(np.maximum(d - 0.012, 0.002 - d), np.abs(y - 1.140) - 0.052)
    over = np.maximum(np.maximum(d - 0.013, 0.002 - d), np.maximum(np.abs(x - 0.086) - 0.024, 1.35 - y))
    all_ = np.minimum(smin(plate, over, 0.006), side)
    front = p[..., 2] < 0
    for bx, by, w, h, t in ((-0.092, 1.128, 0.032, 0.056, 0.026), (-0.022, 1.128, 0.032, 0.056, 0.024), (0.060, 1.122, 0.042, 0.048, 0.030), (0.070, 1.268, 0.036, 0.024, 0.012)):
        box = np.maximum(np.maximum(np.abs(p[..., 0] - bx) - w, np.abs(y - by) - h), np.maximum(d - 0.022 - t, 0.012 - d))
        flap = np.maximum(np.maximum(np.abs(p[..., 0] - bx) - w - 0.002, np.abs(y - by - h + 0.012) - 0.015), np.maximum(d - 0.026 - t, 0.012 - d))
        all_ = np.where(front, np.minimum(all_, np.minimum(box, flap)), all_)
    f.d = all_.astype(np.float32)
    return made(f, 1700, 'vest')


# ---- Laid on what they wear ----
def ribbon(path, normal, wide, thick, sheet, part):
    """A flat strap along a path; everyone's share one strip of a sheet."""
    path, normal = np.array(path), unit(np.array(normal))
    for _ in range(3):
        path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
        normal[1:-1] = unit(normal[1:-1] * 0.5 + (normal[:-2] + normal[2:]) * 0.25)
    along = unit(np.gradient(path, axis=0))
    across = unit(np.cross(along, normal))
    up = np.cross(across, along)
    wide = np.broadcast_to(wide, len(path))[:, None]
    ring = np.stack([path - across * wide, path - across * wide * 0.92 + up * thick, path + across * wide * 0.92 + up * thick, path + across * wide], 1)
    length = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(path, axis=0), axis=1))])
    u = np.array([0.02, 0.12, 0.88, 0.98])
    v = ring.reshape(-1, 3)
    uv = np.stack(np.broadcast_arrays(u[None], (length / 1.0)[:, None]), -1).reshape(-1, 2)
    t = []
    for i in range(len(path) - 1):
        for k in range(3):
            a = i * 4 + k
            t += [(a, a + 4, a + 1), (a + 1, a + 4, a + 5)]
    t = np.array(t)
    n = normals(v, t)
    if (n[1::4] * up).sum() < 0:
        t = t[:, ::-1]
    return dict(v=v, t=t, uv=uv[t], sheet=sheet, part=part)


def clear(torso, path, nor, lift):
    """Smoothed, and still outside what it lies on."""
    path, nor = np.array(path), unit(np.array(nor))
    for _ in range(6):
        path[1:-1] = path[1:-1] * 0.5 + (path[:-2] + path[2:]) * 0.25
        for i, q in enumerate(path):
            at, n, _, _ = torso.ray_cast(Vector(q + nor[i] * 0.12), Vector(-nor[i]))
            if at is not None:
                path[i] += nor[i] * max(0, lift - (q - np.array(at)) @ nor[i])
    return path, nor


def straps(torso, size, vested):
    """From the pack over the shoulders, down the chest and back under the arms."""
    out = []
    y0 = 1.27 * size
    for s in (1, -1):
        path, nor = [], []

        def lay(o, d, lift):
            at, n, _, _ = torso.ray_cast(Vector(o), Vector(d))
            if at is not None:
                n = n if n.dot(Vector(d)) < 0 else -n
                path.append(np.array(at) - np.array(d) * lift)
                nor.append(-np.array(d) * 0.6 + np.array(n) * 0.4)
        for a in np.radians(np.linspace(196, -14, 17)):
            d = np.array([0.0, np.sin(a), -np.cos(a)])
            x = s * (0.086 + 0.020 * step(0.3, -0.3, np.sin(a)) * (np.cos(a) > 0))
            lay(np.array([x, y0, 0]) + d * 0.6, -d, 0.006)
        # Round the ribs to the foot of the pack.
        for b in np.linspace(0.18, 1, 10):
            w = np.radians(38 + 112 * b)
            d = np.array([s * np.sin(w), 0, -np.cos(w)])
            lay(np.array([0, (1.215 - 0.190 * b) * size, 0]) + d * 0.6, -d, 0.005)
        path, nor = clear(torso, path, nor, 0.0075)
        w = np.where(np.arange(len(path)) < 17, 0.0215, 0.0125) if len(path) == 27 else 0.017
        w = np.convolve(np.pad(w, 2, 'edge'), np.ones(5) / 5, 'valid') if np.ndim(w) else w
        out.append(ribbon(path, nor, w, 0.0055, 'straps', 'webbing'))
    if not vested:
        row, nor = [], []
        for x in np.linspace(-0.098, 0.098, 9):
            at, n, _, _ = torso.ray_cast(Vector((x, 1.285 * size, -0.6)), Vector((0, 0, 1)))
            row.append(np.array(at) + (0, 0, -0.014))
            nor.append((0, 0, -1))
        out.append(ribbon(row, nor, 0.0095, 0.004, 'straps', 'webbing'))
    return out


def band(whole, j, size):
    """The team's band round the left arm."""
    a, b = j['armL'], j['foreL']
    ax = unit(b - a)
    e = unit(np.cross(ax, (0, 0, 1)))
    f = np.cross(ax, e)
    v = []
    for h in np.linspace(0.40, 0.55, 3):
        c = a + (b - a) * h
        for w in np.linspace(0, 2 * np.pi, 20, endpoint=False):
            d = e * np.cos(w) + f * np.sin(w)
            at, *_ = whole.ray_cast(Vector(c + d * 0.13), Vector(-d))
            r = np.linalg.norm(np.array(at) - c) if at is not None else 0.05
            v.append((c, d, r))
    r = np.array([x[2] for x in v]).reshape(3, 20)
    r = np.minimum(r, np.median(r) * 1.35)
    r = np.maximum(r, r.max(0) * 0.96) + 0.0035
    r = r * 0.5 + 0.25 * (np.roll(r, 1, 1) + np.roll(r, -1, 1))
    r += 0.004
    v = np.array([c + d * q for (c, d, _), q in zip(v, r.ravel())])
    t = []
    for h in range(2):
        for k in range(20):
            a0, b0 = h * 20 + k, h * 20 + (k + 1) % 20
            t += [(a0, a0 + 20, b0), (b0, a0 + 20, b0 + 20)]
    t = np.array(t)
    return dict(v=v, t=facing(v, t, v.mean(0)), uv=np.zeros((len(t), 3, 2)), sheet='', part='team')


def facing(v, t, middle):
    n = normals(v, t)
    return t if ((v - middle) * n).sum() > 0 else t[:, ::-1]


def patch(on):
    """And on the lid and the pocket of the pack."""
    g = tree(on['v'], on['t'])
    w, h, cy = 0.058, 0.034, 0
    o = on['v'].mean(0)
    top = on['v'][:, 1].max()
    cy = top - 0.30
    v = []
    for y in np.linspace(-h, h, 4):
        for x in np.linspace(-w, w, 6):
            at, *_ = g.ray_cast(Vector((x, cy + y, 0.9)), Vector((0, 0, -1)))
            v.append((x, cy + y, at[2] + 0.002))
    v = np.array(v)
    t = []
    for a in range(3):
        for b in range(5):
            q = a * 6 + b
            t += [(q, q + 1, q + 6), (q + 1, q + 7, q + 6)]
    t = np.array(t)
    return dict(v=v, t=facing(v, t, o), uv=np.zeros((len(t), 3, 2)), sheet='', part='team')


def shade(v, n, bvh, rays=40, reach=0.11):
    """How open each point is to the sky and its surroundings."""
    d = rng.normal(size=(rays, 3))
    d = unit(d)
    out = np.empty(len(v))
    for i in range(len(v)):
        r = d * np.sign(d @ n[i])[:, None]
        w = r @ n[i]
        o = v[i] + n[i] * 0.0025
        s = 0
        for q, k in zip(r, w):
            hit = bvh.ray_cast(Vector(o), Vector(q), reach)
            if hit[0] is None:
                s += k
            else:
                s += k * (hit[3] / reach) ** 0.7
        out[i] = s / w.sum()
    return out


SHOES = ('shoes01', 'shoes02', 'shoes03')
common_pack = pack()
cap = None
save = {}
names = []
b = H.base()
W = H.weights()
body_t, body_uv = fan([f for f, o in zip(b['faces'], b['owner']) if o == 'body'], [u for u, o in zip(b['uvs'], b['owner']) if o == 'body'], b['vt'])
for k, p in enumerate(SIX):
    v = H.person(p)
    j = H.joints(v)
    size = p['tall'] / 1.77
    whole = tree(v, body_t)
    n = normals(v, body_t)
    pieces, gone = [], np.zeros(len(v), bool)

    def wear(path, sheet, part=None, share=None):
        g = H.garment(path)
        at, w = H.worn(g, v)
        t, uv = fan(g['faces'], g['uvs'], g['vt'])
        q = dict(v=at, t=t, uv=uv, w=w, sheet=sheet, part=part or 'cloth')
        pieces.append(q)
        gone[g['gone']] = True
        return q
    for name in p['wear']:
        wear(f'{ASSETS}/clothes/{name}/{name}.mhclo', name)
    if p['hair'] == 'curls':
        h = curls(v, whole)
        pieces.append(h)
    elif p['hair']:
        h = wear(f'{ASSETS}/hair/{p["hair"]}/{p["hair"]}.mhclo', p['hair'], 'hair')
    eyes = wear(f'{ASSETS}/eyes/low-poly/low-poly.mhclo', 'eyes', 'eyes')
    side = np.where(eyes['v'][:, 0] < 0, B['eyeL'], B['eyeR'])
    eyes['w'] = np.eye(24)[side]
    brow = H.garment(f'{ASSETS}/eyebrows/{p["brow"]}/{p["brow"]}.mhclo')
    bv, _ = H.worn(brow, v)
    bt, buv = fan(brow['faces'], brow['uvs'], brow['vt'])

    # ---- What shows of the body ----
    keep = ~gone[body_t].any(1)
    uv = body_uv
    mid, at = uv.mean(1), v[body_t].mean(1)
    # Not the sockets, the inside of the mouth, or the hands: gloves go there.
    keep &= ~((mid[:, 0] < 0.16) & (mid[:, 1] > 0.52) & (mid[:, 1] < 0.65) & (at[:, 1] > j['neck'][1]))
    keep &= ~((mid[:, 0] > 0.74) & (mid[:, 1] < 0.145))
    keep &= at[:, 1] > 0.9 * size
    for s in 'LR':
        ax = unit(j['hand' + s] - j['fore' + s])
        keep &= ~(((at - j['hand' + s]) @ ax > 0.012) & (np.abs(at[:, 0]) > 0.25))
    arm = W[body_t][:, :, [B['armL'], B['armR'], B['foreL'], B['foreR']]].sum(2).mean(1) > 0.5
    for part, which in (('skin', keep & ~arm), ('arms', keep & arm)):
        if which.sum() > 200 or part == 'skin':
            pieces.append(dict(v=v, t=body_t[which], uv=uv[which], w=W, sheet=f'{part}{k}', part=part))
    cloth = [q for q in pieces if q['part'] == 'cloth' and q['sheet'] not in SHOES]
    # ---- Hats: what is under them goes ----
    gear = p.get('gear', [])
    if 'cap' in gear or 'beanie' in gear:
        if 'beanie' in gear:
            on = hat(v, whole, 'beanie')
        else:
            cap = cap or hat(v, whole, 'cap')
            on = refit(cap, v)
        on['part'] = 'hat'
        on['w'] = np.tile(np.eye(24)[B['head']], (len(on['v']), 1))
        pieces.append(on)
        if p['hair']:
            c, r = scalp(v)
            q = h['v'] - c
            under = q[:, 1] > 0.052 - 0.030 * step(-0.02, 0.09, q[:, 2])
            # What the band holds down lies closer.
            tuck = step(-0.03, 0.03, q[:, 1]) * (q[:, 2] < r[2] + 0.025)
            for i in np.nonzero((tuck > 0) & ~under)[0]:
                at_, nn, _, far = whole.find_nearest(h['v'][i].tolist())
                out_ = min(far, 0.0065 + 0.02 * (1 - tuck[i]))
                h['v'][i] = np.array(at_) + unit(h['v'][i] - np.array(at_)) * out_
            h['t'], h['uv'] = (x[~under[h['t']].all(1)] for x in (h['t'], h['uv']))
    if 'vest' in gear:
        ct = [np.concatenate([q['v'] for q in cloth]), []]
        o = 0
        for q in cloth:
            ct[1].append(q['t'] + o)
            o += len(q['v'])
        g = vest(tree(ct[0], np.concatenate(ct[1])), j, size)
        g['part'] = 'webbing'
        pieces.append(g)

    # ---- Pack, straps, band ----
    def joined(list_, trunk=False):
        vs, ts, o = [], [], 0
        for q in list_:
            t = q['t']
            if trunk and 'w' in q:
                t = t[q['w'][t][:, :, [B[x] for x in ('armL', 'armR', 'foreL', 'foreR')]].sum(2).max(1) < 0.45]
            vs.append(q['v'])
            ts.append(t + o)
            o += len(q['v'])
        return tree(np.concatenate(vs), np.concatenate(ts))
    dressed = [q for q in pieces if q['part'] in ('cloth', 'webbing')]
    torso = joined(dressed, True)
    back = []
    for y in np.linspace(1.12, 1.34, 8):
        for x in (-0.07, 0, 0.07):
            at_ = torso.ray_cast(Vector((x, y * size, 0.6)), Vector((0, 0, -1)))[0]
            back.append(at_[2])
    s = 0.5 + 0.5 * size
    bag = dict(common_pack, v=(common_pack['v'] - (0, 1.165, 0.139)) * (s, s, s) + (0, 1.150 * size, np.percentile(back, 80) + 0.002), part='pack', back=True)
    webs = straps(torso, size, 'vest' in gear)
    for q in webs:
        q['back'] = True
    pieces += [band(joined([q for q in pieces if q['part'] in ('cloth', 'arms')]), j, size), bag, *webs]
    mark = patch(bag)
    mark['back'] = True
    pieces.append(mark)
    # Gear goes with the ribs; what crosses the belly and shoulders gives a little.
    under_v, under_w = (np.concatenate([q[x] for q in cloth]) for x in 'vw')
    for q in pieces:
        if 'w' in q:
            continue
        w = np.zeros((len(q['v']), 24))
        if q['part'] == 'team' and not q.get('back'):
            w[:, B['armL']] = 1
        elif q['sheet'] == 'straps':
            # They give exactly as the cloth under them does.
            for i, x in enumerate(q['v']):
                d = np.linalg.norm(under_v - x, axis=1)
                m = np.argpartition(d, 6)[:6]
                w[i] = np.average(under_w[m], axis=0, weights=1 / (d[m] + 0.004))
        elif q['sheet'] == 'vest':
            low = step(1.16 * size, 0.98 * size, q['v'][:, 1]) * 0.7
            w[:, B['chest']], w[:, B['belly']] = 1 - low, low
        else:
            w[:, B['chest']] = 1
        q['w'] = w

    # ---- Contact shading, from everything they wear ----
    solid = joined([q for q in pieces if q['part'] != 'hair'])
    # The pack comes off in a car, and straps are finer than the cloth's corners.
    plain = joined([q for q in pieces if q['part'] != 'hair' and not q.get('back') and q['part'] != 'team'])
    for q in pieces:
        q['n'] = normals(q['v'], q['t'])
        used = np.unique(q['t'])
        ao = np.ones(len(q['v']))
        ao[used] = shade(q['v'][used], q['n'][used], solid if q.get('back') else plain)
        q['ao'] = ao
        if q['part'] == 'hair' and q['sheet'] != 'curls':
            # Locks lie every way; together they are lit like the head they cover.
            c_, r_ = scalp(v)
            round_ = unit((q['v'] - c_) / r_ ** 2)
            q['n'] = unit(q['n'] * (0.45) * np.sign((q['n'] * round_).sum(1, keepdims=True) + 1e-6) + round_)
        # How near the hair each bit of scalp is: it shows through at the edges.
        q['near'] = np.zeros(len(q['v']))
        if q['part'] == 'skin' and p['hair']:
            hv, ht = h['v'], h['t']
            locks = tree(hv, ht)
            for i in used:
                at_, *_, far = locks.find_nearest(q['v'][i].tolist(), 0.03)
                q['near'][i] = 0 if at_ is None else np.clip(1 - (far - 0.003) / 0.006, 0, 1)
    say('person', k, [(q['sheet'], q['part'], len(q['t'])) for q in pieces])
    for i, q in enumerate(pieces):
        used, inv = np.unique(q['t'], return_inverse=True)
        t = inv.reshape(-1, 3)
        key = f'{k}_{i:02d}'
        names.append(key)
        save.update({f'{key}_v': q['v'][used], f'{key}_n': q['n'][used], f'{key}_ao': q['ao'][used], f'{key}_near': q['near'][used], f'{key}_w': q['w'][used].astype(np.float32), f'{key}_t': t, f'{key}_uv': q['uv'], f'{key}_info': np.array([q['sheet'], q['part'], 'back' if q.get('back') else ''])})
        if q['sheet'] == f'skin{k}':
            # How strongly each eyebrow lies over each corner is painted from here.
            save[f'{key}_flat'] = q['v'][used]
    save.update({f'{k}_bones': np.array([j[x] for x in H.BONES]), f'{k}_hands': np.array([j['handL'], j['handR']]), f'{k}_brow_v': bv, f'{k}_brow_t': bt, f'{k}_brow_uv': buv, f'{k}_low': np.array([v[H.base()['groups']['body']][:, 2].min(), v[H.base()['groups']['body']][v[H.base()['groups']['body'], 1] < 0.06][:, 2].max(), v[H.base()['groups']['body']][v[H.base()['groups']['body'], 1] < 0.06][:, 2].min()])})
np.savez(f'{out}/pieces.npz', names=np.array(names), **save)
say('done')
