"""Fetch the open data behind street_paint.py and street_widths.py into raw/real-austin.

City of Austin layers and an OpenStreetMap extract, for the edge of play.
A file that is already there is kept: move it aside to refresh it. The City's
records name the staff who edited them, so raw files stay out of Git.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from urllib.parse import quote, urlencode
from urllib.request import Request, urlopen
import json

root = Path(__file__).resolve().parents[1]
raw = root / 'raw/real-austin'
source = json.loads((root / 'pipeline/sources.json').read_bytes())['streetPaint']
edge = json.loads((root / 'public/data/world.json').read_bytes())['boundary']
xs, zs = zip(*edge)
box = [min(xs) / 96200 - 97.7406, 30.2741 - max(zs) / 110980, max(xs) / 96200 - 97.7394, 30.2753 - min(zs) / 110980]


def get(url, fields=None):
    data = urlencode(fields).encode() if fields else None
    with urlopen(Request(url, data, {'User-Agent': 'open-data-reader'}), timeout=120) as r:
        return json.load(r)


def layer(name):
    path = raw / f'city/{name}.json'
    if path.exists():
        return
    service, out = source['services'] + quote(name) + '/FeatureServer', {}
    for item in get(service + '?f=json').get('layers', []):
        url, rows = f"{service}/{item['id']}", []
        while True:
            page = get(url + '/query', dict(
                where='1=1', geometry=','.join(map(str, box)), geometryType='esriGeometryEnvelope', inSR=4326,
                outSR=4326, outFields='*', resultOffset=len(rows), resultRecordCount=1000, f='geojson'))
            rows += page['features']
            if not page['features'] or not (page.get('exceededTransferLimit') or
                                            page.get('properties', {}).get('exceededTransferLimit')):
                break
        out[item['name']] = {'features': rows}
    path.write_text(json.dumps(out))
    print(name, {k: len(v['features']) for k, v in out.items()})


(raw / 'city').mkdir(parents=True, exist_ok=True)
with ThreadPoolExecutor(4) as pool:
    list(pool.map(layer, source['layers']))
if not (raw / 'roads.json').exists():
    west, south, east, north = box
    query = f'[out:json][timeout:90];way["highway"]({south},{west},{north},{east});out tags geom;'
    (raw / 'roads.json').write_text(json.dumps(get(source['overpass'], {'data': query})))


def paving(tile):
    """One of 64 tiles of the impervious cover survey: the whole map is too much for one answer."""
    i, j = tile
    west, south, east, north = box
    wide, tall = (east - west) / 8, (north - south) / 8
    part, rows = [west + wide * i, south + tall * j, west + wide * (i + 1), south + tall * (j + 1)], []
    while True:
        page = get(source['services'] + source['paving'] + '/FeatureServer/0/query', dict(
            where='1=1', geometry=','.join(map(str, part)), geometryType='esriGeometryEnvelope', inSR=4326, outSR=4326,
            outFields='OBJECTID,FEATURE,SOURCE,MODIFY_TYPE,MAX_HEIGHT,ELEVATION,BASE_ELEVATION',
            resultOffset=len(rows), resultRecordCount=2000, geometryPrecision=7, f='geojson'))
        rows += page['features']
        if len(page['features']) < 2000:
            return rows


if not (raw / 'cover25.json').exists():
    with ThreadPoolExecutor(4) as pool:
        cover = {f['properties']['OBJECTID']: f for t in pool.map(paving, [(i, j) for i in range(8) for j in range(8)]) for f in t}
    (raw / 'cover25.json').write_text(json.dumps(list(cover.values())))
    print('paving', len(cover))
