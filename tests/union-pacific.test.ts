import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { stationId } from '../src/amtrak'
import { bedCut, inBed } from '../src/creekBeds'
import { drape } from '../src/eastAvenueGround'
import { Batch } from '../src/mesh'
import { shoalBarrier } from '../src/shoalSpans'
import { createSim } from '../src/sim'
import { footing, reaches } from '../src/stepNet'
import { crossing, track, unionBrush, unionWorks } from '../src/unionArt'
import { ammo, beside, crowd, finds } from '../src/unionCrowd'
import { byTrack, canopy, centre, cutAtTerrace, girders, holds, lake, lakeDeck, lakeEnds, lines, pier, piers, road, roadDeck, roadEnds, roadGirder, screen, stair, terrace, toTrack, underTrack } from '../src/unionPlan'
import { unionWay } from '../src/unionWay'
import { byUnion, earth, unionDeck, unionVolumes, yard } from '../src/unionYard'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync(new URL('../public/data/world.json', import.meta.url), 'utf8')) as World,
  sim = await createSim(world, ['p'], 'runner')
type Pos = { x: number; y: number; z: number }
const stand = (x: number, z: number, y = 60): Pos => ({ x, z, y: sim.ground(x, z, y) })
const free = ({ x, z, y }: Pos, r = 0.35) => !sim.blocked(x, z, r) && !shoalBarrier(x, z, y, r)
/** The whole line from North Lamar to the edge of the map, bridges and all. */
const over = (f: typeof lake, from: number, to: number, y: (s: number) => number) =>
  Array.from({ length: Math.ceil((to - from) / 4) + 1 }, (_, i) => Math.min(to, from + i * 4)).map((s) => [...f.at(s, centre), y(s)] as [number, number, number])
const whole = [...lines[0], ...over(lake, lakeEnds[0] + 1, lakeEnds[1] - 1, () => lakeDeck), ...lines[1], ...over(road, roadEnds[0] + 0.5, roadEnds[1] - 0.5, roadDeck), ...lines[2]]

test('one walks the whole line from North Lamar over both bridges to the edge of the map', () => {
  let y = whole[0][2],
    steps = 0
  for (let i = 1; i < whole.length; i++) {
    const [a, b] = [whole[i - 1], whole[i]],
      n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.25))
    for (let k = 0; k < n; k++) {
      const [x, z] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]
      // The map ends a little beyond Barton Springs Road.
      if (z > 1606) continue
      const h = sim.ground(x, z, y),
        at = `${x.toFixed(1)}, ${z.toFixed(1)}: ${y.toFixed(2)} to ${h.toFixed(2)}`
      assert.ok(Math.abs(h - y) < 0.3, at)
      assert.ok(Math.abs(h - (a[2] + ((b[2] - a[2]) * k) / n)) < 0.45, `off its level at ${at}`)
      assert.ok(free({ x, z, y: h }), `shut at ${at}`)
      y = h
      steps++
    }
  }
  assert.ok(steps > 4000)
})

test('wherever one gets to on the bank, its walls and its bridges, one gets away again', () => {
  const rects = [[-1345, -1236, 690, 912], [-1530, -1452, 1205, 1290], [-1688, -1612, 1520, 1604]],
    within = (x: number, z: number) => rects.some(([a, b, c, d]) => x > a && x < b && z > c && z < d) || (x > -1660 && x < -1290 && z > 880 && z < 1560 && (toTrack(x, z).d < 5 || Math.abs(lake.of(x, z)[1] - centre) < 4)),
    key = (p: Pos) => `${p.x} ${p.z} ${Math.round(p.y)}`,
    start = stand(-1256, 850),
    seen = new Map([[key(start), start]]),
    into = new Map<string, string[]>()
  for (const p of seen.values())
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [x, z] = [p.x + i, p.z + j],
        y = within(x, z) ? footing(p, x, z, sim) : undefined
      if (y === undefined) continue
      const q = { x, z, y },
        k = key(q)
      into.set(k, [...(into.get(k) ?? []), key(p)])
      if (!seen.has(k)) seen.set(k, q)
    }
  const back = new Set([key(start)])
  for (const k of back) for (const from of into.get(k) ?? []) back.add(from)
  assert.deepEqual([...seen].filter(([k]) => !back.has(k)).map(([k]) => k), [])
  const [deck, bank] = [[...seen.values()].filter((p) => Math.abs(p.y - lakeDeck) < 0.05 && Math.abs(lake.of(p.x, p.z)[1] - centre) < 2.6), [...seen.values()].filter((p) => p.z > 700 && p.z < 870 && toTrack(p.x, p.z).d < 3)]
  assert.ok(deck.length > 1200 && bank.length > 700, `${deck.length} places on the bridge, ${bank.length} on the bank, ${seen.size} in all`)
  // From the street up on to the track, over the lake and over Barton Springs Road.
  assert.ok([...seen.values()].some((p) => p.z > 1590 && toTrack(p.x, p.z).d < 2 && p.y > 13))
})

test('a stair leads from Walter Seaholm Drive up to the plaza, whose wall holds everybody back', () => {
  let p = stand(...stair.at(15, -2), 9)
  for (let s = 14; s > -4; s -= 0.5) {
    const [x, z] = stair.at(s, -2),
      y = footing(p, x, z, sim)
    assert.ok(y !== undefined && Math.abs(y - p.y) < 0.45, `stopped at ${s} from ${p.y.toFixed(2)}`)
    p = { x, z, y }
  }
  assert.ok(Math.abs(p.y - terrace.y) < 0.06, `${p.y}`)
  for (let s = terrace.from + 1; s < 11; s += 1.7) {
    const [foot, top] = [stand(...stair.at(s, 1.4), 9), stand(...stair.at(s, s < 0 ? -2.2 : -terrace.wide - 0.4))]
    assert.equal(footing(foot, top.x, top.z, sim), undefined, `up the wall at ${s}`)
    if (s < 0) assert.ok(foot.y < 8.2 && Math.abs(top.y - terrace.y) < 0.06, `${s}: ${foot.y.toFixed(2)}, ${top.y.toFixed(2)}`)
  }
  // Paving ends at the wall and leaves the stair open.
  const [a, b, c] = [stair.at(-10, 1), stair.at(-10, -1), stair.at(-8, -1)]
  for (const part of cutAtTerrace([a, b, c])) assert.equal(new Set(part.map(([x, z]) => stair.of(x, z)[1] > 0)).size, 1)
  assert.equal(cutAtTerrace([stair.at(2, -1), stair.at(3, -1), stair.at(3, -2)]).length, 0)
})

test('the painted wall and the abutments hold back whoever stands at their foot', () => {
  for (const { id, p, back } of holds)
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]],
        l = Math.hypot(b[0] - a[0], b[2] - a[2]),
        n: [number, number] = [(b[2] - a[2]) / l, -(b[0] - a[0]) / l],
        way = Math.sign(n[0] * back[i][0] + n[1] * back[i][1]),
        [x, z] = [(a[0] + b[0]) / 2, (a[2] + b[2]) / 2],
        foot = stand(x - n[0] * way * 0.8, z - n[1] * way * 0.8, 5)
      if ((a[1] + b[1]) / 2 - foot.y < 1.5 || l < 0.4) continue
      assert.equal(footing(foot, x + n[0] * way * 0.8, z + n[1] * way * 0.8, sim), undefined, `${id} ${i}: up from ${foot.y.toFixed(1)}`)
    }
  // The street before the painted wall is level across, up to its foot.
  for (const { face: [x, , z], back } of screen.filter((q) => q.tip)) {
    const [foot, lane] = [stand(x - back[0], z - back[1]), stand(x - back[0] * 5, z - back[1] * 5)]
    assert.ok(Math.abs(foot.y - lane.y) < 0.9, `${x}, ${z}: ${foot.y.toFixed(2)} at the wall, ${lane.y.toFixed(2)} on the street`)
  }
})

test('the streets below the painted wall and under the road bridge lie as measured', () => {
  // The flight's ground; the game stays within three quarters of a metre above it.
  for (const [x, z, y] of [[-1256, 774, 9.29], [-1256, 798, 7.69], [-1256, 822, 6.69], [-1256, 846, 6.4], [-1262, 864, 6.58], [-1269, 882, 6.51], [-1634, 1566, 6.72], [-1650, 1561, 6.74], [-1665, 1557, 6.75]]) {
    const h = sim.ground(x, z, 7)
    assert.ok(h > y - 0.1 && h < y + 0.8, `${x}, ${z}: ${h.toFixed(2)}, measured ${y}`)
  }
})
test('boats pass between the piers, cars under both bridges, and aircraft strike the girders', async () => {
  const s = await createSim(world, ['p'], 'runner')
  for (let i = 5; i < 9; i++) {
    const s0 = (piers[i] + piers[i + 1]) / 2,
      [x, z] = lake.at(s0, centre)
    assert.ok(s.water(x, z), `${s0}`)
    assert.ok(!s.blocked(x, z, 2) && !shoalBarrier(x, z, 0, 2), `the span at ${s0}`)
    const [a, b] = lake.at(piers[i], centre)
    assert.ok(s.blocked(a, b, 0.5) || shoalBarrier(a, b, 0, 0.5) || unionVolumes.some((v) => v.id === `union-pier${i}`), `the pier at ${piers[i]}`)
    // Who stands there is on the ties, with the lake below.
    assert.ok(Math.abs(s.ground(x, z, 20) - lakeDeck) < 0.01)
  }
  const under = (f: typeof lake, at: number, d: number, low: number) => {
    const [x, z] = f.at(at, d),
      y = s.ground(x, z, 7)
    assert.ok(y < low - 3.3, `${at}, ${d}: ${y}`)
    assert.ok(!s.blocked(x, z, 1.1) && !shoalBarrier(x, z, y, 1.1), `${at}, ${d}`)
  }
  for (const d of [-14, -5, 0, 5, 14]) {
    under(lake, -7, d, canopy.y)
    under(road, 20, d, roadGirder.lo)
  }
  const girder = unionVolumes.find((v) => v.id.startsWith('union-girder-w'))!
  assert.ok(girder.underside === girders.lo && girder.h === girders.hi)
})

test('a car drives the line over the lake, not through the painted wall, and a fire truck passes below both bridges', async () => {
  const s = await createSim(world, ['p'], 'runner'),
    p = s.state.players.p,
    lot = s.state.vehicles.map((v) => JSON.stringify(v))
  s.state.infiltration = false
  const drive = (name: string, by: number[][], seconds: number, y: number, top: number) => {
    const [x0, z0] = by[0],
      start = { x: x0, z: z0, y: s.ground(x0, z0, y), yaw: Math.atan2(by[1][0] - x0, z0 - by[1][1]) }
    s.state.vehicles = [Object.assign(JSON.parse(lot.find((v) => v.includes(`"name":"${name}"`))!), start, { id: 'car', speed: 0, driver: 'p' })]
    Object.assign(p, start, { vehicle: 'car', vy: 0, roof: '', inside: '' })
    let next = 1
    for (let i = 0; i < seconds * 60 && next < by.length; i++) {
      const c = s.state.vehicles[0],
        [x, z] = by[next],
        yaw = Math.atan2(x - c.x, c.z - z)
      if (Math.hypot(c.x - x, c.z - z) < 3.5) next++
      s.state.zombies = []
      p.hp = 100
      s.step({ p: { forward: Math.abs(c.speed) > top ? 0 : 1, right: Math.max(-1, Math.min(1, Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) * 3)), yaw } })
      if (next < by.length && Math.hypot(...lake.of(c.x, c.z).map((v, k) => (k ? v - centre : 0))) < 2 && lake.of(c.x, c.z)[0] > 0 && lake.of(c.x, c.z)[0] < 380 && name === 'Sedan') assert.ok(Math.abs(c.y - lakeDeck) < 0.1, `off the deck: ${c.y}`)
    }
    const { x, z, y: level } = s.state.vehicles[0]
    return { done: next === by.length, x, z, level }
  }
  const across = whole.filter(([, , y], i) => i % 3 === 0 && y > 12 && whole[i][1] > 662 && whole[i][1] < 1590).map(([x, z]) => [x, z]),
    over = drive('Sedan', across, 150, 60, 14)
  assert.ok(over.done && over.level > 13, `${Object.values(over)}`)
  const wall = drive('Sedan', [[-1251, 800], [-1275, 800]], 6, 8, 9)
  assert.ok(!wall.done && wall.x > -1262 && wall.level < 9, `${Object.values(wall)}`)
  for (const by of [[[-1257, 805], [-1258, 845], [-1273.5, 887.8]], [[-1666, 1557], [-1630, 1566], [-1596, 1575]]]) {
    const below = drive('Fire truck', by, 30, 8, 7)
    assert.ok(below.done && below.level < 9, `${Object.values(below)}`)
  }
})

test('the infected find the way up to somebody on the bridges and on the bank', async () => {
  const s = await createSim(world, ['p'], 'runner')
  s.state.infiltration = false
  s.state.vehicles = []
  const at = (f: typeof lake, t: number, y: number) => ({ x: f.at(t, centre)[0], z: f.at(t, centre)[1], y })
  const cases: [string, Pos, Pos][] = [
    ['the street on to the lake bridge', stand(-1255, 860), at(lake, 40, lakeDeck)],
    ['the painted wall to the track', stand(-1256, 815), stand(-1281, 815)],
    ['the track to the street', stand(-1281, 815), stand(-1256, 815)],
    ['the street to the plaza', stand(-1256, 850), stand(-1244, 858)],
    ['the plaza to the street', stand(-1244, 858), stand(-1258, 852)],
    ['the south bank on to the bridge', stand(-1500, 1240), at(lake, 350, lakeDeck)],
    ['Barton Springs Road on to its bridge', stand(-1660, 1558), at(road, 20, 13.2)],
    ['its bridge down to the road', at(road, 20, 13.2), stand(-1665, 1556)],
    ['the bridge to the trail below', at(lake, 60, lakeDeck), stand(...lake.at(60, 14))],
  ]
  for (const [name, from, to] of cases) {
    s.state.zombies = []
    const p = s.state.players.p,
      m = s.spawn(from, '', 'runner')
    let hurt = false
    for (let i = 0; i < 60 * 100 && !hurt; i++) {
      Object.assign(p, to, { hp: 100, vehicle: '', roof: '', inside: '' })
      Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
      s.step({ p: {} })
      hurt = p.hp < 100
    }
    assert.ok(hurt, `${name}: stopped at ${[m.x, m.z, m.y].map((v) => v.toFixed(1)).join()}, next ${unionWay(m, to)}`)
  }
})

test('who strayed on to the line and what lies there are in place, and older games gain them once', async () => {
  const ours = (a: { id: string }) => a.id.startsWith('rail:')
  assert.equal(beside, stationId)
  for (const [x, z, y] of [...crowd, ...finds.map((f) => f.slice(2)), ...ammo.map((f) => f.slice(1))] as [number, number, number][]) {
    const p = { x, z, y: sim.ground(x, z, y) }
    assert.ok(free(p) && Math.abs(p.y - y) < 0.6 && toTrack(x, z).d < 400, `${x}, ${z}: ${p.y}, not ${y}`)
  }
  assert.equal(sim.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z)).length, crowd.length)
  const next = await createSim(world, ['p'], 'runner')
  next.load(sim.save())
  assert.deepEqual(JSON.parse(next.save()).state, JSON.parse(sim.save()).state)
  const saved = JSON.parse(sim.save()),
    ids = (s: typeof sim) => s.state.zombies.map((m) => m.id)
  delete saved.railRevision
  for (const k of ['pickups', 'caches']) saved.state[k] = saved.state[k].filter((a: { id: string }) => !ours(a))
  next.load(JSON.stringify(saved))
  const left = () => [next.state.pickups, next.state.caches].map((l) => l.filter(ours).length)
  assert.deepEqual(left(), [finds.length, ammo.length])
  assert.deepEqual(ids(next), ids(sim))
  next.state.pickups = next.state.pickups.filter((a) => a.id !== 'rail:bend')
  next.load(next.save())
  assert.deepEqual(left(), [finds.length - 1, ammo.length])
})

test('a game saved before the bank rose puts nobody in it, in a wall or in the air', async () => {
  const next = await createSim(world, ['p'], 'runner')
  for (const [x, z] of [[-1265, 780], [-1268, 815], [-1281, 815], [-1262, 800], [-1290, 885], [-1296, 872], [-1484, 1242], [-1500, 1286], [-1560, 1398], [-1637, 1546], [-1656, 1584], [-1646, 1564]]) {
    const saved = JSON.parse(sim.save()),
      car = saved.state.vehicles.find((v: { name: string }) => v.name === 'Sedan'),
      find = saved.state.pickups[0]
    delete saved.railRevision
    Object.assign(saved.state.players.p, { x, z, y: 9, roof: '', inside: '', vehicle: '' })
    Object.assign(car, { x, z, y: 9, driver: '' })
    Object.assign(find, { x, z, y: 9, inside: '' })
    next.load(JSON.stringify(saved))
    const p = next.state.players.p,
      v = next.state.vehicles.find((q) => q.id === car.id)!,
      left = next.state.pickups.find((q) => q.id === find.id)!
    for (const q of [v, left]) assert.ok(Math.abs(q.y - next.ground(q.x, q.z, q.y)) < 0.05, `${x}, ${z}: ${q.x}, ${q.z}, ${q.y}`)
    assert.ok(free(p, 0.3) && free(left, 0.2), `${x}, ${z}`)
    for (let i = 0; i < 40; i++) next.step({ p: {} })
    assert.ok(Math.abs(p.y - next.ground(p.x, p.z, p.y)) < 0.05, `${x}, ${z}: ${p.y}`)
  }
})

// ---- What is drawn --------------------------------------------------------------------------------
const bare = (x: number, z: number) => {
  // The ground as the city draws it: the terrain with its raster, without the decks.
  const deck = byUnion(x, z) ? undefined : sim.ground(x, z, 5)
  return deck ?? sim.ground(x, z, -3)
}
const all = (near: boolean) => {
  const out: { x: number; z: number; g: Batch }[] = []
  unionWorks((x, z, work) => {
    const g = new Batch()
    work(g, bare, near, bare)
    out.push({ x, z, g })
  })
  return out
}
const bridge = new Batch()
for (const step of crossing(bridge)) assert.equal(step, undefined)
test('the rails, the ties and the decks are drawn where one walks', () => {
  const group = [...all(true).map(({ g }) => g.mesh()), bridge.mesh()],
    ray = new T.Raycaster(new T.Vector3(), new T.Vector3(0, -1, 0))
  for (const m of group) (m.material as T.Material).side = T.DoubleSide
  const off: string[] = []
  for (let i = 0; i < whole.length; i += 3) {
    const [x, z, y] = whole[i]
    if (z > 1606) continue
    const h = sim.ground(x, z, y + 0.3)
    ray.ray.origin.set(x, h + 1, z)
    const hit = ray.intersectObjects(group)[0]
    if (!hit || Math.abs(hit.point.y - h) > 0.28) off.push(`${x.toFixed(1)},${z.toFixed(1)}: ${hit?.point.y.toFixed(2)} for ${h.toFixed(2)}`)
  }
  assert.deepEqual(off, [])
  // The bank behind the walls is drawn too, for the ground of the map stays below.
  assert.ok(earth.length > 400)
  let bald = 0
  for (const { p, v } of earth) {
    const [x, z] = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length],
      y = v.reduce((s, q) => s + q[1], 0) / v.length
    ray.ray.origin.set(x, y + 0.5, z)
    const hit = ray.intersectObjects(group)[0]
    if (!hit || Math.abs(hit.point.y - y) > 0.4) bald++
  }
  // A planter stands on some of it.
  assert.ok(bald < earth.length * 0.04, `${bald} of ${earth.length}`)
})
test('the track runs on through every joint without a bend, a step or a gap', () => {
  type Spot = { x: number; z: number; y: number }
  const onBridge = (f: typeof lake, from: number, to: number, y: (s: number) => number): Spot[] =>
    Array.from({ length: Math.round((to - from) / 4) + 1 }, (_, i, n = Math.round((to - from) / 4)) => from + ((to - from) * i) / n).map((s) => {
      const [x, z] = f.at(s, centre)
      // Rails lie thirteen centimetres over the deck there and twenty over the bed elsewhere.
      return { x, z, y: y(s) - 0.07 }
    })
  // From the map's western edge to its southern one.
  const chain: [string, Spot[]][] = [
    ['west', [...track.west].reverse()], ['North Lamar', track.lamar], ['north', track.north], ['the first span', track.lead],
    ['the lake', onBridge(lake, piers[0], lakeEnds[1], () => lakeDeck)], ['middle', track.middle], ['Barton Springs Road', onBridge(road, roadEnds[0], roadEnds[1], roadDeck)],
    ['last', track.last], ['south', track.south],
  ]
  const ends = (l: Spot[]) => [l[0], l[l.length - 1]]
  for (let i = 1; i < chain.length; i++) {
    const [[m, p], [n, q]] = [chain[i - 1], chain[i]],
      [a, b] = [ends(p)[1], ends(q)[0]]
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) < 0.02, `${m} and ${n} lie ${Math.hypot(a.x - b.x, a.z - b.z).toFixed(3)} m apart`)
    // At the map's edges it lies on the ground, whose level is not known here.
    if (m !== 'west' && n !== 'south') assert.ok(Math.abs(a.y - b.y) < 0.02, `${m} at ${a.y}, ${n} at ${b.y}`)
  }
  const line = chain.flatMap(([, l], i) => (i ? l.slice(1) : l)),
    sharp: string[] = []
  for (let i = 1; i + 1 < line.length; i++) {
    const [a, b, c] = [line[i - 1], line[i], line[i + 1]],
      [d, e] = [Math.atan2(b.z - a.z, b.x - a.x), Math.atan2(c.z - b.z, c.x - b.x)],
      turn = Math.abs(Math.atan2(Math.sin(e - d), Math.cos(e - d))),
      radius = (Math.hypot(b.x - a.x, b.z - a.z) + Math.hypot(c.x - b.x, c.z - b.z)) / 2 / turn
    if (radius < 130 && turn > 0.004) sharp.push(`${b.x.toFixed(1)},${b.z.toFixed(1)}: ${((turn * 180) / Math.PI).toFixed(2)} degrees`)
  }
  assert.deepEqual(sharp, [])
})
test('the lines of the painted wall and the white round them fade into one grey', () => {
  const [near, far] = [true, false].map((n) => all(n).find(({ x, z }) => x === -1261 && z === 819)!.g.geo().attributes),
    kind = (i: number) => (near.uv.getX(i) >= 8600 && near.uv.getX(i) < 9480 ? Math.floor((near.uv.getX(i) - 8600) / 55) : -1),
    black = (i: number) => near.color.getZ(i),
    at = (i: number) => new T.Vector3().fromBufferAttribute(near.position, i)
  let wall = -1,
    lines = 0,
    dark = 0
  const greys: number[] = []
  for (let i = 0; i < near.position.count; i++) {
    const k = kind(i)
    if (k < 0) continue
    if (k < 8) {
      if (wall < 0 || i > wall + 3) wall = i
      greys.push(black(i))
      continue
    }
    // What a line fades to is what the wall has at the same place.
    const p = at(i),
      w = [[0, 1, 2], [0, 2, 3]].map((t) => t.map((j) => wall + j)).map((t) => ({ t, b: T.Triangle.getBarycoord(p, ...(t.map((j) => at(j)) as [T.Vector3, T.Vector3, T.Vector3]), new T.Vector3())! })).sort((a, b) => Math.min(...b.b.toArray()) - Math.min(...a.b.toArray()))[0],
      grey = w.t.reduce((s, j, n) => s + black(j) * w.b.toArray()[n], 0)
    lines++
    if (Math.abs(grey - black(i)) > 0.01) dark++
  }
  assert.ok(lines > 2000, `${lines} corners of lines`)
  assert.equal(dark, 0)
  assert.ok(greys.every((g) => g >= 0 && g <= 1) && Math.max(...greys) > 0.2)
  // Further off stands the same wall without its lines, in the same grey.
  const plain = Array.from({ length: far.uv.count }, (_, i) => i).filter((i) => far.uv.getX(i) >= 11000 && far.uv.getX(i) < 11100)
  assert.equal(plain.length, greys.length)
})
test('the piers stand in the bed of the lake and the walls in the ground', () => {
  for (const s of piers.slice(1, -1)) {
    const [x, z] = lake.at(s, centre)
    if (sim.water(x, z)) assert.ok(pier.foot <= -2.5)
  }
  // Nothing hangs in the air at the foot of the painted wall.
  const wall = all(false).find(({ x, z }) => x === -1261 && z === 819)!.g.mesh().geometry.attributes.position
  let low = 0
  for (const { face: [x, , z], back } of screen) {
    const street = bare(x - back[0] * 0.8, z - back[1] * 0.8)
    for (let i = 0; i < wall.count; i++) if (Math.hypot(wall.getX(i) - x, wall.getZ(i) - z) < 0.01 && wall.getY(i) < street - 0.1) low++
  }
  assert.ok(low >= screen.length)
})
test('no tree grows up through a bridge, and those beside it stay', () => {
  const at = (f: typeof lake, s: number, d: number) => underTrack(...f.at(s, centre + d))
  assert.ok(at(lake, 26.5, 2.1) && at(lake, 373.5, 0.1) && at(lake, 126.7, 2.6) && at(road, 20, -4))
  assert.ok(!at(lake, 304.6, -7.5) && !at(lake, 341, -4.9) && !at(lake, 420, 0) && !at(road, 20, 6))
})
test('the gravel that lay flat along the line makes way for the track', () => {
  assert.ok(byTrack(-1281, 815) && byTrack(-1550, 1379) && !byTrack(-1256, 815) && !byTrack(-1200, 900))
  assert.ok(drape([[0, 0], [5, 0], [5, 5]], 2.5).length > 2)
  // Under the ballast the ground lies no higher than the bed.
  const high: string[] = []
  for (const line of lines)
    for (const [x, z, y] of line) if (z < 1606 && inBed(x, z) && Math.hypot(...lake.of(x, z).map((v, i) => (i ? 0 : v - 186))) > 210 && bare(x, z) > y + 0.08) high.push(`${x.toFixed(1)},${z.toFixed(1)}: ${bare(x, z).toFixed(2)} over ${y.toFixed(2)}`)
  assert.deepEqual(high, [])
  assert.ok(Number.isFinite(bedCut(-1281, 815)))
})
test('the railway stays within what it may cost', () => {
  const count = (g: Batch) => g.geo().index!.count / 3,
    [near, far] = [true, false].map((n) => all(n).map(({ x, z, g }) => ({ x, z, n: count(g) }))),
    sum = (l: { n: number }[]) => l.reduce((s, a) => s + a.n, 0),
    cells = new Map<string, number>()
  for (const { x, z, n } of near) {
    const k = `${Math.floor(x / 240)},${Math.floor(z / 240)}`
    cells.set(k, (cells.get(k) ?? 0) + n)
  }
  // The old bridge alone had thirteen thousand.
  assert.ok(count(bridge) < 4000, `${count(bridge)}`)
  assert.ok(sum(near) < 56000 && sum(far) < 11500, `${sum(near)} and ${sum(far)}`)
  assert.ok(Math.max(...cells.values()) < 13500, [...cells].join(' '))
  let shrubs = 0
  const planting = { shrub: () => shrubs++ } as unknown as Parameters<typeof unionBrush>[2]
  for (let x = -1800; x < -1200; x += 240) for (let z = 600; z < 1800; z += 240) unionBrush(x, z, planting, bare)
  assert.ok(shrubs > 80 && shrubs < 760, `${shrubs} shrubs`)
  assert.ok(yard.blocks.length < 80)
  assert.ok(reaches(stand(-1256, 850), stand(-1256, 846), sim))
  assert.equal(unionDeck(-1256, 850), undefined)
})
