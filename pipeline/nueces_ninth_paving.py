"""Block 0238. Tenth and Ninth on either side of a through service lane."""

import argparse
import json

import numpy as np
import shapely as sh

from earle_paving import survey_shapes
from pease_paving import refinement
from twelfth_paving import root, sheet, stitch

shape = survey_shapes('nueces-ninth.json', sh.box(-732, 332, -591, 466))
road = shape(1329703) | shape(1329705)


def roads():
    def section(v):
        line = sh.LineString([(-725, v), (-699, v)])
        edge = line & road
        # Inside the circle the existing splitter mesh owns the surface.
        # Preserve the two outer curbs for pole clearance in that zone.
        assert 7 < edge.bounds[2] - edge.bounds[0] < 14.5, (v, edge)
        return [v, round(edge.bounds[0], 2), round(edge.bounds[2], 2)]

    # Skip the opening onto the lane. Separate curb cuts on the two
    # sides of Rio Grande follow the flares at opposite ends of it.
    stations = [357, 358.58, 360, 361, 365, 366, 367, 368, 369, 369.5, 370, 371, 372, 374, 378, 382, 388, 392, 393, 394,
                401, 402, 407, 412, 418, 422, 430, 438, 442, 443, 444]
    return [dict(id=828, name='RIO GRANDE ST', start=[-815.6, 216.6], end=[-785.4, 112.9],
                 width=5.5, vertical=True, lanes=2, span=3.04, direction=0, forward=1,
                 bike=0, origin=-.95, skew=-.026,
                 entries=[[-1, 50.81, 57.71], [1, 50.94, 58.03]], walk=[.46, .46],
                 curbs=[section(v) for v in stations])]


def existing(name, owner):
    # The two neighboring blocks already supply parts of the crossing
    # returns. Use the existing mesh edges, including cm rounding.
    panels = json.loads((root / f'src/data/{name}Paving.json').read_bytes())[owner]
    parts = []
    for panel in panels:
        if panel['kind'] != 0:
            continue
        points = np.array(panel['p']).reshape(-1, 2) / 100
        triangles = points[np.array(panel['i']).reshape(-1, 3)]
        nearby = triangles[(triangles[:, :, 0].min(1) < -608) &
                           (triangles[:, :, 1].min(1) < 447) &
                           (triangles[:, :, 1].max(1) > 346)]
        if len(nearby):
            parts.append(sh.union_all(sh.polygons(nearby)))
    return sh.union_all(parts)


def paving():
    base = refinement(7)

    def refine(tile, u, v):
        # Ease the garage approach into the level sill. The narrow
        # cheeks drop away from the opening over half a metre.
        if -616 <= u < -612 and 378 <= v < 388:
            return sh.GeometryCollection([p for p in sh.intersection(tile, [
                sh.box(x / 4, y / 4, (x + 1) / 4, (y + 1) / 4)
                for x in range(4*u, 4*u+8) for y in range(4*v, 4*v+8)
            ]) if p.area > .00001])
        return base(tile, u, v)

    bounds = sh.box(-709, 344, -603, 452)
    north, south = sorted([p for p in sh.get_parts(bounds - road) if p.area > 4000],
                          key=lambda p: p.centroid.y)
    assert 4377 < north.area < 4378 and 4455 < south.area < 4456
    walls = sh.union_all([shape(i) for i in (
        484770, 485552, 592634, 623370, 655319, 675400,
        548475, 570153, 653380, 653657, 714028)])
    already = existing('rio', '486659') | existing('county', '568150')
    already |= shape(488589) & sh.box(-696, 347, -690, 354)
    block = (north | south) - walls.buffer(-.04) - already

    # Short links at the houses on W Tenth run from the mapped
    # sidewalk to the modeled landings along the City outlines.
    walks = sh.union_all([sh.box(u - w/2, 354.8, u + w/2, v)
                          for u, v, w in [(-691.46, 359.64, 1.3), (-676.3, 360.25, 1.3),
                                          (-654.16, 362.61, 1.62)]])
    # The south steps have their own walk polygons in the survey.
    panels = []
    for kind, ids in (
        (1, [646341, 458410, 692668, 511207]),
        (2, [627126, 685123, 648370]),
        (4, [671767, 685720]),
        (0, [488589, 563401, 683379, 473508, 539102, 536342, 595784, 595229,
             620740, 469453, 469839, 476608, 480335, 659770, 603508]),
    ):
        surface = sh.union_all([shape(i) for i in ids]).simplify(.008)
        if kind == 0:
            surface |= walks
        panels.append(sheet(kind, block & surface, refine))
        block -= surface
    panels.append(sheet(5, block, refine))

    # The west half of the crossing lands on the opposite Rio curb.
    # The region already supplied by the circle remains its own patch.
    # Join the south ramp in west_tenth_paving at v=351, including
    # the full swept return west of the Rio Grande crossing.
    west = sh.box(-721.9, 354, -714.5, 445.7) | sh.box(-731, 351, -718, 355)
    panels.append(sheet(0, ((shape(574485) | shape(461898) | shape(450414)) & west) - already, refine))
    alley = sh.box(-706.4, 394.5, -608.5, 400.52)
    panels.append(sheet(1, road & alley, refine))
    corners = sh.union_all([
        sh.box(-722, 440, -700, 460), sh.box(-615, 440, -595, 460),
        sh.box(-722, 392.5, -700, 403), sh.box(-615, 393, -595, 402),
        sh.box(-718.5, 369.45, -705, 372), sh.box(-615, 348, -595, 355.3)])
    panels.append(sheet(6, (road & corners) - alley, refine))
    stitch(panels)
    return {'484770': panels}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    for name, data in [('nuecesNinthRoads', roads()), ('nuecesNinthPaving', paving())]:
        text = json.dumps(data, separators=(',', ':')) + '\n'
        path = root / f'src/data/{name}.json'
        if args.check:
            assert path.read_text() == text, name
        else:
            path.write_text(text)
