import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { bedCut } from '../src/creekBeds'
import { creekWater } from '../src/creekWater'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { shoalBarrier } from '../src/shoalSpans'
import { waterlooExterior } from '../src/waterloo'
import { ammo, crowd, finds } from '../src/waterlooCrowd'
import {
  bridge, court, creekLevel, doors, drum, flatRock, gravelBar, floor, front, inRooms, inside, isWaterloo, nearest, onPark, onSpan, parkTrees, parkWalls, paved, pier, pond, pondLevel, rim, ring, rooms, rubbleBar, service, shores,
  skywalk, spits, steps, top, waterlooDeck, waterlooPlates, waterlooPosts, weir,
} from '../src/waterlooPlan'
import { layersAt, parkWay, stops } from '../src/waterlooWay'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const stand = (x: number, z: number, level?: number) => ({ x, z, y: city.ground(x, z, level) })
const at = (s: typeof skywalk, t: number) => stand(...s.at(t), 99)
/** Somebody at every kind of place in the park, and three outside it. */
const places = {
  stage: stand(356, 24),
  wing: stand(361.4, 9.4),
  rooms: stand(366, -4, floor),
  dressing: stand(363.4, -9, floor),
  plaza: stand(345, 22),
  above: stand(364, -2),
  // The plaza's east end, over the rooms: seen from few places.
  edge: stand(374.2, 2.9),
  terrace: stand(388, -22),
  oaks: stand(350, 68),
  crescent: stand(368, 76),
  court: stand(379, -10),
  apron: stand(371.6, 30),
  lawn: stand(388, 34),
  yard: stand(369, -28),
  promenade: stand(403, -20),
  ring: stand(436, 90),
  hill: stand(412, 90),
  deck: at(skywalk, 34),
  under: stand(...skywalk.at(24), 20),
  garden: stand(328, 146),
  bark: stand(350, 116),
  bridge: at(bridge, 16),
  beneath: stand(...bridge.at(14), 14),
  creek: stand(438, 20),
  ledge: stand(428.5, 24),
  shoal: stand(434.5, -30),
  ramp: stand(425, 26),
  pond: stand(420, 118),
  bank: stand(452, 100),
  trinity: stand(322, 30),
  river: stand(468, 10),
  south: stand(352, 210),
}

test('the stage stands above the lawn and below the plaza, and its steps run the whole front', () => {
  assert.equal(places.stage.y, floor)
  assert.equal(places.plaza.y, top)
  assert.equal(places.terrace.y, top)
  assert.equal(places.above.y, top)
  assert.equal(places.edge.y, top)
  assert.equal(places.rooms.y, floor)
  assert.ok(floor - places.lawn.y > 0.7 && floor - places.lawn.y < 1.7, String(places.lawn.y))
  assert.ok(Math.abs(places.court.y - court) < 0.35 && places.apron.y < 18.7, [places.court.y, places.apron.y].join())
  for (const t of [0.1, 0.35, 0.6, 0.85]) {
    let last = floor
    for (let k = -0.5; k <= 2.2; k += 0.05) {
      const p = [0, 1].map((i) => {
        const a = front[0][i] + (front[1][i] - front[0][i]) * t
        return a + (steps[0][i] + (steps[1][i] - steps[0][i]) * t - a) * k
      }) as [number, number]
      const y = city.ground(...p, last)
      assert.ok(last - y > -0.12 && last - y < 0.35 && !city.blocked(...p, 0.3), [t, k, last, y].join())
      last = y
    }
    assert.ok(last < 18.9, String(last))
  }
})

test('walls stop bodies and sight, and doors only let through below their lintels', () => {
  for (const { a, b } of parkWalls) assert.ok(city.blocked((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0.1), [a, b].join())
  for (const { a, b } of doors) {
    const [x, z] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
    assert.ok(!city.blocked(x, z, 0.3) && !shoalBarrier(x, z, floor, 0.32))
    assert.ok(shoalBarrier(x, z, top, 0.32))
  }
  const eye = (p: { x: number; y: number; z: number }) => ({ ...p, y: p.y + 1.6 })
  const sees = (a: keyof typeof places, b: keyof typeof places) => city.visible(eye(places[a]), eye(places[b]))
  assert.ok(sees('stage', 'lawn') && sees('stage', 'apron') && sees('stage', 'hill'))
  assert.ok(!sees('stage', 'plaza') && !sees('stage', 'yard') && !sees('stage', 'rooms') && !sees('stage', 'above'))
  assert.ok(!sees('court', 'apron') || rim > 24)
  assert.ok(!sees('crescent', 'oaks') && !sees('pond', 'south'))
})

test('the skywalk and the old bridge carry on top and leave the way free beneath', () => {
  for (const s of [skywalk, bridge]) {
    const [from, to] = s.row.open!
    for (let t = 0.3; t < s.length; t += 0.5) {
      const [x, z] = s.at(t),
        y = s.height(t)
      assert.ok(Math.abs(waterlooDeck(x, z)! - y) < 0.05 && !shoalBarrier(x, z, y, 0.32) && !city.blocked(x, z, 0.32), [s.id, t].join())
      if (t > from + 1 && t < to - 1 && !s.columns.some((c) => Math.abs(c - t) < 1) && !(s === bridge && Math.abs(pier - t) < 1.2)) {
        const low = city.ground(x, z, 10)
        assert.ok(y - low > 2.05 && !shoalBarrier(x, z, low, 0.32), [s.id, t, y - low].join())
      }
      // A rail on both sides, and where one ends no more than a step down.
      if (t > 1.5 && t < s.length - 1.5)
        for (const [k, [a, b]] of (s.row.rails as number[][]).entries()) {
          const d = k ? s.w : -s.w
          if (t > a && t < b) assert.ok(shoalBarrier(...s.at(t, d), y, 0.32), [s.id, t, d].join())
          else assert.ok(Math.abs(city.ground(...s.at(t, d * 1.15), 99) - y) < 0.45, [s.id, t, d].join())
        }
    }
    // Step by step onto it from either end.
    for (const [t, u] of [[0, -1], [s.length, 1]]) {
      const [x, z] = s.at(t),
        [a, b] = s.at(t - u)
      const [X, Z] = [x + (x - a) * 1.2, z + (z - b) * 1.2]
      assert.ok(Math.abs(city.ground(X, Z) - s.height(t)) < 0.5, [s.id, t, city.ground(X, Z), s.height(t)].join())
    }
  }
})

test('no earth stands above a floor of the park, nor out of the walls of the pond', () => {
  const t = world.terrain,
    h = t.heights
  const bare = (x: number, z: number) => {
    const u = (x - t.x) / t.step,
      v = (z - t.z) / t.step,
      i = Math.floor(v) * t.cols + Math.floor(u),
      [s, q] = [u % 1, v % 1]
    return (h[i] * (1 - s) + h[i + 1] * s) * (1 - q) + (h[i + t.cols] * (1 - s) + h[i + t.cols + 1] * s) * q + bedCut(x, z)
  }
  for (let x = 306; x < 468; x++)
    for (let z = -55; z < 175; z++) {
      if ([skywalk, bridge].some((s) => onSpan(s, x, z))) continue
      const deck = inside(x, z, rooms) ? floor : waterlooDeck(x, z)
      if (deck !== undefined) assert.ok(bare(x, z) < deck + 0.2, `${(bare(x, z) - deck).toFixed(2)} m at ${x}, ${z}`)
    }
  let wet = 0
  for (let x = 385; x < 450; x += 0.5)
    for (let z = 52; z < 170; z += 0.5) {
      if (!inside(x, z, pond) || waterlooDeck(x, z) !== undefined || inside(x, z, service[0]) || spits.some((p) => inside(x, z, p))) continue
      assert.ok(bare(x, z) < pondLevel, `${(bare(x, z) - pondLevel).toFixed(2)} m out of the water at ${x}, ${z}`)
      wet++
    }
  assert.ok(wet > 8000, String(wet))
  // The creek fills its channel from the pond to the weir, to a centimetre or two in the shallows, and is nowhere too deep to wade.
  for (let z = 52; z > weir + 1; z -= 0.5) {
    const [w, e] = shores(z)
    assert.ok(e - w > 3.8, String(z))
    // Under the eastern arch it runs out in a shoal.
    for (let x = w + 0.8; x < e - (Math.abs(z + 3) < 3 ? 1.4 : 0.8); x += 0.4) {
      if (onSpan(bridge, x, z) && Math.abs(onSpan(bridge, x, z)!.s - pier) < 1.2) continue
      const under = creekLevel(x, z) - bare(x, z)
      if (![flatRock, rubbleBar, ...spits].some((p) => inside(x, z, p) || nearest(x, z, [...p, p[0]]).far < 1.5)) assert.ok(under > -0.02 && under < 1.1, `${under.toFixed(2)} m of water at ${x}, ${z}`)
    }
    // Beyond its natural edges the bank is dry.
    if (z < 31 && Math.abs(z + 5) > 9) assert.ok(bare(w - 1, z) > creekLevel(w, z) + 0.05, `wet bank at ${w - 1}, ${z}`)
    if (z < 16 && Math.abs(z + 2) > 9) assert.ok(bare(e + 1, z) > creekLevel(e, z) + 0.05, `wet bank at ${e + 1}, ${z}`)
  }
})

/** Edges that only one triangle has: where a sheet ends, or has come open. */
function rims(idx: ArrayLike<number>, of: (i: number) => boolean) {
  const count = new Map<string, number>()
  for (let i = 0; i < idx.length; i += 3) {
    if (![0, 1, 2].every((k) => of(idx[i + k]))) continue
    for (const [a, b] of [[0, 1], [1, 2], [2, 0]]) {
      const key = [idx[i + a], idx[i + b]].sort((p, q) => p - q).join()
      count.set(key, (count.get(key) ?? 0) + 1)
    }
  }
  assert.ok(count.size > 40)
  return [...count].filter(([, n]) => n === 1).map(([key]) => key.split(',').map(Number))
}
test('the creek is one water from the old course to the pond', () => {
  const { pos, idx, uv } = creekWater(world),
    at = (i: number) => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]],
    inPark = ([x, , z]: number[]) => x > 392.9 && x < 450 && z > -76 && z < 168,
    // The mark for creekMaterial: none on any other creek, 0 to -1 above the weir, -1 to -2 below it.
    ours = (i: number) => uv[i * 2] <= -1
  for (const i of new Set(idx)) {
    const p = at(i)
    assert.ok(uv[i * 2] <= 0 && uv[i * 2] >= -2 && (uv[i * 2] === 0 || inPark(p)), `${uv[i * 2]} at ${p}`)
    if (inPark(p) && p[2] > weir + 0.5 && p[2] < 150) assert.ok(ours(i), `the old course at ${p}`)
  }
  let [fast, clear, top] = [0, 0, -99]
  // It comes open nowhere but at the banks, the crest and the pond, all of it on the level of the plan.
  for (const [a, b] of rims(idx, (i) => ours(i) && at(i)[2] < 57.01 && at(i)[0] > 428)) {
    const [p, q] = [at(a), at(b)],
      [x, z] = [(p[0] + q[0]) / 2, (p[2] + q[2]) / 2],
      [w, e] = shores(z)
    if (z < weir + 0.8 && p[1] === q[1]) top = p[1]
    assert.ok(Math.min(Math.abs(x - w), Math.abs(x - e)) < 1.5 || z > 56.9 || p[1] === top, `open at ${x}, ${z}`)
  }
  for (let i = 0; i < pos.length / 3; i++) {
    const [x, y, z] = at(i)
    if (!ours(i) || !inPark([x, y, z])) continue
    if (z > 40) assert.equal(y, pondLevel)
    else if (z > weir + 2.2) assert.ok(Math.abs(y - creekLevel(x, z)) < (z < -48 ? 0.5 : 0.16), `${y} at ${x}, ${z}`)
    if (z > 40 || (z < -14 && z > -42)) assert.ok(uv[i * 2] > -1.05, `white water at ${x}, ${z}`)
    if (z > -53 || z < -56.5) continue
    if (uv[i * 2] < -1.6) fast++
    else clear++
  }
  // White and green lie side by side in the weir, and at its crest the two sheets meet.
  assert.ok(fast > 40 && clear > 40, [fast, clear].join())
  const crest = new Set<number>()
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i], idx[i + 1], idx[i + 2]]
    if (t.some(ours) && !t.every(ours)) for (const k of t) if (ours(k)) crest.add(at(k)[1])
  }
  assert.ok(crest.size && Math.abs(Math.max(...crest) - top) < 0.005, [...crest, top].join())
})
test('no turf shows in the gravel above the bridge, nor in the rubble under it', () => {
  const g = new Batch(),
    ground = (x: number, z: number) => city.ground(x, z, 13)
  waterlooExterior(world.buildings.find((b) => isWaterloo(b.id))!, g, ground, true, 0.5, new Batch())
  for (const [bar, tone] of [[gravelBar, 0xa39a86], [rubbleBar, 0x665f4c]] as const) {
    const own = new Batch()
    own.vertex(0, 0, 0, tone)
    const sheet = (i: number) => own.rgb.every((c, k) => g.rgb[i * 3 + k] === c) && nearest(g.pos[i * 3], g.pos[i * 3 + 2], [...bar, bar[0]]).far < 5
    // Its pieces share their edges.
    for (const [a, b] of rims(g.idx, sheet)) {
      const [x, z] = [(g.pos[a * 3] + g.pos[b * 3]) / 2, (g.pos[a * 3 + 2] + g.pos[b * 3 + 2]) / 2]
      assert.ok(nearest(x, z, [...bar, bar[0]]).far < 0.9, `slit at ${x}, ${z}`)
    }
    // And no bump of the ground comes up through one.
    for (let i = 0; i < g.idx.length; i += 3) {
      const t = [g.idx[i], g.idx[i + 1], g.idx[i + 2]]
      if (!t.every(sheet)) continue
      for (let a = 0; a <= 8; a++)
        for (let b = 0; a + b <= 8; b++) {
          const [x, y, z] = [0, 1, 2].map((k) => (a * g.pos[t[0] * 3 + k] + b * g.pos[t[1] * 3 + k] + (8 - a - b) * g.pos[t[2] * 3 + k]) / 8)
          assert.ok(y - ground(x, z) > 0.02, `the ground stands ${(ground(x, z) - y).toFixed(2)} m over the sheet at ${x}, ${z}`)
        }
    }
  }
})

test('posts and trees stand clear of walls, paving and water', () => {
  const plates = waterlooPlates(world.buildings.find((b) => isWaterloo(b.id))!).filter((p) => p[1] === null)
  for (const { x, z, r } of waterlooPosts()) assert.ok(r > 0.1 && r < 1.2 && !plates.some(([p]) => inside(x, z, p)), [x, z].join())
  // Three oaks of the Tree Deck stand in its paving, and one in the bed of the crescent.
  const set = (x: number, z: number) => (x < 360 && z > 50 && z < 80) || (x === 373 && z === 70)
  for (const [x, z, h, w] of parkTrees) {
    assert.ok(h > 3 && w > 1 && parkWalls.every(({ a, b }) => nearest(x, z, [a, b]).far > 0.6), [x, z].join())
    assert.ok(set(x, z) || !paved(x, z, 0.2) || plates.some(([p]) => inside(x, z, p)), `tree in a path at ${x}, ${z}`)
  }
  assert.ok(onPark(356, 24) && onPark(drum.x, drum.z) && !onPark(388, 34) && !onPark(200, 200))
  assert.ok(ring.line.every(([, , y]) => y > pondLevel + 4))
})

/** Walks from one place to the other as the infected are led, and says how long it took. */
type Place = { x: number; y: number; z: number }
function chase(sim: Awaited<ReturnType<typeof createSim>>, a: Place, t: Place) {
  const m = { ...a }
  let there = false,
    n = 0,
    [X, Z] = [t.x, t.z]
  for (; n < 6000 && !there; n++) {
    there = Math.hypot(m.x - t.x, m.z - t.z) < 1.3 && Math.abs(m.y - t.y) < 1.5
    if (n % 6 === 0) [X, Z] = parkWay(m, t) ?? [t.x, t.z]
    const l = Math.hypot(X - m.x, Z - m.z) || 1,
      x = m.x + ((X - m.x) / l) * Math.min(l, 0.12),
      z = m.z + ((Z - m.z) / l) * Math.min(l, 0.12),
      shut = (p: number, q: number) => shoalBarrier(p, q, m.y, 0.32) || sim.blocked(p, q, 0.35)
    if (!shut(x, z)) Object.assign(m, { x, z })
    else if (!shut(x, m.z)) m.x = x
    else if (!shut(m.x, z)) m.z = z
    m.y = sim.ground(m.x, m.z, m.y)
  }
  return { there, n, at: [m.x, m.z, m.y].map((v) => v.toFixed(1)).join(', ') }
}

test('whoever chases somebody finds the way to every place in the park', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    failed: string[] = []
  assert.ok(stops.length > 20 && stops.length < 140)
  let long = 0
  for (const [from, a] of Object.entries(places))
    for (const [to, t] of Object.entries(places)) {
      if (from === to) continue
      const { there, n, at } = chase(sim, a, t)
      long = Math.max(long, n)
      if (!there) failed.push(`${from} to ${to}, now ${at}`)
    }
  assert.deepEqual(failed, [], `${failed.length} never arrive`)
  assert.ok(long < 5200, String(long))
})

test('the last crowd and the finds stand on floors one can walk to, in new games and in older saves', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    ours = (a: { id: string }) => a.id.startsWith('moody:')
  sim.plant(waterlooPosts())
  const spots = [...crowd, ...[...finds, ...ammo].map((f) => f.slice(-3) as [number, number, number])]
  for (const [x, z, y] of spots) {
    const spot = { x, z, y: sim.ground(x, z, y) }
    assert.ok(Math.abs(spot.y - y) < 0.12, [x, z, y, spot.y].join())
    assert.ok(!sim.blocked(x, z, 0.45) && !shoalBarrier(x, z, spot.y, 0.45), `no room at ${x}, ${z}`)
    // From the lawn, and back out again.
    for (const [a, b] of [[places.lawn, spot], [spot, places.lawn]]) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 1.3 || chase(sim, a, b).there, `no way between the lawn and ${x}, ${z}`)
  }
  // Not one heap: nobody stands within three metres of another.
  crowd.forEach(([x, z, y], i) => crowd.slice(i + 1).forEach(([u, v, w]) => assert.ok(Math.hypot(x - u, z - v, y - w) > 3)))

  // Taken from the districts beside, so the city holds as many as without them.
  const stood = sim.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z))
  assert.equal(stood.length, crowd.length)
  for (const m of stood) assert.equal(m.y, sim.ground(m.x, m.z, m.y))
  assert.equal(new Set(sim.state.zombies.map((m) => m.id)).size, sim.state.zombies.length)
  const bare = structuredClone(world)
  bare.buildings.find((b) => isWaterloo(b.id))!.id = 'elsewhere'
  const without = await createSim(bare, ['p'], 'runner'),
    ids = (s: typeof sim) => s.state.zombies.map((m) => `${m.id} ${m.kind}`)
  assert.deepEqual(ids(sim), ids(without))

  // A game saved now comes back as it was, to the last digit.
  const next = await createSim(world, ['p'], 'runner')
  next.load(sim.save())
  assert.deepEqual(JSON.parse(next.save()).state, JSON.parse(sim.save()).state)

  // One from before gains the finds, and nobody is moved into the park.
  const saved = JSON.parse(without.save())
  Object.assign(saved, { bedRevision: 5, roofRevision: 5 })
  next.load(JSON.stringify(saved))
  const left = () => [next.state.pickups, next.state.caches].map((l) => l.filter(ours))
  assert.deepEqual(left().map((l) => l.length), [finds.length, ammo.length])
  for (const a of left().flat()) assert.ok(a.y === next.ground(a.x, a.z, a.y) && !next.blocked(a.x, a.z, 0.3), a.id)
  assert.equal(next.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z)).length, 0)
  assert.deepEqual(ids(next), ids(without))
  // A second load brings nothing twice, and what was taken stays away.
  next.state.pickups = next.state.pickups.filter((a) => a.id !== 'moody:rooms')
  next.load(next.save())
  assert.deepEqual(left().map((l) => l.length), [finds.length - 1, ammo.length])
})

test('real infected come at somebody on the stage from every side', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.infiltration = false
  sim.state.vehicles = []
  sim.plant(waterlooPosts())
  for (const goal of ['stage', 'rooms', 'plaza', 'deck', 'pond'] as const)
    for (const from of ['lawn', 'plaza', 'yard', 'court', 'garden', 'rooms', 'ring'] as const) {
      if (goal === from) continue
      sim.state.zombies = []
      const p = sim.state.players.p,
        m = sim.spawn(places[from], '', 'runner')
      let hurt = false
      for (let i = 0; i < 60 * 70 && !hurt; i++) {
        Object.assign(p, places[goal], { hp: 100, vehicle: '', roof: '', inside: '' })
        // It has heard where to go, however far off that is.
        Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
        sim.step({ p: {} })
        hurt = p.hp < 100
      }
      assert.ok(hurt, `${from} to ${goal}: stopped at ${[m.x, m.z, m.y].map((v) => v.toFixed(1)).join()}`)
    }
})

test('real infected come round the garages next door, to the end of the plaza, and into the creek and out again', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.infiltration = false
  sim.state.vehicles = []
  sim.plant(waterlooPosts())
  for (const [from, goal] of [
    [stand(322, -49.8), places.lawn], [stand(333, -47), places.lawn], [stand(312, -6), places.lawn],
    [places.lawn, stand(330.8, -49.8)], [places.lawn, stand(318.4, -49.8)], [places.lawn, stand(315.3, -12.6)], [places.trinity, stand(347, -86)],
    [places.lawn, places.edge], [places.edge, places.lawn],
    [places.lawn, places.creek], [places.river, places.creek], [places.pond, places.creek], [places.shoal, places.creek], [places.creek, places.shoal], [places.creek, places.bridge], [places.creek, places.river],
  ]) {
    sim.state.zombies = []
    const p = sim.state.players.p,
      m = sim.spawn(from, '', 'runner')
    let hurt = false
    for (let i = 0; i < 60 * 70 && !hurt; i++) {
      Object.assign(p, goal, { hp: 100, vehicle: '', roof: '', inside: '' })
      Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
      sim.step({ p: {} })
      hurt = p.hp < 100
    }
    assert.ok(hurt, `${from.x}, ${from.z} to ${goal.x}, ${goal.z}: stopped at ${[m.x, m.z, m.y].map((v) => v.toFixed(1)).join()}`)
  }
})

test('a runner that a corner of the pond stops while it turns comes on', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.infiltration = false
  sim.state.vehicles = []
  sim.plant(waterlooPosts())
  // Which of them it stops hangs on their stride and on how they stand.
  for (const z of [135.9, 137.3])
    for (let phase = 0; phase < 6.2; phase += 0.5)
      for (const yaw of [0, 1.5, 3]) {
        sim.state.zombies = []
        const p = sim.state.players.p, m = sim.spawn(stand(417.5, z), '', 'runner')
        Object.assign(m, { phase, yaw })
        let hurt = false
        for (let i = 0; i < 60 * 12 && !hurt; i++) {
          Object.assign(p, places.pond, { hp: 100, vehicle: '', roof: '', inside: '' })
          Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
          sim.step({ p: {} })
          hurt = p.hp < 100
        }
        assert.ok(hurt, `from ${[z, phase, yaw]}: stopped at ${[m.x, m.z].map((v) => v.toFixed(2)).join()}`)
      }
})

test('a mixed crowd round somebody on the spit of the pond stands and does not shiver', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.infiltration = false
  sim.state.vehicles = []
  sim.state.zombies = []
  sim.plant(waterlooPosts())
  const p = sim.state.players.p, spot = stand(420.4, 134)
  for (let i = 0; sim.state.zombies.length < 44; i++) {
    const x = spot.x + Math.cos(i * 2.4) * (3 + (i % 23) / 2), z = spot.z + Math.sin(i * 2.4) * (3 + (i % 23) / 2)
    if (sim.blocked(x, z, 0.4)) continue
    Object.assign(sim.spawn(stand(x, z), '', (['shambler', 'shambler', 'shambler', 'runner', 'heavy', 'crawler'] as const)[i % 6]), { x, z, hp: 1e6, alert: 60 })
  }
  let path = 0, net = 0
  const step = () => {
    Object.assign(p, spot, { hp: 100, vehicle: '', roof: '', inside: '' })
    sim.step({ p: {} })
  }
  for (let i = 0; i < 60 * 20; i++) step()
  const from = sim.state.zombies.map((m) => [m.x, m.z])
  let was = from
  for (let i = 0; i < 30; i++) {
    step()
    const now = sim.state.zombies.map((m) => [m.x, m.z])
    now.forEach((q, k) => (path += Math.hypot(q[0] - was[k][0], q[1] - was[k][1])))
    was = now
  }
  was.forEach((q, k) => (net += Math.hypot(q[0] - from[k][0], q[1] - from[k][1])))
  assert.ok((path - net) / 44 < 0.08, 'to and fro: ' + (path - net) / 44)
})

test('one of them that runs against a leaning wall frees itself', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.infiltration = false
  sim.state.vehicles = []
  sim.plant(waterlooPosts())
  // By the spit before the inlet, whose wall leans in on whoever goes south; facing it.
  const p = sim.state.players.p,
    m = sim.spawn(stand(420.357, 136.24), '', 'runner')
  Object.assign(m, { x: 420.357, z: 136.24, yaw: 1.76 })
  for (let i = 0; i < 360; i++) {
    Object.assign(p, places.pond, { hp: 100, vehicle: '', roof: '', inside: '' })
    Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
    sim.step({ p: {} })
  }
  assert.ok(m.z < 130, `still at ${m.x.toFixed(1)}, ${m.z.toFixed(1)}`)
})

test('somebody on foot walks up onto the stage, out by the wing and through the rooms, and up the creek', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    p = sim.state.players.p
  sim.state.infiltration = false
  sim.state.vehicles = []
  sim.plant(waterlooPosts())
  Object.assign(p, places.lawn, { hp: 100 })
  const walk = (way: number[][], each?: () => void) => {
    let next = 0
    for (let i = 0; i < 6000 && next < way.length; i++) {
      const [x, z] = way[next]
      if (Math.hypot(p.x - x, p.z - z) < 0.8) next++
      sim.state.zombies = []
      sim.step({ p: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z) } })
      each?.()
    }
    assert.equal(next, way.length, `stopped at ${[p.x, p.z, p.y].map((v) => v.toFixed(1)).join()}`)
  }
  walk([[372, 30], [360, 22], [358.6, 8], [359, 5.3], [362, 0], [372, -1], [375.5, -0.3], [379, -2], [379, 6], [378.4, 12], [388, 26]], () => {
    if (inRooms(p.x, p.z, p.y)) assert.ok(Math.abs(p.y - floor) < 0.3)
  })
  // Through the pond up the creek, out by the ledge in the west; by the bank in the east; and under both arches over the weir.
  for (const way of [
    [[436, 44], [436.5, 26], [428, 23], [424.5, 24]],
    [[436, 44], [438, 14], [446.5, 9], [452, 8]],
    [[436, 44], [440, 12], [442, 0], [444, -8], [441, -14], [434.5, -24], [434, -50], [434, -64], [433, -48], [433, -14], [432, -1], [436.5, 12], [436, 44]],
  ]) {
    Object.assign(p, stand(...(way[0] as [number, number])), { hp: 100, vy: 0 })
    assert.ok(p.y < pondLevel)
    walk(way)
  }
})

test('a car still gets over the bridge to the lawn, into the yard and round the ring', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    p = sim.state.players.p,
    sedan = JSON.stringify(sim.state.vehicles.find((v) => v.name === 'Sedan')!)
  sim.state.infiltration = false
  sim.plant(waterlooPosts())
  for (const way of [
    [[463, 3.4], [440, -3.7], [421, -9.6], [408, -4], [403, 8], [392, 22], [378, 30]],
    [[421, -9.6], [408, -24], [398, -40], [385, -48], [377.6, -43], [371.5, -34], [366.5, -22]],
    [[392, 40], [408, 50], [420, 56], [432, 66], [436, 86], [428, 104], [410, 112]],
  ]) {
    const [[x, z], [X, Z]] = way,
      place = { x, z, y: sim.ground(x, z), yaw: Math.atan2(X - x, z - Z) }
    sim.state.vehicles = [Object.assign(JSON.parse(sedan), place, { id: 'car', speed: 0, driver: 'p' })]
    Object.assign(p, place, { vehicle: 'car', hp: 100, vy: 0 })
    let next = 1
    for (let i = 0; i < 1500 && next < way.length; i++) {
      const c = sim.state.vehicles[0],
        [u, v] = way[next],
        turn = Math.atan2(u - c.x, c.z - v) - c.yaw
      sim.state.zombies = []
      if (Math.hypot(c.x - u, c.z - v) < 3) next++
      sim.step({ p: { forward: c.speed > 6 ? 0 : 0.5, right: Math.max(-1, Math.min(1, 2 * Math.atan2(Math.sin(turn), Math.cos(turn)))), yaw: c.yaw } })
    }
    assert.equal(next, way.length, `stopped at ${[sim.state.vehicles[0].x, sim.state.vehicles[0].z].map((v) => v.toFixed(1)).join()}`)
  }
})

test('a game saved in the old park puts nobody in a wall or under a floor', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    next = await createSim(world, ['p'], 'runner')
  const spots = [[356, 24], [376, 5], [345, 22], [360, 44], [389, -19], [366, -5], [411, 161], [436, 90], [343.6, 148], [440, -7], [372, 71], [400, 170], [349, 116], [438, 20], [434, 38], [445, 22], [434.5, -30], [429, 33], [428.5, 24]]
  // Since the park opened its creek has been dug wider: those saves say 6.
  const dug = spots.filter(([x, z]) => x > 426 && z < 50).map((p) => [...p, 6])
  assert.equal(dug.length, 7)
  for (const [x, z, revision = 5] of [...spots, ...dug]) {
    const saved = JSON.parse(sim.save()),
      car = saved.state.vehicles.find((v: { name: string }) => v.name === 'Sedan'),
      find = saved.state.pickups[0]
    Object.assign(saved, { bedRevision: revision, roofRevision: revision })
    Object.assign(saved.state.players.p, { x, z, y: 19, roof: '', inside: '', vehicle: '' })
    Object.assign(car, { x, z, y: 19, driver: '' })
    Object.assign(find, { x, z, y: 19, inside: '' })
    next.load(JSON.stringify(saved))
    // Everything stands on what is there now at once, and nothing in a wall.
    const p = next.state.players.p,
      v = next.state.vehicles.find((q) => q.id === car.id)!,
      left = next.state.pickups.find((q) => q.id === find.id)!
    for (const q of [p, v, left]) assert.ok(Math.abs(q.y - next.ground(q.x, q.z, q.y)) < 0.05, [revision, x, z, q.x, q.z, q.y].join())
    assert.ok(!next.blocked(p.x, p.z, 0.35) && !next.blocked(v.x, v.z, 0.9) && !next.blocked(left.x, left.z, 0.2), [x, z].join())
    for (let i = 0; i < 30; i++) next.step({ p: {} })
    assert.ok(Math.abs(p.y - next.ground(p.x, p.z, p.y)) < 0.05, [x, z, p.y].join())
    // A save made now keeps the revision, so nothing is moved twice.
    assert.equal(JSON.parse(next.save()).bedRevision, 7)
  }
})

test('layers tell the rooms from the plaza over them', () => {
  assert.deepEqual(layersAt(places.rooms), [1])
  assert.deepEqual(layersAt(places.above), [0])
  assert.deepEqual(layersAt(places.deck), [2])
  assert.deepEqual(layersAt(places.under), [0])
  assert.deepEqual(layersAt(places.bridge), [3])
  assert.equal(parkWay(places.stage, places.lawn), undefined)
})
