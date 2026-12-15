import { test } from 'node:test'
import assert from 'node:assert/strict'
import { coarseIndices } from '../src/terrainBands'

function verify(dx: number, dz: number, refine: (i: number, j: number) => boolean) {
  const width = dx + 1
  const size = width * (dz + 1)
  const at = (i: number, j: number) => j * width + i
  const visited = new Set<number>()
  const indices = coarseIndices(dx, dz, (i, j) => {
    assert.ok(i >= 0 && i < dx && j >= 0 && j < dz && i % 3 === 0 && j % 3 === 0)
    assert.ok(!visited.has(at(i, j)))
    visited.add(at(i, j))
    return refine(i, j)
  })
  assert.equal(visited.size, Math.ceil(dx / 3) * Math.ceil(dz / 3))
  const edges = new Set<number>()
  const edge = (a: number, b: number) => {
    const key = a * size + b
    assert.ok(!edges.has(key), 'duplicate directed edge')
    edges.add(key)
  }
  const x = (k: number) => k % width
  const z = (k: number) => Math.floor(k / width)
  let area = 0
  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i],
      b = indices[i + 1],
      c = indices[i + 2]
    assert.ok(a >= 0 && b >= 0 && c >= 0 && a < size && b < size && c < size)
    const twice = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a))
    assert.ok(twice > 0, 'inverted or degenerate face')
    area += twice
    edge(a, b)
    edge(b, c)
    edge(c, a)
  }
  assert.equal(area, 2 * dx * dz)
  // Complete the outer loop as if each neighbour were at the finest LOD.
  for (let i = 0; i < dx; i++) {
    edge(at(i, 0), at(i + 1, 0))
    edge(at(i + 1, dz), at(i, dz))
  }
  for (let j = 0; j < dz; j++) {
    edge(at(0, j + 1), at(0, j))
    edge(at(dx, j), at(dx, j + 1))
  }
  for (const key of edges) {
    assert.ok(edges.has((key % size) * size + Math.floor(key / size)), 'open edge or T-junction')
  }
  // Matching outlines alone could hide a changed diagonal under the creek.
  for (let j = 0; j < dz; j++)
    for (let i = 0; i < dx; i++) {
      if (!refine(i - (i % 3), j - (j % 3))) continue
      const p = at(i, j)
      assert.ok(edges.has(p * size + p + width))
      assert.ok(edges.has((p + 1) * size + p))
      assert.ok(edges.has((p + width) * size + p + 1))
    }
  return indices
}

test('all 512 refinement masks join across full and partial 3×3 blocks', () => {
  for (const dx of [7, 8, 9])
    for (const dz of [7, 8, 9])
      for (let mask = 0; mask < 512; mask++) {
        verify(dx, dz, (i, j) => !!(mask & (1 << (j + i / 3))))
      }
})

test('terrain tile sizes retain the default topology and only refine the selected vicinity', () => {
  for (const dx of [1, 2, 3, 20, 24])
    for (const dz of [1, 2, 3, 23, 24]) {
      const base = coarseIndices(dx, dz)
      assert.deepEqual(
        verify(dx, dz, () => false),
        base
      )
      assert.equal(verify(dx, dz, () => true).length, 6 * dx * dz)
      const crossing = verify(dx, dz, (i, j) => i === 9 || j === 12)
      if (dx >= 20 && dz >= 20) {
        assert.ok(base.length < crossing.length && crossing.length < 6 * dx * dz)
      }
    }
})
