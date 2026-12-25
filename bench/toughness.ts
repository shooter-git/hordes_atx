// How long each vehicle lasts, and against what. Drives the simulation itself,
// with nothing drawn:
//   node --import tsx bench/toughness.ts [out.json]
//   SRC=<another checkout>/src node --import tsx bench/toughness.ts   an older version
//   ONLY=drive RUNS=6 ...   only the drives through the real city
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import type { Command, Player, Pos, Simulation, Vehicle } from '../src/sim'
import type { World } from '../src/world'

const src = resolve(process.env.SRC ?? 'src')
const load = (file: string) => import(pathToFileURL(resolve(src, file)).href)
const { createSim, vehicles, hulls, weapons } = (await load('sim.ts')) as typeof import('../src/sim')
const { joinZilker, unpackZilker } = (await load('zilker.ts')) as typeof import('../src/zilker')

type Wreck = (v: Vehicle, p: Player, amount: number, ...rest: unknown[]) => void
type Inner = {
  wreck: Wreck
  blast: (p: Player, a: Pos, name: string) => void
  free: (x: number, z: number) => Pos
}
const mph = 2.23694
const land = [
  'Sedan',
  'Tesla Model Y',
  'Pickup',
  'Cybertruck',
  'Police cruiser',
  'State trooper SUV',
  'City bus',
  'Fire truck',
  'Golf cart',
  'Pedicab',
  'Bike',
  'E-scooter',
]
const only = process.env.ONLY

// A dry plain with one long thin wall, x = 50.
const plain: World = {
  buildings: [
    {
      id: 'wall',
      h: 5,
      p: [
        [50, -1900],
        [50.1, -1900],
        [50.1, 1900],
        [50, 1900],
      ],
    },
  ],
  terrain: { x: -2200, z: -2200, step: 5200, cols: 2, rows: 2, heights: [3, 3, 3, 3] },
  roads: [
    {
      name: 'Congress',
      p: [
        [-400, 1900],
        [-400, -1900],
      ],
      w: 18,
    },
  ],
  water: [],
} as unknown as World

async function bare() {
  const sim = await createSim(plain, ['d'])
  const s = sim.state
  Object.assign(s, { zombies: [], infiltration: false, pickups: [], gas: [] })
  s.vehicles = [s.vehicles[0]]
  const v = s.vehicles[0],
    p = s.players.d
  const put = (name: string, x: number, z: number, yaw: number, speed = 0) => {
    Object.assign(v, {
      name,
      x,
      y: 3,
      z,
      yaw,
      speed,
      hp: 100,
      driver: 'd',
      kits: undefined,
      alarmed: true,
      dents: undefined,
    })
    Object.assign(p, { x, y: 3, z, yaw, vehicle: v.id, seat: undefined, hp: 100, role: 'runner' })
    s.zombies = []
  }
  const step = (c: Command = {}) => {
    p.hp = 100
    return sim.step({ d: c })
  }
  return { sim, s, v, p, put, step, inner: sim as unknown as Inner }
}
type Bare = Awaited<ReturnType<typeof bare>>
const round = (n: number, k = 1) => Math.round(n * 10 ** k) / 10 ** k

/** Health lost in one crash square into the wall at this speed. */
function crash({ v, put, step }: Bare, name: string, speed: number) {
  if (speed > vehicles[name].speed) return
  put(name, 50 - vehicles[name].r - 3, 0, Math.PI / 2, speed)
  for (let i = 0; i < 240 && v.hp === 100; i++) {
    if (v.speed > 0) v.speed = speed
    step({ forward: 1 })
  }
  return round(100 - v.hp)
}
/** Seconds of holding the throttle while leaning on the wall at this angle. */
function scrape({ v, put, step }: Bare, name: string, degrees: number) {
  const yaw = (degrees * Math.PI) / 180
  put(name, 50 - vehicles[name].r - 1, 1500, yaw, Math.min(13, vehicles[name].speed))
  let i = 0
  for (; i < 60 * 60 && v.hp > 0; i++) {
    // A driver leaning on the wheel: it keeps coming back to this angle.
    v.yaw = yaw
    if (v.z < -1500) v.z = 1500
    step({ forward: 1 })
  }
  return v.hp > 0 ? `60+ (${round(v.hp, 0)} left)` : round(i / 60)
}
/** Through this many infected, spread over a lane, at about 30 mph. */
function crowd({ sim, s, v, put, step }: Bare, name: string, count: number) {
  const speed = Math.min(13.4, vehicles[name].speed)
  put(name, -300, 1700, 0, speed)
  for (let i = 0; i < count; i++) {
    const m = sim.spawn({ x: -300 + ((i * 0.618) % 1) * 5 - 2.5, y: 3, z: 1680 - i * 1.6 }, '', undefined)
    Object.assign(m, { kind: 'shambler', alert: 60, attack: 0, tx: -300, tz: 1700, hp: 100 })
  }
  const total = s.zombies.length
  for (let i = 0; i < 60 * 60 && v.hp > 0 && v.z > 1680 - count * 1.6 - 12; i++)
    step({ forward: v.speed < speed ? 1 : 0.2 })
  const down = s.zombies.slice(0, total).filter((m) => m.hp <= 0).length
  return v.hp > 0 ? round(v.hp, 0) : `gone after ${down}`
}
/** Seconds with this many shamblers beating on it. */
function mobbed({ sim, v, put, step }: Bare, name: string, count: number, moving: boolean) {
  put(name, -300, 1700, 0, moving ? 5 : 0)
  const [w, front, rear] = hulls[name]
  const around: { m: Simulation['state']['zombies'][number]; side: number; along: number }[] = []
  for (let i = 0; i < count; i++) {
    const side = i % 2 ? 1 : -1,
      along = -rear + ((Math.floor(i / 2) + 0.5) / Math.ceil(count / 2)) * (front + rear)
    const m = sim.spawn({ x: v.x + side * (w + 0.7), y: 3, z: v.z - along }, '', undefined)
    Object.assign(m, { kind: moving ? 'runner' : 'shambler', alert: 60, hp: 1e6 })
    around.push({ m, side, along })
  }
  let i = 0
  for (; i < 60 * 300 && v.hp > 0; i++) {
    for (const { m, side, along } of around)
      Object.assign(m, { x: v.x + side * (w + 0.7), z: v.z - along, alert: 60 })
    if (moving) v.speed = 5
    step({ forward: moving ? 0.2 : 0 })
    if (v.z < -1500) v.z = 1500
  }
  return v.hp > 0 ? '300+' : round(i / 60)
}
/** Rounds it takes, fired in the game from ten metres off its side. */
function shots({ s, v, p, put, step }: Bare, name: string, weapon: string) {
  put(name, -300, 0, 0)
  Object.assign(v, { driver: '' })
  Object.assign(p, { vehicle: '', x: -290, z: 0, yaw: -Math.PI / 2, pitch: 0 })
  const was = v.hp
  let rounds = 0,
    last = 0
  p.gear = [{ name: weapon, ammo: 999, reserve: 999 } as Player['gear'][number]]
  p.slot = 0
  const held = p.gear[0]
  // Aim for the middle of its height.
  const pitch = Math.atan2(hulls[name][3] * 0.5 - 1.6, 10)
  for (let i = 0; i < 60 * 300 && v.hp > 0; i++) {
    const { ammo } = held
    held.reserve = 999
    s.infiltration = false
    step({ fire: i % 2 === 0, aim: true, yaw: -Math.PI / 2, pitch })
    if (held.ammo < ammo) {
      rounds += ammo - held.ammo
      last = v.hp
    }
    if (held.ammo < 5) held.ammo = 999
  }
  return v.hp > 0 ? `${rounds}+ (${round(was - last, 0)} lost)` : rounds
}
/** Health a pipe bomb takes, this far from the middle of it. */
function bomb({ v, p, put, inner }: Bare, name: string, off: number) {
  put(name, -300, 0, 0)
  Object.assign(v, { driver: '' })
  Object.assign(p, { vehicle: '', x: -250 })
  inner.blast(p, { x: v.x + off, y: 3, z: v.z }, 'Pipe bomb')
  return v.hp > 0 ? round(100 - v.hp, 0) : 'gone'
}

// ---- Real drives ----------------------------------------------------------------
// Which part of the simulation asked for the damage, for versions without a cause.
function causeOf(rest: unknown[], amount: number) {
  if (typeof rest[0] === 'string') return rest[0]
  const from = new Error().stack!.split('\n').slice(3, 6).join(' ')
  if (/\.drive\b/.test(from))
    return rest[0]
      ? Math.abs(amount - 0.6) < 1e-9
        ? 'fixture'
        : Math.abs(amount - 1.2) < 1e-9 || Math.abs(amount - 0.24) < 1e-9
          ? 'ram'
          : 'crash'
      : 'crash'
  if (/\.(land|barge|rampage)\b/.test(from)) return 'blow'
  if (/\.blast\b/.test(from)) return 'blast'
  if (/\.(fly|swing)\b/.test(from)) return 'shot'
  return 'other'
}
const real = async () =>
  joinZilker(
    JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World,
    await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer)
  )

/** A route along the mapped streets: joined road ends, never straight back. */
function streets(world: World, sim: Simulation) {
  const near = new Map<string, { road: number; at: number }[]>(),
    key = (p: readonly number[]) => Math.round(p[0] / 3) + ',' + Math.round(p[1] / 3)
  const open = (p: readonly [number, number][]) =>
    p.every((b, i) => {
      const a = p[i - 1] ?? b,
        n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 4) || 1
      return Array.from({ length: n + 1 }, (_, k) =>
        sim.blocked(a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, 1.75)
      ).every((shut) => !shut)
    })
  const roads = world.roads.filter(
    (r) =>
      r.p.length > 1 &&
      r.w >= 7 &&
      !/IH 35|RAMP|TRN|LAMAR|DECK/i.test(r.name) &&
      !r.bridge &&
      open(r.p as [number, number][])
  )
  roads.forEach((r, road) =>
    r.p.forEach((p, at) => near.set(key(p), [...(near.get(key(p)) ?? []), { road, at }]))
  )
  return { roads, near, key }
}
function route(net: ReturnType<typeof streets>, start: Pos, rnd: () => number, want: number) {
  const { roads, near, key } = net
  let best = Infinity,
    road = 0,
    at = 0
  roads.forEach((r, i) =>
    r.p.forEach((p, k) => {
      const d = Math.hypot(p[0] - start.x, p[1] - start.z)
      if (d < best) [best, road, at] = [d, i, k]
    })
  )
  let way = at < roads[road].p.length - 1 ? 1 : -1
  const out: [number, number][] = [[...roads[road].p[at]] as [number, number]]
  for (let long = 0; long < want;) {
    at += way
    const p = roads[road].p[at]
    if (!p) break
    const q = out[out.length - 1]
    long += Math.hypot(p[0] - q[0], p[1] - q[1])
    out.push([p[0], p[1]])
    const on: { road: number; at: number; way: number }[] = []
    for (const o of near.get(key(p)) ?? [])
      for (const w of [1, -1]) {
        const n = roads[o.road].p[o.at + w]
        if (!n) continue
        const ax = p[0] - q[0],
          az = p[1] - q[1],
          bx = n[0] - p[0],
          bz = n[1] - p[1]
        if ((ax * bx + az * bz) / (Math.hypot(ax, az) * Math.hypot(bx, bz) || 1) > -0.3)
          on.push({ ...o, way: w })
      }
    if (!on.length) break
    const straight = on.find((o) => o.road === road && o.way === way)
    const next = straight && rnd() < 0.72 ? straight : on[Math.floor(rnd() * on.length)]
    ;({ road, at, way } = next)
  }
  return out
}
/** Someone driving as people do: brisk on the straights, a little wide in the
 * bends, through whoever is in the road, backing off when stuck. */
async function drive(
  world: World,
  net: ReturnType<typeof streets>,
  name: string,
  seed: number,
  hunt: boolean,
  limit = Number(process.env.SECONDS_EACH ?? 150)
) {
  const sim = await createSim(world, ['d'])
  const s = sim.state,
    p = s.players.d,
    inner = sim as unknown as Inner
  let n = seed * 7919 + 13
  const rnd = () => (n = (n * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff
  s.infiltration = false
  const c = s.sectors[Math.floor(rnd() * s.sectors.length)]
  let path = route(net, { ...c, y: 0 } as unknown as Pos, rnd, 1200)
  for (let k = 0; k < 30 && path.length < 12; k++)
    path = route(net, { x: c.x + rnd() * 400 - 200, z: c.z + rnd() * 400 - 200, y: 0 }, rnd, 1200)
  const v =
    s.vehicles.find((a) => a.name === name && !a.air) ?? s.vehicles.find((a) => a.name === 'Sedan')!
  const [a, b] = path
  Object.assign(v, {
    name,
    x: a[0],
    z: a[1],
    y: sim.ground(a[0], a[1]),
    yaw: Math.atan2(b[0] - a[0], a[1] - b[1]),
    speed: 0,
    hp: 100,
    driver: 'd',
    kits: undefined,
  })
  Object.assign(p, { x: v.x, y: v.y, z: v.z, yaw: v.yaw, vehicle: v.id, roof: '', inside: '' })
  s.vehicles = s.vehicles.filter((o) => o === v || Math.hypot(o.x - v.x, o.z - v.z) > 9)
  const by: Record<string, number> = {},
    hits: Record<string, number> = {}
  const was = inner.wreck
  inner.wreck = function (this: unknown, o: Vehicle, q: Player, amount: number, ...rest: unknown[]) {
    const before = o.hp,
      cause = o === v ? causeOf(rest, amount) : ''
    was.call(sim, o, q, amount, ...rest)
    if (cause && before > 0) {
      by[cause] = (by[cause] ?? 0) + before - o.hp
      hits[cause] = (hits[cause] ?? 0) + 1
    }
  }
  let at = 1,
    back = 0,
    stuck = 0,
    metres = 0,
    i = 0,
    wobble = 0,
    freed = 0,
    prey: (typeof s.zombies)[number] | undefined,
    mark = { x: v.x, z: v.z }
  const pace = Math.min(vehicles[name].speed * 0.62, 17)
  for (; i < limit * 60 && v.hp > 0; i++) {
    p.hp = 100
    while (at < path.length - 1 && Math.hypot(path[at][0] - v.x, path[at][1] - v.z) < 7 + v.speed * 0.55)
      at++
    if (at >= path.length - 1) {
      path = route(net, v, rnd, 1200)
      at = 1
      // A dead end: on from somewhere else.
      for (let k = 0; k < 30 && path.length < 6; k++) {
        const o = s.sectors[Math.floor(rnd() * s.sectors.length)]
        path = route(net, { x: o.x + rnd() * 400 - 200, z: o.z + rnd() * 400 - 200, y: 0 }, rnd, 1200)
      }
      if (Math.hypot(path[0][0] - v.x, path[0][1] - v.z) > 25)
        Object.assign(v, {
          x: path[0][0],
          z: path[0][1],
          y: sim.ground(path[0][0], path[0][1]),
          yaw: Math.atan2(path[1][0] - path[0][0], path[0][1] - path[1][1]),
          speed: 0,
        })
    }
    // Out to run them down: at whoever is near and more or less ahead.
    if (hunt && i % 15 === 0) {
      prey = undefined
      let best = 45
      for (const m of s.zombies) {
        if (m.hp <= 0 || m.inside || m.roof || Math.abs(m.x - v.x) > 45 || Math.abs(m.z - v.z) > 45)
          continue
        const d = Math.hypot(m.x - v.x, m.z - v.z),
          turn = Math.atan2(m.x - v.x, v.z - m.z) - v.yaw
        if (
          d < best &&
          d > 4 &&
          Math.cos(turn) > 0.6 &&
          sim.visible({ x: v.x, y: v.y + 1, z: v.z }, { x: m.x, y: m.y + 1, z: m.z })
        )
          [best, prey] = [d, m]
      }
    }
    if (i % 90 === 0) wobble = (rnd() - 0.5) * 0.16
    const to = prey ? [prey.x, prey.z] : path[at],
      want = Math.atan2(to[0] - v.x, v.z - to[1]) + (prey ? 0 : wobble),
      off = Math.atan2(Math.sin(want - v.yaw), Math.cos(want - v.yaw))
    const goal = pace * Math.max(0.3, 1 - Math.abs(off) * 1.1)
    if (Math.abs(v.speed) < 1) stuck++
    else if (v.speed > 3) stuck = 0
    if (stuck > 45) {
      back = 55
      stuck = 0
    }
    const before = { x: v.x, z: v.z }
    if (back > 0) {
      back--
      sim.step({ d: { forward: -1, right: -Math.sign(off || 1) * 0.6 } })
    } else
      sim.step({
        d: {
          forward: v.speed < goal ? 1 : 0,
          brake: v.speed > goal + 4,
          right: Math.max(-1, Math.min(1, off * 3)),
        },
      })
    metres += Math.hypot(v.x - before.x, v.z - before.z)
    // Hung up for good on something: set down again at the next corner.
    if (i % 600 === 599) {
      if (Math.hypot(v.x - mark.x, v.z - mark.z) < 15) {
        Object.assign(v, {
          x: path[at][0],
          z: path[at][1],
          y: sim.ground(path[at][0], path[at][1]),
          speed: 0,
        })
        freed++
      }
      mark = { x: v.x, z: v.z }
    }
  }
  return {
    name: name + (hunt ? ', hunting' : ''),
    seconds: round(i / 60),
    metres: Math.round(metres),
    hp: round(v.hp),
    killed: p.kills,
    freed,
    by,
    hits,
  }
}

// ---- Everything -------------------------------------------------------------------
const out: Record<string, unknown> = {}
const table = (title: string, rows: Record<string, unknown>[]) => {
  console.log('\n' + title)
  console.table(rows)
  out[title] = rows
}
if (only !== 'drive') {
  const b = await bare()
  const each = (f: (name: string) => Record<string, unknown>) =>
    land.map((name) => ({ name, ...f(name) }))
  table(
    'Health lost in one crash into a wall',
    each((n) => Object.fromEntries([10, 20, 40, 60].map((k) => [k + ' mph', crash(b, n, k / mph)])))
  )
  table(
    'Seconds of holding it against a wall at 30 mph',
    each((n) => Object.fromEntries([3, 10, 25].map((k) => [k + ' degrees', scrape(b, n, k)])))
  )
  table(
    'Health left after a crowd at 30 mph',
    each((n) => Object.fromEntries([10, 30, 100].map((k) => [k + ' infected', crowd(b, n, k)])))
  )
  table(
    'Seconds with a mob beating on it',
    each((n) => ({
      '4 parked': mobbed(b, n, 4, false),
      '10 parked': mobbed(b, n, 10, false),
      '4 runners at 11 mph': mobbed(b, n, 4, true),
    }))
  )
  table(
    'Rounds to destroy it',
    each((n) =>
      Object.fromEntries(
        ['Pistol', 'Rifle', 'Shotgun', 'Scoped rifle']
          .filter((w) => weapons[w])
          .map((w) => [w, shots(b, n, w)])
      )
    )
  )
  table(
    'Health a pipe bomb takes',
    each((n) => Object.fromEntries([0, 2, 4].map((k) => [k + ' m', bomb(b, n, k)])))
  )
}
if (only !== 'cases') {
  const world = await real(),
    net = streets(world, await createSim(world, ['d'])),
    runs = Number(process.env.RUNS ?? 4)
  const all: Awaited<ReturnType<typeof drive>>[] = []
  for (const name of (process.env.CARS ?? 'Sedan,Pickup,City bus,Bike').split(','))
    for (const hunt of [false, true])
      for (let k = 0; k < runs; k++) {
        const r = await drive(world, net, name, k + 1, hunt)
        all.push(r)
        console.log(JSON.stringify(r))
      }
  const names = [...new Set(all.map((r) => r.name))]
  table(
    'A drive through town (up to 2.5 minutes)',
    names.map((name) => {
      const mine = all.filter((r) => r.name === name),
        sum = (f: (r: (typeof all)[number]) => number) => mine.reduce((n, r) => n + f(r), 0)
      const lost = sum((r) => Object.values(r.by).reduce((n, x) => n + x, 0)) || 1
      const causes = [...new Set(mine.flatMap((r) => Object.keys(r.by)))]
      return {
        name,
        wrecked: mine.filter((r) => r.hp <= 0).length + ' of ' + mine.length,
        seconds: round(sum((r) => r.seconds) / mine.length, 0),
        metres: Math.round(sum((r) => r.metres) / mine.length),
        killed: round(sum((r) => r.killed) / mine.length, 0),
        'lost a minute': round((sum((r) => 100 - r.hp) / sum((r) => r.seconds)) * 60),
        ...Object.fromEntries(
          causes.map((c) => [c, Math.round((sum((r) => r.by[c] ?? 0) / lost) * 100) + '%'])
        ),
      }
    })
  )
}
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(out, undefined, 1))
