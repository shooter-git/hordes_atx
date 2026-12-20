"""Ground survey of Rio Grande and West Sixth, including the south toe of the Seventh split."""

import argparse
import json
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from city_scan import base, cell, empty, lake, root, scan


def fit(twelfth=False):
    x0, z0, cols, rows = (-940, -200, 1390, 850) if twelfth else (-960, 140, 950, 1160)
    section = np.full((rows, cols), empty, dtype=np.int16)
    name = '3097433c1.laz'
    sources = json.loads((root / 'pipeline/sources.json').read_bytes())
    row = (sources['files'] | sources['surveyFiles'])[name]
    scan(root / 'raw' / name, row, (x0, z0, cols, rows), {2: section})
    r, k = np.nonzero(section != empty)
    x, z = (k + .5) * cell + x0, (r + .5) * cell + z0
    c, s = np.cos(.306), np.sin(.306)
    tree = cKDTree(np.column_stack((c * x + s * z, c * z - s * x)))
    observed = section[r, k] * .01 + base - lake

    def patch(u, v, width, height, step):
        U, V = np.meshgrid(np.arange(u, u + width + 1, step),
                           np.arange(v, v + height + 1, step))
        points = np.column_stack((U.ravel(), V.ravel()))
        d, ids = tree.query(points, k=24)
        # Use the same radius as the street report. Across a void, e.g.
        # beneath a house, relax the search to interpolate the foundation.
        ok = d <= 1.25
        y = observed[ids]
        near = np.sum(ok, axis=1) >= 4
        weight = 1 / (1 + d * d)
        h = np.average(y, weights=weight, axis=1)
        h[near] = np.nanmedian(np.where(ok[near], y[near], np.nan), axis=1)
        # Relax only voids (typically under roofs) towards surrounding
        # sampled ground. Preserve the median at every supported site.
        for _ in range(36):
            h[~near] = gaussian_filter(h.reshape(U.shape), 1).ravel()[~near]
        return dict(u=u, v=v, width=width, height=height, step=step, cols=U.shape[1],
                    cm=np.rint(h * 100).astype(int).tolist())

    if twelfth:
        east = patch(-404, 88, 148, 162, 2)
        # The 2017 DA site was a pit. Discard the low returns, including
        # the haul ramp on the Eleventh frontage. Interpolate only where
        # observations are missing, from the perimeter of the excavation.
        u, v = tree.data.T
        excavation = (u >= -481) & (u <= -435) & (v >= 176) & (v <= 228) & (observed < 31.45)
        observed = observed[~excavation]
        tree = cKDTree(tree.data[~excavation])
        return [east, patch(-510, 88, 126, 162, 2), patch(-620, 80, 126, 170, 2),
                patch(-732, 78, 130, 174, 2), patch(-846, 74, 134, 180, 2),
                patch(-846, 224, 150, 140, 2), patch(-724, 224, 136, 140, 2)]
    return [patch(-734, 434, 134, 370, 2), patch(-624, 670, 248, 138, 2)]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    parser.add_argument('--twelfth', action='store_true')
    args = parser.parse_args()
    name = 'twelfthGrade' if args.twelfth else 'rioGrade'
    path = root / f'src/data/{name}.json'
    text = json.dumps(fit(args.twelfth), separators=(',', ':')) + '\n'
    if args.check:
        assert text == path.read_text()
    else:
        path.write_text(text)
