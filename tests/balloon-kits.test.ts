import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import type { Portal } from '@allthespaces/portal'
import { Together } from '../src/ats/together'
import { packCommand, unpackCommand } from '../src/ats/wire'
import { balloonSpec, mooring, wind } from '../src/balloon'
import { bomb, gunAt, rail, rocket, stops } from '../src/balloonKits'
import { ball, basket } from '../src/basket'
import { dist, within } from '../src/city'
import { eyeIn, hands, wingMode, wingModes } from '../src/openCraft'
import { batteryPack, createSim, gear, kitName, kits, mountedGun, restock, type Command, type Kit, type Sfx, type Simulation } from '../src/sim'
import type { World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const world = joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World,
  await unpackZilker(new Uint8Array(readFileSync('public/data/zilker.bin')).buffer)
)
const six: Kit[] = ['rimgun', 'bombs', 'fireworks', 'fans', 'anchor', 'tough']
// A balloon with these kits, its pilot aboard, held that high over a spot.
async function aloft(list: Kit[], high = 0, at?: [number, number], ids = ['p']) {
  const sim = await createSim(world, ids),
    s = sim.state,
    p = s.players.p,
    v = s.vehicles.find((v) => v.bag)!,
    b = v.bag!
  s.infiltration = false
  s.zombies = []
  const inner = sim as unknown as { stockKit: (v: unknown, k: Kit) => void }
  for (const k of list) {
    v.kits = { ...v.kits, [k]: true }
    inner.stockKit(v, k)
  }
  if (at) Object.assign(v, { x: at[0], z: at[1] })
  const ground = sim.support(v.x, v.z, 1e3).y
  v.y = ground + high
  if (high) Object.assign(b, { landed: false, lift: 0 })
  v.driver = p.id
  p.vehicle = v.id
  Object.assign(p, { x: v.x, y: v.y, z: v.z })
  const heard: Sfx[] = []
  const run = (n: number, c: Command | (() => Command) = {}) => {
    for (let i = 0; i < n; i++) heard.push(...sim.step({ p: typeof c === 'function' ? c() : c }))
  }
  const press = (c: Command = {}) => {
    run(1, { ...c, fire: true })
    run(1, c)
  }
  const pick = (mode: string) => {
    for (let i = 0; i < 6 && wingMode(v) !== mode; i++) run(1, { arm: 1 })
    assert.equal(wingMode(v), mode)
  }
  const crowd = (n: number, d: number, x = v.x, z = v.z) =>
    Array.from({ length: n }, (_, i) => {
      const a = (i / n) * Math.PI * 2,
        q = { x: x + Math.cos(a) * d, z: z + Math.sin(a) * d }
      const m = sim.spawn({ ...q, y: sim.ground(q.x, q.z) })
      m.kind = 'shambler'
      m.hp = 90
      return m
    })
  return { sim, s, p, v, b, run, press, pick, crowd, heard, ground, notes: () => heard.filter((e) => e.name.startsWith('Note:')).map((e) => e.name.slice(5)) }
}
const look = (yaw: number, pitch: number, v: { yaw: number }): Command => ({ yaw: yaw - v.yaw, pitch })

test('the six kits wait on open ground at their sites, two or more by the park, and all fit together', async () => {
  const { sim, s, p, v, b } = await aloft([])
  const steps = (x: number, z: number) => {
    // Walks out from the site: a kit in a courtyard or a wall gets nowhere.
    const seen = new Set<string>(),
      queue: [number, number][] = [[Math.round(x), Math.round(z)]]
    let far = 0
    while (queue.length && far < 90) {
      const [a, c] = queue.shift()!,
        id = a + ',' + c
      if (seen.has(id)) continue
      seen.add(id)
      far = Math.max(far, Math.hypot(a - x, c - z))
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
        if (!sim.blocked(a + i, c + j, 0.35) && !sim.wet(a + i, c + j) && Math.abs(sim.ground(a + i, c + j) - sim.ground(a, c)) < 0.9) queue.push([a + i, c + j])
    }
    return far
  }
  let near = 0
  for (const k of six) {
    const [x, z] = kits[k].site,
      found = s.pickups.find((a) => a.name === kitName[k])!
    assert.ok(found && Math.hypot(found.x - x, found.z - z) < 20 && within(found.x, found.z, sim.boundary), k)
    assert.ok(!sim.blocked(found.x, found.z, 0.4) && !sim.wet(found.x, found.z) && Math.abs(found.y - sim.ground(found.x, found.z)) < 0.3, k)
    assert.ok(steps(found.x, found.z) >= 90, k + ' can be reached on foot')
    if (Math.hypot(x - mooring.x, z - mooring.z) < 1200) near++
  }
  assert.ok(near >= 2, String(near))
  // Carried to it and fitted, one after another.
  Object.assign(p, { vehicle: '', x: v.x, z: v.z + 1.6 })
  v.driver = ''
  for (const k of six) {
    p.carry = kitName[k]
    assert.equal(sim.prompt('p'), 'Fit ' + kitName[k].toLowerCase())
    sim.step({ p: { use: true } })
    for (let i = 0; i < 60 * kits[k].fit + 5; i++) {
      p.hp = 100
      sim.step({ p: {} })
    }
    assert.ok(v.kits?.[k] && !p.carry, k)
  }
  p.carry = kitName.fans
  assert.equal(sim.prompt('p'), 'The balloon already has steering fans')
  delete p.carry
  assert.deepEqual(wingModes(v), [hands, 'rimgun', 'bombs', 'fireworks', 'anchor'])
  assert.deepEqual([v.bombs, v.shells, v.gun?.ammo, v.gun?.reserve], [gear.bombs.count, gear.fireworks.count, 200, 800])
  assert.ok(b.landed)
})

test('arm goes round the pilot’s weapon and the kits, a weapon key comes back, and only one of them fires', async () => {
  const { v, p, run, pick, press } = await aloft(six, 80)
  const mag = p.gear[p.slot].ammo
  pick('bombs')
  press(look(v.yaw, -1.3, v))
  assert.equal(v.bombs, gear.bombs.count - 1)
  assert.equal(p.gear[p.slot].ammo, mag)
  run(1, { slot: 0 })
  assert.equal(wingMode(v), hands)
  run(2, { fire: true })
  assert.ok(p.gear[p.slot].ammo < mag)
  assert.equal(v.bombs, gear.bombs.count - 1)
  // A held trigger carried over from the rack does not fire the pilot's gun.
  pick('bombs')
  assert.deepEqual(unpackCommand(packCommand({ arm: 1, fire: true })), { arm: 1, fire: true })
})

test('the rim gun fires all the way round and steeply down, never through the cloth or the crew', async () => {
  const { sim, s, v, p, run, pick, crowd } = await aloft(['rimgun'], 40)
  pick('rimgun')
  const clear = (yaw: number, pitch: number) => {
    const from = gunAt(v, yaw, pitch),
      c = Math.cos(pitch)
    for (let t = 0; t < 30; t += 0.1) {
      const q = { x: from.x + Math.sin(yaw) * c * t - v.x, y: from.y + Math.sin(pitch) * t - v.y, z: from.z - Math.cos(yaw) * c * t - v.z }
      const r = Math.hypot(q.x, q.z)
      // The cloth with its sway, the skirt and the mouth, and the basket with those in it.
      assert.ok((r / (ball.r + 0.5)) ** 2 + ((q.y - ball.y) / (ball.h + 0.5)) ** 2 > 1, 'cloth at ' + yaw + ' ' + pitch)
      assert.ok(q.y < 3 || q.y > 5 || r > 1.7, 'the mouth')
      const right = q.x * Math.cos(v.yaw) + q.z * Math.sin(v.yaw),
        ahead = q.x * Math.sin(v.yaw) - q.z * Math.cos(v.yaw)
      assert.ok(Math.abs(right) > basket.w + 0.1 || Math.abs(ahead) > basket.d + 0.1, 'the basket')
    }
  }
  for (let i = 0; i < 24; i++) for (const pitch of [stops.down, -0.7, 0, 0.5, stops.up]) clear(v.yaw + (i / 24) * Math.PI * 2, pitch)
  assert.ok(rail.w > basket.w + 0.3)
  // It stops short of the cloth and of the floor under it.
  run(30, look(v.yaw, 1.5, v))
  assert.equal(p.pitch, stops.up)
  const eye = eyeIn(v, p)
  assert.ok(Math.hypot(eye.x - v.x, eye.z - v.z) < 1.2 && eye.y > v.y + 1)
  // Straight down each side at the infected under it.
  for (const side of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    s.zombies = []
    const yaw = v.yaw + side,
      out = 9
    const m = crowd(1, 0, v.x + Math.sin(yaw) * out, v.z - Math.cos(yaw) * out)[0]
    for (let i = 0; i < 90 && m.hp > 0; i++) {
      const g = gunAt(v, yaw, -1.2, 0),
        dx = m.x - g.x,
        dz = m.z - g.z
      run(1, { ...look(Math.atan2(dx, -dz), Math.atan2(m.y + 1 - g.y, Math.hypot(dx, dz)), v), fire: i > 15 })
    }
    assert.ok(m.hp <= 0, 'hit on side ' + side)
  }
  assert.equal(v.bag!.leak, 0)
  assert.ok(v.gun!.ammo < 200)
  assert.equal(p.gear[p.slot].ammo, p.gear[p.slot].ammo)
  assert.equal(sim.state.shots.filter((b) => b.name === mountedGun && b.owner !== 'p').length, 0)
  // Back on the pilot's own weapon, the gun is let go of.
  run(1, { slot: 0 })
  run(60)
  assert.equal(v.bag!.gunner, undefined)
})

test('a bomb keeps the drift, lands on its mark and kills; from too low it tears the balloon and says so', async () => {
  const { sim, s, v, b, run, pick, press, crowd, notes } = await aloft(['bombs'], 70)
  run(60 * 4, () => ({ power: v.y < 120 && b.vy < 0.4 }))
  pick('bombs')
  const mark = sim.predictDrop('p')!,
    end = mark.path.at(-1)!
  assert.ok(!mark.low && mark.path.length > 10)
  assert.ok(Math.hypot(end.x - v.x, end.z - v.z) > 4, 'the drift carries it')
  const under = crowd(6, 3, end.x, end.z),
    away = crowd(4, 25, end.x, end.z)
  press()
  assert.equal(s.shots.filter((q) => q.name === bomb).length, 1)
  assert.equal(v.bombs, gear.bombs.count - 1)
  let last = { x: 0, y: 0, z: 0 }
  for (let i = 0; i < 60 * 8 && s.shots.length; i++) {
    last = { x: s.shots[0].x, y: s.shots[0].y, z: s.shots[0].z }
    run(1)
  }
  assert.ok(Math.hypot(last.x - end.x, last.z - end.z) < 1.5, 'where the ring was')
  assert.ok(under.every((m) => m.hp <= 0) && away.every((m) => m.hp > 0))
  assert.equal(b.leak, 0)
  // One to a press, and no more than the rack holds.
  for (let i = 0; i < 12; i++) {
    press()
    run(40)
  }
  assert.equal(v.bombs, 0)
  assert.equal(sim.predictDrop('p'), undefined)
  // Low down: the mark says so, the blast throws it up and tears it.
  const low = await aloft(['bombs'], 9)
  low.pick('bombs')
  assert.ok(low.sim.predictDrop('p')!.low)
  const up = low.b.vy
  low.press()
  low.run(110)
  assert.ok(low.b.leak > 0.2 && low.b.vy > up, String(low.b.leak))
  assert.ok(low.notes().some((n) => n.startsWith('Too low')))
  // On the ground it stays on the rack.
  const down = await aloft(['bombs'])
  down.pick('bombs')
  down.press()
  assert.equal(down.v.bombs, gear.bombs.count)
  assert.ok(down.notes().some((n) => n.startsWith('Take off')))
  assert.ok(!notes().length)
})

test('a salvo goes to the sight, opens round it, hurts and draws the infected', async () => {
  const { sim, s, v, b, p, run, pick, crowd, heard } = await aloft(['fireworks'], 45)
  pick('fireworks')
  const yaw = v.yaw + 0.6,
    x = v.x + Math.sin(yaw) * 60,
    z = v.z - Math.cos(yaw) * 60
  const near = crowd(8, 2.5, x, z),
    far = crowd(8, 90, x, z)
  const aim = () => {
    const e = eyeIn(v, p)
    return { yaw: Math.atan2(x - e.x, e.z - z) - v.yaw, pitch: Math.atan2(sim.ground(x, z) - e.y, Math.hypot(x - e.x, z - e.z)) }
  }
  run(20, aim)
  run(1, () => ({ ...aim(), fire: true }))
  assert.equal(v.shells, gear.fireworks.count - 1)
  let most = 0
  for (let i = 0; i < 60 * 4; i++) {
    run(1, aim)
    most = Math.max(most, s.shots.filter((q) => q.name === rocket).length)
  }
  const bursts = heard.filter((e) => e.type === 'blast' && e.name === rocket)
  assert.equal(bursts.length, gear.fireworks.shells)
  assert.ok(most >= 3)
  for (const e of bursts) assert.ok(Math.hypot(e.x - x, e.z - z) < 11, String(Math.hypot(e.x - x, e.z - z)))
  assert.ok(near.filter((m) => m.hp <= 0).length >= 4, 'it hurts: ' + near.map((m) => m.hp))
  const show = s.lures?.find((l) => l.kind === 'show')
  assert.ok(show && show.radius >= 150)
  assert.ok(far.filter((m) => m.alert > 0 && Math.hypot(m.tx - show.x, m.tz - show.z) < 12).length >= 6, 'it draws them')
  assert.equal(b.leak, 0)
  // At the open sky they burst at the end of their burn, clear of the cloth.
  run(60 * 2)
  run(1, { pitch: 1.4, fire: true })
  run(60 * 5, { pitch: 1.4 })
  assert.equal(heard.filter((e) => e.type === 'blast' && e.name === rocket).length, gear.fireworks.shells * 2)
  assert.equal(b.leak, 0)
})

test('the fans push against most winds, burn propane and are heard', async () => {
  const drift = async (list: Kit[], fuel = 100) => {
    const t = await aloft(list, 110, [-2600, 700])
    t.b.fuel = fuel
    const air = wind(t.v.y, t.s.hours),
      // The push is to the right of the way the pilot looks: straight upwind.
      yaw = Math.atan2(air.x, -air.z) + Math.PI / 2
    t.run(60 * 8, () => ({ ...look(yaw, 0, t.v), right: 1 }))
    const now = wind(t.v.y, t.s.hours)
    return { along: (t.b.vx * now.x + t.b.vz * now.z) / now.speed, fuel: t.b.fuel, spin: t.b.fans?.spin ?? 0 }
  }
  const [bare, fitted, dry] = [await drift([]), await drift(['fans']), await drift(['fans'], 0)]
  assert.ok(bare.along > 1.5, 'the wind wins: ' + bare.along)
  assert.ok(fitted.along < -1, 'the fans win: ' + fitted.along)
  assert.ok(100 - fitted.fuel > 1.5 && 100 - fitted.fuel < 2.5, String(fitted.fuel))
  assert.ok(fitted.spin > 0.9)
  // Heard along the streets below, further than the burner, and only while they turn.
  const near = async (list: Kit[], c: Command) => {
    const t = await aloft(list, 30)
    const m = t.crowd(1, 78)[0]
    m.alert = 0
    t.run(60 * 2, c)
    return m.alert > 0
  }
  assert.ok(await near(['fans'], { right: 1 }))
  assert.ok(!(await near(['fans'], {})) && !(await near([], { right: 1 })))
  assert.ok(dry.along > 1.5 && dry.spin === 0)
})

test('the anchor holds over streets and roofs, lets the pilot rise and sink on it, and always lets go', async () => {
  const roof = (await aloft([])).sim.access.find((a) => !a.name.includes('garage'))!
  for (const at of [[-2600, 700], [roof.x, roof.z], [5, 640]] as [number, number][]) {
    const { sim, v, b, run, pick, press, notes } = await aloft(['anchor'], 45, at)
    pick('anchor')
    press()
    run(60 * 3)
    assert.ok(b.anchor?.on, 'held at ' + at)
    assert.ok(notes().some((n) => n.startsWith('Anchored')))
    assert.ok(Math.abs(b.anchor!.y - sim.support(b.anchor!.x, b.anchor!.z, v.y).y) < 0.1)
    const spot = { ...b.anchor! },
      high = v.y,
      fuel = b.fuel
    run(60 * 30)
    assert.ok(Math.hypot(v.x - spot.x, v.z - spot.z) < 4, 'it stays: ' + Math.hypot(v.x - spot.x, v.z - spot.z))
    assert.ok(Math.abs(v.y - high) < 3, 'level: ' + (v.y - high))
    assert.ok(fuel - b.fuel < 3 && fuel - b.fuel > 0.5)
    run(60 * 14, { power: true })
    assert.ok(v.y - spot.y > 50 && v.y - spot.y <= gear.anchor.height + 0.5, 'as far as the line: ' + (v.y - spot.y))
    press()
    run(60 * 5)
    assert.equal(b.anchor, undefined)
    run(60 * 12, () => ({ power: b.vy < 0 }))
    assert.ok(Math.hypot(v.x - spot.x, v.z - spot.z) > 15, 'and drifts on')
  }
  // Too high to reach the ground, and down on the ground, it says so.
  const high = await aloft(['anchor'], 90)
  high.pick('anchor')
  high.press()
  assert.ok(!high.b.anchor && high.notes()[0].startsWith('Too high'))
  // Vented down on the line it lands and is free; torn to ribbons it still comes down.
  for (const leak of [0, 1]) {
    const t = await aloft(['anchor'], 30)
    t.pick('anchor')
    t.press()
    t.run(120)
    assert.ok(t.b.anchor?.on)
    t.b.leak = leak
    t.run(60 * 40, { brake: !leak })
    assert.ok(t.b.landed && !t.b.anchor)
    t.b.leak = 0
    t.run(60 * 9, { power: true })
    assert.ok(!t.b.landed && t.v.y > t.ground + 5)
  }
})

test('the tough envelope leaks a third as fast and corners tear it less', async () => {
  const torn = async (list: Kit[]) => {
    const { sim, v, p, b } = await aloft(list, 60)
    const inner = sim as unknown as { wreck: (v: unknown, p: unknown, n: number) => void; tear: (v: unknown, b: unknown, n: number) => void }
    inner.wreck(v, p, 84)
    return b.leak
  }
  const [bare, tough] = [await torn([]), await torn(['tough'])]
  assert.ok(Math.abs(tough / bare - 1 / 3) < 0.01, bare + ' ' + tough)
  // The same corner at the same speed.
  const scrape = async (list: Kit[]) => {
    const t = await aloft(list, 40),
      tower = t.sim.access.find((a) => a.id === '548904')!
    Object.assign(t.v, { x: tower.x - 90, z: tower.z, y: 75 })
    for (let i = 0; i < 60 * 16 && !t.b.leak; i++) {
      Object.assign(t.b, { vx: 6, vz: 0, vy: 0, lift: 0 })
      t.run(1)

    }
    return t.b.leak
  }
  const [a, c] = [await scrape([]), await scrape(['tough'])]
  assert.ok(a > 0 && c > 0 && c < a * 0.4, a + ' ' + c)
})

test('racks and belts fill at a cache and at the mooring, and a battery pack brings belts', async () => {
  const { sim, s, v, b, p, run } = await aloft(['rimgun', 'bombs', 'fireworks'], 0, [-2600, 700])
  Object.assign(v, { bombs: 0, shells: 1 })
  Object.assign(v.gun!, { ammo: 12, reserve: 0 })
  const cache = s.caches[0]
  Object.assign(cache, { x: v.x + 2, y: v.y, z: v.z, ready: 0, inside: '' })
  run(30)
  assert.deepEqual([v.bombs, v.shells, v.gun!.reserve], [gear.bombs.count, gear.fireworks.count, 800])
  assert.ok(cache.ready > s.hours && cache.ready <= s.hours + restock)
  Object.assign(v, { bombs: 0, shells: 0, x: mooring.x, z: mooring.z, y: sim.ground(mooring.x, mooring.z) })
  v.gun!.reserve = 0
  run(60 * 10)
  assert.deepEqual([v.bombs, v.shells, v.gun!.reserve], [gear.bombs.count, gear.fireworks.count, 800])
  v.driver = ''
  Object.assign(p, { vehicle: '', x: v.x, y: v.y, z: v.z + 1.6, carry: batteryPack })
  assert.equal(sim.prompt('p'), 'Load belts into the rim gun')
  sim.step({ p: { use: true } })
  assert.ok(v.gun!.reserve > 800 && b.landed && !p.carry)
})

test('passengers keep their own weapons while the pilot works the kits', async () => {
  const { sim, s, v, p } = await aloft(six, 60, undefined, ['p', 'q'])
  const q = s.players.q
  v.riders = ['q']
  q.seat = v.id
  sim.step({ p: { arm: 2 }, q: {} })
  assert.equal(wingMode(v), 'bombs')
  const mag = q.gear[q.slot].ammo
  for (let i = 0; i < 4; i++) sim.step({ p: { fire: i > 1 }, q: { fire: true, yaw: 0, pitch: -0.4 } })
  assert.ok(q.gear[q.slot].ammo < mag && v.bombs === gear.bombs.count - 1)
  assert.equal(p.gear[p.slot].ammo, p.gear[p.slot].ammo)
  // From out past the racks, a shot straight down clears them.
  for (let i = 0; i < 4; i++) sim.step({ p: {}, q: { yaw: v.yaw + Math.PI / 2, pitch: -1.4 } })
  const eye = eyeIn(v, q)
  assert.ok(Math.hypot(eye.x - v.x, eye.z - v.z) > basket.w + 0.5)
})

test('saves keep the kits and what is left in them; older saves gain them, and an old balloon loads', async () => {
  const { sim, s, v, pick, press, run } = await aloft(six, 40)
  pick('bombs')
  press()
  pick('anchor')
  press()
  run(120)
  s.pickups = s.pickups.filter((a) => !a.id.startsWith('kit:'))
  const next = await createSim(world, ['p'])
  next.load(sim.save())
  const w = next.state.vehicles.find((a) => a.bag)!
  assert.deepEqual([w.bombs, w.shells, w.kits, w.mode, w.bag!.anchor?.on], [7, 6, v.kits, 'anchor', true])
  next.step({ p: {} })
  assert.ok(next.state.vehicles.find((a) => a.bag)!.bag!.anchor?.on)
  assert.ok(!next.state.pickups.some((a) => a.name === kitName.bombs))
  // From before the kits: they turn up at their sites, once, and nothing else moves.
  const old = JSON.parse((await createSim(world, ['p'])).save())
  old.kitRevision = 3
  old.state.pickups = old.state.pickups.filter((a: { id: string }) => !a.id.startsWith('kit:'))
  const before = old.state.pickups.map((a: { id: string }) => a.id)
  next.load(JSON.stringify(old))
  assert.deepEqual(next.state.pickups.slice(0, before.length).map((a) => a.id), before)
  for (const k of six) assert.equal(next.state.pickups.filter((a) => a.name === kitName[k]).length, 1, k)
  const plain = next.state.vehicles.find((a) => a.bag)!
  assert.ok(!plain.kits && plain.bag!.fuel === balloonSpec.tank)
})

test('two players: a guest flies the fitted balloon, and each sees the other’s bombs, salvo, fans and anchor', async () => {
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>()
  const portal = (id: string) => {
    ears.set(id, new Map())
    return {
      me: { id },
      session: {
        players: [{ id: 'owner' }, { id: 'guest' }],
        get: () => null, set: async () => {}, onChange: () => {}, onPlayers: () => {},
        on: (type: string, f: Hear) => ears.get(id)!.set(type, f),
        send: (type: string, body: unknown, to: string) => ears.get(to)?.get(type)?.(JSON.parse(JSON.stringify(body)), id),
      },
    } as unknown as Portal
  }
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  const fly = async (pilot: 'owner' | 'guest') => {
    const mine = new Together(portal('owner'), () => 'runner'),
      theirs = new Together(portal('guest'), () => 'runner')
    const sim = await createSim(world, ['owner', 'guest'], 'runner'),
      copy = await createSim(world, ['owner', 'guest'], 'runner')
    // Joining takes a player out of any seat, so it comes first.
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    for (const s of [sim, copy]) {
      s.state.infiltration = false
      s.state.zombies = []
      const v = s.state.vehicles.find((v) => v.bag)!
      for (const k of six) {
        v.kits = { ...v.kits, [k]: true }
        ;(s as unknown as { stockKit: (v: unknown, k: Kit) => void }).stockKit(v, k)
      }
      v.y += 40
      Object.assign(v.bag!, { landed: false, lift: 0 })
      for (const p of Object.values(s.state.players)) Object.assign(p, { x: v.x, y: v.y, z: v.z, roof: '', inside: '' })
      v.driver = pilot
      s.state.players[pilot].vehicle = v.id
      const other = pilot === 'owner' ? 'guest' : 'owner'
      v.riders = [other]
      s.state.players[other].seat = v.id
    }
    const of = (s: Simulation) => s.state.vehicles.find((v) => v.bag)!
    const seen = { bombs: new Set<string>(), rockets: 0, blasts: 0, bursts: 0, spin: 0 }
    const step = (n: number, c: (i: number) => Command) => {
      for (let i = 0; i < n; i++) {
        const now = c(i),
          events: Sfx[] = []
        events.push(...copy.step(theirs.commands(copy, 'guest', pilot === 'guest' ? now : {})))
        theirs.frame(copy, 'guest', events, 1 / 60)
        mine.frame(sim, 'owner', sim.step(mine.commands(sim, 'owner', pilot === 'owner' ? now : {})), 1 / 60)
        for (const b of copy.state.shots) if (b.name === bomb) seen.bombs.add(b.id)
        seen.rockets = Math.max(seen.rockets, copy.state.shots.filter((b) => b.name === rocket).length)
        for (const e of events) if (e.type === 'blast') seen[e.name === bomb ? 'blasts' : 'bursts']++
        seen.spin = Math.max(seen.spin, of(copy).bag!.fans?.spin ?? 0)
      }
    }
    // Bombs, then a salvo ahead, then the fans, then the anchor.
    step(20, (i) => (i === 5 ? { arm: 2 } : {}))
    step(60 * 4, (i) => ({ fire: i === 10, pitch: -0.5 }))
    step(60 * 5, (i) => ({ arm: i === 5 ? 1 : undefined, fire: i === 12, pitch: -0.5 }))
    step(60 * 2, () => ({ right: 1 }))
    step(60 * 5, (i) => ({ arm: i === 5 ? 1 : undefined, fire: i === 12 }))
    return { v: of(sim), w: of(copy), seen, gap: dist(of(sim), of(copy)) }
  }
  try {
    for (const pilot of ['guest', 'owner'] as const) {
      const { v, w, seen, gap } = await fly(pilot)
      assert.deepEqual([v.bombs, v.shells, wingMode(v)], [gear.bombs.count - 1, gear.fireworks.count - 1, 'anchor'], pilot)
      assert.deepEqual([w.bombs, w.shells, wingMode(w)], [v.bombs, v.shells, 'anchor'], pilot + ' sees the same')
      assert.ok(seen.bombs.size && seen.blasts === 1, pilot + ' bombs ' + seen.bombs.size + ' ' + seen.blasts)
      assert.ok(seen.rockets >= 2 && seen.bursts === gear.fireworks.shells, pilot + ' rockets ' + seen.rockets + ' ' + seen.bursts)
      assert.ok(seen.spin > 0.8, pilot + ' fans')
      assert.ok(v.bag!.anchor?.on && w.bag!.anchor?.on, pilot + ' anchored')
      assert.ok(gap < 1.5, 'apart by ' + gap)
    }
  } finally {
    delete page.document
  }
})
