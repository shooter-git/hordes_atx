"""Compare City-origin model envelopes with explicit OSM heights offline.

Run python pipeline/height_review.py after fetching the five extracts and building
world.json. Use --check to compare against the committed CSV without writing.
Map data © OpenStreetMap contributors (ODbL 1.0) and City of Austin.
See pipeline/README.md for attribution and the source manifest.

Agreement is a review signal, not independent validation. A way's source tag may
refer to geometry, and missing provenance does not exclude shared sources.
Different roof datums, podiums, dates and building parts can explain a mismatch.
No matching heights are inferred from levels or applied back to the model.
"""

import argparse
import csv
import json
import math
import re
from collections import Counter
from io import StringIO
from pathlib import Path

import shapely as sh

ROOT = Path(__file__).resolve().parents[1]
AREAS = ("north", "towers", "train", "east-sixth", "west-sixth")
CSV_PATH = ROOT / "docs/heights.csv"


def metres(value):
    match = re.fullmatch(r"(\d+(?:\.\d+)?)\s*(m|ft)?", value.strip())
    if match:
        height = float(match[1]) * (0.3048 if match[2] == "ft" else 1)
        if math.isfinite(height) and height >= 2:
            return height
    return None


def observations():
    # Extracts overlap. Even a repeated way version can have moved child nodes.
    versions = {}
    unique = {}
    conflicts = set()
    for area in AREAS:
        elements = json.loads((ROOT / f"raw/{area}.json").read_bytes())["elements"]
        nodes = {
            n["id"]: ((n["lon"] + 97.74) * 96200, (30.2747 - n["lat"]) * 110980)
            for n in elements
            if n["type"] == "node"
        }
        for way in elements:
            if way["type"] != "way":
                continue
            key = way["id"]
            if versions.setdefault(key, way["version"]) != way["version"]:
                conflicts.add(key)
            tags = way.get("tags", {})
            refs = way["nodes"]
            h = metres(tags.get("height", ""))
            if (
                h is None
                or tags.get("building", "no")
                in ("no", "roof", "construction", "proposed")
                or len(refs) < 4
                or refs[0] != refs[-1]
                or any(n not in nodes for n in refs)
            ):
                continue
            shape = sh.Polygon([nodes[n] for n in refs])
            if not shape.is_valid or shape.area < 20:
                continue
            mentions_city = "city of austin" in tags.get("source", "").lower()
            sample = (way["version"], shape, h, mentions_city)
            previous = unique.setdefault(key, (*sample, area))
            if previous[:-1] != sample:
                conflicts.add(key)
    return unique, conflicts.intersection(unique)


def review(world):
    buildings = json.loads(world.read_bytes())["buildings"]
    city = [b for b in buildings if re.fullmatch(r"\d+(?:-\d+)?", b["id"])]
    tree = sh.STRtree([sh.Polygon(b["p"]) for b in city])
    ways, conflicts = observations()
    candidates = []
    per_model, per_way = Counter(), Counter()
    for key, (_, shape, _, _, _) in ways.items():
        for i in tree.query(shape, predicate="intersects"):
            footprint = tree.geometries[i]
            shared = shape.intersection(footprint).area
            iou = shared / (shape.area + footprint.area - shared)
            if iou >= 0.72:
                candidates.append(
                    (city[i]["id"], key, iou, footprint.area, city[i]["h"])
                )
                per_model[city[i]["id"]] += 1
                per_way[key] += 1

    stream = StringIO()
    writer = csv.writer(stream, lineterminator="\n")
    writer.writerow(
        [
            "building_id",
            "osm_way",
            "way_version",
            "extract",
            "intersection_over_union",
            "model_area_m2",
            "osm_area_m2",
            "model_height_m",
            "osm_height_m",
            "model_minus_osm_m",
            "delta_pct_of_osm",
            "way_source_mentions_city",
            "status",
        ]
    )
    counts = Counter()
    for model, key, iou, area, height in sorted(candidates):
        if key in conflicts or per_model[model] != 1 or per_way[key] != 1:
            continue
        version, shape, reference, mentions_city, extract = ways[key]
        delta = height - reference
        # Compare the unrounded values. Preserve equality at the 3% boundary.
        limit = reference * 0.03
        within = abs(delta) <= limit or math.isclose(abs(delta), limit, rel_tol=1e-12)
        status = "within_3pct" if within else "review"
        counts[status] += 1
        counts["mentions_city"] += mentions_city
        writer.writerow(
            [
                model,
                key,
                version,
                extract,
                round(iou, 6),
                round(area, 2),
                round(shape.area, 2),
                height,
                round(reference, 5),
                round(delta, 5),
                round(100 * delta / reference, 4),
                "yes" if mentions_city else "no",
                status,
            ]
        )
    matched = counts["within_3pct"] + counts["review"]
    print(
        f"{len(city)} City footprints, {len(buildings) - len(city)} other origins excluded"
    )
    print(f"{len(ways)} distinct OSM observations, {len(conflicts)} conflicting ways")
    print(
        f"{matched} unique matches, {len(candidates) - matched} ambiguous pairs excluded"
    )
    print(f"{counts['within_3pct']} within 3%, {counts['review']} for review")
    print(
        f"{counts['mentions_city']} ways cite the City. Sources may overlap for any pair."
    )
    return stream.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--world", type=Path, default=ROOT / "public/data/world.json")
    parser.add_argument("--check", action="store_true")
    options = parser.parse_args()
    result = review(options.world).encode()
    if options.check:
        if result != CSV_PATH.read_bytes():
            raise SystemExit("Rebuilt height review differs from docs/heights.csv")
    else:
        CSV_PATH.write_bytes(result)
