import assert from 'node:assert/strict'
import { test } from 'node:test'
import { plazaGrade } from '../src/plazaGrade'

// Local 2017 medians. Adjacent ground, not the raised roof, sets the level.
test('three county walks follow the public plaza returns', () => {
  for (const [u, v, y] of [
    [-54, -29, 24.46],
    [-51, -29, 24.47],
    [-48, -29, 24.53],
    [-45, -29, 24.58],
    [-42, -29, 24.7],
    [-14, 7, 29.41],
    [-11, 7, 29.38],
    [-8, 7, 29.33],
    [-5, 7, 29.3],
    [-2, 7, 29.29],
    [1, 7, 29.26],
    [4, 7, 29.24],
    [8, 7, 29.24],
    [4, -15.8, 29.28],
    [6, -15.8, 29.43],
    [8, -15.8, 29.49],
    [12, -15.8, 29.68],
    [14, -15.8, 29.71],
    [16, -15.8, 30.37],
    [18, -15.8, 30.84],
    [20, -15.8, 31.67],
    [22, -15.8, 32.09],
    [24, -15.8, 32.12],
    [28, -15.8, 32.08],
  ]) {
    const h = plazaGrade(u, v, 30)
    assert.ok(Math.abs(h - y) < 0.075, [u, v, h, y].join())
  }
})
test('plaza fit leaves the landing datum, streets and detached sites untouched', () => {
  for (const [u, v] of [
    [0, 0],
    [1e-8, -1e-7],
    [-48, -42],
    [-48, -38.999999],
    [15, -50],
    [10, 58],
    [-96, 0],
    [68, -16],
    [-30, -31],
    [-20, -14],
    [28, 25],
  ]) {
    assert.ok(Math.abs(plazaGrade(u, v, 29.514) - 29.514) < 1e-8)
  }
})
test('sampled plaza profiles have bounded slopes and continuous blended edges', () => {
  // Approximate prefit street grades along the three walks.
  for (const [v, start, end, base, slope, limit] of [
    [-29, -60, -35, 23.93, 0.068, 0.29],
    [7, -23, 38, 29.02, 0.026, 0.46],
    [-15.8, -3, 38, 29.05, 0.096, 0.46],
  ]) {
    const h = (u: number) =>
      plazaGrade(u, v, base + slope * (u - start) + (v === 7 ? 0.084 * Math.max(0, u) : 0))
    let prev = h(start)
    for (let i = 1; i <= Math.round((end - start) * 20); i++) {
      const u = start + i / 20
      const y = h(u)
      assert.ok(Math.abs(y - prev) * 20 < limit, [u, v, prev, y].join())
      prev = y
    }
  }
  for (const [u, v, dx, dv] of [
    [-60, -29, 1, 0],
    [-35, -29, -1, 0],
    [-48, -39, 0, 1],
    [-48, -21, 0, -1],
    [-23, 7, 1, 0],
    [38, 7, -1, 0],
    [14, -30, 0, 1],
    [12, 25, 0, -1],
  ]) {
    const y = plazaGrade(u, v, 28)
    assert.equal(y, 28)
    assert.ok(Math.abs(plazaGrade(u + dx * 0.001, v + dv * 0.001, 28) - y) < 0.000002)
  }
})
