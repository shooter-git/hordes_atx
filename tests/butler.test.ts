import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { avenue } from '../src/avenuePlan'
import { clearRoads } from '../src/clearance'
import { riverDisplay } from '../src/riverSurface'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import type { World } from '../src/world'
import {
  isTrailBridge,
  north,
  south,
  overlook,
  piers,
  spanHeight,
  trailBarrier,
  trailSoil,
} from '../src/butlerPlan'
import { butlerSpan, trailLanding } from '../src/butlerSpan'
import { riverBarrier } from '../src/riverGrade'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
test('Lower bridge, both approaches and rounded turnout share a continuous surface below Congress', () => {
  const g = new Batch(),
    lamp = new Batch()
  butlerSpan(g, lamp)
  assert.deepEqual(
    w.roads.flatMap((r, i) => (isTrailBridge(r) ? [i] : [])),
    [1454]
  )
  assert.ok(lamp.pos.length > 0)
  const mesh = g.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const [u, v] of [
    [-69, 1417],
    [-66, 1419.2],
    [-52, 1427],
    [-39, 1429.5],
    [-28, 1428.85],
    [-22, 1428],
    [-16, 1429],
    [-18, 1431],
    [-18, 1434],
  ]) {
    const [x, z] = avenue(u, v)
    assert.equal(city.ground(x, z, 2), spanHeight)
    assert.ok(!city.wet(x, z) && !riverBarrier(x, z, spanHeight, 0.32))
    ray.ray.origin.set(x, spanHeight + 1, z)
    assert.ok(ray.intersectObject(mesh).some((hit) => Math.abs(hit.point.y - spanHeight - 0.038) < 0.001))
  }
  assert.ok(city.ground(...avenue(-39, 1429.5)) > 12)
  for (const side of [north, south, overlook])
    for (const p of side) {
      const [x, z] = avenue(...p)
      assert.ok(trailBarrier(x, z, spanHeight, 0.32))
      assert.ok(!trailBarrier(x, z, 13, 0.32))
      assert.ok(trailSoil(x, z, 7) < spanHeight - 0.1)
    }
  mesh.geometry.dispose()
})
test('Trail ends match both concrete lips across the width and clear the fork at walking height', () => {
  for (const id of [1455, 1400]) {
    const road = w.roads[id]
    const landing = trailLanding(road, id === 1455 ? road.p.length - 1 : 1)!
    for (const side of [-road.w / 2, 0, road.w / 2]) {
      const [x, y, z] = landing.point(side)
      assert.ok(Math.abs(y - city.ground(x, z, 3.4)) < 0.05)
    }
  }
  const [[x, z], [a, b]] = w.roads[1426].p
  const rise = city.ground(a, b) - city.ground(x, z)
  assert.ok(rise > 0.05 && rise < 0.16)
  for (const [X, Z, Y] of [
    [-521.4, 1297.5, 4.57],
    [-522.6, 1292.4, 4.87],
    [-551.3, 1273.5, 7.355],
    [-538.6, 1270.6, 8.48],
    [-553.4, 1234.4, 11.74],
    [-461.4, 1281, 12.93],
  ]) {
    assert.ok(Math.abs(city.ground(X, Z) - Y) < 0.08)
  }
})
test('Saved boats clear the new supports with their riders and a second reload stays stable', async () => {
  const sim = await createSim(w, ['visitor'])
  const boat = sim.state.vehicles.find((v) => v.name === 'Kayak')!
  sim.state.vehicles = [boat]
  sim.state.zombies = []
  for (const p of piers) {
    const [x, z] = avenue(...p)
    if (!sim.water(x, z)) continue
    const saved = JSON.parse(sim.save())
    saved.riverRevision = 1
    Object.assign(saved.state.vehicles[0], { x, z, y: 0, driver: 'visitor' })
    Object.assign(saved.state.players.visitor, { x, z, y: 0, vehicle: boat.id })
    sim.load(JSON.stringify(saved))
    const v = sim.state.vehicles[0]
    assert.equal(v.y, 0)
    assert.ok(sim.water(v.x, v.z) && !riverBarrier(v.x, v.z, 0, 0.35))
    assert.equal(sim.state.players.visitor.x, v.x)
    assert.equal(sim.state.players.visitor.z, v.z)
    sim.load(sim.save())
    assert.deepEqual(sim.state.vehicles[0], v)
  }
})

test('Clearance fragments never draw the old 1.5 m walk over the widened Butler landing', () => {
  const source = clearRoads(w)
  const found = source.sidewalks!.find((r) => r.p[0][0] === -460.24 && r.p[0][1] === 1285.28)
  assert.ok(found)
  const view = riverDisplay(source)
  assert.ok(!view.sidewalks!.includes(found))
  assert.ok(view.roads.includes(w.roads[1398]))
  assert.ok(view.roads.includes(w.roads[1426]))
  assert.ok(source.sidewalks!.includes(found))
})
