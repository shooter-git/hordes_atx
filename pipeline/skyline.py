"""Collect all remaining City building exteriors intersecting the elevation grid."""
from pathlib import Path
import hashlib
import json
import shapely as sh
import numpy as np

root = Path(__file__).resolve().parents[1]
raw = root / "raw"
city = json.loads((root / "public/data/world.json").read_text())
sources = json.loads((root / "pipeline/sources.json").read_text())
recorded = {b["id"] for b in city["buildings"]}
boundary = sh.Polygon(city["boundary"])
sh.prepare(boundary)
grid = city["terrain"]
frame = sh.box(grid["x"], grid["z"], grid["x"]+(grid["cols"]-1)*grid["step"],
               grid["z"]+(grid["rows"]-1)*grid["step"])
sh.prepare(frame)
ids = sorted(json.loads((raw / "buildings-ids.geojson").read_bytes())["objectIds"])
expected = sources["layers"]["buildings"]["idSetSHA256"]
if hashlib.sha256(json.dumps(ids).encode()).hexdigest() != expected:
    raise ValueError("Unexpected City source snapshot")
missing = set(ids)
buildings = []
for path in sorted(raw.glob("buildings-[0-9]*.geojson")):
    for item in json.loads(path.read_bytes())["features"]:
        attr = item["properties"]
        key = attr["OBJECTID"]
        if key not in missing:
            continue
        missing.remove(key)
        geom = item["geometry"]
        multi = geom["type"] == "MultiPolygon"
        for index, poly in enumerate(geom["coordinates"] if multi else [geom["coordinates"]]):
            ident = f"{key}-{index}" if multi else str(key)
            if ident in recorded:
                continue
            coords = (np.asarray(poly[0])[:, :2] - [-97.74, 30.2747]) * [96200, -110980]
            shell = sh.Polygon(coords)
            if not frame.intersects(shell) or boundary.intersects(shell):
                continue
            # Preserve each exterior, including the small structures absent
            # from the simulation. Export walls around the outside only.
            ring = sh.remove_repeated_points(sh.LineString(coords.round(3)))
            if len(ring.coords) < 4:
                raise ValueError(f"Collapsed source ring {ident}")
            h = round((attr["MAX_HEIGHT"] or 0) * 0.3048, 2)
            estimate = not 1.8 <= h < 400
            buildings.append(dict(id=ident, p=list(ring.coords)[:-1], h=4 if estimate else h,
                                  source="estimate" if estimate else "MAX"))
if missing or not buildings:
    raise ValueError(f"Incomplete raw City data, {len(missing)} missing")
buildings.sort(key=lambda b:b["id"])
(raw / "skyline.json").write_text(json.dumps(buildings, separators=(",",":")))
print(len(buildings), "exterior buildings,", sum(b["source"] == "estimate" for b in buildings), "estimates")
