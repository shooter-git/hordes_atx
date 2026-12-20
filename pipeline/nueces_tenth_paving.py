"""Block 0223, West Tenth Street between the Rio Grande circle and Nueces."""

import argparse
import json

import shapely as sh

from earle_paving import survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet, stitch

shape = survey_shapes('nueces-tenth.json', sh.box(-722, 225, -590, 360))
road = sh.union_all([shape(i) for i in (1329703, 1329705, 737039)])


def roads():
    def section(u):
        line = sh.LineString([(u, 327), (u, 355)])
        edge = line & road
        assert 11.5 < edge.length < 12.5
        return [u, round(edge.bounds[1], 2), round(edge.bounds[3], 2)]

    stations = [-685, -681, -677, -673, -669, -665, -661, -657,
                -653, -649, -645, -641, -633, -625, -617, -614, -613]
    return [dict(id=838, name='W 10TH ST', start=[-678, 145.4], end=[-785.4, 112.9],
                 width=5.5, vertical=False, lanes=2, span=3.04, direction=0, forward=1,
                 bike=0, origin=1.64, skew=-.018,
                 entries=[[-1, 46.76, 54.15], [-1, 54.41, 58.56]], walk=[.46, .46],
                 curbs=[section(u) for u in stations])]


def paving():
    base = refinement(6)
    # The upper driveway meets the second garage deck. Split the abrupt
    # slope changes along both tapered cheeks of parkingPlan.approach,
    # instead of interpolating across them with 2 m triangles.
    left, right = -655.6, -650.6
    top, toe = 330.25, 333.45
    entry = sh.box(left, top, right, toe)
    drive = sh.Polygon([(left + .46, top), (right - .46, top),
                        (right, toe), (left, toe)])
    cheeks = list(sh.get_parts(entry - drive))

    def refine(tile, u, v):
        if -656 <= u < -650 and 330 <= v < 334:
            parts = [tile - entry, tile & drive] + [tile & p for p in cheeks]
        elif (-630 <= u < -622 and 288 <= v < 292 or
              -634 <= u < -624 and 244 <= v < 250 or
              -614 <= u < -610 and 316 <= v < 326):
            parts = [tile]
        else:
            return base(tile, u, v)
        boxes = [sh.box(x/2, y/2, (x+1)/2, (y+1)/2)
                 for x in range(2*u, 2*u+4) for y in range(2*v, 2*v+4)]
        return sh.GeometryCollection([piece for part in parts
                                      for piece in sh.intersection(part, boxes) if piece.area > .00001])

    bounds = sh.box(-708, 236, -603, 343)
    block = max(sh.get_parts(bounds - road), key=lambda p: p.area)
    assert 9379 < block.area < 9380
    # The neighboring roundabout already owns both ramp toes and the
    # approach across the Rio Grande sidewalk into the west parking lot.
    block -= ((shape(683268) | shape(498642)) & sh.box(-707, 322, -701, 336))
    block -= shape(650746) & sh.box(-706, 289, -700.4, 300)
    walls = sh.union_all([shape(i) for i in (485237, 502964, 528401, 568435, 591686, 674970)])
    # Carry the parking approach to the actual porte-cochère opening.
    passage = sh.box(-697.16, 306.91, -693.22, 307.65)
    carriage = sh.LineString([(-695, 312.15), (-700, 319)]).buffer(1.28, cap_style='flat')
    block -= (walls.buffer(-.04) - passage - carriage) | shape(689764)
    # Reconnect the porch and steps to the public walk, following HABS
    # TX-3546 sheet 2 for the west carriage drive and south approach.
    links = sh.union_all([
        carriage,
        sh.box(-686, 321.69, -684.76, 334.75),
        sh.box(-674.69, 304.38, -672, 305.72),
        sh.box(-668.29, 297.31, -667.02, 301.5),
        sh.box(-661.39, 322.55, -656.3, 323.62)])
    panels = []
    for kind, ids, additions in (
        (1, [650746], passage),
        (2, [564128, 565267, 642902, 482375], sh.Polygon()),
        (4, [725926, 646248], sh.Polygon()),
        (8, [642454], sh.Polygon()),
        (0, [475212, 493582, 577423, 683268, 498642, 669608, 561054,
             729788, 606672, 711806, 668638, 544813, 468277], links),
    ):
        surface = sh.union_all([shape(i) for i in ids] + [additions]).simplify(.008)
        panels.append(sheet(kind, block & surface, refine))
        block -= surface
    panels.append(sheet(5, block, refine))
    # Follow the opposite crossing landing and the short oblique return
    # 737039, missed by both the straight road profile and the old circle.
    south = sh.box(-696, 347, -690, 354)
    panels.append(sheet(0, shape(488589) & south, refine))
    panels.append(sheet(1, shape(737039), refine))
    corners = sh.union_all([
        sh.box(-613, 227, -606, 233), sh.box(-710, 232, -601, 246), sh.box(-615, 332, -601, 352),
        sh.box(-689, 337.8, -680, 350.2)])
    panels.append(sheet(6, (road & corners) - shape(737039), refine))
    stitch(panels)
    return {'502964': panels}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('nuecesTenthRoads', roads()), ('nuecesTenthPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
