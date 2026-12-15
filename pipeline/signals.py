"""Match published signal coordinates to shared City street nodes."""
from collections import defaultdict
from hashlib import sha256
from pathlib import Path
from urllib.request import urlopen
import math
import json
import sys

root = Path(__file__).resolve().parents[1]
cache = root / 'raw' / 'traffic.geojson'
output = root / 'src/data/signals.json'
source = json.loads((root / 'pipeline/sources.json').read_bytes())["trafficSignals"]
if cache.exists():
    data = cache.read_bytes()
else:
    with urlopen(source["url"], timeout=65) as response:
        data = response.read()
if sha256(data).hexdigest() != source['sha256']:
    raise SystemExit("Signal inventory changed. Review the source snapshot before rebaking.")
if not cache.exists():
    cache.parent.mkdir(parents=True, exist_ok=True)
    cache.write_bytes(data)

world = json.loads((root / 'public/data/world.json').read_bytes())
arms = defaultdict(list)
for road in world["roads"]:
    if road.get("foot") or "bridge" in road or road["w"] < 6:
        continue
    for a, b in zip(road["p"], road["p"][1:]):
        length = math.dist(a, b)
        if length < .25:
            continue
        for p, q in ((a, b), (b, a)):
            arms[tuple(p)].append(((q[0]-p[0])/length, (q[1]-p[1])/length, road.get("name", "")))

def crossing(segments):
    for x, z, street in segments:
        for u, v, other in segments:
            if street != other and abs(x*v-z*u) >= .58:
                return True
    return False

points = [p for p, links in arms.items() if crossing(links)]
selected = {}
for f in json.loads(data)['features']:
    props = f['properties']
    if props['SIGNAL_TYPE'] != 'TRAFFIC' or props['SIGNAL_STATUS'] != 'TURNED_ON':
        continue
    lon, lat = f['geometry']['coordinates']
    pos = ((lon + 97.74)*96200, (30.2747-lat)*110980)
    point = min(points, key=lambda p: math.dist(p, pos))
    distance = math.dist(pos, point)
    if distance > 5:
        continue
    row = (round(distance, 2), int(props["SIGNAL_ID"]))
    if point not in selected or row < selected[point]:
        selected[point] = row
rows = [[x, z, uid, dist] for (x,z), (dist, uid) in sorted(selected.items())]
serialized = json.dumps(rows, separators=(',', ':')) + '\n'
print(len(rows), "traffic junctions, worst snap", max(r[-1] for r in rows), "m")
if '--check' in sys.argv:
    if serialized != output.read_text():
        raise SystemExit('The signal table is stale.')
else:
    output.write_text(serialized)
