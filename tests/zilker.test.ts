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
import { kerbs } from '../src/seamStreets'
import { profileStreets } from '../src/streetProfiles'
import { rim, rtin } from '../src/rtin'
import { beside, besideZilker, joinZilker, unpackZilker } from '../src/zilker'
import type { Point, World } from '../src/world'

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

test("no land lies in the lake where the two maps' ground meets", () => {
  // An 80 m bar did, along the first map's outer posts.
  for (let z = 530; z < 1000; z += 4)
    for (let x = -2540; x < -1620; x += 2) {
      if (!city.water(x, z) || city.shoreDistance(x, z, 14) < 14) continue
      assert.ok(city.ground(x, z) < 0, `${city.ground(x, z)} at ${x},${z}`)
    }
})

test('no tree of the park stands up through a road bridge', () => {
  for (const [x, z, h] of park.crowns())
    for (const d of park.decks) {
      if (d.w < 10) continue
      const deck = park.deck(x, z)
      assert.ok(deck === undefined || park.bare(x, z) + h < deck, `${x},${z}`)
    }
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
  // But for the streets that cross the seam, which are laid on past it.
  assert.deepEqual(joined.roads.map((r, i) => (r.meet ? kept.roads[i] : r)), kept.roads)
  assert.deepEqual(joined.roads.filter((r) => r.meet).map((r) => r.name).sort(), ['BARTON SPRINGS RD', 'BUTLER RD', 'S LAMAR BLVD', 'TOOMEY RD'])
  assert.deepEqual(joined.sidewalks, kept.sidewalks)
  assert.deepEqual(joined.trees, kept.trees)
  // The trail by the convention centre goes round a building the City's line cuts through.
  assert.ok(joined.roads.some((r) => r.name === 'LAB' && r.p[1][0] === 366.15))
})

const pavement = [...park.outlines('paved')]
const onPaving = (x: number, z: number) => pavement.reduce((n, p) => n + Number(within(x, z, p)), 0) % 2 === 1
/** Points along a line and which way it runs there. */
function* along(p: Point[], step: number) {
  for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1],
      [bx, bz] = p[i],
      l = Math.hypot(bx - ax, bz - az)
    for (let s = 0; s < l; s += step) yield { x: ax + ((bx - ax) * s) / l, z: az + ((bz - az) * s) / l, u: (bx - ax) / l, v: (bz - az) / l }
  }
}

test('no street ends in a bare cut where the park begins', () => {
  // Wherever the park took a street of the first map, it has the paving.
  for (const r of park.first!.roads) {
    if (r.foot || r.bridge !== undefined || beside(park, r)[0] === r) continue
    let bare = 0
    for (const { x, z } of along(r.p, 1.5)) if (park.has(x, z) && !onPaving(x, z)) bare++
    assert.ok(bare < 3, `${r.name} lost ${bare * 1.5} m by ${r.p[0]}`)
  }
  // Every street drawn up to the seam goes on past it.
  let met = 0
  for (const r of clearRoads(city.world).roads) {
    if (r.foot || r.bridge !== undefined || r.p[0][0] > -1590) continue
    for (const [end, before] of [[r.p[0], r.p[1]], [r.p[r.p.length - 1], r.p[r.p.length - 2]]]) {
      const l = Math.hypot(end[0] - before[0], end[1] - before[1]),
        u = (end[0] - before[0]) / l,
        v = (end[1] - before[1]) / l,
        ahead = (s: number, d = 0): Point => [end[0] + u * s + v * d, end[1] + v * s - u * d]
      if (!park.has(...ahead(4)) && !park.has(...end)) continue
      met++
      const at = `${r.name} at ${end.map(Math.round)}`
      assert.ok(r.meet, at + ' is cut')
      // As wide as the paving it runs into, on both sides, and on the same middle line.
      const [left, middle, right] = kerbs(r.meet, Infinity)
      for (const s of [0.5, 3, 6]) for (const t of [0.08, 0.3, 0.5, 0.7, 0.92]) assert.ok(onPaving(...ahead(s, left + (right - left) * t)), at + ' runs into a lawn')
      const open = r.meet.gaps.filter((g) => g[2] > r.meet!.rows.at(-1)![0] - 3).map((g) => g[0])
      if (!open.includes(-1)) assert.ok(!onPaving(...ahead(1, left - 0.7)), at + ' is narrower than the paving on its left')
      if (!open.includes(1)) assert.ok(!onPaving(...ahead(1, right + 0.7)), at + ' is narrower than the paving on its right')
      const line = Math.min(...park.roads.filter((k) => k.name === r.name).flatMap((k) => [...along(k.p, 0.1)].map((q) => Math.hypot(q.x - ahead(0, middle)[0], q.z - ahead(0, middle)[1]))))
      assert.ok(line < 0.3, `${at} has its middle line ${line.toFixed(2)} m off`)
    }
  }
  assert.equal(met, 3)
  // Walks and trails too, on the paving the park shows or the walk painted there.
  const pale = [...park.outlines('light')],
    onWalk = (x: number, z: number) => pale.reduce((n, p) => n + Number(within(x, z, p)), 0) % 2 === 1 || onPaving(x, z)
  const first = clearRoads(new City(plain()).world)
  let walks = 0
  for (const r of [...first.roads.filter((r) => r.foot && r.bridge === undefined), ...first.sidewalks!]) {
    const left = beside(park, r)
    if (left[0] === r || !left.length) continue
    const inside = [...along(r.p, 0.5)].filter(({ x, z }) => park.has(x, z) && left.some((k) => k.p.some(([a, b]) => Math.hypot(a - x, b - z) < 12)))
    const bare = inside.filter(({ x, z, u, v }) => ![-0.8, 0, 0.8].some((d) => onWalk(x + v * d, z - u * d)))
    assert.ok(bare.length < 4, `the walk ${r.name ?? ''} ends in ${bare.length / 2} m of grass by ${bare[0] && [bare[0].x, bare[0].z].map(Math.round)}`)
    if (r.name?.includes('Trail'))
      for (const [a, b] of park.crowns()) assert.ok(!inside.some(({ x, z }) => Math.hypot(a - x, b - z) < 1.7 && z > 1050), `a tree on the trail by ${Math.round(a)},${Math.round(b)}`)
    walks++
  }
  assert.ok(walks > 5, walks + ' walks')
  // Lamar leaves the sheet, and ends on the first map's ground as its other streets do.
  const lamar = clearRoads(city.world).roads.find((r) => r.name === 'S LAMAR BLVD' && r.meet)!,
    [x, z] = lamar.p.at(-1)!
  assert.ok(z > 1790 && !park.has(x, z))
  assert.ok(Math.min(...[...along(city.boundary, 5)].map((q) => Math.hypot(q.x - x, q.z - z))) > 180)
})

test('one can walk and drive across the seam on every street, and nothing stands in the way', () => {
  const drawn = clearRoads(city.world)
  const trunks = [...park.crowns(), ...(drawn.trees ?? [])].filter(([x, z]) => x > -1900 && x < -1680 && z > 1240 && z < 1830)
  const near = city.world.buildings.filter((b) => b.p[0][0] < -1600)
  for (const r of drawn.roads) {
    if (!r.meet) continue
    let from = 0,
      was: number | undefined
    for (const { x, z, u, v } of along(r.p, 0.5)) {
      from += 0.5
      const [left, middle, right] = kerbs(r.meet, from)
      const level = city.ground(x, z)
      if (was !== undefined) assert.ok(Math.abs(level - was) < 0.12, `a step of ${(level - was).toFixed(2)} m in ${r.name} at ${Math.round(x)},${Math.round(z)}`)
      was = level
      for (const d of [left + 0.4, middle, right - 0.4]) {
        const p: Point = [x + v * d, z - u * d]
        assert.ok(!near.some((b) => within(...p, b.p)), `a building in ${r.name} at ${p.map(Math.round)}`)
        if (within(...p, city.boundary) && from > 20) assert.ok(!city.blocked(...p, 0.3), `${r.name} is blocked at ${p.map(Math.round)}`)
      }
      for (const [a, b] of trunks) {
        const d = (a - x) * v - (b - z) * u
        if (Math.abs((a - x) * u + (b - z) * v) < 0.3) assert.ok(d < left || d > right, `a tree in ${r.name} at ${Math.round(a)},${Math.round(b)}`)
      }
    }
  }
})

test('walkers, the infected and a car cross the seam on the streets by Lamar', async () => {
  const sim = await createSim(world, ['a'], 'runner'),
    st = sim.state,
    p = st.players.a
  const laid = clearRoads(world).roads.filter((r) => r.meet)
  // Nothing is left standing on them, and nobody finds a thing in the wall of a kerb.
  for (const body of [...st.vehicles, ...st.pickups, ...st.caches])
    for (const r of laid.filter((r) => r.name !== 'S LAMAR BLVD')) {
      let s = 0
      for (const { x, z, u, v } of along(r.p, 0.5)) {
        s += 0.5
        const [left, , right] = kerbs(r.meet!, s),
          d = (body.x - x) * v - (body.z - z) * u
        if (s > 20 && Math.abs((body.x - x) * u + (body.z - z) * v) < 0.3) assert.ok(d < left || d > right, `${body.id} stands in ${r.name}`)
      }
    }
  const car = st.vehicles.find((v) => v.name === 'SUV') ?? st.vehicles.find((v) => /car|truck|suv/i.test(v.name))!,
    walker = st.zombies.find((z) => z.kind === 'shambler')!
  st.zombies = []
  st.vehicles = [car]
  for (const r of laid) {
    if (r.name === 'S LAMAR BLVD') continue
    const path = [...along(r.p, 0.5)],
      from = path[42],
      yaw = Math.atan2(from.u, -from.v)
    // On foot, with one of the infected behind.
    Object.assign(p, { x: from.x, z: from.z, y: sim.ground(from.x, from.z), yaw, vy: 0, roof: '', inside: '', vehicle: '', hp: 100, dead: 0 })
    const back = path[24]
    Object.assign(walker, { x: back.x, z: back.z, y: sim.ground(back.x, back.z), dead: 0, hp: 100, alert: 10, vy: 0, roof: '', inside: '' })
    st.zombies = [walker]
    Object.assign(car, { x: from.x + 300, z: from.z, driver: '' })
    for (let i = 0; i < 420; i++) {
      p.hp = 100
      sim.step({ a: { forward: 1 } })
      if (!p.inside) assert.ok(Math.abs(p.y - sim.ground(p.x, p.z)) < 0.4, `${r.name}: feet ${(p.y - sim.ground(p.x, p.z)).toFixed(2)} off the ground`)
    }
    const far = (b: { x: number; z: number }) => (b.x - from.x) * from.u + (b.z - from.z) * from.v
    assert.ok(far(p) > 25 && park.has(p.x, p.z), `on foot ${far(p).toFixed(0)} m along ${r.name}`)
    for (let i = 0; i < 1500 && !(park.has(walker.x, walker.z) && far(walker) > 20); i++) {
      p.hp = 100
      // It is the ground that is tried here, not whether it loses the trail.
      walker.alert = 10
      sim.step({ a: {} })
    }
    assert.ok(park.has(walker.x, walker.z) && far(walker) > 20, `the infected came ${far(walker).toFixed(0)} m along ${r.name}`)
    // And at the wheel.
    st.zombies = []
    Object.assign(car, { x: from.x, z: from.z, y: sim.ground(from.x, from.z), yaw, hp: 100, fuel: 100, driver: 'a', speed: 0, vx: 0, vz: 0 })
    Object.assign(p, { x: from.x, z: from.z, y: car.y, yaw, vehicle: car.id })
    for (let i = 0; i < 260 && far(car) < 40; i++) sim.step({ a: { forward: 1 } })
    assert.ok(far(car) > 25 && park.has(car.x, car.z), `a car came ${far(car).toFixed(0)} m along ${r.name}`)
    assert.ok(Math.abs(car.y - sim.ground(car.x, car.z)) < 0.5)
    car.driver = ''
    p.vehicle = ''
  }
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
