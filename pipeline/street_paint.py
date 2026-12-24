"""Lane plan and surveyed pavement markings for each street of world.json.

Crosswalks, stop lines, arrows, symbols and stall marks are the City's own
inventory, at the City's positions. Lane counts, directions and cycle lanes
come from OpenStreetMap. Whether a street has lane lines at all is the City's
long-line inventory. Nothing here is traced from imagery.
"""
from collections import Counter, defaultdict
from pathlib import Path
import json
import math
import sys

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[1]
raw = root / 'raw/real-austin'
output = root / 'src/data/streetPaint.json'
world = json.loads((root / 'public/data/world.json').read_bytes())
zone = sh.Polygon(world['boundary']).buffer(4)


def place(p):
    return ((p[0] + 97.74) * 96200, (30.2747 - p[1]) * 110980)


def city(name):
    layers = json.loads((raw / f'city/{name}.json').read_bytes())
    for layer in layers.values():
        for f in layer['features']:
            g, p = f['geometry'], f['properties']
            if not g or (p.get('LOCATION_STATUS') or 'ACTIVE').upper() != 'ACTIVE':
                continue
            parts = g['coordinates'] if g['type'].startswith('Multi') else [g['coordinates']]
            for part in parts:
                yield p, [place(q) for q in part] if g['type'].endswith('LineString') else place(part)


def heading(line, s):
    a = line.interpolate(max(0, s - 3))
    b = line.interpolate(min(line.length, s + 3))
    d = np.array([b.x - a.x, b.y - a.y])
    return d / (np.hypot(*d) + 1e-9)


# --- streets -----------------------------------------------------------------
kinds = {'primary', 'secondary', 'tertiary', 'residential', 'unclassified', 'busway', 'living_street',
         'primary_link', 'secondary_link', 'tertiary_link', 'service'}
ways = []
for e in json.loads((raw / 'roads.json').read_bytes())['elements']:
    t = e.get('tags', {})
    if t.get('highway') in kinds and len(e.get('geometry', [])) > 1:
        ways.append((t, sh.LineString([place((q['lon'], q['lat'])) for q in e['geometry']])))
tree = sh.STRtree([w[1] for w in ways])
lined = sh.STRtree([sh.LineString(l) for _, l in city('Markings_Long_Line_Read_Only')])
streets = [(n, r, sh.LineString(r['p'])) for n, r in enumerate(world['roads'])
           if not r.get('foot') and len(r['p']) > 1]
streets = [s for s in streets if s[2].length > 1 and zone.intersects(s[2])]


def whole(v):
    try:
        return int(float(v))
    except (TypeError, ValueError):
        return None


def parallel(grid, lines, p, d, reach, least=.92):
    """The nearest line that runs along d at p, and which way it runs."""
    best = None
    for k in grid.query(p.buffer(reach), 'intersects'):
        line = lines[k]
        c = float(heading(line, line.project(p)) @ d)
        off = line.distance(p)
        if abs(c) >= least and (best is None or off < best[0]):
            best = (off, k, c)
    return best


# Cycle lanes on the left and right of a way in its own direction.
def cycle(t):
    out = []
    for side in ('left', 'right'):
        v = t.get(f'cycleway:{side}') or t.get('cycleway:both') or (t.get('cycleway') if side == 'right' or t.get('oneway') != 'yes' else None)
        b = t.get(f'cycleway:{side}:buffer') or t.get('cycleway:both:buffer')
        out.append(0 if v not in ('lane', 'track') else 2 if v == 'track' or b not in (None, 'no') else 1)
    return out


def plan(t, with_way, striped):
    """[lanes along, against, shared turn lanes, cycle left, cycle right, lines]"""
    one = t.get('oneway') in ('yes', '-1')
    n = whole(t.get('lanes'))
    if one:
        a, b, c = n or 1, 0, 0
        if t['oneway'] == '-1':
            a, b = b, a
    else:
        c = whole(t.get('lanes:both_ways')) or 0
        a, b = whole(t.get('lanes:forward')), whole(t.get('lanes:backward'))
        n = n or 2
        if a is None and b is None:
            if n % 2 and not c and n > 1:
                c = 1
            a = b = max(1, (n - c) // 2)
        elif a is None:
            a = max(1, n - c - b)
        elif b is None:
            b = max(1, n - c - a)
    left, right = cycle(t)
    if with_way < 0:
        a, b, left, right = b, a, right, left
    return (a, b, c, left, right, int(striped or left + right > 0))


# Kerb parking by the City's own count of spaces: 1 parallel, 2 nose in, 3 backed in.
spaces, bays = [], []
layer = json.loads((raw / 'city/Parking_Inventory.json').read_bytes())['Parking_Spaces']
for f in layer['features']:
    p = f['properties']
    if not f['geometry'] or 'onstruction' in (p.get('STATUS') or '') or ' LOT' in (p.get('BLOCK_NAME') or '').upper():
        continue
    kind = (p.get('PARKING_SUBTYPE') or '').lower()
    spaces.append(sh.Point(*place(f['geometry']['coordinates'])))
    bays.append(3 if 'back' in kind else 2 if 'head' in kind else 1)
space_tree = sh.STRtree(spaces)


def parked(p, d):
    """Parking on the left and right of a street at p, seen along d."""
    seen = [Counter(), Counter()]
    for k in space_tree.query(p.buffer(13), 'intersects'):
        x, y = spaces[k].x - p.x, spaces[k].y - p.y
        side = x * -d[1] + y * d[0]
        if abs(x * d[0] + y * d[1]) < 6 and 1.5 < abs(side):
            seen[int(side > 0)][bays[k]] += 1
    return tuple(c.most_common(1)[0][0] if c else 0 for c in seen)


# A bus lane keeps to the right-hand kerb. The City lays it red in the centre:
# between the first and last red word or arrow of San Jacinto, Trinity and
# Fifth, and south of 17th on Guadalupe and of 15th on Lavaca by its own
# aerial of January 2025.
red = defaultdict(list)
for p, q in city('Markings_Specialty_Point_Read_Only'):
    if p['COLOR'] == 'Red' and p['SPECIALTY_POINT_TYPE'] in (1, 2):
        point = sh.Point(*q)
        red[min(streets, key=lambda s: s[2].distance(point))[1].get('name')].append(q[1] if q[0] > -1000 else q[0])
reds = {name: (min(v) - 40, max(v) + 40) for name, v in red.items() if len(v) > 5}
north = {'GUADALUPE ST': -560, 'LAVACA ST': -323}


def buses(t, name, p):
    if t.get('oneway') != 'yes':
        return 0
    if name in reds and reds[name][0] < (p.y if p.x > -1000 else p.x) < reds[name][1]:
        return 2
    if any(t.get(k) for k in ('lanes:bus', 'lanes:bus:forward')):
        return 2 if p.y > north.get(name, 1e9) else 1
    return 0


lines = [w[1] for w in ways]
main = [w for w in ways if w[0]['highway'] != 'service']
main_lines = [w[1] for w in main]
main_tree = sh.STRtree(main_lines)
plans, table = {}, {}
length = Counter()
for n, r, g in streets:
    runs = []
    count = max(1, round(g.length / 4))
    for i in range(count):
        s = (i + .5) * g.length / count
        p, d = g.interpolate(s), heading(g, s)
        hit = parallel(main_tree, main_lines, p, d, 12) or parallel(tree, lines, p, d, 8)
        if not hit:
            runs.append(None)
            continue
        source = main if parallel(main_tree, main_lines, p, d, 12) else ways
        striped = parallel(lined, lined.geometries, p, d, 9) is not None
        runs.append((*plan(source[hit[1]][0], hit[2], striped), *parked(p, d), buses(source[hit[1]][0], r.get('name'), p)))
    known = [q for q in runs if q]
    if not known:
        length['unmatched'] += g.length
        continue
    # A crossing way or a short link isn't a change of lanes.
    usual = Counter(known).most_common(1)[0][0]
    runs = [q or usual for q in runs]
    calm = [Counter(runs[max(0, i - 2):i + 3]).most_common(1)[0][0] for i in range(count)]
    out = []
    for i, q in enumerate(calm):
        if out and out[-1][1] == q:
            continue
        out.append([round(i * g.length / count), q])
    if len(out) > 1 and out[1][0] < 10:
        out = [[0, out[1][1]], *out[2:]]
    table[n] = out
    length['one way' if not (out[0][1][0] and out[0][1][1]) else 'two way'] += g.length
    if any(q[5] for _, q in out):
        length['with lane lines'] += g.length

# --- surveyed marks ----------------------------------------------------------
street_tree = sh.STRtree([s[2] for s in streets])


def owner(p, d=None, reach=16):
    """The street a mark lies on: nearest by its share of the half width."""
    best = None
    for k in street_tree.query(p.buffer(reach), 'intersects'):
        n, r, g = streets[k]
        s = g.project(p)
        h = heading(g, s)
        if d is not None and abs(float(h @ d)) < .8:
            continue
        off = g.distance(p) / max(3, r['w'] / 2)
        if best is None or off < best[0]:
            best = (off, n, s, h, k)
    return best




def dm(v):
    return round(float(v) * 10)


# Rows are decimetres along a street and to its left, as downtown.ts lays it.
marks = defaultdict(lambda: defaultdict(list))
lost = Counter()
stops = []
for p, line in city('Markings_Short_Line_Read_Only'):
    a, b = np.array(line[0]), np.array(line[-1])
    size = float(np.hypot(*(b - a)))
    mid = sh.Point(*((a + b) / 2))
    if not zone.contains(mid):
        continue
    kind = {'CROSSWALK': 'walk', 'STOP_LINE': 'stop', 'YIELD_LINE': 'yield'}.get(p['SHORT_LINE_TYPE'])
    if not kind or not 1.5 < size < 45:
        lost[p['SHORT_LINE_TYPE']] += 1
        continue
    across = np.array([-(b - a)[1], (b - a)[0]]) / size
    hit = owner(mid, across, 14)
    if not hit:
        lost[kind] += 1
        continue
    if kind == 'stop':
        stops.append((hit[1], hit[2]))
    h, foot = hit[3], streets[hit[4]][2].interpolate(hit[2])
    row = [dm(v) for q in (a, b) for v in (
        hit[2] + (q[0] - foot.x) * h[0] + (q[1] - foot.y) * h[1],
        (foot.x - q[0]) * -h[1] + (foot.y - q[1]) * h[0])]
    if row[1] > row[3]:
        row = row[2:] + row[:2]
    if kind == 'walk' and p['SUBTYPE'] == 'TRANSVERSE':
        kind = 'lines'
    marks[hit[1]][kind].append(row)

by_street = defaultdict(list)
for n, s in stops:
    by_street[n].append(s)
arrows = {1: 'through', 2: 'left', 3: 'right', 4: 'sides', 5: 'all', 6: 'left-through', 7: 'right-through',
          11: 'bike-arrow', 12: 'bike-arrow'}
symbols = {1: 'rider', 2: 'sharrow', 3: 'rider', 5: 'chevron'}
words = {4: 'only', 10: 'bus'}
pads = {1: 'pad', 2: 'pad', 6: 'pads'}
stalls = {1: 'L', 2: 'T', 3: 'stall'}
for p, q in city('Markings_Specialty_Point_Read_Only'):
    point = sh.Point(*q)
    if not zone.contains(point):
        continue
    sub = p['SPECIALTY_POINT_SUB_TYPE']
    kind = {1: words, 2: arrows, 3: symbols, 4: pads, 5: stalls}.get(p['SPECIALTY_POINT_TYPE'], {}).get(sub)
    if not kind:
        lost[('point', p['SPECIALTY_POINT_TYPE'], sub)] += 1
        continue
    hit = owner(point, None, 14)
    if not hit:
        lost[kind] += 1
        continue
    _, n, s, h, k = hit
    lanes = next((q for at, q in reversed(table.get(n, [])) if at <= s), None)
    foot = streets[k][2].interpolate(s)
    # Side of the street, positive on the right of its own direction.
    side = (point.x - foot.x) * -h[1] + (point.y - foot.y) * h[0]
    if lanes and not lanes[1]:
        way = 1
    elif lanes and not lanes[0]:
        way = -1
    elif abs(side) > 1.2:
        way = 1 if side > 0 else -1
    else:
        # In the turn lane beside the centre line the next stop line decides.
        ahead = [t - s for t in by_street[n] if abs(t - s) < 70]
        way = 1 if ahead and min(ahead, key=abs) > 0 else -1 if ahead else 1
    marks[n]['marks'].append([kind, dm(s), dm(-side), way])

streets_by = {n: g for n, r, g in streets}
names = sorted({m[0] for v in marks.values() for m in v['marks']})
plans = sorted({q for out in table.values() for _, q in out})
result = {'count': len(world['roads']), 'names': names, 'plans': plans, 'roads': {}}
for n, r, g in streets:
    row = {}
    if n in table:
        row['lanes'] = [v for at, q in table[n] for v in (at, plans.index(q))]
    for key in ('walk', 'lines', 'stop', 'yield'):
        if marks[n][key]:
            row[key] = [v for m in sorted(marks[n][key]) for v in m]
    if marks[n]['marks']:
        row['marks'] = [v for m in sorted(marks[n]['marks']) for v in (names.index(m[0]), *m[1:])]
    if row:
        result['roads'][n] = row
lanes = Counter()
for n, out in table.items():
    ends = [at for at, _ in out[1:]] + [streets_by[n].length]
    for (at, q), to in zip(out, ends):
        lanes[q[8]] += to - at
print(reds)
print('bus lanes', round(lanes[1]), 'plain and', round(lanes[2]), 'red metres')
text = json.dumps(result, separators=(',', ':')) + '\n'
kinds = Counter(m[0] for v in marks.values() for m in v['marks'])
print({k: sum(len(v[k]) for v in marks.values()) for k in ('walk', 'lines', 'stop', 'yield')}, dict(kinds))
print({k: round(v) for k, v in length.items()}, 'metres;', len(plans), 'lane plans;', len(text), 'bytes')
print('left out', dict(lost))
if '--check' in sys.argv:
    if text != output.read_text():
        raise SystemExit('The street paint table is stale.')
else:
    output.write_text(text)
