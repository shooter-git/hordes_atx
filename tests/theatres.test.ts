import { Raycaster, Vector3 } from 'three'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { corridor, corridorDetail } from '../src/corridor'
import { Batch } from '../src/mesh'
import { signLamps, rects, cityLamps } from '../src/signArt'
import { createSim, vehicles } from '../src/sim'
import { profileStreets } from '../src/streetProfiles'
import { groundLots, onFront, takeoutWalls } from '../src/theatrePlan'
import type { World, Point } from '../src/world'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const building = (id: string) => world.buildings.find((b) => b.id === id)!
const block = building('651841')
const lots = groundLots(block.p)
const width = ([a, b]: Point[]) => Math.hypot(a[0] - b[0], a[1] - b[1])
test('recessed entrances follow the surveyed canopy edges and open both theatre sidewalks', () => {
  for (const [i, j, d] of [
    [1, 4, 3.5],
    [2, 8, 3.63],
    [3, 10, 0.19],
    [4, 12, 3.56],
  ]) {
    const [x, z] = block.p[j],
      dx = block.p[j + 1][0] - x,
      dz = block.p[j + 1][1] - z
    const p = lots[i]
    for (const [a, b] of p.slice(0, 2)) {
      assert.ok(Math.abs(((a - x) * dz - (b - z) * dx) / Math.hypot(dx, dz) - d) < 1e-6)
    }
    for (let t = 0.6; t < width(p) - 0.6; t += 0.2) {
      const walk = onFront(p, t, 2.18)
      assert.equal(city.blocked(...walk), false, 'walk at ' + walk)
      if (i <= 2) assert.ok(within(...walk, block.p))
      assert.ok(city.blocked(...onFront(p, t, -0.1)))
    }
  }
  for (const [x, z] of [
    [-208.55, 593.909],
    [-208.65, 599.629],
    [-209.058, 601.754],
    [-205.309, 591.738],
    [-926.823, 2853.869],
  ]) {
    assert.ok(city.blocked(x, z), 'post or counter at ' + x + ' ' + z)
  }
  const p = takeoutWalls(building('507047').p).slice(2, 4)
  for (let t = 0.7; t < width(p) - 0.7; t += 0.18)
    assert.equal(city.blocked(...onFront(p, t, 1.31)), false)
})
function meshes(id: string, near = true) {
  const b = building(id),
    g = new Batch(),
    light = new Batch()
  corridor(b, g, light, 0, city.ground, near)
  return { g, light }
}
test('all four marquee ties end in solid anchors and the blade reaches the surveyed upper tip', () => {
  const { g } = meshes('651841')
  for (const i of [1, 2]) {
    const p = lots[i],
      y = (city.ground(...p[0]) + city.ground(...p[1])) / 2
    const t = i === 2 ? width(p) / 2 : 5.4
    const exists = (u: number, h: number, d: number, r: number) => {
      const [x, z] = onFront(p, u, d)
      let n = 0
      for (let j = 0; j < g.pos.length; j += 3)
        if (Math.hypot(g.pos[j] - x, g.pos[j + 1] - y - h, g.pos[j + 2] - z) < r) n++
      return n
    }
    for (const s of [-1, 1]) {
      const a = t + s * (i === 2 ? 17.95 : 10.2) * 0.315
      const ends =
        i === 2
          ? [
              [4.56, 3.16],
              [6.27, 0.93],
            ]
          : [
              [4.25, 2],
              [6.91, 0.11],
            ]
      for (const [h, d] of ends)
        assert.ok(exists(a, h, d, 0.064) >= 12, 'tie end ' + i + ' ' + a + ' ' + h)
    }
    if (i === 2) for (const s of [-1, 1]) assert.ok(exists(t + s * 0.29, 22.5, 2.53, 0.003) >= 1)
  }
})
test('South Congress awnings, seating, light strings and hardscape clear the road on both blocks', () => {
  const streets = profileStreets(clearRoads(world), world)
  for (const id of ['484073', '507047']) {
    const { g, light } = meshes(id),
      extra = new Batch()
    corridorDetail(building(id), extra, city.ground, streets)
    for (const geom of [g, light, extra]) {
      for (let i = 0; i < geom.pos.length; i += 3) {
        const x = geom.pos[i],
          z = geom.pos[i + 2]
        assert.ok(!inLane(streets, x, z), 'in road ' + x + ' ' + z)
        if (geom === light && geom.uv[(2 * i) / 3] >= 0)
          assert.ok(geom.pos[i + 1] - city.ground(x, z) > 2.3)
      }
    }
  }
})
test('both sides of the Congress signs share one lamp draw with valid mip gutters', () => {
  for (const id of ['651841', '484073', '507047']) {
    const { light } = meshes(id)
    const n = light.uv.filter((u, i) => i % 2 === 0 && u < -0.5).length
    assert.equal(n / 4, id === '651841' ? 15 : 4)
    for (let i = 0; i < light.uv.length; i += 2)
      if (light.uv[i] < -0.5) {
        assert.ok(light.uv[i] > -2 && light.uv[i] < -1)
        assert.ok(light.uv[i + 1] > 0 && light.uv[i + 1] < 1)
      }
    const night = { value: 0 }
    assert.notEqual(signLamps(light, night), cityLamps)
    assert.equal(signLamps(meshes(id, false).light, night), cityLamps)
  }
})
test('old porch saves restore walkers and occupied vehicles to free ground once', async () => {
  const sim = await createSim(world, ['first', 'second'])
  const { players, vehicles: cars, zombies } = sim.state
  const post = sim.pos(-208.55, 593.909)
  const patio = building('484073').p
  const table = sim.pos(...onFront([patio[5], patio[0]], 5.44, 2.57))
  Object.assign(players.first, post, { y: post.y + 0.44, vy: -0.7 })
  const car = cars[0]
  Object.assign(car, table, { driver: 'second' })
  Object.assign(players.second, table, { vehicle: car.id })
  Object.assign(zombies[0], table, { inside: '', roof: '' })
  sim.load(sim.save())
  const { players: p, vehicles: v, zombies: z } = sim.state
  assert.equal(sim.blocked(p.first.x, p.first.z), false)
  assert.ok(Math.abs(p.first.y - sim.ground(p.first.x, p.first.z) - 0.44) < 1e-6)
  assert.equal(p.first.vy, -0.7)
  assert.equal(sim.blocked(v[0].x, v[0].z, vehicles[v[0].name].r), false)
  assert.equal(sim.blocked(z[0].x, z[0].z), false)
  assert.equal(p.second.x, v[0].x)
  assert.equal(p.second.z, v[0].z)
  const save = sim.save()
  sim.load(save)
  assert.ok(save === sim.save())
})

test('street camera stops clear of the frames and glass at both pizzeria entrances', () => {
  for (const id of ['484073', '507047']) {
    const p = building(id).p
    const front = id === '484073' ? [p[5], p[0]] : takeoutWalls(p).slice(2, 4)
    const forms = meshes(id).g.mesh()
    for (const t of [0.2, 1.1, 1.67, 2.24, 3.14]) {
      const [x, z] = onFront(front, t, 0.35),
        [a, b] = onFront(front, t, 0)
      assert.ok(city.blocked(...onFront(front, t, 0.3499)))
      const ray = new Raycaster(
        new Vector3(x, city.ground(x, z) + 1.65, z),
        new Vector3(a - x, 0, b - z).normalize()
      )
      const [hit] = ray.intersectObject(forms)
      assert.ok(hit && hit.distance > 0.045 && hit.distance < 0.17, id + ' ' + t + ' ' + hit?.distance)
    }
  }
})

test('Each address and marquee has its own atlas cell with a mipmap gutter', () => {
  const cells = Object.entries(rects)
  for (const [i, [name, [x, y, w, h]]] of cells.entries()) {
    assert.ok(x >= 8 && y >= 8 && x + w <= 1536 - 8 && y + h <= 1024 - 8, name)
    for (const [other, [X, Y, W, H]] of cells.slice(i + 1)) {
      assert.ok(
        x + w + 8 <= X || X + W + 8 <= x || y + h + 8 <= Y || Y + H + 8 <= y,
        name + ' overlaps ' + other
      )
    }
  }
})
