import { strict as assert } from 'node:assert'
import test from 'node:test'
import { headOf } from '../src/headZone'
import { createSim, weapons, type Sfx } from '../src/sim'
import { gravity, type Breakable } from '../src/ballistics'
import type { World } from '../src/world'

// Flat ground at 4 m. The player stands on the avenue facing -z.
const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[20, 15], [40, 15], [40, 35], [20, 35]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const eye = 1.62
async function setup(gear: string) {
  const sim = await createSim(field, ['one', 'two'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
  s.players.two.z = 230
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0, slot: 0, cooldown: 0, reload: 0 })
  p.gear = [{ name: gear, ammo: 9, reserve: 9 }]
  // Fire once, then let everything in flight land, collecting the events.
  const fire = (yaw: number, pitch: number) => {
    p.cooldown = 0
    p.gear[0].ammo = 9
    const events: Sfx[] = [...sim.step({ one: { fire: true, aim: true, yaw, pitch } })]
    for (let i = 0; i < 900 && (s.shots.length || p.strike); i++) events.push(...sim.step({ one: { yaw, pitch } }))
    // Each shot is judged on its own, with the last one's kick settled.
    delete p.recoil
    assert.equal(s.shots.length, 0)
    return events
  }
  return { sim, s, p, fire }
}
const flat = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)
// A level-ground flight path in fine steps, apart from the game's 60 Hz tick:
// dv/dt = -drag·|v|·v - g. Returns the drop and speed where the path reaches
// the distance, or where it falls to the floor.
function path(name: string, angle: number, distance: number, floor = -Infinity) {
  const { speed, drag } = weapons[name], h = 1e-4
  let x = 0, y = 0, vx = speed * Math.cos(angle), vy = speed * Math.sin(angle)
  while (x < distance && y > floor) {
    const v = Math.hypot(vx, vy)
    vx -= drag * v * vx * h
    vy -= (drag * v * vy + gravity) * h
    x += vx * h
    y += vy * h
  }
  return { x, y, speed: Math.hypot(vx, vy) }
}

test('a thrown explosive lands where the reticle meets the ground, in any direction', async () => {
  const { p, fire } = await setup('Pipe bomb')
  for (const yaw of [0, 0.7, -2.1])
    for (const d of [4, 9, 16, 22]) {
      const mark = { x: p.x + Math.sin(yaw) * d, z: p.z - Math.cos(yaw) * d }
      const blast = fire(yaw, -Math.atan(eye / d)).find((e) => e.type === 'blast')
      assert.ok(blast, `${yaw} ${d}`)
      assert.ok(flat(blast, mark) < 0.6, `${yaw} ${d}: ${flat(blast, mark).toFixed(2)} m off`)
    }
})

test('a mark beyond the arm falls short at the longest throw, not at a fixed distance', async () => {
  const { p, fire } = await setup('Pipe bomb')
  const level = fire(0, 0).find((e) => e.type === 'blast')!
  const raised = fire(0, 0.3).find((e) => e.type === 'blast')!
  // 26 m catalog reach at 45 degrees, a little more from shoulder height.
  for (const blast of [level, raised]) assert.ok(flat(blast, p) > 25 && flat(blast, p) < 29.5)
  // Aimed at nearby ground, the same bomb lands near the player instead.
  const near = fire(0, -0.5).find((e) => e.type === 'blast')!
  assert.ok(flat(near, p) < 4)
})

test('the predicted arc ends where the throw actually lands', async () => {
  const { sim, p, fire } = await setup('Molotov')
  for (const [yaw, pitch] of [[0, -0.15], [1.2, -0.3], [0, 0.2]]) {
    Object.assign(p, { yaw, pitch })
    const path = sim.predictThrow('one')!
    const blast = fire(yaw, pitch).find((e) => e.type === 'blast')!
    assert.ok(flat(path.at(-1)!, blast) < 0.35, `${yaw} ${pitch}`)
  }
  p.gear = [{ name: 'Pistol', ammo: 9, reserve: 9 }]
  assert.equal(sim.predictThrow('one'), undefined)
})

test('bolts drop under gravity and drag: level aim falls short, raised aim connects', async () => {
  const { sim, s, fire } = await setup('Crossbow')
  const m = sim.spawn({ x: 0, y: 4, z: 40 })
  // Hold the target in place (as when climbing through a breach) so the
  // result depends on the bolt's path, not on how the body wanders.
  Object.assign(m, { kind: 'shambler', hp: 400, climb: 1e9 })
  // A level bolt from eye height meets the ground near 52.7 m. Without drag
  // it would carry to 54.6 m.
  const short = fire(0, 0).find((e) => e.type === 'impact')!
  assert.equal(m.hp, 400)
  const ground = path('Crossbow', 0, Infinity, -eye).x
  assert.ok(Math.abs(100 - short.z - ground) < 0.3, `${(100 - short.z).toFixed(2)} m, expected ${ground.toFixed(2)}`)
  assert.ok(ground < Math.sqrt((2 * eye * 95 * 95) / gravity) - 1.5)
  // Hold over by the angle that reaches the chest at 60 m, 0.62 m below the eye.
  let low = 0, high = 0.2
  for (let i = 0; i < 40; i++) {
    const mid = (low + high) / 2
    if (path('Crossbow', mid, 60).y < 1 - eye) low = mid
    else high = mid
  }
  fire(0, low)
  assert.ok(m.hp < 400)
  assert.equal(s.shots.length, 0)
})

test('rounds lose speed to the air, buckshot fastest and rifle bullets slowest', async () => {
  const { sim, s } = await setup('Rifle')
  const speeds: Record<string, number> = {}
  for (const [name, distance] of [['Rifle', 300], ['Shotgun', 40], ['Pistol', 100]] as const) {
    s.players.one.gear = [{ name, ammo: 9, reserve: 9 }]
    s.players.one.cooldown = 0
    delete s.players.one.recoil
    sim.step({ one: { fire: true, aim: true, yaw: 0, pitch: 0 } })
    // Follow the first pellet or bullet until it has flown the distance.
    const shot = s.shots[0]
    while (shot.travel < distance) sim.step({ one: { yaw: 0, pitch: 0 } })
    const speed = Math.hypot(shot.vx, shot.vy, shot.vz)
    const { speed: muzzle, drag } = weapons[name]
    // Quadratic drag leaves e^(-drag·d) of the muzzle speed after d metres.
    assert.ok(Math.abs(speed / (muzzle * Math.exp(-drag * shot.travel)) - 1) < 0.01, `${name}: ${speed.toFixed(1)} m/s`)
    speeds[name] = speed / muzzle
    s.shots.length = 0
  }
  assert.ok(speeds.Shotgun < 0.75 && speeds.Pistol < 0.85 && speeds.Rifle < 0.7)
  // Every fired round slows down; thrown stock keeps the drag-free arc it aims with.
  for (const [name, w] of Object.entries(weapons))
    if (w.speed) assert.ok(w.drag > 0, name)
    else assert.equal(w.drag, 0, name)
})

test('rifle rounds keep a flat path at short range and drop at long range', async () => {
  const { sim, fire } = await setup('Scoped rifle')
  const near = sim.spawn({ x: 0, y: 4, z: 60 })
  Object.assign(near, { kind: 'shambler', hp: 1000 })
  const hits: string[] = []
  // 40 m: aimed at the middle of the head, which its walk sets, the round still finds it.
  const { y0, y1 } = headOf(near)!, line = (y0 + y1) / 2 - 4
  let events = fire(0, Math.atan((line - eye) / 40))
  hits.push(...events.filter((e) => e.type === 'hit').map((e) => e.name))
  near.z = -300
  // 400 m: the same hold drops about 1.3 m, from the head to the shin. Without
  // drag it would drop 1.1 m.
  events = fire(0, Math.atan((line - eye) / 400))
  hits.push(...events.filter((e) => e.type === 'hit').map((e) => e.name))
  assert.deepEqual(hits, ['head', 'leg'])
})

const bin = (z: number): Breakable => ({ id: 'bin@0.00,' + z.toFixed(2), kind: 'bin', x: 0, y: 4, z, ux: 1, uz: 0, vx: 0, vz: 1, hu: 0.3, hv: 0.3, h: 1 })
const bench = (z: number): Breakable => ({ id: 'bench@0.00,' + z.toFixed(2), kind: 'bench', x: 0, y: 4, z, ux: 1, uz: 0, vx: 0, vz: 1, hu: 1, hv: 0.3, h: 0.95 })

test('street fixtures take damage, break once and then let shots through', async () => {
  const { sim, s, fire } = await setup('Pistol')
  sim['placeProps']([bin(90)])
  const pitch = Math.atan((0.5 - eye) / 10)
  assert.ok(fire(0, pitch).some((e) => e.type === 'impact' && Math.abs(e.z - 90.3) < 0.1))
  assert.deepEqual([s.wear['bin@0.00,90.00'], s.broken], [49, []])
  const second = fire(0, pitch)
  assert.deepEqual(second.filter((e) => e.type === 'break').map((e) => e.name), ['bin'])
  assert.deepEqual(s.broken, ['bin@0.00,90.00'])
  // A broken bin no longer stops a round: it strikes the ground beyond.
  const third = fire(0, pitch).find((e) => e.type === 'impact')!
  assert.ok(third.z < 87)
  // The record survives a save, and an older save loads with none.
  const save = sim.save()
  sim.load(save)
  assert.deepEqual(sim.state.broken, ['bin@0.00,90.00'])
  const old = JSON.parse(save)
  delete old.state.shots
  delete old.state.wear
  delete old.state.broken
  sim.load(JSON.stringify(old))
  assert.deepEqual([sim.state.shots, sim.state.wear, sim.state.broken], [[], {}, []])
})

test('a blast, a melee swing or a vehicle at speed breaks a fixture', async () => {
  const { sim, s, p, fire } = await setup('Pipe bomb')
  sim['placeProps']([bench(88), bench(40), bin(98.6)])
  fire(0, -Math.atan(eye / 12))
  assert.deepEqual(s.broken, ['bench@0.00,88.00'])
  p.gear = [{ name: 'Crowbar', ammo: 90, reserve: 0 }]
  fire(0, -0.6)
  assert.deepEqual(s.broken, ['bench@0.00,88.00', 'bin@0.00,98.60'])
  // Run the second bench down in a sedan.
  const car = { ...p, id: 'car', name: 'Sedan', driver: 'one', speed: 0, hp: 100, inside: '', roof: '' }
  s.vehicles = [car]
  p.vehicle = 'car'
  Object.assign(car, { x: 0, z: 60, yaw: 0 })
  for (let i = 0; i < 240 && car.z > 30; i++) sim.step({ one: { forward: 1 } })
  assert.ok(s.broken.includes('bench@0.00,40.00'))
  assert.ok(car.hp > 90 && car.z < 37)
})
