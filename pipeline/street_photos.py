"""Which block faces of the map can be seen in open street photographs, and how recently.

Asks Mapillary (CC BY-SA) where its photographs stand and look, keeps that in
raw/real-austin/photos, and writes docs/real-austin-streets.csv: one row for
each side of each block. Photographs are for looking at; none is kept here.

    python pipeline/street_photos.py [--check]

The access token is read from ~/.config/hordes-atx/mapillary-token and sent as
a header to that one service only.
"""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
import csv
import io
import json
import sys
import time

import numpy as np
import shapely as sh
from scipy.spatial import cKDTree

root = Path(__file__).resolve().parents[1]
output = root / 'docs/real-austin-streets.csv'
kept = root / 'raw/real-austin/photos/mapillary.json'
world = json.loads((root / 'public/data/world.json').read_bytes())
edge = sh.Polygon(world['boundary'])
sh.prepare(edge)
fields = 'id,captured_at,computed_geometry,geometry,computed_compass_angle,compass_angle,is_pano,creator'


def lonlat(x, z):
    return x / 96200 - 97.74, 30.2747 - z / 110980


def ask(square, token):
    x, z, size = square
    west, north = lonlat(x, z)
    east, south = lonlat(x + size, z + size)
    url = 'https://graph.mapillary.com/images?' + urlencode(
        dict(fields=fields, limit=2000, bbox=f'{west:.6f},{south:.6f},{east:.6f},{north:.6f}'))
    for wait in (2, 6, 15, 0):
        try:
            with urlopen(Request(url, headers={'User-Agent': 'open-data-reader', 'Authorization': 'OAuth ' + token}),
                         timeout=90) as r:
                return json.load(r)['data']
        except (HTTPError, URLError, TimeoutError) as error:
            code = getattr(error, 'code', 0)
            if code in (401, 403):
                raise SystemExit(f'Mapillary refused the token ({code}).') from None
            if code in (400, 500) and size > 60:
                return None  # too many photographs for one question
            time.sleep(wait)
    raise SystemExit(f'No answer for the square at {x}, {z}.')


def fetch():
    """Every photograph in the edge of play. Answers are kept as they come, so a stopped run goes on."""
    token = (Path.home() / '.config/hordes-atx/mapillary-token').read_text().strip()
    answers = kept.with_name('answers')
    answers.mkdir(parents=True, exist_ok=True)

    def get(square):
        path = answers / '{:g}_{:g}_{:g}.json'.format(*square)
        if not path.exists():
            path.write_text(json.dumps(ask(square, token)))
        return json.loads(path.read_bytes())

    squares = [(x, z, 150) for x in range(-1950, 1500, 150) for z in range(-1650, 3150, 150)
               if edge.intersects(sh.box(x, z, x + 150, z + 150))]
    found, asked = {}, 0
    with ThreadPoolExecutor(4) as pool:
        while squares:
            again, from_ = [], time.time()
            for (x, z, size), rows in zip(squares, pool.map(get, squares)):
                asked += 1
                if (rows is None or len(rows) >= 2000) and size > 20:
                    h = size / 2
                    again += [(x, z, h), (x + h, z, h), (x, z + h, h), (x + h, z + h, h)]
                for r in rows or []:
                    lon, lat = (r.get('computed_geometry') or r['geometry'])['coordinates']
                    heading = r.get('computed_compass_angle', r.get('compass_angle'))
                    found[r['id']] = [round((lon + 97.74) * 96200, 1), round((30.2747 - lat) * 110980, 1),
                                      None if heading is None else round(heading, 1), r['captured_at'] // 1000,
                                      int(bool(r.get('is_pano'))), (r.get('creator') or {}).get('username', '')]
            print(len(squares), 'squares in', round(time.time() - from_), 's,', len(found), 'photographs', flush=True)
            squares = again
    kept.write_text(json.dumps(found))
    print(asked, 'questions,', len(found), 'photographs')


def faces():
    """The two sides of every street between junctions, as points along the building fronts."""
    for i, road in enumerate(world['roads']):
        line = sh.LineString(road['p']) if len(road['p']) > 1 else None
        if line is None or line.length < 25 or road.get('foot') or road['w'] < 6 or 'IH 35' in (road.get('name') or ''):
            continue
        if not edge.contains(line.interpolate(.5, normalized=True)):
            continue
        n = max(2, round(line.length / 12))
        at = (np.arange(n) + .5) * line.length / n
        here = sh.get_coordinates(sh.line_interpolate_point(line, at))
        ahead = sh.get_coordinates(sh.line_interpolate_point(line, np.minimum(at + 1, line.length))) - \
            sh.get_coordinates(sh.line_interpolate_point(line, np.maximum(at - 1, 0)))
        ahead /= np.linalg.norm(ahead, axis=1)[:, None]
        for side in (-1, 1):
            out = np.c_[-ahead[:, 1], ahead[:, 0]] * side
            yield i, road, line, out, here + out * (road['w'] / 2 + 6)


if __name__ == '__main__':
    if not kept.exists():
        fetch()
    rows = [(k, *v) for k, v in json.loads(kept.read_bytes()).items() if v[2] is not None or v[4]]
    where = np.array([r[1:3] for r in rows])
    look = np.radians([r[3] or 0 for r in rows])
    look = np.c_[np.sin(look), -np.cos(look)]
    year = np.array([time.gmtime(r[4]).tm_year for r in rows])
    pano = np.array([bool(r[5]) for r in rows])
    tree = cKDTree(where)
    table, length = [], Counter()
    for i, road, line, out, points in faces():
        newest = []
        for p, n in zip(points, out):
            near = np.array(tree.query_ball_point(p, 45), int)
            if len(near):
                to = p - where[near]
                far = np.linalg.norm(to, axis=1)
                to /= np.maximum(far, .1)[:, None]
                # From the street, with the front inside the picture and not seen edge on.
                good = (far > 3) & (to @ n > .26) & (pano[near] | ((to * look[near]).sum(1) > .79))
                near = near[good]
            newest.append(year[near].max() if len(near) else 0)
        newest = np.array(newest)
        seen = (newest > 0).mean()
        state = 'seen' if seen >= .75 else 'partly' if seen else 'not'
        middle = line.interpolate(.5, normalized=True)
        square = chr(65 + int((middle.x + 3150) // 300)) + str(int((middle.y + 1650) // 300) + 1)
        x, z = out[len(out) // 2]
        facing = ('north' if z > 0 else 'south') if abs(z) > abs(x) else ('west' if x > 0 else 'east')
        year_ = int(np.median(newest[newest > 0])) if seen else ''
        table.append([square, road.get('name', ''), round(middle.x), round(middle.y), facing, round(line.length),
                      state, round(100 * seen), year_])
        age = 'since 2023' if state != 'not' and year_ >= 2023 else '2020 to 2022' if state != 'not' and year_ >= 2020 else 'older'
        length[state, age if state != 'not' else ''] += line.length
    table.sort(key=lambda r: (r[0][0], int(r[0][1:]), r[1], r[3], r[2], r[4]))
    text = io.StringIO()
    out = csv.writer(text, lineterminator='\n')
    out.writerow(['square', 'street', 'x', 'z', 'front_faces', 'metres', 'photographs', 'percent', 'year'])
    out.writerows(table)
    total = sum(length.values())
    print(len(rows), 'photographs,', len(table), 'block faces,', round(total / 1000), 'km')
    for k, v in sorted(length.items()):
        print(*k, f'{v / 1000:.1f} km, {100 * v / total:.0f}%')
    if '--check' in sys.argv:
        if text.getvalue() != output.read_text():
            raise SystemExit('The street table is stale.')
    else:
        output.write_text(text.getvalue())
