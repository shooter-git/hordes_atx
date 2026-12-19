"""Rebuild the waterfront hotel paving from the reduced City 2023 rings.

Impervious cover 555153 and 555873 in avenue coordinates. The source
vertices retain millimetres to avoid snapping narrow jogs across one another.
See docs/jacinto-waterfront.md for the stair and deck height interpretation.
"""
import argparse
import json
from pathlib import Path

import shapely as sh

# Exterior simplified to 35 mm, water edge to 22 mm.
patio = [[293.707, 1469.717], [293.76, 1479.707], [293.711, 1481.28], [290.468, 1481.355], [290.192, 1486.109], [292.403, 1486.069], [292.281, 1488.517], [293.165, 1490.57], [293.373, 1491.182], [293.636, 1492.623], [293.64, 1493.48], [293.524, 1494.07], [293.203, 1494.982], [292.922, 1495.503], [292.179, 1496.618], [292.345, 1499.26], [289.998, 1499.153], [290.145, 1501.893], [266.882, 1501.645], [262.061, 1499.377], [261.928, 1487.979], [263.747, 1487.967], [263.762, 1486.123], [263.592, 1486.124], [266.688, 1485.884], [266.61, 1483.542], [265.943, 1483.318], [265.998, 1480.797], [265.995, 1471.441], [267.314, 1472.363], [272.041, 1474.019], [276.88, 1474.759], [280.828, 1474.748], [284.507, 1474.1], [287.121, 1473.257], [290.574, 1471.579], [290.533, 1469.786]]
water = [[282.092, 1497.222], [280.958, 1497.534], [279.334, 1497.843], [278.135, 1497.961], [276.848, 1497.94], [275.843, 1497.783], [274.869, 1497.507], [273.601, 1496.996], [272.771, 1496.529], [272.012, 1495.956], [271.587, 1495.571], [271.21, 1495.17], [270.884, 1494.74], [270.678, 1494.402], [270.437, 1493.876], [270.341, 1493.578], [270.264, 1493.204], [270.233, 1492.786], [270.31, 1492.032], [270.449, 1491.537], [270.618, 1491.121], [271.128, 1490.188], [271.423, 1489.787], [271.801, 1489.388], [272.928, 1488.548], [274.225, 1487.84], [274.715, 1487.625], [275.679, 1487.318], [276.392, 1487.176], [277.566, 1487.065], [278.471, 1487.064], [279.496, 1487.133], [280.709, 1487.297], [281.423, 1487.474], [282.094, 1487.72], [282.82, 1488.077], [283.408, 1488.427], [284.128, 1488.946], [284.648, 1489.425], [285.14, 1490.006], [285.554, 1490.671], [285.75, 1491.17], [285.892, 1491.821], [285.936, 1492.581], [285.868, 1493.41], [285.741, 1494.002], [285.516, 1494.586], [285.135, 1495.226], [284.608, 1495.85], [284.056, 1496.303], [283.461, 1496.651], [282.854, 1496.936]]


def points(p):
    return [[round(x, 3), round(y, 3)]
            for x, y in list(sh.orient_polygons(p).exterior.coords)[:-1]]


def tiles(p):
    rows = []
    for x in range(261, 294, 2):
        for z in range(1469, 1502, 2):
            clipped = p.intersection(sh.box(x, z, x + 2, z + 2))
            for piece in sh.get_parts(clipped):
                if piece.area > .0001:
                    rows.append(points(piece))
    return rows


def build():
    deck = sh.Polygon(patio)
    basin = sh.Polygon(water)
    rim = basin.buffer(.53, join_style="mitre")
    assert deck.contains(rim)
    upper = deck.intersection(sh.Polygon([
        (260, 1466), (295, 1466), (295, 1482.05), (286.6, 1482.05),
        (286.6, 1482.45), (284, 1483.3), (281, 1484.1), (278, 1484.1),
        (274, 1483.6), (271, 1482.7), (271, 1482.05), (260, 1482.05),
    ]))
    steps = [deck.intersection(sh.box(x, 1482.05, end, 1483.68))
             for x, end in [(265, 271), (286.6, 291)]]
    apron = deck.difference(sh.union_all([upper, *steps]))
    lower = max(sh.get_parts(apron), key=lambda g: g.area)
    assert abs(apron.area - lower.area) < .0001
    assert lower.contains(rim)
    return dict(deck=patio, pool=water, upper=points(upper), lower=points(lower),
                tiles=tiles(lower.difference(rim)), highTiles=tiles(upper))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    target = Path(__file__).resolve().parents[1] / "src/data/hotelDeck.json"
    data = json.dumps(build(), separators=(",", ":")) + "\n"
    if parser.parse_args().check:
        assert target.read_text() == data
    else:
        target.write_text(data)
