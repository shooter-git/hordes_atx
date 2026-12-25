"""The ground round the LBJ Library's terrace, for src/lbjPlan.ts.

The game's 10 m terrain turns the terrace's six-metre walls into a gentle
slope. This writes what has to be added to it on the 2.5 m raster of
src/creekBeds.ts: the lawn and the lower court as the public 1 m elevation
grid has them right up to the walls, and beneath the terrace, which is drawn
and walked as a level of its own, earth that stays out of sight.

Source: USGS 3D Elevation Program, public domain, asked for as one small image.
Run: python pipeline/lbj_terrace.py, writes src/data/lbj.json. See docs/lbj.md.
"""

import functools
import json
import math
import urllib.request
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parent.parent
image = root / "raw/real-austin/air/dem_lbj2.tif"
service = "https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage"
X, Z, R, N = 1020, -1200, 160, 640
# The grid's heights over the game's lake level, matched on the lawn and the plaza.
DATUM = 130.35
if not image.exists():
    west, east = ((X + s * R) / 96200 - 97.74 for s in (-1, 1))
    south, north = (30.2747 - (Z + s * R) / 110980 for s in (1, -1))
    query = f"bbox={west},{south},{east},{north}&bboxSR=4326&imageSR=4326&size={N},{N}&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&adjustAspectRatio=false&f=image"
    request = urllib.request.Request(f"{service}?{query}", headers={"User-Agent": "open-data-reader"})
    image.parent.mkdir(parents=True, exist_ok=True)
    image.write_bytes(urllib.request.urlopen(request, timeout=120).read())
grid = np.asarray(Image.open(image)).astype(float) - DATUM

# The library's own frame, as in src/lbjPlan.ts: d to the east, t to the north.
O, U, V = (1010.56, -1217.28), (0.256143, -0.966639), (0.966639, 0.256143)


def place(d, t):
    return O[0] + U[0] * t + V[0] * d, O[1] + U[1] * t + V[1] * d


def local(x, z):
    a, b = x - O[0], z - O[1]
    return a * V[0] + b * V[1], a * U[0] + b * U[1]


def seen(d, t):
    """The surveyed ground, from the mean of a metre square."""
    x, z = place(d, t)
    i, j = int((z - Z + R) * N / (2 * R)), int((x - X + R) * N / (2 * R))
    return float(np.median(grid[i - 1 : i + 2, j - 1 : j + 2]))


world = json.loads((root / "public/data/world.json").read_text())["terrain"]


def land(x, z):
    u, v = (x - world["x"]) / world["step"], (z - world["z"]) / world["step"]
    i, s, q = int(v) * world["cols"] + int(u), u % 1, v % 1
    h, c = world["heights"], world["cols"]
    return (h[i] * (1 - s) + h[i + 1] * s) * (1 - q) + (h[i + c] * (1 - s) + h[i + c + 1] * s) * q


WEST, NORTH, SOUTH, PLINTH, END, EAST = -12.9, 67.6, -28.3, 60.6, -88.0, 66.0
INNER = -22.7


def inside(d, t):
    """On the terrace, its ramp or the plinth of Sid Richardson Hall."""
    if d > PLINTH:
        return END < t < NORTH and d < EAST + 6
    if d < WEST or t > NORTH:
        return False
    return t > (SOUTH if d < 37.5 else INNER)


def level(d, t):
    if inside(d, t) and d > PLINTH and t < END + 4:
        # The plinth runs out level with the land.
        return min(seen(d, t), 50.1)
    if inside(d, t):
        # Beside a wall, the ground of its far side, so that the bank between
        # two posts lies beneath the terrace and never outside.
        near = [(d - WEST, (WEST - 2.6, t))] if t < NORTH - 0.1 else []
        if d < 37.5:
            near.append((t - SOUTH, (d, SOUTH - 2.6)))
            near.append((math.hypot(37.5 - d, max(0, t - INNER)), (40.1, min(t, INNER - 2.6))))
        elif d < PLINTH:
            near.append((t - INNER, (d, INNER - 2.6)))
            near.append((math.hypot(d - 37.5, max(0, t - INNER)), (d, INNER - 2.6)))
        if d > PLINTH - 0.1 and t < INNER + 4:
            near.append((math.hypot(d - PLINTH, max(0, t - INNER)), (PLINTH - 2.6, min(t, INNER - 2.6))))
        # And below the ramp, as far as its next post.
        most = 50.05 if t > INNER + 3 or d > 41 else min(50.05, max(43.98, 50.42 - 6.27 / 38 * max(0, d + 3.6) - 0.4))
        gap, spot = min(near, default=(99, None))
        if gap < 4:
            return min(seen(*spot) - 0.05, most)
        return min(land(*place(d, t)), most)
    # A metre and a half from a wall the survey still holds part of the wall.
    if t < NORTH and WEST - 2.4 < d <= WEST:
        d = WEST - 2.4
    if d < 37.5 and SOUTH - 2.4 < t <= SOUTH:
        t = SOUTH - 2.4
    if 37.5 <= d <= PLINTH and INNER - 2.4 < t <= INNER:
        t = INNER - 2.4
    if PLINTH - 2.4 < d <= PLINTH and END < t < INNER:
        d = PLINTH - 2.4
    return seen(d, t)


def weight(d, t):
    if inside(d, t):
        return 1
    return max(0, min(1, (d + 34) / 12, (t + 112) / 14, (NORTH + 1 - t) / 6, (72 - d) / 4))


x0, z0, side, n, pitch, step = -2000, -1800, 10, 4, 2.5, 0.05
cells, cuts = [], []
corners = [place(d, t) for d in (-34, 72) for t in (-112, 70)]


@functools.cache
def cut(i, j):
    """At one post of the raster, in steps of five centimetres. The smallest are left out."""
    x, z = x0 + i * pitch, z0 + j * pitch
    d, t = local(x, z)
    w = weight(d, t)
    c = round((level(d, t) - land(x, z)) * w / step) if w > 0 else 0
    return c if abs(c) > 1 else 0


for row in range(int((min(c[1] for c in corners) - z0) // side) - 1, int((max(c[1] for c in corners) - z0) // side) + 1):
    for col in range(int((min(c[0] for c in corners) - x0) // side) - 1, int((max(c[0] for c in corners) - x0) // side) + 1):
        # A square whose far edge belongs to the next is needed too, or a gap opens between them.
        if any(cut(col * n + i, row * n + j) for i in range(n + 1) for j in range(n + 1)):
            cells.append(row * 1000 + col)
            cuts += [cut(col * n + i, row * n + j) for j in range(n) for i in range(n)]
gaps = [cells[0]] + [b - a for a, b in zip(cells, cells[1:])]
out = root / "src/data/lbj.json"
out.write_text(json.dumps({"cells": gaps, "cuts": cuts}, separators=(",", ":")) + "\n")
print(len(cells), "squares", out.stat().st_size, "bytes; from", min(cuts) * step, "to", max(cuts) * step, "m")
