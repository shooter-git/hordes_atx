"""Run with python3 -m unittest discover -s pipeline from the project root."""
import math
import unittest

from frontages import compare, grid


def box(x, z, east, south):
    return [[x, z], [x, south], [east, south], [east, z]]


def section(reference, *plates):
    return {face: rest for face, *rest in compare(reference, plates)}


class Frontages(unittest.TestCase):
    def test_true_compass(self):
        r = section(box(0, 0, 10, 10), box(1, -2, 11, 8))
        for name, drift in zip("WENS", [-1, 1, 2, -2]):
            n, missing, extra, extent, median, p90, worst, _ = r[name][:8]
            self.assertEqual([extent, worst], [drift] * 2)
            self.assertEqual([median, p90], [abs(drift)] * 2)
            self.assertEqual((n, missing, extra), (16, 4, 4) if name in 'WE' else (18, 2, 2))

    def test_rotated_grid(self):
        source = grid(box(0, 0, 10, 10), -.306)
        shifted = grid(box(-2, 1, 10, 9), -.306)
        r = section(source[::-1], shifted)
        self.assertEqual(len(r), 8)
        for name, drift in zip("WENS", [2, 0, -1, -1]):
            self.assertAlmostEqual(r['grid-' + name][3], drift)
            self.assertAlmostEqual(r['grid-' + name][6], drift)
        self.assertAlmostEqual(r['W'][3], 2 * math.cos(.306) - math.sin(.306), places=3)

    def test_projection_does_not_conceal_missing_walls(self):
        source = box(0, 0, 10, 10)
        base = [box(0, 0, 10, 3), box(0, 7, 10, 10), box(4, 3, 10, 7)]
        ground = section(source, *base)
        self.assertEqual(ground['W'][3], 0)
        self.assertEqual(ground['W'][6], -4)
        self.assertEqual(ground['E'][6], 0)
        self.assertEqual(section(source, *base, source)['W'][6], 0)
        self.assertEqual(section(source, *base[:2])['W'][:3], [12, 8, 0])

    def test_lateral_miss_at_a_corner(self):
        source = [[0, 0], [0, 5], [9, 5], [9, 10], [10, 10], [10, 0]]
        model = [[0, 0], [0, 4.7], [9, 4.7], [9, 10], [10, 10], [10, 0]]
        w = section(source, model)['W']
        self.assertEqual(w[6], -9)
        self.assertLessEqual(max(w[-2:]), .3)

    def test_disjoint_ranges_have_no_fake_zero_residual(self):
        r = section(box(0, 0, 1, 1), box(2, 2, 3, 3))
        self.assertEqual(r["N"][:3], [0, 2, 2])
        self.assertEqual(r["N"][4:8], [""] * 4)
