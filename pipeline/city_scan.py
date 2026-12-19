"""Compare the primary Austin register and DEM with the 2017 USGS flight.

An observation is historical evidence, never a replacement for a recent
building record. All elevations are metres relative to the same lake datum.
"""

import argparse
import csv
import hashlib
import io
import json
import math
import subprocess
from collections import Counter
from pathlib import Path

import laspy
import numpy as np
import shapely as sh
from pyproj import Transformer
from scipy.ndimage import map_coordinates

root = Path(__file__).resolve().parents[1]
lake = 130.42039489746094
cell = 0.5
empty = -32768
# Store centimetres above 130 m NAVD88 in int16. The tallest 2017
# return in this area fits the range. Check every batch on import.
base = 130
sheet = root / "docs/flight.csv"


def scan(path, row, bounds, planes):
    """Bin by class and take maxima across tile seams without interpolation."""
    if path.stat().st_size != row["bytes"]:
        raise ValueError(f"Incomplete tile {path.name}")
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != row["sha256"]:
            raise ValueError(f"Unexpected tile {path.name}")
    x0, z0, cols, rows = bounds
    with laspy.open(path) as reader:
        horiz, vert = reader.header.parse_crs().sub_crs_list
        if horiz.to_epsg() != 6343 or "NAVD88" not in vert.name:
            raise ValueError("Unexpected lidar datum")
        geo = Transformer.from_crs(horiz, 6318, always_xy=True)
        for p in reader.chunk_iterator(500_000):
            codes = np.asarray(p.classification)
            use = (np.asarray(p.withheld) == 0) & np.isin(codes, list(planes))
            if not use.any():
                continue
            lon, lat = geo.transform(np.asarray(p.x)[use], np.asarray(p.y)[use])
            i = np.floor(((lon + 97.74) * 96200 - x0) / cell).astype(np.int32)
            j = np.floor(((30.2747 - lat) * 110980 - z0) / cell).astype(np.int32)
            valid = (i >= 0) & (j >= 0) & (i < cols) & (j < rows)
            v = np.rint((np.asarray(p.z)[use] - base) * 100)
            if v.min() <= empty or v.max() > 32767:
                raise ValueError("Vertical range")
            for code, array in planes.items():
                take = valid & (codes[use] == code)
                np.maximum.at(array, (j[take], i[take]), v[take].astype(np.int16))
    print("Read", path.name, flush=True)


def surfaces(world):
    points = np.vstack([b["p"] for b in world["buildings"]])
    x0, z0 = np.floor(points.min(axis=0)) - 8
    cols, rows = ((np.ceil(points.max(axis=0)) + 8 - [x0, z0]) / cell).astype(int)
    bounds = x0, z0, cols, rows
    planes = {code: np.full((rows, cols), empty, dtype=np.int16) for code in (2, 6)}
    sources = json.loads((root / "pipeline/sources.json").read_bytes())
    for name, row in (sources["files"] | sources["surveyFiles"]).items():
        if name.endswith(".laz"):
            scan(root / "raw" / name, row, bounds, planes)
    return x0, z0, planes


def outline(b, ut, halls):
    ox, oz = ut["origin"]
    c, s = math.cos(ut["angle"]), math.sin(ut["angle"])
    holes = {"507353": [halls["court"]], "720180": ut["courts"]}.get(b["id"], [])
    return sh.Polygon(
        b["p"],
        [[(ox + c * u - s * v, oz + s * u + c * v) for u, v in ring] for ring in holes],
    )


def crop(data, shape):
    x0, z0, planes = data
    a, b, c, d = shape.bounds
    i, j = math.floor((a - 7 - x0) / cell), math.floor((b - 7 - z0) / cell)
    k, l = math.ceil((c + 7 - x0) / cell), math.ceil((d + 7 - z0) / cell)
    x, z = np.meshgrid(
        x0 + cell * (np.arange(i, k) + 0.5), z0 + cell * (np.arange(j, l) + 0.5)
    )

    def field(code):
        m = planes[code][j:l, i:k]
        return np.where(m == empty, np.nan, m * 0.01 + (base - lake))

    return x, z, field(2), field(6)


def study(world, data):
    ut = json.loads((root / "src/data/university.json").read_bytes())
    halls = json.loads((root / "src/data/halls.json").read_bytes())
    t = world["terrain"]
    dem = np.array(t["heights"]).reshape(t["rows"], t["cols"])

    def grade(x, z):
        return map_coordinates(
            dem,
            [(z - t["z"]) / t["step"], (x - t["x"]) / t["step"]],
            order=1,
            mode="nearest",
        )

    results = []
    meshes = json.loads(
        subprocess.check_output(
            ["node", "--import", "tsx", "pipeline/campus-roofs.mjs", "--setbacks"],
            cwd=root,
        )
    )
    old_errors = []
    new_errors = []
    for b in sorted(world["buildings"], key=lambda b: b["id"]):
        shape = outline(b, ut, halls)
        x, z, f, y = crop(data, shape)
        core = shape.buffer(-1)
        mask = sh.contains_xy(core, x, z)
        roof = y[mask & np.isfinite(y)]
        nearby = sh.contains_xy(
            shape.buffer(6).difference(shape.buffer(0.9)), x, z
        ) & np.isfinite(f)
        h = f[nearby]
        row = {
            "building_id": b["id"],
            "register_m": b["h"],
            "interior_cells": int(mask.sum()),
            "roof_cells": len(roof),
            "ground_cells": len(h),
        }
        if row["interior_cells"]:
            row["coverage_pct"] = 100 * len(roof) / row["interior_cells"]
        results.append(row)
        if len(h) >= 3:
            terrain = grade(x[nearby], z[nearby])
            q10, q50, q90 = np.percentile(h, [10, 50, 90])
            row.update(
                ground_p10=q10,
                ground_p50=q50,
                ground_p90=q90,
                ground_bias=np.median(h - terrain),
                ground_medae=np.median(np.abs(h - terrain)),
            )
        if core.area < 4:
            row["status"] = "small_core"
        elif len(roof) < 5:
            row["status"] = "sparse_roof"
        elif len(h) < 3:
            row["status"] = "sparse_ground"
        else:
            row["status"] = "paired"
            q25, mid, peak, tip = np.percentile(roof, [25, 50, 99, 99.9])
            row.update(
                roof_p25=q25,
                roof_p50=mid,
                roof_p99=peak,
                roof_p999=tip,
                p99_over_ground=peak - q50,
            )
        if b["id"] in meshes:
            if row["status"] != "paired" or row["coverage_pct"] < 60:
                raise ValueError("Insufficient observations for " + b["id"])
            mesh = meshes[b["id"]]
            valid = mask & np.isfinite(y)
            i = np.floor(2 * (x[valid] - mesh["left"])).astype(int)
            j = np.floor(2 * (z[valid] - mesh["top"])).astype(int)
            rendered = (
                np.array(mesh["roof"], dtype=float).reshape(mesh["rows"], mesh["cols"])[
                    j, i
                ]
                / 100
            )
            # Where a mapped ring includes open paving, charge any hole
            # against bare ground. Retain the complete historical sample.
            # Long Center: two returns within 46 cm of the inner edge,
            # one 9 cm outside the canopy and one 25 cm beyond the
            # southeast lobby return. Keep all four
            # as misses rather than extending walls onto the terrace.
            limits = {"548940": 45, "593096": 1, "1329477": 4}
            if b["id"] in limits:
                # The City perimeter includes projected edges outside the
                # measured walls. Score misses against the bare terrain,
                # including the full vertical penalty in the comparison.
                misses = ~np.isfinite(rendered)
                if misses.sum() > limits[b["id"]]:
                    raise ValueError("Review perimeter coverage " + b["id"])
                rendered[misses] = grade(x[valid][misses], z[valid][misses])
                print(b["id"], "cells scored at ground", misses.sum())
            if not np.isfinite(rendered).all():
                raise ValueError("Uncovered interior " + b["id"])
            prior = np.abs(roof - (mesh["y"] + b["h"]))
            revised = np.abs(roof - rendered)
            row.update(
                flat_medae=np.median(prior),
                mesh_medae=np.median(revised),
                mesh_p90=np.percentile(revised, 90),
                mesh_max=revised.max(),
            )
            old_errors.extend(prior)
            new_errors.extend(revised)
    for name, errors in [("Simple extrusion", old_errors), ("Game mesh", new_errors)]:
        print(
            name,
            len(errors),
            "cells, median/p90/max",
            np.round(np.percentile(errors, [50, 90, 100]), 3),
        )
    return results


def report(rows):
    text = io.StringIO()
    fields = [
        "building_id",
        "status",
        "register_m",
        "interior_cells",
        "roof_cells",
        "coverage_pct",
        "ground_cells",
        "ground_p10",
        "ground_p50",
        "ground_p90",
        "ground_bias",
        "ground_medae",
        "roof_p25",
        "roof_p50",
        "roof_p99",
        "roof_p999",
        "p99_over_ground",
        "flat_medae",
        "mesh_medae",
        "mesh_p90",
        "mesh_max",
    ]
    writer = csv.DictWriter(text, fieldnames=fields, lineterminator="\n")
    writer.writeheader()
    for row in rows:
        writer.writerow(
            {
                k: round(float(v), 3) if isinstance(v, float) else v
                for k, v in row.items()
            }
        )
    return text.getvalue()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    world = json.loads((root / "public/data/world.json").read_bytes())
    rows = study(world, surfaces(world))
    print(Counter(r["status"] for r in rows))
    text = report(rows)
    if args.check:
        if text.encode() != sheet.read_bytes():
            raise ValueError("Flight comparison changed")
        print("Flight comparison matched all", len(rows), "records")
    else:
        sheet.write_text(text)


if __name__ == "__main__":
    main()
