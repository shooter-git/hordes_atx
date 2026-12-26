"""Level the streets that sink where they cross Waller and Shoal Creek.

The elevation raster has no bridges, so a street over a creek ran down into the
bed and up again. The 2017 USGS flight marks bridge decks as a class of their
own. This fits each deck's edges, its slanted ends and its height, follows the
street on both sides until it meets the game's ground, and writes
src/data/creekStreets.json.

  npx tsx bench/creek-axes.ts > .cache/creek-axes.json
  python pipeline/creek_streets.py [folder with the .laz tiles]
"""

import json
import re
import sys
from pathlib import Path

import laspy
import numpy as np
from pyproj import Transformer
from scipy.sparse.csgraph import connected_components
from scipy.spatial import cKDTree

from city_scan import lake, root

GROUND, WATER, DECK, ARCH = 2, 9, 13, 14
REACH = 76
# Fifteenth Street stands on tall piers over Lamar and the creek, a piece of its
# own. East Second is mapped across the creek where there is no bridge.
APART = {"W 15TH ST", "E 2ND ST"}
STEP = 4
# The trail's bridge beside Fourth Street is drawn by src/creekSpans.ts.
KEPT = {"E 4TH ST": (-9.0, 5.9)}
# What the City's aerial of early 2025 shows otherwise than the flight of 2017.
# Fourth Street's bridge was widened to the north for the new railway station, and
# its south rail stands clear of the south track.
# At Twenty-first the flight counts the headwall in, and at Red River the front
# of the hotel.
EDGES = {"E 4TH ST": (-9.0, 11.0), "E 21ST ST": (-9.5, None), "RED RIVER ST 951": (None, 12.4)}
ENDS = {"E 4TH ST": (-11.5, 0.5, 10.0, 0.3)}
# One narrow lane is left on its north side since the railway station opened: where
# its middle runs, and the side whose edge carries tracks and no footway.
LANES = {"E 4TH ST": dict(kerb=2.8, bend=[3.9, 4.1, 4.4, 4.6, 4.8, 5.0, 5.2, 5.5, 5.7, 5.9], bare=0)}
# Arches under a fill, which the flight files as culverts.
ARCHED = {"E 5TH ST", "E 6TH ST", "E 7TH ST", "BARTON SPRINGS RD"}
# No street leans more than this from its middle to its side.
LEAN = 0.05
# Shoal Creek Boulevard comes up to Twelfth beside the bridge. The street goes on
# level past it, and the boulevard gets a ramp of its own.
THROUGH = {"W 12TH ST": "SHOAL CREEK BLVD"}


def cut(folder, rows):
    """The flight's returns round every crossing, as x, z, metres above the lake, class."""
    out = [[] for _ in rows]
    for path in sorted(folder.glob("*.laz")):
        with laspy.open(path) as f:
            crs = f.header.parse_crs()
            crs = crs.sub_crs_list[0] if crs.is_compound else crs
            there = Transformer.from_crs(4326, crs, always_xy=True)
            back = Transformer.from_crs(crs, 4326, always_xy=True)
            lo, hi = f.header.mins, f.header.maxs
            boxes = []
            for n, r in enumerate(rows):
                x, z = r["o"]
                X, Y = there.transform(x / 96200 - 97.74, 30.2747 - z / 110980)
                if lo[0] - REACH < X < hi[0] + REACH and lo[1] - REACH < Y < hi[1] + REACH:
                    boxes.append((n, X, Y))
            if not boxes:
                continue
            for p in f.chunk_iterator(4_000_000):
                X, Y, c = np.asarray(p.x), np.asarray(p.y), np.asarray(p.classification)
                known = np.isin(c, (GROUND, WATER, DECK, ARCH)) & (np.asarray(p.withheld) == 0)
                for n, x, y in boxes:
                    k = known & (abs(X - x) < REACH) & (abs(Y - y) < REACH)
                    if k.any():
                        lon, lat = back.transform(X[k], Y[k])
                        out[n].append(np.c_[(np.array(lon) + 97.74) * 96200, (30.2747 - np.array(lat)) * 110980, np.asarray(p.z)[k] - lake, c[k]])
    return [np.concatenate(v) for v in out]


def own_deck(p, s, d, kind):
    """The returns of the deck this street runs on, out of all decks near it."""
    k = p[:, 3] == kind
    n, label = connected_components(cKDTree(p[k, :2]).sparse_distance_matrix(cKDTree(p[k, :2]), 1.1) > 0, directed=False)
    on = (abs(d[k]) < 4) & (abs(s[k]) < 14)
    out = np.zeros(len(p), bool)
    out[np.flatnonzero(k)[label == np.bincount(label[on], minlength=n).argmax()]] = True
    return out


def middle(r, where):
    """How far the street's middle, on this piece and the next, lies off the straight line."""
    o, u = np.array(r["o"]), np.array(r["u"])
    best = np.full(len(where), np.nan)
    for i, q in enumerate(ROADS):
        if q.get("name") != r["name"]:
            continue
        v = np.array(q["p"]) - o
        t = np.c_[v @ u, v @ [u[1], -u[0]]]
        t = t[np.argsort(t[:, 0])]
        off = np.interp(where, *t.T, left=np.nan, right=np.nan)
        off[~(abs(off) < (6 if i == r["road"] else 3))] = np.nan
        best = np.where(np.isnan(best) | (abs(off) < abs(best)), off, best)
    k = np.isfinite(best)
    return np.interp(where, where[k], best[k])


def ends(s, d):
    """Both ends of the deck as straight lines s = a + k d, by its extreme returns."""
    rows = []
    for lo in np.arange(np.percentile(d, 3), np.percentile(d, 97) - 1, 1.5):
        q = s[(d >= lo) & (d < lo + 1.5)]
        if len(q) > 12:
            rows.append((lo + 0.75, *np.percentile(q, [1.5, 98.5])))
    rows = np.array(rows)
    out = []
    for i in (1, 2):
        k, a = np.polyfit(rows[:, 0], rows[:, i], 1)
        off = abs(rows[:, i] - a - k * rows[:, 0])
        good = off < max(0.8, 1.5 * np.median(off))
        out += np.polyfit(rows[good, 0], rows[good, i], 1).tolist()[::-1]
    return out  # a, skew at a, b, skew at b


def fit(r, p):
    u = np.array(r["u"])
    q = p[:, :2] - r["o"]
    s, d = q @ u, q @ [u[1], -u[0]]
    deck = own_deck(p, s, d, ARCH if r["name"] in ARCHED else DECK)
    if r["name"] in KEPT:
        deck &= (d > KEPT[r["name"]][0]) & (d < KEPT[r["name"]][1])
    a, ka, b, kb = ends(s[deck], d[deck])
    left, right = np.percentile(d[deck], [1, 99])
    half = (r.get("measured") or r["w"]) / 2
    left, right = min(left, -half - 0.4), max(right, half + 0.4)
    fixed = EDGES.get(r["name"], EDGES.get(f"{r['name']} {r['road']}", (None, None)))
    a, ka, b, kb = ENDS.get(r["name"], (a, ka, b, kb))
    left, right = (left if fixed[0] is None else fixed[0]), (right if fixed[1] is None else fixed[1])
    solid = deck | (p[:, 3] == GROUND)
    S, D = np.array(r["s"], float), r["d"]
    bare = np.array(r["ground"])
    # The street stays this way until it bends or another one crosses.
    low, high = -72.0, 72.0
    through = THROUGH.get(r["name"])
    for at, w, other in r["meets"]:
        if other in (r["name"], through):
            continue
        if at < a - 1:
            low = max(low, at + w / 2 + 1)
        elif at > b + 1:
            high = min(high, at - w / 2 - 1)
    if r["name"] in ARCHED:
        # The raster has the street itself, up to half a metre off. Ease into it soon.
        low, high = max(low, a - 14), min(high, b + 14)
    near = sorted(r["row"])
    for t, off in near:
        if abs(off) > 4:
            if t < a - 2:
                low = max(low, t + 4)
            elif t > b + 2:
                high = min(high, t - 4)
    lines = [left + 1, 0, right - 1]
    ground = [[np.interp(t, D, row) for row in bare] for t in lines]
    at = np.arange(-70, 71, 2.0)

    def measured(line, wide):
        y = np.full(len(at), np.nan)
        for i, t in enumerate(at):
            k = solid & (abs(s - t) < 1.5) & (abs(d - line) < wide)
            if k.sum() > 4:
                y[i] = np.median(p[k, 2])
        k = np.isfinite(y)
        return np.interp(at, at[k], y[k])

    real = [measured(lines[0], 1.2), measured(0, 2.5), measured(lines[2], 1.2)]
    game = [np.interp(at, S, g) for g in ground]
    gap = real[1] - game[1]
    if r["name"] in ARCHED:
        # The raster sags at the sides of the dam first.
        gap = np.max([abs(a - b) for a, b in zip(real, game)], axis=0)
    wide = max(-left, right)

    def reach(way):
        # Clear of the deck's slanted end from kerb to kerb.
        t = a - 2 - abs(ka) * wide if way < 0 else b + 2 + abs(kb) * wide
        while (low + 2 < t if way < 0 else t < high - 2) and abs(np.interp(t, at, gap)) > 0.15:
            t += way
        return max(low, t) if way < 0 else min(high, t)

    start, stop = reach(-1), reach(1)
    n = max(4, round((stop - start) / STEP))
    where = np.linspace(start, stop, n + 1)
    # Wide enough for the lanes where the street bends a little.
    bend = middle(r, where)
    left, right = min(left, bend.min() - half - 0.4), max(right, bend.max() + half + 0.4)
    rows = []
    for y, g, side in zip(real, game, (left, 0, right)):
        Y, G = np.interp(where, at, y), np.interp(where, at, g)
        # Where the flight has no return right at the side it took the bank below.
        centre = np.interp(where, at, real[1])
        Y = np.clip(Y, centre - LEAN * abs(side), centre + LEAN * abs(side))
        # What the flight and the game's ground still differ by at either end is
        # spread over the last few metres.
        Y = Y + (G[0] - Y[0]) * np.clip(1 - (where - start) / 8, 0, 1) + (G[-1] - Y[-1]) * np.clip(1 - (stop - where) / 8, 0, 1)
        rows.append(np.maximum(Y, np.where((where > a) & (where < b), -99, G)).round(2).tolist())
    under = np.min(np.interp(np.linspace(a + 2, b - 2, 9), S, bare[:, 3]))
    crown = float(np.interp((a + b) / 2, where, rows[1]))
    print(f"{r['name']:28s} deck {a:6.1f} {b:6.1f} skew {ka:5.2f} {kb:5.2f} edges {left:6.1f} {right:5.1f} street {start:6.1f} {stop:6.1f}"
          f" left over {np.interp(start, at, gap):5.2f} {np.interp(stop, at, gap):5.2f} crown {crown:5.1f} over {under:5.1f}")
    # Where the street stands clear of the ground beside it, on each side.
    walls = []
    for line, edge in ((0, left), (2, right)):
        beside = np.interp(where, S, [np.interp(edge, D, row) for row in bare])
        k = np.flatnonzero(np.array(rows[line]) - beside > 0.8)
        walls.append([round(float(where[k[0]]) - 2, 1), round(float(where[k[-1]]) + 2, 1)] if len(k) else None)
    for at, w, other in r["meets"]:
        if other == through:
            r["ramps"] = (at, w, float(np.interp(at, where, rows[1])), left, right)
    return dict(
        name=r["name"], road=r["road"], o=[round(v, 1) for v in r["o"]], u=r["u"],
        open=[round(a, 1), round(ka, 2), round(b, 1), round(kb, 2)], edge=[round(left, 1), round(right, 1)],
        kerb=round(half, 1), span=[round(start, 1), round(stop, 1)], y=rows, walls=walls,
        clear=round(crown - float(under), 1), rails=[1, 1],
        **{**({"bend": bend.round(1).tolist()} if abs(bend).max() > 0.25 else {}), **{k: v for k, v in LANES.get(r["name"], {}).items() if k != "kerb"}},
    ) | {k: v for k, v in LANES.get(r["name"], {}).items() if k == "kerb"}


def ramps(r, side):
    """The street that meets this one, brought up to it on one side at 7 in 100."""
    at, w, y, left, right = r["ramps"]
    u, edge = np.array(r["u"]), right if side > 0 else left
    game = np.interp(edge + side * np.arange(0, 30, 2.0), r["d"], [np.interp(at, r["s"], c) for c in np.transpose(r["ground"])])
    long = min(28, 4 * np.ceil((y - game[0]) / 0.07 / 4))
    where = np.linspace(0, long, int(long / 4) + 1)
    row = np.maximum(np.interp(where, np.arange(0, 30, 2.0), game), y + (game[int(long / 2)] - y) * where / long).round(2).tolist()
    # Its own frame runs away from the street.
    o = np.array(r["o"]) + u * at + np.array([u[1], -u[0]]) * edge
    v = np.array([u[1], -u[0]]) * side
    half = w / 2 + 2.5
    return dict(name=THROUGH[r["name"]], road=-1, o=o.round(1).tolist(), u=v.round(5).tolist(), open=None,
                edge=[-half, half], kerb=w / 2, span=[0, long], y=[row] * 3, walls=[None, None], clear=0, rails=[0, 0])


ROADS = json.loads((root / "public/data/world.json").read_bytes())["roads"]

if __name__ == "__main__":
    folder = Path(sys.argv[1]) if len(sys.argv) > 1 else root / "raw"
    rows = [r for r in json.loads((root / ".cache/creek-axes.json").read_bytes()) if r["name"] not in APART]
    out = [fit(r, p) for r, p in zip(rows, cut(folder, rows))]
    # Both roadways of Fifteenth share one deck. Each keeps its own half.
    for r, other in ((a, b) for a in out for b in out if a is not b and a["name"] == b["name"] == "E 15TH ST"):
        # The halves overlap a little: they are not quite parallel.
        off = float(np.dot(np.subtract(other["o"], r["o"]), [r["u"][1], -r["u"][0]]))
        r["edge"][off > 0], r["rails"][off > 0] = round(off / 2 + (0.4 if off > 0 else -0.4), 1), 0
    out += [ramps(r, side) for r in rows if "ramps" in r for side in (-1, 1)]
    # Minus nought is nought.
    text = re.sub(r"-0\.0(?=[,\]])", "0.0", json.dumps(out, separators=(",", ":")))
    (root / "src/data/creekStreets.json").write_text(text + "\n")
    print(len(out), "streets")
