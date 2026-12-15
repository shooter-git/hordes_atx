import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Mesh, MeshBasicMaterial, DoubleSide, Vector3, Raycaster } from 'three'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { avenueFrame } from '../src/congressStreet'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { seventhCuts, seventhOffset, seventhWalk, westSeventh } from '../src/seventhStreet'
import { profileStreets } from '../src/streetProfiles'
import type { World } from '../src/world'

const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(raw)
const display = profileStreets(clearRoads(raw), raw)
const road = display.roads[389]
const { at, local, len } = avenueFrame(road)

test('The west Seventh road matches both measured edges and returns to its City junctions', () => {
  assert.deepEqual(display.roads.filter(westSeventh), [raw.roads[389]])
  for (const s of [0, len])
    for (const d of [-8, 0, 8]) assert.ok(Math.abs(seventhOffset(s, d) - d) < 1e-6)
  for (const [u, n, s] of [
    [-154, 667.29, 680.36],
    [-149, 665.15, 680.46],
    [-142, 665.1, 680.6],
    [-128, 665.14, 683.4],
    [-92.2, 665.31, 683.79],
    [-54, 667.93, 680.92],
  ]) {
    for (const side of [-1, 1]) {
      const v = side < 0 ? n : s
      const [station, offset] = local(...avenue(u, v))
      assert.ok(Math.abs(seventhOffset(station, side * 8) + offset) < 0.01)
      assert.ok(inLane(display, ...avenue(u, v - side * 0.3)))
      assert.ok(!inLane(display, ...avenue(u, v + side * 0.4)))
    }
  }
  for (let i = 1; i < seventhCuts.length; i++) {
    const station = seventhCuts[i]
    assert.ok(station > seventhCuts[i - 1] && station - seventhCuts[i - 1] <= 1.501)
    for (const side of [-1, 1]) {
      const margin = side * (seventhOffset(station, 8 * side) - seventhOffset(station, 6.24 * side))
      assert.ok(margin > 0.19)
    }
  }
})

test('Stop 6314 has a continuous boarding area and a clear sidewalk behind both canopies', () => {
  const g = new Batch()
  seventhWalk(g, city.ground)
  for (let j = 0; j < g.idx.length; j += 3) {
    const [a, b, c] = g.idx.slice(j, j + 3).map((i) => new Vector3().fromArray(g.pos, i * 3))
    const normal = b.sub(a).cross(c.sub(a))
    assert.ok(normal.y >= -1e-8, 'pavement faces down at ' + j)
  }
  const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
  for (let u = -150.5; u <= -140.8; u += 0.25) {
    for (const v of [681.1, 681.4, 682.2, 683.2, 684.6, 685.2, 685.8]) {
      const [x, z] = avenue(u, v)
      const hit = new Raycaster(new Vector3(x, 80, z), new Vector3(0, -1, 0)).intersectObject(mesh)[0]
      const lift = hit?.point.y - city.ground(x, z)
      assert.ok(lift > 0.055 && lift < 0.18, [u, v, lift].join())
      assert.ok(!inLane(display, x, z) && !city.blocked(x, z, 0.3), [u, v].join())
    }
  }
  let beside = false
  lampSites(display, road, 1, (s, d, side) => {
    const [x, z] = at(s, -d),
      [u, v] = inAvenue(x, z)
    assert.ok(Math.abs(d - seventhOffset(s, 8 * side) - 0.58 * side) < 0.01)
    assert.ok(!inLane(display, x, z))
    assert.ok(u < -150.5 || u > -140.8 || v < 681 || v > 684)
    if (u > -140.8 && u < -132 && v > 681) beside = true
  })
  assert.ok(beside)
  mesh.geometry.dispose()
  mesh.material.dispose()
})
