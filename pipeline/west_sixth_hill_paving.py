"""West Sixth between West Avenue and Rio Grande, block 0283."""
import argparse
import json

import numpy as np
import shapely as sh

from earle_paving import survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet, stitch

shape = survey_shapes('west-sixth-hill.json', sh.box(-850, 648, -692, 804))
road = shape(1329703) | shape(1329701) | shape(693539)


def roads():
    def west(v):
        # Preserve the extra width of the loading pocket east of the
        # through lanes. The mid-block service lane is paved separately.
        seg = road & sh.LineString([(-837, v), (-808, v)])
        a, _, b, _ = next(g for g in sh.get_parts(seg) if g.distance(sh.Point(-823, v)) < .01).bounds
        if 719 < v < 728:
            b = -817.49 - .012 * (v - 719)
        assert 10.1 < b - a < 17.2, (v, a, b)
        return [v, round(a, 2), round(b, 2)]

    def sixth(u):
        seg = road & sh.LineString([(u, 758), (u, 795)])
        _, a, _, b = next(g for g in sh.get_parts(seg) if g.distance(sh.Point(u, 778)) < .01).bounds
        assert 16 < b - a < 20, (u, a, b)
        return [u, round(a, 2), round(b, 2)]

    W = [675, 676, 677, 679, 682, 685, 688, 692, 695, 698, 701, 705, 710, 715, 718, 720,
         724, 726, 728, 731, 734, 737, 738, 738.8, 739.25, 739.59, 739.79, 740,
         743, 747, 751, 754, 757, 760, 761.46, 761.56, 761.65, 762.02, 762.62, 763.48, 764, 765]
    S = [-816, -815, -814, -813, -812, -809, -805, -801, -798, -796, -794,
         -792, -789, -786, -783, -779, -775, -772, -770, -767, -763, -760, -757,
         -754, -751, -747, -744, -741, -737, -734, -731, -728, -725, -723, -722]
    return [
        dict(id=359, name='WEST AVE', start=[-1019.1, 488.1], end=[-985.7, 389.1],
             width=5.5, vertical=True, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=-1.29, skew=.0173,
             entries=[[-1, 45.26, 53.54], [1, 80.13, 93.02]], walk=[.56, 1.42],
             curbs=[west(v) for v in W]),
        dict(id=475, name='W 6TH ST', start=[-917.0, 527.1], end=[-1019.1, 488.1],
             width=8, vertical=False, lanes=4, span=3.05, direction=1, forward=4,
             bike=0, origin=-1.019, skew=.04543,
             entries=[[1, 38.42, 41.94], [1, 59.62, 67.79]], walk=[1.12, 1.1],
             curbs=[sixth(u) for u in S])
    ]


def earlier():
    east = json.loads((root / 'src/data/rioPaving.json').read_bytes())
    north = json.loads((root / 'src/data/westSeventhHillPaving.json').read_bytes())
    patches = east['735287'] + east['506563'] + north['sheets']['466199'] + north['joins']['466199']
    covered = []
    for panel in patches:
        points = np.array(panel['p']).reshape(-1, 2) / 100
        faces = points[np.array(panel['i']).reshape(-1, 3)]
        mask = (faces[:, :, 0].min(1) < -692) & (faces[:, :, 1].max(1) > 654)
        covered.extend(sh.polygons(faces[mask]))
    return sh.union_all(covered)


def paving():
    refine = refinement(11)
    lots = [g for g in sh.get_parts(sh.box(-823, 668, -713, 775) - road) if g.area > 4000]
    assert len(lots) == 2
    walls = sh.union_all([shape(i) for i in (1328995, 718092, 525784, 714215)])
    already = earlier()
    block = sh.union_all(lots) - walls.buffer(-.04) - already
    panels, joins = [], []
    for kind, ids in (
        (1, [480186, 481591, 574688]),
        (2, [1329110, 337956]),
        (0, [483369, 635232, 513674, 671925, 690315, 1329068]),
    ):
        patch = sh.union_all([shape(i) for i in ids]).simplify(.005)
        panels.append(sheet(kind, block & patch, refine))
        block -= patch
    panels.append(sheet(5, block, refine))
    returns = (sh.box(-841, 669, -826, 795) | sh.box(-829, 781, -715, 796) |
               sh.box(-712, 678, -697, 796) | sh.box(-719, 786, -708, 796))
    for kind, ids in (
        (1, [63502, 170711, 640741]),
        (2, [111634, 727606, 607208, 413708, 1329181]),
        (0, [331516, 17505, 96340, 1329250, 599778, 483382, 227751,
             596286, 552706, 565060, 536615]),
    ):
        edge = sh.union_all([shape(i) for i in ids]) & returns
        joins.append(sheet(kind, edge - already, refine))
    # The concrete alley and its returns connect two roads. Keep the
    # asphalt below both approach meshes, including the inset bay lip.
    alley = road & sh.box(-818, 719, -697, 728)
    panels.append(sheet(2, alley - already, refine))
    borders = sh.box(-838, 657, -698, 794) - sh.box(-811, 681, -729, 759)
    panels.append(sheet(6, (road & borders) - alley - already, refine))
    stitch(panels + joins)
    return {'sheets': {'1328995': panels}, 'joins': {'1328995': joins}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('westSixthHillRoads', roads()), ('westSixthHillPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
