"""Measure the packed ground of Zilker Park against the lidar it was made from.

    python pipeline/zilker_check.py

Reads public/data/zilker.bin as the game does and compares it with every one
metre square that has at least four ground returns, inside the edge of play and
off the lake. Prints the errors by place and writes a sample of the survey to
docs/zilker-survey.json for tests/zilker.test.ts.
"""

import gzip
import json
import struct
from pathlib import Path

import numpy as np
import shapely as sh
from scipy.ndimage import map_coordinates
from shapely.geometry import Polygon

root = Path(__file__).resolve().parents[1]
blob = gzip.decompress((root / "public/data/zilker.bin").read_bytes())
size = struct.unpack_from("<I", blob)[0]
head = json.loads(blob[4:4 + size])
g, at = head["grid"], 4 + size
n = head["arrays"]["heights"] // 2
raw = np.frombuffer(blob, "u1", n * 2, at).astype(int)
v = raw[:n] | raw[n:] << 8
v = np.where(v & 1, -(v + 1) // 2, v // 2).reshape(g["rows"], g["cols"])
heights = np.cumsum(np.cumsum(v, axis=0), axis=1) * g["unit"]

scan = np.load(root / "raw/zilker/scan.npz")
X0, Z0 = -3720, -320
rows, cols = np.nonzero(scan["count"] >= 4)
x, z, y = cols + X0 + 0.5, rows + Z0 + 0.5, scan["ground"][rows, cols]
# The survey's own mean height belongs to a whole square metre.
play, lake = Polygon(head["boundary"]), Polygon(head["water"]).buffer(3)
rock = head["rock"]
sh.prepare(play), sh.prepare(lake)
ok = sh.contains_xy(play, x, z) & ~sh.contains_xy(lake, x, z) & ((x < -2500) | (z > 930) & (x < -1880))
ok &= ~((x > rock["x"]) & (x < rock["x"] + 76) & (z > rock["z"]) & (z < rock["z"] + 46))
x, z, y = x[ok], z[ok], y[ok]
model = map_coordinates(heights, [(z - g["z"]) / g["step"], (x - g["x"]) / g["step"]], order=1)
e = model - y


def report(name, m):
    a = np.abs(e[m])
    print(f"| {name} | {m.sum():,} | {np.mean(e[m]):+.3f} | {np.mean(a):.3f} | {np.sqrt(np.mean(e[m] ** 2)):.3f} | {np.percentile(a, 95):.3f} |")


print("| Ground | Square metres | Mean error | Mean absolute | RMS | 95% within |\n| --- | ---: | ---: | ---: | ---: | ---: |")
lawn = (x > -2950) & (x < -2200) & (z > 640) & (z < 900)
report("Everything in play on land", np.ones(len(x), bool))
report("Great Lawn and Lou Neff Road", lawn)
report("Creek banks, mouth to pool", (z > 880) & (z < 1180) & (x > -2900) & (x < -2060) & ~lawn)
report("Barton Springs Road shops", (x > -2300) & (z > 1050))
report("West of the lawn", x < -2950)
pick = np.random.default_rng(7).choice(len(x), 480, replace=False)
points = [["ground", float(round(x[i], 1)), float(round(z[i], 1)), float(round(y[i], 3))] for i in sorted(pick)]
(root / "docs/zilker-survey.json").write_text(json.dumps(dict(
    note="Mean lidar ground return in 480 random square metres of Zilker Park: x east, z south of the Capitol, metres above the lake. pipeline/zilker_check.py",
    points=points), separators=(",", ":")) + "\n")
