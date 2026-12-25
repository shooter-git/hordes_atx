"""Lays the lakebed under the first map's outer edge.

    python pipeline/lake_seam.py

pipeline/build.py asked which posts of its terrain are in the lake inside a
frame that ended on the outer columns, so the posts there stood 0.3 m above the
water. The park's sheet meets the western one, and an 80 m bar of land stuck
out into the lake. This puts the posts on the bed, and gives the park's sheet
what its own seam would have taken from them (see The seam in zilker.py). It
changes nothing the second time.
"""

import gzip
import json
import struct
from pathlib import Path

import numpy as np
from scipy.ndimage import distance_transform_edt, map_coordinates

root = Path(__file__).resolve().parents[1]
BED = -1.6


def planes(v):
    return np.concatenate([v & 255, (v >> 8) & 255]).astype("u1").tobytes()


def predicted(v):
    p = np.zeros_like(v)
    p[1:, 1:] = v[1:, :-1] + v[:-1, 1:] - v[:-1, :-1]
    p[0, 1:] = v[0, :-1]
    p[1:, 0] = v[:-1, 0]
    d = v - p
    return np.where(d < 0, -2 * d - 1, 2 * d).astype(np.int64)


def unpredicted(b, rows, cols):
    n = rows * cols
    z = np.frombuffer(b, "u1").astype(np.int64)
    z = z[:n] | (z[n:] << 8)
    d = np.where(z & 1, -(z + 1) // 2, z // 2).reshape(rows, cols)
    # Second differences: the sums along both axes undo them.
    return d.cumsum(0).cumsum(1)


def main():
    path = root / "public/data/world.json"
    text = path.read_text()
    world = json.loads(text)
    t = world["terrain"]
    was = np.array(t["heights"], float).reshape(t["rows"], t["cols"])
    now = was.copy()
    for side, next_to in ((0, 1), (-1, -2)):
        shore = np.nonzero((was[:, next_to] == BED) & (was[:, side] > BED) & (was[:, side] < 1))[0]
        if side == 0:
            shore = shore[t["z"] + shore * 10 < 700]  # not Barton Creek, which the sheet covers
        now[shore, side] = BED
        print("west" if side == 0 else "east", len(shore), "posts, z", [t["z"] + int(j) * 10 for j in shore])

    park = root / "public/data/zilker.bin"
    blob = gzip.decompress(park.read_bytes())
    size = struct.unpack("<I", blob[:4])[0]
    head = json.loads(blob[4:4 + size])
    g, n = head["grid"], head["arrays"]["heights"]
    assert next(iter(head["arrays"])) == "heights"
    body = blob[4 + size:]
    ground = unpredicted(body[:n], g["rows"], g["cols"])
    assert planes(predicted(ground).ravel()) == body[:n]

    # As zilker.py weighs the first map's terrain against its own by the seam.
    sq = head["squares"]
    at = 4 + size + sum(v for k, v in list(head["arrays"].items())[: list(head["arrays"]).index("squares")])
    inside = np.unpackbits(np.frombuffer(blob[at:at + head["arrays"]["squares"]], "u1"))[: sq["cols"] * sq["rows"]].reshape(sq["rows"], sq["cols"]).astype(bool)
    fine = np.repeat(np.repeat(inside, 4, 0), 4, 1)
    edge = np.zeros(ground.shape, bool)
    edge[: fine.shape[0], : fine.shape[1]] = fine[: g["rows"], : g["cols"]]
    edge[-1] = edge[-2]
    corner = edge.copy()
    corner[1:] &= edge[:-1]
    corner[:, 1:] &= edge[:, :-1]
    corner[1:, 1:] &= edge[:-1, :-1]
    x, z = g["x"] + np.arange(g["cols"]) * g["step"], g["z"] + np.arange(g["rows"]) * g["step"]
    rim = np.pad(corner, 1, mode="edge")
    rim[-1, 1:-1] &= x < -2500
    away = distance_transform_edt(rim)[1:-1, 1:-1] * g["step"]
    k = np.clip((away - g["step"]) / 17.5, 0, 1)
    k = k * k * (3 - 2 * k)
    X, Z = np.meshgrid(x, z)
    first = lambda h: map_coordinates(h, [(Z - t["z"]) / 10, (X - t["x"]) / 10], order=1, mode="nearest")
    drop = (first(now) - first(was)) * np.where(edge | corner, 1 - k, 1)
    lower = np.round(ground + drop / g["unit"]).astype(np.int64)
    print("sheet cells", int((lower != ground).sum()), "deepest change", round(float(drop.min()), 2))

    # The numbers as they were written, but for these.
    t["heights"] = [int(v) if isinstance(o, int) and v == o else float(v) for v, o in zip(now.ravel(), t["heights"])]
    out = json.dumps(world, separators=(",", ":")) + text[len(text.rstrip("\n")):]
    path.write_text(out)
    park.write_bytes(gzip.compress(blob[:4 + size] + planes(predicted(lower).ravel()) + body[n:], 9, mtime=0))
    print("world.json", len(text), "->", len(out), "bytes; zilker.bin", park.stat().st_size)


if __name__ == "__main__":
    main()
