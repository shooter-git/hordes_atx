"""Compare the game's top-down extrusion outlines to the City's raw footprints.

Usage: python tests/check_overlay.py [--root PATH] [--out PATH]
Requires numpy and shapely >=2. Run after GIS fetch and world build.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from shapely import LineString, Polygon, hausdorff_distance, prepare

# Feet, independent targets. See ACCURACY.md for the building sources.
HEIGHTS = dict(capitol=302.6, ut=307, waterline=1025, sixth=875, austonian=683,
               frost=516, independent=690, block185=594, travis=562, seaholm=341, westgate=261, union24=320,
               colorado=446, third_shoal=387, monarch=323)


def source_footprints(root, model):
    raw = root / 'raw'
    if (raw / 'towers.json').exists():
        osm = json.loads((raw / 'towers.json').read_bytes())['elements']
        nodes = {n['id']: (n['lon'], n['lat']) for n in osm if n['type'] == 'node'}
        for way in osm:
            key = 'osm-' + str(way['id'])
            if way['type'] == 'way' and key in model:
                ring = np.array([nodes[n] for n in way['nodes']])
                yield key, (ring - [-97.74, 30.2747]) * [96200, -110980]
    for file in sorted(raw.glob('buildings-[0-9]*.geojson')):
        for feature in json.loads(file.read_bytes())['features']:
            key = str(feature['properties']['OBJECTID'])
            geometry = feature['geometry']
            multi = geometry['type'] == 'MultiPolygon'
            shapes = geometry['coordinates'] if multi else [geometry['coordinates']]
            for i, shape in enumerate(shapes):
                outline = np.asarray(shape[0])[:, :2]
                coords = (outline - [-97.74, 30.2747]) * [96200, -110980]
                yield (f'{key}-{i}' if multi else key), coords


def draw_overlay(path, source, model):
    # One SVG unit per metre, shared origin. Green is model, red is provider.
    # Perfect alignment adds to yellow. Source includes unmatched records.
    points = np.concatenate(list(model.values()))
    x, y = np.floor(points.min(axis=0) - 10).astype(int)
    w, h = np.ceil(points.max(axis=0) - [x, y] + 10).astype(int)
    with path.open('w') as f:
        print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{x} {y} {w} {h}">', file=f)
        print(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="black"/>', file=f)
        for data, color in [(source, 'red'), (model, 'lime')]:
            print(f'<g fill="none" stroke="{color}" stroke-width=".6" style="mix-blend-mode:screen">', file=f)
            for ring in data.values():
                low, high = ring.min(axis=0), ring.max(axis=0)
                if high[0] < x or high[1] < y or low[0] > x + w or low[1] > y + h:
                    continue
                coords = ' '.join(f'{a:.2f},{b:.2f}' for a, b in ring)
                print(f'<polygon points="{coords}"/>', file=f)
            print('</g>', file=f)
        print('</svg>', file=f)


def run(root, out):
    world = json.loads((root / 'public/data/world.json').read_bytes())
    buildings = world['buildings']
    boundary = Polygon(world['boundary'])
    prepare(boundary)
    model = {str(b['id']): np.asarray(b['p']) for b in buildings}
    if len(model) != len(buildings) or not buildings:
        raise ValueError('Missing buildings or duplicate IDs')
    source = dict(source_footprints(root, model))
    if not source:
        raise FileNotFoundError('Fetch City GIS cache first')
    out.mkdir(exist_ok=True, parents=True)
    draw_overlay(out / 'overlay.svg', source, model)
    missing = sorted(model.keys() - source.keys())
    newer = [Polygon(p) for k,p in source.items() if k.startswith('osm-')]
    omitted, replaced = [], []
    for key in source.keys() - model.keys():
        shape = Polygon(source[key])
        if boundary.intersects(shape):
            target = replaced if any(shape.intersection(p).area > .1 * shape.area for p in newer) else omitted
            target.append(key)
    errors = {}
    for key in model.keys() & source.keys():
        ring = model[key]
        # Sample both directions, including quarter points on every edge.
        errors[key] = float(hausdorff_distance(
            LineString(np.vstack([ring, ring[0]])), LineString(source[key]), densify=.25))
    failed = {key: error for key, error in errors.items() if not error < 1}
    towers = {b.get('landmark'): b['h'] for b in buildings if b.get('landmark')}
    towers['seaholm'] = next((b['h'] for b in buildings if b['id'] == '125542'), 0)
    towers['travis'] = next((b['h'] for b in buildings if b['id'] == '681625'), 0)
    towers['westgate'] = next((b['h'] for b in buildings if b['id'] == '507192'), 0)
    towers['union24'] = next((b['h'] for b in buildings if b['id'] == '470235'), 0)
    for key, oid in {'colorado':'463431','third_shoal':'490441','monarch':'271967'}.items():
        towers[key] = next((b['h'] for b in buildings if b['id'] == oid), 0)
    heights = {key: round((towers.get(key, 0) / (ft * .3048) - 1) * 100, 4)
               for key, ft in HEIGHTS.items()}
    summary = dict(modelFootprints=len(model), matched=len(errors),
                   unmatched=len(missing), outside=len(source.keys()-model.keys())-len(omitted)-len(replaced),
                   replacedInPlay=len(replaced), omittedInPlay=len(omitted),
                   overTolerance=len(failed), maxMeters=max(errors.values(), default=None),
                   towerErrorPercent=heights)
    print(json.dumps(summary, indent=2))
    (out / 'overlay.json').write_text(json.dumps(dict(
        summary=summary, failed=failed, unmatched=missing, omitted=omitted, replaced=replaced), indent=2))
    if missing or failed or omitted or any(abs(error) > 3 for error in heights.values()):
        raise SystemExit('Footprint or height outside tolerance')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--root', type=Path, default=Path('.'))
    parser.add_argument('--out', type=Path, default=Path('test-results'))
    args = parser.parse_args()
    run(args.root, args.out)
