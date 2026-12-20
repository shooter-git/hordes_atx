"""Compare legal West Seventh to Ninth travel lines with 2017 class 2 ground.

Works from the root with the original pinned 3097433c1 tile. The City
road graph at the split crosses the bank. Use the fitted asphalt axes,
keeping the original graph comparison in grades.csv for context. Both
checks measure fit to historical evidence used for modelling.
"""

import argparse
import csv
import io
import json
import subprocess

import numpy as np
from scipy.spatial import cKDTree

from city_scan import base, cell, empty, lake, root, scan


def reference():
    name = "3097433c1.laz"
    cfg = json.loads((root / "pipeline/sources.json").read_text())
    source = (cfg["files"] | cfg["surveyFiles"])[name]
    x0, z0 = -800, 217
    grid = np.full((650, 900), empty, dtype=np.int16)
    scan(root / "raw" / name, source, (x0, z0, *grid.shape[::-1]), {2: grid})
    rows, cols = np.nonzero(grid != empty)
    xy = np.column_stack((x0 + (cols + 0.5) * cell, z0 + (rows + 0.5) * cell))
    return cKDTree(xy), grid[rows, cols] * 0.01 + base - lake


def compare():
    paths = json.loads(subprocess.check_output(
        ["node", "--import", "tsx", "pipeline/west-centres.mjs"], cwd=root
    ))
    tree, heights = reference()
    out = io.StringIO()
    writer = csv.writer(out, lineterminator="\n")
    writer.writerow(["segment", "street", "stations", "paired", "median_abs_m",
                     "p90_abs_m", "max_abs_m", "worst_x", "worst_z"])
    for path in paths:
        stations = np.array(path["stations"])
        cells = tree.query_ball_point(stations[:, :2], 1.05)
        # Require four distinct half-metre cells. Skip sparse areas.
        paired = [(abs(y - np.median(heights[ids])), x, z)
                  for (x, z, y), ids in zip(stations, cells) if len(ids) >= 4]
        if not paired:
            raise ValueError(f'No paired ground stations for {path["id"]}')
        median, p90 = np.percentile(np.array(paired)[:, 0], [50, 90])
        error, x, z = max(paired)
        writer.writerow([path["id"], path["name"], len(stations), len(paired),
                         *(f"{v:.3f}" for v in [median, p90, error, x, z])])
    return out.getvalue()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = root / "docs/west-grades.csv"
    report = compare()
    if args.check:
        if report != output.read_text():
            raise SystemExit("West grade comparison needs regeneration")
    else:
        output.write_text(report)
