import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { firstDisplay, firstSurface } from '../src/firstStreet'
import { firstAt, firstRoadY, firstLocal } from '../src/firstPlan'
import type { World } from '../src/world'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { createSim } from '../src/sim'
import { clearRoads } from '../src/clearance'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const streets = firstDisplay(clearRoads(world))

test('the Drake fork, bridge and south taper have continuous upward asphalt', () => {
  const road = new Batch(),
    paint = new Batch()
  firstSurface(road, paint, streets, (x, z) => city.ground(x, z, 2))
  assert.ok(road.idx.length > 3400 && paint.idx.length > 3000)
  let crown = 0
  for (let i = 0; i < road.idx.length; i += 3) {
    const [j, k, l] = road.idx.slice(i, i + 3).map((v) => 3 * v)
    const p = road.pos,
      x = p[j],
      z = p[j + 2]
    assert.ok((p[k + 2] - z) * (p[l] - x) - (p[k] - x) * (p[l + 2] - z) > 0)
    const { s, d } = firstLocal(x, z)
    if (s > 0 && s < 270) {
      assert.ok(Math.abs(firstRoadY(s, d) - p[j + 1]) < 0.001)
      crown++
    }
  }
  assert.ok(crown > 1000)
  for (const d of [-7.65, -4.59, -1.53, 1.53, 4.59, 7.65]) {
    let y = 9.9
    for (let i = -210; i < 2770; i++) {
      const p = firstAt(i / 10)
      const current = city.ground(p.x + p.dz * d, p.z - p.dx * d, y)
      assert.ok(Math.abs(current - y) < 0.1, [i, d, current, y].join())
      y = current
    }
  }
})

test('the old South First sidewalk chords are absent only from display geometry', () => {
  for (const q of [
    [-754, 1219.8],
    [-728.3, 1229.4],
  ]) {
    const has = (w: World) => w.sidewalks!.some((r) => r.p.some((p) => String(p) === String(q)))
    assert.ok(has(world) && !has(streets))
  }
  assert.deepEqual(world.roads[88].p[0], [-741.8, 1226.5])
  assert.deepEqual(world.roads[1215].p[0], [-822.8, 1467.2])
  assert.deepEqual(streets.roads[88].p[0], [-701.8, 1190.5])
})

test('old roadway saves keep the driver and the jumping passenger above the water', async () => {
  const sim = await createSim(world, ['driver', 'walker'])
  const v = sim.state.vehicles.find((v) => v.name === 'Sedan')!
  const old = { x: -800, z: 1385, y: 8.5 }
  Object.assign(v, old, { driver: 'driver' })
  Object.assign(sim.state.players.driver, old, { vehicle: v.id })
  Object.assign(sim.state.players.walker, old, { vy: 1.5, jumpFloor: 8.5, y: 9 })
  const save = JSON.parse(sim.save())
  delete save.firstRevision
  sim.load(JSON.stringify(save))
  const { walker, driver } = sim.state.players
  const vehicle = sim.state.vehicles.find((a) => a.id === v.id)!
  assert.equal(vehicle.y, driver.y)
  assert.ok(driver.y > 9 && Math.abs(driver.y - sim.ground(driver.x, driver.z)) < 0.001)
  assert.ok(Math.abs(walker.y - walker.jumpFloor! - 0.5) < 0.001)
  const current = sim.save()
  sim.load(current)
  assert.equal(sim.save(), current)
})
