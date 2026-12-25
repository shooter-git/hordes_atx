"""Lay out the city's sports grounds.

    python pipeline/sports.py --osm raw/real-austin/places.json --points .cache/sports-pts.npz --ground .cache/sports-ground.json

Pitches, courts, greens, fences and masts come from OpenStreetMap with their
size and heading (© OpenStreetMap contributors, ODbL). What it leaves out was
traced by eye from the City's aerials of early 2025: pipeline/sports-traced.json.
The rake of the stands, the light masts and the skate bowl are measured in the
2017 USGS flight.

Writes src/data/sports.json: rectangles in their own frame, outlines, lines,
poles, the frames of the stands, and the ground of the skate park and of Myers
Stadium (bench/sports-ground.ts has what lay there) as posts for
src/creekBeds.ts.
"""

import argparse
import json
import math
from pathlib import Path

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[1]
X0, Z0 = -2000, -1800


def there(g):
    return (g["lon"] + 97.74) * 96200, (30.2747 - g["lat"]) * 110980


def frame(p):
    """Middle, half length, half width and heading of a mapped rectangle."""
    r = sh.Polygon(p).minimum_rotated_rectangle
    c = np.array(r.exterior.coords)
    a, b = c[1] - c[0], c[2] - c[1]
    if np.hypot(*a) < np.hypot(*b):
        a, b = b, a
    turn = math.atan2(a[1], a[0]) % math.pi
    return [round(r.centroid.x, 2), round(r.centroid.y, 2), round(float(np.hypot(*a)) / 2, 2), round(float(np.hypot(*b)) / 2, 2), round(turn, 4)]


# What each mapped rectangle is drawn as. The others lie on roofs, indoors or
# under the freeway's own layer (pipeline/east_avenue.py).
RECTS = {
    "football": [355593731],
    "goals": [187012729],
    "field": [1453294055],
    "tennis": [1025302419, 1025302420, 1025302421, 1025302422, 1025302423, 1025302424, 1025302425, 1025302426],
    "hoops": [137469387, 1234456851, 1234456852, 1234456853, 1317399190, 1317399197],
    "hoop": [1134622063],
    "sand": [355593752, 355593835, 355593837],
    "sands": [104137300],
}
# Ball diamonds read off the aerial: home plate, the pitcher's mound, how far
# the dirt reaches from it and the length of a base line. The softball infield
# is one disc of dirt.
DIAMONDS = [
    [-2027.9, 1005.7, -2028.5, 987.6, 25.4, 27.4],
    [-2089.6, 1005.7, -2085.8, 1018.7, 16.5, 18.3],
    [-2012.3, 1075.4, -1999.9, 1065.9, 19, 0],
]
BOARD = [-959.2, -369, 9.2, 8.2]

# Terraces: middle of the front edge, heading along it (the seats rise to the
# right of it), half length, foot, and pairs of depth and height above the
# lake. Where an end is cut back: depth and length of that half at its start
# and at the back, and which end.
STANDS = {
    # House Park, west and east.
    "now-1301": dict(at=(-997.1, -441.8), turn=89.6, half=36.4, y=14.6, rake=[(0, 15.1), (16.6, 22.4)], cut=[(9.5, 36.4), (17.5, 8), 1], box=[-6.5, 6.9, 14.4, 17.5, 27.2]),
    "now-1302": dict(at=(-932.6, -442.3), turn=-91.7, half=36.8, y=14.6, rake=[(0, 15.1), (16.6, 22.4)]),
    # Myers Stadium: the lower east stand and its northern turn, the upper
    # east stand, and the west stand before the garage.
    # Myers Stadium: the upper east stand, and the west stand before the garage.
    "now-1303": dict(at=(1020.1, -847.4), turn=-75, half=72, y=50.8, rake=[(0, 52.4), (16, 59)], cut=[(6, 72), (16.9, 49), -1]),
    "now-1304": dict(at=(900.9, -889.8), turn=105, half=74, y=45.2, rake=[(0, 45.6), (15, 51)]),
}
# The lower east stand of Myers Stadium lies on the slope of the ground and can
# be walked: its rows, its foot and its head, and both edges along and across
# from the middle of the pitch, which has the track round it.
MYERS = (956, -875)
TRACK = 45.2
BANK = [19, 45.2, 50.8, [(78.7, 50.5), (-62, 51), (-77, 48.5), (-95, 33)], [(80, 65.5), (-62, 65.5), (-82, 60), (-99, 43)]]
# The garage behind the west stand, without the stand.
GARAGE = "463679"


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--osm", required=True)
    ap.add_argument("--points", required=True)
    ap.add_argument("--ground", required=True)
    args = ap.parse_args()
    hand = json.loads((root / "pipeline/sports-traced.json").read_bytes())
    ways = {e["id"]: e for e in json.loads(Path(args.osm).read_bytes())["elements"]}
    ring = lambda k: [there(g) for g in ways[k]["geometry"]]
    flat = lambda p: [round(float(v), 1) + 0.0 for q in p for v in q]

    out = {"rects": [[kind, *frame(ring(k))] for kind, ids in RECTS.items() for k in ids]}
    # The court of the house on West 24th is mapped 1.5 m into its wing, and
    # like its neighbour has a red floor.
    small = [r for r in out["rects"] if r[0] == "hoops" and r[2] < -1400]
    small[0][1:5] = [-938.3, -1531, 8.6, 3.9]
    areas = [[kind, *flat(p)] for kind, p in hand["areas"]]
    for _, x, z, l, w, turn in small:
        c, d = math.cos(turn), math.sin(turn)
        areas.append(["track", *flat([(x + u * c - v * d, z + u * d + v * c) for u, v in ((-l - 0.6, -w - 0.4), (l + 0.6, -w - 0.4), (l + 0.6, w + 0.4), (-l - 0.6, w + 0.4))])])
    strips = [[kind, w, *flat(p)] for kind, w, p in hand["strips"]]
    fences = [[tall, *flat(p)] for _, tall, p in hand["fences"]]
    pins = []
    course = sh.Polygon(ring(255962136)).buffer(4)
    for k, e in sorted(ways.items()):
        t = e.get("tags", {})
        golf = t.get("golf")
        if golf == "pin":
            x, z = there(e)
            if course.contains(sh.Point(x, z)):
                pins += [round(x, 1), round(z, 1)]
        if golf in ("green", "tee", "fairway", "water_hazard", "bunker") and "geometry" in e:
            p = sh.Polygon(ring(k)).buffer(0)
            if not course.contains(p.centroid):
                continue
            q = p.simplify(0.35).exterior.coords[:-1]
            areas.append([{"water_hazard": "water", "bunker": "sand"}.get(golf, golf), *flat(q)])
    # The school's cinder track on Bouldin's flat runs along its mapped line.
    strips.append(["dirt", 4.2, *flat(sh.LineString(ring(469467816)).simplify(0.3).coords)])
    for k, tall in {1419054887: 1.4, 1419054888: 1.4, 1419054891: 1.4, 1511779616: 6.2, 1511779617: 6.2, 1488977196: 3.2, 1419042801: 2.2, 134158437: 2.4, 134158451: 2.4}.items():
        fences.append([tall, *flat(sh.LineString(ring(k)).simplify(0.25).coords)])
    poles = [["tennis", x, z, 13] for x, z in hand["poles"]["court"]] + [["tennis", x, z, 11.5] for x, z in hand["poles"]["greg"]] + [["tennis", x, z, 6] for x, z in hand["poles"]["skate"]]
    # Masts stand where they are mapped, or where the flight has their heads.
    aim = {"house": (-965, -441), "clark": (523, -732), "williams": (-1630, 750), "shores": (-2015, 970), "weber": (-2085, 1000)}
    for name, tall, spots in [
        ("house", 25, [13040473180, 13040473181, 13040473182, 13040473183]),
        ("clark", 23, [13816337209, 13816337210, 13816337211, 13816337212, 13816337213, 13816337214]),
        ("williams", 18, [13040312737, 13040312738, 13040312739, 13040312740, 13040312741, 13040312742]),
        ("shores", 24.5, [(-2012.1, 911.5), (-1980.5, 922), (-1984, 978.2), (-2009.5, 1009.2), (-2049.5, 913.4), (-2079.7, 924.9), (-2044.4, 1010.4), (-2074.8, 981.6)]),
    ]:
        for s in spots:
            x, z = s if isinstance(s, tuple) else there(ways[s])
            a = aim[name]
            poles.append(["mast", round(x, 1), round(z, 1), tall, round(math.atan2(a[1] - z, a[0] - x), 2)])
    # Those of Myers Stadium rise through the stands and the garage to one level.
    soil = json.loads(Path(args.ground).read_bytes())["myers"]
    for x, z in [(1028.7, -805.3), (1052.7, -902.9), (897.4, -946.6), (869.7, -840.1)]:
        y = soil["ground"][round((z - soil["z"]) / 2.5) * (4 * soil["wide"] + 1) + round((x - soil["x"]) / 2.5)]
        poles.append(["mast", x, z, round(88 - y, 1), round(math.atan2(MYERS[1] - z, MYERS[0] - x), 2)])

    # Benches of three to five rows, too low to be buildings.
    benches = [[*frame(ring(k)), 1 if k in (1453294053, 1453294054) else -1] for k in (1453294053, 1453294054, 1558736896, 1558736897, 1558736898)]
    areas.append(["court", *flat(sh.Polygon(ring(1488977196)).simplify(0.3).exterior.coords[:-1])])
    out |= {"areas": areas, "strips": strips, "fences": fences, "poles": poles, "pins": pins, "benches": benches, "ledges": [[h, *flat(p)] for h, p in hand["ledges"]], "diamonds": DIAMONDS, "board": BOARD}

    # The skate park as the flight has it, and the bowl of Myers Stadium flat,
    # with its stand: posts every 2.5 m over the ground that the game has.
    ground = json.loads(Path(args.ground).read_bytes())
    pts = np.load(args.points)["skate"]
    solid = pts[np.isin(pts[:, 3], (1, 2)) & (pts[:, 2] < 16.5)]
    park = sh.Polygon([p for kind, p in hand["areas"] if kind == "slab"][0])

    def skate(x, z):
        d = park.exterior.distance(sh.Point(x, z)) * (1 if park.contains(sh.Point(x, z)) else -1)
        near = solid[(np.abs(solid[:, 0] - x) < 1.25) & (np.abs(solid[:, 1] - z) < 1.25)]
        return (float(np.median(near[:, 2])), min(1, (d + 4) / 4)) if d > -4 and len(near) > 2 else None

    a = math.radians(105)
    seat = lambda u, v: (MYERS[0] + u * math.cos(a) + v * math.sin(a), MYERS[1] + u * math.sin(a) - v * math.cos(a))
    rows_, foot, head, inner, outer = BANK
    inner, outer = [seat(*p) for p in inner], [seat(*p) for p in outer]
    slope = sh.Polygon(inner + outer[::-1])
    front, crest = sh.LineString(inner), sh.LineString(outer)
    oval = sh.LineString([seat(-42.2, 0), seat(42.2, 0)]).buffer(36.5 + 8 * 1.22 + 1.2)
    infield = sh.unary_union([oval, sh.Polygon(inner + [seat(-60, 0), seat(60, 0)])]).buffer(0)

    def myers(x, z):
        p = sh.Point(x, z)
        if slope.contains(p):
            q, r = front.distance(p), crest.distance(p)
            # The slope starts a step behind the front, or it would lift the track.
            return foot + (head - foot) * max(0, q - 1.2) / (q + r - 1.2), 1
        d = infield.distance(p)
        if d < 6 and slope.distance(p) > d:
            return TRACK, 1 - d / 6
        d = slope.distance(p)
        if d < 5:
            q, r = front.distance(p), crest.distance(p)
            return foot + (head - foot) * q / (q + r), 1 - d / 5
        return None

    keys, posts = [], []
    for name, level in (("skate", skate), ("myers", myers)):
        g = ground[name]
        wide, deep = g["wide"], g["deep"]
        old = np.array(g["ground"]).reshape(4 * deep + 1, 4 * wide + 1)
        cut = np.zeros_like(old)
        for j in range(4 * deep + 1):
            for i in range(4 * wide + 1):
                if to := level(g["x"] + 2.5 * i, g["z"] + 2.5 * j):
                    cut[j, i] = (to[0] - old[j, i]) * to[1]
        first = len(keys)
        for b in range(deep):
            for c in range(wide):
                if np.abs(cut[4 * b : 4 * b + 5, 4 * c : 4 * c + 5]).max() >= 0.12:
                    keys.append((g["z"] + 10 * b - Z0) // 10 * 1000 + (g["x"] + 10 * c - X0) // 10)
        has = set(keys)
        for k in keys[first:]:
            b, c = k // 1000 - (g["z"] - Z0) // 10, k % 1000 - (g["x"] - X0) // 10
            for j in range(4):
                for i in range(4):
                    v = cut[4 * b + j, 4 * c + i]
                    # No seam at the rim: a post counts only when the squares round it are in.
                    if (j == 0 and k - 1000 not in has) or (i == 0 and k - 1 not in has) or (i == j == 0 and k - 1001 not in has):
                        v = 0
                    posts.append(int(round(v / 0.05)))
    out["bed"] = {"cells": keys, "cuts": posts}
    out["bank"] = [rows_, *flat(inner), *flat(outer)]

    stands, frames = [], {}
    for key, s in STANDS.items():
        a = math.radians(s["turn"])
        (ox, oz), h, rake, cuts = s["at"], s["half"], s["rake"], s.get("cut")
        deep = rake[-1][0] + 0.9
        at = lambda u, v: [round(ox + u * math.cos(a) - v * math.sin(a), 2), round(oz + u * math.sin(a) + v * math.cos(a), 2)]
        way = cuts[2] if cuts else 1
        end = lambda v: h if not cuts else min(h, float(np.interp(v, [cuts[0][0], cuts[1][0]], [h, cuts[1][1]])))

        def block(v):
            """Everything behind a line across the seats."""
            bend = [at(way * h, cuts[0][0])] if cuts and v < cuts[0][0] else []
            return [at(-way * h, v), at(way * end(v), v), *bend, at(way * end(deep), deep), at(-way * h, deep)]

        frames[key] = [ox, oz, round(a, 4), h, round(deep, 2), s["y"], *[v for q in rake for v in q], *([way, *cuts[0], *cuts[1]] if cuts else [])]
        stands.append({"id": key, "p": block(0), "h": round((s["box"][4] if "box" in s else rake[-1][1]) - s["y"], 2)})
    world = json.loads((root / "public/data/world.json").read_bytes())
    garage = sh.Polygon(next(b["p"] for b in world["buildings"] if b["id"] == GARAGE))
    (cx, cz), a = STANDS["now-1304"]["at"], math.radians(105)
    side = lambda u, v: (cx + u * math.cos(a) - v * math.sin(a), cz + u * math.sin(a) + v * math.cos(a))
    rest = garage.intersection(sh.Polygon([side(-300, 16.4), side(300, 16.4), side(300, 300), side(-300, 300)])).simplify(0.2)
    rows = {GARAGE: {"y": 42.61, "t": [[51.3, None]]}}
    outlines = {GARAGE: [[round(x, 2), round(z, 2)] for x, z in rest.exterior.coords[:-1]]}
    out |= {"stands": stands, "frames": frames, "outlines": outlines, "rows": rows}
    text = json.dumps(out, separators=(",", ":"))
    path = root / "src/data/sports.json"
    path.write_text(text + "\n")
    print({k: len(v) for k, v in out.items()}, path.stat().st_size, "bytes; bowl", min(posts) * 0.05, max(posts) * 0.05)


if __name__ == "__main__":
    main()
