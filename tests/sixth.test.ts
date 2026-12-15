import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3, type Mesh } from 'three'
import type { World } from '../src/world'
import { avenue, inAvenue } from '../src/avenuePlan'
import { sixth, sixthWall, centerId, townClock, stores } from '../src/sixthPlan'
import { City, within } from '../src/city'
import { Batch } from '../src/mesh'
import { steppedBuilding } from '../src/setbacks'
import { createSim, vehicles } from '../src/sim'
import { eastDisplays } from '../src/sixth'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const site = (id: string) => w.buildings.find((b) => b.id === id)!
const at = (u: number, v: number, y: number) => {
  const [x, z] = avenue(u, v)
  return { x, y, z }
}
function geometry(id: string, near: boolean) {
  const g = new Batch(),
    lights = new Batch(),
    windows = new Batch(),
    probes: number[] = []
  assert.ok(steppedBuilding(site(id), 20.26, city.ground, near, windows, g, lights, probes, 0.172))
  assert.equal(windows.pos.length * 2, probes.length * 3)
  assert.ok(
    [g, lights, windows].every(
      (m) => m.pos.length > 0 && m.uv.every(Number.isFinite) && m.pos.every(Number.isFinite)
    )
  )
  assert.ok(g.uv.some((u, i) => i % 2 === 0 && u < -5000 && g.uv[i + 1] > 128))
  return g.mesh()
}
function roof(m: Mesh, u: number, v: number, expected: number, tolerance = 0.1) {
  const [x, z] = avenue(u, v)
  const hit = new Raycaster(new Vector3(x, 165, z), new Vector3(0, -1, 0)).intersectObject(m)
  assert.ok(
    hit.length && Math.abs(hit[0].point.y - expected) < tolerance,
    [u, v, hit[0]?.point.y, expected].join()
  )
}
test('the three Congress crowns step down toward Sixth and fold into glazed corners', () => {
  for (const near of [false, true]) {
    const m = geometry(centerId, near)
    for (const [u, v, y] of [
      [-98, 715, 143.28],
      [-91, 716, 142.19],
      [-89, 720, 137.55],
      [-92, 732, 125.88],
      [-92, 755, 110.41],
      [-78, 756, 106.51],
      [-75.8, 753, 102.59],
      [-113, 740, 71.49],
      [-125, 742, 59.87],
    ])
      roof(m, u, v, y)
    roof(m, -74.5, 724.79, 50.3, 0.35)
    roof(m, -74.5, 744.71, 50.3, 0.35)
  }
})
test('three barrel roofs and the long quarter vault close over the glass entry', () => {
  for (const near of [false, true]) {
    const m = geometry(centerId, near)
    for (const [u, v, y] of [
      [-63, 734.5, 50.26],
      [-57, 734.5, 44.81],
      [-55, 734.5, 39.16],
      [-73, 712, 50.16],
      [-73, 761, 50.16],
    ])
      roof(m, u, v, y, 0.13)
  }
})
test('the bronze door and both round columns stop players on the exterior side', () => {
  for (const u of [-53.31, -53.51])
    assert.equal(city.visible(at(u, 707.54, 22), at(u, 767.54, 22)), false)
  for (const [v, u] of [
    [730.39, -53.12],
    [732.75, -53.58],
    [734.5, -53.61],
    [736, -53.62],
    [738.61, -53.11],
  ]) {
    assert.ok(city.blocked(...avenue(u, v), 0.35))
    assert.ok(!city.blocked(...avenue(u + 0.74, v), 0.35))
    assert.equal(city.visible(at(u + 1, v, 22), at(u - 0.6, v, 22)), false)
  }
})
test('the Littlefield wall follows the measured curve and keeps the register separate', () => {
  const p = site(sixth).p
  assert.ok(!within(...avenue(8, 771), p))
  assert.ok(within(...avenue(8, 771), sixthWall))
  assert.ok(city.blocked(...avenue(8, 771), 0.1))
  assert.ok(city.blocked(...avenue(-15, 771), 0.1))
  assert.ok(!city.blocked(...avenue(-16.8, 772.42), 0.35))
  assert.ok(!city.blocked(...avenue(27, 722), 0.35))
  for (const near of [false, true]) {
    const m = geometry(sixth, near)
    for (const [u, v, h] of [
      [-10, 757, 57.74],
      [8, 754, 62.7],
      [4, 763, 61.9],
      [29, 750, 61.7],
      [29, 755, 62.5],
      [22, 747, 57.74],
      [15, 749, 57.74],
    ])
      roof(m, u, v, h)
  }
})
test('the Seventh Street hotel retains the open pergola, plant and deep rear notch', () => {
  for (const near of [false, true]) {
    const m = geometry(sixth, near)
    for (const [u, v, y] of [
      [13, 699, 121.23],
      [14, 707, 38.64],
      [6, 707, 119.69],
      [26, 707, 119.69],
      [-10, 690, 25.93],
      [-14.71, 695.3, 33.25],
      [-8.1, 695.3, 31.14],
    ])
      roof(m, u, v, y, 0.17)
  }
})
test('the six Congress shops have separate party walls, front and rear levels and glazing', () => {
  const m = geometry(sixth, true)
  for (const [i, s] of stores.entries()) {
    assert.ok(i === 0 || s.start === stores[i - 1].end)
    assert.ok(s.start < s.door && s.door < s.end)
    const v = (s.start + s.end) / 2
    roof(m, -4, v, [28.9, 29.2, 28.9, 28.6, 28.35, 26.35][i])
    roof(m, 12, v, [25.5, 25.25, 24.8, 23.6, 23.7, 25.35][i])
  }
  const shop = new Batch()
  eastDisplays(shop, city.ground)
  assert.ok(shop.idx.length >= 6 * 18)
  assert.ok(shop.uv.every((v, i) => i % 2 === 1 || v < -400))
})
test('the street clock interrupts short and long lines of sight only at post height', () => {
  assert.ok(city.blocked(...townClock, 0.16))
  for (const [a, b] of [
    [766, 768],
    [730, 780],
  ]) {
    assert.equal(city.visible(at(-21.6, a, 21.3), at(-21.6, b, 21.3)), false)
    assert.equal(city.visible(at(-21.6, a, 26), at(-21.6, b, 26)), true)
    assert.equal(city.visible(at(-20.1, a, 21.3), at(-20.1, b, 21.3)), true)
  }
})
test('the corner leaves a continuous route along all three sloping walks', () => {
  for (let i = 0; i <= 500; i++) {
    const u = -19 + (51 * i) / 500
    for (const [x, z] of [
      avenue(u, 686.95),
      avenue(u, 773.9 + 0.008 * (u + 19)),
      avenue(-19.29, 687 + 0.173 * i),
    ])
      assert.ok(!city.blocked(x, z, 0.48), [x, z].join())
  }
  assert.ok(city.ground(...avenue(4.78, 687.55)) - city.ground(...avenue(9.71, 772.69)) > 1.2)
})
test('old Sixth Street saves preserve jumping height and move to the walkway with drivers attached', async () => {
  const sim = await createSim(w, ['a', 'b'])
  const { players, zombies, vehicles: parked } = sim.state
  const p = sim.pos(...avenue(8, 770))
  Object.assign(players.a, p, { y: p.y + 0.263, vy: 1.9 })
  Object.assign(zombies[0], sim.pos(...avenue(-54.3, 734.5)), { inside: '', roof: '' })
  const q = sim.pos(...townClock)
  Object.assign(parked[0], q, { driver: 'b' })
  Object.assign(players.b, q, { vehicle: parked[0].id })
  sim.load(sim.save())
  const {
    players: { a, b },
    vehicles: [v],
    zombies: [z],
  } = sim.state
  assert.ok(
    !sim.blocked(a.x, a.z) && !sim.blocked(z.x, z.z) && !sim.blocked(v.x, v.z, vehicles[v.name].r)
  )
  assert.ok(Math.abs(a.y - sim.ground(a.x, a.z) - 0.263) < 1e-5 && a.vy === 1.9)
  assert.ok(Math.abs(inAvenue(a.x, a.z)[1] - 774) < 0.46)
  assert.equal(v.x, b.x)
  assert.equal(v.z, b.z)
  const next = sim.save()
  sim.load(next)
  assert.equal(next, sim.save())
})

test('the nine Littlefield storeys continue across the curved corner with two rows above the cornice', () => {
  const g = new Batch()
  assert.ok(steppedBuilding(site(sixth), 20, city.ground, true, new Batch(), g, new Batch(), [], 0.172))
  const west = new Set<number>(),
    curve = new Set<number>(),
    south = new Set<number>(),
    slot = new Set<number>()
  for (let k = 0; k < g.uv.length; k += 2) {
    if (g.uv[k] >= -5000) continue
    const i = k * 1.5,
      [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
    const story = g.uv[k + 1] % 128
    if (u < -16.91 && v > 752.01 && v < 767.73) west.add(story)
    if (u > -16.99 && u < -12.27 && v > 768.12) curve.add(story)
    if (v > 772.74 && u > 1 && u < 14.7) south.add(story)
    if (v > 771.5 && v < 771.8 && u > -2 && u < 0.8) slot.add(story)
  }
  for (const levels of [west, curve, south, slot])
    assert.deepEqual(
      [...levels].sort((a, b) => a - b),
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
    )
})

test('the alley has seven separate openings per row and the long north wall retains its solid middle', () => {
  const g = new Batch()
  assert.ok(steppedBuilding(site(sixth), 20, city.ground, true, new Batch(), g, new Batch(), [], 0.25))
  let east = 0,
    north = 0
  for (let k = 0; k < g.uv.length; k += 2) {
    if (g.uv[k] >= -5000 || g.uv[k + 1] % 128 !== 3) continue
    const i = k * 1.5
    if (Math.abs(g.pos[i + 1] - 36.32) > 0.001) continue
    const [u, v] = inAvenue(g.pos[i], g.pos[i + 2])
    if (u > 31.9 && v < 772.3) east++
    if (v > 751.4 && v < 751.8 && u < 13) {
      assert.ok(u < -7 || u > 2.7)
      north++
    }
  }
  assert.equal(east, 14)
  assert.equal(north, 12)
})
