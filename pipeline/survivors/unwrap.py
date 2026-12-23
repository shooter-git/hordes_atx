"""Lay the parts out flat in as few pieces as a tailor would cut.

Every seam costs corners in the game's file and margin on the sheet, so faces are
sorted into front and back, limb by limb, and stray scraps join their neighbour.
"""
import bmesh
import bpy
import numpy as np


def labels(kind, c, n, arm):
    """A piece for each face, from its middle, its normal and which arm it covers."""
    x, y, z = c.T
    back = (z > 0.004).astype(int)
    side = np.where(arm, np.where(x < 0, 1, 2), 0)
    if kind in ('top', 'forearms'):
        return side * 2 + back
    if kind in ('cap', 'beanie', 'collar', 'armour', 'straps'):
        # Shells: what is seen, and the lining.
        mid = np.stack([x * 0, np.full_like(y, 1.68) if kind in ('cap', 'beanie') else y, z * 0], 1)
        out = np.einsum('ij,ij->i', n, c - mid) < 0
        if kind == 'cap':
            brim = z < -0.112
            return np.where(brim, 4 + (n[:, 1] < 0), out * 2)
        if kind == 'beanie':
            return out * 2 + back
        return out * 2 + back + 4 * ((x > 0) & (kind != 'collar') & (back == 1))
    if kind == 'boots':
        return np.where((n[:, 1] < -0.6) & (y < 0.03), 2, (x > 0.101).astype(int))
    if kind == 'tail':
        return (x > 0).astype(int)
    if kind == 'pack':
        # The side against the back, the outside, and the ends of the bedroll.
        return np.where((n[:, 2] < -0.5) & (z < 0.2), 0, np.where(y < 0.985, 1, np.where(np.abs(n[:, 0]) > 0.75, 2 + (x > 0), 4)))
    return back


def tidy(lab, near, area, least):
    """Smooth the borders, then give any scrap to the piece it touches most."""
    for _ in range(6):
        new = lab.copy()
        for f, others in enumerate(near):
            around = [lab[g] for g, _ in others]
            if len(around) == 3 and around.count(lab[f]) < 2:
                best = max(set(around), key=around.count)
                if around.count(best) >= 2:
                    new[f] = best
        lab = new
    while True:
        piece = np.full(len(lab), -1)
        total = []
        for f in range(len(lab)):
            if piece[f] >= 0:
                continue
            k, stack, size = len(total), [f], 0
            piece[f] = k
            while stack:
                g = stack.pop()
                size += area[g]
                for h, _ in near[g]:
                    if piece[h] < 0 and lab[h] == lab[g]:
                        piece[h] = k
                        stack.append(h)
            total.append(size)
        if len(total) < 2:
            return piece
        for k in np.argsort(total):
            if total[k] > least:
                return piece
            touch = {}
            for f in np.nonzero(piece == k)[0]:
                for g, long in near[f]:
                    if piece[g] != k:
                        touch[piece[g]] = touch.get(piece[g], 0) + long
            if touch:
                to = max(touch, key=touch.get)
                lab = piece.copy()
                lab[piece == k] = to
                break
        else:
            return piece


def seams(o, kind, points, normals, arm):
    """Mark where the part is cut. points, normals: a function from Blender's axes to the game's."""
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.faces.ensure_lookup_table()
    bm.faces.index_update()
    c = points(np.array([f.calc_center_median() for f in bm.faces]))
    n = normals(np.array([f.normal for f in bm.faces]))
    area = np.array([f.calc_area() for f in bm.faces])
    of_face = np.array([np.mean([arm[v.index] for v in f.verts]) > 0.5 for f in bm.faces])
    near = [[(g.index, e.calc_length()) for e in f.edges for g in e.link_faces if g is not f] for f in bm.faces]
    piece = tidy(labels(kind, c, n, of_face), near, area, area.sum() * 0.018)
    for e in bm.edges:
        e.seam = len(e.link_faces) != 2 or piece[e.link_faces[0].index] != piece[e.link_faces[1].index]
        e.smooth = True
    bm.to_mesh(o.data)
    bm.free()
    return len(set(piece))


def lay_flat(lows, scales, margin=0.0035):
    bpy.ops.object.select_all(action='DESELECT')
    for lo in lows:
        if not lo.data.uv_layers:
            lo.data.uv_layers.new(name='uv')
        lo.select_set(True)
    bpy.context.view_layer.objects.active = lows[0]
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.unwrap(method='ANGLE_BASED', fill_holes=True, margin=0)
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.minimize_stretch(fill_holes=True, blend=0.2, iterations=60)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode='OBJECT')
    for lo, scale in zip(lows, scales):
        uv = np.empty(len(lo.data.loops) * 2)
        layer = lo.data.uv_layers[0].data
        layer.foreach_get('uv', uv)
        layer.foreach_set('uv', uv * scale)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.select_all(action='SELECT')
    bpy.ops.uv.pack_islands(rotate=True, scale=True, margin_method='FRACTION', margin=margin, shape_method='CONCAVE')
    bpy.ops.object.mode_set(mode='OBJECT')
