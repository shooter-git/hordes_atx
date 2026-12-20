"""West Eleventh to Twelfth, between Nueces and San Antonio. Block 0204."""

import argparse
import json

import shapely as sh

from earle_paving import raised_median, survey_shapes
from twelfth_paving import root, sheet


def paving():
    bounds = sh.box(-601, 92, -493, 235)
    shape = survey_shapes('nueces-eleventh.json', bounds)
    road = shape(1329705)
    median, block = sorted(
        (p for p in sh.get_parts(bounds - road) if p.area > 300),
        key=lambda p: p.area)
    # This survey splits the central service lane across two road features.
    # Keep a walkable court under the Allan House's seasonal canopy.
    court = sh.box(-532, 201.7, -508, 219)
    solid = sh.union_all([shape(i) for i in (
        462804, 507295, 507730, 508033, 529730, 550196,
        550488, 568182, 568565, 696837, 699893)] + [shape(596897) - court])
    block -= solid.buffer(-.04)
    panels = []
    for kind, ids in (
        (1, [684733, 517169, 640276, 640696, 585233]),
        (2, [483790, 495506, 532575, 515706, 667021, 482519, 492901, 564005]),
        (4, [604976, 642649, 678186]),
        (0, [720989, 712899, 580406, 460501, 537894, 491993, 631605, 496717,
             532145, 483612, 534640, 639671, 536307, 480143, 478388, 690214,
             470918, 702995, 703560, 456583, 452835, 521541, 599486, 477132]),
    ):
        surface = sh.union_all([shape(i) for i in ids]).simplify(.012)
        if kind == 4:
            surface |= court
        panels.append(sheet(kind, block & surface))
        block -= surface
    panels.append(sheet(5, block))
    panels.append(sheet(1, road & sh.box(-600, 167, -494, 175)))
    # The two-metre west tip is too narrow for two independent curb ribbons.
    panels.append(sheet(6, road & sh.box(-601, 92, -493, 111.9)))
    panels.append(raised_median(median))
    return {'529730': panels}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    text = json.dumps(paving(), separators=(',', ':')) + '\n'
    path = root / 'src/data/nuecesPaving.json'
    if parser.parse_args().check:
        assert path.read_text() == text
    else:
        path.write_text(text)

