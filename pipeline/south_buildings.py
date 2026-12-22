"""Classify the buildings south of Lady Bird Lake and read their roofs.

The City layer gives an outline and one maximum height, which south of the
lake is often the top of a tree over the house. Compare it with the class 6
and class 5 returns of the 2017 USGS flight, then infer what stands on each
outline from its size, its roof and the street it faces.

Output, by building id: [kind, front wall, roof in metres above the lake,
roof relief in decimetres]. The names of the kinds are in src/southPlan.ts.
"""

import json
import math
import re

import numpy as np
import shapely as sh
from city_scan import base, cell, empty, lake, root, scan

x0, z0, x1, z1 = -1400, 1280, 500, 3130
tiles = ("3097424d4", "3097433c3", "3097502b2", "3097511a1")
world = json.loads((root / "public/data/world.json").read_bytes())
sources = json.loads((root / "pipeline/sources.json").read_bytes())
parade = re.compile(r"^(S CONGRESS AVE|S 1ST ST|S LAMAR BLVD|BARTON SPRINGS RD|[EW] RIVERSIDE DR|MUSIC LN)$")
# Modelled by hand elsewhere.
soco = set(re.findall(r": '(\d+)',", (root / "src/socoPlan.ts").read_text()))
own = {"27978", "1329477", "1329594", "484073", "507047"} | soco
# The City's height is right although the flight found a lower roof.
# Doors lead to these roofs, which keep the level that saved games know.
lobbies = {"118160", "221201", "357836", "463080", "463209", "464366", "464579", "466798", "486692", "549767", "571305", "84580"}
rebuilt = {"501727", "485476", "505243", "652537", "548333", "571305", "622473", "588686", "58569"}


def planes():
    cols, rows = int((x1 - x0) / cell), int((z1 - z0) / cell)
    out = {k: np.full((rows, cols), empty, dtype=np.int16) for k in (5, 6)}
    for tile in tiles:
        name = tile + ".laz"
        scan(root / "raw" / name, sources["surveyFiles"][name], (x0, z0, cols, rows), out)
    return {k: np.where(v == empty, np.nan, v / 100 + base - lake) for k, v in out.items()}


def soil(x, z):
    t = world["terrain"]
    u, v = (x - t["x"]) / t["step"], (z - t["z"]) / t["step"]
    i, j = int(v), int(u)
    s, q = u - j, v - i
    h = lambda a, b: t["heights"][a * t["cols"] + b]
    return (h(i, j) * (1 - s) + h(i, j + 1) * s) * (1 - q) + (h(i + 1, j) * (1 - s) + h(i + 1, j + 1) * s) * q


def south(x, z):
    ring = world["water"][0]
    n = 0
    for (a, c), (b, d) in zip(ring, ring[1:] + ring[:1]):
        if (a > x) != (b > x) and c + (x - a) / (b - a) * (d - c) < z:
            n += 1
    return n > 1


def roof(b, lidar, floor):
    """Ridge height and relief, above the lake, or the City's height."""
    p = np.array(b["p"])
    city = floor + b["h"]
    if b["id"] in lobbies:
        return city, 0
    if p[:, 0].min() < x0 + 2 or p[:, 0].max() > x1 - 2 or p[:, 1].min() < z0 + 2 or p[:, 1].max() > z1 - 2:
        return city, None
    i, j = ((p.min(axis=0) - [x0, z0]) / cell).astype(int)
    I, J = ((p.max(axis=0) - [x0, z0]) / cell).astype(int) + 1
    u, v = np.meshgrid(x0 + (np.arange(i, I) + 0.5) * cell, z0 + (np.arange(j, J) + 0.5) * cell)
    mask = sh.contains_xy(sh.Polygon(b["p"]), u, v)
    top = lidar[6][j:J, i:I][mask]
    leaf = lidar[5][j:J, i:I][mask]
    top = top[np.isfinite(top)]
    if len(top) < 0.45 * mask.sum() or np.median(top) - floor < 2:
        return city, None
    # A penthouse should not lift the whole of a large roof.
    ridge, eave = np.percentile(top, [96 if len(top) < 3800 else 75, 12])
    if ridge > city - 1.5:
        return max(ridge, floor + 2.2), ridge - eave
    # Lower in 2017: a tree overhead, or a building put up since?
    leaf = leaf[np.isfinite(leaf)]
    shaded = len(leaf) > 0.04 * mask.sum() and np.percentile(leaf, 98) > city - 2.5
    if b["id"] in rebuilt or (not shaded and city - ridge > 3 and sh.Polygon(b["p"]).area < 900):
        return city, None
    return max(ridge, floor + 2.2), ridge - eave


def main():
    lidar = planes()
    links = []
    for r in world["roads"]:
        if r.get("foot") or r.get("bridge") is not None:
            continue
        for a, b in zip(r["p"], r["p"][1:]):
            if max(a[1], b[1]) > 1450 and a != b:
                links.append((sh.LineString([a, b]), r["w"] / 2, r.get("name") or ""))
    tree = sh.STRtree([k[0] for k in links])
    out, count = {}, {}
    for b in world["buildings"]:
        p = b["p"]
        xs, zs = zip(*p)
        x, z = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
        if z < 1500 or b.get("landmark") or b["id"] in own or not south(x, z):
            continue
        shape = sh.Polygon(p)
        floor = soil(x, z)
        top, relief = roof(b, lidar, floor)
        high = top - floor
        # The wall nearest to any street, square on to it, is the front.
        best, front, road = 1e9, 0, ""
        for i, (a, c) in enumerate(zip(p, p[1:] + p[:1])):
            length = math.dist(a, c)
            if length < 2.2:
                continue
            nx, nz = -(c[1] - a[1]) / length, (c[0] - a[0]) / length
            mid = sh.Point((a[0] + c[0]) / 2, (a[1] + c[1]) / 2)
            for k in tree.query(mid, predicate="dwithin", distance=75):
                line, half, name = links[k]
                q = line.interpolate(line.project(mid))
                far = mid.distance(q)
                facing = ((q.x - mid.x) * nx + (q.y - mid.y) * nz) / (far or 1)
                score = far - half + 14 * (1 - facing) - min(6, 0.4 * length)
                if score < best:
                    best, front, road = score, i, name
        if shape.area > 960 or high > 14.5:
            kind = 4
        elif shape.area < 40 or high < 2.9:
            kind = 1
        elif parade.match(road) and best < 16 and high < 9:
            kind = 2
        else:
            kind = 0 if shape.area < 335 else 3
        flat = -1 if relief is None else round(10 * relief)
        out[b["id"]] = [kind, front, round(top, 2 if b["id"] in lobbies else 1), flat]
        count[kind] = count.get(kind, 0) + 1
    print(len(out), dict(sorted(count.items())))
    rows = ",\n".join(f'"{k}":{json.dumps(v, separators=(",", ":"))}' for k, v in out.items())
    (root / "src/data/southBuildings.json").write_text("{\n" + rows + "\n}\n")


if __name__ == "__main__":
    main()
