"""Fit foliage at mapped trees and isolated 2017 canopy peaks in Capitol Square."""

import hashlib
import json
import sys
from pathlib import Path

import laspy
import numpy as np
import shapely as sh
from pyproj import Transformer
from scipy.ndimage import gaussian_filter, map_coordinates, maximum_filter
from scipy.spatial import cKDTree

root = Path(__file__).resolve().parents[1]
n = json.loads((root / "raw/north.json").read_bytes())["elements"]
d = json.loads((root / "src/data/gardens.json").read_bytes())
nodes = {
    r["id"]: [
        round((r["lon"] + 97.74) * 96200, 2),
        round((30.2747 - r["lat"]) * 110980, 2),
    ]
    for r in n
    if r["type"] == "node"
}
ways = {r["id"]: [nodes[t] for t in r["nodes"]] for r in n if r["type"] == "way"}
park = sh.Polygon(ways[974459674], [ways[25758443]])
garden = sh.Polygon(ways[269074930])
records = {
    tuple(nodes[r["id"]]): r["id"]
    for r in n
    if r["type"] == "node" and r.get("tags", {}).get("natural") == "tree"
}
osm = [
    nodes[r["id"]]
    for r in n
    if r["type"] == "node"
    and r.get("tags", {}).get("natural") == "tree"
    and park.contains(sh.Point(nodes[r["id"]]))
]
w = json.loads((root / "public/data/world.json").read_bytes())
terrain = w["terrain"]
height = np.array(terrain["heights"]).reshape(terrain["rows"], terrain["cols"])


def ground(x, z):
    return map_coordinates(
        height, np.array([(z - terrain["z"]) / 10, (x - terrain["x"]) / 10]), order=1
    )


tile = root / "raw/3097433c1.laz"
refs = json.loads((root / "pipeline/sources.json").read_bytes())["files"]
with tile.open("rb") as f:
    if hashlib.file_digest(f, "sha256").hexdigest() != refs[tile.name]["sha256"]:
        raise ValueError("Unexpected version of " + tile.name)
to_map = Transformer.from_crs(6343, 6318, always_xy=True)
cx, cz = -33, 2
u, v = to_map.transform(cx / 96200 - 97.74, 30.2747 - cz / 110980, direction="INVERSE")
groups = []
with laspy.open(tile) as f:
    for p in f.chunk_iterator(500000):
        select = (
            (np.abs(p.x - u) < 330)
            & (np.abs(p.y - v) < 350)
            & (np.asarray(p.withheld) == 0)
            & np.isin(p.classification, [4, 5])
        )
        if not select.any():
            continue
        lon, lat = to_map.transform(np.asarray(p.x)[select], np.asarray(p.y)[select])
        x, z = (lon + 97.74) * 96200, (30.2747 - lat) * 110980
        groups.append(
            np.column_stack([x, z, np.asarray(p.z)[select] - 130.42039489746094])
        )
x, z, y = np.concatenate(groups).T
h = y - ground(x, z)
a, b = np.cos(0.32), np.sin(0.32)


def local(x, z):
    return (x + 33) * a + (z - 2) * b, (z - 2) * a - (x + 33) * b


def pos(x, z):
    return -33 + x * a - z * b, 2 + x * b + z * a


walls = sh.union_all(
    [
        sh.Polygon(r["p"])
        for r in w["buildings"]
        if any(abs(x) < 350 and abs(z) < 350 for x, z in r["p"])
    ]
    + [sh.Polygon(r["p"]) for r in d["courts"]]
)
clearance = json.loads((root / "src/data/clearance.json").read_bytes())
paths = sh.union_all(
    [
        sh.LineString(r.get("paving", r["p"])).buffer(r["w"] * 0.5)
        for r in d["paths"]
        if r["p"][0][1] > -450
    ]
    + [
        sh.LineString(r["p"]).buffer(r["w"] * 0.5)
        for r in w["roads"]
        if any(abs(i) < 260 and abs(j) < 300 for i, j in r["p"])
    ]
    + [
        sh.LineString(points).buffer(r["w"] * 0.5)
        for i, r in enumerate(w["sidewalks"])
        for points in clearance["walks"].get(str(i), [r["p"]])
        if len(points) >= 2 and any(abs(a) < 300 and abs(b) < 300 for a, b in points)
    ]
)
ignore = set(clearance["trees"])
margin = park.buffer(4)
existing = [
    q
    for i, q in enumerate(w["trees"])
    if i not in ignore
    and abs(q[0]) < 260
    and abs(q[1]) < 280
    and margin.contains(sh.Point(q))
]

counts = np.zeros((520, 520))
u, v = local(x, z)
m = (abs(u) < 260) & (abs(v) < 260) & (h > 3)
np.maximum.at(counts, ((v[m] + 260).astype(int), (u[m] + 260).astype(int)), h[m])

sel = (abs(u) < 230) & (abs(v) < 250) & (h > 2.8) & (h < 32)
tree = cKDTree(np.stack([x[sel], z[sel]], axis=1))
heights = h[sel]
# Public square, garden and walk buffers. Exclude the monuments, walk
# and the opening at the north extension. Keep branches clear at eye level.
landmarks = [2167146205, 2167146225, 2167146206, 2167146224]
monuments = [sh.Point(nodes[key]).buffer(5.9) for key in landmarks]
walk = ways[25795452]
avenue = sh.LineString(walk).buffer(5.4)
areas = sh.union_all(
    [
        *monuments,
        avenue,
        paths.buffer(0.71),
        walls.buffer(2.5),
        sh.Point(10.06, -132.18).buffer(23),
    ]
)
free = park.difference(areas)
sh.prepare(free)


def clear(p):
    return bool(sh.contains_xy(free, *p))


def retain(p):
    # Outside trunks also reserve space near the edge of the square.
    return not park.contains(sh.Point(p)) or clear(p)


kept = [p for p in existing if retain(p)]


def grow(p, kind):
    if not clear(p):
        return
    if any(np.hypot(p[0] - q[0], p[1] - q[1]) < 4 for q in kept):
        return
    indices = tree.query_ball_point(p, 4)
    ht = heights[indices]
    if len(ht) < 9 or (ht > 4.5).sum() < 6:
        return
    high = np.percentile(ht, 96)
    if high < 4.9:
        return
    width = np.clip(np.sqrt(len(indices) / 110), 0.5, 1)
    # The Grand Allée is lined with live oaks.
    i, j = local(*p)
    allee = abs(i) < 20 and j > 58
    # Bound the canopy width near walls. The estimate is a card
    # distribution radius. The visible crown extends beyond it.
    w = np.clip(high * (0.25 + 0.095 * width), 2, 6.9)
    w = min(w, max(1.6, walls.distance(sh.Point(p)) * 0.69))
    if allee:
        w = max(2.85, w)
    out.append([*p, round(float(high), 2), round(float(w), 2), kind])
    kept.append(p)


out = []
for p in osm:
    grow(p, records[tuple(p)])
print(
    "accepted",
    len(out),
    "retained",
    sum(park.contains(sh.Point(q)) for q in kept) - len(out),
    "garden",
    len([p for p in out if garden.contains(sh.Point(*p[:2]))]),
)
density = gaussian_filter(counts, 1.48)
peaks = np.argwhere((density == maximum_filter(density, 9)) & (density > 5.5))
for j, i in sorted(peaks, key=lambda p: -density[tuple(p)]):
    p = [round(float(q), 2) for q in pos(i - 259.5, j - 259.5)]
    if not clear(p):
        continue
    if any(
        np.hypot(p[0] - q[0], p[1] - q[1]) < max(7.7, 0.55 * density[j, i])
        for q in kept
    ):
        continue
    grow(p, 0)
print(
    "all",
    len(out),
    "north",
    len([r for r in out if local(*r[:2])[1] < 0]),
    "garden",
    len([p for p in out if garden.contains(sh.Point(*p[:2]))]),
)
print("percentiles", np.percentile(np.array(out)[:, 2:4], [0, 25, 50, 75, 100], axis=0))
print("walk", sh.distance(paths, sh.points([p[:2] for p in out])).min())

result = {
    "walk": walk,
    "monuments": [nodes[key] for key in landmarks],
    "crowns": out,
    "remove": [p for p in existing if not retain(p)],
}
dest = root / "src/data/square.json"
if "--check" in sys.argv:
    assert json.loads(dest.read_text()) == result
else:
    dest.write_text(json.dumps(result, separators=(",", ":")) + "\n")
