// What friends in a shared run can count on: helping one another up, a city
// that is a little harder for more of them, and their things when they return.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { createSim, helpUp, kits, rescue, type Command, type Player, type Simulation } from '../src/sim'
import type { World } from '../src/world'
import { Together, type Company, type Mate } from '../src/ats/together'
import { isMessage, plain, sizes, type Json } from '../src/friends/protocol'
import { under } from '../src/under'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
;(globalThis as { document?: unknown }).document = { documentElement: { classList: { toggle() {}, remove() {} } } }

type Hear = (body: unknown, from: string) => void
type Page = { together: Together; sim: Simulation; ears: Map<string, Hear>; crowd: ((a: Mate[]) => void)[] }
/** Pages joined by a line with a short delay, whose people come and go. */
class Room {
  now = 0
  readonly here = new Map<string, Mate>()
  readonly pages = new Map<string, Page>()
  readonly snaps: string[] = []
  private readonly values = new Map<string, unknown>()
  private wire: { at: number; go: () => void }[] = []

  private post(from: string, to: string, kind: string, body: unknown) {
    const text = JSON.stringify(body ?? null)
    if (kind === 'snap') this.snaps.push(text)
    this.wire.push({ at: this.now + 2, go: () => this.pages.get(to)?.ears.get(kind)?.(JSON.parse(text), from) })
  }
  private tell() {
    for (const { crowd } of this.pages.values()) for (const f of crowd) f([...this.here.values()])
  }
  /** A page of someone's: `who` is their name, on the relay. */
  async enter(id: string, who?: string, saved?: string) {
    const ears = new Map<string, Hear>(),
      crowd: Page['crowd'] = [],
      here = this.here
    here.set(id, who ? { id, who, name: who } : { id })
    const company = {
      me: { id },
      session: {
        get players() {
          return [...here.values()]
        },
        get: (key: string) => this.values.get(key) ?? null,
        set: async (key: string, value: unknown) => {
          this.values.set(key, value)
          for (const to of this.pages.keys()) this.post(id, to, 'set ' + key, value)
        },
        onChange: (key: string, f: Hear) => ears.set('set ' + key, f),
        on: (kind: string, f: Hear) => ears.set(kind, f),
        onPlayers: (f: (a: Mate[]) => void) => crowd.push(f),
        send: (kind: string, body: unknown, to: string) => this.post(id, to, kind, body),
      },
    } as unknown as Company
    const sim = await createSim(world, [id], 'runner')
    if (saved) {
      // As src/main.ts loads one.
      sim.load(under(saved, id))
      for (const other of Object.keys(sim.state.players)) if (other !== id) sim.leave(other)
      delete sim.state.saver
    }
    const together = new Together(company, () => 'runner')
    this.pages.set(id, { together, sim, ears, crowd })
    this.tell()
    if (together.run) together.follow(sim, together.run)
    else together.own(sim)
    await this.go(40)
    return this.at(id)
  }
  /** The relay has given up on them: their page is closed. */
  async quit(id: string) {
    this.pages.delete(id)
    this.here.delete(id)
    this.tell()
    await this.go(12)
  }
  at(id: string) {
    const { together, sim } = this.pages.get(id)!
    return { together, sim, s: sim.state, p: sim.state.players[id] }
  }
  get owner() {
    return [...this.pages.keys()].find((id) => this.at(id).together.owns())!
  }
  async go(ticks: number, commands: { [id: string]: Command } = {}, out: string[] = []) {
    for (let i = 0; i < ticks; i++) {
      this.now++
      const due = this.wire.filter((m) => m.at <= this.now)
      this.wire = this.wire.filter((m) => m.at > this.now)
      for (const m of due) m.go()
      await null
      for (const [id, { together, sim }] of this.pages) {
        if (out.includes(id)) continue
        together.frame(sim, id, sim.step(together.commands(sim, id, { ...commands[id] })), 1 / 60)
      }
    }
  }
  static async of(...names: string[]) {
    const room = new Room()
    for (const [i, name] of names.entries()) {
      await room.enter('p' + (i + 1), name)
      if (!i) calm(room.at('p1').sim)
    }
    return room
  }
}
const calm = (sim: Simulation) => {
  sim.state.infiltration = false
  sim.state.zombies = []
}
const run = (sim: Simulation, seconds: number, commands: { [id: string]: Command } = {}) => {
  for (let i = 0; i < Math.round(seconds * 60); i++) sim.step(commands)
}
const spot = (sim: Simulation) => {
  const c = sim.state.sectors.find((a) => a.name === 'Congress')!
  return sim.free(c.x, c.z)
}
/** Friends in the street, a step apart, with nobody about. */
async function party(...ids: string[]) {
  const sim = await createSim(world, ids, 'runner'),
    at = spot(sim)
  calm(sim)
  for (const [i, id] of ids.entries()) Object.assign(sim.state.players[id], { ...at, x: at.x + i * 1.2, inside: '', roof: '' })
  run(sim, 0.1)
  return { sim, s: sim.state, ...sim.state.players } as { sim: Simulation; s: Simulation['state'] } & { [id in 'a' | 'b' | 'c' | 'd']: Player }
}
const beside = (p: Player, q: Player) => Object.assign(p, { x: q.x + 1.2, y: q.y, z: q.z, yaw: -Math.PI / 2, inside: q.inside, roof: q.roof, vy: 0 })

// ---- Helping up ----------------------------------------------------------------

test('alone, falling is the end, and nothing of a shared run shows', async () => {
  const { sim, s, a } = await party('a')
  run(sim, 5)
  assert.ok(!('crew' in s) && !('guests' in s) && !sim.lost('a'))
  a.hp = 0
  run(sim, 1, { a: { forward: 1, hold: true } })
  assert.ok(sim.lost('a') && a.hp === 0)
  assert.ok(!('down' in a) && !('help' in a) && !('helping' in a))
})

test('a friend who holds Use beside someone down gets them back on their feet, with their things', async () => {
  const { sim, a, b } = await party('a', 'b')
  Object.assign(b, { hp: 0, kills: 7 })
  const gear = JSON.stringify(b.gear)
  run(sim, 1, { b: { forward: 1, fire: true, yaw: 2 } })
  assert.ok(b.down! > rescue.time - 2 && b.yaw === 2 && !sim.lost('b'))
  assert.ok(sim.prompt('a') === helpUp && sim.actionable('a'))
  assert.equal(JSON.stringify(b.gear), gear, 'nobody shoots from the ground')
  // The time stands still while they are at it, and letting go loses ground.
  const left = b.down!
  // On a phone aiming stays on until it is turned off: it gives way.
  run(sim, rescue.hold / 2, { a: { hold: true, aim: true } })
  assert.ok(!a.aim)
  assert.ok(a.helping === 'b' && Math.abs(b.down! - left) < 0.05 && b.help! > 1.9)
  run(sim, 0.5)
  assert.ok(!a.helping && b.help! < 1.1 && b.down! < left)
  run(sim, rescue.hold - 0.5, { a: { hold: true } })
  assert.ok(b.hp === rescue.hp && !('down' in b) && !('help' in b))
  assert.equal(b.kills, 7)
  run(sim, 0.1)
  assert.ok(!a.helping)
})

test('nobody is helped from too far, from another floor, while shooting, or by someone down', async () => {
  const { sim, a, b, c } = await party('a', 'b', 'c')
  const tries = (what: string, command: Command = { hold: true }) => {
    run(sim, 0.5, { a: command })
    assert.ok(!b.help && !a.helping, what)
  }
  b.hp = 0
  run(sim, 0.1)
  a.x = b.x + rescue.reach + 0.4
  tries('too far')
  beside(a, b)
  tries('shooting', { hold: true, fire: true })
  a.inside = 'somewhere else'
  tries('in another building')
  a.inside = b.inside
  c.x += 60
  a.hp = 0
  tries('down as well')
})

test('with nobody in time they die; with everyone down it is over at once', async () => {
  const { sim, a, b, c } = await party('a', 'b', 'c')
  b.hp = 0
  run(sim, rescue.time - 1)
  assert.ok(!sim.lost('b'))
  run(sim, 1.2)
  assert.ok(sim.lost('b') && b.down === 0)
  // Nobody can be helped up after that.
  run(sim, rescue.hold + 1, { a: { hold: true } })
  assert.ok(b.hp === 0 && !a.helping)
  a.hp = 0
  run(sim, 0.2)
  assert.ok(!sim.lost('a'), 'one is still standing')
  c.hp = 0
  run(sim, 0.1)
  assert.ok(sim.lost('a') && sim.lost('b') && sim.lost('c'))
})

test('the last of two left alone with their wounds is not kept waiting', async () => {
  const { sim, a } = await party('a', 'b')
  a.hp = 0
  run(sim, 0.5)
  assert.ok(!sim.lost('a'))
  sim.leave('b')
  run(sim, 0.1)
  assert.ok(sim.lost('a'))
})

test('the infected leave someone who is down alone', async () => {
  const { sim, s, a, b } = await party('a', 'b')
  Object.assign(a, { x: a.x + 150 })
  b.hp = 0
  for (let i = 0; i < 6; i++) sim.spawn(sim.free(b.x + 3 + i, b.z), '', 'runner')
  run(sim, 6)
  assert.ok(b.hp === 0 && b.down! > rescue.time - 7 && !b.held)
  assert.ok(s.zombies.every((m) => m.hp > 0))
})

test('a driver, a passenger and a pilot who fall lie beside what they were in', async () => {
  for (const name of ['Sedan', 'helicopter', 'balloon']) {
    const { sim, s, a, b, c } = await party('a', 'b', 'c')
    const v = s.vehicles.find((o) => (name === 'helicopter' ? o.air : name === 'balloon' ? o.bag : o.name === name))
    assert.ok(v, name)
    if (name === 'Sedan') Object.assign(v, spot(sim))
    if (v.air) {
      v.air.landed = false
      v.y += 40
    }
    v.driver = 'b'
    Object.assign(b, { vehicle: v.id, x: v.x, y: v.y, z: v.z, hp: 0 })
    if (name === 'Sedan') {
      v.speed = 12
      Object.assign(c, { seat: v.id, berth: 0, x: v.x, y: v.y, z: v.z, hp: 0 })
    }
    run(sim, 1)
    for (const p of name === 'Sedan' ? [b, c] : [b]) {
      assert.ok(p.down && !p.vehicle && !p.seat, `${name}: ${p.id} is out of it`)
      const floor = sim.support(p.x, p.z, p.y + 0.6).y
      assert.ok(Math.abs(p.y - floor) < 0.3, `${name}: ${p.id} is ${p.y - floor} m off the ground`)
      beside(a, p)
      run(sim, rescue.hold + 0.3, { a: { hold: true } })
      assert.ok(p.hp === rescue.hp, `${name}: ${p.id} is helped up`)
    }
    assert.ok(v.driver !== 'b')
  }
})

test('beside a car as well as a friend, whoever looks at the car gets in', async () => {
  const { sim, s, a, b } = await party('a', 'b')
  const v = s.vehicles.find((o) => o.name === 'Sedan')!
  Object.assign(v, spot(sim), { yaw: 0 })
  Object.assign(a, { x: v.x - 1.9, y: v.y, z: v.z })
  Object.assign(b, { x: a.x - 1.2, y: v.y, z: v.z, hp: 0 })
  run(sim, 0.1, { a: { yaw: -Math.PI / 2 } })
  assert.equal(sim.prompt('a'), helpUp)
  run(sim, 0.1, { a: { yaw: Math.PI / 2 } })
  assert.notEqual(sim.prompt('a'), helpUp)
  sim.step({ a: { yaw: Math.PI / 2, use: true, hold: true } })
  assert.ok(a.vehicle === v.id && !a.helping)
})

test('someone who falls under a canopy, in the water or on a roof can be reached and helped up', async () => {
  const { sim, s, a, b } = await party('a', 'b')
  const helped = (what: string) => {
    beside(a, b)
    run(sim, rescue.hold + 0.3, { a: { hold: true } })
    assert.ok(b.hp === rescue.hp, what)
    b.hp = 100
  }
  Object.assign(b, { y: b.y + 60, hp: 0, rig: { phase: 'canopy', t: 0, vx: 0, vz: 0 } })
  run(sim, 2)
  assert.ok(b.down && b.y < sim.ground(b.x, b.z) + 0.5, 'on the ground')
  helped('from the canopy')
  delete b.rig
  // Off Congress Avenue bridge.
  const wet = (() => {
    const c = s.sectors.find((k) => k.name === 'Congress')!
    for (let d = 0; d < 2500; d += 8)
      for (const side of [-60, 60, 140, -140]) {
        const x = c.x - Math.sin(c.yaw) * d + Math.cos(c.yaw) * side,
          z = c.z + Math.cos(c.yaw) * d + Math.sin(c.yaw) * side
        if (sim.wet(x, z)) return { x, z }
      }
  })()
  assert.ok(wet, 'there is water')
  Object.assign(b, { ...wet, y: sim.support(wet.x, wet.z, 0).y, inside: '', roof: '', hp: 0 })
  run(sim, 1)
  assert.ok(b.down)
  helped('in the water')
})

// ---- As many as there are ----------------------------------------------------------

test('the city gets used to more of them slowly, and to fewer again', async () => {
  const { sim, s } = await party('a', 'b')
  run(sim, 1)
  assert.ok(s.crew! > 1 && s.crew! < 1.02, 'no jump')
  run(sim, 119)
  assert.ok(Math.abs(s.crew! - 2) < 0.01)
  sim.leave('b')
  run(sim, 1)
  assert.ok(s.crew! > 1.98, 'nor when someone goes')
  run(sim, 121)
  assert.ok(!('crew' in s), 'and alone it is as it always was')
})

test('a breach is larger for more players, within what a phone can draw', async () => {
  const { sim, s } = await party('a', 'b', 'c', 'd')
  const breach = sim as unknown as { wave(): void; random(): number; wake(p: Player[]): void }
  const size = (crew: number | undefined, crowd = 0) => {
    s.zombies = []
    Object.assign(s, { crew, infiltration: true, waves: 9, nextWave: 0 })
    const at = s.players.a
    for (let i = 0; i < crowd; i++) sim.spawn({ x: at.x + (i % 20), y: at.y, z: at.z + Math.floor(i / 20) }, '', 'shambler')
    breach.random = () => 0.3
    breach.wake(Object.values(s.players))
    breach.wave()
    return s.zombies.length - crowd
  }
  const alone = size(undefined)
  assert.equal(size(1), alone)
  const four = size(4)
  assert.ok(four > alone * 1.5 && four < alone * 2.1, `${alone} alone, ${four} for four`)
})

// ---- Their things ----------------------------------------------------------------------

const rich = (p: Player) => Object.assign(p, { hp: 63, kills: 21, slot: 0, gear: [{ name: 'Rifle', ammo: 11, reserve: 77 }] })
const has = (p: Player, what: string) => {
  assert.equal(p.kills, 21, what)
  assert.ok(p.hp > 60 && p.hp < 70, `${what}: health ${p.hp}`)
  assert.deepEqual(p.gear, [{ name: 'Rifle', ammo: 11, reserve: 77 }], what)
}
const plainly = (p: Player, what: string) => assert.ok(p.kills === 0 && p.hp === 100 && !p.gear.some((g) => g.name === 'Rifle' && g.reserve === 77), what)

test('a friend who comes back has what they left with, wherever they sit and whoever runs the game', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter', 'Calm Fox')
  rich(room.at('p1').s.players.p2)
  await room.go(20)
  await room.quit('p2')
  // Somebody else in their place starts with their own.
  const other = await room.enter('p2', 'Loud Crane')
  plainly(other.p, 'a newcomer')
  // The run changes hands: what is kept goes with it.
  await room.go(400)
  await room.quit('p1')
  assert.notEqual(room.owner, 'p1')
  const back = await room.enter('p1', 'Brave Otter')
  has(back.p, 'on their own screen')
  has(room.at(room.owner).s.players.p1, 'where the game runs')
  assert.ok(!room.at(room.owner).s.guests?.some((g) => g.who === 'Brave Otter'), 'once')
})

test('leaving is no way out of being down', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter')
  rich(room.at('p1').s.players.p2)
  room.at('p1').s.players.p2.hp = 0
  await room.go(20)
  assert.ok(room.at('p2').p.down && room.at('p2').p.hp === 0, 'they know')
  await room.quit('p2')
  plainly((await room.enter('p2', 'Brave Otter')).p, 'they start again')
})

test('friends in a saved run get their things when it is played again, in any order', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter', 'Calm Fox')
  const { s, sim, together } = room.at('p1')
  rich(s.players.p2)
  s.players.p1.kills = 5
  s.players.p3.kills = 9
  const before = JSON.stringify(s)
  const saved = together.save(sim, 'p1')
  assert.equal(JSON.stringify(s), before, 'saving changes nothing')
  // The one who was first saves it, and this time sits second.
  const later = new Room()
  const host = await later.enter('p2', 'Quick Heron', saved)
  assert.equal(host.p.kills, 5)
  assert.deepEqual(Object.keys(host.s.players), ['p2'])
  assert.equal((await later.enter('p1', 'Calm Fox')).p.kills, 9)
  has((await later.enter('p3', 'Brave Otter')).p, 'the one from the save')
})

test('inside All the Spaces a person is who they are, whatever the app calls them', async () => {
  const room = new Room()
  const host = await room.enter('person-ann')
  calm(host.sim)
  await room.enter('person-bo')
  room.here.set('person-bo', { id: 'person-bo', name: 'Bo & <Co>' })
  await room.enter('person-cy')
  assert.equal(host.together.name('person-bo'), 'Bo & <Co>')
  rich(host.s.players['person-bo'])
  const saved = host.together.save(host.sim, 'person-ann')
  await room.quit('person-bo')
  has((await room.enter('person-bo')).p, 'back in the same run')
  // The app keeps the save with the person, and their id with them.
  const later = new Room()
  await later.enter('person-ann', undefined, saved)
  has((await later.enter('person-bo')).p, 'another day')
})

test('a save from before there were friends in it still loads, alone and to share', async () => {
  const sim = await createSim(world, ['player'], 'runner')
  sim.state.players.player.kills = 4
  const old = sim.save()
  for (const key of ['guests', 'saver', 'crew', '"down"']) assert.ok(!old.includes(key), key)
  const room = new Room()
  const host = await room.enter('p1', 'Quick Heron', old)
  assert.equal(host.p.kills, 4)
  plainly((await room.enter('p2', 'Brave Otter')).p, 'a friend new to it')
})

test('there is never a second of what there is one of', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter')
  const { s } = room.at('p1')
  const count = (name: string) =>
    [...s.pickups, ...(s.resupply ?? [])].filter((k) => k.name === name).length + Object.values(s.players).filter((p) => p.carry === name).length
  const kit = s.pickups.find((k) => Object.values(kits).some((a) => a.name === k.name))!
  s.pickups = s.pickups.filter((k) => k !== kit)
  s.players.p2.carry = kit.name
  assert.equal(count(kit.name), 1)
  await room.quit('p2')
  assert.equal(count(kit.name), 1, 'back where it is found')
  await room.enter('p2', 'Brave Otter')
  assert.ok(s.players.p2.carry === kit.name && count(kit.name) === 1, 'and with them again')
  await room.quit('p2')
  // Somebody has taken it in the meantime.
  s.pickups = s.pickups.filter((k) => k.name !== kit.name)
  s.resupply = s.resupply?.filter((k) => k.name !== kit.name)
  s.players.p1.carry = kit.name
  await room.enter('p2', 'Brave Otter')
  assert.ok(!s.players.p2.carry && count(kit.name) === 1)
})

// ---- And when the game changes hands ------------------------------------------------------

test('a friend is helped up from another screen, and still is when the owner steps away', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter', 'Calm Fox')
  const { s } = room.at('p1')
  const { p2, p3 } = s.players
  beside(p3, p2)
  await room.go(30)
  p2.hp = 0
  rich(p2).hp = 0
  await room.go(20)
  assert.equal(room.at('p3').sim.prompt('p3'), helpUp)
  assert.ok(room.at('p2').p.down! > 30 && !room.at('p2').sim.lost('p2'))
  await room.go(120, { p3: { hold: true } })
  assert.ok(p2.help! > 1.5 && room.at('p2').p.help! > 1.2 && room.at('p2').s.players.p3.helping === 'p2')
  room.at('p1').together.hidden(true)
  await room.go(10, { p3: { hold: true } }, ['p1'])
  const next = room.at(room.owner)
  assert.equal(room.owner, 'p3', 'someone on their feet carries it on')
  assert.ok(next.s.players.p2.help! > 1.5)
  await room.go(150, { p3: { hold: true } }, ['p1'])
  const up = next.s.players.p2
  assert.ok(up.hp === rescue.hp && up.kills === 21 && !up.down)
  assert.ok(room.at('p2').p.hp === rescue.hp && !('down' in room.at('p2').p), 'and they know it')
})

test('an owner who is down can hand the run on, and be helped up on their return', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter')
  const { p1, p2 } = room.at('p1').s.players
  beside(p2, p1)
  p1.hp = 0
  await room.go(40)
  room.at('p1').together.hidden(true)
  await room.go(10, {}, ['p1'])
  assert.equal(room.owner, 'p2')
  assert.ok(room.at('p2').s.players.p1.down)
  room.at('p1').together.hidden(false)
  await room.go(20 + rescue.hold * 60 + 40, { p2: { hold: true } })
  assert.ok(room.at('p1').p.hp === rescue.hp && !room.at('p1').p.down)
})

test('four of them, one down and one helping, stay within the relay’s rules', async () => {
  const room = await Room.of('Quick Heron', 'Brave Otter', 'Calm Fox', 'Loud Crane')
  const { sim, s } = room.at('p1'),
    at = s.players.p1
  for (let i = 0; i < 400; i++) sim.spawn(sim.free(at.x + 15 + (i % 25) * 2, at.z + Math.floor(i / 25) * 2))
  beside(s.players.p3, Object.assign(s.players.p2, { hp: 0 }))
  room.snaps.length = 0
  await room.go(90, { p3: { hold: true } })
  await room.quit('p4')
  await room.go(60, { p3: { hold: true } })
  room.at('p1').together.hidden(true)
  assert.ok(room.snaps.length > 30 && room.snaps.some((t) => t.includes('"helping":"p2"')))
  for (const text of room.snaps) {
    assert.ok(plain(text) && text.length <= sizes.snap, `${text.length} characters`)
    assert.ok(isMessage('snap', JSON.parse(text) as Json))
  }
  assert.ok(room.snaps.some((t) => t.includes('Loud Crane')), 'who has left goes with the run')
})
