"""The plazas, walks and beds round Memorial Stadium, measured in the City's
aerial of early 2025 and trimmed to the kerbs of the streets as the game draws
them. Run from the root of the repository; needs shapely.

Each outline is written in the picture it was read from: a square of the aerial
with its middle, half its side in metres, and the side in pixels.
"""
import json
from shapely.geometry import LineString, Point, Polygon
from shapely.ops import substring, unary_union


def view(x, z, half, side):
    k = 2 * half / side
    return lambda *q: [(x - half + a * k, z - half + b * k) for a, b in q]


NW = view(615, -1110, 60, 1200)
SW = view(610, -885, 60, 1200)
E = view(860, -1000, 65, 1200)
NE = view(850, -1130, 60, 1200)
SE = view(840, -880, 60, 1200)
N1 = view(660, -1160, 45, 1000)
N2 = view(780, -1155, 45, 1000)

plan = json.load(open('src/data/streetWidths.json'))['streets']
world = json.load(open('public/data/world.json'))['roads']
kerbs = []
for n, r in enumerate(world):
    if not any(520 < x < 920 and -1230 < z < -780 for x, z in r['p']):
        continue
    if str(n) in plan:
        w, *q = plan[str(n)]
        line, w = [(q[i] / 10, q[i + 1] / 10) for i in range(0, len(q), 2)], w / 10
        line[0], line[-1] = r['p'][0], r['p'][-1]
    else:
        line, w = r['p'], r['w']
    kerbs.append(LineString(line).buffer(w / 2 + 0.3, cap_style='flat', join_style='mitre'))
street = unary_union(kerbs)

# The front on San Jacinto, from the north.
front = [(611.2, -1088.9), (603.6, -1065), (597.5, -1034), (593.6, -1000), (592.2, -966), (594.6, -940), (602.9, -924.2)]
# The south kerb of DeLoss Dodds Way, and on round the corner.
curb = NW((560, 105), (620, 92), (940, 118)) + NE((245, 490), (270, 478), (450, 490), (500, 497), (720, 515), (800, 535), (880, 590), (920, 650), (928, 740))

drums = unary_union([Point(p).buffer(6.4, quad_segs=3) for p in ((652.5, -1138), (622, -1112), (807.6, -1123.4), (834.6, -1093.4))])


def whole(p):
    """Outlines without holes: cut in two through the middle of each."""
    if not p.interiors:
        return [p]
    x = p.interiors[0].centroid.x
    out = []
    for a, b in ((-1e4, x), (x, 1e4)):
        q = p.intersection(Polygon([(a, -1e4), (b, -1e4), (b, 1e4), (a, 1e4)]))
        for r in getattr(q, 'geoms', [q]):
            if r.geom_type == 'Polygon' and r.area > 0.3:
                out += whole(r)
    return out


areas = []


# The corner where San Jacinto meets DeLoss Dodds Way is round, not sharp.
turn = Point(606.6, -1163.5).buffer(9)


def area(kind, ring):
    p = Polygon(ring).buffer(0)
    # Asphalt runs on beneath the streets' own, so that no grass shows between them.
    p = p.difference(street if kind != 'tar' else street.buffer(-0.9))
    if kind == 'slab':
        p = p.difference(turn).union(p.buffer(-4.5).buffer(4.5).intersection(turn))
    # The round towers stand on what is laid round them.
    p = p.difference(drums)
    # A sliver on the far side of a street is no part of a walk.
    parts = [q for q in getattr(p, 'geoms', [p]) if q.geom_type == 'Polygon']
    for q in parts:
        if q.area > max(1.5, 0.12 * max(a.area for a in parts)):
            q = q.simplify(0.08)
            assert not q.interiors or kind == 'slab'
            for r in whole(q):
                areas.append([kind, *(round(v, 1) + 0.0 for xy in r.exterior.coords[:-1] for v in xy)])
    return p


# The carriageway of the buses, which the road layer leaves out.
bus = area('tar', [(602, -1150), (604, -1174), (690, -1170), (760, -1166), (834, -1160), (889, -1156), (889, -1140), (886, -1128)] + curb[:3:-1] + curb[3:0:-1] + [(613, -1150)])
plazas = {
    'nw': area('slab', [(602, -1158)] + curb[:3] + [(652, -1129), (640, -1118), (628, -1106)] + NW((700, 650), (592, 800)) + NW((440, 800), (460, 600), (510, 380))),
    'ne': area('slab', NE((245, 490), (270, 478), (450, 490), (500, 497), (532, 499), (536, 560), (541, 800), (549, 1200), (495, 1200), (380, 1010), (370, 890), (240, 710))),
    'se': area('slab', SE((0, 300), (235, 285), (270, 440), (380, 440), (420, 470), (420, 640), (380, 830), (300, 1000), (285, 830), (40, 830), (0, 780))),
}
area('slab', curb[2:4] + NE((240, 710)) + [(806, -1130), (760, -1134), (700, -1138), (660, -1137), (652, -1129)])
area('slab', NW((440, 800), (592, 800)) + front + SW((490, 235), (560, 240), (530, 345), (300, 130)) + [(560, -960), (565, -1010), (580, -1060)])
# The walk at the corner in the north-east, then down Robert Dedman Drive.
area('slab', NE((500, 497), (720, 515), (800, 535), (880, 590), (920, 650), (960, 740), (880, 1000), (840, 1200), (757, 1200), (795, 1010), (865, 840), (880, 720), (850, 640), (800, 585), (720, 568), (532, 550)))
area('slab', E((651, -46), (600, 200), (545, 272), (520, 520), (497, 640), (470, 720), (445, 830), (420, 900), (395, 1000), (375, 1100), (355, 1200), (470, 1200), (560, 850), (620, 400), (720, 100), (760, -46)))
area('slab', SE((535, 50), (500, 150), (470, 260), (440, 400), (420, 470), (420, 640), (500, 500), (640, 50)))
area('slab', SE((380, 830), (300, 1000), (246, 1060), (238, 1200), (330, 1200), (420, 800)))
# Before the lifts, and the strip along the wall north of them.
area('stone', E((400, -60), (440, -60), (438, 262), (545, 272), (520, 520), (497, 640), (365, 690), (368, 608), (420, 606), (425, 262), (400, 200)))
# San Jacinto south of the gate: the wide walk, two paved terraces, the way up behind them and the ramp in two flights.
area('stone', SW((440, 260), (490, 300), (530, 345), (565, 385), (620, 470), (705, 595), (738, 640), (815, 750), (850, 820), (905, 960), (965, 1170), (970, 1200), (860, 1200), (640, 800), (500, 590), (380, 300)))
area('drive', SW((490, 300), (530, 335), (590, 300), (640, 240), (690, 215), (750, 225), (755, 205), (700, 195), (620, 200), (560, 240)))
area('stone', SW((610, 312), (655, 280), (665, 330), (810, 525), (830, 560), (822, 592), (772, 548), (712, 455), (690, 425), (612, 335)))
for t in (SW((565, 385), (612, 335), (690, 425), (620, 470)), SW((640, 497), (712, 455), (772, 548), (705, 595))):
    area('paver', t)
area('slab', SW((655, 280), (655, 240), (690, 217), (755, 225), (860, 180), (900, 230), (975, 385), (960, 470), (960, 600), (1000, 640), (1100, 640), (1060, 800), (1050, 1200), (970, 1200), (975, 800), (940, 700), (850, 585), (830, 560), (810, 525), (665, 330)))
area('drive', SW((738, 640), (768, 627), (905, 782), (822, 592), (850, 585), (950, 785), (893, 828)))
# Bare concrete under the stands, from front to front, wherever no walk or plaza lies already.
# It is open to the street in places, and the way in for vehicles crosses it. Cut along the
# map's cells of 240 metres; the turf in the middle has a floor of its own.
under = []
foot = Polygon([(652, -1129), (660, -1137), (700, -1138.5), (760, -1134.5), (806, -1130), (814, -1119), (828, -1089), (838.3, -1071.5), (841, -1036.6), (843, -975),
                (833.5, -935), (818, -896), (807, -896), (803.5, -911.5), (780, -910), (770, -896), (655, -903), (630, -912), (606, -921), *front[::-1], (628, -1106), (640, -1118)])
turf = Polygon([(718.2 + 0.0819 * u + 0.9966 * v, -994.6 - 0.9966 * u + 0.0819 * v) for u, v in ((55, -33), (55, 33), (-55, 33), (-55, -33))])
laid = unary_union([Polygon(list(zip(a[1::2], a[2::2]))).buffer(0) for a in areas])
bare = foot.buffer(0.4, join_style='mitre').difference(unary_union([laid, turf, street, drums]))
for x in (480, 720):
    for z in (-1200, -960):
        q = bare.intersection(Polygon([(x, z), (x + 240, z), (x + 240, z + 240), (x, z + 240)]))
        for r in getattr(q, 'geoms', [q]):
            if r.geom_type == 'Polygon' and r.area > 2:
                for s in whole(r.simplify(0.1)):
                    under.append([round(v, 1) + 0.0 for xy in s.exterior.coords[:-1] for v in xy])
# A band of brick sweeps across the plaza in the north-west; the path over the lawn in the north-east.
strips = []


def strip(kind, wide, line, trim=False):
    s = LineString(line)
    if trim:
        # Along the kerb the game draws, wherever that lies farther out.
        room = street.buffer(wide / 2 + 0.1)
        s = LineString([p if not room.contains(p) else room.exterior.interpolate(room.exterior.project(p)) for p in (s.interpolate(d) for d in range(0, int(s.length) + 1, 5))]).simplify(0.15)
    for q in getattr(s, 'geoms', [s]):
        if q.length > 2:
            strips.append([kind, wide, *(round(v, 1) + 0.0 for xy in q.coords for v in xy)])


strip('brick', 0.9, NW((508, 435), (540, 408), (570, 372), (592, 338), (612, 300), (634, 262), (662, 232), (700, 208), (745, 192), (800, 175), (848, 148), (885, 118)))
strip('slab', 1, NE((632, 700), (612, 790), (585, 880), (565, 970)))
# The brick-red cycle tracks on both sides of Robert Dedman Drive.
strip('track', 2.3, NE((908, 780), (850, 985), (790, 1200)) + E((655, 120), (628, 250), (590, 330), (560, 460), (528, 640), (508, 760), (470, 900), (435, 1050)) + SE((588, 50), (560, 130), (490, 300), (455, 400), (430, 480), (400, 600), (365, 740), (335, 850), (318, 950), (305, 1080), (300, 1200)), True)
strip('track', 2.3, NE((1090, 600), (1040, 800), (990, 960), (935, 1190)) + E((790, 60), (760, 200), (738, 300)), True)
strip('track', 2.3, E((690, 490), (665, 590), (640, 690), (605, 800), (575, 900), (545, 1010), (515, 1110)) + SE((680, 50), (640, 180), (600, 300), (570, 420), (545, 530), (530, 640), (510, 760), (480, 850), (460, 950), (440, 1050), (425, 1200)), True)
# Yellow along the kerbs where no one may stop.
edge = plazas['nw'].exterior
strip('yellow', 0.16, substring(edge, *sorted(edge.project(Point(p)) for p in ((604.8, -1117), curb[2])) ).simplify(0.05).coords)
strip('yellow', 0.16, curb[4:7])
strip('yellow', 0.16, curb[6:-2])

# Raised beds: height of the kerb, how thick the shrubs stand, how tall they are, outline.
beds = []


def bed(kerb, thick, tall, ring):
    p = Polygon(ring).buffer(0).difference(street)
    for q in getattr(p, 'geoms', [p]):
        if q.area > 1:
            beds.append([kerb, thick, tall, *(round(v, 1) + 0.0 for xy in q.simplify(0.05).exterior.coords[:-1] for v in xy)])


bed(0.35, 0.8, 0.6, NW((652, 118), (655, 160), (688, 206), (740, 190), (808, 161), (724, 152), (722, 108), (690, 96)))
bed(0.35, 0.8, 0.6, NW((562, 215), (561, 372), (590, 335), (622, 262), (600, 230)))
bed(0.35, 1.0, 0.9, NW((590, 155), (655, 213), (645, 236)))
bed(0.7, 0.8, 0.6, NW((765, 310), (802, 341), (820, 345), (820, 268), (800, 268)))
bed(0.4, 0.8, 0.7, SW((620, 470), (690, 425), (712, 455), (640, 497)))
bed(0.4, 0.45, 0.7, SW((705, 595), (772, 548), (822, 592), (905, 782), (768, 627), (738, 640)))
bed(0.25, 0.4, 0.6, SW((740, 650), (815, 743), (893, 832), (955, 787), (884, 655), (940, 703), (975, 800), (968, 1165), (905, 960), (850, 820)))
bed(0.25, 0.5, 0.6, SE((136, 832), (285, 832), (282, 895), (165, 895), (160, 870), (136, 870)))
for x, y in ((465, 340), (460, 437), (448, 537)):
    [(a, b)] = E((x, y))
    bed(0.45, 1.0, 0.7, Point(a, b).buffer(2.1, quad_segs=2).exterior.coords[:-1])

# Islands between the lanes, their kerbs yellow, the middle planted.
islands = []
for ring in (
    N1((0, 345), (240, 362), (430, 378), (545, 388), (562, 405), (545, 430), (300, 408), (0, 382)),
    N1((645, 400), (785, 408), (796, 428), (780, 450), (650, 440), (636, 420)),
    N1((945, 430), (992, 432)) + N2((1000 - 1000, 408), (160, 416), (290, 425), (325, 450), (318, 475), (0, 445)) + N1((950, 466), (938, 448)),
    N2((455, 460), (475, 450), (620, 458), (825, 480), (838, 500), (820, 520), (640, 505), (460, 488)),
    NE((280, 358), (292, 342), (600, 362), (920, 398), (937, 415), (920, 435), (620, 408), (292, 376)),
):
    p = Polygon(ring).buffer(0).difference(street.buffer(0.2))
    for q in getattr(p, 'geoms', [p]):
        if q.area > 6:
            islands.append([round(v, 1) + 0.0 for xy in q.simplify(0.1).exterior.coords[:-1] for v in xy])


def clear(p):
    """A lamp behind the kerb, and behind the cycle track where there is one."""
    out = []
    for x, z in p:
        room = street.buffer(3 if x > 800 and z > -1115 else 0.7)
        q = Point(x, z)
        out.append(room.exterior.interpolate(room.exterior.project(q)).coords[0] if room.contains(q) else (x, z))
    return out


def flat(p):
    return [round(v, 1) + 0.0 for xy in p for v in xy]


# Small diamonds of dark brick in the paving of three plazas, on the grid of each.
gems = []
within = unary_union([Polygon(list(zip(b[3::2], b[4::2]))).buffer(0.6) for b in beds])
for name, ((x, z), (u, v), (s, t)) in {
    'nw': (NW((850, 210))[0], (4.25, 0.2), (-0.2, 4)),
    'ne': (NE((343, 573))[0], (4.3, 0.25), (-0.25, 4)),
    'se': (SE((182, 708))[0], (3.7, 0.2), (-0.35, 3.8)),
}.items():
    room = plazas[name].buffer(-0.8)
    if name == 'se':
        room = room.intersection(Polygon(SE((90, 695), (300, 695), (300, 830), (90, 830))))
    for i in range(-12, 13):
        for j in range(-6, 24):
            p = Point(x + i * u + j * s, z + i * v + j * t)
            if room.contains(p) and not within.contains(p) and not (name == 'nw' and p.y > -1108):
                gems += [round(p.x, 1), round(p.y, 1)]

# Crosswalks: first bar, last bar, how many, and the way a bar lies.
bars = []
for (x, z), rows in {
    (606, -1180): [((246, 232), (432, 262), 9, (-8, 46)), ((190, 287), (186, 350), 4, (48, 2)), ((170, 437), (158, 507), 4, (54, 6)),
                   ((460, 287), (455, 378), 5, (66, 4)), ((440, 454), (430, 548), 5, (80, 4)), ((187, 552), (372, 583), 10, (-10, 72))],
    (888, -1145): [((321, 144), (298, 242), 7, (34, 4)), ((277, 322), (232, 490), 11, (38, 4))],
    (868, -1022): [((272, 142), (370, 175), 7, (-10, 34)), ((194, 470), (286, 490), 7, (-10, 34)), ((402, 283), (370, 400), 9, (28, 3))],
    (572, -948): [((234, 265), (424, 258), 9, (4, 46)), ((212, 295), (240, 432), 9, (56, 0)), ((283, 467), (478, 474), 11, (14, 56))],
}.items():
    at = view(x, z, 25, 640)
    for a, b, n, (u, v) in rows:
        for i in range(n):
            m = [a[k] + (b[k] - a[k]) * i / (n - 1) for k in (0, 1)]
            bar = LineString(at((m[0] - u / 2, m[1] - v / 2), (m[0] + u / 2, m[1] + v / 2))).intersection(street.buffer(-0.6).union(bus.buffer(-0.4)))
            if bar.geom_type == 'LineString' and bar.length > 1.2:
                bars += [round(c, 1) + 0.0 for xy in (bar.coords[0], bar.coords[-1]) for c in xy]

out = {
    'areas': areas,
    'under': under,
    'bars': bars,
    'strips': strips,
    'beds': beds,
    'islands': islands,
    'gems': gems,
    # Lamps with a pale globe.
    'globes': flat(clear(NW((746, 243), (842, 180), (566, 412), (522, 480)) + E((503, 452), (492, 665), (660, 662), (612, 828), (558, 1052), (790, 120)) + SE((520, 118), (475, 287), (432, 465), (390, 585), (335, 828), (602, 462), (560, 618)) + NE((803, 1062), (1030, 828), (508, 545), (398, 530), (289, 520)) + SW((628, 597), (735, 758), (865, 790), (930, 685), (860, 560), (700, 415), (615, 285)))),
}
json.dump(out, open('src/data/stadiumGrounds.json', 'w'), separators=(',', ':'))
print({k: len(v) for k, v in out.items()}, len(json.dumps(out, separators=(',', ':'))))
