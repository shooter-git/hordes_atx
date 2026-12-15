import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { capitol, capitolPoint, statePoint, datum, wingDeck } from '../src/capitolPlan'
import { icon } from '../src/landmarks'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'
import { createSim } from '../src/sim'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const c = new City(w)
c.addAccess()
const b = w.buildings.find((i) => i.id === capitol)!
const room = c.access.find((i) => i.id === capitol)!
test('Capitol wing ridge, end pavilions, north skylight and star resolve at both distances', () => {
  assert.ok(Math.abs(datum - room.y) < 1e-6)
  for (const near of [false, true]) {
    const g = new Batch(),
      lights = new Batch()
    icon(b, room.x, room.y, room.z, g, lights, near)
    const m = g.mesh()
    const height = (u: number, v: number) => {
      const [x, z] = capitolPoint(u, v)
      return new Raycaster(new Vector3(x, 160, z), new Vector3(0, -1, 0)).intersectObject(m)[0]?.point.y
    }
    assert.ok(g.pos.every(Number.isFinite))
    assert.ok(g.idx.length / 3 < (near ? 180000 : 32000))
    for (const [u, v, top] of [
      [-34, 0.96, 64.48],
      [46, 10, 62.34],
      [-46, -8, 62.36],
      [71, 10, 72.01],
      [-70.5, 10.65, 72.01],
      [0, -30, 73.06],
      [0.29, 1.33, 127.7],
      [65, 19.34, 66.98],
      [-66.8, -17.11, 67.86],
      [66.89, -18.27, 67.86],
      [-66.48, 20.42, 67.86],
      [20.8, 0, 66.96],
      [-0.24, -51.29, 58.89],
      [-0.24, -45.21, 74.31],
    ]) {
      const y = height(u, v)
      assert.ok(Math.abs(y - top) < 0.29, [u, v, top, y].join())
    }
    // Ensure there is masonry beneath both shoulders above the wing roof.
    for (const v of [-14.8, -12, 13, 16]) {
      const [x, z] = capitolPoint(-25, v),
        [a, b] = capitolPoint(25, v)
      const ray = new Raycaster(new Vector3(x, 63.1, z), new Vector3(a - x, 0, b - z).normalize(), 0, 50)
      assert.ok(ray.intersectObject(m).length > 0, 'open side at ' + v)
    }
    let peak = 0
    for (let i = 1; i < g.pos.length; i += 3) peak = Math.max(peak, g.pos[i])
    assert.ok(Math.abs(peak - 128.62) < 0.04)
  }
})
test('the south stair and two rows of plinths meet the Capitol approach', () => {
  const [u, v] = statePoint(room.door.x, room.door.z)
  assert.ok(Math.abs(u) < 0.01 && Math.abs(v - 40.4) < 0.01)
  assert.ok(!c.blocked(room.door.x, room.door.z, 0.6))
  assert.ok(c.blocked(...capitolPoint(0, 38)))
  assert.ok(Math.abs(room.roofY - wingDeck) < 1e-6)
  for (const s of [-1, 1]) {
    assert.ok(c.blocked(...capitolPoint(s * 5.22, 43.25)))
    for (const x of [6.77, 9.1]) {
      assert.ok(c.blocked(...capitolPoint(s * x + 0.12, 40.26)))
      assert.ok(c.blocked(...capitolPoint(s * (x > 8 ? 7.77 : 2.59) - 0.24, -50.22)))
    }
  }
  const g = new Batch()
  icon(b, room.x, room.y, room.z, g, new Batch())
  const mesh = g.mesh()
  let prior = 0
  for (let j = 0; j < 70; j++) {
    const [x, z] = capitolPoint(0.03, 47.03 - j * 0.1)
    const y = c.ground(x, z)
    assert.ok(!c.blocked(x, z, 0.52))
    assert.ok(y >= prior - 0.003)
    const p = new Raycaster(new Vector3(x, 39.8, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
      ?.point.y
    assert.ok(Math.abs(y - p) < 0.203, [j, p, y].join())
    prior = y
  }
})
test('Capitol visitors retain old roof jump offsets through the east wing revision', async () => {
  const sim = await createSim(w, ['one', 'two'])
  for (const [j, p] of Object.values(sim.state.players).entries())
    Object.assign(p, {
      roof: capitol,
      inside: '',
      x: room.roofX,
      z: room.roofZ,
      y: room.y + 22 + j * 0.87,
      vy: j * 1.5,
    })
  sim.load(sim.save())
  for (const [j, p] of Object.values(sim.state.players).entries()) {
    assert.ok(Math.abs(p.y - wingDeck - j * 0.87) < 0.001)
    assert.equal(p.vy, j * 1.5)
  }
  const save = sim.save()
  sim.load(save)
  assert.equal(save, sim.save())
})
test('the drum blocks visibility across the east wing even for a visitor on its roof', () => {
  const eye = { x: room.roofX, y: wingDeck + 1.62, z: room.roofZ }
  for (const side of [-1, 1]) {
    const [x, z] = capitolPoint(side * 100, 0)
    assert.equal(c.visible(eye, { x, z, y: eye.y }, capitol), side === 1)
  }
})

test('three north arches allow walking up the five risers to the back of the porch', () => {
  const g = new Batch()
  icon(b, room.x, room.y, room.z, g, new Batch())
  const m = g.mesh()
  for (const u of [-5.18, 0, 5.18]) {
    let prior = 0
    for (let j = -46; j <= 51; j++) {
      const [x, z] = capitolPoint(u - 0.24, -52.32 + j * 0.1)
      const floor = c.ground(x, z)
      const h = new Raycaster(new Vector3(x, 39.46, z), new Vector3(0, -1, 0)).intersectObject(m)[0]
        ?.point.y
      assert.ok(!c.blocked(x, z, 0.47), [u, j, x, z].join())
      assert.ok(Math.abs(floor - h) < 0.171, [j, h, floor].join())
      assert.ok(floor >= prior - 0.001)
      prior = floor
    }
    assert.ok(c.blocked(...capitolPoint(u - 0.24, -46.12)))
  }
})
