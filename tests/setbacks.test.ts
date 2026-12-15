import { plant } from '../src/roofPlan'
import { createSim } from '../src/sim'
import { roomStyle } from '../src/rooms'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { Raycaster, Vector3 } from 'three'
import { City, within } from '../src/city'
import { Batch } from '../src/mesh'
import { setbacks, steppedBuilding } from '../src/setbacks'
import { constructionCut, worksiteFloor, convention, conventionWorks } from '../src/works'
import type { World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
city.addAccess()
function model(id: string, near: boolean) {
  const b = w.buildings.find((r) => r.id === id)!
  const g = new Batch(),
    light = new Batch(),
    walls = new Batch(),
    probes: number[] = []
  const x = (Math.min(...b.p.map((p) => p[0])) + Math.max(...b.p.map((p) => p[0]))) / 2
  const z = (Math.min(...b.p.map((p) => p[1])) + Math.max(...b.p.map((p) => p[1]))) / 2
  if (id === convention) conventionWorks(b, city.ground, g, light, near)
  else assert.ok(steppedBuilding(b, city.ground(x, z), city.ground, near, walls, g, light, probes, 0.3))
  assert.equal(probes.length * 3, walls.pos.length * 2)
  for (const mesh of [g, light, walls]) {
    assert.ok(mesh.pos.every(Number.isFinite) && mesh.rgb.every(Number.isFinite))
    assert.ok(mesh.idx.every((i) => i >= 0 && 3 * i < mesh.pos.length))
  }
  return { g, light, walls, b }
}
test('twenty-one surveyed lots preserve the plant entrance and the survey peaks at both distances', () => {
  const ids = Object.keys(setbacks)
  assert.equal(ids.length, 21)
  assert.equal(Object.values(setbacks).flat().length, 146)
  assert.deepEqual(
    city.access.filter((a) => ids.includes(a.id) || a.id === convention).map((a) => a.id),
    [plant]
  )
  for (const id of ids)
    for (const near of [false, true]) {
      const { g, light, walls, b } = model(id, near)
      const expected = Math.max(...setbacks[id].map((s) => s.top))
      let peak = 0
      for (const m of [g, light, walls])
        for (let i = 1; i < m.pos.length; i += 3) peak = Math.max(peak, m.pos[i])
      assert.ok(Math.abs(peak - expected) < 0.08, id + ' peak ' + peak + ' expected ' + expected)
      for (const [i, l] of setbacks[id].entries()) {
        if (i === 0) continue
        assert.ok(l.parent < i && l.parent >= 0 && l.top > setbacks[id][l.parent].top)
        const ring = setbacks[id][l.parent].p ?? b.p
        for (const [u, v] of l.p!) assert.ok(within(u, v, ring, 0.002), id + ' support ' + i)
      }
    }
})
test('the Congress skylight, curved west roof and Fairmont spire keep distinct profiles', () => {
  for (const near of [false, true])
    for (const id of ['570352', '734506', '718540']) {
      const { g, light } = model(id, near)
      const meshes = [g, light].filter((b) => b.idx.length).map((m) => m.mesh())
      const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
      const roof = (x: number, z: number) => {
        ray.ray.origin.set(x, 250, z)
        return ray.intersectObjects(meshes)[0].point.y
      }
      if (id === '718540') {
        assert.ok(Math.abs(roof(170.976, 1353.959) - 188.85) < 0.02)
        assert.ok(roof(171, 1409) < 51)
        continue
      }
      const p = setbacks[id].at(-1)!.p!
      const level = (q: number) =>
        roof(
          ...([0, 1].map((k) => (p[0][k] + p[3][k]) * 0.5 + (p[1][k] - p[0][k]) * q) as [number, number])
        )
      for (const t of [0.1, 0.25, 0.5, 0.75, 0.9]) {
        const expected =
          id === '570352'
            ? 107.9 - 11.2 * Math.abs(0.5 - t)
            : 105.82 + Math.sqrt(15.97 ** 2 - ((t - 0.5) * 25.9) ** 2)
        assert.ok(Math.abs(level(t) - expected) < 0.12, id + ' at ' + t)
      }
    }
})
test('the convention worksite contains all cut triangles, three cranes and no old hall', () => {
  for (const near of [true, false]) {
    const { g, light, b, walls } = model(convention, near)
    assert.equal(walls.idx.length, 0)
    assert.equal(light.idx.length, 6 * newSphereCount())
    const high = new Set<number>()
    for (let i = 1; i < g.pos.length; i += 3) if (g.pos[i] > 60) high.add(Math.round(g.pos[i]))
    for (const h of [71, 79, 91]) assert.ok(high.has(h))
    let count = 0
    for (let x = -120; x < 220; x += 10)
      for (let z = 980; z < 1420; z += 10) {
        for (const triangle of [
          [0, 2, 1],
          [2, 3, 1],
        ]) {
          if (constructionCut(triangle, 2, x, z).length) continue
          count++
          for (const v of triangle) assert.ok(within(x + (v % 2) * 10, z + Math.floor(v / 2) * 10, b.p))
        }
      }
    assert.equal(count, 532)
  }
  function newSphereCount() {
    const marker = new Batch()
    marker.oval(0xffffff, 0, 0, 0, 1, 1, 1)
    return marker.idx.length
  }
})

test('worksite stays covered without the streamed building group', () => {
  const floor = new Batch()
  worksiteFloor(floor, city.ground)
  const surface = floor.mesh()
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const [x, z] of [
    [51, 1228],
    [38, 1263],
    [56, 1147],
  ]) {
    ray.ray.origin.set(x, 120, z)
    const hit = ray.intersectObject(surface)[0]
    assert.ok(hit && Math.abs(hit.point.y - 2) < 0.001)
  }
})

test('Spring occupies the southeast corner and the lower plant tier supports every accessible sample', () => {
  const room = city.access.find((a) => a.id === plant)!
  assert.equal(roomStyle(room), 'workshop')
  assert.equal(room.roofY, 19.77)
  assert.equal(room.roofX, room.x)
  assert.equal(room.roofZ, room.z)
  const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0))
  for (const near of [false, true]) {
    const office = model(plant, near).g.mesh()
    const tower = model('190232', near).g.mesh()
    const height = (mesh: typeof office, x: number, z: number) => {
      ray.ray.origin.set(x, 180, z)
      return ray.intersectObject(mesh)[0]?.point.y
    }
    assert.ok(Math.abs(height(tower, -1342, 647) - 143.05) < 0.01)
    assert.ok(Math.abs(height(tower, -1343, 558) - 25.46) < 0.01)
    const probes = [
      [-492.75, 1773.25, 14.66],
      [-418.25, 1800.75, 29.81],
      [-412.75, 1729.25, 19.77],
    ]
    for (const [x, z, h] of probes) {
      assert.ok(Math.abs(height(office, x, z) - h) < 0.01)
      assert.equal(city.onRoof(x, z, plant), h === room.roofY)
    }
    let n = 0
    for (let x = -538; x < -310; x += 3)
      for (let z = 1660; z < 1870; z += 3) {
        if (!city.onRoof(x, z, plant)) continue
        assert.ok(Math.abs(height(office, x, z) - room.roofY) < 0.01, [x, z].join(','))
        n++
      }
    assert.ok(n > 1100)
    assert.ok(city.onRoof(room.x, room.z, plant))
  }
  const along = (x: number, z: number, y: number, id = '') =>
    city.visible({ x: x - 2, z, y }, { x: x + 2, z, y }, id)
  assert.ok(along(-492.75, 1773.25, 16))
  assert.ok(!along(-404, 1810, 26, plant))
  assert.ok(along(-404, 1810, 30))
  assert.ok(along(-1343, 558, 60))
  assert.ok(!along(-1342, 647, 60))
})
test('old printing plant saves retain jump velocity and move only unsupported visitors', async () => {
  const sim = await createSim(w, ['standing', 'jumper', 'outside'])
  const room = sim.access.find((a) => a.id === plant)!
  const { standing, jumper, outside } = sim.state.players
  Object.assign(standing, { roof: plant, x: room.x + 1, z: room.z, y: room.y + 30.11 })
  Object.assign(jumper, { roof: plant, x: -418.25, z: 1800.75, y: room.y + 30.91, vy: -2.4 })
  const prior = JSON.stringify(outside)
  sim.load(sim.save())
  const a = sim.state.players
  assert.equal(a.standing.x, room.x + 1)
  assert.equal(a.standing.y, room.roofY)
  assert.equal(a.jumper.x, room.roofX)
  assert.equal(a.jumper.z, room.roofZ)
  assert.ok(Math.abs(a.jumper.y - room.roofY - 0.8) < 1e-7)
  assert.equal(a.jumper.vy, -2.4)
  assert.equal(JSON.stringify(a.outside), prior)
  const saved = sim.save()
  sim.load(saved)
  assert.equal(sim.save(), saved)
  sim.step({ standing: { use: true } })
  assert.equal(sim.state.players.standing.inside, plant)
})
