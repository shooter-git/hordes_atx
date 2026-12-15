import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Raycaster, Vector3 } from 'three'
import type { World } from '../src/world'
import { createSim } from '../src/sim'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { clearRoads } from '../src/clearance'
import { resolveBikeway, bikewayBuilding, bikewayExterior } from '../src/bikeway'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const world = resolveBikeway(source)
const lab = world.roads[1446]
const city = new City(world)

test('the East Fourth trail clears the solid City footprint across its full width', () => {
  const view = clearRoads(world)
  assert.equal(world.buildings, source.buildings)
  assert.equal(world.roads[1428], source.roads[1428])
  assert.deepEqual(lab.p[0], world.roads[1428].p.at(-1))
  assert.deepEqual(lab.p.at(-1), source.roads[1446].p.at(-1))
  assert.deepEqual(source.roads[1446].p[1], [385.1, 1186.9])
  assert.equal(resolveBikeway(world), world)
  assert.equal(lab.w, 3.5)
  const walk = view.sidewalks?.find((r) => r.p[0][0] === 301 && r.p[0][1] === 1161.4)
  assert.deepEqual(walk?.p.at(-1), world.roads[1428].p[0])
  assert.ok(city.blocked(381.725, 1186.07))
  for (let i = 1; i < lab.p.length; i++) {
    const [x, z] = lab.p[i - 1],
      [a, b] = lab.p[i]
    const count = Math.ceil(Math.hypot(a - x, b - z) / 0.1)
    for (let j = 0; j <= count; j++) {
      const X = x + ((a - x) * j) / count,
        Z = z + ((b - z) * j) / count
      assert.ok(!city.blocked(X, Z, lab.w / 2), 'blocked path at ' + [X, Z])
      assert.ok(!city.wet(X, Z))
    }
  }
})

test('the low exterior and collision polygon agree at all four wall faces', () => {
  const b = world.buildings.find((b) => b.id === bikewayBuilding)!
  const shell = new Batch()
  const base = city.ground(381.725, 1186.07)
  bikewayExterior(shell, b, base)
  const mesh = shell.mesh()
  function hit(x: number, y: number, z: number, u: number, h: number, v: number) {
    return new Raycaster(new Vector3(x, y, z), new Vector3(u, h, v)).intersectObject(mesh)[0]?.distance
  }
  assert.ok(Math.abs(hit(381.725, base + 4, 1186.07, 0, -1, 0) - (4 - b.h)) < 0.001)
  for (let i = 0; i < b.p.length; i++) {
    const [x, z] = b.p[i],
      [a, c] = b.p[(i + 1) % b.p.length]
    const l = Math.hypot(a - x, c - z),
      u = (c - z) / l,
      v = (x - a) / l
    const X = x + (a - x) * 0.34,
      Z = z + (c - z) * 0.34
    assert.equal(city.blocked(X - u * 0.1, Z - v * 0.1, 0.04), false)
    assert.equal(city.blocked(X + u * 0.1, Z + v * 0.1, 0.04), true)
    assert.ok(Math.abs(hit(X - u, base + 1.6, Z - v, u, 0, v) - 1) < 0.002)
  }
  mesh.geometry.dispose()
})

test('sprint from Waller Creek to the eastern LAB join and back without a jump', async () => {
  const sim = await createSim(world, ['walker'])
  sim.state.zombies = []
  const p = sim.state.players.walker
  Object.assign(p, sim.pos(...lab.p[0]))
  for (const route of [lab.p, lab.p.slice().reverse()]) {
    for (const [x, z] of route.slice(1)) {
      let ticks = 0
      while (Math.hypot(p.x - x, p.z - z) > 0.18) {
        assert.ok(++ticks < 180, 'stopped at ' + [p.x, p.z])
        const before = p.y
        sim.step({ walker: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z), sprint: true } })
        assert.ok(Math.abs(p.y - before) < 0.08)
      }
    }
  }
})
