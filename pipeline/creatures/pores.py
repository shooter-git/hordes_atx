"""python3 pores.py <out.png>  the skin detail tile every creature shares.

Red and green: relief of pores and creases. Blue: hollows. Alpha: a slow
blotch that wounds eat their way along. It repeats without a seam.
Encode: basisu -file flesh-detail.png -ktx2 -mipmap -q 190 -output_file public/models/creatures/flesh-detail.ktx2
"""
import sys

import numpy as np
from PIL import Image

N = 512
rng = np.random.default_rng(41)
yy, xx = np.mgrid[0:N, 0:N].astype(np.float32) / N


def noise(cells, seed):
    """Smooth value noise that wraps."""
    g = np.random.default_rng(seed).random((cells, cells), np.float32)
    x, y = xx * cells, yy * cells
    i, j = np.floor(x).astype(int), np.floor(y).astype(int)
    u, v = x - i, y - j
    u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v)
    at = lambda a, b: g[(j + b) % cells, (i + a) % cells]
    return (at(0, 0) * (1 - u) + at(1, 0) * u) * (1 - v) + (at(0, 1) * (1 - u) + at(1, 1) * u) * v


def cells(n, seed, warp=0.0):
    """Distance to the nearest and second nearest of n*n wandering points, wrapped."""
    r = np.random.default_rng(seed)
    p = (np.stack(np.meshgrid(np.arange(n), np.arange(n)), -1) + r.random((n, n, 2))) / n
    x = (xx + warp * (noise(5, seed + 1) - 0.5)) % 1
    y = (yy + warp * (noise(5, seed + 2) - 0.5)) % 1
    i, j = np.floor(x * n).astype(int), np.floor(y * n).astype(int)
    a = np.full((N, N), 9.0, np.float32)
    b = a.copy()
    for di in range(-2, 3):
        for dj in range(-2, 3):
            q = p[(j + dj) % n, (i + di) % n]
            dx, dy = np.abs(x - q[..., 0]), np.abs(y - q[..., 1])
            d = np.hypot(np.minimum(dx, 1 - dx), np.minimum(dy, 1 - dy)) * n
            b = np.where(d < a, a, np.minimum(b, d))
            a = np.minimum(a, d)
    return a, b


smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
f1, f2 = cells(26, 3, 0.10)
g1, g2 = cells(61, 7, 0.05)
crease = smooth(0.0, 0.22, f2 - f1)
fine = smooth(0.0, 0.30, g2 - g1)
pore = smooth(0.10, 0.34, cells(44, 11)[0])
lumps = 0.55 * noise(18, 21) + 0.45 * noise(37, 22)
h = 0.46 * crease + 0.20 * fine + 0.16 * pore + 0.30 * lumps
gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 5.0
gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 5.0
n = np.stack([-gx, gy, np.ones_like(gx)], -1)
n /= np.linalg.norm(n, axis=-1, keepdims=True)
hollow = (h - h.min()) / (h.max() - h.min())
blotch = 0.5 * noise(4, 31) + 0.27 * noise(9, 32) + 0.15 * noise(21, 33) + 0.08 * noise(47, 34)
blotch = np.argsort(np.argsort(blotch.ravel())).reshape(N, N) / (N * N)
out = np.stack([n[..., 0] * 0.5 + 0.5, n[..., 1] * 0.5 + 0.5, hollow, blotch], -1)
Image.fromarray((out * 255 + 0.5).astype(np.uint8), 'RGBA').save(sys.argv[1])
