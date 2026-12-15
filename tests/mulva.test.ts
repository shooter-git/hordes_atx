import { chapel } from '../src/chapel'
import { catholicCenter, chapelOaks, chapelTop } from '../src/chapelPlan'
import { Raycaster, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { Batch } from '../src/mesh'
import { mulvaHall } from '../src/mulvaHall'
import { campusPoint, perimeter, podium, slabs, dobieGarage } from '../src/mulvaPlan'
import { createSim, vehicles } from '../src/sim'
import { shops } from '../src/storefront'
import type { World } from '../src/world'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const position = (u: number, v: number) => city.pos(...campusPoint(u, v))
test('campus worksite follows grade, clears walks and retains the Catholic Center', () => {
  const west = position(0, 130),
    east = position(103, 130)
  assert.ok(west.y - east.y > 5.4 && west.y - east.y < 6)
  const grades = podium.map((p) => city.ground(...p))
  assert.ok(Math.max(...grades) - Math.min(...grades) > 4)
  const street = profileStreets(clearRoads(world), world)
  for (let i = 0; i < perimeter.length; i++) {
    const [x, z] = perimeter[i],
      [u, v] = perimeter[(i + 1) % perimeter.length]
    for (let t = 0; t <= 500; t++)
      assert.equal(inLane(street, x + ((u - x) * t) / 500, z + ((v - z) * t) / 500), false)
  }
  for (const route of street.sidewalks ?? []) {
    for (let i = 1; i < route.p.length; i++) {
      const [x, z] = route.p[i - 1],
        [u, v] = route.p[i]
      if (Math.min(x, u) > 22 || Math.max(x, u) < -90 || Math.min(z, v) > -860 || Math.max(z, v) < -1000)
        continue
      const n = Math.ceil(Math.hypot(u - x, v - z) * 10)
      for (let t = 0; t <= n; t++)
        assert.ok(!within(x + ((u - x) * t) / n, z + ((v - z) * t) / n, perimeter, route.w / 2))
    }
  }
  assert.ok(city.blocked(...campusPoint(68, 32)))
  assert.ok(!city.blocked(...campusPoint(53, 55.8)))
  assert.ok(!city.blocked(...campusPoint(43, 121.6)))
  const old = world.buildings.find((b) => b.id === dobieGarage)!
  assert.equal(old.h, 22.32)
  const extra = new Batch()
  shops([old], city.ground, extra, street)
  assert.equal(extra.pos.length, 0)
})
test('campus tower, classroom roof and terrace survive both streaming distances', () => {
  for (const close of [true, false]) {
    const g = new Batch(),
      lights = new Batch()
    mulvaHall(city.ground, g, lights, close)
    assert.ok(g.pos.every(Number.isFinite))
    const mesh = g.mesh()
    for (const [u, v, k] of [
      [30, 99, 7],
      [55, 98, 16],
      [75, 90, 3],
    ]) {
      const [x, z] = campusPoint(u, v)
      const hits = new Raycaster(new Vector3(x, 130, z), new Vector3(0, -1, 0)).intersectObject(mesh)
      assert.ok(
        hits.length > 0 && Math.abs(hits[0].point.y - slabs[k]) < 0.002,
        String(k) + ' ' + hits[0]?.point.y
      )
    }
    assert.ok(Math.max(...lights.pos.filter((_, i) => i % 3 === 1)) > 149)
    mesh.geometry.dispose()
  }
  const ray = (u: number, y: number) =>
    city.visible({ ...position(u, 57), y }, { ...position(u, 102), y })
  assert.equal(ray(58, 98), false)
  assert.equal(ray(30, 98), true)
  assert.equal(ray(75, 67), true)
  assert.equal(ray(75, 54), false)
})
test('old campus saves move occupants together and preserve the jump over grade', async () => {
  const sim = await createSim(world, ['a', 'b'])
  const { players, vehicles: cars, zombies } = sim.state
  const site = position(71, 84)
  const park = position(81, 107)
  Object.assign(players.a, site, { y: site.y + 0.7, vy: -1 })
  Object.assign(cars[0], park, { driver: 'b' })
  Object.assign(players.b, park, { vehicle: cars[0].id })
  Object.assign(zombies[0], site, { inside: '', roof: '' })
  sim.load(sim.save())
  const { players: p, vehicles: v, zombies: z } = sim.state
  assert.ok(!sim.blocked(p.a.x, p.a.z))
  assert.ok(!sim.blocked(v[0].x, v[0].z, vehicles[v[0].name].r))
  assert.equal(v[0].x, p.b.x)
  assert.equal(v[0].z, p.b.z)
  assert.ok(!sim.blocked(z[0].x, z[0].z))
  assert.ok(Math.abs(p.a.y - sim.ground(p.a.x, p.a.z) - 0.7) < 1e-5)
  assert.equal(p.a.vy, -1)
  const save = sim.save()
  sim.load(save)
  assert.ok(sim.save() === save)
})

test('the low chapel walls enclose a separate entrance and roof heights follow the ridge', () => {
  for (const near of [true, false]) {
    const g = new Batch()
    chapel(g, city.ground, near)
    assert.ok(g.pos.every(Number.isFinite))
    const mesh = g.mesh()
    const cast = (u: number, v: number) => {
      const [x, z] = campusPoint(u, v)
      const hits = new Raycaster(new Vector3(x, 80, z), new Vector3(0, -1, 0)).intersectObject(mesh)
      return hits[0].point.y
    }
    for (const [u, v, h] of [
      [65, 45.75, 53.55],
      [84, 45.75, 53.55],
      [74.56, 45.73, 58.65],
      [75, 27.5, 50.7],
      [80, 20, 49.18],
      [91, 13, 49.77],
    ]) {
      assert.ok(Math.abs(cast(u, v) - h) < 0.07, u + ',' + v + ' ' + cast(u, v))
      if (v !== 45.73) assert.ok(Math.abs(chapelTop(...campusPoint(u, v)) - h) < 0.1)
    }
    mesh.geometry.dispose()
  }
  for (const [u, v] of [
    [90, 16],
    [89, 12],
    [93.6, 32],
    [90, 20.6],
  ])
    assert.equal(city.blocked(...campusPoint(u, v)), false)
  for (const [u, v] of [
    [87, 16],
    [90, 20.7],
    [80, 13],
  ])
    assert.equal(city.blocked(...campusPoint(u, v)), true)
  const line = (v: number, y: number) =>
    city.visible({ ...position(53, v), y }, { ...position(96, v), y })
  assert.ok(line(18, 52))
  assert.ok(!line(45.75, 52))
  assert.ok(line(45.75, 57))
  const old = world.buildings.find((b) => b.id === catholicCenter)!
  const shop = new Batch()
  shops([old], city.ground, shop, world)
  assert.equal(shop.pos.length, 0)
})
test('the two chapel trees clear the campus roads, mapped walks and walls', () => {
  const street = profileStreets(clearRoads(world), world)
  for (const p of chapelOaks) {
    assert.equal(city.blocked(...p, 0.6), false)
    assert.equal(inLane(street, ...p), false)
    for (const route of street.sidewalks ?? []) {
      for (let i = 1; i < route.p.length; i++) {
        const [a, b] = route.p[i - 1],
          [u, v] = route.p[i]
        const dx = u - a,
          dz = v - b
        const t = Math.min(1, Math.max(0, ((p[0] - a) * dx + (p[1] - b) * dz) / (dx * dx + dz * dz || 1)))
        assert.ok(Math.hypot(a + dx * t - p[0], b + dz * t - p[1]) >= route.w / 2 + 0.6)
      }
    }
  }
})
