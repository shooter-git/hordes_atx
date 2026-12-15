"""Fit estimated stalls and island planting within two measured parking lots."""

import json
import math
from pathlib import Path

import numpy as np
import shapely as sh
from shapely.affinity import rotate, translate

root = Path(__file__).resolve().parents[1]
data = json.loads((root / "raw/ground-lot.geojson").read_bytes())["features"]
# Centerlines and curb-side bays inferred from island breaks in 2023.
plans = {
    616477: (
        -590,
        1755,
        17.85,
        [
            (21, -136, -106),
            (21, -98, -76.4),
            (21, -73.2, -51.9),
            (21, -48, -27.4),
            (34, -130, -100.4),
            (34, -97, -72.7),
            (34, -69.7, -53.9),
            (42.4, -130, -82),
            (42.4, -77.7, -55.9),
        ],
    ),
    308819: (
        -1407,
        514,
        23.8,
        [
            (23.5, -6.1, 31.9),
            (30.7, 5.6, 32),
            (47.2, 4.8, 32),
            (55.6, -6.2, 19.7),
            (55.6, 24, 47.8),
        ],
    ),
}
rows = []
cars = []
planting = []
for row in data:
    key = row["id"]
    if key not in plans:
        continue
    x, z, deg, lines = plans[key]
    p = sh.transform(
        sh.geometry.shape(row["geometry"]),
        lambda a: (a + [97.74, -30.2747]) * [96200, -110980],
    )
    local = rotate(translate(p, -x, -z), -deg, origin=(0, 0))
    a = math.radians(deg)
    # Estimated tree centers must fall within holes in this lot.
    centers = (
        [(38.3, v) for v in (-121, -112, -103, -93, -83, -73, -63, -54)]
        + [(40.7, -135), (14, -2.3)]
        if key == 616477
        else [(36, 3), (36, 35.95)]
    )
    for u, v in centers:
        if not any(
            sh.Polygon(hole).contains(sh.Point(u, v)) for hole in local.interiors
        ):
            raise ValueError((key, u, v))
        planting.append(
            [
                round(x + math.cos(a) * u - math.sin(a) * v, 2),
                round(z + math.sin(a) * u + math.cos(a) * v, 2),
            ]
        )
    for j, (u, v, end) in enumerate(lines):
        n = int((end - v) / 2.7)
        step = (end - v) / n
        start = None
        for i in range(n + 1):
            valid = i < n and local.contains(
                sh.box(u - 2.5, v + i * step, u + 2.5, v + (i + 1) * step)
            )
            if valid:
                if start is None:
                    start = i
                if (j, i) in (
                    [(0, 2), (1, 5), (3, 1), (5, 6), (7, 8), (8, 2)]
                    if key == 616477
                    else [(0, 4), (1, 7), (2, 0), (3, 5)]
                ):
                    f = v + (i + 0.5) * step
                    cars.append(
                        [
                            "Pickup" if (i + j) % 3 == 0 else "Sedan",
                            round(x + math.cos(a) * u - math.sin(a) * f, 3),
                            round(z + math.sin(a) * u + math.cos(a) * f, 3),
                            round(a + math.pi * (0.5 if j % 2 else -0.5), 5),
                        ]
                    )
            elif start is not None:
                if i - start >= 2:
                    rows.append(
                        [
                            x,
                            z,
                            round(a, 7),
                            u,
                            round(v + step * start, 3),
                            round(step, 4),
                            i - start,
                        ]
                    )
                start = None
out = {"rows": rows, "cars": cars, "planting": planting}
print(sum(r[-1] for r in rows), "bays", len(cars), "cars")
(root / "src/data/parking.json").write_text(json.dumps(out, indent=2) + "\n")
