"""Cut the beds of Austin's creeks into the ten metre ground.

    node bench/creek-ground.mjs
    python pipeline/creek_beds.py --raw raw --data raw/real-austin [--fetch]

The elevation raster has a post every ten metres, so Shoal Creek, Waller Creek
and West Bouldin Creek lay on the grass as flat ribbons. Two surveys show the
beds: the 2017 USGS flight, a return every half metre, and the City's two foot
contours of March 2021. The finer flight is used where the two agree and the
newer contours where the ground has changed since.

Writes src/data/creekBeds.json: for every ten metre square along a creek how
far its 25 posts lie below the ground that the game has there, and the water's
course with its level and width.
"""

import argparse
import json
import math
import time
from concurrent.futures import ProcessPoolExecutor, ThreadPoolExecutor
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
from scipy.interpolate import LinearNDInterpolator
from scipy.spatial import cKDTree

root = Path(__file__).resolve().parents[1]
lake = 130.42039489746094
foot = 1200 / 3937
X0, Z0, W, H = -2000, -1800, 2900, 4100
# Of the game's lake, and a little over.
LAKE = 0.08
# How far the survey goes to each side of a street on an embankment.
BANK = 44
agent = {"User-Agent": "open-data-reader"}
CONTOURS = "https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/ELEVATION_contours_2021/FeatureServer/0/query"
# West Bouldin Creek, which the first map left out: © OpenStreetMap contributors.
BOULDIN = "https://api.openstreetmap.org/api/0.6/way/38476026/full.json"


def there(lon, lat):
    return (lon + 97.74) * 96200, (30.2747 - lat) * 110980


def back(x, z):
    return x / 96200 - 97.74, 30.2747 - z / 110980


def ask(url):
    return json.loads(urlopen(Request(url, headers=agent), timeout=120).read())


def fetch(data, lines):
    path = data / "west-bouldin.json"
    if not path.exists():
        path.write_text(json.dumps(ask(BOULDIN)))
    folder = data / "contours21"
    folder.mkdir(exist_ok=True)
    squares = {(math.floor(x / 200), math.floor(z / 200)) for c in lines for a, b in zip(c, c[1:])
               for t in np.linspace(0, 1, 9) for x, z in [(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)]}
    squares = {(i + a, j + b) for i, j in squares for a in (-1, 0, 1) for b in (-1, 0, 1)
               if any(abs(np.clip(p[0], 200 * (i + a), 200 * (i + a + 1)) - p[0]) + abs(np.clip(p[1], 200 * (j + b), 200 * (j + b + 1)) - p[1]) < 60 for c in lines for p in c) or (a, b) == (0, 0)}

    def one(at):
        out = folder / f"{at[0]}_{at[1]}.json"
        if out.exists():
            return
        (w, n), (e, s) = back(200 * at[0], 200 * at[1]), back(200 * at[0] + 200, 200 * at[1] + 200)
        got = ask(CONTOURS + "?" + urlencode(dict(where="1=1", geometry=f"{w},{s},{e},{n}", geometryType="esriGeometryEnvelope", inSR=4326,
                                                  outSR=4326, outFields="ELEVATION", geometryPrecision=6, f="json")))
        rows = []
        for f in got["features"]:
            for path in f["geometry"]["paths"]:
                p = np.array(path)
                x, z = there(p[:, 0], p[:, 1])
                ok = (x > 200 * at[0] - 5) & (x < 200 * at[0] + 205) & (z > 200 * at[1] - 5) & (z < 200 * at[1] + 205)
                rows += [[round(a, 1), round(b, 1), f["attributes"]["ELEVATION"]] for a, b in zip(x[ok], z[ok])]
        out.write_text(json.dumps(rows))
        time.sleep(0.3)

    with ThreadPoolExecutor(2) as pool:
        list(pool.map(one, sorted(squares)))


def tile(path):
    """Lowest ground and highest deck of one tile of the 2017 flight."""
    import laspy
    from pyproj import Transformer

    low, deck = np.full((H, W), 999, np.float32), np.full((H, W), -99, np.float32)
    with laspy.open(path) as reader:
        crs = reader.header.parse_crs()
        geo = Transformer.from_crs(crs.sub_crs_list[0] if crs.is_compound else crs, 6318, always_xy=True)
        for p in reader.chunk_iterator(3_000_000):
            code = np.asarray(p.classification)
            use = (np.asarray(p.withheld) == 0) & np.isin(code, (2, 9, 13))
            lon, lat = geo.transform(np.asarray(p.x)[use], np.asarray(p.y)[use])
            x, z = there(lon, lat)
            i, j = np.floor(x - X0).astype(int), np.floor(z - Z0).astype(int)
            ok = (i >= 0) & (j >= 0) & (i < W) & (j < H)
            y, over = (np.asarray(p.z)[use] - lake).astype(np.float32), code[use] == 13
            a, b = ok & ~over, ok & over
            np.minimum.at(low, (j[a], i[a]), y[a])
            np.maximum.at(deck, (j[b], i[b]), y[b])
    return low, deck


def flight(raw, cache):
    if not cache.exists():
        low, deck = np.full((H, W), 999, np.float32), np.full((H, W), -99, np.float32)
        with ProcessPoolExecutor(3) as pool:
            for a, b in pool.map(tile, sorted(raw.glob("*.laz"))):
                np.minimum(low, a, out=low)
                np.maximum(deck, b, out=deck)
        np.savez_compressed(cache, low=low, deck=deck)
    got = np.load(cache)
    return got["low"], got["deck"]


def fill(y, holes, near, rounds=400):
    """Close the holes under bridges and bushes from their rims."""
    at = nd.distance_transform_edt(holes, return_distances=False, return_indices=True)
    y = y[tuple(at)].astype(float)
    work = holes & near
    for _ in range(rounds):
        y[work] = nd.uniform_filter(y, 3)[work]
    return y


def contours(folder, near):
    """The ground of March 2021 on the same one metre cells."""
    out = np.full((H, W), np.nan)
    for f in sorted(folder.glob("*.json")):
        i, j = map(int, f.stem.split("_"))
        rows = [q for a in (-1, 0, 1) for b in (-1, 0, 1) if (g := folder / f"{i + a}_{j + b}.json").exists() for q in json.loads(g.read_text())
                if 200 * i - 40 < q[0] < 200 * i + 240 and 200 * j - 40 < q[1] < 200 * j + 240]
        p = np.array(rows, float)
        if len(p) < 9:
            continue
        # One point to a metre is plenty.
        _, one = np.unique(np.round(p[:, :2]), axis=0, return_index=True)
        p = p[one]
        x0, z0 = 200 * i - X0, 200 * j - Z0
        a, b, c, d = max(0, x0), min(W, x0 + 200), max(0, z0), min(H, z0 + 200)
        if a >= b or c >= d or not near[c:d, a:b].any():
            continue
        zz, xx = np.nonzero(near[c:d, a:b])
        get = LinearNDInterpolator(p[:, :2], p[:, 2] * foot - lake)
        out[c + zz, a + xx] = get(X0 + a + xx + 0.5, Z0 + c + zz + 0.5)
    return out


def chains(lines):
    """The mapped pieces of each creek, joined end to end."""
    left = [[tuple(p) for p in c] for c in lines]
    out = []
    while left:
        c = left.pop()
        grew = True
        while grew:
            grew = False
            for k, d in enumerate(left):
                if math.dist(c[-1], d[0]) < 1.5:
                    c, grew = c + d[1:], True
                elif math.dist(d[-1], c[0]) < 1.5:
                    c, grew = d + c[1:], True
                else:
                    continue
                left.pop(k)
                break
        out.append(c)
    return out


def stations(c, step=2.5):
    p = np.array(c, float)
    s = np.r_[0, np.cumsum(np.hypot(*np.diff(p, axis=0).T))]
    n = max(2, int(s[-1] / step) + 1)
    at = np.linspace(0, s[-1], n)
    q = np.c_[np.interp(at, s, p[:, 0]), np.interp(at, s, p[:, 1])]
    q = nd.gaussian_filter1d(q, 1.5, axis=0, mode="nearest")
    d = np.gradient(q, axis=0)
    return q, d / np.maximum(np.hypot(*d.T), 1e-9)[:, None]


def read(y, x, z):
    return nd.map_coordinates(y, [np.asarray(z) - Z0 - 0.5, np.asarray(x) - X0 - 0.5], order=1, mode="nearest")


def course(c, y):
    """Where the bed really runs: the lowest way down that doesn't jump about."""
    q, u = stations(c)
    off = np.arange(-13, 13.1, 0.5)
    x, z = q[:, :1] - u[:, 1:] * off, q[:, 1:] + u[:, :1] * off
    h = read(y, x, z)
    cost = h - h.min(1, keepdims=True) + 0.004 * np.abs(off)
    best, come = cost[0].copy(), []
    move = 0.6 * np.abs(off[:, None] - off[None]) ** 1.5
    for row in cost[1:]:
        total = best[:, None] + move
        come.append(total.argmin(0))
        best = total.min(0) + row
    k = [int(best.argmin())]
    for row in come[::-1]:
        k.append(int(row[k[-1]]))
    k = np.array(k[::-1])
    d = nd.gaussian_filter1d(off[k], 1.5, mode="nearest")
    return q + np.c_[-u[:, 1], u[:, 0]] * d[:, None]


def falling(level):
    """The level that never rises downstream and is closest to what was measured."""
    blocks = []
    for v in level:
        blocks.append([v, 1])
        while len(blocks) > 1 and blocks[-2][0] < blocks[-1][0]:
            v2, n2 = blocks.pop()
            v1, n1 = blocks.pop()
            blocks.append([(v1 * n1 + v2 * n2) / (n1 + n2), n1 + n2])
    return np.concatenate([[v] * n for v, n in blocks])


def through(y, lines, hidden):
    """Carry the bed on under each deck, from the ground above it to the ground below."""
    off = np.arange(-18, 18.1, 0.5)
    for c in lines:
        q = course(c, y)
        u = np.gradient(q, axis=0)
        u /= np.maximum(np.hypot(*u.T), 1e-9)[:, None]
        x, z = q[:, :1] - u[:, 1:] * off, q[:, 1:] + u[:, :1] * off
        h, shut = read(y, x, z), read(hidden.astype(float), x, z) > 0.05
        s = np.arange(len(q))
        for k in range(len(off)):
            open_ = ~shut[:, k]
            if open_.sum() > 1:
                h[:, k] = np.interp(s, s[open_], h[open_, k])
        h = nd.gaussian_filter(h, 1)
        b, a = np.nonzero(hidden)
        p = np.c_[a + X0 + 0.5, b + Z0 + 0.5]
        away, i = cKDTree(q).query(p, distance_upper_bound=17)
        ok = np.isfinite(away)
        p, i, a, b = p[ok], i[ok], a[ok], b[ok]
        d = (p[:, 1] - q[i, 1]) * u[i, 0] - (p[:, 0] - q[i, 0]) * u[i, 1]
        along = ((p - q[i]) * u[i]).sum(1) / 2.5
        new = nd.map_coordinates(h, [np.clip(i + along, 0, len(q) - 1), (d + 18) / 0.5], order=1, mode="nearest")
        y[b, a] = new
    return y


def banks(y, q, level):
    """How far the water reaches to the left and right of its course."""
    u = np.gradient(q, axis=0)
    u /= np.maximum(np.hypot(*u.T), 1e-9)[:, None]
    off = np.arange(0, 9.1, 0.5)
    sides = []
    for s in (-1, 1):
        h = read(y, q[:, :1] - s * u[:, 1:] * off, q[:, 1:] + s * u[:, :1] * off)
        dry = h > level[:, None]
        sides.append(np.where(dry.any(1), off[dry.argmax(1)], 9))
    return np.clip(nd.gaussian_filter1d(np.array(sides, float), 3, axis=1, mode="nearest"), 1.1, 9)


def across(q, x, z):
    """How far to the right of a course each place is, and beside which station."""
    u = np.gradient(q, axis=0)
    u /= np.maximum(np.hypot(*u.T), 1e-9)[:, None]
    far, i = cKDTree(q).query(np.c_[x.ravel(), z.ravel()], distance_upper_bound=14)
    ok = np.isfinite(far)
    i = np.where(ok, i, 0)
    d = (z.ravel() - q[i, 1]) * u[i, 0] - (x.ravel() - q[i, 0]) * u[i, 1]
    return np.where(ok, d, np.nan).reshape(x.shape), i.reshape(x.shape)


def beside(lines):
    """Metres from the nearest of some lines."""
    im = Image.new("1", (W, H))
    pen = ImageDraw.Draw(im)
    for c in lines:
        pen.line([(x - X0, z - Z0) for x, z in c], fill=1)
    return nd.distance_transform_edt(~np.asarray(im))


def surface(raw, data, lines, banks):
    """The ground along the creeks as the two surveys have it, and where decks stood."""
    creek = beside(lines)
    near = (creek < 40) | (beside(banks) < 60)
    low, deck = flight(raw, root / ".cache/creek-flight.npz")
    # Along the banks of a viaduct nothing has changed, and the contours have
    # no line where its deck begins.
    late = (creek < 40) & ((creek < 20) | (beside(banks) >= 60))
    new = contours(data / "contours21", late)
    holes = low > 900
    old = fill(low, holes, near)
    new = np.where(np.isfinite(new), new, old)
    apart = nd.gaussian_filter(np.where(near & ~holes, new - old, 0), 1)
    changed = nd.binary_opening(np.abs(apart) > 0.8, iterations=2)
    label, n = nd.label(nd.binary_dilation(changed, iterations=2))
    area = nd.sum(changed, label, range(n + 1))
    changed = nd.binary_dilation(changed & (area[label] > 120), iterations=3)
    mix = nd.gaussian_filter(changed.astype(float), 1.5)
    ground = old + (new - old) * mix
    # Neither flight saw under a bridge. The deeper guess is the better one there.
    wide = nd.binary_opening(holes, iterations=3) & near
    return np.where(wide & (deck < -90), np.minimum(ground, new), ground), near


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--raw", type=Path, required=True)
    ap.add_argument("--data", type=Path, required=True)
    ap.add_argument("--fetch", action="store_true")
    args = ap.parse_args()
    game = json.loads((root / ".cache/creek-ground.json").read_text())
    if args.fetch:
        fetch(args.data, game["lines"])
    kept = root / ".cache/creek-surface.npz"
    if args.fetch or not kept.exists():
        y, near = surface(args.raw, args.data, game["lines"], game["banks"])
        np.savez_compressed(kept, y=y.astype("f4"))
    y = np.load(kept)["y"].astype(float)
    lines = chains(game["lines"])
    got = np.load(root / ".cache/creek-flight.npz")
    hidden = nd.binary_dilation(nd.binary_closing(got["deck"] > -90, iterations=2) | nd.binary_opening(got["low"] > 900, iterations=2), iterations=2)
    y = through(y, lines, hidden)
    y = nd.uniform_filter(y, 3)

    # The game's own ground on posts of two and a half metres.
    cols, rows = int(W / 2.5) + 1, int(H / 2.5) + 1
    have, kind = np.full((rows, cols), np.nan), np.zeros((rows, cols), int)
    for p, q, soil, k in game["rows"]:
        a, b = int(4 * (p - X0 / 10)), int(4 * (q - Z0 / 10))
        if a < 0 or b < 0 or a + 5 > cols or b + 5 > rows:
            continue
        have[b : b + 5, a : a + 5] = np.array(soil).reshape(5, 5)
        kind[b : b + 5, a : a + 5] = np.array(k).reshape(5, 5)
    px, pz = np.meshgrid(X0 + 2.5 * np.arange(cols), Z0 + 2.5 * np.arange(rows))
    real = read(y, px, pz)

    water, middle = [], np.ones((H, W), bool)
    for c in lines:
        q = course(c, y)
        inside = (q[:, 0] > X0 + 5) & (q[:, 0] < X0 + W - 5) & (q[:, 1] > Z0 + 5) & (q[:, 1] < Z0 + H - 5)
        q = q[inside]
        if len(q) < 4:
            continue
        for x, z in q:
            middle[int(z - Z0), int(x - X0)] = False
        bed = nd.minimum_filter1d(read(y, *q.T), 5)
        if bed[:8].mean() < bed[-8:].mean():
            q, bed = q[::-1], bed[::-1]
        level = falling(nd.gaussian_filter1d(bed, 3, mode="nearest")) + 0.16
        # The last stretch is the lake's own backwater.
        level = np.where(level < 0.65, LAKE, level)
        water.append((q, level, banks(y, q, level)))
    away = read(nd.distance_transform_edt(middle), px, pz)

    # Under the water the bed lies clear of it from bank to bank, so that the
    # water's edge is a line of its own and not the raster's.
    for q, level, sides in water:
        off, i = across(q, px, pz)
        wet = np.isfinite(off) & (off > -sides[0][i] - 1.1) & (off < sides[1][i] + 1.1)
        real = np.where(wet, np.minimum(real, level[i] - 0.2), real)

    # Streets on the ground, walls, the lake and finer sheets stay as they are.
    # The land eases off to them, within a post of a street.
    under = (kind & 2) > 0
    lane = ((kind & 1) > 0) & ~under
    firm = ((kind & 4) > 0) & ~under | ((kind & 24) > 0)
    far = lambda m: nd.distance_transform_edt(~m) * 2.5
    ease = np.clip((26 - away) / 12, 0, 1) * np.clip(far(lane) / 2.5, 0, 1) * np.clip(far(firm) / 5, 0, 1)
    # Neither flight saw how the ground falls away under a viaduct's ends: what
    # they have there was drawn from the abutment to the first ground beyond.
    for v in json.loads((root / "src/data/viaduct.json").read_text()):
        s = (px - v["o"][0]) * v["u"][0] + (pz - v["o"][1]) * v["u"][1]
        d = (px - v["o"][0]) * v["u"][1] - (pz - v["o"][1]) * v["u"][0]
        top = np.interp(s, np.linspace(*v["span"], len(v["y"][1])), v["y"][1])
        a, b = s - v["open"][0], v["open"][2] - s
        roofed = (a > 0) & (b > 0) & (abs(d) < v["edge"][1] + 1.3)
        inside = np.minimum(a, b)
        # It lies as it does in the open on either side, eleven metres out.
        t = np.clip((d + 11) / 22, 0, 1)
        left, right = (read(y, v["o"][0] + s * v["u"][0] + e * v["u"][1], v["o"][1] + s * v["u"][1] - e * v["u"][0]) for e in (-11, 11))
        flat = np.minimum(left * (1 - t) + right * t, top - 1.9 - 0.2 * inside)
        k = np.clip((26 - inside) / 6, 0, 1) * roofed
        real = real * (1 - k) + flat * k
    # The banks of earth up to a viaduct, with all that runs on and beside them.
    # They end where the ground was right already.
    bank = np.clip((BANK - read(beside(game["banks"]), px, pz)) / 12, 0, 1) * np.clip(far(firm) / 5, 0, 1)
    ease = np.maximum(ease, bank)
    cut = np.clip(np.nan_to_num((real - have) * ease), -8, np.where(bank > 0, 9, 1.2))
    # Waterloo Park has a plan of its own, later than both surveys.
    cut = np.where((px > 330) & (px < 456) & (pz > -62) & (pz < 172), np.minimum(cut, 0), cut)
    # Nothing rises into a deck or through the fill of a raised street.
    cut = np.where(nd.binary_dilation(under), np.minimum(cut, 0), cut)
    cut[np.abs(cut) < np.where((kind & 32) > 0, 0.4, 0.08)] = 0
    cut[~np.isfinite(have)] = 0
    # A stream narrower than the posts still needs a way through: whichever posts
    # hold the ground above its water go down.
    still = (far(lane) > 1) & (far(firm) > 1) & np.isfinite(have)
    for _ in range(3):
        for q, level, sides in water:
            for k in range(1, len(q)):
                for t in (0, 0.25, 0.5, 0.75):
                    x, z = q[k - 1, :2] * (1 - t) + q[k, :2] * t
                    u, v = (q[k, :2] - q[k - 1, :2]) / (np.hypot(*(q[k, :2] - q[k - 1, :2])) or 1)
                    y = level[k - 1] * (1 - t) + level[k] * t - 0.1
                    for d in (-0.8 * sides[0][k], -0.4 * sides[0][k], 0, 0.4 * sides[1][k], 0.8 * sides[1][k]):
                        e, f = (x - d * v - X0) / 2.5, (z + d * u - Z0) / 2.5
                        a, b = int(e), int(f)
                        e, f = e - a, f - b
                        hold = [(b, a, (1 - e) * (1 - f)), (b, a + 1, e * (1 - f)), (b + 1, a, (1 - e) * f), (b + 1, a + 1, e * f)]
                        if not all(np.isfinite(have[j, i]) for j, i, _ in hold):
                            continue
                        over = sum(w * (have[j, i] + cut[j, i]) for j, i, w in hold) - y
                        if over > 0:
                            for j, i, w in hold:
                                if w > 0.1 and still[j, i]:
                                    cut[j, i] = max(-8, min(cut[j, i], y - have[j, i]))
    np.savez(root / ".cache/creek-cut.npz", cut=cut, have=have, real=real, kind=kind, away=away)

    # Squares that have a post to move, and no seam at the rim: a post counts
    # only when all the squares round it are in.
    squares = np.zeros(((rows - 1) // 4, (cols - 1) // 4), bool)
    for j, i in zip(*np.nonzero(cut)):
        for b in {j // 4, (j - 1) // 4}:
            for a in {i // 4, (i - 1) // 4}:
                if 0 <= b < squares.shape[0] and 0 <= a < squares.shape[1]:
                    squares[b, a] = True
    keys, posts = [], []
    for b, a in zip(*np.nonzero(squares)):
        keys.append(int(b) * 1000 + int(a))
        posts += [round(v / 0.05) for v in cut[4 * b : 4 * b + 4, 4 * a : 4 * a + 4].ravel()]
    out = dict(cells=[k - (keys[n - 1] if n else 0) for n, k in enumerate(keys)], cuts=posts, water=[])
    for q, level, sides in water:
        flat = []
        for k in range(0, len(q), 2):
            flat += [round(q[k, 0], 1), round(q[k, 1], 1), round(level[k], 2), round(sides[0][k], 1), round(sides[1][k], 1)]
        out["water"].append([float(v) for v in flat])
    path = root / "src/data/creekBeds.json"
    path.write_text(json.dumps(out, separators=(",", ":")).replace("-0.0,", "0.0,") + "\n")
    import zlib

    deep = cut[cut < 0]
    print(len(keys), "squares,", len(water), "courses,", path.stat().st_size, "bytes,", len(zlib.compress(path.read_bytes(), 9)), "packed")
    print("cut: median", round(float(np.median(deep)), 2), "deepest tenth", round(float(np.percentile(deep, 10)), 2), "raised", int((cut > 0).sum()), "of", int((cut != 0).sum()))


if __name__ == "__main__":
    main()
