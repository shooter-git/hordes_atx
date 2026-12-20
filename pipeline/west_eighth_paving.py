"""Block 0251 and the four-arm Rio Grande roundabout on W Eighth."""

import argparse
import json

import numpy as np
import shapely as sh

from earle_paving import raised_median, survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet, stitch

shape = survey_shapes('west-eighth.json', sh.box(-842, 440, -681, 586))
road = shape(1329703)


def roads():
    def section(station, vertical):
        a, b = (-836, -806) if vertical else (548, 574)
        edge = road & sh.LineString([(a, station), (b, station)] if vertical
                                    else [(station, a), (station, b)])
        low, high = edge.bounds[int(not vertical)::2]
        assert 9 < high - low < 16, (station, edge)
        return [station, round(low, 2), round(high, 2)]

    west = [460, 461, 462, 465, 471, 478, 484, 487, 489, 492, 494, 498, 504,
            508, 512, 517, 521, 524, 529, 535, 539, 545, 547, 549, 551, 552]
    eighth = [-813, -812, -811, -810, -807, -805, -803, -799, -795, -791, -786,
              -781, -778, -774, -770, -765, -760, -756, -752, -749, -746, -742,
              -738, -735, -733, -732, -731, -730, -729]
    return [
        dict(id=274, name='W 8TH ST', start=[-848.2, 320.9], end=[-954.4, 287.9],
             width=5.5, vertical=False, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=-.88, skew=-.007,
             entries=[[-1, 39.71, 46.27], [-1, 66.72, 94.37], [1, 39.95, 47.79]],
             walk=[.46, 1.6], curbs=[section(u, False) for u in eighth]),
        dict(id=289, name='WEST AVE', start=[-954.4, 287.9], end=[-918.7, 182.5],
             width=5.5, vertical=True, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=-1.04, skew=.015,
             entries=[[-1, 15.63, 26.83], [-1, 49.89, 53.79], [-1, 69.47, 74.22],
                      [1, 6.65, 17.77], [1, 25.06, 38.12], [1, 41.78, 45.6],
                      [1, 60.27, 64], [1, 74.69, 83.06]],
             walk=[.46, 1.6], curbs=[section(v, True) for v in west])
    ]


def opposite():
    # Reuse the true triangle boundaries of both earlier walk/drive panels.
    # Avoid doubled surfaces where the same survey polygon crosses the seam.
    covered = []
    for name, keys in [('westNinth', ['569514']), ('rio', ['486659', '506563'])]:
        data = json.loads((root / f'src/data/{name}Paving.json').read_bytes())
        for key in keys:
            for panel in data[key]:
                if panel['kind'] == 3:  # raised splitters already in the road cutouts
                    continue
                points = np.array(panel['p']).reshape(-1, 2) / 100
                faces = points[np.array(panel['i']).reshape(-1, 3)]
                mask = (faces[:, :, 0].min(1) < -680) & (faces[:, :, 1].max(1) > 440)
                covered.extend(sh.polygons(faces[mask]))
    return sh.union_all(covered)


def paving():
    base = refinement(9)
    bank = json.loads((root / 'src/data/westEighthBank.json').read_bytes())

    # Intersect along the measured low and high edges as well as the
    # public survey boundaries. The short return runs behind the building.
    def shoulder(offset):
        points = [(u+offset, v) for v, u, *_ in bank]
        points[-1] = (points[-1][0], points[-1][1]-offset)
        return sh.Polygon(points + [(-766, points[-1][1]), (-766, 464)])

    low, high = shoulder(-.09), shoulder(.09)
    domains = [high, low-high, sh.box(-784, 462, -764, 514) - low]

    def refine(tile, u, v):
        if -784 <= u < -764 and 462 <= v < 514:
            if v < 504 and (u >= -772 or u < -782):
                return base(tile, u, v)
            step = .5 if v < 506 else .4
            count = round(2 / step)
            cells = [sh.box(u+j*step, v+k*step, u+(j+1)*step, v+(k+1)*step)
                     for j in range(count) for k in range(count)]
            return sh.GeometryCollection([g for part in sh.intersection(tile, domains)
                                          if not part.is_empty for g in sh.intersection(part, cells)
                                          if g.area > .00001])
        return base(tile, u, v)

    bounds = sh.box(-822, 451, -712, 562)
    # The two facing driveways stop at different properties.
    parcel = max(sh.get_parts(bounds - road), key=lambda g: g.area)
    assert 9630 < parcel.area < 9632
    walls = sh.union_all([shape(i) for i in (
        485447, 507397, 548422, 696422, 696653, 733119, 734783, 507407, 548389,
        549823, 549899, 613590, 622909, 653305, 654890, 675644, 697018)])
    already = opposite()
    block = parcel - walls.buffer(-.04) - already
    # Meet the private entry inside the 16 cm overhang of the surveyed roof.
    block |= sh.box(-814.9, 517.72, -806.06, 519.08)
    panels = []
    for kind, ids in (
        (1, [631960, 641190, 497884]),
        (2, [599562, 640574, 473919, 728954, 479823, 703443, 533506, 561120, 557842]),
        (4, [469178, 578874, 585456, 598985, 511527, 573601]),
        (0, [689737, 553230, 579243, 730964, 544377, 586577, 644445, 659768, 577820,
             681960, 501246, 712591, 490059, 646162, 575092, 563383, 483096, 458163,
             690368, 728370, 662702, 473384]),
    ):
        patch = sh.union_all([shape(i) for i in ids]).simplify(.006)
        if kind == 0:
            patch |= sh.box(-814.9, 517.72, -806.06, 519.08)
        panels.append(sheet(kind, block & patch, refine))
        block -= patch
    panels.append(sheet(5, block, refine))
    returns = sh.box(-835, 453, -826, 566) | sh.box(-817, 565, -714, 571)
    for kind, ids in (
        (1, [1329544, 461085]),
        (2, [563673, 511284, 579066, 702518, 702519]),
        (0, [477387, 686948, 689286, 583028, 468313, 1329156]),
    ):
        extension = sh.union_all([shape(i) for i in ids]) & returns
        panels.append(sheet(kind, extension - already, refine))
    # The earlier east-side mesh ends at a diagonal seam inside the
    # private lots. Continue those actual triangles out to the Rio curb.
    joins = []
    opposite_edge = sh.box(-708, 459, -699.5, 554) | sh.box(-710, 565, -694, 583)
    for kind, ids in (
        (1, [615122]),
        (2, [648943, 729152]),
        (0, [489505, 495840, 662133, 708551, 575681]),
    ):
        edge = sh.union_all([shape(i) for i in ids]) & opposite_edge
        if kind == 0:
            edge |= shape(689286) & sh.box(-835, 566, -830, 573)
        joins.append(sheet(kind, edge - already, refine))
    alley = sh.box(-706.3, 503.13, -702.82, 508.45)
    joins.append(sheet(1, (road & alley) - already, refine))
    corners = sh.box(-836, 444, -803, 468) | sh.box(-836, 547, -804, 575)
    panels.append(sheet(6, (road & corners) - already, refine))
    panels.append(sheet(0, shape(585156) - already, refine))
    plaza = sh.box(-735, 534, -685, 584)
    panels.append(sheet(1, road & plaza, refine))
    stitch(panels + joins)
    apron = shape(713140)
    planter = sh.Polygon(apron.interiors[0])
    assert 54 < apron.area < 56 and 55 < planter.area < 57
    # At each outer curb return, stop before every surveyed curb ramp.
    quadrants = sh.union_all([
        sh.box(-731, 537, -716, 557.4), sh.box(-709, 537, -688, 557),
        sh.box(-730, 565, -717, 582), sh.box(-708, 565, -689, 582)])
    lip = ((road.buffer(.21, quad_segs=2) - road) & quadrants).simplify(.025)
    ramps = sh.union_all([shape(i) for i in [501246, 490059, 708551, 468313, 575681, 495840]])
    return {'sheets': {'485447': panels}, 'joins': {'485447': joins}, 'apron': raised_median(apron),
            'planter': sheet(5, planter), 'lips': raised_median(lip - ramps.buffer(.14))}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('westEighthRoads', roads()), ('westEighthPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
