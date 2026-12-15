"""Measure historic cross sections inward from six Congress roof outlines."""

import csv
import io
import json
import subprocess
import sys

import numpy as np
import shapely as sh
from city_scan import crop, root, surfaces

# Start and end vertices on the City outline. Use core returns, excluding
# the metre closest to each party wall. Stop short of irregular rear bays.
sites = [
    ("State", "651841", 4, 7, 1, 45),
    ("Paramount", "651841", 8, 9, 1, 49),
    ("709 Congress", "651841", 10, 11, 3, 38),
    ("701 Congress", "651841", 12, 13, 1, 48),
    ("1415 South Congress", "484073", 5, 0, 1, 20),
    ("1421 South Congress", "507047", 2, 3, 1, 16),
]


def compare(world, planes, mesh):
    lots = {b["id"]: np.array(b["p"]) for b in world["buildings"]}
    for name, k, a, b, margin, stop in sites:
        p = lots[k]
        shape = sh.Polygon(p)
        x, z, _, survey = crop(planes, shape)
        # The State boundary steps around the canopy. Use the longer
        # street-facing segment for its axis, then project the south end.
        axis = p[a + 1 if a == 4 else b] - p[a]
        u, v = axis / np.linalg.norm(axis)
        span = np.dot(p[b] - p[a], [u, v])
        t = (x - p[a, 0]) * u + (z - p[a, 1]) * v
        d = (x - p[a, 0]) * v - (z - p[a, 1]) * u
        m = mesh[k]
        ix = np.floor(2 * (x - m["left"])).astype(int)
        iz = np.floor(2 * (z - m["top"])).astype(int)
        roof = np.array(m["roof"], dtype=float).reshape(m["rows"], m["cols"]) / 100
        core = (
            (t > margin)
            & (t < span - 1)
            & sh.contains_xy(shape, x, z)
            & np.isfinite(survey)
        )
        for j in range(stop):
            take = core & (d >= j) & (d < j + 1)
            returns = survey[take]
            game = roof[iz[take], ix[take]]
            paired = np.isfinite(game)

            def median(values):
                return round(float(np.median(values)), 3) if len(values) else ""

            yield [
                name,
                k,
                j,
                len(returns),
                int(paired.sum()),
                median(returns[paired]),
                median(game[paired]),
                median(abs(returns[paired] - game[paired])),
            ]


def render(rows):
    out = io.StringIO()
    w = csv.writer(out, lineterminator="\n")
    w.writerow(
        ["site", "building_id", "depth_m", "returns", "paired", "flight_m", "game_m", "median_absolute_gap_m"]
    )
    w.writerows(rows)
    return out.getvalue()


if __name__ == "__main__":
    world = json.loads((root / "public/data/world.json").read_bytes())
    data = surfaces(world)
    mesh = json.loads(
        subprocess.check_output(
            ["node", "--import", "tsx", "pipeline/campus-roofs.mjs", "--congress"],
            cwd=root,
        )
    )
    report = render(compare(world, data, mesh))
    dest = root / "docs/congress-roofs.csv"
    if "--check" in sys.argv:
        if report != dest.read_text():
            raise ValueError("Congress sections changed")
        print("Congress survey matched all six frontage sections")
    else:
        dest.write_text(report)
