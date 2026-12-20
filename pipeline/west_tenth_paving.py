"""Block 0218 and the Rio Grande / West Tenth roundabout."""

import argparse
from bisect import bisect_right
from collections import defaultdict
import json

import shapely as sh

from earle_paving import raised_median, survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet

shape = survey_shapes('west-tenth.json', sh.box(-840, 229, -668, 378))
road = sh.union_all([shape(i) for i in (1329703, 1329705, 481701)])


def stitch(panels):
    # Adjacent 2 m cells may refine at different pitches. Split any
    # remaining long edge at the neighbouring vertices, or converting
    # to single-precision world positions can open pinholes in the alley.
    lines = defaultdict(set)
    for panel in panels:
        p = panel['p']
        for u, v in zip(p[::2], p[1::2]):
            lines[0, u].add(v)
            lines[1, v].add(u)
    lines = {k: sorted(vals) for k, vals in lines.items()}

    def split(a, b, c):
        for l, r, opp in ((a, b, c), (b, c, a), (c, a, b)):
            if l[0] != r[0] and l[1] != r[1]:
                continue
            axis = 0 if l[0] == r[0] else 1
            values = lines[axis, l[axis]]
            lo, hi = sorted((l[1-axis], r[1-axis]))
            t = values[bisect_right(values, lo)]
            if t < hi:
                mid = (l[0], t) if axis == 0 else (t, l[1])
                split(l, mid, opp)
                split(mid, r, opp)
                return
        out.extend(index.setdefault(pt, len(index)) for pt in (a, b, c))

    for panel in panels:
        p, i = panel['p'], panel['i']
        vertices = list(zip(p[::2], p[1::2]))
        index = {pt: n for n, pt in enumerate(vertices)}
        out = []
        for k in range(0, len(i), 3):
            split(*(vertices[n] for n in i[k:k+3]))
        panel.update(p=[a for pt in index for a in pt], i=out)


def paving():
    refine = refinement(5)
    bounds = sh.box(-820, 233, -710, 345)
    blocks = [p for p in sh.get_parts(bounds - road) if p.area > 4000]
    assert len(blocks) == 2
    walls = sh.union_all([shape(i) for i in (
        507697, 551727, 569734, 588672, 592609, 593943,
        653326, 655063, 661156, 676753, 718140, 732931)])
    block = sh.union_all(blocks) - walls.buffer(-.04)

    panels = []
    # Keep the center lane open to both avenues. The short west apron
    # and the east access to the northern lot are one-way-width returns.
    for kind, ids in (
        (1, [581126, 576657, 492928, 661581, 479337, 453634, 664764, 489359]),
        (2, [478081, 522564]),
        (4, [674602, 488919]),
        (8, [511146]),
        (0, [457324, 725201, 659771, 490042, 659772, 489228, 665204, 682002]),
    ):
        surface = sh.union_all([shape(i) for i in ids]).simplify(.012)
        if kind == 0:
            # Short inferred links between the front steps and surveyed paths.
            surface |= sh.union_all([
                sh.box(-813.1, 273.56, -805.92, 274.84),
                sh.box(-812.91, 258.09, -811.62, 278.54),
                sh.box(-773.81, 242.51, -772.19, 248.1),
                sh.box(-758.27, 242.51, -756.65, 246.16)])
        panels.append(sheet(kind, block & surface, refine))
        block -= surface
    # Recess below the north wall of 708. The steps replace the lawn.
    block -= sh.box(-803.52, 306.11, -796.08, 307.52)
    panels.append(sheet(5, block, refine))

    # Close the oblique corner returns behind the fitted through roads.
    alley = sh.box(-815.75, 283.5, -716.75, 294)
    corners = sh.union_all([
        sh.box(-819, 233, -703, 247), sh.box(-820, 331, -809, 345),
        sh.box(-816, 283, -805, 294), sh.box(-722, 284, -716, 294)])
    panels.append(sheet(1, road & alley, refine))
    panels.append(sheet(6, (road & corners) - alley, refine))

    # Project the short landing approaches across the opposite curb at
    # the splitters. Preserve the continuation of each walk beyond them.
    east_ramps = (shape(683268) | shape(498642)) & sh.box(-707, 322, -701, 336)
    south_ramp = shape(574485) & sh.box(-731, 346, -727, 351)
    panels.append(sheet(0, east_ramps | south_ramp, refine))
    panels.append(sheet(1, shape(650746) & sh.box(-706, 289, -700.4, 300), refine))

    # The two City road polygons cross the middle of the circle. Use
    # their union, retaining the actual island and splitter cutouts.
    plaza = sh.box(-738.1, 316.3, -683.2, 370.73)
    carriage = road & plaza
    panels.append(sheet(1, carriage, refine))
    stitch(panels)
    for i in (674382, 557103, 579819, 452825):
        panels.append(raised_median(shape(i)))
    apron = shape(521201)
    planter = sh.Polygon(apron.interiors[0])
    assert 45 < apron.area < 46 and 58 < planter.area < 61
    # Follow the four swept returns, leaving the pedestrian cuts open.
    quadrants = sh.union_all([
        sh.box(-737, 318, -714, 336.5),
        sh.box(-706, 319, -685, 338.8),
        sh.box(-737, 346.5, -714, 368),
        sh.box(-708, 347, -685, 368)])
    lip = ((road.buffer(.209, quad_segs=2) - road) & quadrants).simplify(.032)
    ramps = sh.union_all([shape(i) for i in [490042, 574485, 683268, 488589, 498642]])
    return {'sheets': {'507697': panels}, 'apron': raised_median(apron),
            'planter': sheet(5, planter), 'lips': raised_median(lip - ramps.buffer(.17))}


def roads():
    def section(t, left, right, vertical=True):
        # Stops either side of the service alley are joined directly.
        line = sh.LineString([(left, t), (right, t)] if vertical
                             else [(t, left), (t, right)])
        edge = max(sh.get_parts(line & road), key=lambda p: p.length)
        a, b = edge.bounds[int(not vertical)::2]
        assert 8 < b - a < 15, (t, a, b)
        return [t, round(a, 2), round(b, 2)]

    rio = [243, 244, 245, 246, 247, 250, 260, 265, 270, 275, 280, 283, 284,
           293, 294, 299, 306, 312, 317, 318]
    west = [243, 244, 245, 250, 257, 266, 275, 281, 283, 284, 293, 294,
            302, 315, 319, 324, 329, 332, 333, 334, 335]
    tenth = [-812, -811, -807, -802, -798, -793, -787, -779, -774, -767,
             -761, -755, -747, -740, -738, -737]
    circle, corner = [-785.4, 112.9], [-887.4, 81.3]
    return [
        dict(id=50, name='RIO GRANDE ST', start=circle, end=[-752.6, 11.8],
             width=5.5, vertical=True, lanes=2, span=3.04, direction=0, forward=1,
             bike=0, origin=-3.42, skew=.002,
             entries=[[-1, 44.61, 53.96], [1, 50.9, 60.1], [1, 71.04, 78.04]],
             walk=[1.62, .46], curbs=[section(t, -723, -697) for t in rio]),
        dict(id=254, name='WEST AVE', start=corner, end=[-852.2, -23.8],
             width=5.5, vertical=True, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=-.85, skew=.012,
             entries=[[-1, 41.04, 61.55], [-1, 77.1, 81.39],
                      [1, 20.35, 37.35], [1, 60.16, 67.34]],
             walk=[.51, 1.62], curbs=[section(t, -835, -806) for t in west]),
        dict(id=1273, name='W 10TH ST', start=circle, end=corner,
             width=5.5, vertical=False, lanes=2, span=3.02, direction=0, forward=1,
             bike=0, origin=-.69, skew=-.0155,
             entries=[[-1, 32.4, 41.12], [1, 54.31, 65.65], [1, 70.02, 76.95]],
             walk=[.46, 1.62], curbs=[section(t, 320, 362, False) for t in tenth]),
    ]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('westTenthRoads', roads()), ('westTenthPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
