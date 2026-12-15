import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Batch } from '../src/mesh'
import { campusTower, housingPlan, westgate, union24 } from '../src/campusTowers'
import { City, within } from '../src/city'
import type { World } from '../src/world'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
test('the Westgate walls have ten bays on each main face and retain the mapped ground ring', () => {
  const b = world.buildings.find((b) => b.id === westgate)!
  const walls = new Batch(),
    trim = new Batch()
  campusTower(b, 12, () => 12, true, walls, trim, [], 0.3)
  const faces = b.p.map((p, i) => {
    assert.deepEqual(walls.pos.slice(i * 12, i * 12 + 3), [p[0], 12, p[1]])
    return walls.uv[i * 8 + 2]
  })
  assert.equal(faces.filter((n) => n === 10).length, 4)
  assert.equal(walls.uv[5] - walls.uv[1], 26)
})
test('both tower LODs agree with published heights and the reflection probe layout', () => {
  const city = new City(world)
  city.addAccess()
  for (const [id, ft] of [
    [westgate, 261],
    [union24, 320],
  ] as const) {
    const b = world.buildings.find((b) => b.id === id)!
    assert.ok(!city.access.some((d) => d.id === id))
    let wallData: number[] = []
    for (const near of [false, true]) {
      const walls = new Batch(),
        trim = new Batch(),
        attrs: number[] = []
      campusTower(b, 24, () => 24, near, walls, trim, attrs, 0.57)
      assert.equal(attrs.length, (2 * walls.pos.length) / 3)
      assert.equal(walls.pos.length % 12, 0)
      if (near) assert.deepEqual(walls.pos, wallData)
      wallData = walls.pos
      let peak = -Infinity
      for (const batch of [walls, trim]) {
        assert.ok([...batch.pos, ...batch.uv].every(Number.isFinite))
        assert.ok(batch.idx.every((i) => i >= 0 && i < batch.pos.length / 3))
        for (let i = 1; i < batch.pos.length; i += 3) peak = Math.max(peak, batch.pos[i] - 24)
      }
      assert.ok(Math.abs(peak - ft * 0.3048) < 0.04)
      console.log(id, near ? 'near' : 'distant', (walls.idx.length + trim.idx.length) / 3, 'triangles')
    }
  }
})
test('the two upper courtyards remain open inside the taller Union podium footprint', () => {
  const b = world.buildings.find((b) => b.id === union24)!
  const { ring, at } = housingPlan(b.p)
  assert.ok(ring.every((p) => within(...p, b.p)))
  for (const v of [0.2, 0.8]) {
    assert.ok(!within(...at(0.5, v), ring))
    assert.ok(within(...at(0.2, v), ring) && within(...at(0.8, v), ring))
  }
  assert.ok(within(...at(0.5, 0.5), ring))
})
