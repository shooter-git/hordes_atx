"""Block 0234. West Avenue, the Tenth Street terraces and Ninth."""

import argparse
import json

import numpy as np
import shapely as sh

from earle_paving import survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet, stitch

shape = survey_shapes('west-ninth.json', sh.box(-844, 332, -699, 466))
road = shape(1329703) | shape(1329705)


def roads():
    def section(station, vertical):
        a, b = (-836, -806) if vertical else (439, 465)
        edge = road & sh.LineString([(a, station), (b, station)] if vertical
                                    else [(station, a), (station, b)])
        low, high = edge.bounds[int(not vertical)::2]
        assert 9 < high - low < 16, (station, edge)
        return [station, round(low, 2), round(high, 2)]

    # Bridge the opening onto the alley. On West, lot 574580 has two
    # entrances separated by a walk, not a single 39 m curb cut.
    west = [350, 351, 352, 354, 358, 364, 372, 378, 384, 390, 393, 394,
            399, 400, 401, 402, 407, 413, 417, 422, 427, 432, 438, 441, 442, 443]
    ninth = [-812, -811, -810, -808, -805, -799, -795, -791, -787, -782,
             -778, -774, -770, -768, -764, -761, -756, -753, -749, -746,
             -744, -740, -736, -731, -728, -725, -723, -721, -720]
    return [
        dict(id=163, name='WEST AVE', start=[-918.7, 182.5], end=[-887.4, 81.3],
             width=5.5, vertical=True, lanes=2, span=3, direction=0, forward=1,
             bike=0, origin=.33, skew=-.009,
             entries=[[-1, 26.87, 33.5], [-1, 38.23, 40.73], [-1, 50.98, 57.42],
                      [1, 18.35, 28.82], [1, 49.76, 57.55], [1, 65.63, 73.47], [1, 84.08, 89.9]],
             walk=[.46, 1.6], curbs=[section(v, True) for v in west]),
        dict(id=466, name='W 9TH ST', start=[-815.6, 216.6], end=[-918.7, 182.5],
             width=5.5, vertical=False, lanes=2, span=3.02, direction=0, forward=1,
             bike=0, origin=-.41, skew=.004,
             entries=[[-1, 28.13, 32.36], [-1, 49.01, 56.56], [-1, 76.16, 82.64],
                      [1, 23.73, 36.29], [1, 41.31, 44.24], [1, 54.92, 58.04],
                      [1, 61.91, 67.38], [1, 69.61, 74.22]],
             walk=[.46, 1.6], curbs=[section(u, False) for u in ninth])
    ]


def opposite():
    # Preserve the actual triangle boundary of the adjoining Rio Grande
    # walk. The crossing and opposite corner both meet its curved edge.
    data = json.loads((root / 'src/data/nuecesNinthPaving.json').read_bytes())
    covered = []
    for panel in data['484770']:
        if panel['kind'] not in (0, 6):
            continue
        points = np.array(panel['p']).reshape(-1, 2) / 100
        faces = points[np.array(panel['i']).reshape(-1, 3)]
        covered.extend(sh.polygons(faces[faces[:, :, 0].min(1) < -714]))
    older = json.loads((root / 'src/data/rioPaving.json').read_bytes())
    for panel in older['486659']:
        points = np.array(panel['p']).reshape(-1, 2) / 100
        faces = points[np.array(panel['i']).reshape(-1, 3)]
        west = faces[:, :, 0].min(1) < -699
        north = faces[:, :, 1].min(1) < 461
        covered.extend(sh.polygons(faces[west & north]))
    return sh.union_all(covered)


def paving():
    base = refinement(8)

    def refine(tile, u, v):
        if -814 <= u < -784 and 352 <= v < 396:
            # Exact crease lines from terraceGrade. Tighten only the
            # narrow bank, wall returns and their transitions.
            if (u < -804 and v < 390) or v >= 392:
                xs = sorted({u, u+1, u+2, *(q for q in [-810.73, -810.51, -806.69, -806.47]
                                            if u < q < u+2)})
                ys = sorted({v, v+1, v+2, *(q for q in [387.49, 387.71, 394.23, 394.45]
                                            if v < q < v+2)})
                boxes = [sh.box(x, y, X, Y) for x, X in zip(xs, xs[1:]) for y, Y in zip(ys, ys[1:])]
                return sh.GeometryCollection([f for f in sh.intersection(tile, boxes) if f.area > .00001])
        return base(tile, u, v)

    bounds = sh.box(-821, 344, -712, 452)
    north, south = sorted([p for p in sh.get_parts(bounds - road) if p.area > 4000],
                          key=lambda p: p.centroid.y)
    assert 4535 < north.area < 4537 and 4558 < south.area < 4560
    walls = sh.union_all([shape(i) for i in (
        503625, 569514, 698772, 714503,
        502986, 512859, 512961, 533823, 663096, 677493)])
    # Two canopy projections in the roof survey stand above walkable
    # space. Run the drive beneath 501857 and the path to the inner wall
    # of the cottage portico, which has its own raised entry slab.
    portico = shape(624295) & sh.box(-757.88, 357.1, -753.22, 360.25)
    walls |= shape(624295) - portico
    already = opposite() | (shape(574485) & sh.box(-731, 346, -727, 351))
    block = (north | south) - walls.buffer(-.04) - already
    links = sh.union_all([
        portico,
        sh.box(-802.62, 351.52, -800.62, 358.82),
        sh.box(-725.34, 364.64, -721.02, 366.06),
        sh.box(-727.96, 383.36, -726.56, 389.56),
        sh.box(-815.98, 423.185, -805.56, 424.515),
        sh.box(-725.44, 406.04, -723.74, 407.12),
        sh.box(-723.04, 427.34, -722.12, 428.47),
    ])
    panels = []
    # In 2025 the northern house's former parking 703602 is a lawn.
    # Preserve the detached building and the low patio to its west.
    for kind, ids in (
        (1, [574581, 650411]),
        (2, [501857, 578763, 508439, 674142, 683092, 725452, 702269]),
        (4, [598684, 479956]),
        (0, [580347, 574485, 517805, 537738, 629870, 512193, 488655,
             478705, 461898, 497737, 710142, 450414]),
    ):
        patch = sh.union_all([shape(i) for i in ids]).simplify(.008)
        if kind == 0:
            patch |= links
        panels.append(sheet(kind, block & patch, refine))
        block -= patch
    panels.append(sheet(5, block, refine))
    # End on the opposite curb returns, including the parking aprons
    # where the lowered curb leaves a gap in the generic sidewalks.
    returns = sh.box(-834, 347, -826, 445) | sh.box(-816, 456, -699, 460)
    for kind, ids in (
        (1, [553144, 574580, 662697, 631960, 641190]),
        (2, [599562]),
        (0, [470345, 473384, 488777, 489505, 517952, 553230, 596065, 661708, 662702]),
    ):
        extension = sh.union_all([shape(i) for i in ids]) & returns
        panels.append(sheet(kind, extension - already, refine))
    alley = sh.box(-816.8, 394, -717.1, 400.1)
    panels.append(sheet(1, (road & alley) - already, refine))
    corners = sh.union_all([
        sh.box(-833, 440, -804, 462), sh.box(-728, 440, -712, 462),
        sh.box(-834, 390, -805, 404), sh.box(-725, 391, -712, 404),
        sh.box(-834, 336, -820, 359), sh.box(-820, 345, -804, 359)])
    panels.append(sheet(6, (road & corners) - alley - already, refine))
    stitch(panels)
    return {'569514': panels}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('westNinthRoads', roads()), ('westNinthPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
