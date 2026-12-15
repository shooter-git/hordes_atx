"""Stand-alone OSM usage crosswalk. Do not export names or address tags."""
from pathlib import Path
import csv, json
import shapely as sh

root = Path(__file__).resolve().parents[1]
objects = json.loads((root / 'public/data/world.json').read_bytes())['buildings']
footprints = sh.STRtree([sh.Polygon(b['p']) for b in objects])
groups = {
    'deck': 'parking garage parking_space',
    'venue': 'music_venue theatre cinema nightclub bar pub events_venue',
    'shop': 'retail cafe restaurant fast_food',
    'civic': 'library university college school public government courthouse',
    'worship': 'church cathedral place_of_worship chapel',
    'residential': 'hotel apartments residential detached house',
    'office': 'office bank commercial'
}
matches = {}
for area in ('north', 'towers', 'train', 'east-sixth', 'west-sixth'):
    elements = json.loads((root / f'raw/{area}.json').read_bytes())['elements']
    points = {n['id']: ((n['lon'] + 97.74)*96200, (30.2747 - n['lat'])*110980)
              for n in elements if n['type'] == 'node'}
    for way in elements:
        tags = way.get('tags', {})
        kind = tags.get('building', 'no')
        if way['type'] != 'way' or kind in ('no','roof','construction','proposed'):
            continue
        nodes = way['nodes']
        if len(nodes) < 4 or nodes[0] != nodes[-1]:
            continue
        use = next((g for g, kinds in groups.items()
                    if kind in kinds.split() or tags.get('amenity') in kinds.split()), '')
        if not use and 'roof:shape' not in tags and 'building:colour' not in tags:
            continue
        poly = sh.Polygon([points[i] for i in nodes])
        if not poly.is_valid or poly.area < 20:
            continue
        for i in footprints.query(poly, predicate='intersects'):
            b = objects[i]
            if b.get('landmark'):
                continue
            f = footprints.geometries[i]
            score = poly.intersection(f).area / poly.union(f).area
            if score < .6 or score <= matches.get(b['id'], (0,))[0]:
                continue
            matches[b['id']] = (score, way['id'], way['version'], area, use,
                                tags.get('roof:shape',''), tags.get('roof:colour',''),
                                tags.get('building:colour',''))
data = {}
with (root / 'docs/exteriors.csv').open('w') as output:
    writer = csv.writer(output, lineterminator='\n')
    writer.writerow(['building_id', 'overlap', 'way_id', 'version', 'extract',
                     'use', 'roof_shape', 'roof_color', 'wall_color'])
    for key, (score, *record) in sorted(matches.items()):
        writer.writerow([key, round(score,4), *record])
        data[key] = dict((k,v) for k,v in zip(('use','roof','tile','paint'), record[3:]) if v)
(root / 'src/data/exteriors.json').write_text(json.dumps(data, separators=(',',':'))+'\n')
print('Matched',len(data),'exteriors')
