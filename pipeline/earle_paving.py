"""Cut the two halves of block 0217 and the separate W 12th median."""

import argparse
import hashlib
import json
import urllib.request

import shapely as sh

from twelfth_paving import project, root, sheet


def survey(name='san-antonio-twelfth.json'):
    spec = json.loads((root / 'pipeline/sources.json').read_bytes())['surveyFiles'][name]
    path = root / 'raw' / name
    raw = path.read_bytes() if path.exists() else urllib.request.urlopen(spec['url'], timeout=90).read()
    if hashlib.sha256(raw).hexdigest() != spec['sha256']:
        raise ValueError("Review updated hardscape survey")
    if not path.exists():
        path.write_bytes(raw)
    return {row['attributes']['OBJECTID']: row['geometry']['rings']
            for row in json.loads(raw)['features']}


def survey_shapes(name, bounds):
    rings = survey(name)

    def shape(key):
        polygon = sh.Polygon()
        for ring in rings[key]:
            p = sh.Polygon([tuple(round(t, 3) for t in project(x, y)) for x, y, *_ in ring])
            if p.intersects(bounds):
                polygon = polygon.symmetric_difference(sh.make_valid(p) & bounds)
        return polygon

    return shape


def raised_median(median):
    refuge = sheet(3, median)
    # Use the triangulated edge itself for the vertical curb. This keeps
    # the rim aligned even where a 2 m split crosses a rounded corner.
    edges = set()
    for j in range(0, len(refuge['i']), 3):
        a, b, c = refuge['i'][j:j + 3]
        for left, right in ((a, b), (b, c), (c, a)):
            if (right, left) in edges:
                edges.remove((right, left))
            else:
                edges.add((left, right))
    refuge['rim'] = [i for edge in sorted(edges) for i in edge]
    return refuge


def paving():
    bounds = sh.box(-491, 95, -391, 233)
    shape = survey_shapes('san-antonio-twelfth.json', bounds)
    road = shape(1329705)
    median, north, south = sorted(
        (p for p in sh.get_parts(bounds - road) if p.area > 300),
        key=lambda p: p.centroid.y)
    footprints = sh.union_all([shape(i) for i in (567624, 589406, 590676, 657123, 700362, 732323)])
    block = (north | south) - footprints.buffer(-.04)
    panels = []
    for kind, ids in ((2, [597425, 620872, 546456, 578058]),
                      (1, [474336, 603500]),
                      (0, [711351, 471129, 482923, 635509, 705984, 648284, 600201, 471870])):
        surveyed = sh.union_all([shape(i) for i in ids]).simplify(.015)
        # Join the shop thresholds to the public sidewalk.
        if kind == 0:
            surveyed |= sh.box(-439.5, 220, -417, 226.76)
        panels.append(sheet(kind, block & surveyed))
        block -= surveyed
    # Grass strips include the steep rise behind the Twelfth sidewalk.
    panels.append(sheet(5, block))
    service = road & sh.box(-490, 168, -392, 175)
    panels.append(sheet(1, service))
    # Continue asphalt underneath both tapered ends. The centerline
    # approaches branch before the City's concrete nose begins.
    panels.append(sheet(6, (median.buffer(5.4) & road) - median))
    panels.append(raised_median(median))
    return {'700362': panels}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    text = json.dumps(paving(), separators=(',', ':')) + '\n'
    path = root / 'src/data/earlePaving.json'
    if parser.parse_args().check:
        assert path.read_text() == text
    else:
        path.write_text(text)
