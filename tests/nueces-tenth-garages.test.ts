import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, FrontSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createSim } from '../src/sim'
import { regency, regencyGrounds } from '../src/regency'
import { avenue, inAvenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { parkingSites, parkingLocal, parkingPoint } from '../src/parkingSites'
import { parkingInterior } from '../src/parkingInterior'
import { parkingMouth, openParking } from '../src/parkingCuts'
import { court, flats, parkingKey, returnGate } from '../src/parkingPlan'
import { nuecesTenthStreet } from '../src/nuecesTenthStreet'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
async function clear() {
  const sim = await createSim(world, ['p'])
  sim.state.zombies = []
  sim.state.infiltration = false
  return sim
}
for (const id of [court, flats]) {
  const site = parkingSites.find((p) => p.id === id)!
  const e = returnGate(site)!
  const point = (u: number, v: number) => parkingPoint(site, u, v)
  const outside = (d: number) =>
    e.side ? point(site.width / 2 + d, e.center) : point(e.center, site.length + d)
  test(id + ' both driveways meet the sidewalk without a second apron over the pavement', async () => {
    const sim = await clear()
    const walk = new Batch(),
      lot = new Batch(),
      liner = new Batch()
    nuecesTenthStreet(walk, lot, sim.ground)
    for (const b of [walk, lot]) openParking(b, [site], sim.ground)
    parkingMouth(liner, site, sim.ground)
    const meshes = [walk, lot, liner].map((b) => new MeshBVH(b.geo()))
    // A downward probe alone cannot see light through an exposed vertical edge.
    for (const second of [true, false]) {
      const reach = second ? (e.side ? 1.8 : 2) : 2.2
      const center = (d: number) => (second ? outside(d) : point(site.gate, -d))
      const [x, z] = center(reach)
      for (const sign of [-1, 1]) {
        const [X, Z] = center(reach + sign * 0.1)
        const ray = new Ray(
          new Vector3(X, sim.ground(x, z) + 0.023, Z),
          new Vector3(x - X, 0, z - Z).normalize()
        )
        assert.ok(meshes[2].raycastFirst(ray, FrontSide, 0.095, 0.105))
      }
    }
    for (const second of [true, false])
      for (let d = 0.04; d < 3.25; d += 0.061) {
        const [x, z] = second ? outside(d) : point(site.gate, -d)
        const y = sim.ground(x, z)
        const ray = new Ray(new Vector3(x, y + 1, z), new Vector3(0, -1, 0))
        const surfaces = meshes
          .map((mesh) => mesh.raycastFirst(ray, DoubleSide, 0, 1.3))
          .filter((s) => !!s)
        const detail = [second, d, surfaces.map((hit) => hit.point.y - y)].join(',')
        assert.equal(surfaces.length, 1, detail)
        assert.ok(Math.abs(surfaces[0].point.y - y) < 0.095, detail)
      }
  })
  test(
    id + ' return drive admits walkers, preserves deck across a save and lets them exit again',
    async () => {
      const sim = await clear()
      const shell = new Batch()
      parkingInterior(site, shell, new Batch(), sim.ground, true)
      const bvh = new MeshBVH(shell.geo())
      const [x, z] = outside(2.3)
      Object.assign(sim.state.players.p, sim.pos(x, z))
      const lane = e.side ? point(0.3, e.center) : point(e.center, site.length - 3.5)
      const inside = e.side ? point(0.3, 26) : point(e.center, 16)
      const go = ([X, Z]: number[]) => {
        const p = sim.state.players.p
        const dist = () => Math.hypot(X - p.x, Z - p.z)
        for (let i = 0; i < 480 && dist() > 0.09; i++) {
          const from = new Vector3(p.x, p.y + 1.62, p.z)
          sim.step({ p: { forward: 1, sprint: true, yaw: Math.atan2(X - p.x, p.z - Z) } })
          const delta = new Vector3(p.x, p.y + 1.62, p.z).sub(from)
          const n = delta.length()
          assert.ok(Math.abs(delta.y) < 0.15)
          assert.ok(!bvh.raycastFirst(new Ray(from, delta.normalize()), DoubleSide, 0, n))
          assert.ok(!sim.solid(p.x, p.y + 1.62, p.z))
        }
        assert.ok(dist() < 0.1, parkingLocal(site, p.x, p.z).join(','))
      }
      go(lane)
      go(inside)
      sim.load(sim.save())
      const p = sim.state.players.p
      assert.equal(p.roof, parkingKey(site))
      assert.ok(Math.abs(p.y - site.base - e.level * site.rise) < 0.01)
      go(lane)
      go(outside(2.3))
      assert.equal(p.roof, '')
    }
  )
  test(id + ' a runner can turn off the return driveway and reach the correct floor', async () => {
    const sim = await clear()
    const [x, z] = outside(2),
      [X, Z] = point(3, 14)
    const p = sim.state.players.p
    Object.assign(p, { x: X, y: site.base + site.rise * e.level, z: Z, roof: parkingKey(site) })
    const runner = sim.spawn(sim.pos(x, z), '', 'runner', true)
    for (let i = 0; i < 1600 && p.hp === 100; i++) sim.step()
    assert.ok(p.hp < 100, parkingLocal(site, runner.x, runner.z).join(','))
    assert.equal(runner.roof, p.roof)
    assert.ok(Math.abs(runner.y - p.y) < 0.09)
  })
}
test('The recessed garage corners and swimming pool stop walkers but leave air above their roofs', async () => {
  const sim = await clear()
  for (const [u, v, h] of [
    [-635, 288, 25.18],
    // The first four metres follow the higher W Eleventh sill.
    [-623.7, 248, 25.71],
    [-652, 278, 23.05],
    [-629, 272, 31.92],
  ]) {
    const [x, z] = avenue(u, v)
    assert.ok(sim.blocked(x, z), String([u, v]))
    assert.ok(sim.solid(x, h - 0.01, z), String([u, v, h]))
    assert.ok(!sim.solid(x, h + 0.06, z), String([u, v, h]))
  }
})

test('Keep the south path through the hedge open and close the wall beside the upper ramp', async () => {
  const sim = await clear()
  const g = new Batch()
  let sides = 0
  regencyGrounds(new Batch(), sim.ground, true, {
    shrub([x, , z], r) {
      const [u, v] = inAvenue(x, z)
      if (v > 330 && u > -690 && u < -678) {
        assert.ok(u + 1.6 * r < -686 || u - 1.6 * r > -684.76)
        sides |= u < -686 ? 1 : 2
      }
    },
  })
  assert.equal(sides, 3)
  regency(
    sim.world.buildings.find((b) => b.id === flats)!,
    g,
    sim.ground,
    true
  )
  const wall = new MeshBVH(g.geo())
  const [dx, dz] = avenue(0, -1)
  for (let u = -656.97; u < -655.62; u += 0.095) {
    const [x, z] = avenue(u, 332)
    assert.ok(
      wall.raycastFirst(new Ray(new Vector3(x, 24.65, z), new Vector3(dx, 0, dz)), DoubleSide, 0, 1.8),
      String(u)
    )
  }
})
