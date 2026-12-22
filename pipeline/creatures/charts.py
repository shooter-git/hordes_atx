"""Charts for a creature's sheets: a smart projection leaves thousands of crumbs
round every fold, and each crumb's edge is a vertex stored twice. These sew the
crumbs into a few charts that still lie flat. Used by forge.py and build.py."""
import bmesh
import bpy
import numpy as np


def islands(o):
    """The island each face lies in, from its sewn edges."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    layer = bm.loops.layers.uv.active
    bm.faces.ensure_lookup_table()
    label = np.full(len(bm.faces), -1)
    for f in bm.faces:
        if label[f.index] >= 0:
            continue
        label[f.index] = f.index
        stack = [f]
        while stack:
            for l in stack.pop().loops:
                r = l.link_loop_radial_next
                if r.face is l.face or label[r.face.index] >= 0:
                    continue
                if (l[layer].uv - r.link_loop_next[layer].uv).length < 1e-6 and (l.link_loop_next[layer].uv - r[layer].uv).length < 1e-6:
                    label[r.face.index] = f.index
                    stack.append(r.face)
    bm.free()
    return label


def sew(o, label, least):
    """Crumbs join the neighbour they share most edge with, so long as no chart
    comes to face both ways (a closed tube can't lie flat)."""
    me = o.data
    nf = len(me.polygons)
    area, normal = np.empty(nf, np.float32), np.empty(nf * 3, np.float32)
    me.polygons.foreach_get('area', area)
    me.polygons.foreach_get('normal', normal)
    normal = normal.reshape(-1, 3)
    bm = bmesh.new()
    bm.from_mesh(me)
    links = {}
    for e in bm.edges:
        if len(e.link_faces) == 2:
            a, b = (f.index for f in e.link_faces)
            links.setdefault(a, []).append((b, e.calc_length()))
            links.setdefault(b, []).append((a, e.calc_length()))
    faces = {i: list(np.flatnonzero(label == i)) for i in np.unique(label)}
    size = {i: float(area[f].sum()) for i, f in faces.items()}
    label = label.copy()
    stuck = set()
    while True:
        todo = [i for i in faces if i not in stuck and size[i] < least]
        if not todo:
            break
        i = min(todo, key=size.get)
        border = {}
        for f in faces[i]:
            for g, l in links.get(f, ()):
                if label[g] != i:
                    border[label[g]] = border.get(label[g], 0) + l
        for j in sorted(border, key=border.get, reverse=True):
            both = np.array(faces[i] + faces[j])
            mean = (normal[both] * area[both, None]).sum(0)
            mean /= max(np.linalg.norm(mean), 1e-9)
            back = area[both][normal[both] @ mean < -0.05].sum() / max(area[both].sum(), 1e-12)
            if back < 0.03 or size[i] < least * 0.02:
                break
        else:
            stuck.add(i)
            continue
        label[faces[i]] = j
        faces[j] += faces.pop(i)
        size[j] += size.pop(i)
    for e in bm.edges:
        e.seam = len(e.link_faces) != 2 or label[e.link_faces[0].index] != label[e.link_faces[1].index]
    bm.to_mesh(me)
    bm.free()
    return label


def flat(o):
    """Each face's signed area in the sheet over its area in the world."""
    me = o.data
    out = np.empty(len(me.polygons), np.float32)
    uv = me.uv_layers['uv'].data
    for f in me.polygons:
        q = np.array([uv[l].uv for l in f.loop_indices])
        x, y = q[:, 0], q[:, 1]
        out[f.index] = 0.5 * (x @ np.roll(y, -1) - y @ np.roll(x, -1)) / max(f.area, 1e-12)
    return out


def middles(o):
    c = np.empty(len(o.data.polygons) * 3, np.float32)
    o.data.polygons.foreach_get('center', c)
    return c.reshape(-1, 3)


def halve(label, which, c):
    """Cuts each named chart in two across its longest way."""
    label, free = label.copy(), label.max() + 1
    for i in which:
        f = np.flatnonzero(label == i)
        if len(f) < 4:
            continue
        q = c[f] - c[f].mean(0)
        along = q @ np.linalg.svd(q, full_matrices=False)[2][0]
        label[f[along > np.median(along)]] = free
        free += 1
    return label


def seams(o, label):
    """Marks every chart's edge; a chart in several pieces becomes several."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    out = np.full(len(bm.faces), -1)
    for f in bm.faces:
        if out[f.index] >= 0:
            continue
        out[f.index] = f.index
        stack = [f]
        while stack:
            for e in stack.pop().edges:
                for g in e.link_faces:
                    if out[g.index] < 0 and label[g.index] == label[f.index]:
                        out[g.index] = f.index
                        stack.append(g)
    for e in bm.edges:
        e.seam = len(e.link_faces) != 2 or out[e.link_faces[0].index] != out[e.link_faces[1].index]
    bm.to_mesh(o.data)
    bm.free()
    return out


def long(o, label, most):
    c = middles(o)
    return [i for i in np.unique(label) if np.ptp((q := c[label == i] - c[label == i].mean(0)) @ np.linalg.svd(q, full_matrices=False)[2][0]) > most]


def unwrap():
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0)
    bpy.ops.object.mode_set(mode='OBJECT')


def folded(o, label):
    s, bad = flat(o), []
    for i in np.unique(label):
        t = s[label == i]
        t = t * np.sign(np.median(t) or 1)
        if (t <= 0).mean() > 0.02 or np.percentile(t, 95) > 14 * max(np.percentile(t, 5), 1e-9):
            bad.append(i)
    return bad


def chart(lows, names, say, least=lambda total: min(0.0045, total * 0.08), longest=lambda total: 0.42):
    """Turns a projection's crumbs into a few charts that lie flat. least and
    longest: a chart's smallest area and greatest length, for a piece of that area."""
    kept = []
    for lo in lows:
        uv = np.empty(len(lo.data.loops) * 2, np.float32)
        lo.data.uv_layers['uv'].data.foreach_get('uv', uv)
        was = islands(lo)
        total = sum(f.area for f in lo.data.polygons)
        now = sew(lo, was, least(total))
        for _ in range(2):
            now = halve(now, long(lo, now, longest(total)), middles(lo))
        kept.append((uv.reshape(-1, 2), was, seams(lo, now)))
    for _ in range(5):
        unwrap()
        bad = [folded(lo, now) for lo, (_, _, now) in zip(lows, kept)]
        say('folded', [len(b) for b in bad])
        if not any(bad):
            break
        kept = [(uv, was, seams(lo, halve(now, b, middles(lo)))) for lo, (uv, was, now), b in zip(lows, kept, bad)]
    unwrap()
    for lo, k, (uv, was, now) in zip(lows, names, kept):
        # A chart that folded over itself goes back to the pieces it was.
        s, bad = flat(lo), []
        got = np.empty(len(lo.data.loops) * 2, np.float32)
        lo.data.uv_layers['uv'].data.foreach_get('uv', got)
        got = got.reshape(-1, 2)
        for i in np.unique(now):
            f = np.flatnonzero(now == i)
            t = s[f] * np.sign(np.median(s[f]) or 1)
            if (t <= 0).mean() > 0.02 or np.percentile(t, 95) > 14 * max(np.percentile(t, 5), 1e-9):
                bad.append(i)
                for g in f:
                    loops = list(lo.data.polygons[g].loop_indices)
                    got[loops] = uv[loops]
        lo.data.uv_layers['uv'].data.foreach_set('uv', got.ravel())
        say('charts', k, len(np.unique(was)), '->', len(np.unique(now)), 'folded', len(bad))
