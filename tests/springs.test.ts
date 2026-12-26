import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { shoalBarrier } from '../src/shoalSpans'
import { covered, drawnGround, laid, narrowest, packed } from '../pipeline/springs-cliff'
import { laidBeds, type Data } from '../src/springsCliff'
import { afloat, landHere, shapeAt } from '../src/springsGround'
import { ammo, beside, crowd, finds } from '../src/springsCrowd'
import { byLedges, floors, house, inHouse, shelf, swimLevel } from '../src/springsPlan'
import { links, nodes, springsWay, swum } from '../src/springsWay'
import { footing, reaches } from '../src/stepNet'
import { SpringsArt } from '../src/springs'
import { yardFar } from '../src/springsYard'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const read = (name: string) => readFileSync(new URL('../public/data/' + name, import.meta.url)),
  bin = read('zilker.bin'),
  park = await unpackZilker(bin.buffer.slice(bin.byteOffset, bin.byteOffset + bin.length) as ArrayBuffer),
  world = joinZilker(JSON.parse(read('world.json').toString()) as World, park),
  sim = await createSim(world, ['p'], 'runner')

/** Every half metre from the creek's bed to the gravel beach: who can stand there, who gets there, and who gets away again. */
const area = { x: -3166, z: 1130, cols: 800, rows: 344, step: 0.5 }
const spot = (k: number) => [area.x + ((k % area.cols) + 0.5) * area.step, area.z + (Math.floor(k / area.cols) + 0.5) * area.step] as const
const level = (x: number, z: number) => (sim.wet(x, z) ? -0.7 : sim.ground(x, z))
let toured: { free: Uint8Array; there: Uint8Array; back: Uint8Array } | undefined
function tour() {
  if (toured) return toured
  const n = area.cols * area.rows,
    free = new Uint8Array(n),
    high = new Float32Array(n)
  for (let k = 0; k < n; k++) {
    const [x, z] = spot(k),
      y = level(x, z)
    high[k] = y
    free[k] = Number(!sim.blocked(x, z, 0.35) && !shoalBarrier(x, z, y, 0.32))
  }
  const step = (a: number, b: number) => free[b] && !shoalBarrier(...spot(b), high[a], 0.32)
  const flood = (forth: boolean) => {
    const seen = new Uint8Array(n),
      line = [Math.floor((1150 - area.z) / area.step) * area.cols + Math.floor((-3000 - area.x) / area.step)]
    seen[line[0]] = 1
    for (const a of line)
      for (const d of [1, -1, area.cols, -area.cols]) {
        const b = a + d
        if (b < 0 || b >= n || (Math.abs(d) === 1 && Math.floor(a / area.cols) !== Math.floor(b / area.cols)) || seen[b] || !free[b] || !(forth ? step(a, b) : step(b, a))) continue
        seen[b] = 1
        line.push(b)
      }
    return seen
  }
  return (toured = { free, there: flood(true), back: flood(false) })
}
const listed = (keep: (k: number) => boolean) => {
  const out: string[] = []
  for (let k = 0; k < area.cols * area.rows; k++) if (keep(k)) out.push(spot(k).map((v) => v.toFixed(1)).join())
  return out
}

test('one can walk and swim all round the pool, and nobody is ever caught there', () => {
  const { free, there, back } = tour()
  const lost = listed((k) => !!there[k] && !back[k])
  assert.ok(lost.length === 0, `no way back from ${lost.length}: ${lost.slice(0, 12).join(' ')}`)
  // The planted round bed is behind a wall to sit on, which one can only jump.
  const shut = listed((k) => !!free[k] && !there[k] && Math.hypot(spot(k)[0] + 2952.7, spot(k)[1] - 1169.3) > 8.5)
  assert.ok(shut.length < 60, `${shut.length} never reached: ${shut.filter((_, i) => i % Math.ceil(shut.length / 12) === 0).join(' ')}`)
  // Nobody comes into the fenced spring.
  for (const f of floors.filter((o) => o.kind !== 'bed')) {
    let [all, reached] = [0, 0]
    listed((k) => {
      if (shapeAt(...spot(k))?.floor === f && free[k]) reached += Number(!!there[k]) * Math.sign(++all)
      return false
    })
    assert.ok(all > 0 && reached >= all * 0.97, `${f.id}: ${reached} of ${all}`)
  }
})

test('every step of the infected at the pool can be walked both ways', () => {
  const own = swum(sim),
    shut: string[] = []
  nodes.forEach((a, i) => {
    for (const j of links[i]) if (i < j && !(reaches(a, nodes[j], own) && reaches(nodes[j], a, own))) shut.push(`${a.x},${a.z},${a.y} to ${nodes[j].x},${nodes[j].z},${nodes[j].y}`)
  })
  assert.deepEqual(shut, [])
  assert.ok(nodes.length > 900)
})

test('one hunted anywhere at the pool is found from the car park, and from the water', () => {
  const own = swum(sim),
    goals: [string, number, number][] = [
      ['the west court', ...house(12, 11.5)], ['a shower', ...house(6, 4.4)], ['the exhibition', ...house(43, 11)], ['the drum', ...house(50, 8)], ['the south wing', ...house(48.6, 29)],
      ['the east court', ...house(72, 22)], ['its corner room', ...house(60, 14.6)], ['its south room', ...house(79, 28)], ['the north walk', -2900, 1182.6], ['the plaza', -3104, 1218], ['the upper dam', -3110.2, 1240],
      ['under the cliff', -3040, 1251.2], ['the gravel', -3102, 1245], ['the board', -2963.6, 1223], ['the south walk', -2900, 1220], ['the south lawn', -2870, 1280], ['the lower dam', -2825.4, 1196],
      ['the apron', -2814, 1198], ['the deep end', -2880, 1195], ['the shallow end', -3080, 1235], ['the creek', -2800, 1178],
    ]
  for (const from of [[-3000, 1146], [-2900, 1200]] as const)
    for (const [name, x, z] of goals) {
      const goal = { x, z, y: own.ground(x, z) },
        by: string[] = []
      assert.ok(!sim.blocked(x, z, 0.35) && !shoalBarrier(x, z, goal.y, 0.32), name)
      let m = { x: from[0], z: from[1], y: own.ground(from[0], from[1]) } as { x: number; y: number; z: number },
        n = 0
      for (; n < 200; n++) {
        const next = springsWay(m, goal, sim)
        if (!next) break
        by.push(next.map((v) => v.toFixed(0)).join())
        const y = footing(m, next[0], next[1], own)
        if (y === undefined) break
        m = { x: next[0], z: next[1], y }
      }
      assert.ok(Math.hypot(m.x - x, m.z - z) < 13 && reaches(m, goal, own), `${name}: at ${m.x},${m.z},${m.y} after ${n} by ${by.slice(-12).join(' ')}`)
    }
})

test('the last swimmers and what they left are in place, and a save gives them back', async () => {
  const ours = (a: { id: string }) => a.id.startsWith('springs:')
  for (const [x, z, y] of [...crowd, ...finds.map((f) => f.slice(2)), ...ammo.map((f) => f.slice(1))] as [number, number, number][]) {
    assert.ok(!sim.blocked(x, z, 0.35) && !shoalBarrier(x, z, sim.ground(x, z, y), 0.32), `${x}, ${z} is not free`)
    assert.ok(Math.abs(sim.ground(x, z, y) - y) < 0.9, `${x}, ${z}: ${sim.ground(x, z, y)}, not ${y}`)
    const k = Math.floor((z - area.z) / area.step) * area.cols + Math.floor((x - area.x) / area.step)
    assert.ok(tour().there[k], `${x}, ${z} is out of reach`)
  }
  assert.ok(crowd.some(([x, z]) => afloat(x, z)))
  const stood = sim.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z))
  assert.equal(stood.length, crowd.length)
  const bare = { ...world, buildings: world.buildings.map((b) => (b.id === beside ? { ...b, id: 'elsewhere' } : b)) }
  const without = await createSim(bare, ['p'], 'runner'),
    ids = (s: typeof sim) => s.state.zombies.map((m) => `${m.id} ${m.kind}`)
  assert.deepEqual(ids(sim), ids(without))

  const next = await createSim(world, ['p'], 'runner')
  next.load(sim.save())
  assert.deepEqual(JSON.parse(next.save()).state, JSON.parse(sim.save()).state)
  // One from before gains the finds, and nobody is moved to the pool.
  const saved = JSON.parse(without.save())
  delete saved.poolRevision
  next.load(JSON.stringify(saved))
  const left = () => [next.state.pickups, next.state.caches, next.state.vehicles].map((l) => l.filter(ours))
  assert.deepEqual(left().map((l) => l.length), [finds.length, ammo.length, 1])
  assert.deepEqual(ids(next), ids(without))
  assert.equal(next.state.zombies.filter((m) => crowd.some(([x, z]) => m.x === x && m.z === z)).length, 0)
  next.state.pickups = next.state.pickups.filter((a) => a.id !== 'springs:cliff')
  next.load(next.save())
  assert.deepEqual(left().map((l) => l.length), [finds.length - 1, ammo.length, 1])
})

test('a game saved before the pool puts nobody in a wall, the train or the air', async () => {
  const next = await createSim(world, ['p'], 'runner')
  // Where one could stand then: the car park, the walk before the old wall, the platform, the playground, the dry creek.
  for (const [x, z] of [[-3010, 1148], [-2952.7, 1158], [-2852, 1136.4], [-2868, 1137.6], [-2856, 1146], [-2850.4, 1117.6], [-2836, 1164], [-2700, 1180], [-2912, 1134]]) {
    const saved = JSON.parse(sim.save()),
      car = saved.state.vehicles.find((v: { name: string }) => v.name === 'Sedan'),
      find = saved.state.pickups[0]
    delete saved.poolRevision
    Object.assign(saved.state.players.p, { x, z, y: 8, roof: '', inside: '', vehicle: '' })
    Object.assign(car, { x, z, y: 8, driver: '' })
    Object.assign(find, { x, z, y: 8, inside: '' })
    next.load(JSON.stringify(saved))
    const p = next.state.players.p,
      v = next.state.vehicles.find((q) => q.id === car.id)!,
      left = next.state.pickups.find((q) => q.id === find.id)!
    for (const q of [v, left]) assert.ok(Math.abs(q.y - next.ground(q.x, q.z, q.y)) < 0.05, [x, z, q.x, q.z, q.y].join())
    assert.ok(!next.blocked(p.x, p.z, 0.35) && !next.blocked(left.x, left.z, 0.2), [x, z].join())
    for (let i = 0; i < 40; i++) next.step({ p: {} })
    assert.ok(next.wet(p.x, p.z) || Math.abs(p.y - next.ground(p.x, p.z, p.y)) < 0.05, [x, z, p.y].join())
  }
})

/** Walks or swims through places in turn, and tells how far one got. */
function go(s: typeof sim, way: number[][], each?: () => void) {
  const p = s.state.players.p
  let next = 0
  for (let i = 0; i < way.length * 60 * 40 && next < way.length; i++) {
    const [x, z] = way[next]
    if (Math.hypot(p.x - x, p.z - z) < 0.9) next++
    s.state.zombies = []
    s.step({ p: { forward: 1, yaw: Math.atan2(x - p.x, p.z - z) } })
    each?.()
  }
  return next === way.length ? '' : `stopped at ${[p.x, p.z, p.y].map((v) => v.toFixed(1)).join()} before ${way[next]}`
}
test('one dives in, swims across and climbs out on every side', async () => {
  const s = await createSim(world, ['p'], 'runner'),
    p = s.state.players.p
  s.state.infiltration = false
  s.state.vehicles = []
  Object.assign(p, { x: -2900, z: 1182.6, y: s.ground(-2900, 1182.6, 2), hp: 100, roof: '', inside: '', vehicle: '' })
  let swam = 0,
    high = 0
  const count = () => {
    if (!afloat(p.x, p.z)) return
    swam++
    if (Math.abs(p.y - swimLevel) > 0.05) high++
  }
  // Over the south walk and lawn, back in, and out by each kind of edge.
  assert.equal(go(s, [[-2900, 1200], [-2900, 1220], [-2902, 1234], [-2900, 1220], [-2880, 1200]], count), '')
  // But for the moment of the fall.
  assert.ok(swam > 200 && high < 80, `${high} of ${swam} not at the water's level`)
  for (const out of [[-2850, 1168.6], [-2947, 1197], [-3012, 1217.6], [-3100, 1244], [-2968.6, 1229.6], [-2964, 1223], [-2890, 1217], [-2822.6, 1200]]) {
    assert.equal(go(s, [out]), '')
    assert.ok(!afloat(p.x, p.z) && p.y > swimLevel + 0.05, `still in the water at ${out}`)
    assert.equal(go(s, [[-2990, 1225]].concat(out[0] > -2940 ? [[-2900, 1200]] : []).slice(-1)), '')
  }
  // The walk is too high to climb at the shallow end, but for the ramp.
  assert.equal(go(s, [[-3040, 1224.6], [-3046, 1224], [-3059, 1224.8], [-3062, 1223.4], [-3080, 1223.4]]), '')
  // Round by the shelf under the cliff, over the upper dam and back by the north walk.
  assert.equal(go(s, [[-2990, 1225], [-2964.5, 1223.4], [-2961.5, 1229.4], [-2968, 1233.5], [-2976, 1240.4], [-2984, 1245.6], ...shelf.map(([x, z]) => [x, z]), [-3112, 1246], [-3112, 1218], [-3108, 1212.4], [-3094, 1223.6]]), '')
  assert.equal(p.hp, 100)
})
test('one walks in at the porch, through the hall, the show and both courts, and down to the water', async () => {
  const s = await createSim(world, ['p'], 'runner'),
    p = s.state.players.p
  s.state.infiltration = false
  s.state.vehicles = []
  Object.assign(p, { x: -3012, z: 1150, y: s.ground(-3012, 1150), hp: 100, roof: '', inside: '', vehicle: '' })
  const rooms = [[50.6, 2], [50.6, 8], [45, 9.4], [36, 9.4], [27.6, 9], [24.8, 9], [13.4, 11.4], [19, 12.1], [25.2, 12.1], [25.2, 16.8], [21.6, 16.8], [21.6, 19.4], [32, 19.6], [35, 16.6], [35, 12], [46, 9.4], [50.6, 10], [50.6, 16], [56.6, 19.8], [60, 19.8], [70, 21.8], [66.3, 22.2], [63.4, 23.6], [62.9, 27.6], [62.9, 31.4], [76, 32]]
  assert.equal(go(s, rooms.map(([a, b]) => house(a, b))), '')
  assert.equal(go(s, [[-2959.6, 1184.6], [-2958.9, 1197.4], [-2950, 1206]]), '')
})
test('the infected come at somebody anywhere at the pool, and swim after them', async () => {
  const s = await createSim(world, ['p'], 'runner')
  s.state.infiltration = false
  s.state.vehicles = []
  const spots: Record<string, readonly [number, number]> = {
    lot: [-2990, 1146], court: house(12, 11.4), show: house(29, 9), north: [-2900, 1183], south: [-2900, 1219.6], lawn: [-2880, 1245], cliff: [-3040, 1251.2], water: [-2890, 1198], dam: [-2823.8, 1196], train: [-2875, 1143],
  }
  for (const goal of ['court', 'south', 'water', 'cliff', 'dam'])
    for (const from of ['lot', 'show', 'north', 'lawn', 'water', 'train']) {
      if (goal === from) continue
      s.state.zombies = []
      const place = (k: string) => ({ x: spots[k][0], z: spots[k][1], y: s.ground(...spots[k], 5) }),
        p = s.state.players.p,
        m = s.spawn(place(from), '', 'runner')
      let hurt = false
      for (let i = 0; i < 60 * 90 && !hurt; i++) {
        Object.assign(p, place(goal), { hp: 100, vehicle: '', roof: '', inside: '' })
        Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
        s.step({ p: {} })
        hurt = p.hp < 100
      }
      assert.ok(hurt, `${from} to ${goal}: stopped at ${[m.x, m.z, m.y].map((v) => v.toFixed(1)).join()}`)
    }
})
test('the infected who come off the bank below the lower dam are not caught at its edge', async () => {
  const s = await createSim(world, ['p'], 'runner'), p = s.state.players.p
  Object.assign(s.state, { infiltration: false, vehicles: [], zombies: [] })
  const goal = { x: -2823.8, z: 1196, y: s.ground(-2823.8, 1196) },
    all = Array.from({ length: 16 }, (_, i) => {
      const x = -2801.8 + (i % 4) * 0.3, z = 1203.3 + Math.floor(i / 4) * 0.3
      return Object.assign(s.spawn({ x, z, y: s.ground(x, z) }, '', (['shambler', 'runner', 'heavy', 'crawler'] as const)[i % 4]), { x, z, hp: 1e6 })
    })
  for (let i = 0; i < 60 * 75; i++) {
    Object.assign(p, goal, { hp: 100, vehicle: '', roof: '', inside: '' })
    for (const m of all) Object.assign(m, { alert: 60, tx: p.x, tz: p.z })
    s.step({ p: {} })
  }
  for (const m of all) assert.ok(Math.hypot(m.x - goal.x, m.z - goal.z) < 4, `${m.kind}: stopped at ${[m.x, m.z, m.y].map((v) => v.toFixed(1)).join()}`)
})

test('no car gets into the bathhouse, onto the walks or into the pool', async () => {
  const s = await createSim(world, ['p'], 'runner'),
    p = s.state.players.p,
    sedan = JSON.stringify(s.state.vehicles.find((v) => v.name === 'Sedan')!)
  s.state.infiltration = false
  for (const [x, z, X, Z] of [[-3010, 1146, -3009, 1180], [-2960, 1148, -2966, 1200], [-2940, 1150, -2944, 1200], [-3090, 1150, -3080, 1230], [-2990, 1146, -3040, 1180], [-2836, 1150, -2838, 1200], [-2800, 1150, -2840, 1190]]) {
    const place = { x, z, y: s.ground(x, z), yaw: Math.atan2(X - x, z - Z) }
    s.state.vehicles = [Object.assign(JSON.parse(sedan), place, { id: 'car', speed: 0, driver: 'p' })]
    Object.assign(p, place, { vehicle: 'car', hp: 100, vy: 0 })
    for (let i = 0; i < 700; i++) {
      s.state.zombies = []
      s.step({ p: { forward: 1, yaw: place.yaw } })
      const c = s.state.vehicles[0],
        at = shapeAt(c.x, c.z)
      // The porch is as level as the car park, but nobody drives in at the door.
      assert.ok(!at || at.floor?.kind === 'bed' || (at.floor?.id === 'house' && inHouse(c.x, c.z)[1] < 4.5), `a car from ${x}, ${z} on ${at?.floor?.id ?? 'the water'} at ${c.x.toFixed(1)}, ${c.z.toFixed(1)}`)
    }
  }
})
test('no bed of the cliff runs out in a point, and each keeps its height to its end', () => {
  const land = drawnGround(park),
    file = JSON.parse(read('../../src/data/springsCliff.json').toString()) as Data,
    { beds } = laidBeds()
  assert.deepEqual(packed(laid(land)), file, 'the ground, the shelf or the cliff has changed: npx tsx pipeline/springs-cliff.ts')
  assert.ok(beds.length > 150)
  for (const b of beds) {
    const n = narrowest(b),
      where = `${b.spots[1].u.toFixed(1)} at ${b.lo.toFixed(2)}`
    assert.ok(n.round >= 60 && n.above >= 60, `${where}: a corner of ${Math.min(n.round, n.above).toFixed(0)} degrees`)
    assert.ok(n.height > 0.66, `${where}: ${n.height.toFixed(2)} of its height`)
    assert.deepEqual(covered(b, land), [], `${where}: the ground comes through it`)
  }
})

test('the cliff faces out of the slope and up, not into it', () => {
  const g = new Batch(),
    [up, down, out, back] = [[], [], [], []] as number[][]
  yardFar(g, new Batch())
  const drawn = g.geo(),
    [pos, uv, idx] = [drawn.attributes.position.array, drawn.attributes.uv.array, drawn.index!.array]
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => idx[i + k]),
      at = (k: number, n: number) => pos[k * 3 + n]
    // The beds are the only coarse stone there that lies as high as this over the water's edge.
    if (![a, b, c].every((k) => uv[k * 2] >= 22000 && uv[k * 2] < 22130 && at(k, 0) > -3110 && at(k, 0) < -2984 && at(k, 1) > 2.5)) continue
    const [u, v] = [b, c].map((k) => [0, 1, 2].map((n) => at(k, n) - at(a, n))),
      [x, y, z] = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]],
      size = Math.hypot(x, y, z)
    if (size < 1e-4) continue
    // Tops have their grain at 40 and more; the rest is face, and the dark underneath.
    if ([a, b, c].every((k) => uv[k * 2 + 1] > 1000)) (y > 0 ? up : down).push(size)
    else if (Math.abs(z) / size > 0.7) (z < 0 ? out : back).push(size)
  }
  const sum = (l: number[]) => l.reduce((s, v) => s + v, 0)
  assert.ok(up.length > 200 && out.length > 200, [up.length, out.length].join())
  // Ends that are cut back slantwise look a little into the slope.
  assert.ok(sum(down) < 0.02 * sum(up) && sum(back) < 0.1 * sum(out), [up, down, out, back].map(sum).join())
})

test('no trunk on the cliff comes through the face of a bed', () => {
  const { beds } = laidBeds(),
    trees = park.crowns().filter(([x, z]) => x > -3111 && x < -2984 && z > 1246 && z < 1264)
  // Each of those that were moved is still there.
  for (const [, , u, v] of byLedges) assert.ok(trees.some(([x, z]) => x === u && z === v), `no tree at ${u}, ${v}`)
  for (const [x, z, h] of trees) {
    const y = landHere(x, z),
      r = 1.47 * (0.018 * h + 0.05)
    for (const { spots } of beds)
      for (let i = 1; i < spots.length; i++) {
        const [p, q] = [spots[i - 1], spots[i]],
          [from, to] = [Math.max(x - r, Math.min(p.u, q.u)), Math.min(x + r, Math.max(p.u, q.u))]
        if (from > to || p.u === q.u || Math.max(p.top, q.top) < y - 0.05 || Math.min(p.foot, q.foot) > y + 1.2) continue
        for (const u of [from, (from + to) / 2, to]) {
          const face = p.face + ((q.face - p.face) * (u - p.u)) / (q.u - p.u)
          assert.ok(Math.hypot(u - x, face - z) > r - 0.02, `the trunk at ${x}, ${z} in the bed at ${u.toFixed(2)}, ${face.toFixed(2)}, ${p.foot}`)
        }
      }
  }
})

test('the pool is built without long lists, whose copies a phone would have to hold', () => {
  const { pack } = Batch.prototype
  let longest = 0
  Batch.prototype.pack = function () {
    longest = Math.max(longest, this.pos.length)
    pack.call(this)
  }
  try {
    const m = new T.MeshBasicMaterial(),
      making = SpringsArt.build(park, { earth: m, asphalt: m, stone: m, paint: m, lamps: m, distant: m, water: m, film: m } as Parameters<typeof SpringsArt.build>[1])
    while (!making.next().done);
  } finally {
    Batch.prototype.pack = pack
  }
  assert.ok(longest > 6000 && longest < 14000, `${longest} numbers in one list`)
})
