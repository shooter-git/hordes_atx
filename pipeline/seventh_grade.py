"""Survey the steep flanks of the divided carriageway and the historic blocks."""

import argparse
import json
import numpy as np
from scipy.spatial import cKDTree
from city_scan import base, cell, empty, lake, root, surfaces


def fit(data):
    x0, z0, planes = data
    g = planes[2]
    i, j = int((-840 - x0) / cell), int((155 - z0) / cell)
    section = g[j:j + 870, i:i + 779]
    r, k = np.nonzero(section != empty)
    x, z = (k + i + .5) * cell + x0, (r + j + .5) * cell + z0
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
        if step == 1:
            # Half-metre cells at the toe of the cliff include both bank
            # and asphalt. Extend the crossfall from the lower apron to
            # the edge, leaving the crown and high carriageway alone.
            roads = json.loads((root / 'src/data/westRoads.json').read_bytes())
            stations = next(r['curbs'] for r in roads if r['id'] == 1213)
            us, curb, _ = np.array(stations).T
            grid = h.reshape(U.shape)
            for k, a in enumerate(U[0]):
                if not -495 <= a <= -423:
                    continue
                edge = np.interp(a, us, curb)
                dist = V[:, k] - edge
                level = np.interp(1.6, dist, grid[:, k])
                fall = np.clip(np.interp(2.6, dist, grid[:, k]) - level, -.06, .06)
                target = level + (dist - 1.6) * fall
                t = np.clip(np.minimum(dist + 1.98, 1.6 - dist), 0, 1)
                grid[:, k] += t * (target - grid[:, k])
        return dict(u=u, v=v, width=width, height=height, step=step, cols=U.shape[1],
                    cm=np.rint(h * 100).astype(int).tolist())

    return [patch(-624, 444, 238, 250, 2), patch(-540, 642, 130, 45, 1)]


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--check', action='store_true')
    path = root / 'src/data/seventhGrade.json'
    world = json.loads((root / 'public/data/world.json').read_bytes())
    text = json.dumps(fit(surfaces(world)), separators=(',', ':')) + '\n'
    if parser.parse_args().check:
        assert text == path.read_text()
    else:
        path.write_text(text)
