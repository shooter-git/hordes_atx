"""Ground survey of Rio Grande and West Sixth, including the south toe of the Seventh split."""

import argparse
import json
import numpy as np
from scipy.ndimage import gaussian_filter
from scipy.spatial import cKDTree
from city_scan import base, cell, empty, lake, root, scan


def fit(twelfth=False):
    x0, z0, cols, rows = (-1110, -200, 1734, 1770) if twelfth else (-960, 140, 950, 1160)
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
        # Hold the earlier search extent fixed before merging the western
        # flight. The Seventh/West intersection straddles the tile edge.
        previous = (x >= -992) & (z < 365)
        x, z = x[previous], z[previous]
        observed = observed[previous]
        tree = cKDTree(tree.data[previous])
        # West Avenue at Eighth extends beyond x=-950. Restore the
        # earlier support windows before sampling the streets north of it.
        eighth = patch(-844, 440, 142, 148, 2)
        previous = (x >= -968) & (z < 295)
        observed = observed[previous]
        x, z = x[previous], z[previous]
        tree = cKDTree(tree.data[previous])
        terrace = patch(-844, 330, 148, 136, 2)
        inside = (x >= -940) & (x < -245)
        observed = observed[inside]
        tree = cKDTree(tree.data[inside])
        z = z[inside]
        # The last block reaches farther south than the original scan.
        # Keep the previous support window and neighbor order elsewhere.
        ninth = patch(-734, 330, 146, 136, 2)
        original = z < 225
        observed = observed[original]
        tree = cKDTree(tree.data[original])
        east = patch(-404, 88, 148, 162, 2)
        # The 2017 DA site was a pit. Discard the low returns, including
        # the haul ramp on the Eleventh frontage. Interpolate only where
        # observations are missing, from the perimeter of the excavation.
        u, v = tree.data.T
        excavation = (u >= -481) & (u <= -435) & (v >= 176) & (v <= 228) & (observed < 31.45)
        observed = observed[~excavation]
        tree = cKDTree(tree.data[~excavation])
        court = patch(-724, 224, 136, 140, 2)
        # A steep lawn meets the swimming pool. The return search radius
        # carries high grass onto the west edge. Only flatten 2 m cells
        # crossing the surveyed deck or water. Blend back over the lawn.
        from earle_paving import survey_shapes
        import shapely as sh
        shape = survey_shapes('nueces-tenth.json', sh.box(-663, 262, -638, 292))
        deck = shape(725926) | shape(689764)
        assert 281 < deck.area < 283
        for v in range(262, 293, 2):
            for u in range(-664, -637, 2):
                radius = deck.distance(sh.box(u - 2, v - 2, u + 2, v + 2))
                if radius >= 3.5:
                    continue
                i = (v - court['v']) // 2 * court['cols'] + (u - court['u']) // 2
                court['cm'][i] = round(2293 + (court['cm'][i] - 2293) * radius / 3.5)
        blocks = [east, patch(-510, 88, 126, 162, 2), patch(-620, 80, 126, 170, 2),
                patch(-732, 78, 130, 174, 2), patch(-846, 74, 134, 180, 2),
                patch(-846, 224, 150, 140, 2), court, ninth, terrace, eighth]
        extra = '3097424d2.laz'
        scan(root / 'raw' / extra, sources['surveyFiles'][extra],
             (x0, z0, cols, rows), {2: section})
        r, k = np.nonzero(section != empty)
        x, z = (k + .5) * cell + x0, (r + .5) * cell + z0
        tree = cKDTree(np.column_stack((c * x + s * z, c * z - s * x)))
        observed = section[r, k] * .01 + base - lake
        # Keep the Seventh sample extent, then restore the larger
        # two-tile grid for the downhill block to Sixth.
        full_tree, full_observed = tree, observed
        crop = (x >= -1028) & (z < 460)
        tree, observed = cKDTree(tree.data[crop]), observed[crop]
        hill = patch(-846, 546, 148, 150, 2)
        # The 2017 survey shows a demolished foundation in today's
        # covered parking lot. The two bare pads put a metre-high step
        # through a row of stalls. Interpolate a draining plane between
        # the surviving edges and tie it into the drive and sidewalks.
        for v in range(616, 660, 2):
            for u in range(-810, -766, 2):
                weight = min(1, (u+812)/4, (-766-u)/4, (v-614)/4, (660-v)/10)
                i = (v-hill['v']) // 2 * hill['cols'] + (u-hill['u']) // 2
                y = 1372 + 5.4*(u+808) - 1.2*(v-640)
                hill['cm'][i] = round(weight*y + (1-weight)*hill['cm'][i])
        blocks.append(hill)
        crop = (x >= -1070) & (z < 580)
        tree, observed = cKDTree(full_tree.data[crop]), full_observed[crop]
        blocks.append(patch(-850, 648, 158, 156, 2))
        tree, observed = full_tree, full_observed
        blocks.append(patch(-850, 754, 158, 158, 2))
        blocks.append(patch(-902, 744, 68, 48, 2))
        return blocks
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
