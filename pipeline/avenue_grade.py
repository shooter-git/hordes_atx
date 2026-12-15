"""Fit street grades from Second through Eleventh, including Congress and its flanks."""
import json
import numpy as np
import shapely as sh
from scipy.ndimage import gaussian_filter, map_coordinates
from city_scan import root, cell, base, lake, empty, surfaces


def grade(w, terrain):
    x0, z0, planes = terrain
    grid = planes[2]
    mask = []
    for i in [108, 164, 240, 241, 297, 695, 761, 1043, 320, 389, 472, 480, 481, 538, 539, 656, 801, 868, 98, 547, 548, 599, 659, 667, 668, 683, 849, 1272, 514, 542, 608, 670, 917, 411, 751, 919, 1005, 1006, 157, 615, 814, 817, 818]:
        road = w["roads"][i]
        mask.append(sh.LineString(road["p"]).buffer(11))
    x, z = np.meshgrid(np.arange(-556,45,4), np.arange(156,1217,4))
    selected = sh.contains_xy(sh.union_all(mask), x, z)
    t = w["terrain"]
    current = map_coordinates(np.array(t["heights"]).reshape(t["rows"], t["cols"]),
                              [(z-t["z"])/t["step"], (x-t["x"])/t["step"]], order=1)
    residual = np.zeros_like(current)
    offsets = np.arange(-4,4) + 0.5
    disc = offsets[:, None]**2 + offsets**2 < (1.8/cell)**2
    for j, i in np.argwhere(selected):
        col = round((x[j,i]-x0)/cell)
        row = round((z[j,i]-z0)/cell)
        window = grid[row-4:row+4, col-4:col+4]
        hits = window[disc & (window != empty)]
        if len(hits) < 8:
            continue
        delta = np.median(hits) * 0.01 + base - lake - current[j,i]
        # Avoid incorporating step edges and sharp wall transitions.
        if abs(delta) < 0.45:
            residual[j,i] = np.clip(delta,-0.16,0.19)
    cm = np.rint(gaussian_filter(residual, .73)*100).astype(int)
    assert not (cm[0].any() or cm[-1].any() or cm[:,0].any() or cm[:,-1].any())
    return dict(x=int(x.min()), z=int(z.min()), step=4, cols=x.shape[1], rows=x.shape[0], cm=cm.ravel().tolist())


if __name__ == "__main__":
    world = json.loads((root/"public/data/world.json").read_bytes())
    data = grade(world, surfaces(world))
    (root/"src/data/avenueGrade.json").write_text(json.dumps(data, separators=(",", ":"))+"\n")
