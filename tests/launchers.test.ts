import { strict as assert } from 'node:assert'
import test from 'node:test'
import { makeBeast } from '../src/creatures/beast'
import { low } from '../src/goals'
import { backBlast, bazooka, burst, inBackBlast, kickback, launcher, launcherSites, rocketLauncher } from '../src/launchers'
import { pocket, turnUp } from '../src/scavenge'
import { createSim, hulls, lobbyY, species, supplied, weapons, type Command, type Kind, type Player, type Sfx, type Vehicle } from '../src/sim'
import type { World } from '../src/world'
import { Room, world } from './room'

const both = [rocketLauncher, bazooka]
// Flat ground at 4 m with one enterable building on it.
const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -12], [-40, -12], [-40, 12], [-60, 12]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const setup = (...gear: string[]) => ready(gear)
async function ready(gear: string[], walls: World['buildings'] = []) {
  const sim = await createSim({ ...field, buildings: [...field.buildings, ...walls] }, ['one', 'two'])
  const s = sim.state,
    p = s.players.one,
    q = s.players.two
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false, hours: 10 })
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, gear: gear.map((name) => ({ name, ammo: weapons[name].mag, reserve: weapons[name].stock ?? 0 })) })
  Object.assign(q, { x: 0, y: 4, z: 900 })
  const put = (x: number, z: number, kind: Kind = 'shambler', inside = '') => {
    const m = sim.spawn({ x, y: inside ? lobbyY(sim.access[0], z) : 4, z }, inside, kind)
    Object.assign(m, { yaw: Math.PI, stun: 99 })
    return m
  }
  const run = (n: number, c: Command = {}) => {
    const all: Sfx[] = []
    for (let i = 0; i < n; i++) all.push(...sim.step({ one: { yaw: p.yaw, pitch: p.pitch, ...c } }))
    return all
  }
  const park = (name: string, x: number, z: number, yaw = 0) => {
    const v = { ...structuredClone({ id: 'v' + s.vehicles.length, x, y: 4, z, yaw, hp: 100, inside: '', roof: '', speed: 0 }), name, driver: '' } as Vehicle
    s.vehicles.push(v)
    return v
  }
  // Inside the hall, that far from its back wall along the middle.
  const enter = (a: Player, fromBack: number) => {
    const room = sim.access[0],
      z = room.z - room.d / 2 + fromBack
    Object.assign(a, { x: room.x, z, y: lobbyY(room, z), inside: room.id })
    return room
  }
  return { sim, s, p, q, put, run, park, enter }
}
const special = (kind: Kind) => ['gorger', 'howler', 'spire', 'brood', 'drowned'].includes(kind)
const held = (p: Player) => p.gear[p.slot]

test('the figures: the rocket is drawn in flight, and nothing refills either of them', () => {
  for (const name of both) {
    const w = weapons[name]
    assert.ok(launcher(name) && w.kind === 'blast' && w.reload > 0 && w.drag > 0 && w.speed > 0 && w.speed <= 118, name)
    assert.ok(w.direct && w.loud === 320 && w.afoot && !supplied(w), name)
  }
  assert.ok(weapons[rocketLauncher].single && !weapons[bazooka].single)
  for (const [name, w] of Object.entries(weapons)) if (!launcher(name)) assert.ok(!w.direct && !w.single && !w.afoot && w.loud === undefined && supplied(w) === w.reload > 0, name)
})

test('the back blast is a cone that dies away', () => {
  const from = { x: 0, y: 5.6, z: 0 },
    back = { x: 0, y: 0, z: 1 },
    at = (x: number, z: number) => inBackBlast(from, back, { x, y: 4, z }, 1.7)
  assert.ok(at(0, 1) > at(0, 3) && at(0, 3) > at(0, 6) && at(0, 6) > 0)
  for (const [x, z] of [[0, 7.1], [0, -1], [1.2, 0], [1.6, 1], [4, 5]]) assert.equal(at(x, z), 0, `${x}, ${z}`)
  assert.ok(at(2.4, 4) > 0)
  // Pointed at the feet it goes up over everybody, and pointed up it strikes the ground behind.
  const down = { x: 0, y: Math.sin(1.4), z: Math.cos(1.4) },
    up = { x: 0, y: -Math.sin(0.5), z: Math.cos(0.5) }
  assert.equal(inBackBlast(from, down, { x: 0, y: 4, z: 2 }, 1.7), 0)
  assert.ok(inBackBlast(from, up, { x: 0, y: 4, z: 2 }, 1.7) > 0.6)
  assert.equal(kickback(Infinity, false), 0)
  assert.equal(kickback(0, false), backBlast.thrown)
  assert.equal(kickback(Infinity, true), backBlast.room)
  assert.equal(kickback(0, true), backBlast.most)
})

test('it strikes where the sights rest, near and far', async () => {
  for (const name of both)
    for (const far of [15, 30, 60, 90, 120, 150]) {
      // At a wall, and at the road.
      for (const wall of [true, false]) {
        const { p, run } = await ready([name], wall ? [{ id: 'far', h: 30, p: [[-20, 90 - far], [20, 90 - far], [20, 100 - far], [-20, 100 - far]] }] : [])
        p.pitch = wall ? 0.02 : Math.atan2(-1.62, far)
        const mark = wall ? 5.62 + far * Math.tan(0.02) : 4
        let got: Sfx | undefined
        for (let i = 0; i < 180 && !got; i++) got = run(1, { fire: !i }).find((e) => e.type === 'blast' || e.type === 'impact')
        const off = got ? (wall ? Math.abs(got.y - mark) : Math.abs(100 - got.z - far)) : Infinity
        // On the road half a metre of height is many metres of road.
        if (far <= weapons[name].zero!) assert.ok(off < (wall ? 0.5 : 3), `${name} at ${far} m, ${wall ? 'wall' : 'road'}: ${off} m off`)
        else assert.ok(off > 0.5, `${name} at ${far} m`)
      }
    }
})

test('one rocket finishes a Brood', async () => {
  for (const name of both) {
    const { p, put, run, enter } = await setup(name)
    const room = enter(p, 17)
    const m = put(room.x, room.z - room.d * 0.32, 'brood', room.id)
    m.beast = makeBeast(m.id)
    p.pitch = -0.02
    run(1, { fire: true })
    run(40)
    assert.ok(m.hp <= 0, `${name}: ${m.hp} left`)
    assert.ok(p.hp > 0)
  }
})

test('one rocket badly hurts a Gorger that has fed, and does not kill it', async () => {
  for (const name of both) {
    const { put, run } = await setup(name)
    const m = put(0, 70, 'gorger'),
      full = species.gorger.hp + species.gorger.perBody * 8
    Object.assign(m, { mass: 8, hp: full })
    run(1, { fire: true })
    run(60)
    assert.ok(m.hp > 0 && m.hp < full * 0.55, `${name}: ${m.hp} of ${full}`)
  }
})

test('against a loose crowd it is mostly wasted', async () => {
  for (const name of both) {
    const { p, put, run } = await setup(name)
    const crowd = [-2, -1, 0, 1, 2].flatMap((i) => [0, 1, 2, 3, 4].map((j) => put(i * 6, 80 - j * 6)))
    run(1, { fire: true })
    run(60)
    const dead = crowd.filter((m) => m.hp <= 0).length
    assert.ok(dead >= 1 && dead <= 3, `${name}: ${dead}`)
    assert.equal(p.kills, dead)
  }
})

test('what stands behind is burned, and what stands beside is not', async () => {
  for (const name of both) {
    const { p, q, s, put, run } = await setup(name)
    const near = put(0, 101.5),
      aside = put(2, 100),
      far = put(0, 108)
    Object.assign(q, { x: 0.3, z: 102.5 })
    const events = run(1, { fire: true })
    assert.ok(near.hp <= 0 && aside.hp === 90 && far.hp === 90)
    assert.ok(q.hp < 80 && q.hp > 100 - backBlast.friend, String(q.hp))
    assert.ok(events.some((e) => e.type === 'hurt' && e.id === 'two' && e.name === 'Blast'))
    assert.equal(p.hp, 100)
    // Beside, in front, and behind a car.
    for (const [x, z] of [[1.5, 100], [-1.5, 100.3], [0.6, 97]]) {
      Object.assign(q, { x, z, hp: 100 })
      Object.assign(p, { gear: [{ name, ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 1, reserve: 0 }], slot: 0, cooldown: 0, yaw: 0, pitch: 0.1 })
      delete p.recoil
      s.zombies = []
      run(1, { fire: true })
      assert.equal(q.hp, 100, `${x}, ${z}`)
    }
  }
})

test('a car or a wall in between keeps the back blast off', async () => {
  const { q, put, run, park } = await setup(rocketLauncher)
  park('City bus', 0, 104.5, Math.PI / 2)
  Object.assign(q, { x: 0, z: 106.4 })
  const m = put(0.8, 106.4)
  run(1, { fire: true })
  assert.deepEqual([q.hp, m.hp], [100, 90])
  // Walls: one of brick, and a mere partition.
  for (const thick of [0.4, 0.2]) {
    const a = await ready([rocketLauncher], [{ id: 'wall', h: 3, p: [[-6, 102.6], [6, 102.6], [6, 102.6 + thick], [-6, 102.6 + thick]] }])
    Object.assign(a.q, { x: 0, z: 103.6 + thick })
    const n = a.put(0.8, 103.6 + thick)
    a.run(1, { fire: true })
    assert.deepEqual([a.p.hp, a.q.hp, n.hp], [100, 100, 90], `${thick} m`)
  }
})

test('from a roof it does not go down through the roof', async () => {
  const low = [{ id: 'low', h: 4, p: [[-6, 90], [6, 90], [6, 102], [-6, 102]] }] as World['buildings']
  for (const [z, x, hurt] of [[98, 0, false], [101.6, 0, true]] as const) {
    const { p, q, run } = await ready([rocketLauncher, 'Pistol'], low)
    Object.assign(p, { y: 8, z, roof: 'low', pitch: 0.8 })
    Object.assign(q, { x, z: 102.8 })
    run(1, { fire: true })
    assert.equal(q.hp < 100, hurt, `${102 - z} m from the edge: ${q.hp}`)
    // Their own roof is under them and not behind them.
    assert.equal(p.hp, 100)
  }
})

test('with a wall or a car close behind, or in a room, it hurts whoever fires', async () => {
  const shot = async (name: string, place: (a: Awaited<ReturnType<typeof setup>>) => void) => {
    const a = await setup(name)
    place(a)
    a.p.pitch = 0.05
    const events = a.run(1, { fire: true })
    const hurt = 100 - a.p.hp
    assert.equal(events.some((e) => e.type === 'hurt' && e.id === 'one' && e.name === 'Blast'), hurt > 0)
    return hurt
  }
  for (const name of both) {
    assert.equal(await shot(name, () => {}), 0)
    // Outside the hall's north wall, at z -12: with the back to it, along it, and well away.
    const close = await shot(name, ({ p }) => Object.assign(p, { x: -50, z: -13, yaw: 0 }))
    assert.ok(close > 20 && close <= backBlast.thrown, String(close))
    assert.equal(await shot(name, ({ p }) => Object.assign(p, { x: -50, z: -13, yaw: Math.PI / 2 })), 0)
    assert.equal(await shot(name, ({ p }) => Object.assign(p, { x: -50, z: -16, yaw: 0 })), 0)
    const car = await shot(name, ({ park }) => park('Sedan', 0, 102.6, Math.PI / 2))
    assert.ok(car > 12 && car <= backBlast.thrown, String(car))
    // The middle of a room, and with the back to its wall.
    const middle = await shot(name, ({ p, enter }) => enter(p, 13))
    assert.ok(middle >= 20 && middle < 25, String(middle))
    const cornered = await shot(name, ({ p, enter }) => {
      enter(p, 1)
      p.yaw = Math.PI
    })
    assert.ok(cornered > 30 && cornered <= backBlast.most, String(cornered))
  }
})

test('its burst hurts whoever fired it and their friends, but not through a wall', async () => {
  const { sim, s, p, q, run } = await setup(rocketLauncher, 'Pistol')
  // Straight down at one's own feet.
  p.pitch = -1.45
  run(1, { fire: true })
  run(3)
  assert.ok(p.hp < 100 - burst * 0.8 && p.hp >= 100 - burst - 1, String(p.hp))
  const go = (name: string, a: { x: number; z: number }, role: Player['role'] = 'runner') => {
    q.hp = 100
    p.role = role
    ;(sim as unknown as { blast(p: Player, a: { x: number; y: number; z: number }, name: string): void }).blast(p, { ...a, y: 4 }, name)
    return 100 - q.hp
  }
  Object.assign(p, { x: 0, z: 60, hp: 100 })
  Object.assign(q, { x: -38, z: 0 })
  assert.ok(go(rocketLauncher, { x: -36, z: 0 }) > 30)
  assert.ok(go(bazooka, { x: -36, z: 0 }) > 30)
  // Round the corner of the hall.
  Object.assign(q, { x: -39, z: 9 })
  assert.equal(go(rocketLauncher, { x: -42.5, z: 12.8 }), 0)
  // What a demolitionist adds to a blast doesn't reach friends, and no other blast touches them.
  Object.assign(q, { x: 0, z: 0 })
  assert.equal(go(rocketLauncher, { x: 6, z: 0 }, 'demolitionist'), 0)
  for (const name of ['Pipe bomb', 'Propane tank', 'Flare gun', 'Molotov', 'Fireworks', 'Gas line', 'Sedan']) assert.equal(go(name, { x: 1, z: 0 }), 0, name)
  assert.equal(s.players.one.hp, 100)
  // Nor through a thin wall: half a metre of it falls between two looks down a sight line.
  for (const thick of [0.3, 0.8]) {
    const a = await ready([rocketLauncher], [{ id: 'wall', h: 3, p: [[-6, 0], [6, 0], [6, thick], [-6, thick]] }])
    for (const gap of [0.6, 1, 2]) {
      Object.assign(a.q, { x: 0, z: thick + gap, hp: 100 })
      ;(a.sim as unknown as { blast(p: Player, a: { x: number; y: number; z: number }, name: string): void }).blast(a.p, { x: 0.4, y: 4, z: -gap / 2 }, rocketLauncher)
      assert.equal(a.q.hp, 100, `${thick} m of wall, ${gap} m behind it`)
      // In the face of it, on their own side.
      ;(a.sim as unknown as { blast(p: Player, a: { x: number; y: number; z: number }, name: string): void }).blast(a.p, { x: 0.4, y: 4, z: thick }, rocketLauncher)
      assert.ok(a.q.hp < 80, `${gap} m in front of it`)
    }
  }
})

test('a direct hit wrecks a car, and that one takes the next with it', async () => {
  for (const name of both) {
    const { p, q, run, park } = await setup(name)
    const cars = [park('Sedan', 0, 70, Math.PI / 2), park('Pickup', 0, 67, Math.PI / 2)]
    cars[1].hp = 40
    // At the wheel they take what the end of any car costs, and the burst.
    Object.assign(q, { x: 0, z: 70, vehicle: cars[0].id })
    cars[0].driver = q.id
    p.pitch = -0.02
    run(1, { fire: true })
    const events = run(40)
    assert.deepEqual(cars.map((v) => v.hp), [0, 0], name)
    assert.ok(q.hp > 0 && q.hp < 60 && !q.vehicle, String(q.hp))
    assert.deepEqual(new Set(events.filter((e) => e.type === 'blast').map((e) => e.name)), new Set([name, 'Sedan', 'Pickup']))
  }
})

test('the infected two blocks away hear it and come, and for a pistol they do not', async () => {
  for (const name of [...both, 'Pistol']) {
    const { s, p, run, put } = await setup(name)
    const far = [put(0, -100), put(6, -105), put(-6, -95)]
    for (const m of far) delete m.stun
    p.pitch = 0.4
    run(1, { fire: true })
    assert.equal(far.every((m) => m.alert > 0), name !== 'Pistol', name)
    if (name === 'Pistol') continue
    assert.deepEqual(s.lures!.map((l) => [l.kind, l.radius, l.x, l.z]), [['launch', 260, 0, 100]])
    // It is a place they go to: they come even if whoever fired has gone.
    Object.assign(p, { x: 900, z: 1200 })
    const events = run(60 * 210)
    assert.ok(!events.some((e) => e.type === 'lure'), 'it is no sound')
    assert.ok(far.every((m) => Math.hypot(m.x, m.z - 100) < 30), far.map((m) => Math.hypot(m.x, m.z - 100).toFixed(0)).join())
    assert.equal(s.lures!.length, 0)
  }
})

test('in the city they come along the streets to where it was fired', async () => {
  const sim = await createSim(world, ['one'], 'runner'),
    s = sim.state,
    p = s.players.one,
    [, name, x, z] = launcherSites[0]
  Object.assign(s, { infiltration: false, hours: 12, vehicles: s.vehicles.filter((v) => !v.driver) })
  s.zombies = s.zombies.filter((m) => !m.inside && !m.roof && !special(m.kind) && Math.hypot(m.x - x, m.z - z) < 250)
  const all = new Set(s.zombies.map((m) => m.id)),
    theirs = () => sim.state.zombies.filter((m) => all.has(m.id))
  assert.ok(all.size > 12, String(all.size))
  Object.assign(p, { x, z, y: sim.ground(x, z), pitch: 0.6, gear: [{ name, ammo: 1, reserve: 0 }] })
  sim.step({ one: { fire: true, pitch: 0.6 } })
  // Whoever fired it has gone: they come to the place.
  Object.assign(p, { x: 900, z: 1200, y: sim.ground(900, 1200) })
  const came = new Set<string>()
  for (let i = 0; i < 60 * 170; i++) {
    sim.step({})
    if (i % 30 === 0) for (const m of theirs()) if (Math.hypot(m.x - x, m.z - z) < 25) came.add(m.id)
    // On the way they are no dearer than anybody who walks about.
    if (i === 60 * 60) {
      assert.ok(theirs().filter((m) => m.alert).length < 3)
      // They go on from a save as well.
      sim.load(sim.save())
    }
  }
  assert.ok(came.size > all.size * 0.7, `${came.size} of ${all.size}`)
  // Once there they have nowhere to go.
  assert.ok(theirs().filter((m) => m.trek).length < all.size * 0.3)
})

test('where no street leads to it, on a roof, they leave it at that after a while', async () => {
  const { s, p, put, run } = await ready([rocketLauncher], [{ id: 'block', h: 30, p: [[-40, 280], [40, 280], [40, 340], [-40, 340]] }])
  Object.assign(p, { x: 900, z: 1200 })
  const near = [put(-22, 262), put(3, 268), put(18, 265), put(30, 255)]
  for (const m of near) {
    delete m.stun
    m.trek = { x: 0, y: 34, z: 310 }
  }
  run(60 * 20)
  assert.ok(near.filter((m) => m.trek).length > 2, 'they try for a while')
  run(60 * 160)
  assert.deepEqual(near.map((m) => m.trek), [undefined, undefined, undefined, undefined])
  assert.equal(s.zombies.length, 4)
})

test('fired in a room it is heard in the street outside, not as far', async () => {
  const { s, p, run, put, enter } = await setup(bazooka)
  enter(p, 12)
  const door = s.players.one && { x: -50, z: 12 },
    near = put(door.x, door.z + 120),
    far = put(door.x, door.z + 260)
  run(1, { fire: true })
  assert.ok(near.alert > 0 && !far.alert)
  assert.equal(s.lures![0].inside, undefined)
})

test('nothing anywhere fills them up again', async () => {
  const { s, p, run } = await setup(bazooka, rocketLauncher, 'Pistol')
  for (const g of p.gear) Object.assign(g, { ammo: g.name === 'Pistol' ? 5 : 1, reserve: 0 })
  assert.equal(low(p), true, 'two rockets are no answer to an empty pistol')
  s.caches = [{ id: 'c', x: 0, y: 4, z: 100, inside: '', ready: 0 }]
  run(1, { use: true })
  assert.deepEqual(p.gear.map((g) => g.reserve), [0, 0, weapons.Pistol.mag * 8])
  assert.equal(low(p), false)
  p.gear[2].reserve = 0
  assert.match(pocket(p)!, /pistol/)
  p.gear.splice(2)
  assert.equal(pocket(p), undefined)
  // The caches have nothing for somebody with only these.
  s.caches[0].ready = 0
  assert.equal(low(p), false)
  run(1, { use: true })
  assert.equal(s.caches[0].ready, 0)
  // Nor has a last search of the pockets: it finds something for another gun, or nothing.
  for (const g of p.gear) g.ammo = 0
  assert.equal(turnUp(p), undefined)
  p.gear.push({ name: 'Rifle', ammo: 0, reserve: 0 })
  assert.equal(turnUp(p)?.name, 'Rifle')
  assert.deepEqual(p.gear.map((g) => g.ammo), [0, 0, weapons.Rifle.mag])
  Object.assign(p, { gear: [{ name: bazooka, ammo: 0, reserve: 0 }], slot: 0 })
  run(60 * 14)
  assert.deepEqual(p.gear, [{ name: bazooka, ammo: 0, reserve: 0 }])
})

test('the light one is thrown away once the shot is over, and the next weapon comes up', async () => {
  const { sim, s, p, run } = await setup(rocketLauncher, 'Pistol', 'Crowbar')
  p.pitch = 0.3
  run(1, { fire: true })
  run(50)
  assert.deepEqual([held(p).name, held(p).ammo, held(p).reserve], [rocketLauncher, 0, 0])
  assert.ok(p.cooldown > 0 && p.cooldown < 0.1)
  // A save in the middle of it goes on where it was.
  const json = sim.save()
  run(6)
  assert.deepEqual(p.gear.map((g) => g.name), ['Pistol', 'Crowbar'])
  assert.equal(held(p).name, 'Pistol')
  sim.load(json)
  const again = sim.state.players.one
  assert.equal(held(again).name, rocketLauncher)
  for (let i = 0; i < 6; i++) sim.step({})
  assert.deepEqual(again.gear.map((g) => g.name), ['Pistol', 'Crowbar'])
  assert.equal(s.players.one.gear.length, 2)
})

test('a gun that fires comes up after it, if there is one', async () => {
  const after = async (...gear: [string, number, number][]) => {
    const { p, run } = await setup('Pistol')
    Object.assign(p, { gear: [...gear.map(([name, ammo, reserve]) => ({ name, ammo, reserve })), { name: rocketLauncher, ammo: 1, reserve: 0 }], slot: gear.length, pitch: 0.3 })
    run(1, { fire: true })
    run(70)
    return held(p).name
  }
  assert.equal(await after(['Pistol', 0, 0], ['Baseball bat', 1, 0], ['Shotgun', 6, 40]), 'Shotgun')
  assert.equal(await after(['Baseball bat', 1, 0], ['Rifle', 0, 30]), 'Rifle')
  assert.equal(await after(['Pistol', 0, 0], ['Baseball bat', 1, 0]), 'Baseball bat')
  assert.equal(await after(['Pistol', 0, 0]), 'Pistol')
})

test('it goes even if something else is in the hands, and stays if there is nothing else', async () => {
  const { p, run } = await setup('Pistol', rocketLauncher, 'Crowbar')
  p.slot = 1
  p.pitch = 0.3
  run(1, { fire: true })
  run(5)
  run(1, { slot: 2 })
  assert.equal(held(p).name, 'Crowbar')
  run(60)
  assert.deepEqual(p.gear.map((g) => g.name), ['Pistol', 'Crowbar'])
  assert.equal(held(p).name, 'Crowbar')
  // Down with the empty tube still up: it is gone when a friend has helped them to their feet.
  Object.assign(p, { gear: [{ name: rocketLauncher, ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 9, reserve: 0 }], slot: 0, cooldown: 0 })
  run(1, { fire: true })
  Object.assign(p, { hp: 0, down: 30 })
  run(90)
  assert.equal(p.gear.length, 2)
  p.hp = 40
  run(2)
  assert.deepEqual(p.gear.map((g) => g.name), ['Pistol'])
  const alone = await setup(rocketLauncher)
  alone.p.pitch = 0.3
  alone.run(1, { fire: true })
  alone.run(60 * 8, { fire: true })
  assert.deepEqual(alone.p.gear, [{ name: rocketLauncher, ammo: 0, reserve: 0 }])
})

test('a second one is a spare, and the old one has five rockets in all', async () => {
  const { s, p, run } = await setup('Pistol')
  const lay = (name: string) => s.pickups.push({ id: 'p' + s.pickups.length, name, x: p.x, y: p.y, z: p.z, inside: '' })
  lay(rocketLauncher)
  run(1, { use: true })
  assert.deepEqual(held(p), { name: rocketLauncher, ammo: 1, reserve: 0 })
  lay(rocketLauncher)
  run(1, { use: true })
  assert.deepEqual(held(p), { name: rocketLauncher, ammo: 1, reserve: 1 })
  p.pitch = 0.3
  const count = (n: number) => run(n, { fire: true }).filter((e) => e.type === 'shot' && launcher(e.name)).length
  // The pistol fires on after both are gone.
  assert.equal(count(60), 1)
  assert.deepEqual([held(p).ammo, held(p).reserve, p.reload > 0], [0, 1, true])
  assert.equal(count(60 * 4), 1)
  assert.deepEqual(p.gear.map((g) => g.name), ['Pistol'])
  lay(bazooka)
  run(1, { use: true })
  assert.deepEqual(held(p), { name: bazooka, ammo: 1, reserve: 4 })
  assert.equal(count(60 * 30), 5)
  assert.deepEqual(held(p), { name: bazooka, ammo: 0, reserve: 0 })
})

test('it stays on the shoulder until the rocket has struck, and only then is it loaded again', async () => {
  for (const name of both) {
    const after = async (early: boolean) => {
      const { p, run } = await setup(name, 'Pistol')
      Object.assign(held(p), { reserve: 1 })
      p.pitch = 0.3
      run(1, { fire: true })
      for (let i = 1; i < 90; i++) if (run(1, { reload: early && i === 6 }).some((e) => e.type === 'reload')) return i / 60
    }
    const alone = (await after(false))!
    assert.ok(alone > 0.4 && alone < 0.52, `${name}: ${alone} s`)
    // By the key it is taken down at once.
    assert.ok((await after(true))! < 0.12, name)
  }
})

test('it is fired on foot only: aboard anything the hands go to something else', async () => {
  for (const name of both) {
    const aboard: [string, (a: Awaited<ReturnType<typeof setup>>) => void][] = [
      ['a cabin seat', ({ q, p, park }) => {
        const v = park('Sedan', 0, 100)
        Object.assign(v, { driver: q.id, riders: [p.id] })
        q.vehicle = p.seat = v.id
      }],
      ['the bed of a pickup', ({ q, p, park }) => {
        const v = park('Pickup', 0, 100)
        Object.assign(v, { driver: q.id, riders: [p.id] })
        q.vehicle = p.seat = v.id
        p.berth = 1
      }],
      ['a canopy', ({ p }) => {
        p.y = 200
        p.rig = { phase: 'canopy', t: 5, vx: 0, vz: 0, heading: 0, speed: 10, left: 0, right: 0, bank: 0, stall: 0 }
      }],
      ['free fall', ({ p }) => {
        p.y = 200
        p.rig = { phase: 'freefall', t: 0, vx: 0, vz: 0, heading: 0, speed: 0, left: 0, right: 0, bank: 0, stall: 0 }
      }],
    ]
    for (const [what, get] of aboard) {
      const a = await setup(name, 'Pistol')
      get(a)
      const events = a.run(40, { fire: true })
      assert.equal(held(a.p).name, 'Pistol', what)
      assert.ok(!events.some((e) => e.type === 'shot' && e.name === name), what)
      assert.deepEqual(a.p.gear[0].ammo, 1, what)
      // Nor can it be picked there.
      a.run(1, { slot: 0 })
      a.run(1, { cycle: 1 })
      assert.equal(held(a.p).name, 'Pistol', what)
      a.p.gear.splice(1)
      a.p.slot = 0
      assert.ok(!a.run(40, { fire: true }).some((e) => e.type === 'shot'), what)
    }
  }
})

test('neither is fired from the harness of a paramotor or the basket of a balloon', async () => {
  for (const name of both)
    for (const craft of ['wing', 'bag'] as const) {
      const sim = await createSim(world, ['one'], 'runner')
      const p = sim.state.players.one,
        v = sim.state.vehicles.find((v) => v[craft])!
      sim.state.zombies = []
      sim.state.infiltration = false
      // Over the lake, with the guns drawn.
      Object.assign(v, { x: -700, z: 1330, y: 90, yaw: Math.PI / 2, speed: v.wing ? 11 : 0, driver: p.id })
      if (v.wing) Object.assign(v.wing, { landed: false, inflation: 1, out: 1, gun: true })
      if (v.bag) Object.assign(v.bag, { landed: false, lift: 0 })
      p.gear = [{ name, ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 9, reserve: 0 }]
      Object.assign(p, { x: v.x, y: v.y, z: v.z, vehicle: v.id, slot: 0, roof: '', inside: '' })
      sim.recount()
      const shots = new Set<string>()
      for (let i = 0; i < 180; i++) for (const e of sim.step({ one: { fire: i % 30 > 15 } })) if (e.type === 'shot') shots.add(e.name)
      assert.deepEqual([...shots], ['Pistol'], v.name)
      assert.equal(p.gear[0].ammo, 1)
    }
})

test('they lie where they should, on open ground, once in a new run and once in an old save', async () => {
  for (const start of ['congress', 'congress-7', 'capitol', 'shores']) {
    const sim = await createSim(world, ['one'], 'runner', { start })
    const s = sim.state,
      p = s.players.one,
      arms = () => sim.state.pickups.filter((a) => launcher(a.name))
    assert.deepEqual(arms().map((a) => a.id), launcherSites.map((a) => a[0]))
    s.zombies = []
    s.infiltration = false
    for (const [id, name, x, z, inside] of launcherSites) {
      const a = arms().find((k) => k.id === id)!
      assert.ok(Math.hypot(a.x - x, a.z - z) < 1, id + ' was moved')
      assert.equal(a.inside, inside)
      const room = sim.access.find((r) => r.id === inside)
      if (room) {
        assert.ok(Math.abs(a.x - room.x) < room.w / 2 - 0.5 && Math.abs(a.z - room.z) < room.d / 2 - 0.5)
        assert.equal(a.y, lobbyY(room, a.z))
      } else {
        assert.ok(!sim.blocked(a.x, a.z, 0.6) && !sim.wet(a.x, a.z) && Math.abs(a.y - sim.ground(a.x, a.z)) < 0.05, id)
        for (const v of s.vehicles) assert.ok(Math.hypot(v.x - a.x, v.z - a.z) > Math.max(...hulls[v.name]) + 0.6, id + ' under ' + v.name)
      }
      // Somebody a few steps off can walk to it, from most sides.
      let came = 0
      for (let k = 0; k < 8; k++) {
        const q = { x: a.x + Math.sin(k * 0.785) * 4, z: a.z + Math.cos(k * 0.785) * 4 }
        if (!room && sim.blocked(q.x, q.z)) continue
        Object.assign(p, q, { y: room ? lobbyY(room, q.z) : sim.ground(q.x, q.z), inside, roof: '', vy: 0 })
        for (let i = 0; i < 60; i++) sim.step({ one: { forward: Math.hypot(a.x - p.x, a.z - p.z) > 1 ? 1 : 0, yaw: Math.atan2(a.x - p.x, p.z - a.z) } })
        if (Math.hypot(a.x - p.x, a.z - p.z) < 1.6) came++
      }
      assert.ok(came >= 5, `${id}: from ${came} sides`)
      sim.step({ one: { use: true } })
      assert.equal(held(p).name, name)
    }
    assert.equal(arms().length, 0)
    // Taken, they stay taken. A save from before them gains them, that once.
    const save = JSON.parse(sim.save())
    sim.load(JSON.stringify(save))
    assert.equal(arms().length, 0)
    delete save.armsRevision
    sim.load(JSON.stringify(save))
    assert.equal(arms().length, 3)
    sim.load(sim.save())
    assert.equal(arms().length, 3)
  }
})

test('the same run twice comes out the same', async () => {
  const go = async () => {
    const { sim, p, run, put, park } = await setup(bazooka, rocketLauncher)
    for (let i = 0; i < 30; i++) delete put((i % 6) * 3 - 8, 60 + Math.floor(i / 6) * 4).stun
    park('Sedan', 4, 64)
    p.pitch = -0.04
    run(60 * 12, { fire: true, forward: 0.3 })
    p.slot = 1
    run(60 * 4, { fire: true })
    return sim.save()
  }
  assert.equal(await go(), await go())
})

test('on a friend\'s page: their shot is their own, and the harm is the owner\'s to say', async () => {
  const room = await Room.of('ann', 'ben')
  const a = room.at('p1'),
    b = room.at('p2')
  const { x, y, z } = a.p
  Object.assign(a.s.players.p2, { x, y, z, yaw: 0, pitch: 0.2, inside: '', roof: '' })
  Object.assign(a.p, { x, y, z: z + 2, inside: '', roof: '' })
  for (const { s } of [a, b]) Object.assign(s.players.p2, { gear: [{ name: rocketLauncher, ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 9, reserve: 0 }], slot: 0 })
  await room.go(120, { p2: { yaw: 0, pitch: 0.2 } })
  const heard: Sfx[] = []
  const step = b.sim.step.bind(b.sim)
  b.sim.step = (c) => {
    const e = step(c)
    heard.push(...e)
    return e
  }
  await room.go(1, { p2: { fire: true, yaw: 0, pitch: 0.2 } })
  assert.equal(heard.filter((e) => e.type === 'shot').length, 1)
  assert.equal(b.s.players.p1.hp, 100, 'not yet')
  await room.go(30, { p2: { yaw: 0, pitch: 0.2 } })
  assert.ok(a.p.hp < 80, String(a.p.hp))
  assert.equal(b.s.players.p1.hp, a.p.hp)
  await room.go(60, { p2: { yaw: 0, pitch: 0.2 } })
  assert.deepEqual([a, b].map((k) => k.s.players.p2.gear.map((g) => g.name)), [['Pistol'], ['Pistol']])
  // Both reach for the same one: whoever the owner hears first has it.
  a.s.pickups.push({ id: 'one', name: bazooka, x, y, z: z + 1, inside: '' })
  await room.go(30)
  await room.go(1, { p1: { use: true }, p2: { use: true } })
  await room.go(20)
  // The other page gives up what it thought it had after a second by the clock.
  await new Promise((done) => setTimeout(done, 1100))
  await room.go(20)
  assert.equal(a.s.pickups.filter((k) => k.id === 'one').length, 0)
  for (const k of [a, b]) assert.deepEqual([k.s.players.p1, k.s.players.p2].map((q) => q.gear.some((g) => g.name === bazooka)), [true, false])
  // Hurt by one, a friend's page is told what it was.
  heard.length = 0
  const frame = b.together.frame.bind(b.together)
  b.together.frame = (sim, local, events, dt) => {
    frame(sim, local, events, dt)
    heard.push(...events)
  }
  Object.assign(a.p, { yaw: Math.PI, pitch: 0.2, slot: a.p.gear.findIndex((g) => g.name === bazooka), cooldown: 0 })
  a.s.players.p2.z = a.p.z - 2
  await room.go(20)
  await room.go(1, { p1: { fire: true, yaw: Math.PI, pitch: 0.2 } })
  await room.go(20)
  assert.deepEqual(heard.filter((e) => e.type === 'hurt').map((e) => [e.id, e.name]), [['p2', 'Blast']])
  // Blocks off, a rocket is still heard, and nothing else is.
  a.s.players.p2.z = a.p.z - 500
  await room.go(20)
  heard.length = 0
  a.p.cooldown = a.p.reload = 0
  a.p.gear = [{ name: bazooka, ammo: 1, reserve: 0 }, { name: 'Pistol', ammo: 9, reserve: 0 }]
  a.p.slot = 0
  await room.go(1, { p1: { fire: true, yaw: 0, pitch: 0.2 } })
  await room.go(70)
  await room.go(1, { p1: { slot: 1, yaw: 0, pitch: 0.2 } })
  await room.go(20, { p1: { fire: true, yaw: 0, pitch: 0.2 } })
  assert.deepEqual(heard.filter((e) => e.type === 'shot').map((e) => e.name), [bazooka])
})

test('on a slow line a friend\'s own shots and changes of weapon stay as they made them', async (t) => {
  const room = await Room.of('ann', 'ben')
  t.mock.method(performance, 'now', () => (room.now * 1000) / 60)
  const a = room.at('p1'),
    b = room.at('p2')
  for (const { s } of [a, b]) Object.assign(s.players.p2, { gear: [{ name: 'Double-barrel', ammo: 2, reserve: 9 }, { name: 'Pistol', ammo: 16, reserve: 9 }], slot: 0 })
  room.delay = 36
  await room.go(200)
  const seen: string[] = []
  const go = async (ticks: number, c: Command) => {
    for (let i = 0; i < ticks; i++) {
      await room.go(1, i ? {} : { p2: c })
      const { gear, slot } = b.p,
        now = `${gear[slot].name} ${gear[slot].ammo}`
      if (seen.at(-1) !== now) seen.push(now)
    }
  }
  await go(150, { fire: true })
  await go(250, { slot: 1 })
  assert.deepEqual(seen, ['Double-barrel 1', 'Pistol 16'])
  assert.deepEqual(a.s.players.p2.gear, b.p.gear)
  // What the owner did not give them is still taken back, on a line this long with two snapshots a second.
  b.p.gear.push({ name: bazooka, ammo: 1, reserve: 4 })
  await go(230, {})
  assert.deepEqual(b.p.gear.map((g) => g.name), ['Double-barrel', 'Pistol'])
})
