"""In Blender: a sampled part back as a mesh."""
import bpy
import numpy as np


def surface(path):
    import openvdb
    z = np.load(path)
    n, h = int(z['tile']), float(z['step'])
    g = openvdb.FloatGrid(background=float(6 * h))
    for t, a in zip(z['tiles'], z['at']):
        g.copyFromArray(t.astype(np.float32), ijk=tuple(int(x) for x in a * n))
    solid = np.full((n, n, n), -6 * h, np.float32)
    for a in z['solid']:
        g.copyFromArray(solid, ijk=tuple(int(x) for x in a * n))
    pts, tris, quads = g.convertToPolygons(isovalue=0.0, adaptivity=0)
    pts = (pts * h + z['lo']).astype(np.float32)
    # Wind every face outwards, judged by the volume it encloses.
    t = np.concatenate([tris, quads[:, :3], quads[:, [0, 2, 3]]]) if len(tris) else np.concatenate([quads[:, :3], quads[:, [0, 2, 3]]])
    c0 = pts.mean(0)
    a, b, c = (pts[t[:, i]].astype(np.float64) - c0 for i in range(3))
    turn = -1 if np.einsum('ij,ij->i', a, np.cross(b, c)).sum() < 0 else 1
    return pts, [f[:, ::turn] for f in (quads, tris) if len(f)]


def mesh(name, pts, faces):
    """Game coordinates in, Blender's frame out."""
    me = bpy.data.meshes.new(name)
    sizes = np.concatenate([np.full(len(f), f.shape[1]) for f in faces])
    me.vertices.add(len(pts))
    me.vertices.foreach_set('co', np.stack([pts[:, 0], -pts[:, 2], pts[:, 1]], 1).ravel())
    me.loops.add(int(sizes.sum()))
    me.polygons.add(len(sizes))
    me.loops.foreach_set('vertex_index', np.concatenate([f.ravel() for f in faces]).astype(np.int32))
    me.polygons.foreach_set('loop_start', np.concatenate([[0], np.cumsum(sizes)[:-1]]).astype(np.int32))
    me.update(calc_edges=True)
    me.shade_smooth()
    o = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(o)
    return o


def _get(data, key):
    v = np.empty(len(data) * 3, np.float32)
    data.foreach_get(key, v)
    v = v.reshape(-1, 3)
    return np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1)


points = lambda o: _get(o.data.vertices, 'co')
normals = lambda o: _get(o.data.vertices, 'normal')


def put(o, p):
    o.data.vertices.foreach_set('co', np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1).ravel())
    o.data.update()
