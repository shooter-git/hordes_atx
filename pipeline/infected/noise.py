"""Repeatable 3D value noise on any array of points."""
import numpy as np


def _hash(i, j, k, seed):
    n = (i * 374761393 + j * 668265263 + k * 2147483647 + seed * 1274126177) & 0xFFFFFFFF
    n = ((n ^ (n >> 13)) * 1274126177) & 0xFFFFFFFF
    return ((n ^ (n >> 16)) & 0xFFFF).astype(np.float32) / 65535


def value(p, scale, seed=0):
    q = np.asarray(p, np.float32) * scale
    c = np.floor(q)
    f = q - c
    f = f * f * (3 - 2 * f)
    i, j, k = (c[..., a].astype(np.int64) for a in range(3))
    out = 0
    for a in (0, 1):
        for b in (0, 1):
            for d in (0, 1):
                w = (f[..., 0] if a else 1 - f[..., 0]) * (f[..., 1] if b else 1 - f[..., 1]) * (f[..., 2] if d else 1 - f[..., 2])
                out = out + w * _hash(i + a, j + b, k + d, seed)
    return out


def fbm(p, scale, octaves=4, seed=0, gain=0.5):
    total, amp, norm = 0, 1.0, 0
    for o in range(octaves):
        total = total + amp * value(p, scale * 2.03 ** o, seed + o * 17)
        norm += amp
        amp *= gain
    return total / norm


def ridge(p, scale, octaves=3, seed=0):
    """Thin branching lines near 1."""
    total, amp, norm = 0, 1.0, 0
    for o in range(octaves):
        total = total + amp * (1 - np.abs(2 * value(p, scale * 2.1 ** o, seed + o * 31) - 1))
        norm += amp
        amp *= 0.5
    return total / norm


def step(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)
