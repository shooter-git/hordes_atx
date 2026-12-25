"""Lots, drives, walks and plazas of the whole map from the City's 2025 paving survey.

Writes src/data/groundCover.json in the form of the blocks along the freeway
(east_avenue.py), for the ground the game leaves bare. Run first:

    python pipeline/street_sources.py
    node bench/paving-map.mjs

The second draws what the game already paves, so nothing is laid twice.
"""
from collections import Counter
from pathlib import Path
import json
import math
import multiprocessing
import sys

import numpy as np
import shapely as sh
from PIL import Image, ImageDraw
from scipy.ndimage import binary_opening

from east_avenue import kinds, lines_, outline, parts, stalls, strip_of

root = Path(__file__).resolve().parents[1]
output = root / 'src/data/groundCover.json'
world = json.loads((root / 'public/data/world.json').read_bytes())
near = sh.Polygon(world['boundary']).buffer(70)
sh.prepare(near)


def place(ring):
    return (np.array(ring)[:, :2] + [97.74, -30.2747]) * [96200, -110980]


def bands(rows, more=0.):
    return [sh.LineString(p).buffer(w / 2 + more, cap_style='flat') for w, p in rows if len(p) > 1]


# What the game lays by hand: all its paving but the streets and mapped walks.
made = root / '.cache/paving'
frame = json.loads(Path(f'{made}.json').read_bytes())
lines = json.loads(Path(f'{made}.lines.json').read_bytes())
step, west, north = frame['step'], frame['x'], frame['z']
size = frame['rows'], frame['cols']
drawn = np.fromfile(f'{made}.bin', np.uint8).reshape(size)
streets, walks = bands(lines['streets']), bands(lines['walks'])
plain = Image.new('L', size[::-1])
for g in streets + walks:
    ImageDraw.Draw(plain).polygon([((x - west) / step, (z - north) / step) for x, z in g.buffer(.6).exterior.coords], fill=1)
own = binary_opening((drawn == 1) & (np.asarray(plain) == 0), np.ones((3, 3)))


def outlines(mask, tile=240):
    """The areas of a map of dots, from the runs in its rows."""
    out = []
    for r in range(0, mask.shape[0], tile):
        for c in range(0, mask.shape[1], tile):
            part = np.pad(mask[r:r + tile, c:c + tile], ((0, 0), (1, 1))).astype(np.int8)
            if not part.any():
                continue
            edge = np.diff(part, axis=1)
            (y, a), (_, b) = np.nonzero(edge == 1), np.nonzero(edge == -1)
            runs = sh.box(west + (c + a) * step, north + (r + y) * step, west + (c + b) * step, north + (r + y + 1) * step)
            out += sh.get_parts(sh.union_all(runs).buffer(.35).simplify(.4)).tolist()
    return out


by_hand = outlines(own)
houses = [sh.make_valid(sh.Polygon(b['p'])).buffer(.02) for b in world['buildings']]
keep = [*by_hand, *houses, *streets, strip_of(world, 140), *[sh.Polygon(p).buffer(0) for p in world['water']]]
kept, walled = sh.STRtree(keep), sh.STRtree(houses)

# The mapped walks are drawn already. What the survey has beyond them is laid beside them.
foot = sh.STRtree(walks)
layers = {k: [] for k in range(4)}
for f in json.loads((root / 'raw/real-austin/cover25.json').read_bytes()):
    kind = 1 if f['properties']['FEATURE'] == 'Sidewalk' else kinds.get(f['properties']['FEATURE'])
    if kind is None:
        continue
    g = f['geometry']
    for part in g['coordinates'] if g['type'] == 'MultiPolygon' else [g['coordinates']]:
        shape = sh.Polygon(place(part[0]), [place(h) for h in part[1:] if len(h) > 3]).buffer(0)
        if near.contains(shape.representative_point()):
            layers[kind].append(shape)


# Sites torn down, or with a building begun or finished, since the survey was
# flown, from the City's permits as read on 24 December 2026. What was surveyed
# there is no longer proof of what is there, so nothing is laid within 12 m.
changed = [
    (-723, 1514),  # 127 S 1st: permitted July 2025, no current picture found
    (32, 1387), (78, 1070),  # the convention center, being rebuilt until 2029
    (-732, 847),  # 401 W 4th, finished 2025
    (106, 1717), (168, 1537), (136, 1592), (103, 2082),  # Rainey Street
    (349, 974), (-3, 968), (-523, 806),  # 512 Sabine, 311 E 5th, 415 Lavaca
    (-943, -91), (-600, -311),  # 812 W 11th, 607 W 14th
    (-403, -946), (-424, -930), (-274, -960), (-223, -997),  # Nueces, San Antonio and Guadalupe
    (-824, -1044), (-827, -1009),  # 1900 to 1904 San Gabriel
    (-428, -1416), (-432, -1441), (-651, -1429), (-935, -1470),  # Rio Grande, W 23rd and W 24th
    (-797, -1721), (-188, -1810),  # 1008 W 25th 1/2, 2610 Hume
]
doubtful = sh.MultiPoint(changed)


def tiles(rows, step=120):
    """Squares of a grid with some of the layer in each: a town's walks are otherwise a single outline."""
    tree = sh.STRtree(rows)
    x0, z0, x1, z1 = sh.total_bounds(rows)
    for x in range(math.floor(x0 / step), math.ceil(x1 / step)):
        for z in range(math.floor(z0 / step), math.ceil(z1 / step)):
            square = x * step, z * step, (x + 1) * step, (z + 1) * step
            wide = square[0] - 1, square[1] - 1, square[2] + 1, square[3] + 1
            found = tree.query(sh.box(*wide))
            if len(found):
                yield tree.geometries[found], wide, square


def solid(g):
    """Repaired, and without the stray lines a repair can leave."""
    return sh.buffer(sh.make_valid(g), 0)


def clear(g, *trees):
    """What is left of a sheet beside everything in the trees."""
    box = [v + d for v, d in zip(g.bounds, (-1, -1, 1, 1))]
    over = [solid(sh.clip_by_rect(t.geometries[t.query(g, 'intersects')], *box)) for t in trees]
    over = np.concatenate(over)
    # On a millimetre grid, so that sheets sharing an edge can be cut from each other.
    return sh.difference(g, sh.union_all(over, grid_size=.001), grid_size=.001) if len(over) else g


def lay(job):
    """The pieces of one sheet or tile that are still to be laid."""
    kind, g = job
    if isinstance(g, tuple):
        found, wide, square = g
        g = sh.clip_by_rect(sh.union_all(sh.make_valid(sh.clip_by_rect(found, *wide))).buffer(.06).simplify(.14), *square)
    if g.is_empty:
        return []
    left = clear(solid(g), *trees)
    left = sh.intersection(solid(left.buffer(-.35).buffer(.35, join_style='mitre')), solid(left), grid_size=.001)
    pieces = []
    for p in parts(left, 5 if kind == 1 else 3):
        q = solid(p.simplify(.25 if kind == 1 else .2))
        into = walled.geometries[walled.query(q, 'intersects')]
        # A coarser line may cut the corner that kept a piece off a wall.
        over = sh.area(sh.intersection(into, q)) > .01
        if over.any():
            q = q.difference(sh.union_all(into[over]))
        # Kept to a decimetre: rounded as an area, no outline crosses itself.
        pieces += parts(sh.set_precision(q, .1), 3)
    return pieces


out, count, area = {}, Counter(), Counter()
used = []
for kind in (3, 0, 1, 2):
    trees = [kept, sh.STRtree(used), *([foot] if kind else [])]
    # Lots stay whole for their rows of stalls.
    whole = sh.get_parts(sh.union_all(layers[kind]).buffer(.06).simplify(.14)) if kind in (0, 3) else tiles(layers[kind])
    with multiprocessing.get_context('fork').Pool(3) as pool:
        laid = [p for pieces in pool.imap(lay, [(kind, g) for g in whole], 16) for p in pieces]
    laid = [p for p in laid if p.distance(doubtful) > 12]
    for p in laid:
        c = p.representative_point()
        row = out.setdefault(f'{math.floor(c.x / 240)},{math.floor(c.y / 240)}', {})
        row.setdefault(str(kind), []).extend(outline(p))
        count[kind] += 1
        area[kind] += p.area
        if kind == 0:
            row.setdefault('s', []).extend(stalls(p))
    used += [p.buffer(-.02) for p in laid]
for key, row in out.items():
    corner = [int(v) * 2400 for v in key.split(',')]
    for kind in '0123':
        if kind in row:
            row[kind] = lines_(row[kind], corner)
text = json.dumps(out, separators=(',', ':')) + '\n'
print(len(out), 'cells', len(text), 'bytes', dict(count), {k: round(v) for k, v in area.items()},
      sum(s[3] for r in out.values() for s in r.get('s', [])), 'stall lines')
print({k: sum(len(r.get(k, '')) for r in out.values()) for k in '0123'})
if '--check' in sys.argv:
    if text != output.read_text():
        raise SystemExit('The ground cover is stale.')
else:
    output.write_text(text)
