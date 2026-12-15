"""Check both ends of cross sections through surveyed street blocks.

Use world east/south and the downtown grid independently. This tests the
horizontal projection of the modeled plates, including upper setbacks and
canopies that have their own collision volume. It does not verify finishes,
occupants, temporary signs, or the present state of a construction site.
"""
import argparse
import csv
import io
import json
import math
from pathlib import Path
import subprocess

import numpy as np
import shapely as sh

root = Path(__file__).resolve().parents[1]
output = root / "docs/frontages.csv"


def grid(points, angle):
    c, s = math.cos(angle), math.sin(angle)
    return np.asarray(points, dtype=float) @ np.array([[c, -s], [s, c]])


def slices(shape, lines, axis):
    # A ray from each direction stops at the first occupied span. A
    # courtyard cut through an outer wall changes just those stations.
    pieces = sh.intersection(lines, shape)
    intervals = sh.bounds(pieces)[:, [axis, axis + 2]]
    return intervals


def nearest_edge(stations, axis, positions, mask, target):
    # Include unpaired sections. A return just past a corner can miss a
    # whole wing along the ray yet be centimetres from the adjacent wall.
    if not mask.any():
        return ""
    points = np.empty((int(mask.sum()), 2))
    points[:, axis] = positions[mask]
    points[:, 1 - axis] = stations[mask]
    return round(float(sh.distance(sh.points(points), sh.boundary(target)).max()), 3)


def compare(reference, plates):
    for angle, names in [(0, ('W', 'E', 'N', 'S')), (.306, ('grid-W', 'grid-E', 'grid-N', 'grid-S'))]:
        outline = sh.make_valid(sh.Polygon(grid(reference, angle)))
        model = sh.union_all([sh.make_valid(sh.Polygon(grid(p, angle))) for p in plates])
        x, y, X, Y = sh.total_bounds([outline, model])
        for axis, start, stop, low, high in [(0, y, Y, x, X), (1, x, X, y, Y)]:
            n = max(1, math.ceil((stop - start) / .5))
            stations = start + (np.arange(n) + .5) * (stop - start) / n
            ends = np.empty((n, 2, 2))
            ends[:, :, axis] = [low - 1, high + 1]
            ends[:, :, 1 - axis] = stations[:, None]
            lines = sh.linestrings(ends)
            survey = slices(outline, lines, axis)
            built = slices(model, lines, axis)
            exists = np.isfinite(survey[:, 0])
            seen = np.isfinite(built[:, 0])
            missing = np.count_nonzero(exists & ~seen)
            extra = np.count_nonzero(~exists & seen)
            paired = np.flatnonzero(exists & seen)
            for j in range(2):
                index = axis + 2 * j
                sign = -1 if j == 0 else 1
                ext = sign * (model.bounds[index] - outline.bounds[index])
                details = [""] * 4
                if len(paired):
                    offsets = sign * (built[paired, j] - survey[paired, j])
                    k = np.abs(offsets).argmax()
                    details = [round(float(v), 3) for v in [
                        *np.percentile(abs(offsets), [50, 90]), offsets[k], stations[paired[k]]]]
                survey_gap = nearest_edge(stations, axis, survey[:, j], exists, model)
                model_gap = nearest_edge(stations, axis, built[:, j], seen, outline)
                yield [names[axis * 2 + j], len(paired), missing, extra, round(ext, 3),
                       *details, survey_gap, model_gap]


def report():
    with (root / "docs/blocks.csv").open() as f:
        blocks = {b: r["area"] for r in csv.DictReader(f) for b in r["building_ids"].split()}
    raw = json.loads((root / "public/data/world.json").read_bytes())
    fitted = json.loads(subprocess.check_output(
        ['node', '--import', 'tsx', 'pipeline/avenue-plates.mjs'], cwd=root))['surfaces']
    data = io.StringIO()
    writer = csv.writer(data, lineterminator="\n")
    writer.writerow(["area", "building_id", "layer", "face", "paired", "missing", "extra",
                     "extent_delta_m", "median_abs_m", "p90_abs_m", "worst_delta_m", "station_m",
                     "max_source_to_wall_m", "max_wall_to_source_m"])
    for b in sorted(raw["buildings"], key=lambda b: (blocks[b["id"]], b["id"])):
        ident = b["id"]
        if ident not in fitted:
            continue
        # Report street walls separately so a setback, arcade or cantilever
        # cannot hide drift in the opposing elevation or its sidewalk.
        for layer in ("ground", "projected"):
            plates = [p for p, bottom, _ in fitted[ident] if layer == "projected" or bottom is None]
            if not plates:
                continue
            for row in compare(b["p"], plates):
                writer.writerow([blocks[ident], ident, layer, *row])
    return data.getvalue()


if __name__ == '__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--check', action='store_true')
    result = report()
    if cli.parse_args().check:
        if result != output.read_text():
            raise SystemExit("Run pipeline/frontages.py to refresh the frontage comparison")
    else:
        output.write_text(result)
