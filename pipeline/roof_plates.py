"""Shared massing for skyline reflection rays and ground shadow bakes."""

import json
import subprocess
from functools import cache
from pathlib import Path

import numpy as np
from shapely import Point, Polygon, box
from shapely.affinity import rotate, translate

root = Path(__file__).resolve().parents[1]
layers = json.loads((root / "src/data/setbacks.json").read_bytes())


def campus(polygon, church=False):
    left, north, angle = (51.43, -966.42, 0.0798) if church else (-75.4, -1003.5, 0.09)
    return translate(
        rotate(polygon, angle, origin=(0, 0), use_radians=True), left, north
    )


@cache
def avenue():
    return json.loads(
        subprocess.check_output(
            ["node", "--import", "tsx", "pipeline/avenue-plates.mjs"], cwd=root
        )
    )


def county(u, v, end, side):
    return translate(
        rotate(box(u, v, end, side), 0.306, origin=(0, 0), use_radians=True),
        -569.91,
        120.065,
    )


def courthouse(p):
    return Polygon([county_point(35.46, -12.85), county_point(35.46, 21.21), *p[22:40]])


def county_point(u, v):
    c, s = np.cos(.306), np.sin(.306)
    return -569.91 + u*c - v*s, 120.065 + u*s + v*c


def contact(building):
    if building["id"] == "677681":
        p = building["p"]
        return Polygon(p[42:] + p[:18]).union(courthouse(p))
    if building["id"] == "569077":
        return Polygon(layers["569077"][0]["p"])
    if building["id"] == "697547":
        return Polygon(avenue()["west"])
    key = building["id"]
    if key == "718615":
        return campus(box(14, 61, 83, 116))
    if key == "699919":
        return campus(
            Polygon(
                [
                    (54.7, 12.62),
                    (88, 12.62),
                    (88, 21),
                    (92.6, 21),
                    (92.6, 55.3),
                    (54.7, 55.3),
                ]
            )
        )
    shape = Polygon(building["p"])
    return shape if key == "610756" else shape.convex_hull


def surfaces(building, ground):
    """Yield each volume's boundary, bottom and top in lake-relative metres."""
    key = building["id"]
    lot = Polygon(building["p"])
    if key in ("549696", "588778", "633420", "732333", "590681", "676189"):
        tall = key in ("590681", "676189")
        yield lot, ground, 43.8 if tall else 41.32
        yield lot.buffer(-2), 43.8 if tall else 41.32, 45.67 if tall else 42.31
    elif key in avenue()["surfaces"]:
        for points, base, top in avenue()["surfaces"][key]:
            yield Polygon(points), ground if base is None else base, top
    elif key == "568150":
        # Split the two slopes into short steps for the ground shadows
        # and low-resolution reflection probes. The profile check uses
        # the rendered triangles, including parapets and lamps.
        def garage(a, n, b, s):
            return translate(
                rotate(box(a, n, b, s), 0.312, origin=(0, 0), use_radians=True),
                -625.655,
                196.45,
            )

        for x in np.linspace(-31.44, 31.44, 25)[:-1]:
            m = x + 1.31
            north, south = (
                (41.29, 41.29)
                if m < -18.1
                else (39.77, 42.77)
                if m > 18.25
                else (40.5905 - 0.04326 * m, 42.094 + 0.04092 * m)
            )
            yield garage(x, -19.75, x + 2.62, 1.18), ground, north + 0.9
            yield garage(x, 1.18, x + 2.62, 19.75), ground, south + 0.9
        for a, n, b, s, h in [
            (-1.37, -3.2, 1.84, 5.2, 44.81),
            (1.84, -3.2, 4.4, 2, 43.96),
            (28.41, -17.93, 31.44, -11.17, 45.46),
            (28.25, -11.17, 31.44, 1.18, 43.82),
        ]:
            yield garage(a, n, b, s), ground, h
    elif key == "677392":
        # Elevated canopy over the public walk. Sample both slopes.
        for j in range(14):
            v = 3.655 + j * 6.85 / 14
            z = 3.655 + (j + 1) * 6.85 / 14
            rise = [34.49 - 1.09 * abs(a - 7.08) / 3.425 for a in (v, z)]
            yield county(-17.35, v, 3.6, z), min(rise) - 0.2, max(rise) + 0.05
    elif key == "677681":
        # Keep both public walks out of the ground contact shadow.
        p = building["p"]
        yield Polygon(p[47:] + p[:16]), ground, 41.5
        yield Polygon(p[15:18] + p[42:48]), ground, 41.5
        yield courthouse(p), ground, 42.25
        for a, b, h in [(1.08, 15, 38.55), (15, 26.3, 38.42)]:
            edge = [(a, -17.58), (a, -14.4), (b, -14.4), (b, -17.58)]
            yield Polygon([county_point(u, v + .0156*u) for u, v in edge]), 35, h
        end = [(26.3, -17.18), (26.3, -5.18), (35.62, -5.18), (35.62, -11.02), (30.46, -17.18)]
        yield Polygon([county_point(*q) for q in end]), 35, 37.65
        yield county(26.3, -17.18, 30.46, -11.1), 37.65, 39.8
        # The jail's open steel lattice casts no solid shadow.
        for u, v, end, side, top in [
            (-82.5, -12.2, -44.87, 25.82, 75.82),
            (-82.5, -12.2, -44.87, 1.29, 80.68),
            (-70.4, 1.29, -56.9, 18.6, 80.63),
            (-78.75, -21.17, -47.72, -12.2, 46.28),
            (-43.92, 12.7, -7.37, 23.85, 52.62),
            (-39.7, 23.85, -7.37, 35.18, 52.62),
            (-43.1, 35.18, -7.37, 48.41, 52.62),
            (-7.37, 36.62, -2.23, 48.41, 52.62),
            (-7.37, 12.91, -2.23, 24.29, 53.28),
            (-27.9, 33.08, -21.65, 35.92, 58.36),
            (-41, 13.54, -38, 19.43, 55.43),
            (-6.95, 14, -4.05, 19.86, 55.45),
            (-37.24, 22.24, -34.15, 28.22, 55.49),
            (-7.22, 23.48, -4.25, 26, 55.45),
            (-36.61, 33.6, -34.4, 35.8, 57.09),
            (-22.34, -12.6, -14.86, -7.84, 47.86),
            (-24.6, -23.7, -19.6, -17.48, 46.18),
            (-19.2, -36.6, -16, -30.8, 43.45),
            (-19.2, -3.75, -16, 2.18, 43.45),
            (-9.2, -17.56, 1.95, -14.3, 43.45),
            (-57.56, 27.8, -48.5, 32.5, 44.83),
            (35.9, -12.8, 45.1, 21.2, 42.25),
            (45.1, -12.5, 97, 21.7, 46.86),
            (53.91, 21.7, 88.14, 35.64, 46.86),
            (47.2, -7.27, 93.73, 17.31, 54.83),
            (54.65, -25.37, 87.19, -7.27, 60.16),
            (57.7, -7.27, 84.65, 17.1, 60.16),
            (66, -2.7, 76.4, 5.34, 63.22),
            (49.75, -20.69, 54.81, -13.04, 63.27),
        ]:
            yield county(u, v, end, side), 41.5, top
        for mid, low, crest in [(-5.426, 80.68, 83.585), (18.976, 75.82, 78.73)]:
            for r in [6, 4, 2]:
                yield (
                    county(-82.5, mid - r, -44.87, mid + r),
                    low,
                    crest - 0.069 * (r - 1) ** 2,
                )
    elif key == "652349":

        def academic(shape):
            return translate(
                rotate(shape, 0.0815, origin=(0, 0), use_radians=True), 96.97, -973.55
            )

        east = academic(
            Polygon(
                [
                    (35.25, 51.9),
                    (53.1, 51.9),
                    (53.1, -5),
                    (140, -5),
                    (140, 150),
                    (35.25, 150),
                ]
            )
        )
        court = academic(
            Polygon(
                [
                    (53.1, 20.7),
                    (42.2, 20.7),
                    (42.1, 31.7),
                    (39.4, 33.9),
                    (39.4, 41.35),
                    (37.1, 41.35),
                    (37.1, 51.9),
                    (53.1, 51.9),
                ]
            )
        )
        yield lot.difference(east).difference(court), ground, 56.45
        yield lot.intersection(east), ground, 57.49
        for a, b, c, d in [
            (35.55, 45.9, 37.1, 98.1),
            (53.3, 0.4, 54.6, 59.7),
            (81.95, 109.9, 83.35, 144.6),
            (128.5, 39.9, 130, 98.6),
        ]:
            yield academic(box(a, b, c, d)), 57.49, 61.03
        yield academic(box(39.2, -40, 45.4, 0)), 42.31, 44
    elif key == "533822":
        # Keep the dome shadow local to its drum. A single tall prism
        # here overshades the extension and hides much of the skyline.
        def state(shape):
            return translate(
                rotate(shape, 0.32, origin=(0, 0), use_radians=True), -33.155, 1.845
            )

        for sign in (-1, 1):
            for low, high, width, top in [
                (18, 83, 16, 60.95),
                (18, 78, 10, 62.69),
                (18, 72, 5, 64.28),
            ]:
                yield (
                    state(box(sign * low, 1 - width, sign * high, 1 + width)),
                    ground,
                    top,
                )
            for v in (-18, 19):
                yield state(box(56 * sign, v - 8, 79 * sign, v + 8)), ground, 64.35
                yield state(box(62 * sign, v - 3, 72 * sign, v + 3)), 64.35, 67.87
            yield state(box(69 * sign, 8, 73 * sign, 13)), 64, 71.8
        for width, top in [(19.3, 66.61), (14.1, 69.62), (9, 73.58)]:
            yield state(box(-width, -46.9, width, 38.5)), ground, top
        center = Point(0.29, 1.33)
        for r, low, hi in [
            (15.3, 67, 89.21),
            (11.8, 89, 97.6),
            (9.6, 97, 103.26),
            (7.6, 103, 107.2),
            (5, 107, 110.8),
            (2.91, 110, 122.4),
            (1, 122, 128.65),
        ]:
            yield state(center.buffer(r, quad_segs=5)), low, hi
    elif key == "655736":
        # Fence and partially framed levels. Omit open crane trusses, which
        # should not cast the shadow of a solid block across the street.
        yield lot, ground, ground + 2.52
        for x, z, cols, rows, levels in [
            (-52, -110, 10, 2, 5),
            (-51, -62, 5, 5, 4),
            (-52, 25, 5, 6, 3),
        ]:
            w, d = cols * 10, rows * 12
            frame = Polygon([(x, z), (x + w, z), (x + w, z + d), (x, z + d)])
            footprint = translate(
                rotate(frame, 0.312, origin=(0, 0), use_radians=True), 51, 1228
            )
            yield footprint, ground, max(ground, 2 + levels * 5.2)
    elif key == "718615":
        # Current slabs rather than the obsolete solid garage. Leave the
        # gap beside the classrooms and split the L into convex pieces.
        for a, b, c, d in [(11.8, 34, 50.5, 58), (11.8, 58, 89, 118)]:
            yield campus(box(a, b, c, d)), ground, ground + 2.52
        yield contact(building), ground, 57.6
        yield campus(box(14, 61, 71, 116)), 57.6, 77.6
        yield campus(box(53, 61, 71, 78)), 77.6, 118.28
        yield (
            campus(Polygon([(45, 78), (71, 78), (71, 105), (67, 116), (45, 116)])),
            77.6,
            118.28,
        )
        yield campus(box(53, 70, 65, 86)), 118.28, 121.4
    elif key == "699919":
        yield campus(box(54.7, 12.62, 88, 21)), ground, 49.5
        yield campus(box(54.7, 21, 92.6, 55.3)), ground, 48.75
        for i in range(5):
            d = 9.5 - 1.9 * i
            yield (
                campus(box(53.15, 45.75 - d, 94.22, 45.75 + d)),
                48.75,
                53.55 - 0.497 * (d - 0.95),
            )
        yield campus(box(73.21, 44.38, 75.91, 47.08)), 53, 56.55
    elif key == "610756":
        # Stepped strips approximate the two principal gables at the
        # shadow atlas's two-metre resolution. The needle is subpixel.
        for u, v, x, z, h in [
            (0, 0, 8, 11.2, 48.9),
            (8, 7.19, 24, 11.2, 46.2),
            (18.62, -13.23, 24, -7.89, 48.71),
            (19.84, -7.9, 24, 7.19, 46.2),
            (14.13, 23.45, 38.11, 27.82, 49.92),
        ]:
            yield campus(box(u, v, x, z), True), ground, h
        for mid, span, a, b, east, h, pitch in [
            (30.55, 6.74, -14.05, 23.8, False, 55.9, 0.56),
            (17.42, 6.24, -0.52, 31, True, 55.89, 0.51),
            (8.25, 5.44, 17.42, 27.71, False, 55.85, 0.51),
        ]:
            for i in range(4):
                d = span * (1 - i / 4)
                strip = (
                    box(a, mid - d, b, mid + d) if east else box(mid - d, a, mid + d, b)
                )
                yield campus(strip, True), ground, h - (d - span / 8) * pitch
        yield campus(box(19.79, 9.21, 24.93, 13.65), True), ground, 64.26
        yield campus(box(21.42, 10.42, 23.54, 12.54), True), 64.26, 69.31
    elif key in layers:
        for layer in layers[key]:
            if layer["finish"] == "spire":
                continue
            parent = layer["parent"]
            low = ground if parent < 0 else layers[key][parent]["top"]
            yield Polygon(layer.get("p", building["p"])), low, layer["top"]
    else:
        yield lot, ground, ground + building["h"]


def centers_on_land(world):
    t = world["terrain"]
    heights = np.array(t["heights"]).reshape((t["rows"], t["cols"]))
    a = np.array([Polygon(b["p"]).bounds for b in world["buildings"]])
    centers = (a[:, :2] + a[:, 2:]) / 2
    u, v = ((centers - [t["x"], t["z"]]) / t["step"]).T
    u = np.clip(u, 0, t["cols"] - 1.001)
    v = np.clip(v, 0, t["rows"] - 1.001)
    x, z = u.astype(int), v.astype(int)
    h = sum(
        heights[z + j, x + i] * np.abs(1 - i - u + x) * np.abs(1 - j - v + z)
        for i in [0, 1]
        for j in [0, 1]
    )
    return centers, h
