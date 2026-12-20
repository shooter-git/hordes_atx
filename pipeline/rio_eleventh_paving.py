"""West Eleventh to Twelfth, between Rio Grande and Nueces. Block 0192."""

import argparse
import json

import shapely as sh

from earle_paving import raised_median, survey_shapes
from twelfth_paving import root, sheet


def paving():
    bounds = sh.box(-710, 92, -601, 236)
    shape = survey_shapes('rio-eleventh.json', bounds)
    road = shape(1329705)
    median, north, south = sorted(
        (p for p in sh.get_parts(bounds - road) if p.area > 300),
        key=lambda p: p.centroid.y)
    # The survey calls the original Hatzfeld house a deck. Keep the house
    # and its link to the rear addition out of the surrounding garden.
    solid = sh.union_all([shape(i) for i in (
        486760, 502450, 506281, 507823, 551856, 552344, 588678,
        614706, 624005, 654672, 656262, 699100, 700214)] + [
        sh.box(-669.98, 201.54, -656.94, 208.31),
        sh.box(-672.62, 198.64, -664.78, 201.61)])
    block = (north | south) - solid.buffer(-.04)
    panels = []
    for kind, ids in (
        (2, [645436, 647502, 499401, 457035, 552903, 545540]),
        (1, [662954, 472098, 625910, 542097]),
        (4, [678542, 600451, 674691, 536203, 702364, 702365]),
        (0, [665166, 495508, 604406, 633308, 720990, 703000, 659775, 711005,
             731571, 606306, 511922, 661898, 708486, 483953, 659776, 461741,
             687391, 453426, 642876, 705813, 662054, 728799, 617806, 604086, 706205]),
    ):
        surface = sh.union_all([shape(i) for i in ids]).simplify(.012)
        if kind == 0:
            # Carry each estimated stair landing through to the surveyed walk.
            for u, v, width in [(-687.47, 214.8, 1.65), (-664.36, 208.3, 1.28),
                                (-653.53, 217.48, 1.5), (-626.55, 218.42, 1.45)]:
                surface |= sh.box(u - width / 2, v, u + width / 2, 223.65)
        panels.append(sheet(kind, block & surface))
        block -= surface
    panels.append(sheet(5, block))
    panels.append(sheet(1, road & sh.box(-708, 166, -606, 174)))
    panels.append(sheet(6, road & sh.box(-710, 92, -601, 111.7)))
    # Accessible parking bay on Nueces, along survey sidewalk 511922.
    panels.append(sheet(1, road & sh.box(-610, 154.12, -607.66, 163.39)))
    panels.append(raised_median(median))
    return {'552344': panels}


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    text = json.dumps(paving(), separators=(',', ':')) + '\n'
    path = root / 'src/data/rioEleventhPaving.json'
    if parser.parse_args().check:
        assert path.read_text() == text
    else:
        path.write_text(text)
