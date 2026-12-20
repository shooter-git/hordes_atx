"""Block 0187. Pease campus, West Avenue and both sides of West Twelfth."""

import argparse
import json

import shapely as sh

from earle_paving import raised_median, survey_shapes
from twelfth_paving import root, sheet


def paving():
    bounds = sh.box(-820, 76, -710, 233)
    shape = survey_shapes('pease.json', bounds)
    road = shape(1329705)
    # Only the eastern tip is explicitly classified as median. The rest
    # of the refuge is the continuation of the same hole in the road.
    north, median, school = sorted(
        (p for p in sh.get_parts(bounds - road) if p.area > 250),
        key=lambda p: p.centroid.y)
    assert 291 < median.area < 293
    solid = sh.union_all([shape(i) for i in (506126, 590374, 622559, 734780)])
    block = (north | school) - solid.buffer(-.04)
    panels = []
    for kind, ids in (
        (1, [709797, 460814, 458675]),
        (4, [469819, 610036, 583580, 721141, 631306]),
        (7, [581520]),
        (8, [575302]),
        (0, [661945, 662473, 683998, 522448, 520717, 453561, 704301, 553260]),
    ):
        surface = sh.union_all([shape(i) for i in ids]).simplify(.012)
        panels.append(sheet(kind, block & surface))
        block -= surface
    panels.append(sheet(5, block))
    panels.append(sheet(6, road & sh.box(-820, 87, -710, 111.7)))
    panels.append(raised_median(median))

    # Orient each line with the open pavement to the right (+v eastbound).
    # Do not return across either Rio Grande parking mouth.
    curbs = []
    for p, clip, reverse in [
        (north, sh.box(-809, 85, -721, 93), False),
        (school, sh.box(-809, 105, -721, 111), True),
        (shape(460814), sh.box(-720, 126, -716.47, 143), False),
        (shape(458675), sh.box(-722, 151, -716.55, 206), False),
    ]:
        for line in sh.get_parts(sh.line_merge(p.boundary & clip)):
            points = [[round(u, 2), round(v, 2)]
                      for u, v in line.simplify(.02).segmentize(.85).coords]
            if (points[0] > points[-1] if p in (north, school)
                    else points[0][1] < points[-1][1]) != reverse:
                points.reverse()
            curbs.append(points)
    return {'sheets': {'734780': panels}, 'curbs': curbs}


def roads():
    road = survey_shapes('pease.json', sh.box(-835, 74, -700, 249))(1329705)

    def limits(s, vertical):
        line = (sh.LineString([(-835, s), (-795, s)]) if vertical
                else sh.LineString([(s, 208), (s, 249)]))
        section = max(sh.get_parts(line & road), key=lambda part: part.length)
        lo, hi = section.bounds[int(not vertical)::2]
        assert 8 < hi - lo < 15, (s, lo, hi)
        return [s, round(lo, 2), round(hi, 2)]

    corner = [-852.2, -23.8]
    west = [112, 113, 114, 115, 116, 117, 118, 122, 130, 137, 154, 170,
            191, 200, 210, 215, 221, 222, 223, 224, 225]
    eleventh = [-811, -810, -808, -800, -790, -780, -779, -778, -777, -776,
                -775, -770, -760, -750, -740, -730, -724, -722, -721, -720]
    return [
        dict(id=1278, name='WEST AVE', start=corner, end=[-811.7, -151.4],
             width=5.5, vertical=True, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=0, skew=0, entries=[[1, 98.1, 124.5]], walk=[.5, 1.65],
             curbs=[limits(v, True) for v in west]),
        dict(id=1313, name='W 11TH ST', start=[-752.6, 11.8], end=corner,
             width=5.5, vertical=False, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=-3.45, skew=.025,
             entries=[[-1, 33.4, 45.1], [-1, 54.9, 65.6], [1, 25.6, 37.0]],
             walk=[.5, 1.65], curbs=[limits(u, False) for u in eleventh]),
    ]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('peaseRoads', roads()), ('peasePaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
