"""Partition intersected terrain triangles at the edge of a recessed surface."""

import shapely as sh
from shapely.geometry.polygon import orient


def pool_cut(ring):
    pool = sh.Polygon(ring[2:])
    triangles = cut_faces(pool, 20, -1030, 60, -1000)
    assert len(triangles) == 17 and abs(pool.area - 428.749) < 0.001
    return triangles


def cut_faces(pool, left, top, right, bottom):
    triangles = []
    for x in range(left, right, 10):
        for z in range(top, bottom, 10):
            for offset, step in [(0, 10), (10, -10)]:
                u, v = (x + offset, z + offset)
                face = sh.Polygon([(u, v), (u, v + step), (u + step, v)])
                if face.intersection(pool).area < 1e-6:
                    continue
                outside = face.difference(pool)
                fragments = sh.constrained_delaunay_triangles(outside).geoms
                assert abs(sum(t.area for t in fragments) - outside.area) < 1e-6
                triangles.append(
                    {
                        "corner": [u, v],
                        "step": step,
                        "faces": [
                            [
                                [round(a, 6), round(b, 6)]
                                for a, b in list(orient(t, -1).exterior.coords)[:3]
                            ]
                            for t in fragments
                        ],
                    }
                )
    return triangles
