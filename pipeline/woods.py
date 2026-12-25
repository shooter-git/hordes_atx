"""The canopy that the tree lists miss, and the trees that are no longer there.

    node bench/crowns.mjs
    python pipeline/woods.py --raw raw --data raw/real-austin [--fetch]

Holds every tree that the game draws against three surveys: crown heights from
the 2017 lidar, the City's canopy outlines of 2022 and the federal aerial of
August 2024 with its infrared band. A crown counts as standing when it was tall
in 2017 or mapped in 2022, and is still green in 2024.

Writes src/data/woods.json: `near`, crowns to plant inside the map's edge,
`far`, light ones for the country round it, and `gone`, mapped trees without a
leaf in 2022 or 2024. A crown's top is not its trunk: positions are good to a
couple of metres. Neither the pictures nor the outlines go into the game.
"""

import argparse
import json
import math
import re
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.spatial import cKDTree

root = Path(__file__).resolve().parents[1]
lake = 130.42039489746094
# One-metre cells over everything that can be seen from the city.
X0, Z0, W, H = -3300, -1800, 6000, 5100
agent = {"User-Agent": "open-data-reader"}
CANOPY = "https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/tree_canopy_2022/FeatureServer/0/query?"
AERIAL = "https://planetarycomputer.microsoft.com/api/data/v1/item/crop/{},{},{},{}/1000x1000.tif?collection=naip&item={}&assets=image&asset_bidx=image%7C1,2,3,4&return_mask=true"
# NAIP quarter quads flown on 21 and 22 August 2024: west, south, east, north.
QUADS = {
    "tx_m_3009742_se_14_060_20240822": (-97.815364, 30.247591, -97.747115, 30.31491),
    "tx_m_3009743_sw_14_060_20240821": (-97.752881, 30.247574, -97.684529, 30.314924),
    "tx_m_3009750_ne_14_060_20240822": (-97.815365, 30.18506, -97.747098, 30.252433),
    "tx_m_3009751_nw_14_060_20240821": (-97.752921, 30.185043, -97.684551, 30.252448),
}


def lonlat(x, z):
    return x / 96200 - 97.74, 30.2747 - z / 110980


def fetch(data):
    """Both public sources, a few requests at a time, kept in the raw folder."""
    (data / "naip24").mkdir(parents=True, exist_ok=True)
    jobs = {}
    for x in range(X0, X0 + W, 600):
        for z in range(Z0, Z0 + H, 600):
            (w, n), (e, s) = lonlat(x, z), lonlat(x + 600, z + 600)
            for name, q in QUADS.items():
                if w < q[2] and e > q[0] and s < q[3] and n > q[1]:
                    whole = w >= q[0] and e <= q[2] and s >= q[1] and n <= q[3]
                    if whole:
                        jobs[x, z] = [(name, (w, s, e, n))]
                    elif len(jobs.get((x, z), [])) != 1 or not jobs[x, z][0][1:]:
                        jobs.setdefault((x, z), []).append((name, (w, s, e, n)))

    def one(job):
        path, url = job
        if not path.exists():
            path.write_bytes(urlopen(Request(url, headers=agent), timeout=90).read())

    work = []
    for (x, z), rows in jobs.items():
        for name, b in rows:
            path = data / "naip24" / f"{x}_{z}_{name[8:15]}{name[16:18]}.tif"
            work.append((path, AERIAL.format(*(f"{v:.7f}" for v in b), name)))
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(one, work))
    out, box = [], [*lonlat(X0, Z0 + H), *lonlat(X0 + W, Z0)]
    while not (data / "canopy22.json").exists():
        ask = dict(where="1=1", geometry=",".join(map(str, box)), geometryType="esriGeometryEnvelope", inSR=4326, outSR=4326,
                   spatialRel="esriSpatialRelIntersects", outFields="OBJECTID", geometryPrecision=6, resultOffset=len(out),
                   resultRecordCount=2000, orderByFields="OBJECTID", f="json")
        got = json.loads(urlopen(Request(CANOPY + urlencode(ask), headers=agent), timeout=120).read())
        out += [f["geometry"]["rings"] for f in got["features"]]
        if not got.get("exceededTransferLimit"):
            (data / "canopy22.json").write_text(json.dumps(out))
        time.sleep(0.5)


def tile(path):
    """Highest leaf and lowest ground of one lidar tile."""
    import laspy
    from pyproj import Transformer

    top, soil = np.full((H, W), -99, np.float32), np.full((H, W), 999, np.float32)
    with laspy.open(path) as reader:
        crs = reader.header.parse_crs()
        geo = Transformer.from_crs(crs.sub_crs_list[0] if crs.is_compound else crs, 6318, always_xy=True)
        for p in reader.chunk_iterator(2_000_000):
            code = np.asarray(p.classification)
            use = (np.asarray(p.withheld) == 0) & np.isin(code, (2, 3, 4, 5))
            lon, lat = geo.transform(np.asarray(p.x)[use], np.asarray(p.y)[use])
            i = np.floor((lon + 97.74) * 96200 - X0).astype(int)
            j = np.floor((30.2747 - lat) * 110980 - Z0).astype(int)
            ok = (i >= 0) & (j >= 0) & (i < W) & (j < H)
            i, j, leaf, y = i[ok], j[ok], code[use][ok] != 2, (np.asarray(p.z)[use][ok] - lake).astype(np.float32)
            np.maximum.at(top, (j[leaf], i[leaf]), y[leaf])
            np.minimum.at(soil, (j[~leaf], i[~leaf]), y[~leaf])
    return top, soil


def heights(raw, cache):
    if not cache.exists():
        top, soil = np.full((H, W), -99, np.float32), np.full((H, W), 999, np.float32)
        with ProcessPoolExecutor(4) as pool:
            for t, s in pool.map(tile, sorted(raw.glob("*.laz"))):
                np.maximum(top, t, out=top)
                np.minimum(soil, s, out=soil)
        near = nd.distance_transform_edt(soil > 900, return_distances=False, return_indices=True)
        high = top - nd.minimum_filter(soil[tuple(near)], 5)
        high[(high < 0) | (high > 30)] = 0
        np.save(cache, nd.grey_closing(high, 3).astype(np.float32))
    return np.load(cache)


def aerial(folder):
    """Greenness, -1 to 1, and brightness, 0 to 255, in August 2024."""
    import tifffile

    band = np.zeros((H, W, 4), np.uint8)
    seen = np.zeros((H, W), bool)
    for f in sorted(folder.glob("*.tif")):
        x, z = map(int, re.match(r"(-?\d+)_(-?\d+)_", f.name).groups())
        a = tifffile.imread(f)
        a = a.transpose(1, 2, 0) if a.shape[0] < 8 else a
        part = np.stack([np.asarray(Image.fromarray(a[..., k]).resize((600, 600), Image.BOX)) for k in range(4)], -1)
        mask = np.asarray(Image.fromarray((a[..., 4] > 0).astype(np.uint8)).resize((600, 600), Image.NEAREST)) > 0
        here = np.s_[z - Z0 : z - Z0 + 600, x - X0 : x - X0 + 600]
        room = band[here].shape
        new = mask[: room[0], : room[1]] & ~seen[here]
        band[here][new] = part[: room[0], : room[1]][new]
        seen[here] |= new
    red, infra = band[..., 0].astype(float), band[..., 3].astype(float)
    return (infra - red) / np.maximum(infra + red, 1), band[..., :3].mean(-1)


def draw(shapes, width=0):
    """A mask of polygons, or of lines so many metres wide."""
    im = Image.new("1", (W, H))
    pen = ImageDraw.Draw(im)
    for ring, w in shapes:
        pts = [(x - X0, z - Z0) for x, z in ring]
        pen.line(pts, fill=1, width=max(1, round(w))) if w else pen.polygon(pts, fill=1)
    return np.asarray(im)


def outlines(path):
    im = Image.new("1", (W, H))
    pen = ImageDraw.Draw(im)
    for rings in json.loads(path.read_text()):
        rows = []
        for ring in rings:
            p = np.array(ring)
            p = np.c_[(p[:, 0] + 97.74) * 96200 - X0, (30.2747 - p[:, 1]) * 110980 - Z0]
            rows.append((0.5 * np.sum(p[:-1, 0] * p[1:, 1] - p[1:, 0] * p[:-1, 1]), p))
        for size, p in sorted(rows, key=lambda r: -abs(r[0])):
            # Rings run clockwise on a map, holes the other way round.
            pen.polygon([tuple(q) for q in p], fill=int(size > 0))
    return np.asarray(im)


def crowns(high, live, blur, apart):
    """Tops, height and radius of the crowns in a canopy."""
    smooth = np.where(live, nd.gaussian_filter(np.where(live, high, 0), blur), 0)
    top = (smooth == nd.maximum_filter(smooth, apart)) & (smooth > 2)
    marks, n = nd.label(top)
    spots = np.array(nd.center_of_mass(top, marks, range(1, n + 1)))
    j, i = np.nonzero(live)
    away, owner = cKDTree(spots).query(np.c_[j, i], distance_upper_bound=1.4 * apart)
    ok = np.isfinite(away)
    area = np.bincount(owner[ok], minlength=n)
    a, b = spots.astype(int).T
    reach = nd.maximum_filter(high * live, 5)[a, b]
    return spots, reach, area, owner[ok], (j[ok], i[ok])


def share(mask, owner, at, area):
    return np.bincount(owner, weights=mask[at].astype(float), minlength=len(area)) / np.maximum(area, 1)


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", type=Path, required=True)
    ap.add_argument("--data", type=Path, required=True)
    ap.add_argument("--fetch", action="store_true")
    args = ap.parse_args()
    if args.fetch:
        fetch(args.data)
    world = json.loads((root / "public/data/world.json").read_text())
    drawn = json.loads((root / ".cache/crowns.json").read_text())
    high = heights(args.raw, root / ".cache/canopy-heights.npy")
    green, light = aerial(args.data / "naip24")
    green = nd.uniform_filter(green, 3)
    mapped = outlines(args.data / "canopy22.json")
    solid = draw([(b["p"], 0) for b in world["buildings"]])
    lanes = draw([(r["p"], r["w"] + 1) for r in world["roads"] if not r.get("foot") and len(r["p"]) > 1])
    paths = draw([(r["p"], r["w"] + 0.6) for r in world["roads"] + world["sidewalks"] if len(r["p"]) > 1])
    water = draw([(world["water"][0], 0)])
    inside = draw([(world["boundary"], 0)])
    beyond = nd.distance_transform_edt(~inside)
    tall = high > 3
    live = (green > 0.1) & ((mapped & tall) | (nd.binary_opening(mapped) & ~solid) | (nd.binary_opening(tall) & ~solid & (green > 0.18)))
    # What has grown since the flight has a crown but no height. Give it one by its width.
    young = live & ~tall
    guess = np.clip(2.5 + 1.6 * nd.maximum_filter(nd.distance_transform_edt(live), 7), 3.2, 9)
    size = np.where(young, guess, high)

    here = np.array([r[:4] for r in drawn])
    trunks = cKDTree(here[:, :2])
    # Leaves reach about a third past the spread that a tree is listed with.
    game = Image.new("1", (W, H))
    pen = ImageDraw.Draw(game)
    for x, z, _, r in here:
        r = 1.35 * (r or 3)
        pen.ellipse([x - r - X0, z - r - Z0, x + r - X0, z + r - Z0], fill=1)
    game = np.asarray(game)

    shut = nd.binary_dilation(solid, iterations=1) | lanes | paths | water
    free = nd.distance_transform_edt(shut, return_distances=True, return_indices=True)

    def plant(blur, apart, zone, gap):
        spots, reach, area, owner, at = crowns(size, live & zone, blur, apart)
        bare = share(~game, owner, at, area)
        fresh = share(young, owner, at, area)
        sure = share(mapped, owner, at, area)
        leaf = share(green, owner, at, area)
        rows, taken = [], {}
        for k in np.argsort(-area):
            r = math.sqrt(area[k] / math.pi)
            if area[k] < 9 or bare[k] < 0.5:
                continue
            if fresh[k] > 0.5 and (area[k] < 22 or sure[k] < 0.6 or leaf[k] < 0.2):
                continue
            j, i = spots[k].astype(int)
            if shut[j, i]:
                if free[0][j, i] > 3.2:
                    continue
                j, i = free[1][:, j, i]
            x, z = X0 + i + 0.5, Z0 + j + 0.5
            if trunks.query((x, z))[0] < max(gap, 0.5 * r):
                continue
            cell = i // 16, j // 16
            close = (q for a in (-1, 0, 1) for b in (-1, 0, 1) for q in taken.get((cell[0] + a, cell[1] + b), ()))
            if any((x - q[0]) ** 2 + (z - q[1]) ** 2 < max(gap, 0.5 * r) ** 2 for q in close):
                continue
            taken.setdefault(cell, []).append((x, z))
            rows.append((x, z, float(np.clip(reach[k], 3, 28)), min(r, 9.5) / 1.35, beyond[j, i]))
        return rows

    near = [r for r in plant(1.6, 7, beyond < 80, 3.6) if r[4] < 20]
    # Beyond the edge one stands for more and more, the farther the more.
    sheet = np.zeros((H, W), bool)
    sheet[30 : 5090, 830 : 5780] = True
    far = []
    for a, b, blur, apart in ((20, 220, 1.6, 9), (220, 700, 2.6, 13), (700, 9999, 4, 19)):
        zone = (beyond >= a - 25) & (beyond < b + 25) & sheet
        far += [r for r in plant(blur, apart, zone, 4.5) if a <= r[4] < b]

    i, j = (here[:, 0] - X0).astype(int), (here[:, 1] - Z0).astype(int)
    leafy = nd.maximum_filter(live | mapped, 9)
    greener = nd.maximum_filter(green, 7)
    lit = nd.uniform_filter(light, 5)
    gone = []
    for k, row in enumerate(drawn):
        a, b = j[k], i[k]
        if row[4] not in ("city", "uptown", "south", "row") or not inside[a, b]:
            continue
        # The infrared says little in the shade of a tower.
        if not leafy[a, b] and greener[a, b] < 0.08 and lit[a, b] > 75:
            gone.append((row[0], row[1], row[4]))
    print("near", len(near), "far", len(far), "gone", len(gone), {k: sum(g[2] == k for g in gone) for k in ("city", "uptown", "south", "row")})
    np.save(root / ".cache/woods-near.npy", np.array(near))
    np.save(root / ".cache/woods-far.npy", np.array(far))
    np.save(root / ".cache/woods-gone.npy", np.array([[g[0], g[1], 5, 2] for g in gone]))

    # Blocks of 64 m, in rows: how many trees, then a quarter of a metre a step
    # inside the block, height in quarters of a metre and spread in tenths.
    def pack(rows, sized=True):
        blocks = {}
        for x, z, *more in rows:
            i, j = math.floor((x - X0) / 64), math.floor((z - Z0) / 64)
            cell = [int((x - X0 - 64 * i) * 4), int((z - Z0 - 64 * j) * 4)]
            blocks.setdefault(j * 100 + i, []).append(cell + ([round(more[0] * 4), round(more[1] * 10)] if sized else []))
        flat, last = [], 0
        for key in sorted(blocks):
            flat += [key - last, len(blocks[key])]
            last = key
            for cell in sorted(blocks[key]):
                flat += cell
        return flat

    out = {"gone": [n for x, z, _ in sorted(gone) for n in (round(x * 10), round(z * 10))], "near": pack(near), "far": pack(far)}
    path = root / "src/data/woods.json"
    path.write_text(json.dumps(out, separators=(",", ":")) + "\n")
    import zlib

    print(path.stat().st_size, "bytes,", len(zlib.compress(path.read_bytes(), 9)), "packed")


if __name__ == "__main__":
    main()
