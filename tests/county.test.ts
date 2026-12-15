import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { corridor } from '../src/corridor'
import { countyPoint } from '../src/county'
import { createSim } from '../src/sim'
import type { World } from '../src/world'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
city.addAccess()
const b = w.buildings.find((b) => b.id === '677681')!
const room = city.access.find((r) => r.id === b.id)!
function roof(near: boolean) {
  const g = new Batch()
  corridor(b, g, new Batch(), room.y, city.ground, near)
  assert.ok(g.pos.every(Number.isFinite))
  assert.ok(g.idx.every((i) => i >= 0 && i * 3 < g.pos.length))
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  return (u: number, v: number) => {
    const [x, z] = countyPoint(u, v)
    ray.ray.origin.set(x, 120, z)
    return ray.intersectObject(mesh)[0]?.point.y
  }
}
test('the western county roofs stay curved at both distances and share the City height reference', () => {
  for (const near of [true, false]) {
    const sample = roof(near)
    for (const u of [-80.3, -75, -53, -47]) {
      for (const [z, h] of [
        [-5.426, 83.585],
        [18.976, 78.73],
      ]) {
        for (let j = -6; j <= 6; j += 0.5) {
          const y = sample(u, z + j)
          assert.ok(
            Math.abs(y - (h - 9 + Math.sqrt(81 - j * j))) < 0.08,
            JSON.stringify({ u, z, j, y, h })
          )
        }
      }
    }
    assert.ok(Math.abs(sample(-75, -5.426) - (703.22 * 0.3048 - 130.4204)) < 0.4)
    assert.ok(Math.abs(sample(-75, -5.426) - 21.141 - b.h) < 0.4)
    for (const [u, v, y] of [
      [-73, 7, 75.82],
      [-62, 6, 80.63],
      [-25, 24, 59.37],
      [-42, 29, 41.5],
      [-38, 29, 52.82],
      [-25, 35, 58.36],
      [-13, 35, 52.82],
      [-16, 39, 52.82],
      [-9, -5, 41.5],
      [69, 28, 46.86],
      [52, 7, 54.83],
      [78, 9, 60.16],
      [70, 5, 63.22],
    ]) {
      assert.ok(Math.abs(sample(u, v) - y) < 0.04, JSON.stringify({ u, v, y, actual: sample(u, v) }))
    }
    assert.ok(sample(40, 20.98) < 49)
  }
})
test('prior county saves move vertically to the lower roof without moving other players', async () => {
  const sim = await createSim(w, ['visitor', 'colleague'])
  const { visitor, colleague } = sim.state.players
  const old = { x: room.roofX + 1, y: room.y + b.h, z: room.roofZ + 1, roof: b.id, vy: 0 }
  Object.assign(visitor, old)
  const copy = JSON.stringify(colleague)
  sim.load(sim.save())
  const next = sim.state.players.visitor
  assert.equal(next.x, old.x)
  assert.equal(next.z, old.z)
  assert.equal(next.roof, b.id)
  assert.equal(next.y, room.roofY)
  assert.equal(JSON.stringify(sim.state.players.colleague), copy)
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
})

test('prior county jumps resume at the same point in the arc on both ascent and descent', async () => {
  const sim = await createSim(w, ['jumper', 'observer'])
  const { jumper, observer } = sim.state.players
  const original = room.y + b.h
  for (const p of [jumper, observer])
    Object.assign(p, { x: room.roofX, y: room.roofY, z: room.roofZ, roof: b.id, vy: 0 })
  for (let frame = 1; frame <= 60; frame++) {
    sim.step({ jumper: { jump: frame === 1 } })
    if (![14, 22, 36].includes(frame)) continue
    const { jumper: before, observer: other } = sim.state.players
    const old = JSON.parse(sim.save())
    assert.ok(before.y > room.roofY)
    old.state.players.jumper.y = original + (before.y - room.roofY)
    old.state.players.observer.y = original
    sim.load(JSON.stringify(old))
    const { jumper: after, observer: standing } = sim.state.players
    assert.ok(Math.abs(before.y - after.y) < 1e-8)
    assert.equal(before.vy, after.vy)
    assert.deepEqual(standing, other)
    const saved = sim.save()
    sim.load(saved)
    assert.equal(sim.save(), saved)
  }
  assert.equal(sim.state.players.jumper.y, room.roofY)
  assert.equal(sim.state.players.jumper.vy, 0)
})
