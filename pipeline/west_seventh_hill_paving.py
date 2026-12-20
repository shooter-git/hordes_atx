"""Block 0266, west of Rio Grande between the two crossing avenues."""

import argparse
import json

import numpy as np
import shapely as sh

from earle_paving import survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet, stitch

shape = survey_shapes('west-seventh-hill.json', sh.box(-842, 546, -693, 692))
road = shape(1329703) | shape(1329701)


def roads():
    def section(station, vertical):
        a, b = (-837, -805) if vertical else (656, 682)
        edge = road & sh.LineString([(a, station), (b, station)] if vertical
                                    else [(station, a), (station, b)])
        low, high = edge.bounds[int(not vertical)::2]
        assert 9 < high - low < 16, (station, edge)
        return [station, round(low, 2), round(high, 2)]

    west = [567, 568, 569, 570, 571, 572, 574, 577, 581, 585, 589, 593, 597,
            602, 606, 610, 613, 615, 619, 623, 628, 633, 638, 642, 646, 650,
            655, 657, 658, 659, 660, 661, 662]
    seventh = [-816, -815, -814, -813, -812, -811, -810, -807, -803, -799, -795,
               -791, -788, -784, -780, -776, -772, -769, -766, -763, -760,
               -756, -752, -748, -744, -740, -736, -732, -728, -724, -722, -721, -720]
    return [
        dict(id=699, name='WEST AVE', start=[-985.7, 389.1], end=[-954.4, 287.9],
             width=5.5, vertical=True, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=.36, skew=-.013,
             entries=[[-1, 52.57, 56.01], [1, 6.55, 12.59],
                      [1, 75.13, 79.21], [1, 91.29, 97.28]],
             walk=[.46, 1.6], curbs=[section(v, True) for v in west]),
        dict(id=974, name='W 7TH ST', start=[-881.3, 423], end=[-985.7, 389.1],
             width=5.5, vertical=False, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=.37, skew=.0005,
             entries=[[-1, 44.78, 52.68], [-1, 59.36, 75.51], [1, 19.27, 73.87]],
             walk=[.46, 1.6], curbs=[section(u, False) for u in seventh])
    ]


def opposite():
    # Keep the cut on the actual adjacent triangle edges at the south
    # splitter nose and the upper and lower Rio Grande lot entrances.
    east = json.loads((root / 'src/data/rioPaving.json').read_bytes())
    north = json.loads((root / 'src/data/westEighthPaving.json').read_bytes())
    panels = east['506563'] + east['735287'] + north['sheets']['485447'] + north['joins']['485447']
    covered = []
    for panel in panels:
        points = np.array(panel['p']).reshape(-1, 2) / 100
        faces = points[np.array(panel['i']).reshape(-1, 3)]
        mask = (faces[:, :, 0].min(1) < -692) & (faces[:, :, 1].max(1) > 556)
        covered.extend(sh.polygons(faces[mask]))
    return sh.union_all(covered)


def paving():
    refine = refinement(10)
    bounds = sh.box(-823, 562, -712, 668)
    lot = max(sh.get_parts(bounds - road), key=lambda g: g.area)
    assert 9525 < lot.area < 9527
    walls = sh.union_all([shape(i) for i in (466199, 486149, 554703, 567170,
        611644, 614091, 623281, 623983, 656609, 675864, 677960, 733650)])
    already = opposite()
    block = lot - walls.buffer(-.04) - already
    panels = []
    for kind, ids in (
        # Pave under all four elevated shade structures. The survey cuts
        # these out of 618127 where it sees roof fabric instead of asphalt.
        (1, [618127, 584633, 543164, 610680, 685167, 681946]),
        (2, [574554, 609212, 720985, 720984, 631694]),
        (4, [702518, 702519]),
        (0, [451693, 712083, 470718, 668274, 488499, 659884, 598354, 659930,
             627281, 468313, 603460, 488679]),
    ):
        patch = sh.union_all([shape(i) for i in ids]).simplify(.006)
        panels.append(sheet(kind, block & patch, refine))
        block -= patch
    panels.append(sheet(5, block, refine))
    returns = (sh.box(-838, 566, -826, 684) | sh.box(-818, 672, -718, 684) |
               sh.box(-710, 578, -698, 686) | sh.box(-715, 579, -710, 582))
    joins = []
    for kind, ids in (
        (1, [480186, 516093, 1329511, 515020]),
        (2, [541689, 413708, 1329181, 1329615, 615708, 674282, 449411, 1329197]),
        (0, [1329386, 635232, 552706, 512260, 512261, 512262, 708551, 513674,
             331516, 664725, 1329441, 630978, 689286, 671925, 583245, 494258, 557405, 556283]),
    ):
        edge = sh.union_all([shape(i) for i in ids]) & returns
        joins.append(sheet(kind, edge - already, refine))
    # Carry the alley throat north to the edge of sidewalk 556283.
    joins.append(sheet(1, ((shape(585491) | road) & sh.box(-707, 612.8, -697, 620)) - already, refine))
    corners = (sh.box(-836, 552, -803, 578) | sh.box(-836, 653, -803, 686) |
               sh.box(-728, 652, -698, 685) | sh.box(-728, 579, -699, 591))
    panels.append(sheet(6, (road & corners) - already, refine))
    stitch(panels + joins)
    return {'sheets': {'466199': panels}, 'joins': {'466199': joins}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('westSeventhHillRoads', roads()), ('westSeventhHillPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
