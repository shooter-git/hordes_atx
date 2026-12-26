import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { bedCut, bedTerrain, courses, inBed, pitch, stream } from '../src/creekBeds'
import { creekStreets } from '../src/creekStreets'
import { createSim } from '../src/sim'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)

test('The drawn land is dug to the ground that is walked on', () => {
  // A level tile over Shoal Creek at Ninth.
  const [x, z, dx, dz] = [-1180, 60, 24, 24],
    position = new Float32Array((dx + 1) * (dz + 1) * 3),
    fine: number[] = []
  for (let j = 0; j <= dz; j++)
    for (let i = 0; i <= dx; i++) position.set([x + i * 10, 50, z + j * 10], (j * (dx + 1) + i) * 3)
  for (let j = 0; j < dz; j++)
    for (let i = 0; i < dx; i++) {
      const k = j * (dx + 1) + i
      fine.push(k, k + dx + 1, k + 1, k + 1, k + dx + 1, k + dx + 2)
    }
  const dug = bedTerrain({ x, z, dx, dz, position, fine, coarse: fine, other: () => false })!
  assert.ok(dug.fine.length > fine.length && dug.coarse.length < dug.fine.length)
  const all = [...position, ...dug.xyz],
    at = (k: number) => all.slice(k * 3, k * 3 + 3)
  for (const [index, step] of [[dug.fine, 0.02], [dug.coarse, 1.6]] as const) {
    let area = 0
    for (let k = 0; k < index.length; k += 3) {
      const [a, b, c] = [at(index[k]), at(index[k + 1]), at(index[k + 2])]
      const twice = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])
      assert.ok(twice > 0, 'faces up')
      area += twice / 2
      for (const p of [a, b, c]) {
        const rim = p[0] === x || p[0] === x + dx * 10 || p[2] === z || p[2] === z + dz * 10
        assert.ok(Math.abs(p[1] - 50 - bedCut(p[0], p[2])) < (rim ? 1.6 : 0.02), p.join(' '))
      }
      const m = [0, 1, 2].map((i) => (a[i] + b[i] + c[i]) / 3)
      assert.ok(Math.abs(m[1] - 50 - bedCut(m[0], m[2])) < Math.max(step, 0.6), m.join(' '))
    }
    assert.ok(Math.abs(area - dx * dz * 100) < 1, `${area}`)
  }
})
test('Nothing steps at the edge of the dug squares', () => {
  for (let x = -1500; x < 700; x += pitch)
    for (let z = -1700; z < 1700; z += pitch)
      if (inBed(x - 1, z - 1) !== inBed(x + 1, z + 1)) assert.ok(Math.abs(bedCut(x, z)) < 0.01, `${x}, ${z}`)
})
test('The water runs downhill, above its bed', () => {
  let all = 0,
    dry = 0
  for (const course of courses)
    course.forEach((p, i) => {
      if (i) assert.ok(p.y <= course[i - 1].y + 1e-6, `rises at ${p.x}, ${p.z}`)
      for (const d of [-0.7 * p.left, 0, 0.7 * p.right]) {
        const x = p.x - d * p.v,
          z = p.z + d * p.u
        all++
        if (city.ground(x, z, p.y + 0.4) > p.y) dry++
        assert.ok(stream(x, z) !== undefined)
      }
    })
  // East Second Street, West Fifteenth and Waterloo Park's own pond lie across it.
  assert.ok(dry / all < 0.025, `${dry} of ${all}`)
})
test('Streets keep their level', () => {
  for (const r of world.roads) {
    // East Second is mapped over the creek, where there is no street.
    if (r.foot || r.name === 'E 2ND ST') continue
    for (let k = 1; k < r.p.length; k++) {
      const [a, b] = [r.p[k - 1], r.p[k]],
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)
      for (let i = 0; i < n; i++) {
        const x = a[0] + ((b[0] - a[0]) * i) / n,
          z = a[1] + ((b[1] - a[1]) * i) / n
        // West Fifteenth climbs to its viaduct on banks of its own.
        if (x > -1200 && x < -880 && z > -650 && z < -520) continue
        // The street below the painted wall and the one under the railway's bridge are measured (tests/union-pacific.test.ts).
        if ((x > -1320 && x < -1245 && z > 742 && z < 902) || (x > -1660 && x < -1605 && z > 1555 && z < 1580)) continue
        if (city.bridge(x, z) === undefined) assert.ok(Math.abs(bedCut(x, z)) < 0.3, `${r.name} ${x}, ${z}: ${bedCut(x, z)}`)
      }
    }
  }
})
test('Every bridge can be waded under', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.zombies = []
  sim.state.vehicles = []
  sim.state.infiltration = false
  const p = sim.state.players.p,
    stuck: string[] = []
  let under = 0
  for (const c of creekStreets) {
    if (!c.bridged) continue
    assert.ok(c.passable, c.name)
    // Down the stream from fifteen metres above the bridge to fifteen below.
    const inside = ({ x, z }: { x: number; z: number }) =>
      c.across(x, z) > c.left && c.across(x, z) < c.right && c.over(c.along(x, z), c.across(x, z))
    const course = courses.find((q) => q.some(inside))
    assert.ok(course, `${c.name} has no water below`)
    const on = course.flatMap((s, i) => (inside(s) ? [i] : []))
    const way = course.slice(Math.max(0, on[0] - 3), on[on.length - 1] + 4)
    if (way.some((s) => sim.blocked(s.x, s.z, 0.35))) continue
    under++
    Object.assign(p, { x: way[0].x, z: way[0].z, hp: 100 })
    p.y = sim.ground(p.x, p.z, way[0].y)
    let next = 1
    for (let i = 0; i < 1500 && next < way.length; i++) {
      const t = way[next]
      if (Math.hypot(p.x - t.x, p.z - t.z) < 1.2) next++
      sim.step({ p: { forward: 1, yaw: Math.atan2(t.x - p.x, p.z - t.z) } })
    }
    if (next < way.length || p.y > way[way.length - 1].y + 1.5) stuck.push(`${c.name} ${c.row.road} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}, ${p.y.toFixed(1)}`)
  }
  assert.deepEqual(stuck, [])
  assert.ok(under >= 24, `${under}`)
})
test('An older save stands on the new banks, once', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  // Shoal Creek above Ninth, where the bed went down by metres.
  const spot = courses.flat().find((s) => bedCut(s.x, s.z) < -2 && city.bridge(s.x, s.z) === undefined && !sim.blocked(s.x, s.z, 2))!
  const old = sim.ground(spot.x, spot.z) - bedCut(spot.x, spot.z)
  const [m] = sim.state.zombies.filter((q) => !q.inside && !q.roof && q.kind === 'shambler'),
    v = sim.state.vehicles.find((q) => q.name === 'Sedan') ?? sim.state.vehicles.find((q) => !q.air && !q.wing && !q.bag)!,
    [g] = sim.state.pickups.filter((q) => !q.inside)
  for (const a of [m, v, g]) Object.assign(a, { x: spot.x, z: spot.z, y: old })
  // Somebody parked under a bridge since then stays there.
  const saved = JSON.parse(sim.save())
  delete saved.bedRevision
  sim.load(JSON.stringify(saved))
  const floor = sim.ground(spot.x, spot.z)
  for (const list of [sim.state.zombies, sim.state.vehicles, sim.state.pickups])
    for (const a of list) if (a.x === spot.x && a.z === spot.z) assert.ok(Math.abs(a.y - floor) < 0.01, `${a.y}, ${floor}`)
  const bridge = creekStreets.find((c) => c.name === 'E 7TH ST')!,
    [x, z] = bridge.at((bridge.start(0) + bridge.stop(0)) / 2, 0),
    below = sim.ground(x, z, 0)
  Object.assign(sim.state.vehicles.find((q) => q.id === v.id)!, { x, z, y: below })
  const again = sim.save()
  sim.load(again)
  assert.equal(sim.save(), again)
  assert.ok(below < bridge.height(0, 0) - 4)
})
