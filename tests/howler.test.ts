import { strict as assert } from 'node:assert'
import test from 'node:test'
import { howlerMind, howlerMoves, howlerTune } from '../src/creatures/howlerMind'
import { howlerClips, howlerGait } from '../src/creatures/howlerMoves'
import { blank, sample } from '../src/creatures/limbs'
import { createSim, type Command, type Zombie } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
async function setup() {
  const sim = await createSim(field, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  const p = s.players.one
  Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0 })
  const heard: string[] = []
  const run = (n: number, c: Command = {}) => {
    for (let i = 0; i < n; i++) for (const e of sim.step({ one: c })) if (e.type === 'beast' || e.type === 'howl') heard.push(e.type === 'howl' ? 'howl' : e.name)
  }
  const add = (x: number, z: number, kind: Zombie['kind'] = 'howler') => sim.spawn({ x, y: 4, z }, '', kind)
  return { sim, s, p, heard, run, add }
}
const doing = (m: Zombie) => howlerMoves[m.beast!.move].name

test('every timed Howler move has a clip of its own length', () => {
  const pose = blank()
  for (const m of howlerMoves) {
    if (m.name === 'walk' || m.name === 'run') continue
    const clip = howlerClips[m.name as keyof typeof howlerClips]
    assert.ok(clip, m.name)
    if (m.time) assert.ok(Math.abs(clip.length - m.time) < 0.02, `${m.name}: ${clip.length} for ${m.time}`)
    for (let t = 0; t <= clip.length; t += 0.05) assert.ok(sample(clip, t, pose).every(Number.isFinite), m.name)
  }
  for (let i = 0; i < 40; i++) assert.ok(howlerGait(i / 40, 1, 0, pose).every(Number.isFinite))
})

test('it fills before it calls, and its crowd turns to it for the breath', async () => {
  const { s, p, heard, run, add } = await setup()
  const m = add(0, 74)
  const near = add(10, 66, 'shambler')
  run(30)
  assert.equal(doing(m), 'swell')
  assert.ok(Math.hypot(near.tx - m.x, near.tz - m.z) < 3, 'listening')
  assert.ok(!heard.includes('howl'))
  run(75)
  assert.deepEqual(heard.filter((n) => n === 'howl'), ['howl'])
  assert.ok(Math.hypot(near.tx - p.x, near.tz - p.z) < 8, 'and then at you')
  assert.ok(s.zombies.length === 2)
})

test('a full lung shot stops the call, and the crowd loses its place', async () => {
  const { sim, p, heard, run, add } = await setup()
  const m = add(0, 74)
  const near = add(8, 60, 'shambler')
  run(70)
  assert.equal(doing(m), 'swell')
  const blow = (damage: number, part: string) => sim.arena && howlerMind.struck!(sim.arena, m, { damage, part, by: p })
  blow(45, 'left lung')
  assert.equal(doing(m), 'swell')
  blow(45, 'left lung')
  assert.equal(doing(m), 'burst')
  assert.equal(m.beast!.wounds[2], 1)
  assert.ok(near.hit > 0.8 && near.alert === 0, 'silenced')
  run(100)
  assert.ok(!heard.includes('howl'))
  // The second lung, and it can never call again: it comes for you instead.
  m.beast!.wounds[3] = 1
  const far = Math.hypot(m.x - p.x, m.z - p.z)
  run(60 * 5)
  assert.ok(!heard.includes('howl'))
  assert.ok(Math.hypot(m.x - p.x, m.z - p.z) < far - 5, 'coming')
})

test('its close shriek throws you back and hurts nothing; cornered, it fights', async () => {
  const { p, heard, run, add } = await setup()
  const m = add(0, 93.5)
  m.beast = undefined
  for (let i = 0; i < 60 * 10 && !heard.includes('howler-shriek'); i++) {
    // Kept close, and between calls.
    if (m.beast) (m.beast as NonNullable<Zombie['beast']>).mind.rest = 5
    Object.assign(p, { x: m.x, z: m.z + 5.8, hp: 100 })
    run(1)
  }
  assert.ok(heard.includes('howler-shriek'))
  assert.equal(p.hp, 100)
  const z = p.z
  run(20)
  assert.ok(p.z > z + 0.6, 'thrown ' + (p.z - z))
  for (let i = 0; i < 60 * 8 && p.hp === 100; i++) {
    m.beast!.mind.rest = 5
    Object.assign(p, { x: m.x, z: m.z + 2 })
    run(1)
  }
  assert.ok(p.hp < 100 && p.hp >= 100 - howlerTune.lash.hit - howlerTune.clutch.hit)
})

test('having thrown you out of its reach it runs, and does not lash at the air', async () => {
  for (const d of [2, 2.5, 3]) {
    const { sim, p } = await setup()
    const m = sim.spawn({ x: 0, y: 4, z: 100 - d }, '', 'howler')
    let was = '', shrieked = false
    for (let i = 0; i < 60 * 12; i++) {
      p.hp = 100
      sim.step({ one: { yaw: Math.atan2(m.x - p.x, p.z - m.z) } })
      const now = doing(m), away = Math.hypot(p.x - m.x, p.z - m.z)
      if (now === 'shriek') shrieked = true
      if (now !== was && (now === 'lash' || now === 'clutch')) assert.ok(away < howlerTune.lash.reach, `from ${d} m it swung at ${away.toFixed(2)} m`)
      was = now
    }
    assert.ok(shrieked, `no shriek from ${d} m`)
  }
})

test('losing you, it sends them where you were; and it keeps its distance', async () => {
  const { p, run, add } = await setup()
  const m = add(0, 74),
    other = add(20, 60, 'shambler')
  const calls = new Set<string>()
  // Seen on the street, then gone behind the hall.
  run(60 * 6)
  const was = { x: p.x, z: p.z }
  Object.assign(p, { x: -75, z: 0 })
  m.beast!.mind.rest = 3
  for (let i = 0; i < 60 * 12 && !calls.has('send'); i++) {
    run(1)
    calls.add(doing(m))
  }
  assert.ok(calls.has('send'), [...calls].join())
  assert.ok(Math.hypot(other.tx - was.x, other.tz - was.z) < 9, `${other.tx} ${other.tz} ${other.alert} ${other.drawn} from ${other.x} ${other.z}`)
  Object.assign(p, { x: m.x, z: m.z + 12, hp: 100 })
  m.beast!.mind.rest = 30
  m.beast!.mind.hoarse = 30
  for (let i = 0; i < 60 * 5; i++) {
    p.hp = 100
    run(1)
  }
  assert.ok(Math.hypot(m.x - p.x, m.z - p.z) > 15, 'backed off')
})
