import { yardMesh } from '../src/yard'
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
      [-25, 24, 52.81],
      [-42, 29, 41.5],
      [-38, 29, 52.62],
      [-25, 35, 58.36],
      [-13, 35, 52.62],
      [-16, 39, 52.62],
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

test('the jail yard has a separate deck, four permeable panels and a light canopy', () => {
  const mesh = yardMesh()
  assert.ok(mesh.material.transparent)
  assert.equal(mesh.material.depthWrite, false)
  assert.equal(mesh.castShadow, false)
  assert.equal(mesh.geometry.index!.count, 30)
  const [x, z] = countyPoint(-25, 24)
  const ray = new Raycaster(new Vector3(x, 90, z), new Vector3(0, -1, 0))
  assert.ok(Math.abs(ray.intersectObject(mesh)[0].point.y - 59.38) < 0.005)
  for (const [u, v] of [
    [-40, 24],
    [-2, 24],
    [-25, 12],
    [-25, 40],
  ]) {
    const [a, b] = countyPoint(u, v)
    ray.set(new Vector3(x, 55, z), new Vector3(a - x, 0, b - z).normalize())
    const hits = ray.intersectObject(mesh)
    assert.equal(hits.length, 1)
    assert.ok(hits[0].distance < Math.hypot(a - x, b - z))
  }
  for (const near of [true, false]) {
    const deck = new Batch()
    corridor(b, deck, new Batch(), 0, city.ground, near)
    const m = deck.mesh()
    // A ray from below the trusses must reach the slab. Solid roof
    // surfaces at the mesh height must not hide the interior.
    ray.set(new Vector3(x, 56, z), new Vector3(0, -1, 0))
    const h = ray.intersectObject(m)[0].point.y
    assert.ok(Math.abs(h - 52.812) < 0.005)
    assert.equal(city.solid(x, 55, z), false)
    assert.equal(city.solid(x, 52.77, z), true)
    ray.set(new Vector3(x, 60, z), new Vector3(0, -1, 0))
    assert.ok(ray.intersectObject(m)[0].point.y < 53)
    m.geometry.dispose()
  }
  mesh.geometry.dispose()
})
test('public walks remain open under the gable and the stepped join to the eastern courthouse', () => {
  for (let u = -16.35; u < 8; u += 0.2) {
    const [x, z] = countyPoint(u, 7.08)
    assert.equal(city.blocked(x, z, 0.42), false)
    assert.equal(city.solid(x, city.ground(x, z) + 1.62, z), false)
  }
  for (let v = -35; v <= 47; v += 0.2) {
    // The block edging of the bank bows out over the east side of the walk.
    const [x, z] = countyPoint(v > -11 && v < 1.4 ? 6.4 : 7.3, v)
    assert.equal(city.blocked(x, z, 0.42), false)
    assert.equal(city.solid(x, city.ground(x, z) + 1.62, z), false)
  }
  for (const v of [4.05, 5.65, 7.08, 8.7, 10.05]) {
    const [x, z] = countyPoint(-6, v)
    for (let y = 35; y < 35.45; y += 0.01) {
      const hit = city.roofTop(x, z, y)
      assert.equal(hit?.id, '677392')
      assert.ok(Math.abs(hit.y - (34.49 - (Math.abs(v - 7.08) * 1.09) / 3.425)) < 0.22)
    }
  }
  for (const near of [false, true]) {
    const sample = roof(near)
    for (const [u, y] of [
      [4, 38.58],
      [14, 38.51],
      [27, 39.8],
      [28.25, 39.8],
      [29.25, 39.8],
      [30.25, 39.8],
      [31.25, 39.4],
    ]) {
      const [x, z] = countyPoint(u, -15.7)
      assert.ok(Math.abs(sample(u, -15.7) - y) < 0.03)
      assert.equal(city.solid(x, 36, z), true)
      // The white block at the east end stands on the ground.
      assert.equal(city.solid(x, 34.2, z), u > 26.3)
    }
  }
})
