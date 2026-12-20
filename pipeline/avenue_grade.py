"""Fit street grades from César Chávez through Eleventh, including Congress and its flanks."""

import json
import numpy as np
import shapely as sh
from scipy.ndimage import gaussian_filter, map_coordinates
from city_scan import root, cell, base, lake, empty, surfaces


def lane_residuals(w, terrain, rows, x, z, seed):
    # Settle both curb approaches and the crown in the same bilinear heightfield.
    # Measurements are positions of 0.5 m ground cells, not elevated returns.
    from scipy.sparse import coo_matrix, diags
    from scipy.sparse.linalg import spsolve

    x0, z0, planes = terrain
    grid = planes[2]
    t = w["terrain"]
    heights = np.asarray(t["heights"]).reshape(t["rows"], t["cols"])
    deck = []
    c, s = np.cos(0.306), np.sin(0.306)
    for road in rows:
        along, a, b = np.asarray(road["curbs"]).T
        frame = np.array([road["start"], road["end"]]) @ np.array([[c, -s], [s, c]])
        lo, hi = sorted(frame[:, int(road["vertical"])])
        along = np.r_[min(lo, along[0]), along, max(hi, along[-1])]
        a, b = np.pad(a, 1, mode="edge"), np.pad(b, 1, mode="edge")
        u, v = np.r_[along, along[::-1]], np.r_[a, b[::-1]]
        if road["vertical"]:
            u, v = v, u
        surface = sh.make_valid(
            sh.Polygon(np.stack([u * c - v * s, u * s + v * c], axis=-1))
        )
        # Include the outside edge at the curb.
        deck.append(surface)
    if not deck:
        return seed
    surface = sh.union_all(deck)
    pitch = x[0, 1] - x[0, 0]
    xi, zi = x[0, 0], z[0, 0]
    h, k = seed.shape
    # 1 m sampling. Quantize to true scan-cell centers.
    a, b, d, e = surface.bounds
    px, pz = np.meshgrid(
        np.arange(np.floor(a) + 0.5, d, 1), np.arange(np.floor(b) + 0.5, e, 1)
    )
    mask = sh.contains_xy(surface, px, pz)
    px, pz = px[mask], pz[mask]
    rn, cn = np.mgrid[-2:2, -2:2]
    cols = np.rint((px - x0) / cell).astype(int)[:, None] + cn.ravel()
    line = np.rint((pz - z0) / cell).astype(int)[:, None] + rn.ravel()
    if (
        line.min() < 0
        or cols.min() < 0
        or line.max() >= grid.shape[0]
        or cols.max() >= grid.shape[1]
    ):
        raise ValueError("Missing ground grid at a street section")
    raw = grid[line, cols]
    ok = raw != empty
    keep = np.sum(ok, axis=1) >= 3
    line, cols, raw, ok = (d[keep] for d in (line, cols, raw, ok))
    xs, zs = x0 + (cols + 0.5) * cell, z0 + (line + 0.5) * cell
    # Test consistency after removing the underlying slope.
    dem = map_coordinates(
        heights, [(zs - t["z"]) / t["step"], (xs - t["x"]) / t["step"]], order=1
    )
    delta = raw * 0.01 + base - lake - dem
    ordered = np.sort(np.where(ok, raw, 100000), axis=1)
    n = np.sum(ok, axis=1)
    k0 = np.arange(len(n))
    med = np.sort(np.where(ok, delta, np.inf), axis=1)
    med = 0.5 * (med[k0, (n - 1) // 2] + med[k0, n // 2])
    spread = ordered[k0, n - 1 - n // 10] - ordered[k0, n // 10]
    valid = (spread <= 18) & (np.abs(med) < 1.95)
    means = lambda d: np.sum((d * ok)[valid], axis=1) / np.sum(ok[valid], axis=1)
    u = (means(xs) - xi) / pitch
    v = (means(zs) - zi) / pitch
    obs = med[valid]
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    if not len(i):
        return seed
    assert min(i) > 0 and min(j) > 0 and max(i) < k - 2 and max(j) < h - 2
    u -= i
    v -= j
    weight = np.stack([(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v], axis=-1)
    idx = (j * k + i)[:, None] + np.array([0, 1, k, k + 1])
    keys, inv = np.unique(idx.ravel(), return_inverse=True)
    n = len(keys)
    A = coo_matrix(
        (weight.ravel(), (np.repeat(np.arange(len(obs)), 4), inv)), shape=(len(obs), n)
    ).tocsr()
    # Regularize poorly supported cells to the coarse field. Penalize isolated
    # peaks and preserve large, repeatable residuals shared by adjacent samples.
    adjacent = keys[:, None] + np.array([-1, 1, -k, k])
    idmap = np.full(seed.size, -1, dtype=int)
    idmap[keys] = np.arange(n)
    edge = idmap[adjacent]
    links, which = np.where(edge >= 0)
    smooth = diags(np.full(n, 4.0)) - coo_matrix(
        (np.ones(len(links)), (links, edge[links, which])), shape=(n, n)
    )
    start = seed.ravel()[keys]
    mat = (A.T @ A + 0.06 * diags(np.ones(n)) + 0.06 * smooth).tocsc()
    shift = spsolve(mat, A.T @ (obs - A @ start))
    out = seed.copy()
    out.flat[keys] += np.clip(shift, -1.58, 1.58)
    return out


def grade(w, terrain):
    x0, z0, planes = terrain
    grid = planes[2]
    mask = []
    extra = json.loads((root / "src/data/sideRoads.json").read_bytes())
    extra.extend(json.loads((root / "src/data/countyRoads.json").read_bytes()))
    for row in extra:
        road = w["roads"][row["id"]]
        assert road["p"] == [row["start"], row["end"]]
        mask.append(sh.LineString(road["p"]).buffer(11))
    for i in [
        108,
        164,
        240,
        241,
        297,
        695,
        761,
        1043,
        320,
        389,
        472,
        480,
        481,
        538,
        539,
        656,
        801,
        868,
        98,
        547,
        548,
        599,
        659,
        667,
        668,
        683,
        849,
        1272,
        514,
        542,
        608,
        670,
        917,
        411,
        751,
        919,
        1005,
        1006,
        157,
        615,
        814,
        817,
        818,
        431,
        707,
        708,
        731,
        732,
    ]:
        road = w["roads"][i]
        mask.append(sh.LineString(road["p"]).buffer(11))
    x, z = np.meshgrid(np.arange(-820, 277, 4), np.arange(4, 1417, 4))
    # Broad crown along the lake between Congress and Brazos. The
    # 10 m base grid runs low for several consecutive samples here.
    east = sh.contains_xy(sh.LineString(w["roads"][732]["p"]).buffer(9), x, z)
    # Between Third and Fifth the 10 m terrain smooths over two dips
    # on Lavaca. Only admit coherent classified pavement on this run.
    lavaca = sh.contains_xy(
        sh.union_all(
            [sh.LineString(w["roads"][i]["p"]).buffer(8) for i in (1245, 666)]
        ),
        x,
        z,
    )
    selected = sh.contains_xy(sh.union_all(mask), x, z)
    t = w["terrain"]
    current = map_coordinates(
        np.array(t["heights"]).reshape(t["rows"], t["cols"]),
        [(z - t["z"]) / t["step"], (x - t["x"]) / t["step"]],
        order=1,
    )
    residual = np.zeros_like(current)
    offsets = np.arange(-4, 4) + 0.5
    disc = offsets[:, None] ** 2 + offsets**2 < (1.8 / cell) ** 2
    for j, i in np.argwhere(selected):
        col = round((x[j, i] - x0) / cell)
        row = round((z[j, i] - z0) / cell)
        window = grid[row - 4 : row + 4, col - 4 : col + 4]
        hits = window[disc & (window != empty)]
        if len(hits) < 8:
            continue
        delta = np.median(hits) * 0.01 + base - lake - current[j, i]
        # Avoid incorporating step edges and sharp wall transitions.
        if (
            east[j, i]
            and abs(delta) < 1.55
            and np.ptp(np.percentile(hits, [10, 90])) <= 16
        ):
            residual[j, i] = delta
        elif (
            lavaca[j, i]
            and abs(delta) < 0.67
            and np.ptp(np.percentile(hits, [10, 90])) <= 17
        ):
            residual[j, i] = delta
        elif abs(delta) < 0.45:
            residual[j, i] = np.clip(delta, -0.16, 0.19)
    # West Fourth and both adjoining Guadalupe blocks dip by up to a metre
    # in the coarse grid beside Republic Square. Fit the carriageway on
    # those three streets as well as the profiles north of Fifth.
    c, s = np.cos(0.306), np.sin(0.306)
    fitted = [
        row
        for row in extra
        if row["id"] in (420, 515, 1246) or min(c * b - s * a for a, b in (row["start"], row["end"])) < 885
    ]
    field = lane_residuals(w, terrain, fitted, x, z, gaussian_filter(residual, 0.73))
    cm = np.rint(field * 100).astype(int)
    assert not (cm[0].any() or cm[-1].any() or cm[:, 0].any() or cm[:, -1].any())
    return dict(
        x=int(x.min()),
        z=int(z.min()),
        step=4,
        cols=x.shape[1],
        rows=x.shape[0],
        cm=cm.ravel().tolist(),
    )


if __name__ == "__main__":
    world = json.loads((root / "public/data/world.json").read_bytes())
    data = grade(world, surfaces(world))
    (root / "src/data/avenueGrade.json").write_text(
        json.dumps(data, separators=(",", ":")) + "\n"
    )
