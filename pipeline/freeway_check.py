"""Compare the finished I-35 surfaces with the lidar they were built from.

    python pipeline/freeway_check.py --survey .cache/freeway.npy --plot profile.png

Asks the game's own functions (freeway-heights.mjs) for the ground and the
topmost deck under three million returns, then writes the median and the
90th-percentile error of each stretch
to docs/freeway-errors.csv.
"""

import argparse
import csv
import json
import subprocess
import tempfile
from pathlib import Path

import numpy as np

from freeway import place, root, station

STRETCHES = [
    ("Split decks, Dean Keeton to the landings", 170, 762),
    ("Landings to Martin Luther King", 762, 1060),
    ("Martin Luther King Boulevard", 1060, 1155),
    ("Martin Luther King to Fifteenth", 1155, 1520),
    ("Fifteenth Street", 1520, 1616),
    ("Braided ramps, Fifteenth to Twelfth", 1616, 1868),
    ("Twelfth to Eleventh", 1868, 2078),
    ("Eleventh to Eighth", 2078, 2358),
    ("Viaduct over Eighth, Seventh and Sixth", 2358, 2636),
    ("Fifth and Fourth Streets", 2636, 2856),
    ("Split lanes at Cesar Chavez", 2856, 3300),
    ("Cesar Chavez to Holly", 3300, 3550),
    ("Holly Street", 3550, 3616),
    ("Holly to the lake", 3616, 4138),
    ("Lady Bird Lake", 4138, 4484),
    ("Lake to Riverside", 4484, 4800),
]
ap = argparse.ArgumentParser()
ap.add_argument("--survey", required=True)
ap.add_argument("--plot")
ap.add_argument("--before", help="JSON terrain grid to draw as the old surface", default="public/data/world.json")
args = ap.parse_args()


def ask(xz):
    with tempfile.TemporaryDirectory() as t:
        a, b = Path(t) / "in", Path(t) / "out"
        np.asarray(xz, "<f4").tofile(a)
        subprocess.check_call(["node", "--import", "tsx", "pipeline/freeway-heights.mjs", str(a), str(b)], cwd=root)
        return np.fromfile(b, "<f4").reshape(-1, 3)


a = np.load(args.survey, mmap_mode="r")
a = np.asarray(a[np.sort(np.random.default_rng(1).choice(len(a), 3_000_000, False))])
a = a[np.isin(a[:, 3], [2, 13])]
h = ask(a[:, :2])
s, d = station(a[:, :2])
deck = a[:, 3] == 13
e = np.abs(np.where(deck, h[:, 1], h[:, 0]) - a[:, 2])
ok = np.isfinite(e)
t = json.loads((root / args.before).read_text())["terrain"]
grid = np.array(t["heights"], float).reshape(t["rows"], t["cols"])


def old(xz):
    u, v = (xz[:, 0] - t["x"]) / t["step"], (xz[:, 1] - t["z"]) / t["step"]
    i, j = np.floor(u).astype(int), np.floor(v).astype(int)
    u, v = u - i, v - j
    return (grid[j, i] * (1 - u) + grid[j, i + 1] * u) * (1 - v) + (grid[j + 1, i] * (1 - u) + grid[j + 1, i + 1] * u) * v


was = np.abs(old(a[:, :2]) - a[:, 2])
pave = np.isin(h[:, 2], [1, 2, 3]) & ~deck
rows = []
for name, p, q in [*STRETCHES, ("Whole corridor", 170, 4800)]:
    here = ok & (s >= p) & (s < q)
    row = [name, p, q]
    for m in (pave, deck, ~deck):
        k = here & m
        row += [int(k.sum()), *(np.percentile(e[k], [50, 90]).round(3) if k.sum() > 50 else ("", ""))]
    k = here & (pave | deck)
    row += list(np.percentile(was[k], [50, 90]).round(3))
    rows.append(row)
    print(row)
with open(root / "docs/freeway-errors.csv", "w", newline="") as f:
    w = csv.writer(f)
    w.writerow(
        "stretch,from_m,to_m,pavement_returns,pavement_median_m,pavement_p90_m,deck_returns,deck_median_m,deck_p90_m,"
        "ground_returns,ground_median_m,ground_p90_m,old_terrain_median_m,old_terrain_p90_m".split(",")
    )
    w.writerows(rows)

if args.plot:
    import matplotlib

    matplotlib.use("Agg")
    import matplotlib.pyplot as plt

    st = np.arange(2, 4800, 4.0)
    fig, axes = plt.subplots(4, 1, figsize=(19, 15), dpi=110)
    names = [
        (105, "Dean Keeton"), (554, "Manor"), (1108, "MLK"), (1568, "15th"), (1704, "ramps cross"), (1897, "12th"), (2061, "11th"),
        (2410, "8th"), (2500, "7th"), (2605, "6th"), (2816, "4th"), (3145, "Cesar Chavez"), (3585, "Holly"), (4310, "Lady Bird Lake"), (4634, "Riverside"),
    ]
    series = []
    for line in (-7.0, 21.0):
        # Medians of the returns in four-metre steps, two metres either side.
        near = np.abs(d - line) < 2
        xz = place(st, np.full(len(st), line))
        g = ask(xz)
        g[g[:, 1] <= -50] = np.nan
        low, high = np.full(len(st), np.nan), np.full(len(st), np.nan)
        for i, q in enumerate(st):
            m = near & (np.abs(s - q) < 2)
            for out, k in ((low, m & ~deck), (high, m & deck)):
                if k.sum() > 3:
                    out[i] = np.median(a[k, 2])
        series.append((g, low, high, old(xz)))
    for n, ax in enumerate(axes):
        half, line = n % 2, n // 2
        g, low, high, before = series[line]
        ax.plot(st, before, color="#c9c5bc", lw=5, solid_capstyle="butt", label="before: 10 m terrain grid")
        ax.plot(st, g[:, 1], color="#c2571a", lw=2, label="game: bridge deck")
        ax.plot(st, g[:, 0], color="#1f5f8b", lw=2, label="game: ground and lanes")
        ax.plot(st, high, ".", color="#111", ms=3, label="2017 lidar, median of returns")
        ax.plot(st, low, ".", color="#111", ms=3)
        ax.set_xlim(half * 2400, half * 2400 + 2400)
        y = np.concatenate([g[:, 1], low])[np.tile((st >= half * 2400) & (st < half * 2400 + 2400), 2)]
        lo, hi = np.nanmin(y) - 3, np.nanmax(y) + 6
        ax.set_ylim(lo, hi)
        for q, label in names:
            if half * 2400 <= q < half * 2400 + 2400:
                ax.axvline(q, color="#ddd", lw=0.8, zorder=0)
                ax.text(q, hi - 0.4, label, ha="center", va="top", fontsize=9, color="#444")
        for k in ("top", "right"):
            ax.spines[k].set_visible(False)
        ax.set_ylabel("m above lake")
        ax.set_title(f"{'7 m west of the axis (southbound lanes)' if not line else '21 m east of the axis (northbound edge, ramps, frontage road)'}, {half * 2400}–{half * 2400 + 2400} m", loc="left", fontsize=10)
    axes[0].legend(loc="lower left", fontsize=9, frameon=False, ncol=4)
    axes[-1].set_xlabel("metres south along I-35; heights drawn about 20 times larger than lengths")
    fig.tight_layout()
    fig.savefig(args.plot)
