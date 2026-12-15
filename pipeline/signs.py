"""Match public street-name blades and selected regulatory signs to the street grid.

Only export known road names, coordinates, orientation and panel types.
"""
import hashlib
import json
import math
import re
import urllib.request
from collections import defaultdict
from pathlib import Path

import shapely as sh

root = Path(__file__).resolve().parents[1]


def short(name):
    return re.sub(r"^[NSEW] ", "", name).replace(" W ST", " ST").replace(" E ST", " ST")


def extract(world, rows):
    signs = defaultdict(dict)
    extent = sh.Polygon(world["boundary"])
    streets = [r for r in world["roads"] if r.get("name") and not r.get("foot") and "bridge" not in r]
    lines = [sh.LineString(r["p"]) for r in streets]
    index = sh.STRtree(lines)
    facing = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
    for row in rows:
        code = row.get("mutcd_code")
        if code not in ("D3-1", "R1-1", "R6-1L", "R6-1R", "R7-2", "R7-8T"):
            continue
        if row.get("qc_status") != "QC Complete" or row.get("direction_facing") not in facing:
            continue
        x = round((float(row["longitude"])+97.74)*96200, 1)
        z = round((30.2747-float(row["latitude"]))*110980, 1)
        p = sh.Point(x, z)
        if not extent.contains(p):
            continue
        candidates = index.query(p, predicate="dwithin", distance=24)
        if code == "D3-1":
            target = short(row.get("sign_message", ""))
            candidates = [i for i in candidates if short(streets[i]["name"]) == target]
        if not len(candidates):
            continue
        i = min(candidates, key=lambda v: (lines[v].distance(p), v))
        line = lines[i]
        t = line.project(p)
        a, b = line.interpolate(max(0,t-2)), line.interpolate(min(line.length,t+2))
        along = math.atan2(b.y-a.y, b.x-a.x)
        direction = math.pi*facing.index(row["direction_facing"])/4
        # A blade runs parallel to its street. Round other sign normals
        # to the nearest local tangent or perpendicular, keeping the facing.
        if code == "D3-1":
            angle = along % math.pi
            label = streets[i]["name"]
        else:
            angle = along+math.pi/2*round((direction-along)*2/math.pi)
            label = code
        signs[x, z][label] = round(angle, 3)
    names = {name for group in signs.values() for name in group}
    types = ["R1-1", "R6-1L", "R6-1R", "R7-2", "R7-8T"]
    names = types + sorted(set(names)-set(types))
    points = []
    for (x, z), group in sorted(signs.items()):
        faces = sorted(((names.index(s), a) for s, a in group.items()), key=lambda pair: (pair[0]<5, pair[0]))
        points.append([x, z, *[value for pair in faces[:3] for value in pair]])
    return dict(names=names, points=points)


if __name__ == "__main__":
    spec = json.loads((root / "pipeline/sources.json").read_text())["roadwaySigns"]
    raw = root / "raw/roadway-signs.json"
    if not raw.exists():
        raw.parent.mkdir(exist_ok=True)
        with urllib.request.urlopen(spec["url"], timeout=120) as resp:
            data = resp.read()
        if hashlib.sha256(data).hexdigest() != spec["sha256"]:
            raise ValueError("Sign register changed. Review the dated snapshot before updating.")
        raw.write_bytes(data)
    if hashlib.sha256(raw.read_bytes()).hexdigest() != spec["sha256"]:
        raise ValueError("Review the changed sign source")
    result = extract(json.loads((root / "public/data/world.json").read_bytes()), json.loads(raw.read_bytes()))
    (root / "src/data/blades.json").write_text(json.dumps(result, separators=(",", ":"))+"\n")
