import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { createSim, type Simulation } from '../src/sim'
import { countyGarage } from '../src/garagePlan'
import { Batch } from '../src/mesh'
import { parkingSites, parkingLocal, parkingPoint, type ParkingSite } from '../src/parkingSites'
import { parkingInterior } from '../src/parkingInterior'
import { gateFloor, levelAt, parkingKey, rampCenter, slabThickness } from '../src/parkingPlan'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const down = new Vector3(0, -1, 0)
function position(site: ParkingSite, u: number, v: number, y: number) {
  const [x, z] = parkingPoint(site, u, v)
  return { x, z, y }
}
function model(sim: Simulation, site: ParkingSite, near: boolean) {
  const g = new Batch(),
    light = new Batch()
  parkingInterior(site, g, light, sim.ground, near)
  assert.ok(light.pos.length > 0)
  assert.ok(g.pos.every(Number.isFinite))
  return new MeshBVH(g.geo())
}
async function scenario() {
  const sim = await createSim(world, ['p'])
  sim.state.infiltration = false
  sim.state.zombies = []
  return sim
}
test('Garage sentries start on walkable decks and stay cleared after a save', async () => {
  const sim = await createSim(world, ['p'])
  assert.equal(sim.parking.active.length, parkingSites.length)
  assert.ok(sim.state.zombies.some((m) => m.roof === countyGarage && !m.inside))
  for (const site of parkingSites) {
    const sentries = sim.state.zombies.filter((m) => m.roof === parkingKey(site))
    assert.equal(sentries.length, site.levels >= 7 || site.crew === 2 || site.id === '674970' ? 2 : 1, site.id)
    const [x, z] = parkingPoint(site, site.gate, -2)
    const entrance = sentries.find((m) => Math.abs(parkingLocal(site, m.x, m.z)[1] - 3.8) < 0.01)!
    assert.ok(
      sim.visible({ x, z, y: sim.ground(x, z) + 1.62 }, { ...entrance, y: entrance.y + 1.4 }),
      site.id
    )
    for (const m of sentries) {
      assert.equal(sim.parking.at(m.x, m.z), site)

      assert.ok(sim.solid(m.x, m.y - 0.09, m.z) && !sim.solid(m.x, m.y + 1.62, m.z))
    }
  }
  sim.state.zombies = []
  sim.load(sim.save())
  assert.equal(sim.state.zombies.length, 0)
})
for (const site of parkingSites.filter((p, i) => i < 3 || p.entryLevel || p.building))
  test('Walk the gate and every ramp in both directions at ' + site.id, async () => {
    const sim = await scenario(),
      meshes = [true, false].map((near) => model(sim, site, near))
    const start = position(site, site.gate, -2, 0)
    Object.assign(sim.state.players.p, start, { y: sim.ground(start.x, start.z) })
    const walk = (u: number, v: number) => {
      const p = sim.state.players.p,
        [x, z] = parkingPoint(site, u, v)
      const distance = () => Math.hypot(p.x - x, p.z - z)
      for (let t = 0; t < 1200 && distance() > 0.085; t++) {
        const before = new Vector3(p.x, p.y + 1.62, p.z)
        sim.step({ p: { forward: 1, sprint: true, yaw: Math.atan2(x - p.x, p.z - z) } })
        const [U, V] = parkingLocal(site, p.x, p.z),
          here = [U, V, p.y].map((a) => a.toFixed(2)).join(',')
        assert.ok(!sim.solid(p.x, p.y + 1.62, p.z), 'eye blocked at ' + here)
        assert.ok(Math.abs(p.y + 1.62 - before.y) < 0.16, 'abrupt step at ' + here)
        const travel = new Vector3(p.x, p.y + 1.62, p.z).sub(before)
        const d = travel.length(),
          path = new Ray(before, travel.normalize())
        if (V < 0) continue
        assert.equal(p.roof, parkingKey(site))
        assert.equal(p.inside, '')
        for (const mesh of meshes) {
          assert.ok(!mesh.raycastFirst(path, DoubleSide, 0, d), 'walked through wall at ' + here)
          if (V < 0.01) continue
          const foot = mesh.raycastFirst(new Ray(new Vector3(p.x, p.y + 1.62, p.z), down), DoubleSide)
          assert.ok(
            foot && Math.abs(foot.point.y - p.y) < 0.035,
            'deck mismatch at ' + here + ' vs ' + foot?.point.y
          )
        }
      }
      assert.ok(distance() < 0.09, 'stuck at ' + parkingLocal(site, p.x, p.z) + ' toward ' + [u, v])
      return p.y
    }
    const rear = site.length - 2.5,
      front = 4,
      x = rampCenter(site)
    walk(site.gate, front)
    if (site.levels === 1) {
      walk(site.gate, rear)
      walk(0, rear)
      walk(0, front)
    }
    const street = site.entryLevel ?? 0
    if (street) walk(0, front)
    for (let k = street - 1; k >= 0; k--) {
      walk(0, rear)
      walk(x, rear)
      walk(x, front)
      assert.ok(Math.abs(walk(0, front) - site.base - site.rise * k) < 0.01)
    }
    for (let k = 1; k < site.levels; k++) {
      walk(x, front)
      walk(x, rear)
      walk(0, rear)
      assert.ok(Math.abs(walk(0, front) - site.base - site.rise * k) < 0.01)
    }
    sim.load(sim.save())
    const p = sim.state.players.p
    assert.equal(p.roof, parkingKey(site))
    const floor = p.y
    for (let j = 0; j < 64; j++) {
      sim.step({ p: { jump: !j } })
      assert.ok(p.y + 1.76 <= floor + site.rise - slabThickness + 0.001)
    }
    assert.equal(p.y, floor)
    for (let k = site.levels - 2; k >= street; k--) {
      walk(0, rear)
      walk(x, rear)
      walk(x, front)
      assert.ok(Math.abs(walk(0, front) - site.base - site.rise * k) < 0.01)
    }
    walk(site.gate, front)
    walk(site.gate, -2)
    assert.equal(p.roof, '')
  })
const site = parkingSites.find((p) => p.levels > 1)!
test('A saved runner pursues a player on another deck without attacking through concrete', async () => {
  const sim = await scenario(),
    roof = parkingKey(site)
  const a = position(site, 0, 12, site.base),
    b = { ...a, y: a.y + site.rise }
  Object.assign(sim.state.players.p, b, { roof })
  const runner = sim.spawn(a, '', 'runner', true)
  runner.roof = roof
  const eyes = { ...a, y: a.y + 1.6 }
  assert.ok(!sim.visible(eyes, { ...b, y: b.y + 1.6 }, roof))
  assert.ok(sim.visible(eyes, position(site, 0, 19, eyes.y), roof))
  assert.ok(!sim.visible(eyes, position(site, rampCenter(site), 12, eyes.y), roof))
  for (let t = 0; t < 200; t++) sim.step()
  sim.load(sim.save())
  const m = sim.state.zombies[0],
    p = sim.state.players.p
  assert.equal(m.roof, roof)
  assert.equal(p.hp, 100)
  const chase = () => {
    const hp = p.hp
    for (let t = 0; t < 6000 && hp === p.hp; t++) sim.step()
    assert.ok(p.hp < hp, 'runner stopped at ' + parkingLocal(site, m.x, m.z) + ' y=' + m.y)
    assert.ok(Math.abs(m.y - p.y) < 0.09)
  }
  chase()
  Object.assign(p, a, { hp: 100 })
  chase()
})

test('Every registered opening admits and releases a player from the street', async () => {
  const sim = await scenario(),
    p = sim.state.players.p
  for (const site of parkingSites)
    for (const side of [0, -1, 1]) {
      const [x, z] = parkingPoint(site, site.gate + side * (site.span / 2 - 0.66), -2)
      Object.assign(p, { x, z, vy: 0, y: sim.ground(x, z) })
      const yaw = Math.atan2(site.dx, -site.dz)
      for (const forward of [1, -1]) {
        for (let i = 0; i < 45; i++) {
          const old = p.y
          sim.step({ p: { yaw, forward, sprint: true } })
          assert.ok(Math.abs(old - p.y) < 0.16, site.id)
          assert.ok(!sim.solid(p.x, p.y + 1.62, p.z), site.id)
        }
        assert.equal(p.roof, forward > 0 ? parkingKey(site) : '', site.id)
      }
      assert.ok(Math.hypot(p.x - x, p.z - z) < 0.1, site.id)
    }
})
test('A pistol fires through an open bay and a runner follows the player outside', async () => {
  const sim = await scenario(),
    p = sim.state.players.p
  const [x, z] = parkingPoint(site, site.gate, -2)
  Object.assign(p, { x, z, y: sim.ground(x, z) })
  const m = sim.spawn(position(site, site.gate, 4, site.base), '', 'runner', true)
  m.roof = parkingKey(site)
  const yaw = Math.atan2(site.dx, -site.dz)
  const pitch = Math.atan2(m.y + 1.05 - p.y - 1.62, 6)
  const hp = m.hp
  sim.step({ p: { yaw, pitch, fire: true } })
  for (let i = 0; i < 10; i++) sim.step()
  assert.ok(m.hp < hp && m.hp > 0)
  for (let i = 0; i < 300 && p.hp === 100; i++) sim.step()
  assert.equal(m.roof, '')
  assert.ok(p.hp < 100)
})

for (const site of parkingSites.filter((p) => p.entryLevel))
  test('A runner follows a retreat from the basement to the street at ' + site.id, async () => {
    const sim = await scenario()
    const roof = parkingKey(site),
      entry = gateFloor(site, sim.ground)
    const start = position(site, 0, 12, site.base)
    Object.assign(sim.spawn(start, '', 'runner', true), start, { roof })
    const [x, z] = parkingPoint(site, site.gate, -2.7)
    Object.assign(sim.state.players.p, { x, z, y: sim.ground(x, z) })
    const seen = new Set<number>()
    for (let i = 0; i < 16000; i++) {
      if (i === 201) sim.load(sim.save())
      const m = sim.state.zombies[0],
        p = sim.state.players.p
      if (m.roof === roof) {
        const [u, v] = parkingLocal(site, m.x, m.z)
        seen.add(levelAt(site, u, v, m.y, entry))
      }
      if (p.hp < 100) {
        assert.equal(seen.size, site.levels)
        assert.ok(Math.abs(m.y - p.y) < 0.17)
        return
      }
      sim.step()
    }
    assert.fail('lost pursuit before reaching the street')
  })
