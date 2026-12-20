import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import type { World } from '../src/world'
import { Batch } from '../src/mesh'
import { ninthNorth } from '../src/ninthNorth'
import {
  ninthTop,
  isNinthNorth,
  flights,
  height,
  stairPoint,
  bay,
  celia,
  hood,
  twins,
  pediment,
  timber,
} from '../src/ninthNorthPlan'
import { avenue } from '../src/avenuePlan'
import { city, down } from './lavacaChecks'
import { createSim } from '../src/sim'
import { parkingSites, parkingPoint } from '../src/parkingSites'
import { parkingKey, gateFloor } from '../src/parkingPlan'
import { openParking, parkingMouth } from '../src/parkingCuts'
import { parkingInterior } from '../src/parkingInterior'
import { middlePaving } from '../src/middlePaving'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const sources = world.buildings.filter((b) => isNinthNorth(b.id))
const site = parkingSites.find((s) => s.id === celia)!
const samples: Record<string, number[][]> = {
  [bay]: [
    [-684.3784, 378.6333],
    [-688.94, 380.1],
    [-683, 380.68],
    [-689, 387.61],
  ],
  [timber]: [
    [-668.61, 379.12],
    [-668, 376.93],
  ],
  [pediment]: [
    [-654.1, 366],
    [-658.31, 367],
  ],
  [hood]: [
    [-690, 363.77],
    [-691.12, 368],
    [-689.71, 369.76],
  ],
  [twins]: [
    [-670.62, 360.2],
    [-674.64, 365.6],
    [-672.2, 366.81],
  ],
  [celia]: [
    [-617, 362],
    [-641.36, 381],
  ],
}
for (const near of [false, true])
  test('West Tenth sloping roofs and individual treads agree with movement, near=' + near, () => {
    assert.equal(sources.length, 6)
    for (const b of sources) {
      const g = new Batch()
      ninthNorth(b, g, city.ground, near, 0.41, new Batch())
      assert.ok(g.pos.every(Number.isFinite))
      assert.equal(g.pos.length * 2, g.uv.length * 3)
      const mesh = new MeshBVH(g.geo())
      const cast = (x: number, z: number, y: number) =>
        mesh.raycastFirst(new Ray(new Vector3(x, y, z), down), DoubleSide)?.point.y
      for (const [u, v] of samples[b.id]) {
        const [x, z] = avenue(u, v),
          y = ninthTop(b.id, u, v)
        const h = cast(x, z, 44)!
        assert.ok(Math.abs(h - y) < 0.013, [b.id, u, v, h, y].join())
        assert.ok(Math.abs(city.roofTop(x, z, 44)!.y - y) < 0.014, [b.id, x, z].join())
      }
      for (const s of flights.filter((s) => s.id === b.id))
        for (let i = 0; i < s.n; i++)
          for (const t of [-0.32, 0, 0.32]) {
            const [x, z] = stairPoint(s, s.w * t, (s.run * (i + 0.5)) / s.n)
            const h = height(s, i)
            assert.ok(Math.abs(city.ground(x, z) - h) < 0.011, [s.id, i, t].join())
            assert.ok(Math.abs(cast(x, z, h + 1.74)! - h) < 0.012, [s.id, i, t].join())
          }
    }
  })
test('Celia’s Court driveway has a continuous surface and clear headroom across the raised gate', () => {
  const g = new Batch(),
    walk = new Batch(),
    lot = new Batch()
  ninthNorth(
    sources.find((b) => b.id === celia)!,
    g,
    city.ground,
    true
  )
  middlePaving(world.buildings, walk, lot, city.ground)
  for (const layer of [g, walk, lot]) openParking(layer, [site], city.ground)
  parkingMouth(g, site, city.ground)
  parkingInterior(site, g, new Batch(), city.ground, true)
  const meshes = [g, walk, lot].map((layer) => new MeshBVH(layer.geo()))
  for (const u of [-2.67, -1.68, 0, 1.74, 2.68])
    for (let d = -2.96; d < 3.81; d += 0.073) {
      const [x, z] = parkingPoint(site, u, d)
      const y =
        d < 0
          ? city.ground(x, z)
          : gateFloor(site, city.ground) +
            (site.base - gateFloor(site, city.ground)) * Math.min(d / site.apron!, 1)
      const ray = new Ray(new Vector3(x, y + 1.92, z), down)
      const hits = meshes.map((mesh) => mesh.raycastFirst(ray, DoubleSide, 0, 2.17)).filter((h) => !!h)
      assert.equal(hits.length, 1, [u, d, hits.map((h) => h.point.y)].join())
      assert.ok(Math.abs(hits[0].point.y - y) < 0.093, [u, d, y, hits[0].point.y].join())
    }
})
test('An infected guard starts inside 908 Nueces and a runner can pursue through its gate', async () => {
  const sim = await createSim(world, ['p'])
  assert.ok(sim.state.zombies.some((z) => z.roof === parkingKey(site)))
  sim.state.zombies = []
  sim.state.infiltration = false
  const [x, z] = parkingPoint(site, 0, -2.53),
    [X, Z] = parkingPoint(site, 0, 12)
  const p = sim.state.players.p
  Object.assign(p, { x: X, y: site.base, z: Z, roof: parkingKey(site) })
  const runner = sim.spawn(sim.pos(x, z), '', 'runner', true)
  for (let i = 0; i < 950 && p.hp === 100; i++) sim.step()
  assert.ok(p.hp < 100)
  assert.equal(runner.roof, p.roof)
  assert.ok(Math.abs(runner.y - p.y) < 0.09)
})
