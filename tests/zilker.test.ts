import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { InstancedBufferGeometry, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import { shoring } from '../src/banks'
import { City, within } from '../src/city'
import { clearRoads } from '../src/clearance'
import config from '../src/data/zilker.json'
import { createSim } from '../src/sim'
import { atOnce } from '../src/slices'
import { profileStreets } from '../src/streetProfiles'
import { rim, rtin } from '../src/rtin'
import { besideZilker, joinZilker, unpackZilker } from '../src/zilker'
import type { World } from '../src/world'

const plain = (): World => JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const file = readFileSync('public/data/zilker.bin')
const park = await unpackZilker(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer)
const world = joinZilker(plain(), park)
const city = new City(world)
city.addAccess()

test('the lawn, the rock and the tower stand at the heights of the 2017 survey', () => {
  // Medians of the lidar's ground returns within a metre, above the lake.
  const survey = JSON.parse(readFileSync('docs/zilker-survey.json', 'utf8')) as { points: [string, number, number, number][] }
  assert.ok(survey.points.length > 300)
  const errors = survey.points.map(([, x, z, y]) => Math.abs(city.ground(x, z) - y)).sort((a, b) => a - b)
  const at = (share: number) => errors[Math.floor(errors.length * share)]
  assert.ok(at(0.5) < 0.06, 'median ' + at(0.5))
  assert.ok(at(0.95) < 0.4, '95th percentile ' + at(0.95))
})

test('the ground carries on across the old edge without a step', () => {
  let count = 0
  for (let z = 940; z < 1560; z += 4)
    for (let x = -1880; x < -1590; x += 2) {
      if (park.has(x, z) === park.has(x + 2, z)) continue
      const step = Math.abs(city.ground(x, z) - city.ground(x + 2, z))
      assert.ok(step < 0.6, `${step} at ${x},${z}`)
      count++
    }
  assert.ok(count > 100)
})

test('downtown is the same with and without the park', () => {
  const before = new City(plain())
  before.addAccess()
  for (let x = -1560; x < 1300; x += 37)
    for (let z = -1500; z < 2500; z += 41) {
      if (!within(x, z, before.boundary)) continue
      assert.equal(city.ground(x, z), before.ground(x, z))
      assert.equal(city.water(x, z), before.water(x, z), `water at ${x},${z}`)
      assert.equal(city.blocked(x, z), before.blocked(x, z))
    }
  assert.deepEqual(
    city.access.slice(0, before.access.length).map((a) => a.id),
    before.access.map((a) => a.id)
  )
  assert.ok(city.access.length > before.access.length)
})

test('every street, walk and tree drawn outside the park is the first map\'s', () => {
  const alone = clearRoads(new City(plain()).world),
    joined = clearRoads(city.world),
    kept = besideZilker(alone, park)
  assert.deepEqual(joined.roads, kept.roads)
  assert.deepEqual(joined.sidewalks, kept.sidewalks)
  assert.deepEqual(joined.trees, kept.trees)
  // The trail by the convention centre goes round a building the City's line cuts through.
  assert.ok(joined.roads.some((r) => r.name === 'LAB' && r.p[1][0] === 366.15))
})

test('rocks and rushes stand on the park\'s own bank, and its ground alone meets the water', () => {
  const material = new MeshStandardMaterial()
  const shore = atOnce(shoring(profileStreets(clearRoads(city.world), city.world), city.ground, material))
  let rocks = 0
  const at = new Vector3()
  shore.traverse((o) => {
    if (!(o instanceof Mesh)) return
    const { position, uv } = o.geometry.attributes
    if (o.name === 'Lake bank') {
      assert.equal(o.material, material)
      for (let i = 0; i < position.count; i++) assert.ok(!park.has(position.getX(i), position.getZ(i)) || position.getX(i) > -2100)
    } else if (uv && !(o.geometry instanceof InstancedBufferGeometry))
      for (let i = 0, k = 0; i < position.count; i++) {
        // Each stone is a ring of feet and tops in turn.
        if (uv.getX(i) < 0.5 || k++ % 2) continue
        at.fromBufferAttribute(position, i)
        if (!park.has(at.x, at.z)) continue
        assert.ok(at.y < park.bare(at.x, at.z), `a stone hangs at ${at.x},${at.z}`)
        rocks++
      }
  })
  assert.ok(rocks > 600, rocks + ' feet')
})

test('the park can be walked into from Lamar and boats reach its creek', () => {
  // Flood outwards from Riverside at the old edge, and from the lake off Lamar.
  const reach = (from: [number, number], open: (x: number, z: number) => boolean, step: number) => {
    const seen = new Set<string>(),
      queue = [from]
    while (queue.length) {
      const [x, z] = queue.pop()!
      const k = x + ',' + z
      if (seen.has(k) || !open(x, z)) continue
      seen.add(k)
      queue.push([x + step, z], [x - step, z], [x, z + step], [x, z - step])
    }
    return (x: number, z: number) =>
      [...seen].some((k) => {
        const [a, b] = k.split(',').map(Number)
        return Math.hypot(a - x, b - z) < step * 1.5
      })
  }
  const walk = reach([-1600, 1380], (x, z) => !city.blocked(x, z, 0.35) && !city.wet(x, z), 6)
  for (const [name, x, z] of [
    ['lawn', -2750, 870],
    ['Lou Neff Point', -2100, 838],
    ['tower', -2999, 930],
    ['north of the creek mouth', -2352, 990],
  ] as const)
    assert.ok(walk(x, z), name)
  const float = reach([-1700, 900], (x, z) => city.water(x, z) && !city.blocked(x, z, 1.2), 6)
  for (const [name, x, z] of [
    ['creek mouth', -2150, 905],
    ['under the road bridge', -2436, 1075],
    ['the rental dock', -2590, 1148],
    ['the lake by the highway', -2990, 110],
  ] as const)
    assert.ok(float(x, z), name)
})

test('one can stand on the creek bridges and beneath them', () => {
  const mid = [-2435, 1075] as const
  assert.ok(Math.abs(city.ground(...mid) - 9.9) < 0.1)
  assert.ok(city.ground(...mid, 1) < 0, 'the creek lies under the road')
  assert.ok(!city.wet(...mid) && city.water(...mid))
  const under = park.decks.find((d) => d.name === 'north underpass')!
  const [x, z, y] = under.p[Math.floor(under.p.length / 2)]
  assert.ok(Math.abs(city.ground(x, z, y) - y) < 0.05)
})

test('walkers cross the footbridge, keep to it and pass below it', async () => {
  const sim = await createSim(world, ['a'], 'runner')
  sim.state.zombies.length = 0
  const p = sim.state.players.a
  const put = (x: number, z: number, y: number, yaw: number) => Object.assign(p, { x, y, z, yaw, vy: 0, roof: '', inside: '', vehicle: '' })
  const bridge = park.decks.find((d) => d.name.startsWith('creek'))!.p,
    [a, b] = [bridge[0], bridge.at(-1)!],
    along = Math.atan2(b[0] - a[0], a[1] - b[1])
  put(a[0], a[1], a[2], along)
  for (let i = 0; i < 1500 && Math.hypot(p.x - b[0], p.z - b[1]) > 1.5; i++) sim.step({ a: { forward: 1 } })
  assert.ok(Math.hypot(p.x - b[0], p.z - b[1]) <= 1.5, `reached ${p.x},${p.z}`)
  const [x, z, y] = bridge[Math.floor(bridge.length / 2)]
  for (const side of [Math.PI / 2, -Math.PI / 2]) {
    put(x, z, y, along + side)
    for (let i = 0; i < 180; i++) sim.step({ a: { forward: 1 } })
    assert.ok(Math.abs(p.y - y) < 0.5, `fell to ${p.y}`)
  }
})

test('a new game and an old save both have the park', async () => {
  const sim = await createSim(world, ['a'], 'runner')
  const sector = sim.state.sectors.at(-1)!
  assert.equal(sector.name, 'Zilker')
  assert.ok(sector.count > 80, String(sector.count))
  const ids = [...sim.state.vehicles, ...sim.state.zombies, ...sim.state.pickups].map((v) => v.id)
  assert.equal(new Set(ids).size, ids.length)
  const [bx, bz, clear] = config.balloon
  for (const body of [...sim.state.vehicles.filter((v) => !v.bag), ...sim.state.zombies, ...sim.state.pickups, ...sim.state.caches])
    assert.ok(Math.hypot(body.x - bx, body.z - bz) > clear - 8, 'the balloon has room')
  for (const v of sim.state.vehicles.filter((v) => v.id.startsWith('zilker-')))
    assert.ok(Math.abs(v.y - (v.name === 'Kayak' || v.name === 'Pontoon boat' ? 0 : sim.ground(v.x, v.z))) < 0.01, v.id)
  assert.equal(sim.state.vehicles.filter((v) => v.id.startsWith('zilker-')).length, config.vehicles.length + config.boats.length)
  // The same game before the park: everything in it had the same place and number.
  const old = await createSim(plain(), ['a'], 'runner')
  const save = JSON.parse(old.save())
  delete save.parkRevision
  for (const m of old.state.zombies.slice(0, 1500)) {
    const n = sim.state.zombies.find((z) => z.id === m.id)!
    if (m.kind === 'drowned' || m.kind === 'brood') continue
    assert.ok(n && n.kind === m.kind && Math.hypot(n.x - m.x, n.z - m.z) < 0.01, m.id)
  }
  sim.load(JSON.stringify(save))
  assert.equal(sim.state.sectors.at(-1)!.name, 'Zilker')
  const count = sim.state.zombies.length
  sim.load(sim.save())
  assert.equal(sim.state.zombies.length, count, 'the park is only opened once')
  for (let i = 0; i < 120; i++) sim.step({ a: { forward: 1 } })
})

test('the balloon has thirty clear, level metres', () => {
  const [x, z] = config.balloon
  const heights: number[] = []
  for (let r = 0; r <= 15; r += 1.5)
    for (let a = 0; a < Math.PI * 2; a += 0.3) {
      const p = [x + Math.cos(a) * r, z + Math.sin(a) * r] as const
      heights.push(city.ground(...p))
      assert.ok(!city.blocked(...p) && !city.water(...p))
    }
  assert.ok(Math.max(...heights) - Math.min(...heights) < 0.15)
  for (const [a, b, , r] of park.crowns()) assert.ok(Math.hypot(a - x, b - z) - r > 25)
})

test('a net keeps its limit, faces up and closes on itself', () => {
  const size = 32,
    height = (c: number, r: number) => Math.sin(c * 0.4) * Math.cos(r * 0.27) * 2
  const { at, index } = rtin(size, height, 0.05)
  let area = 0
  for (let i = 0; i < index.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => [at[index[i + k] * 2], at[index[i + k] * 2 + 1]])
    const up = (b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1])
    assert.ok(up > 0)
    area += up / 2
  }
  assert.equal(area, size * size)
  for (const [a, b] of rim(index))
    assert.ok([0, 1].some((k) => at[a * 2 + k] === at[b * 2 + k] && at[a * 2 + k] % size === 0), 'only the border is open')
})
