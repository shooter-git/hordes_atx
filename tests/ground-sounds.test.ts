import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { Sound } from '../src/audio'
import { cues } from '../src/creatures/cues'
import '../src/creatures/drownedMind'
import { City, within } from '../src/city'
import { courses, stream } from '../src/creekBeds'
import bank from '../src/data/sfx.json'
import { Fall } from '../src/fall'
import { drawn, grounded, kinds, layGround, soft, tread, underfoot, wet, type Footfall, type Sole } from '../src/footing'
import { fountains } from '../src/longCenterPlan'
import { isGone } from '../src/nowPlan'
import { lines } from '../src/railPlan'
import { centre, lake, lakeDeck, lines as union, road } from '../src/unionPlan'
import { dug, siteDeck } from '../src/siteYard'
import { creekLevel, pondLevel, rapids, stillWater } from '../src/waterlooPlan'
import * as site from '../src/worksPlan'
import { joinZilker, unpackZilker } from '../src/zilker'
import { lakeAt, lakeLevel, lakeside, waterAt, waterside } from '../src/waterside'

const open = (path: string) => new Uint8Array(readFileSync(path)).buffer
let city: City
before(async () => {
  const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  city = new City(joinZilker(world, await unpackZilker(open('public/data/zilker.bin'))))
  city.addAccess()
  await layGround(open('public/data/ground.bin'))
})
/** Somebody on foot, or swimming where the run has them swim. */
const at = (x: number, z: number, y?: number) => ({ x, z, y: y ?? (city.water(x, z) && city.bridge(x, z) === undefined ? -0.7 : city.ground(x, z)) })
const heard = (x: number, z: number, y?: number) => waterside(city, at(x, z, y))
const quiet = (x: number, z: number, y?: number) => {
  assert.equal(heard(x, z, y).creek, 0, `water at ${x}, ${z}`)
}
const treads = (x: number, z: number, sole: Sole, y?: number) => assert.equal(underfoot(city, at(x, z, y)), sole, `at ${x}, ${z}`)
/** The middle of the northernmost track of the Red Line, across the site's frame. */
const trackAt = (u: number) => {
  for (const { p } of lines)
    for (let i = 1; i < p.length; i++) {
      const [a, b] = [p[i - 1], p[i]].sort((c, d) => c[0] - d[0])
      if (u >= a[0] && u <= b[0]) return a[1] + ((b[1] - a[1]) * (u - a[0])) / (b[0] - a[0])
    }
  throw Error(`No track at ${u}`)
}
/** Everywhere on foot between two places, a metre and a half apart. */
function* walk([x, z]: number[], [X, Z]: number[]) {
  const n = Math.ceil(Math.hypot(X - x, Z - z) / 1.5)
  for (let i = 0; i <= n; i++) yield [x + ((X - x) * i) / n, z + ((Z - z) * i) / n]
}

test('Across the Great Lawn at Zilker there is grass underfoot and no water to hear', () => {
  let grass = 0,
    all = 0
  for (const [x, z] of walk([-2850, 730], [-2350, 830])) {
    quiet(x, z)
    assert.ok(lakeside(city, at(x, z), 60) > 25)
    all++
    if (underfoot(city, at(x, z)) === 'step-grass') grass++
  }
  // There are a few small slabs in it.
  assert.ok(grass > all * 0.98, `${grass} of ${all}`)
})
test('Along the Union Pacific there are stones underfoot, and timber on its bridges', () => {
  let stones = 0,
    all = 0
  for (const line of union)
    for (const [x, z, y] of line) {
      if (z > 1600) continue
      all++
      if (underfoot(city, at(x, z, y)) === 'step-gravel') stones++
    }
  assert.ok(stones > all * 0.95, `${stones} of ${all}`)
  for (const s of [0, 120, 250, 380]) treads(...lake.at(s, centre), 'step-wood', lakeDeck)
  treads(...road.at(20, centre), 'step-wood', 13.2)
  // The street under the canopy and the walk by the painted wall are hard.
  treads(-1256, 840, 'step')
  treads(...road.at(20, 0), 'step', city.ground(...road.at(20, 0), 6))
  assert.equal(heard(...lake.at(180, centre), lakeDeck).creek, 0)
})
test('Lou Neff Point stands over still water', () => {
  // Down the bank from the walk at the point, and in.
  for (const z of [830, 838, 850, 801, 760]) quiet(-2110, z)
  treads(-2110, 838, 'step-gravel')
  treads(-2110, 801, 'step-water')
  treads(-2110, 760, 'paddle')
})
test('Barton Creek stands level with the lake and is as quiet', () => {
  for (const [x, z] of walk([-2250, 890], [-2289, 968])) {
    const p = at(x, z)
    quiet(x, z)
    assert.ok(lakeside(city, p, 60) > 25, 'its song starts by the lake')
    assert.ok(!wet(underfoot(city, p)))
  }
  // The middle of the creek is out of anyone's depth.
  treads(-2300, 985, 'paddle')
})
test('Auditorium Shores: a lawn, and a shore with no waves on it', () => {
  for (const [x, z] of walk([-1000, 1400], [-900, 1430])) {
    quiet(x, z)
    treads(x, z, 'step-grass')
  }
  for (const z of [1290, 1280, 1270, 1260, 1252, 1240, 1200]) quiet(-1100, z)
})
test('The hike and bike trail crunches where it is drawn in granite', () => {
  for (const [x, z] of [[-1274, 993], [-1106, 1105], [-1201, 1215], [-76, 1720], [-283, 2007], [145, 2372]]) treads(x, z, 'step-gravel')
})
test('Surveyed walks and plazas are hard, and their lawns are not', () => {
  // The plaza by the trail, the oval at Palmer Pond, the docks, a white walk in Waterloo Park.
  for (const [x, z] of [[-1230, 1016], [-1174, 1478], [-172, 1610], [386, 75]]) treads(x, z, 'step')
  for (const [x, z] of [[-1240, 958], [-1180, 1452], [388, 40]]) treads(x, z, 'step-grass')
  // Bark in the playground, loose rock over the pond, and the bare lots beside the lawn at Zilker.
  treads(355, 109, 'step-brush')
  treads(390, 130, 'step-gravel')
  treads(-2900, 500, 'step-gravel')
})
test('Barton Springs Pool is still water between hard walks and lawns', () => {
  // The north and the south walk, the lower dam, the bathhouse's court and the shelf under the cliff.
  for (const [x, z] of [[-2900, 1182], [-2880, 1217], [-2822.8, 1205], [-3035, 1186], [-3040, 1251.2]]) treads(x, z, 'step')
  // Both lawns, and trodden earth by the creek.
  for (const [x, z] of [[-2935, 1186], [-2890, 1250], [-2770, 1152]]) treads(x, z, 'step-grass')
  // The shallow end is waded, and the deep end is out of one's depth.
  treads(-3080, 1230, 'step-water')
  treads(-2900, 1200, 'paddle')
  // Nothing is heard of it from the water or its edge; the gap in the lower dam runs.
  for (const [x, z] of [[-3080, 1230], [-3095, 1243], [-2900, 1200], [-2840, 1190], [-2900, 1182], [-2880, 1217], [-2890, 1250], [-2958, 1184], [-3040, 1251.2]]) quiet(x, z)
  const spill = heard(-2819, 1187).creek
  assert.ok(spill > 0.3, `${spill}`)
  quiet(-2800, 1187)
  // The creek below it stands level with the lake.
  treads(-2770, 1180, 'paddle')
  quiet(-2770, 1180)
})
test('Congress Avenue, a lobby and a roof are hard, dry and out of earshot of water', () => {
  for (const [x, z] of walk([-10, 700], [70, 440])) {
    quiet(x, z)
    if (drawn(x, z) !== kinds.grass) treads(x, z, 'step')
  }
  let rooms = 0
  for (const b of city.world.buildings) {
    const x = b.p.reduce((s, p) => s + p[0], 0) / b.p.length,
      z = b.p.reduce((s, p) => s + p[1], 0) / b.p.length
    // Well inside the walls: the map's squares are a metre wide.
    if (isGone(b.id) || !drawn(x, z) || [-1.5, 0, 1.5].some((d) => !within(x + d, z, b.p) || !within(x, z + d, b.p))) continue
    // The floor inside, and the roof over it, by the lake as anywhere.
    // The convention center is a hole in the ground today.
    if (city.dock(x, z) || waterAt(city, x, z) || dug(x, z)) continue
    treads(x, z, 'step')
    treads(x, z, 'step', city.ground(x, z) + b.h)
    rooms++
  }
  assert.ok(rooms > 1000, `${rooms}`)
})
test('A room, a garage under a lawn and a deck over one are hard', () => {
  const [x, z] = [-2610, 770]
  treads(x, z, 'step-grass')
  assert.equal(underfoot(city, { ...at(x, z), inside: 'lobby' }), 'step')
  treads(x, z, 'step', city.ground(x, z) - 3)
  treads(x, z, 'step', city.ground(x, z) + 3)
})
test("The convention center's dig is broken rock under a hard deck, and the railway lies in stones", () => {
  const on = (u: number, v: number, sole: Sole, y?: number) => treads(...site.at(u, v), sole, y)
  for (const [u, v] of [[10, 0], [-60, -60], [60, -100], [43, 120]]) on(u, v, 'step-gravel', siteDeck(...site.at(u, v), 0))
  on(-50, 100, 'step', site.deck)
  // Under the deck there is rock again.
  on(-50, 100, 'step-gravel', site.floor)
  // Between the rails, on a platform, on the red path and where a street crosses.
  for (const u of [20, 150, 290]) on(u, trackAt(u), 'step-gravel')
  on(30, -150.4, 'step')
  on(20, -141.8, 'step')
  on(111, trackAt(111), 'step')
})
test('Along the edge of a path the feet keep to one sound', () => {
  const changes = (steady: boolean) => {
    let last: Footfall | undefined,
      n = 0
    // Down the north shore, a stride at a time.
    for (const [a, b] of [[[-1100, 1048], [-841, 1142]], [[-841, 1142], [-585, 1223]]])
      for (const [x, z] of walk(a, b)) {
        const now = steady ? tread(city, at(x, z), last) : { sole: underfoot(city, at(x, z)) }
        if (last && now.sole !== last.sole) n++
        last = { t: 0, ...now }
      }
    return n
  }
  assert.ok(changes(true) < changes(false) * 0.7, `${changes(true)} of ${changes(false)}`)
  // A narrow walk is still heard, a step late, and water at once.
  const lawn: Footfall = { t: 0, sole: 'step-grass' },
    walked = at(-1230, 1016)
  assert.equal(tread(city, walked, { ...lawn, edge: true }).sole, 'step')
  assert.equal(tread(city, at(-2110, 801), lawn).sole, 'step-water')
})
test('Docks are boards over still water', () => {
  for (const [x, z] of [[-250, 1564], [-218, 1603], [-174, 1631]]) {
    treads(x, z, 'step-wood')
    quiet(x, z)
  }
  // Swimming beside one is still swimming.
  assert.ok(wet(underfoot(city, { x: -195, z: 1640, y: -0.7 })))
})
test('A bridge over the lake is dry, and the water under it is wet', () => {
  for (const [x, z] of [[-530, 1539], [-793, 1387], [-1534, 1033]]) {
    quiet(x, z)
    treads(x, z, 'step')
    // Someone in the water below still swims.
    const below = { x, z, y: -0.7 }
    assert.ok(wet(underfoot(city, below)))
    quiet(x, z, -0.7)
  }
})
test('The creeks splash in their beds and run close by, and are gone up the bank', () => {
  let bed = 0,
    beside = 0
  for (const c of courses)
    for (const s of c) {
      if (!within(s.x, s.z, city.boundary) || city.bridge(s.x, s.z) !== undefined || city.water(s.x, s.z)) continue
      const p = at(s.x, s.z)
      if (!waterAt(city, s.x, s.z)) continue
      assert.ok(wet(underfoot(city, p)), `${s.x}, ${s.z}`)
      bed++
      // The lowest reaches stand level with the lake, and Waterloo Park holds its creek still.
      if (s.y < 0.3 || stillWater(s.x, s.z)) continue
      const { creek } = waterside(city, p)
      assert.ok(creek > 0.25, `${s.x}, ${s.z}: ${creek}`)
      beside++
      // The inlet's falls at Waterloo Park are higher than the creek beside them.
      const over = waterside(city, { ...p, y: p.y + 7 })
      assert.ok(over.creek < 0.01 || s.x > 400 && Math.abs(s.z - 165) < 20, `${s.x}, ${s.z}`)
    }
  assert.ok(bed > 800 && beside > 700, `${bed}, ${beside}`)
})
test('In Waterloo Park the creek is waded from wall to wall, and heard only where it falls', () => {
  // By the pond, below the sill, by the ledge, between the banks, and beside the old course in the pool above the bridge.
  for (const [x, z] of [[430.5, 44], [446.5, 44], [438, 34], [434, 24], [443, 20], [430.5, 9], [434, -20], [432.5, -40]]) {
    const w = waterAt(city, x, z)
    assert.equal(w?.y, creekLevel(x, z), `${x}, ${z}`)
    assert.ok(wet(underfoot(city, at(x, z, w!.bed))), `${x}, ${z}`)
  }
  assert.equal(waterAt(city, 420, 118)?.y, pondLevel)
  // Out of it on both sides, and on the bridge over it.
  treads(427.9, 23, 'step')
  treads(440, -25, 'step-gravel')
  treads(424, 11, 'step-grass')
  treads(436, -5, 'step', 19.4)
  // The still water makes no sound of its own. The riffle, the weir and the inlet do.
  for (const [x, z] of [[438, 44], [434, 20], [434, -30], [440, 90]]) quiet(x, z)
  for (const [x, z, , , y] of rapids) assert.ok(heard(x, z, y).creek > 0.3, `${x}, ${z}`)
  assert.ok(heard(411, 143).creek > 0.3)
})
test('Nowhere on dry land splashes, or hears water that is more than 25 m from any', () => {
  const plays = fountains.map((p) => p.reduce(([a, b], [x, z]) => [a + x / p.length, b + z / p.length], [0, 0]))
  let land = 0,
    sounding = 0
  // Any water drawn within so many metres, asked for in rings from the nearest out.
  const near = (x: number, z: number, reach: number) => {
    for (let r = 0; r <= reach; r += 2)
      for (let k = 0, n = Math.max(1, Math.ceil(r * 3.2)); k < n; k++)
        if (waterAt(city, x + r * Math.cos((2 * Math.PI * k) / n), z + r * Math.sin((2 * Math.PI * k) / n))) return true
    return plays.some(([a, b]) => Math.hypot(a - x, b - z) < 25) || Math.hypot(x + 73, z - 124) < 40 || Math.hypot(x - 411, z - 161) < 32
  }
  for (let x = -3557; x < 1430; x += 11)
    for (let z = -1557; z < 3060; z += 11) {
      if (!within(x, z, city.boundary)) continue
      const p = at(x, z)
      // As the land is drawn: above the lake's sheet, and in no creek or pond.
      const dry = !waterAt(city, x, z) || p.y > lakeLevel + 0.4 && city.bridge(x, z) !== undefined
      if (!dry) continue
      land++
      assert.ok(!wet(underfoot(city, p)), `splash at ${x}, ${z}`)
      if (!waterside(city, p).creek) continue
      sounding++
      assert.ok(near(x, z, 25), `water heard at ${x}, ${z}`)
    }
  assert.ok(land > 60000 && sounding > 500 && sounding < land * 0.04, `${sounding} of ${land}`)
})
test("Inside the City's outline of the lake, a bank that is drawn dry is dry", () => {
  let banks = 0
  for (const zilker of [false, true])
    for (let x = zilker ? -3500 : -1650; x < (zilker ? -1700 : 550); x += 7)
      for (let z = zilker ? 0 : 850; z < (zilker ? 1200 : 2900); z += 7) {
        if (!city.water(x, z) || lakeAt(city, x, z) || stream(x, z) !== undefined || city.bridge(x, z, -0.7) !== undefined) continue
        const bed = city.ground(x, z, -0.7)
        assert.ok(bed > lakeLevel - 1e-6, `${x}, ${z}: ${bed}`)
        // The run has them swim here all the same.
        assert.ok(!wet(underfoot(city, { x, z, y: -0.7 })), `${x}, ${z}`)
        banks++
      }
  assert.ok(banks > 50, `${banks}`)
})
test('What falls sounds of what it falls on', () => {
  const lawn = at(-2610, 770),
    street = at(-10, 700),
    lake = at(-2110, 760)
  assert.deepEqual(grounded(city, 'body-fall', street), ['body-fall', 1, 1])
  assert.equal(grounded(city, 'body-fall', lake)[0], 'step-water')
  assert.equal(grounded(city, 'casing', lake)[1], 0)
  assert.ok(grounded(city, 'casing', lawn)[1] < 0.3)
  assert.equal(grounded(city, 'step', lawn)[0], 'step-grass')
  assert.deepEqual(grounded(city, 'glass', lake), ['glass', 1, 1])
  // A Drowned dragging itself over land drips. It does not wade.
  assert.ok(!cues['drowned-haul'].sounds.some(([key]) => key === 'step-water'))
})
test('The infected are heard on the ground they walk on, as everyone is', () => {
  const heard = (place: { x: number; y: number; z: number }) => {
    const sound = new Sound(),
      played: string[] = [],
      group = { speaker: { connect() {}, disconnect() {} }, pending: 1 }
    Object.assign(sound, { place: () => ({ tone: {}, group }), play: (key: string, _: object, __: number, gain: number) => gain > 0 && played.push(key) })
    const call = { what: 'step', at: { ...place, id: 'm' }, id: 'm', layers: [['body-fall', 0.2, 0.6], ['step', 0.4, 0.7]], after: 0, hz: 3400, ref: 5 }
    ;(sound as unknown as { say(sim: object, p: object, c: object, t: number): void }).say(city, { ...place, x: place.x + 2 }, call, 1)
    return played
  }
  assert.deepEqual(heard(at(-10, 700)), ['body-fall', 'step'])
  assert.deepEqual(heard(at(-2610, 770)), ['body-fall', 'step-grass'])
  assert.deepEqual(heard({ ...at(-2610, 770), inside: 'room' } as ReturnType<typeof at>), ['body-fall', 'step'])
})
test('Every kind of ground has takes enough not to repeat', () => {
  for (const s of ['step', 'step-grass', 'step-brush', 'step-gravel', 'step-wood', 'step-wet', 'step-water', 'ambience-creek'] as const) assert.ok(bank[s] >= 3, s)
  assert.ok(soft('step-grass') && !soft('step-wood'))
})
test('A jump and a drop land once; walking down a bank does not', () => {
  // Looks are taken at every frame, or as the clock of the sound allows.
  const run = (path: (t: number) => { x: number; y: number }, every = 1) => {
    const fall = new Fall()
    let n = 0
    for (let i = 0; i < 180; i += every) if (fall.land({ ...path(i / 60), z: 0 }, every / 60)) n++
    return n
  }
  const jump = (t: number) => Math.max(0, 5.1 * t - 7 * t * t)
  assert.equal(run((t) => ({ x: 0, y: jump(t - 1) })), 1)
  assert.equal(run((t) => ({ x: 9.1 * t, y: jump(t - 1) })), 1)
  assert.equal(run((t) => ({ x: 4.6 * t, y: 3 - Math.min(3, 7 * Math.max(0, t - 1) ** 2) })), 1)
  assert.equal(run((t) => ({ x: 9.1 * t, y: -Math.min(4, 9.1 * 0.3 * t) })), 0)
  assert.equal(run((t) => ({ x: 4.6 * t, y: -0.17 * Math.floor(4.6 * t * 2) })), 0)
  for (const every of [2, 3]) {
    assert.equal(run((t) => ({ x: 9.1 * t, y: jump(t - 1) }), every), 1)
    assert.equal(run((t) => ({ x: 9.1 * t, y: -9.1 * 0.3 * t }), every), 0)
  }
  // Down a bank of three in five the body leaves the ground at every stride. Only
  // the first drop, over its brow, can be a ledge.
  const bank = (speed: number) => {
    const fall = new Fall()
    let n = 0,
      y = 0,
      vy = 0
    for (let i = 0; i < 240; i++) {
      const x = (speed * i) / 60,
        floor = -0.6 * x
      vy -= 14 / 60
      y = Math.max(floor, y + vy / 60)
      if (y === floor) vy = 0
      if (fall.land({ x, y, z: 0 }, 1 / 60, vy === 0)) n++
    }
    return n
  }
  assert.ok(bank(4.6) <= 1 && bank(9.1) <= 1)
})
