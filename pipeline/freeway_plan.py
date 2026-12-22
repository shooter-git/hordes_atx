"""Plan of the I-35 corridor, read by pipeline/freeway.py.

Every coordinate is a station: s metres south along the freeway's axis (the
mean of the two main carriageways) and d metres across it, east positive. The
edges were read from straightened intensity strips of the 2017 USGS lidar, so
each is good to about half a metre; the heights are never typed in here, they
are always measured by freeway.py.
"""

# x, z every 20 m from the north; a cubic through them is the axis.
from freeway_axis import AXIS  # noqa: F401

# name, kind, (s, west edge, east edge)...
PAVEMENT = [
    ("lower lanes", "main", [(0, -9.5, 13), (560, -9.6, 13), (640, -10.8, 13), (700, -11.3, 13), (760, -11.9, 13.4), (780, -12, 13.2), (860, -10.8, 13.6), (882, -9.5, 14.6)]),
    ("southbound from the upper deck", "main", [(761, -25.5, -13.4), (800, -25.5, -13.4), (860, -24.6, -11.8), (884, -23.4, -9)]),
    ("northbound to the upper deck", "main", [(759, 15.6, 34.6), (780, 17, 28.6), (820, 18.2, 29.6), (880, 19.6, 30), (930, 19.4, 31), (974, 15.6, 30.4)]),
    ("main lanes", "main", [(880, -23.5, 14.7), (920, -21.6, 15.2), (970, -19.2, 30.4), (1000, -18, 27.8), (1040, -17.3, 24.7), (1100, -17, 23.5), (1150, -18.6, 23), (1200, -18.2, 22.4), (1300, -20.3, 19.6), (1360, -20.6, 19.4), (1440, -20.2, 21), (1480, -17.6, 23.8), (1522, -15, 26.8)]),
    ("main lanes", "main", [(1613, -13.6, 18.3), (1640, -12.8, 18.2), (1700, -14, 17.8), (1760, -13.4, 17.6), (1800, -13.2, 19), (1820, -17, 22), (1850, -15.2, 20), (1880, -14.6, 18), (2050, -14.6, 18), (2085, -14.4, 19.4), (2120, -13, 19), (2145, -12.2, 16), (2200, -12.4, 16.6), (2300, -12.5, 17.4), (2360, -12.7, 17.5)]),
    ("main lanes", "main", [(2633, -12.8, 17.5), (2720, -12.8, 17.7), (2740, -14.4, 19), (2780, -14.7, 18.7)]),
    ("southbound main lanes", "main", [(2853, -16.4, 1), (2900, -16.5, -1.2), (2960, -17.6, -3.4), (3000, -19, -5.8), (3040, -20, -7.4), (3065, -20.8, -8.4), (3120, -20.8, -8.8), (3200, -21.8, -9.8), (3260, -23.2, -10.8), (3320, -21.4, -10), (3380, -19.4, -7), (3440, -18.6, -6), (3500, -21, -5), (3556, -20.3, -4)]),
    ("northbound main lanes", "main", [(2853, 0.4, 17.4), (2900, 0.4, 16), (2960, 2.4, 17.4), (3000, 4.4, 18.8), (3066, 8.6, 22.4)]),
    ("northbound main lanes", "main", [(3167, 12.7, 26.7), (3200, 11.2, 26.8), (3290, 11, 26.6), (3380, 10.4, 25), (3440, 8, 21.2), (3500, 5.6, 21.6), (3562, 4.6, 22.3)]),
    ("main lanes", "main", [(3602, -18, 22), (3620, -17.6, 21.6), (3700, -16.4, 20.4), (3760, -15.6, 20), (3830, -16, 18.8), (3900, -16, 18), (4000, -16, 18), (4040, -15.4, 14.6), (4100, -14.4, 14.6), (4153, -13.8, 15.4)]),
    ("main lanes", "main", [(4462, -13.8, 15.6), (4540, -13.6, 15.6), (4590, -17, 13.4), (4680, -16.6, 16), (4800, -16.4, 17)]),
    ("ramp from the southbound upper deck", "ramp", [(761, -40.6, -33.2), (800, -42.6, -35.6), (840, -46, -36), (852, -47, -36)]),
    ("ramp to Fifteenth and the frontage road", "ramp", [(846, -47, -36), (880, -39.8, -34.4), (940, -34, -28.4), (1000, -29, -24.2), (1040, -26.8, -21.8), (1110, -26.2, -21.4), (1140, -27, -22), (1200, -28.4, -23.4), (1300, -31.4, -26.2), (1360, -34, -28)]),
    ("ramp to the northbound upper deck", "ramp", [(759, 28, 35.6), (780, 28.6, 38), (820, 30.6, 39.8), (840, 33.4, 41), (880, 36.8, 42.8), (940, 39.2, 44.2), (1000, 37.6, 42.8), (1040, 35.4, 40.2), (1130, 33.8, 39), (1200, 32, 37), (1300, 29, 34), (1400, 29.4, 34.4), (1460, 32, 37), (1500, 34, 39.2), (1534, 33, 41)]),
    ("southbound ramp to Twelfth", "ramp", [(1613, -20.6, -13), (1640, -24, -14), (1660, -26.2, -18.6), (1685, -28.2, -20.6)]),
    ("southbound ramp to Twelfth", "ramp", [(1722, -31, -23.6), (1760, -32.6, -26), (1800, -34.4, -28.2), (1830, -36, -31)]),
    ("Fifteenth to southbound ramp", "ramp", [(1596, -34, -28), (1650, -32, -26.8), (1685, -30, -20.6), (1705, -26.4, -16.8), (1722, -22.8, -15.4), (1760, -21.2, -15.2), (1800, -19.6, -13.8), (1822, -17.4, -12)]),
    ("northbound ramp to Fifteenth", "ramp", [(1613, 19.8, 27.4), (1704, 21.8, 29.2)]),
    ("northbound ramp to Fifteenth", "ramp", [(1746, 24.8, 32), (1780, 30.4, 37), (1820, 36.4, 41.6)]),
    ("Twelfth to northbound ramp", "ramp", [(1622, 41, 48), (1660, 37.6, 43.4), (1700, 33.4, 39.2), (1740, 27.4, 33.2), (1780, 22.2, 27.6), (1824, 17.2, 23)]),
    ("southbound ramp to Eighth", "ramp", [(2100, -15.2, -11), (2140, -17.8, -12), (2180, -24.2, -18.8), (2220, -29.8, -24.8), (2250, -33.6, -28.8), (2292, -36, -31.6)]),
    ("Eighth to northbound ramp", "ramp", [(2100, 15, 20), (2140, 17.4, 22.6), (2180, 23, 28.6), (2220, 29.8, 34.8), (2246, 33.4, 38.6)]),
    ("Sixth to southbound ramp", "ramp", [(2618, -37, -32.4), (2640, -33.8, -28.8), (2700, -23.8, -18.8), (2744, -16.8, -12)]),
    ("northbound ramp to Sixth", "ramp", [(2618, 39.6, 44.8), (2650, 38.8, 43.6), (2680, 31.8, 37.4), (2720, 21.4, 27.2), (2752, 16.8, 21.4)]),
    ("southbound ramp to Cesar Chavez", "ramp", [(2940, -17.6, -12.8), (3000, -21.8, -16.8), (3030, -26.2, -20), (3062, -36.4, -30.8)]),
    ("Cesar Chavez to northbound ramp", "ramp", [(2880, 13.6, 18), (2920, 15.4, 20.6), (2960, 20.4, 26), (3000, 27, 31.8), (3060, 36, 41.6), (3090, 42, 49), (3112, 46, 55)]),
    ("Cesar Chavez to southbound ramp", "ramp", [(3300, -42.4, -37), (3320, -38.4, -33.2), (3340, -32.4, -27.2), (3370, -26.4, -21), (3440, -24.8, -17.6), (3510, -20.8, -16)]),
    ("northbound ramp to Cesar Chavez", "ramp", [(3180, 50.4, 55), (3260, 46.4, 51.6), (3320, 44.8, 49.6), (3380, 36.8, 41.2), (3430, 25.4, 30.4), (3466, 19.6, 24.8)]),
    ("southbound ramp to Holly", "ramp", [(3680, -17, -12), (3730, -20.4, -15), (3770, -25.8, -20.2), (3802, -28, -22)]),
    ("northbound ramp from the lake", "ramp", [(3950, 12, 17.6), (4010, 13.6, 19.4), (4060, 18.6, 24.4), (4094, 20.6, 26)]),
    ("Riverside to northbound ramp", "ramp", [(4482, 21.8, 28.4), (4500, 18.8, 24.6), (4540, 14.4, 20.4), (4580, 10.4, 16)]),
    ("southbound frontage road", "frontage", [(0, -25, -16.8), (500, -24.6, -16.8), (548, -25, -16.6), (575, -30, -20.6), (600, -33.6, -24.2), (640, -42, -30.4), (670, -51, -35), (700, -64, -44)]),
    ("northbound frontage road", "frontage", [(0, 20.6, 28.6), (520, 20.8, 29), (560, 23, 33.4), (600, 24, 34.6), (660, 26.6, 39), (700, 31.4, 42), (740, 36.4, 46), (780, 41, 52), (820, 45, 57)]),
    ("southbound frontage road", "frontage", [(1120, -62, -49), (1150, -61, -46.4), (1200, -60, -45), (1240, -56, -42), (1300, -48.4, -37.2), (1360, -47, -28.6), (1440, -46, -28.2), (1480, -44, -26), (1520, -40, -20), (1560, -38, -17)]),
    ("northbound frontage road", "frontage", [(1280, 49, 60), (1300, 47.4, 59), (1400, 43, 57), (1440, 41.4, 56), (1480, 39.8, 55), (1580, 40.6, 56)]),
    ("southbound frontage road", "frontage", [(1560, -38, -26), (1600, -36, -28), (1660, -39.2, -30.2), (1700, -42.2, -33), (1760, -45.4, -34.8), (1820, -46.4, -33), (1900, -47.4, -32.8), (2060, -47, -32.8), (2080, -46, -34.8), (2260, -45.4, -33.8), (2290, -45.6, -31.6), (2600, -45.6, -31.6), (2624, -45.6, -34), (2780, -45.6, -36), (2860, -46, -38), (3000, -44.4, -36.8), (3060, -43, -33), (3130, -42, -32.6), (3200, -41.2, -34.4), (3290, -43.2, -37.8), (3380, -51, -44)]),
    ("northbound frontage road", "frontage", [(1570, 40, 56), (1620, 41, 57), (1700, 43.6, 55), (1760, 43.8, 55), (1820, 39.6, 52.6), (1880, 40, 51), (1910, 35.6, 51), (2050, 36, 50.6), (2240, 36.6, 51), (2340, 37, 51.6), (2400, 38, 52), (2620, 39.6, 55), (2700, 47.4, 58), (2780, 47, 57.4), (2830, 43.8, 53), (2860, 40, 50), (2950, 41, 50), (3040, 43, 52.4), (3090, 47, 57)]),
    ("southbound frontage road", "frontage", [(3650, -40, -32), (3700, -37, -28), (3760, -36, -27), (3800, -35.4, -22.4), (3900, -34, -22), (4000, -33, -21), (4139, -33, -20.6)]),
    ("northbound frontage road", "frontage", [(3630, 50.4, 56.6), (3700, 43.4, 52), (3760, 37.4, 47), (3800, 32, 41.4), (3860, 26.4, 37), (3900, 24.4, 34.6), (4000, 24.4, 34.6), (4060, 23.6, 36), (4151, 22.4, 37.4)]),
    ("southbound frontage road", "frontage", [(4429, -37.6, -24.6), (4480, -36, -25.6), (4560, -42, -29.4), (4605, -44, -33), (4640, -47, -37), (4680, -47, -38), (4740, -41.6, -32.6), (4800, -41, -31)]),
    ("northbound frontage road", "frontage", [(4483, 24, 41.6), (4540, 27, 42), (4600, 30.6, 47), (4636, 34, 48)]),
    ("northbound frontage road", "frontage", [(4664, 36.4, 47), (4720, 35, 46), (4800, 32, 43)]),
    ("parking under the freeway", "lot", [(2404, -28, 33), (2453, -28, 33)]),
    ("parking under the freeway", "lot", [(2463, -28, 33), (2483, -26, 33)]),
    ("parking under the freeway", "lot", [(2511, -30, 34), (2530, -30, 34)]),
    ("parking under the freeway", "lot", [(2540, -27, 34), (2582, -27, 34)]),
    ("parking entrance", "lot", [(2452, -36, 40), (2464, -36, 40)]),
    ("parking entrance", "lot", [(2529, -36, 40), (2541, -36, 40)]),
]

# Vertical faces: (s, d) polylines. "seen" walls are pulled on to the steepest
# lidar step within 1.5 m. "hidden" ones lie under a deck where the survey sees
# nothing: they join what is seen at each end, and are inferred.
WALLS = [
    ("seen", [(88.8, -62), (88.8, -25)]), ("hidden", [(88.8, -25), (89.4, 31)]), ("seen", [(89.4, 31), (89, 62)]),
    ("seen", [(122.4, -62), (121.6, -25)]), ("hidden", [(121.6, -25), (121.4, 31)]), ("seen", [(121.4, 31), (122, 62)]),
    ("hidden", [(385, -9.9), (480, -9.7)]), ("seen", [(480, -9.6), (547, -9.9)]), ("hidden", [(547, -9.9), (563, -9.9), (640, -11.2)]),
    ("seen", [(640, -11.8), (762, -13), (860, -12)]),
    ("hidden", [(400, 13.3), (600, 13.3), (700, 13.4), (760, 14.8)]), ("seen", [(760, 14.8), (800, 15.6), (882, 17.6)]),
    ("seen", [(758, 34.8), (800, 38.6), (822, 40.6)]),
    ("seen", [(1362, -21.6), (1430, -20.8), (1480, -17.6), (1521.6, -15.4)]), ("hidden", [(1521.6, -15.4), (1521.4, 27)]), ("seen", [(1521.4, 27), (1500, 25.8), (1466, 21.6)]),
    ("hidden", [(1613.6, -20.4), (1614.4, 19.4)]), ("hidden", [(1614.4, 20.4), (1614.4, 27.8)]),
    ("seen", [(1613.6, -20.4), (1650, -25), (1684, -28.2)]), ("hidden", [(1684, -28.2), (1685.4, -20)]),
    ("seen", [(1685.4, -20), (1682, -17.8), (1700, -14.8), (1720, -13.7), (1770, -13.6)]),
    ("hidden", [(1722.2, -31.2), (1722.4, -23)]), ("seen", [(1722.2, -31.2), (1764, -32.8)]), ("seen", [(1722.4, -23), (1760, -25.4), (1800, -28)]),
    ("seen", [(1614.4, 19.6), (1704, 21.6)]), ("seen", [(1614.4, 27.8), (1704.4, 29.8)]), ("hidden", [(1704, 21.6), (1704.4, 29.8)]),
    ("seen", [(1674, 44.2), (1704, 38.6), (1739, 32.8)]), ("hidden", [(1739, 32.8), (1764, 29.6)]), ("seen", [(1764, 29.6), (1790, 27), (1822, 23)]),
    ("seen", [(1815, -19.8), (1860, -15.4), (1892, -15)]), ("seen", [(1918, -14.9), (2050, -15)]), ("seen", [(2072, -15), (2084, -15.2)]),
    ("seen", [(3064, -30.2), (3100, -28.4), (3138, -27.4)]), ("seen", [(3158, -28), (3200, -28), (3284, -29.6)]), ("hidden", [(3138, -27.4), (3158, -28)]),
    ("seen", [(3072, -1.2), (3134, -0.6)]), ("seen", [(3152, -1.2), (3200, -3), (3284, -6)]), ("hidden", [(3134, -0.6), (3152, -1.2)]),
    ("seen", [(4006, -34.8), (4100, -33.9), (4138, -33)]), ("hidden", [(4138, -33), (4138.4, -20)]), ("seen", [(4138.4, -19.8), (4116, -19.6)]),
    ("seen", [(4138, -14.4), (4152.8, -13.4)]), ("hidden", [(4152.8, -13.4), (4153.4, 15)]), ("seen", [(4149.8, 15.4), (4150, 23)]), ("hidden", [(4150, 23), (4150.6, 37.8)]),
    ("seen", [(4062, 37.2), (4150.6, 38.2)]),
    ("hidden", [(4429, -38), (4429, -24.6)]), ("seen", [(4429, -24.6), (4454, -24.2)]),
    ("hidden", [(4463, -13.8), (4478, 15.2)]), ("hidden", [(4482.8, 22), (4482.6, 42)]), ("seen", [(4482.6, 42.4), (4540, 42.6), (4574, 45.4)]),
]

# Extra corridor beside the freeway, where the frontage road swings away.
ZONES = [[(3340, -56, -18), (3660, -56, -18)], [(4040, 20, 52), (4168, 20, 52)]]

# Decks. rows run along the axis ("s") or across it ("d"); ends gives the
# station where each edge starts and stops, so a skew joint stays skew. "under"
# is the direction the road below runs, for the ground the deck hides. The
# edges and the heights come from the survey's bridge returns. depth is the
# superstructure from road surface to girder soffit, inferred from the type.
# clear=(s, low, high) keeps only returns between two heights north of s, where
# decks cross one another.
DECKS = [
    dict(id="upper-sb", clear=(600, 57.5, 90), name="Southbound upper deck", rows="s", west=(0, 686), east=(0, 686), d=(-36, -4.5), depth=1.45, under="n", level=2),
    dict(id="upper-sb-main", name="Southbound upper deck, main lanes", rows="s", west=(686, 762), east=(686, 762), d=(-26.6, -11), depth=1.45, under="n", level=2),
    dict(id="upper-sb-ramp", name="Southbound upper deck, ramp", rows="s", west=(686, 762), east=(686, 762), d=(-42, -27.2), depth=1.35, under="n", level=2),
    dict(id="upper-nb", clear=(600, 57.5, 90), name="Northbound upper deck", rows="s", west=(0, 760), east=(0, 760), d=(8.5, 36), depth=1.45, under="n", level=2),
    dict(id="keeton-sb", clear=(9999, 40, 57.5), name="Southbound frontage road over Dean Keeton", rows="s", west=(88.8, 121.6), east=(88.8, 121.6), d=(-26.5, -17.2), edge=(None, -15.6), depth=1.2, under="n"),
    dict(id="keeton", clear=(9999, 40, 57.5), name="Lower lanes over Dean Keeton", rows="s", west=(89, 121.6), east=(89.2, 121.5), d=(-5.4, 10.5), edge=(-9.7, 13.2), depth=1.2, under="n"),
    dict(id="keeton-nb", clear=(9999, 40, 57.5), name="Northbound frontage road over Dean Keeton", rows="s", west=(89.3, 121.5), east=(89.3, 121.4), d=(22.8, 31), edge=(20.4, None), depth=1.2, under="n"),
    dict(id="manor", clear=(9999, 40, 57.5), name="Manor Road and Clyde Littlefield Drive", rows="d", north=(-10.1, 13.5), south=(-10.1, 13.5), d=(-7, 9.4), s=(536, 572), depth=1.2, under="t"),
    dict(id="mlk", name="Martin Luther King Jr. Boulevard", rows="d", north=(-45.5, 67.5), south=(-43.5, 60.5), d=(-46, 67), s=(1060, 1155), depth=1.75, under="t"),
    dict(id="fifteenth", name="Main lanes over Fifteenth", rows="s", west=(1521.6, 1613.8), east=(1521.4, 1614.4), d=(-22, 28.2), depth=1.4, under="n"),
    dict(id="twelfth-ramp", name="Southbound ramp to Twelfth", rows="s", west=(1684.2, 1722.2), east=(1685.4, 1722.4), d=(-32, -20), depth=1.2, under="n"),
    dict(id="fifteenth-ramp", name="Northbound ramp to Fifteenth", rows="s", west=(1704, 1766), east=(1704.4, 1742), d=(21, 32.8), depth=1.2, under="n"),
    dict(id="twelfth", name="Twelfth Street", rows="d", north=(-28.6, 33.2), south=(-28.8, 33.2), d=(-29.4, 34), s=(1868, 1926), depth=1.4, under="t"),
    dict(id="eleventh", name="Eleventh Street", rows="d", north=(-30, 33.8), south=(-30, 33.8), d=(-30.4, 34.2), s=(2044, 2078), depth=1.4, under="t"),
    dict(id="viaduct", name="Main lanes over Eighth, Seventh and Sixth", rows="s", west=(2358.4, 2635), east=(2358.4, 2635), d=(-13.6, 18.2), depth=1.3, under="n"),
    dict(id="fourth", name="Main lanes over Fourth", rows="s", west=(2779.6, 2854.4), east=(2779.6, 2854.4), d=(-16.8, 19.2), depth=1.3, under="n"),
    dict(id="chavez", name="Cesar Chavez Street", rows="d", north=(-28, -0.4), south=(-28.2, -0.8), d=(-29, 0.2), s=(3128, 3162), depth=1.1, under="t"),
    dict(id="chavez-nb", name="Northbound lanes over Cesar Chavez", rows="s", west=(3065, 3169), east=(3065, 3169), d=(7.8, 27.2), depth=1.3, under="n"),
    dict(id="holly-sb", name="Southbound lanes over Holly", rows="s", west=(3553.4, 3601), east=(3557.6, 3607.4), d=(-21, -1), depth=1.3, under="n"),
    dict(id="holly-nb", name="Northbound lanes over Holly", rows="s", west=(3559.6, 3608.8), east=(3565, 3615.8), d=(3.8, 23), depth=1.3, under="n"),
    dict(id="lake-sb", name="Southbound frontage road over the lake", rows="s", west=(4138.2, 4429), east=(4138.2, 4429), d=(-38.4, -19.6), depth=2.1, under="n"),
    dict(id="lake", name="Main lanes over the lake", rows="s", west=(4152.8, 4463), east=(4153.4, 4478.4), d=(-14.6, 17), depth=2.1, under="n"),
    dict(id="lake-nb", name="Northbound frontage road over the lake", rows="s", west=(4150, 4482.8), east=(4150.6, 4482.6), d=(21.8, 42.8), depth=2.1, under="n"),
    dict(id="riverside", name="Riverside Drive", rows="d", north=(-30.4, 28.6), south=(-28.8, 28.4), d=(-31, 29.4), s=(4600, 4668), depth=1.5, under="t"),
]


def lanes():
    """The paved strips for the drawing: kind, then (s, west, east) rows."""
    return [dict(name=n, kind=k, rows=[list(r) for r in rows]) for n, k, rows in PAVEMENT if k != "lot"]


if __name__ == "__main__":
    import json
    from pathlib import Path

    out = Path(__file__).parents[1] / "src/data/freewayLanes.json"
    out.write_text(json.dumps(lanes(), separators=(",", ":")) + "\n")
    print(out.stat().st_size, "bytes")
