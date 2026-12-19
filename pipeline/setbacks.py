"""Bake nested, surveyed roof plates for downtown Austin and the lakefront."""

import json
import math
import sys
from pathlib import Path

import shapely as sh
from shapely.affinity import rotate, translate

root = Path(__file__).resolve().parents[1]

# Local X, Z axes about the midpoint of the City bounds. Positive Z points
# down the street grid. Roof elevations use the same lake reference as the DEM.
# Each storey count is a rendering estimate. Parents precede their children.
#      parent, top, floors, finish, outline in local metres
# Parent -1 means the exterior ring. Use four bounds or a hand-fitted polygon.
# Survey frames for the lakefront use a local origin in game metres.
survey_origins = {
    "569077": (0, 0),
    "466764": (0, 0),
    "190232": (-1355.94, 522.76),
    "504145": (-456.517, 1655.824),
}
plans = {
    # One American Center. The three south terraces each return in two
    # steps along the east and west walls. Coordinates follow Congress.
    "466764": (
        0.306,
        [
            (-1, 36.81, 4, "arcade", None),
            (
                0,
                41.1,
                1,
                "cream",
                [
                    (-128.4, 703.36),
                    (-76.34, 703.36),
                    (-74.36, 705.9),
                    (-74.36, 706.09),
                    (-70.4, 706.25),
                    (-68.7, 704.68),
                    (-57.2, 704.68),
                    (-56.15, 706.25),
                    (-56.44, 768.75),
                    (-74, 768.75),
                    (-74, 772.55),
                    (-128.4, 772.55),
                ],
            ),
            (
                1,
                45.42,
                1,
                "cream",
                [
                    (-128.4, 703.36),
                    (-76.34, 703.36),
                    (-74.36, 705.9),
                    (-74.36, 706.09),
                    (-70, 709.5),
                    (-68, 707.6),
                    (-61, 707.6),
                    (-59.2, 709.5),
                    (-59.46, 764.49),
                    (-74, 764.49),
                    (-74, 772.55),
                    (-128.4, 772.55),
                ],
            ),
            (2, 50.3, 1, "cream", [-129, 703.36, -73.6, 772.4]),
            (
                3,
                59.87,
                2,
                "cream",
                [
                    (-127.46, 704.0),
                    (-127.46, 771.7),
                    (-73.62, 772.23),
                    (-73.62, 746.421),
                    (-75.32, 744.85),
                    (-75.32, 744.54),
                    (-73.62, 743.003),
                    (-73.62, 726.501),
                    (-75.32, 724.93),
                    (-75.32, 724.62),
                    (-73.62, 723.083),
                    (-73.62, 704.0),
                ],
            ),
            (
                4,
                63.73,
                1,
                "cream",
                [
                    (-124.24, 715.26),
                    (-110.64, 715.26),
                    (-110.64, 703.54),
                    (-73.66, 703.54),
                    (-73.66, 765.14),
                    (-76.14, 765.14),
                    (-76.14, 769.25),
                    (-124.24, 769.25),
                ],
            ),
            (
                5,
                67.65,
                1,
                "cream",
                [
                    (-121.18, 718.18),
                    (-110.64, 718.18),
                    (-110.64, 703.54),
                    (-73.66, 703.54),
                    (-73.66, 765.14),
                    (-76.14, 765.14),
                    (-76.14, 766.98),
                    (-121.18, 766.98),
                ],
            ),
            (
                6,
                71.49,
                1,
                "cream",
                [
                    (-118.23, 721.34),
                    (-110.64, 721.34),
                    (-110.64, 703.54),
                    (-73.66, 703.54),
                    (-73.66, 765.14),
                    (-76.14, 765.14),
                    (-76.14, 765.06),
                    (-118.23, 765.06),
                ],
            ),
            (
                7,
                102.59,
                8,
                "cream",
                [
                    (-74.22, 764.84),
                    (-73.92, 704.34),
                    (-110.08, 704.34),
                    (-110.166, 723.63),
                    (-109.02, 724.79),
                    (-110.176, 725.96),
                    (-110.255, 743.461),
                    (-109.02, 744.71),
                    (-110.266, 745.971),
                    (-110.35, 764.84),
                ],
            ),
            (
                8,
                106.51,
                1,
                "cream",
                [
                    (-110.45, 704.28),
                    (-73.96, 704.28),
                    (-73.96, 745.07),
                    (-77.46, 745.07),
                    (-77.46, 761.9),
                    (-106.89, 761.9),
                    (-106.89, 745.07),
                    (-110.45, 745.07),
                ],
            ),
            (
                9,
                110.41,
                1,
                "cream",
                [
                    (-110.45, 704.28),
                    (-73.96, 704.28),
                    (-73.96, 745.07),
                    (-80.45, 745.07),
                    (-80.45, 759.07),
                    (-103.91, 759.07),
                    (-103.91, 745.07),
                    (-110.45, 745.07),
                ],
            ),
            (10, 118.11, 2, "cream", [-110.29, 704.34, -73.88, 744.98]),
            (
                11,
                121.99,
                1,
                "cream",
                [
                    (-110.45, 704.28),
                    (-73.96, 704.28),
                    (-73.96, 725.19),
                    (-77.41, 725.19),
                    (-77.41, 741.93),
                    (-106.93, 741.93),
                    (-106.93, 725.19),
                    (-110.45, 725.19),
                ],
            ),
            (
                12,
                125.88,
                1,
                "cream",
                [
                    (-110.45, 704.28),
                    (-73.96, 704.28),
                    (-73.96, 725.19),
                    (-80.51, 725.19),
                    (-80.51, 739.05),
                    (-103.96, 739.05),
                    (-103.96, 725.19),
                    (-110.45, 725.19),
                ],
            ),
            (13, 133.66, 2, "cream", [-110.2, 704.34, -73.88, 725.1]),
            (14, 137.55, 1, "cream", [-106.98, 707.59, -77.41, 721.74]),
            (15, 142.19, 0, "cap", [-103.21, 710.81, -81.09, 718.94]),
            (16, 143.28, 0, "cap", [-100.71, 713.55, -94.39, 716.92]),
        ],
    ),
    # Waller Creek. The two sloping roofs are generated by boathouse.ts.
    "505907": (0.7755, [(-1, 13.75, 2, "rowing", None)]),
    # Fifth & Lamar retail, parking ramp and Spring. The long western
    # and north returns of the deck enclose a lower open parking surface.
    "190232": (
        math.radians(23.8),
        [
            (-1, 25.46, 2, "plaza", None),
            (
                0,
                28.03,
                1,
                "deck",
                [
                    (31.75, 60),
                    (80, 60),
                    (80, 126),
                    (38, 126),
                    (38, 96),
                    (31.65, 96),
                    (31.65, 90),
                    (38, 90),
                    (38, 87.9),
                    (70, 87.9),
                    (70, 91.8),
                    (74, 91.8),
                    (74, 82.2),
                    (31.65, 82.2),
                    (31.65, 69.7),
                    (25.6, 69.7),
                    (25.6, 100),
                    (14.1, 100),
                    (14.1, 69.7),
                    (8.05, 69.7),
                    (8.05, 99),
                    (-1, 99),
                    (-1, 60),
                    (8.05, 60),
                    (8.05, 67.8),
                    (31.75, 67.8),
                ],
            ),
            (
                1,
                131.43,
                35,
                "spring",
                [
                    (46.4, 97.3),
                    (48.4, 95.4),
                    (76.9, 95.4),
                    (78.65, 97.15),
                    (78.65, 118.7),
                    (75.1, 118.7),
                    (74, 121.35),
                    (48.1, 121.35),
                    (46.4, 119.6),
                ],
            ),
            (
                2,
                137.22,
                2,
                "spring",
                [
                    (46.6, 95.6),
                    (62.75, 95.6),
                    (62.75, 103.42),
                    (69.3, 103.42),
                    (69.3, 105.7),
                    (78.45, 105.7),
                    (78.45, 121.2),
                    (62.1, 121.2),
                    (62.1, 112.42),
                    (55.9, 112.42),
                    (55.9, 111.4),
                    (46.6, 111.4),
                ],
            ),
            (3, 138.67, 0, "silver", [46.7, 95.7, 62.5, 103.3]),
            (3, 138.79, 0, "silver", [62.4, 112.6, 78.35, 121]),
            (3, 140.66, 0, "cap", [56.1, 103.55, 69.1, 112.3]),
            (6, 143.05, 0, "cap", [61.3, 104, 65, 111.7]),
        ],
    ),
    # Former Statesman. Office and printing wings, raised collar, press hall.
    "504145": (
        math.radians(35.6),
        [
            (-1, 14.66, 2, "office", None),
            (
                0,
                19.77,
                1,
                "plant",
                [
                    (54.55, -1),
                    (175, -1),
                    (175, 146),
                    (72.35, 146),
                    (72.35, 101.25),
                    (54.55, 101.25),
                ],
            ),
            (
                1,
                21.73,
                0,
                "collar",
                [
                    (85.8, 78.95),
                    (155.7, 78.95),
                    (155.7, 110.95),
                    (85.8, 110.95),
                    (85.8, 106.9),
                    (109.6, 106.9),
                    (109.6, 82.6),
                    (85.8, 82.6),
                ],
            ),
            (2, 29.81, 1, "press", [110, 82.63, 155.45, 106.72]),
        ],
    ),
    # Red River. The illuminated architectural spire is independent of the roof.
    "718540": (
        0.3064,
        [
            (-1, 42.64, 7, "silver", None),
            (0, 49.55, 1, "deck", [9, -7.9, 42, 42]),
            (
                0,
                137.71,
                30,
                "blue",
                [
                    (-43, -31),
                    (-16, -31),
                    (-16, -40),
                    (32, -40),
                    (32, -41),
                    (41, -41),
                    (41, -8),
                    (-43, -8),
                ],
            ),
            (2, 146.11, 0, "crown", [-42, -19, 41, -17]),
            (2, 147.2, 0, "cap", [-4, -29, 24, -19.2]),
        ],
    ),
    # Neches. Two linked wings around an open southwest terrace.
    "588439": (
        0.3141,
        [
            (-1, 44.3, 8, "buff", None),
            (
                0,
                120.19,
                23,
                "ivory",
                [(-18, -45), (46, -45), (46, 40), (24, 40), (24, -22), (-18, -22)],
            ),
            (
                1,
                123.8,
                0,
                "stone",
                [(-12, -41), (45, -41), (45, 37), (28, 37), (28, -27), (-12, -27)],
            ),
            (2, 127, 0, "cap", [30, -35, 40, -16]),
        ],
    ),
    # Guadalupe. Broad south slab with three upper shoulders.
    "734506": (
        0.3113,
        [
            (-1, 46.27, 6, "deck", None),
            (0, 109.86, 14, "bronze", [-34, 4, 44, 42]),
            (1, 114.75, 1, "bronze", [-28, 9, 38, 38]),
            (2, 121.79, 2, "vault", [-27.5, 10.8, 37, 36.7]),
        ],
    ),
    # Colorado. Diagonal joint between the upper wings.
    "733229": (
        0.2947,
        [
            (-1, 39.13, 3, "stone", None),
            (0, 50.29, 3, "deck", [4, 16, 45, 27]),
            (
                0,
                74.17,
                9,
                "sand",
                [
                    (13, -44),
                    (41, -16),
                    (40, 8),
                    (5, 8),
                    (5, -2),
                    (17, -2),
                    (17, -17),
                    (4, -33),
                ],
            ),
            (
                0,
                94.98,
                15,
                "smoke",
                [(-50, -21), (-29, -44), (-9, -44), (16, -17), (16, -2), (-50, -3)],
            ),
            (0, 44.1, 1, "buff", [-50, -2.3, -19, 40]),
            (
                3,
                99.73,
                1,
                "silver",
                [(-43, -15), (-28, -30), (5, -30), (17, -17), (17, -3), (-43, -3)],
            ),
        ],
    ),
    # Littlefield, the six narrow stores and the north hotel share a City
    # roof outline. Lidar shows a rounded corner and a longer south face.
    # Keep the original ring for inventory comparisons. The first section
    # below sets the ground wall for the visible model and collision.
    "569077": (
        0.306,
        [
            (
                -1,
                23,
                1,
                "buff",
                [
                    (-16.67, 687.55),
                    (-16.67, 709.55),
                    (-16.88, 709.55),
                    (-16.88, 768.08),
                    (-16.791, 768.979),
                    (-16.529, 769.844),
                    (-16.103, 770.641),
                    (-15.53, 771.34),
                    (-14.831, 771.913),
                    (-14.034, 772.339),
                    (-13.169, 772.601),
                    (-12.27, 772.69),
                    (31.83, 772.69),
                    (31.83, 741.1),
                    (28.7, 741.1),
                    (28.7, 736.4),
                    (31.18, 736.4),
                    (31.18, 730),
                    (22, 730),
                    (22, 714.6),
                    (31.4, 714.6),
                    (32.66, 687.55),
                ],
            ),
            (
                0,
                57.74,
                8,
                "brick",
                [
                    (-16.78, 751.67),
                    (-16.88, 768.08),
                    (-16.791, 768.979),
                    (-16.529, 769.844),
                    (-16.103, 770.641),
                    (-15.53, 771.34),
                    (-14.831, 771.913),
                    (-14.034, 772.339),
                    (-13.169, 772.601),
                    (-12.27, 772.69),
                    (-2.05, 772.69),
                    (-2.05, 771.45),
                    (0.8, 771.45),
                    (0.8, 772.69),
                    (14.8, 772.69),
                    (14.8, 771.45),
                    (17.65, 771.45),
                    (17.65, 772.69),
                    (31.88, 772.69),
                    (31.88, 745.05),
                    (17.1, 744.97),
                    (17.1, 746.86),
                    (13.53, 746.86),
                    (13.53, 751.8),
                ],
            ),
            (1, 62.7, 0, "cap", [5, 752, 22, 756.5]),
            (1, 61.9, 0, "cap", [2, 760, 10, 764]),
            (1, 61.7, 0, "cap", [27, 749, 31.9, 753]),
            (1, 62.5, 0, "cap", [28, 754, 31.9, 757]),
            (0, 25.93, 1, "plaza", [-17, 687.46, 32.7, 709.41]),
            (
                6,
                38.64,
                4,
                "silver",
                [(-4.41, 688.34), (-4.57, 709.25), (32.06, 709.25), (32.23, 688.34)],
            ),
            (
                7,
                119.69,
                27,
                "silver",
                [
                    (-4.36, 688.39),
                    (-4.52, 709.2),
                    (11.02, 709.2),
                    (11.02, 704.71),
                    (16.85, 704.71),
                    (16.85, 709.2),
                    (32.01, 709.2),
                    (32.18, 688.39),
                ],
            ),
            (8, 121.23, 0, "cap", [11.82, 695.89, 14.86, 701.72]),
            (0, 28.9, 1, "buff", [-17, 709.41, 8, 716.35]),
            (0, 25.5, 0, "cap", [8, 709.41, 32, 716.35]),
            (0, 29.2, 1, "buff", [-17, 716.35, 8.8, 723.5]),
            (0, 25.25, 0, "cap", [8.8, 716.35, 32, 723.5]),
            (0, 28.9, 1, "buff", [-17, 723.5, 9.5, 730]),
            (0, 24.8, 0, "cap", [9.5, 723.5, 32, 730]),
            (0, 28.6, 1, "buff", [-17, 730, 6, 737.43]),
            (0, 23.6, 0, "cap", [6, 730, 32, 737.43]),
            (0, 28.35, 1, "buff", [-17, 737.43, 2, 745.06]),
            (0, 23.7, 0, "cap", [2, 737.43, 32, 744.97]),
            (0, 26.35, 1, "buff", [-17, 745.06, 1.15, 751.67]),
            (
                0,
                25.35,
                0,
                "cap",
                [
                    (1.15, 745.06),
                    (17.1, 745.06),
                    (17.1, 746.86),
                    (13.53, 746.86),
                    (13.53, 751.67),
                    (1.15, 751.67),
                ],
            ),
        ],
    ),
    # Fifth, northwestern shaft above a long south wing.
    "505100": (
        0.3247,
        [
            (-1, 38.78, 5, "deck", None),
            (0, 46.84, 2, "stone", [10, -43, 27, 1]),
            (0, 115.95, 21, "black", [-25, -44, 9.8, 1.8]),
            (2, 119.22, 0, "silver", [-12, -31, -2, -9]),
            (3, 120.1, 0, "cap", [-11, -23, -3, -14]),
        ],
    ),
    # 823 Congress, hooked upper office floor.
    "655370": (
        0.3179,
        [
            (-1, 35.08, 3, "stone", None),
            (0, 40.7, 1, "deck", [-19, 8, 25, 31]),
            (
                0,
                85.48,
                11,
                "ivory",
                [
                    (-26, -45),
                    (27, -45),
                    (27, -18),
                    (17, -18),
                    (17, -24),
                    (-1, -24),
                    (-1, 1),
                    (-26, 1),
                ],
            ),
            (
                2,
                89.43,
                1,
                "smoke",
                [(-22, -40), (25, -40), (25, -26), (-6, -26), (-6, 0), (-22, 0)],
            ),
            (3, 94.7, 0, "cap", [-20, -38, 3, -28]),
        ],
    ),
    # East Ninth. The north and south ends have different heights.
    "505265": (
        0.2998,
        [
            (-1, 33.34, 2, "plaza", None),
            (0, 50.3, 4, "buff", [-27, 27, 25, 45]),
            (0, 80.92, 13, "sand", [-24, -44, 26, -12]),
            (2, 87.35, 2, "sand", [-21, -36, 23, -19]),
            (3, 90.1, 0, "cap", [-12, -33, 9, -23]),
        ],
    ),
    # Dobie. The tower is turned relative to its low shopping block.
    "484112": (
        -0.695,
        [
            (-1, 49.23, 2, "plaza", None),
            (0, 53.69, 1, "deck", [-52, -49, -10, 49]),
            (0, 123.54, 23, "smoke", [-9, -8, 22, 23.5]),
            (2, 131.76, 2, "silver", [-0.5, 1, 12.7, 14.6]),
            (3, 133.1, 0, "cap", [1, 2, 10, 13]),
        ],
    ),
    # South of the lake. Fan-shaped upper floors above the low river terrace.
    "610779": (
        0.31,
        [
            (-1, 15.16, 2, "stone", None),
            (0, 29.15, 4, "deck", [10, 1, 51, 85]),
            (
                0,
                50.96,
                10,
                "buff",
                [(-51, -83), (12, -83), (28, -60), (21, -42), (-20, -22), (-52, -57)],
            ),
            (
                2,
                56.63,
                2,
                "sand",
                [(-47, -79), (7, -79), (24, -59), (18, -43), (-37, -43)],
            ),
            (3, 61.7, 0, "cap", [-29, -71, 5, -56]),
        ],
    ),
}


def build(world):
    data = {}
    for b in world["buildings"]:
        key = b["id"]
        if key not in plans:
            continue
        angle, sections = plans[key]
        base = sh.Polygon(b["p"])
        a, c, A, C = base.bounds

        ox, oz = survey_origins.get(key, ((a + A) / 2, (c + C) / 2))

        def project(u, v, angle=angle, x=ox, z=oz):
            return [
                round(x + u * math.cos(angle) - v * math.sin(angle), 3),
                round(z + u * math.sin(angle) + v * math.cos(angle), 3),
            ]

        plates = []
        layers = []
        data[key] = layers
        for parent, h, floors, finish, path in sections:
            shape = base
            if path:
                border = (
                    sh.box(*path)
                    if isinstance(path[0], (int, float))
                    else sh.Polygon(path)
                )
                world_shape = translate(
                    rotate(border, angle, origin=(0, 0), use_radians=True),
                    ox,
                    oz,
                )
                shape = (
                    world_shape
                    if parent < 0
                    else world_shape.intersection(
                        plates[parent].buffer(-0.035, join_style="mitre")
                    )
                )
                shape = max(
                    (p for p in sh.get_parts(shape) if p.area > 1), key=lambda p: p.area
                ).simplify(0.009)
                if not shape.is_valid or shape.interiors or shape.area < 10:
                    raise ValueError(key)
            for j, other in enumerate(plates):
                if parent == sections[j][0] and shape.intersection(other).area > 0.001:
                    raise ValueError((key, j, finish, shape.intersection(other).area))
            plates.append(shape)
            ring = sh.orient_polygons(shape, exterior_cw=True).exterior
            layer = {"parent": parent, "top": h, "floors": floors, "finish": finish}
            if path:
                layer["p"] = [
                    [round(x, 3), round(z, 3)] for x, z in list(ring.coords)[:-1]
                ]
            layers.append(layer)
        if key == "718540":
            layers.append(
                {
                    "parent": 2,
                    "top": 188.85,
                    "floors": 0,
                    "finish": "spire",
                    "p": [project(-13.2, -37.9)],
                }
            )
    if set(data) != set(plans):
        raise ValueError("City identifier changed")
    return data


if __name__ == "__main__":
    world = json.loads((root / "public/data/world.json").read_bytes())
    out = root / "src/data/setbacks.json"
    data = build(world)
    text = json.dumps(data, separators=(",", ":")) + "\n"
    if "--check" in sys.argv:
        if out.read_text() != text:
            raise ValueError("Roof plans changed")
    else:
        out.write_text(text)
    print(len(data), "lots", sum(map(len, data.values())), "sections")
