"""Kerbs and parking bays of Congress Avenue between Sixth and Eleventh, and
the green marks of its bicycle lanes across the junctions above Third.

Writes src/data/upperCongress.json from the City's impervious cover of 2025 and
its list of street markings (raw/real-austin/city, read in December 2026), in
the frame of src/avenuePlan.ts: u across the avenue to the east, v along it to
the south. With --check it only compares.
"""
from pathlib import Path
import json
import sys

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[1]
output = root / 'src/data/upperCongress.json'
c, s = np.cos(.306), np.sin(.306)
# South and north end of each block, the middle of the crossing streets.
blocks = {600: (783.25, 678.02), 700: (678.02, 568.29), 800: (568.29, 457.68), 900: (457.68, 348), 1000: (348, 238.3)}
# From here the kerbs of the last block turn into Eleventh.
turn = 252
# A drive and a loading bay are inside the paved road: the kerb line runs on
# past them, and they are openings in it.
drive = (287.7, 300.3)
loading = (722.4, 749.4)


def frame(ring, map=True):
    x, z = ((np.array(ring)[:, :2] + ([97.74, -30.2747] if map else 0)) * ([96200, -110980] if map else 1)).T
    return np.c_[x * c + z * s, -x * s + z * c]


avenue = sh.box(-80, 235, 20, 800)
road, bays, rounds = [], [], []
for f in json.loads((root / 'raw/real-austin/cover25.json').read_bytes()):
    kind, g = f['properties']['FEATURE'], f['geometry']
    if kind == 'Sidewalk':
        for part in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
            for ring in map(frame, part[1:]):
                a, lo, b, hi = sh.Polygon(ring).bounds
                if -52 < a < b < -40 and 460 < lo < hi < 540 and max(b - a, hi - lo) < 2.6:
                    rounds.append(ring[:-1].mean(0))
    if kind not in ('Paved Road', 'Paved Parking', 'Paved Driveway'):
        continue
    for part in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
        shape = sh.Polygon(frame(part[0]), [frame(h) for h in part[1:] if len(h) > 3]).buffer(0)
        if shape.intersects(avenue):
            (road if kind == 'Paved Road' else bays).append(shape)
road = sh.union_all(road).intersection(avenue)


def kerbs(v):
    """The road's west and east edge at v."""
    for part in sh.get_parts(sh.LineString([(-80, v), (20, v)]).intersection(road)):
        a, _, b, _ = part.bounds
        if a < -35 < b:
            return a, b


def thin(rows, tolerance=.09):
    keep = {0, len(rows) - 1}
    todo = [(0, len(rows) - 1)]
    while todo:
        i, j = todo.pop()
        if j - i < 2:
            continue
        t = (rows[i + 1:j, 0] - rows[i, 0]) / (rows[j, 0] - rows[i, 0])
        off = np.abs(rows[i + 1:j, 1:] - rows[i, 1:] - t[:, None] * (rows[j, 1:] - rows[i, 1:])).max(axis=1)
        k = int(off.argmax())
        if off[k] > tolerance:
            keep.add(i + 1 + k)
            todo += [(i, i + 1 + k), (i + 1 + k, j)]
    return rows[sorted(keep)]


out = {'kerbs': {}, 'bays': []}
for name, (south, north) in blocks.items():
    rows = []
    for v in np.arange(max(north + 9, turn), south - 9.4 + .01, .25):
        a, b = kerbs(v)
        if name == 1000 and drive[0] < v < drive[1]:
            b = None
        if name == 600 and loading[0] < v < loading[1]:
            a = None
        # The rounded corners belong to the crossings.
        rows.append([v, a if a is None or a > -46.2 else -46.2, b if b is None or b < -23.2 else -23.2])
    rows = np.array(rows, float)
    for k in (1, 2):
        gap = np.isnan(rows[:, k])
        rows[gap, k] = np.interp(rows[gap, 0], rows[~gap, 0], rows[~gap, k])
    out['kerbs'][name] = [[round(float(n), 2) for n in row] for row in thin(rows)]

# Bays lie against the kerb. The loading bay is cut from the road.
line = {k: np.array(r) for k, r in out['kerbs'].items()}
edge = lambda v, k: next(np.interp(v, r[:, 0], r[:, k]) for r in line.values() if r[0, 0] - 14 <= v <= r[-1, 0] + 14)
bays.append(sh.box(-60, loading[0], -44.9, loading[1]).intersection(road))
# Corners of brick with a tree part the cars. They slant as the cars do, along
# lines of equal u + v on either side. In the longest bays the survey left out
# only the round well of the tree, and the City's tree list has the trunk up to
# 3.5 m from it: those trees move to their wells.
trees = np.array(json.loads((root / 'public/data/world.json').read_bytes())['trees'])
spots = frame(trees, map=False)
corner = 1.3 * 2 ** .5
wells = []
for bay in bays:
    for bite in sh.get_parts(sh.convex_hull(bay).difference(bay)):
        if bite.area < 1:
            continue
        circle = sh.maximum_inscribed_circle(bite)
        a, lo, b, hi = bay.bounds
        if circle.length > 1.5 and bite.area < 20 and b - a < 7 and hi < 770:
            wells.append(circle.coords[0])
moved = {}
for u, v in wells:
    far = np.hypot(*(spots - (u, v)).T)
    k = int(far.argmin())
    if far[k] < 5:
        moved[k] = (u, v)
print('wells', [(round(u, 1), round(v, 1)) for u, v in wells])
print('moved', {k: [round(float(n), 1) for n in (*spots[k], *p)] for k, p in moved.items()})
for k, p in moved.items():
    spots[k] = p


def around(shape):
    a, _, b, _ = shape.bounds
    if b - a < 7:
        shape = sh.Polygon(shape.exterior)
    for u, v in spots[sh.contains_xy(shape.buffer(1), spots)]:
        shape = shape.difference(sh.Polygon([
            (u - 12, v + 12 - corner), (u + 12, v - 12 - corner), (u + 12, v - 12 + corner), (u - 12, v + 12 + corner)
        ]))
    return shape


for bay in bays:
    for part in sh.get_parts(around(bay)):
        a, lo, b, hi = part.bounds
        west = a < -35
        # Too narrow to park in: the end of a corner.
        if part.area < 11 or part.buffer(-1.05).is_empty or lo < turn or hi > 770 or b - a > 9 or not (abs(edge((lo + hi) / 2, 1 if west else 2) - (b if west else a)) < 1.6):
            continue
        # The game cuts the walks with convex outlines.
        ring = np.array(sh.simplify(sh.convex_hull(part), .2).exterior.coords)[:-1]
        out['bays'].append([round(float(n), 1) for n in ring.ravel()])
# The walk of the 800 block has round wells beside its bays. The trees there move too.
for u, v in rounds:
    far = np.hypot(*(spots - (u, v)).T)
    if far.min() < 5:
        moved[int(far.argmin())] = (u, v)
out['trees'] = [[*trees[k].tolist(), *(round(float(n), 2) for n in p)] for k, p in sorted(moved.items())]
out['bays'].sort(key=lambda p: (p[0] > -35, p[1]))
marks = json.loads((root / 'raw/real-austin/city/Markings_Specialty_Point_Read_Only.json').read_bytes())
marks = marks if 'features' in marks else next(iter(marks.values()))
green = []
for f in marks['features']:
    p = f['properties']
    if not f['geometry'] or p['SPECIALTY_POINT_TYPE'] != 4 or p['LOCATION_STATUS'] in ('REMOVED', 'TEMPORARILY REMOVED'):
        continue
    u, v = frame([f['geometry']['coordinates']])[0]
    # The avenue's middle drifts west on the way down.
    off = abs(u + 33 + (v - 240) * .0062)
    if 300 < v < 1010 and 6.4 < off < 10:
        green.append([round(float(u), 1), round(float(v), 1)])
out['green'] = sorted(green, key=lambda p: (p[1], p[0]))
text = json.dumps(out, separators=(',', ':')) + '\n'
print({k: len(v) for k, v in out['kerbs'].items()}, len(out['bays']), 'bays', len(out['green']), 'marks', len(text), 'bytes')
if '--check' in sys.argv:
    assert output.read_text() == text
else:
    output.write_text(text)
