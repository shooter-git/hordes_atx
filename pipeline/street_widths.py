"""Measure each street of world.json against the City's 2025 paving.

Writes the kerb-to-kerb width and the line through its middle for the streets
that have no fitted plan, and the outlines of the medians. The ends stay where they are: junctions, signals and
the streets that share them are found by those points.
"""
from collections import Counter
from pathlib import Path
import json
import sys

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[1]
raw = root / 'raw/real-austin'
output = root / 'src/data/streetWidths.json'
world = json.loads((root / 'public/data/world.json').read_bytes())
paint = json.loads((root / 'src/data/streetPaint.json').read_bytes())
zone = sh.Polygon(world['boundary']).buffer(60)
sh.prepare(zone)


def place(ring):
    return (np.array(ring)[:, :2] + [97.74, -30.2747]) * [96200, -110980]


paved, islands = [], []
for f in json.loads((raw / 'cover25.json').read_bytes()):
    kind = f['properties']['FEATURE']
    if kind not in ('Paved Road', 'Bridge', 'Median > 10 Feet'):
        continue
    g = f['geometry']
    for part in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
        shape = sh.Polygon(place(part[0]), [place(h) for h in part[1:] if len(h) > 3]).buffer(0)
        if shape.intersects(zone):
            (islands if kind.startswith('Median') else paved).append(shape)


def quarters(shape):
    """One sheet covers most of the city: in pieces a cut across a street is quick."""
    todo, out = list(sh.get_parts(shape)), []
    while todo:
        g = todo.pop()
        a, b, c, d = g.bounds
        if max(c - a, d - b) < 70 or sh.get_num_coordinates(g) < 12:
            out.append(g)
            continue
        x, z = ((a + c) / 2, d) if c - a > d - b else (c, (b + d) / 2)
        for half in (sh.clip_by_rect(g, a, b, x, z), sh.clip_by_rect(g, a if z < d else x, b if x < c else z, c, d)):
            todo += [q for q in sh.get_parts(half) if q.geom_type == 'Polygon' and q.area > .01]
    return out


paved = quarters(sh.union_all(paved))
ground = sh.STRtree(paved)
planted = sh.STRtree(islands)
houses = [sh.Polygon(b['p']).buffer(0) for b in world['buildings']]
walls = sh.STRtree(houses)

streets = []
for n, r in enumerate(world['roads']):
    line = sh.LineString(r['p']) if len(r['p']) > 1 else None
    if r.get('foot') or line is None or line.length < 1:
        continue
    row = paint['roads'].get(str(n), {})
    plan = paint['plans'][row['lanes'][1]] if 'lanes' in row else None
    streets.append((n, r, line, sum(plan[:3]) if plan else 2))
near = sh.STRtree([s[2] for s in streets])


def frame(line, s):
    a, b = line.interpolate(max(0, s - 3)), line.interpolate(min(line.length, s + 3))
    d = np.array([b.x - a.x, b.y - a.y])
    m = line.interpolate(s)
    return np.array([m.x, m.y]), d / (np.hypot(*d) + 1e-9)


def alone(k, s, lo, hi):
    """Whether a second roadway of the street, past an island, has no record of its own."""
    c, d = frame(streets[k][2], s)
    left = np.array([d[1], -d[0]])
    for side, edge in ((1, hi), (-1, -lo)):
        cut = sh.LineString([c + left * side * (edge + .2), c + left * side * (edge + 16)])
        for q in planted.query(cut, 'intersects'):
            part = islands[q].intersection(cut)
            if part.length < 1 or part.distance(sh.Point(cut.coords[0])) > 1:
                continue
            beyond = edge + part.length + .6
            row = sh.LineString([c + left * side * beyond, c + left * side * (beyond + 5)])
            if sum(paved[j].intersection(row).length for j in ground.query(row, 'intersects')) < 4.5:
                continue
            across = sh.LineString([c + left * side * edge, c + left * side * (beyond + 9)])
            if not any(j != k and abs(frame(streets[j][2], streets[j][2].project(sh.Point(row.coords[0])))[1] @ d) > .9
                       for j in near.query(across, 'intersects')):
                return True
    return False


def kerbs(k, s):
    """Both kerbs across a street at s, as distances to its left."""
    n, r, line, lanes = streets[k]
    c, d = frame(line, s)
    left = np.array([d[1], -d[0]])
    cut = sh.LineString([c - left * 24, c + left * 24])
    spans = []
    for q in ground.query(cut, 'intersects'):
        for part in sh.get_parts(paved[q].intersection(cut)):
            if part.geom_type == 'LineString':
                t = (np.array(part.coords) - c) @ left
                spans.append([t.min(), t.max()])
    joined = []
    for lo, hi in sorted(spans):
        if joined and lo < joined[-1][1] + .05:
            joined[-1][1] = max(hi, joined[-1][1])
        else:
            joined.append([lo, hi])
    best = None
    for lo, hi in joined:
        off = max(0, lo, -hi)
        if hi - lo > 4 and off < 6 and (best is None or off < best[0]):
            best = (off, lo, hi)
    if not best:
        return None
    _, lo, hi = best
    # Two roadways on one sheet of asphalt share it by their lanes.
    beside = [(0., lanes)]
    for q in near.query(cut, 'intersects'):
        if q == k:
            continue
        other = streets[q][2]
        hit = other.intersection(cut)
        for p in sh.get_parts(hit):
            if p.geom_type != 'Point':
                continue
            _, e = frame(other, other.project(p))
            at = float((np.array([p.x, p.y]) - c) @ left)
            if abs(e @ d) > .94 and lo - 1 < at < hi + 1 and abs(at) > .8:
                beside.append((at, streets[q][3]))
    beside.sort()
    total, below = sum(b[1] for b in beside), 0
    for at, count in beside:
        if at == 0. and count == lanes:
            return lo + (hi - lo) * below / total, lo + (hi - lo) * (below + count) / total
        below += count
    return lo, hi


out, why, moved = {}, Counter(), []
for k, (n, r, line, lanes) in enumerate(streets):
    if 'bridge' in r or 'IH 35' in (r.get('name') or '') or not zone.contains(line.interpolate(line.length / 2)):
        continue
    size = line.length
    if size < 24:
        why['short'] += 1
        continue
    # Clear of the flare of each junction.
    rim = min(16, size * .3)
    at = np.linspace(rim, size - rim, max(3, int((size - 2 * rim) / 6)))
    cut = [(s, kerbs(k, s)) for s in at]
    cut = [(s, *q) for s, q in cut if q]
    if len(cut) < len(at) * .6:
        why['not paved here'] += 1
        continue
    if sum(alone(k, *q) for q in cut[::3]) > len(cut[::3]) * .4:
        why['two roadways on one record'] += 1
        print('one record:', n, r.get('name'))
        continue
    cut = np.array(cut)
    wide = cut[:, 2] - cut[:, 1]
    width = float(np.median(wide))
    if not 4.5 <= width <= 30:
        why['odd width'] += 1
        continue
    # The usual width, on a middle that bends only as slowly as the kerbs do.
    mid = (cut[:, 1] + cut[:, 2]) / 2
    fair = abs(wide - width) < max(1.2, width * .15)
    if fair.sum() < 2:
        fair[:] = True
    s, mid = cut[fair, 0], mid[fair]
    if abs(np.median(mid)) > 9:
        why['too far aside'] += 1
        continue
    knots = np.linspace(at[0], at[-1], max(2, 1 + round((at[-1] - at[0]) / 45)))
    pull = [float(np.median(mid[np.argsort(abs(s - q))[:max(3, len(s) // len(knots))]])) for q in knots]
    if max(abs(v) for v in pull) < .35 and abs(width - r['w']) < .35:
        why['right already'] += 1
        continue
    bends = [line.project(sh.Point(p)) for p in r['p'][1:-1]]
    points = [r['p'][0]]
    for q in sorted({*knots, *[b for b in bends if at[0] < b < at[-1]]}):
        c, d = frame(line, q)
        points.append(list(c + np.array([d[1], -d[0]]) * np.interp(q, knots, pull)))
    points.append(r['p'][-1])
    fine = sh.LineString(points).simplify(.25)
    # An older outline can stand in today's street. Its walls win.
    band = sh.LineString(list(fine.coords)).buffer(width / 2, cap_style='flat')
    before = line.buffer(r['w'] / 2, cap_style='flat')
    clash = max((houses[q].intersection(band).area - houses[q].intersection(before).area
                 for q in walls.query(band, 'intersects')), default=0)
    if clash > 1.5:
        why['a building stands there'] += 1
        moved.append((round(clash), n, r.get('name'), r['w'], round(width, 1)))
        continue
    out[n] = [round(width * 10), *[round(float(v) * 10) for p in fine.coords for v in p]]
    why['measured'] += 1
# The aerial behind the paving survey leans a viaduct to one side. West Fifteenth
# keeps to the middle of its deck: see pipeline/fifteenth_viaduct.py.
deck = json.loads((root / 'src/data/viaduct.json').read_text())[0]
if deck['road'] in out:
    ends = world['roads'][deck['road']]['p']
    along = [[deck['o'][i] + deck['u'][i] * s for i in (0, 1)] for s in (deck['span'][1], deck['span'][0], deck['span'][0] - 29)]
    out[deck['road']] = [round(deck['kerb'] * 20), *[round(v * 10) for q in (ends[0], [-962.8, -576.6], *along, ends[-1]) for v in q]]
# East of it the two carriageways run on side by side for twenty metres before
# an island parts them. The map joins them in one point at its middle.
loose = {182: [-948.5, -568.2], 428: [-946.3, -575.5]}
for n, q in loose.items():
    if n in out:
        out[n][-2:] = [round(v * 10) for v in q]
# Islands of the city's streets. Interstate 35 has its own ground.
medians = []
for m in islands:
    k = near.nearest(m.centroid)
    if m.area < 6 or 'IH 35' in (streets[k][1].get('name') or '') or streets[k][2].distance(m.centroid) > 25:
        continue
    ring = m.simplify(.2).exterior.coords[:-1]
    if len(ring) > 2:
        medians.append([round(float(v) * 10) for p in ring for v in p])
print(len(medians), 'medians')
print(dict(why))
print('blocked by buildings', sorted(moved, reverse=True)[:25])
ds = [(abs(v[0] / 10 - world['roads'][n]['w']), sh.LineString(world['roads'][n]['p']).length) for n, v in out.items()]
print('changed by more than 1, 2, 5 m:', [round(sum(l for d, l in ds if d > t) / 1000, 1) for t in (1, 2, 5)], 'km')
# By hand: the map has East Second cross Waller Creek beside Red River, where
# the City's aerial of 2025 and today's OpenStreetMap have only a hotel's paved
# drive, some fifteen metres further south. Its start is not a junction of the map.
# The two halves of Martin Luther King by the Blanton Museum meet in the middle of the street, five metres
# south of where the map joins them. No other street and no signal hangs on that point.
free = [1285, 414, 456]
for n in (414, 456):
    out[n][1:3] = [1796, -6598]
out[1285] = [70, 1324, 13455, 1418, 13447, 1645, 13424, 1820, 13404, 2040, 13479, 2257, 13550, 2413, 13594]
# DeLoss Dodds Way's last block bent across the buses' carriageway; read from the aerial of early 2025.
out[759] = [95, 6925, -11693, 7088, -11708, 8346, -11587, 8630, -11560, 8790, -11545, 8890, -11515, 8916, -11457]
# West Third beside the railway from North Lamar to Baylor is a service lane, between the apartments
# and the stones of the track: read from the aerial of January 2025. It ends short of the map's junction.
loose[1065] = [-1599.6, 559]
out[1065] = [55, -14695, 6110, -14916, 6058, -14988, 6027, -15129, 5961, -15345, 5861, -15633, 5738, -15851, 5649, -15996, 5590]
out = dict(sorted(out.items(), key=lambda q: int(q[0])))
text = json.dumps({'count': len(world['roads']), 'loose': [*loose], 'free': free, 'streets': out, 'medians': medians}, separators=(',', ':')) + '\n'
print(len(text), 'bytes')
if '--check' in sys.argv:
    if text != output.read_text():
        raise SystemExit('The street width table is stale.')
else:
    output.write_text(text)
