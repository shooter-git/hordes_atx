"""Block 0220. Cut sidewalk panels around the City's measured paving and entrances."""

import json
import math
from pathlib import Path

import shapely as sh

root = Path(__file__).resolve().parents[1]
c, s = math.cos(.306), math.sin(.306)


def uv(x, z):
    return c * x + s * z, c * z - s * x


def project(lon, lat):
    return uv((lon + 97.74) * 96200, (30.2747 - lat) * 110980)


def sheet(kind, polygon, refine=None):
    # Faces share vertices at material changes. Split on a two-metre grid
    # before triangulation to limit chords above the sloping approaches.
    points, indices = {}, []
    left, top, right, bottom = polygon.bounds
    for u in range(math.floor(left / 2) * 2, math.ceil(right), 2):
        for v in range(math.floor(top / 2) * 2, math.ceil(bottom), 2):
            tile = polygon.intersection(sh.box(u, v, u + 2, v + 2))
            if tile.area < .0001:
                continue
            if refine:
                tile = refine(tile, u, v)
            for face in sh.constrained_delaunay_triangles(tile).geoms:
                a, b, d = [(round(x * 100), round(y * 100)) for x, y in list(face.exterior.coords)[:3]]
                cross = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
                if cross:
                    indices.extend(points.setdefault(p, len(points)) for p in ((a, b, d) if cross < 0 else (a, d, b)))
    return dict(kind=kind, p=[q for pair in points for q in pair], i=indices, rim=[])


def paving():
    data = json.loads((root / 'public/data/world.json').read_bytes())
    buildings = [sh.Polygon([uv(*q) for q in row['p']]) for row in data['buildings']
                 if row['id'] in {'465780', '732497', '611501', '547879'}]
    assert len(buildings) == 4
    curb = []
    for index in (57, 60, 61, 833):
        road = data['roads'][index]
        line = sh.LineString([uv(*q) for q in road['p']])
        curb.append(line.buffer(road['w'] / 2 - .05, join_style='mitre'))
    block = sh.box(-386, 110, -274, 237) - sh.union_all(curb)
    block = block.buffer(-2.5).buffer(2.5, quad_segs=4) - sh.union_all(buildings).buffer(-.05)
    panels = []
    for part, ids, kind in [('drive', {727444, 602093}, 2), ('apron', {650592}, 2), ('lot', {490828}, 1)]:
        rows = json.loads((root / f'raw/ground-{part}.geojson').read_bytes())['features']
        pieces = [sh.transform(sh.geometry.shape(f['geometry']), project, interleaved=False)
                  for f in rows if f['id'] in ids]
        assert len(pieces) == len(ids)
        pad = sh.union_all(pieces).simplify(.025)
        panels.append(sheet(kind, block & pad))
        block -= pad
    panels.append(sheet(0, block))
    return {'732497': panels}


if __name__ == '__main__':
    path = root / 'src/data/twelfthPaving.json'
    path.write_text(json.dumps(paving(), separators=(',', ':')) + '\n')
