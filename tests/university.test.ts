import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { icon } from '../src/landmarks'
import { City, within } from '../src/city'
import { courts, universityPoint, shaftCenter, mallRise } from '../src/universityPlan'
import { createSim } from '../src/sim'
import { grounds } from '../src/grounds'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
city.addAccess()
const room = city.access.find((r) => r.name === 'ut')!
const building = world.buildings.find((b) => b.id === room.id)!
const stone = new Batch(),
  metal = new Batch()
const floor = icon(building, room.x, room.y, room.z, stone, metal)
stone.cap(building.p, room.y + floor, 0xffffff, courts)
const roof = stone.mesh()
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
function height(x: number, z: number) {
  ray.ray.origin.set(x, room.y + 110, z)
  return ray.intersectObject(roof)[0]?.point.y - room.y
}

test('Main Building shaft and bell tower sit on the north side of City 720180', () => {
  const [x, z] = universityPoint(...shaftCenter)
  assert.ok(Math.hypot(x - 60.726, z + 1284.405) < 0.01)
  assert.ok(Math.abs(height(x, z) - 93.57) < 0.5)
  assert.ok(height(room.x, room.z) < 28)
  assert.ok(height(...universityPoint(7, -29)) >= 71.9)
})
test('both City courtyard openings remain clear beside the solid east deck', () => {
  assert.equal(courts.length, 2)
  for (const [x, z] of [
    [-14, 5],
    [-10, 10],
    [18, 8],
    [21, 5],
  ]) {
    const p = universityPoint(x, z)
    assert.ok(courts.some((c) => within(...p, c)))
    assert.ok(Math.abs(height(...p) - 2.18) < 0.02)
  }
  for (let a = -4; a <= 4; a += 0.5)
    for (let b = -4; b <= 4; b += 0.5) {
      assert.ok(Math.abs(height(room.roofX + a, room.roofZ + b) - 21) < 0.01)
    }
})
test('the arcade and return walls block movement at the visible trim and leave the east door clear', () => {
  assert.ok(!city.blocked(room.door.x, room.door.z, 0.6))
  for (const [a, b, z] of [
    [-19, 18, 28.14],
    [-35, -20, 42.17],
    [19, 34, 42.17],
  ]) {
    for (let i = a * 10; i <= b * 10; i++) {
      const x = i / 10
      assert.ok(city.blocked(...universityPoint(x, z)))
      if (Math.abs(x) < 17 || Math.abs(x) > 21) assert.ok(!city.blocked(...universityPoint(x, z + 1)))
    }
  }
  for (let z = 29; z <= 40; z += 0.25) {
    for (const x of [-19.45, 18.6]) assert.ok(city.blocked(...universityPoint(x, z)))
    assert.ok(!city.blocked(...universityPoint(0, z)))
  }
})
test('all five South Mall courses follow the approach grade and moving surface', (t) => {
  // Skip rasterizing the shared leaf texture in this CPU geometry check.
  const ctx = { beginPath() {}, moveTo() {}, quadraticCurveTo() {}, stroke() {}, ellipse() {}, fill() {} }
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document')
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: { createElement: () => ({ getContext: () => ctx }) },
  })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'document', old)
    else Reflect.deleteProperty(globalThis, 'document')
  })
  const path = grounds(city.ground).children[1]
  const mesh = path as import('three').Mesh
  for (let i = 0; i < 5; i++) {
    for (const dx of [-14, -7, 0, 7, 14]) {
      const [x, z] = universityPoint(dx - 1.038, 46.68 + i * 1.445)
      ray.ray.origin.set(x, city.ground(x, z) + 0.7, z)
      const hit = ray.intersectObject(mesh)[0]
      assert.equal(mallRise(x, z), 0.15)
      assert.ok(Math.abs(hit.point.y - city.ground(x, z) - mallRise(x, z)) < 0.027)
    }
  }
  assert.equal(mallRise(...universityPoint(-1, 53.25)), 0)
  assert.equal(mallRise(...universityPoint(-1, 45.9)), 0)
  assert.ok(city.ground(...universityPoint(0, 46)) - city.ground(...universityPoint(0, 110)) > 1.6)
})
test('load moves only stranded UT rooftop players onto the new deck', async () => {
  const sim = await createSim(world, ['visitor', 'resident'])
  const { visitor, resident } = sim.state.players
  Object.assign(visitor, { x: room.x + 23, y: room.roofY, z: room.z + 7, roof: room.id })
  Object.assign(resident, { x: room.roofX + 2, y: room.roofY, z: room.roofZ + 1, roof: room.id })
  sim.load(sim.save())
  assert.equal(sim.state.players.visitor.x, room.roofX)
  assert.equal(sim.state.players.visitor.z, room.roofZ)
  assert.equal(sim.state.players.resident.x, resident.x)
  assert.equal(sim.state.players.resident.z, resident.z)
})
