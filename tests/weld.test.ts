import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { CityBatch } from '../src/cityBatch'
import { atOnce } from '../src/slices'
import { weld } from '../src/weld'

const corners = (g: T.BufferGeometry) =>
  [...g.index!.array].map((i) =>
    Object.entries(g.attributes)
      .map(([name, a]) => name + [...a.array.slice(i * a.itemSize, (i + 1) * a.itemSize)])
      .join(' ')
  )
// A street of quads laid end to end, each with corners of its own.
function street(length: number, tone = (_: number) => 0x808080) {
  const batch = new CityBatch()
  for (let i = 0; i < length; i++)
    batch.quad([i, 0, 0], [i, 0, 1], [i + 1, 0, 1], [i + 1, 0, 0], tone(i), 1, 1, 1)
  for (let i = 0; i < batch.pos.length / 3; i++) batch.uv[i * 2] = batch.pos[i * 3]
  for (let i = 0; i < batch.pos.length / 3; i++) batch.uv[i * 2 + 1] = batch.pos[i * 3 + 2]
  return batch.mesh(new T.MeshLambertMaterial()).geometry
}

test('a street keeps every triangle, in order and to the bit, with each corner once', () => {
  const g = street(500)
  const before = corners(g)
  assert.equal(g.attributes.position.count, 2000)
  atOnce(weld(g))
  assert.equal(g.attributes.position.count, 1002)
  assert.deepEqual(corners(g), before)
  assert.ok(g.attributes.normal.normalized)
})
test('corners that differ only in colour stay apart', () => {
  const g = street(4, (i) => (i % 2 ? 0x808080 : 0x818080))
  const before = corners(g)
  atOnce(weld(g))
  assert.equal(g.attributes.position.count, 16)
  assert.deepEqual(corners(g), before)
})
test('a batch small enough afterwards gets a short index', () => {
  const g = street(20000)
  assert.ok(g.index!.array instanceof Uint32Array)
  const before = corners(g)
  atOnce(weld(g))
  assert.ok(g.index!.array instanceof Uint16Array)
  assert.deepEqual(corners(g), before)
})
