"""The hairline alone, for paint.py, which runs outside Blender."""
import numpy as np

from noise import step, value


def hairline(b, p):
    """Positive where hair grows. p on the scalp."""
    bald = {'fringe': 1.0, 'wisps': 0.55}.get(b['hair'], 0.0)
    a = np.arctan2(np.abs(p[..., 0]), -(p[..., 2] + 0.005))
    line = 1.712 + 0.006 * np.cos(a * 5) - 0.030 * step(0.75, 1.15, a) - 0.045 * step(1.15, 1.5, a) - 0.085 * step(1.75, 2.4, a)
    top = step(1.72, 1.75, p[..., 1])
    return (p[..., 1] - line) - bald * 0.09 * np.maximum(top, step(1.6, 1.0, a) * step(1.66, 1.70, p[..., 1])) + 0.006 * (value(p, 90, b['seed']) - 0.5)
