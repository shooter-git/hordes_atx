"""Spatially reconcile OSM levels against the Austin extrusion database."""

from pathlib import Path
import csv, json
import shapely as sh

root = Path(__file__).resolve().parents[1]
city = json.loads((root / "public/data/world.json").read_bytes())
objects = city["buildings"]
footprints = sh.STRtree([sh.Polygon(b["p"]) for b in objects])
model = {}
seen = set()
for area in ["north", "towers", "train", "east-sixth", "west-sixth"]:
    data = json.loads((root / f"raw/{area}.json").read_bytes())
    points = {
        n["id"]: ((n["lon"] + 97.74) * 96200, (30.2747 - n["lat"]) * 110980)
        for n in data["elements"]
        if n["type"] == "node"
    }
    for way in data["elements"]:
        if way["type"] != "way" or way["id"] in seen:
            continue
        seen.add(way["id"])
        tags = way.get("tags", {})
        levels = tags.get("building:levels", "")
        if (
            not levels.isdigit()
            or int(levels) < 1
            or tags.get("building", "no") in ("no", "construction", "proposed", "roof")
        ):
            continue
        if way["nodes"][0] != way["nodes"][-1] or len(way["nodes"]) < 4:
            continue
        g = sh.Polygon([points[n] for n in way["nodes"]])
        if not g.is_valid or g.area < 20:
            continue
        for i in footprints.query(g, predicate="intersects"):
            building = objects[i]
            if building.get("landmark"):
                continue
            f = footprints.geometries[i]
            overlap = g.intersection(f).area
            jaccard = overlap / (f.area + g.area - overlap)
            height = building["h"]
            # Exclude obvious massing changes and implausible floor-to-roof ratios.
            if jaccard < 0.7 or not 2.45 <= height / int(levels) <= (
                9.5 if int(levels) <= 2 else 6.8
            ):
                continue
            key = building["id"]
            if key not in model or model[key][0] < jaccard:
                model[key] = (
                    jaccard,
                    int(levels),
                    way["id"],
                    way["version"],
                    area,
                    height,
                )
folder = root / "src/data"
folder.mkdir(exist_ok=True, parents=True)
(folder / "levels.json").write_text(
    json.dumps({k: v[1] for k, v in sorted(model.items())}, separators=(",", ":"))
    + "\n"
)
with (root / "docs/levels.csv").open("w") as f:
    writer = csv.writer(f, lineterminator="\n")
    writer.writerow(
        [
            "building_id",
            "building:levels",
            "osm_way",
            "way_version",
            "extract",
            "intersection_over_union",
            "model_height_m",
        ]
    )
    for k, (score, levels, way, version, area, height) in sorted(model.items()):
        writer.writerow([k, levels, way, version, area, round(score, 4), height])
sixth = sh.STRtree(
    [sh.LineString(r["p"]) for r in city["roads"] if r.get("name") == "E 6TH ST"]
)
fronts = json.loads((folder / "frontage.json").read_bytes())
historic = {}
for building in objects:
    key, p = building["id"], building["p"]
    if key not in fronts or building["h"] > 24:
        continue
    for j, _ in fronts[key]:
        a, b = p[j], p[(j + 1) % len(p)]
        if abs(b[1] - a[1]) > abs(b[0] - a[0]) * 0.7:
            continue
        x = (a[0] + b[0]) * 0.5
        if x > 607 or x < -260:
            continue
        middle = sh.Point(x, (a[1] + b[1]) * 0.5)
        if len(sixth.query(middle, predicate="dwithin", distance=21)):
            historic.setdefault(key, []).append(j)
(folder / "sixth.json").write_text(json.dumps(historic, separators=(",", ":")) + "\n")
print(len(model), "floor counts and", len(historic), "Sixth Street facades")
