"""Sidewalks, plazas, drives and lots from Guadalupe to Lamar, Third to Seventh.

Outlines come from the City of Austin 2023 impervious cover survey. The drawn
streets keep their nominal widths, so ground the survey calls road but the game
leaves bare is paved up to the kerb. Coordinates are centimetres in the avenue
frame, in panels owned by one building of each block for streaming.
"""

import argparse
import json
import math
from collections import defaultdict

import shapely as sh

from earle_paving import survey as fetch
from twelfth_paving import project, root, uv

region = sh.union_all([
    sh.box(-1188, 789, -391, 1326), sh.box(-1188, 692, -725, 789),
    sh.box(-1160, 640, -838, 692)])
# Kinds match pavingSheets: sidewalk, asphalt, concrete drive, trail.
kinds = {
    'Sidewalk': 0, 'Pavement': 0, 'Patio': 0, 'Courtyard': 0, 'Uncovered Deck': 0,
    'Paved Driveway': 2, 'Paved Parking': 1, 'Paved Alley': 1, 'Trail': 8,
}
# Blocks already fitted by hand along the shared edges.
finished = ('west', 'middle', 'rio', 'county', 'side')
cell = 5
# Axis, open stations and half width of each deck in src/shoalSpans.ts. The
# bridge meshes carry their own walks there.
decks = [
    ((-668, 1216.1), (-738, 1215.2), 9, 60, 13.2), ((-684, 1321.2), (-756, 1319.2), 14, 60, 10.8),
    ((-920, 895.6), (-1000, 902.2), 25, 62, 10.3), ((-858, 769.6), (-930, 765.5), 23, 52, 10.9),
    ((-825.2, 1012), (-824.9, 950), 15, 46, 8.2),
]


def span(start, end, first, last, half):
    line = sh.LineString([start, end])
    return sh.LineString([line.interpolate(first), line.interpolate(last)]).buffer(half, cap_style='flat')


def polygon(rings):
    shape = sh.Polygon()
    for ring in rings:
        p = sh.make_valid(sh.Polygon([project(*q[:2]) for q in ring]))
        shape = shape.symmetric_difference(p)
    return shape


def solid(shape, least=0.0):
    return sh.union_all([p for p in sh.get_parts(shape)
                         if p.geom_type == 'Polygon' and p.area > least])


def panels(shape, points, owner, kind):
    left, top, right, bottom = shape.bounds
    out = points[owner][kind]
    for u in range(math.floor(left / cell) * cell, math.ceil(right), cell):
        for v in range(math.floor(top / cell) * cell, math.ceil(bottom), cell):
            tile = shape & sh.box(u, v, u + cell, v + cell)
            if tile.area < .002:
                continue
            for face in sh.constrained_delaunay_triangles(tile).geoms:
                a, b, d = [(round(x * 100), round(y * 100)) for x, y in face.exterior.coords[:3]]
                cross = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0])
                if abs(cross) < 40:
                    continue
                for p in (a, b, d) if cross < 0 else (a, d, b):
                    out[1].append(out[0].setdefault(p, len(out[0])))


def paving():
    world = json.loads((root / 'public/data/world.json').read_bytes())
    layers = defaultdict(list)
    data = fetch('west-blocks.json')
    kind_of = {row['attributes']['OBJECTID']: row['attributes']['FEATURE'] for row in
               json.loads((root / 'raw/west-blocks.json').read_bytes())['features']}
    for key, rings in data.items():
        shape = polygon(rings) & region
        if shape.area > .2:
            layers[kind_of[key]].append(shape)
    survey = {name: solid(sh.union_all(parts)) for name, parts in layers.items()}

    walls = {b['id']: sh.make_valid(sh.Polygon([uv(*q) for q in b['p']])) for b in world['buildings']}
    walls = {k: p for k, p in walls.items() if p.intersects(region)}
    built = sh.union_all(list(walls.values()))
    lanes, kerbs = [], []
    for road in world['roads']:
        line = sh.LineString([uv(*q) for q in road['p']])
        if road.get('foot') or not line.intersects(region.buffer(12)):
            continue
        # Kerb lip and gutter bands belong to the street mesh.
        lanes.append(line.buffer(road['w'] / 2 + .3, join_style='mitre'))
        kerbs.append(line.buffer(road['w'] / 2 + .9, cap_style='flat', join_style='mitre'))
    lanes = sh.union_all(lanes)
    street = lanes | sh.union_all(kerbs)
    done = []
    laid = [json.loads((root / f'src/data/{name}Paving.json').read_bytes()) for name in finished]
    # The bars at Sixth and Rio Grande keep their own fitted sheets.
    laid += json.loads((root / 'src/data/westSixthHillPaving.json').read_bytes()).values()
    for data in laid:
        for sheets in data.values():
            for s in sheets:
                q = [(s['p'][i] / 100, s['p'][i + 1] / 100) for i in range(0, len(s['p']), 2)]
                faces = sh.polygons([[q[k] for k in s['i'][j:j + 3]] for j in range(0, len(s['i']), 3)])
                done.append(sh.union_all(faces[sh.is_valid(faces)]))
    # Leave a clear edge round walls so the slab never shows indoors.
    free = region - street - built.buffer(-.04) - sh.union_all(done)
    free -= survey.get('Bridge', sh.Polygon()) | sh.union_all([span(*d) for d in decks])

    road = survey['Paved Road'] & free
    bays = road.buffer(-1.7).buffer(1.7, join_style='mitre') & road
    apron = road - bays
    # Canopies and porches the roof survey covers but the City ring leaves out.
    porch = survey['Structure'] & free
    layered = defaultdict(list)
    for name, kind in kinds.items():
        if name in survey:
            layered[kind].append(survey[name] & free)
    layered[0] += [apron, porch]
    layered[1].append(bays)

    points = defaultdict(lambda: defaultdict(lambda: ({}, [])))
    blocks = [b for b in sh.get_parts(region - lanes) if b.area > 60]
    owners = []
    for block in blocks:
        inside = {k: (p & block).area for k, p in walls.items() if p.intersects(block)}
        owners.append(max(inside, key=inside.get) if inside else None)
    taken = sh.Polygon()
    total = 0
    for kind in (0, 2, 8, 1):
        shape = sh.union_all(layered[kind])
        # Tree wells are drawn as grates. Fill them and drop slivers.
        shape = shape.buffer(.12, join_style='mitre').buffer(-.12, join_style='mitre')
        shape = sh.union_all([sh.Polygon(p.exterior, [h for h in p.interiors if sh.Polygon(h).area > 7])
                              for p in sh.get_parts(shape) if p.geom_type == 'Polygon'])
        shape = solid((shape & free) - taken, .4).simplify(.05)
        shape = solid((shape & free) - taken, .4)
        taken |= shape
        total += shape.area
        for block, owner in zip(blocks, owners):
            if owner is None:
                owner = min(walls, key=lambda k: walls[k].distance(block))
            piece = solid(shape & block, .3)
            if piece.area:
                panels(piece, points, owner, kind)
    result = {}
    for owner in sorted(points):
        result[owner] = [dict(kind=k, p=[c for q in pts for c in q], i=idx, rim=[])
                         for k, (pts, idx) in sorted(points[owner].items())]
    print(round(total), 'square metres,', sum(len(s['i']) // 3 for v in result.values() for s in v), 'faces')
    return result



def letters(numbers):
    # Five bits a character, lowest first, read back by src/westBlocksPaving.ts.
    out = []
    for n in numbers:
        while True:
            n, low = n >> 5, n & 31
            out.append(chr(48 + low + (32 if n else 0)))
            if not n:
                break
    return ''.join(out).replace(chr(92), '~')


def packed(sheet):
    order, faces, corners = {}, [], []
    for k in sheet['i']:
        faces.append(len(order) - order.get(k, len(order)))
        order.setdefault(k, len(order))
    last = 0, 0
    for k in order:
        here = sheet['p'][2 * k], sheet['p'][2 * k + 1]
        corners += [2 * d if d >= 0 else -2 * d - 1 for d in (here[0] - last[0], here[1] - last[1])]
        last = here
    return dict(kind=sheet['kind'], p=letters(corners), i=letters(faces))


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    text = json.dumps({k: [packed(s) for s in v] for k, v in paving().items()}, separators=(',', ':')) + '\n'
    path = root / 'src/data/westBlocksPaving.json'
    if parser.parse_args().check:
        assert path.read_text() == text
    else:
        path.write_text(text)
