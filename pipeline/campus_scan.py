"""Compare roof triangles with class 6 USGS returns and grade with class 2."""

import csv
import hashlib
import io
import json
import math
import subprocess
import sys
from pathlib import Path

import laspy
import numpy as np
import shapely as sh
from pyproj import Transformer
from scipy.ndimage import map_coordinates

root = Path(__file__).resolve().parents[1]
county = "--county" in sys.argv
chapel = "--chapel" in sys.argv
capitol = "--capitol" in sys.argv
if sum((county, chapel, capitol)) > 1:
    raise ValueError("Select one survey at a time")
raw = root / ("raw/3097433c1.laz" if county or capitol else "raw/campus-2017.laz")
sheet = root / ("docs/county-survey.csv" if county else "docs/campus-survey.csv")
if chapel:
    sheet = root / "docs/chapel-survey.csv"
if capitol:
    sheet = root / "docs/capitol-survey.csv"
catalog = json.loads((root / "pipeline/sources.json").read_bytes())["files"][raw.name]
world = json.loads((root / "public/data/world.json").read_bytes())
ut = json.loads((root / "src/data/university.json").read_bytes())
welch = json.loads((root / "src/data/halls.json").read_bytes())
# The exact elevation subtracted in build.py from the pinned DEM, prior
# to smoothing and decimetre rounding. NAD83(2011) and NAVD88 in metres.
lake = 130.42039489746094
cell = 0.5
x0, z0 = (-800, -50) if county else (-180, -1460)
if chapel:
    x0, z0 = -70, -1020
if capitol:
    x0, z0 = -160, -130
nx, nz = 960, 700


def returns():
    with raw.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != catalog["sha256"]:
            raise ValueError("Unexpected lidar tile")
    roof, terrain = [np.full((nz, nx), -np.inf) for _ in range(2)]
    with laspy.open(raw) as las:
        horiz, vert = las.header.parse_crs().sub_crs_list
        if horiz.to_epsg() != 6343 or "NAVD88" not in vert.name:
            raise ValueError("Unexpected horizontal or vertical datum")
        geographic = Transformer.from_crs(horiz, 6318, always_xy=True)
        for p in las.chunk_iterator(500000):
            accept = (np.asarray(p.withheld) == 0) & np.isin(p.classification, [2, 6])
            if not accept.any():
                continue
            lon, lat = geographic.transform(
                np.asarray(p.x)[accept], np.asarray(p.y)[accept]
            )
            i = np.floor(((lon + 97.74) * 96200 - x0) / cell).astype(int)
            j = np.floor(((30.2747 - lat) * 110980 - z0) / cell).astype(int)
            valid = (i >= 0) & (i < nx) & (j >= 0) & (j < nz)
            heights = np.rint(np.asarray(p.z)[accept] * 100) / 100 - lake
            for code, out in ((6, roof), (2, terrain)):
                use = valid & (p.classification[accept] == code)
                np.maximum.at(out, (j[use], i[use]), heights[use])
    return roof, terrain


def outline(building):
    ox, oz = ut["origin"]
    u, v = math.cos(ut["angle"]), math.sin(ut["angle"])
    holes = {"720180": ut["courts"], "507353": [welch["court"]]}.get(building["id"], [])
    return sh.Polygon(
        building["p"],
        [[(ox + u * x - v * z, oz + v * x + u * z) for x, z in ring] for ring in holes],
    )


def measure():
    rendered = json.loads(
        subprocess.check_output(
            ["node", "--import", "tsx", "pipeline/campus-roofs.mjs"]
            + (
                ["--county"]
                if county
                else ["--chapel"]
                if chapel
                else ["--capitol"]
                if capitol
                else []
            ),
            cwd=root,
        )
    )
    t = world["terrain"]
    grid = np.array(t["heights"]).reshape(t["rows"], t["cols"])
    roof, terrain = returns()
    rows = []
    for b in world["buildings"]:
        key = b["id"]
        if key not in rendered:
            continue
        m = rendered[key]
        h, w = m["rows"], m["cols"]
        i, j = int((m["left"] - x0) / cell), int((m["top"] - z0) / cell)
        if i < 0 or j < 0 or i + w > nx or j + h > nz:
            raise ValueError("Outside survey sample")
        x, z = np.meshgrid(
            m["left"] + (np.arange(w) + 0.5) * cell,
            m["top"] + (np.arange(h) + 0.5) * cell,
        )
        model = np.asarray(m["roof"], dtype=float).reshape(h, w) * 0.01
        measured = roof[j : j + h, i : i + w]
        shape = outline(b)
        area = sh.contains_xy(shape.buffer(-1), x, z) & np.isfinite(model)
        keep = area & np.isfinite(measured)
        error = model[keep] - measured[keep]
        dem = map_coordinates(
            grid, [(z - t["z"]) / t["step"], (x - t["x"]) / t["step"]], order=1
        )
        ground = terrain[j : j + h, i : i + w]
        around = sh.contains_xy(
            shape.buffer(4).difference(shape.buffer(0.9)), x, z
        ) & np.isfinite(ground)
        if not around.any() or not keep.any():
            raise ValueError("No paired returns for " + key)
        slopes = ground[around]
        rows.append(
            {
                "building_id": key,
                "roof_cells": len(error),
                "paired_percent": round(100 * len(error) / area.sum(), 1),
                "median_signed_m": round(np.median(error), 2),
                "median_abs_m": round(np.median(abs(error)), 2),
                "p90_abs_m": round(np.percentile(abs(error), 90), 2),
                "ground_cells": len(slopes),
                "ground_p10_m": round(np.percentile(slopes, 10), 2),
                "ground_p90_m": round(np.percentile(slopes, 90), 2),
                "ground_median_abs_m": round(np.median(abs(dem[around] - slopes)), 2),
            }
        )
    if len(rows) != (1 if county or chapel or capitol else 11):
        raise ValueError("Survey coverage changed")
    text = io.StringIO()
    writer = csv.DictWriter(text, rows[0].keys(), lineterminator="\n")
    writer.writeheader()
    writer.writerows(rows)
    return text.getvalue()


if __name__ == "__main__":
    output = measure()
    if "--check" in sys.argv:
        if sheet.read_text() != output:
            raise SystemExit("The roof survey changed")
        print(
            "County survey matched the roof and terrain"
            if county
            else "Chapel survey matched the roof and terrain"
            if chapel
            else "Capitol survey matched the roof and terrain"
            if capitol
            else "Campus survey matched all eleven rows"
        )
    else:
        sheet.write_text(output)
