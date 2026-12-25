// Nothing a special infected does to anybody on foot may come unannounced: each
// blow is heard drawing back, long enough before it lands to do something about
// it, and is heard going by when it misses.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import bank from '../src/data/sfx.json'
import { begin, makeBeast } from '../src/creatures/beast'
import { cues } from '../src/creatures/cues'
import { lake } from '../src/creatures/drownedMind'
import { howlerTiming } from '../src/creatures/howlerTiming'
import { minds } from '../src/creatures/minds'
import { spireTiming } from '../src/creatures/spireTiming'
import { parkingKey } from '../src/parkingPlan'
import { parkingPoint, parkingSites } from '../src/parkingSites'
import { createSim, lobbyY, type Kind, type Player, type Sfx, type Zombie } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -12], [-40, -12], [-40, 12], [-60, 12]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [0.6, 0.6, 0.6, 0.6] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const moveOf = (m: Zombie) => minds[m.kind]!.moves[m.beast!.move].name

type Stage = { step: () => Sfx[]; p: Player; m: Zombie; spot: () => void }
async function stage(kind: Kind, where: 'street' | 'deck' | 'gate' | 'room' | 'lake', mass = 0, away = 4): Promise<Stage> {
  const garage = where === 'deck' || where === 'gate'
  const sim = await createSim(garage ? JSON.parse(readFileSync('public/data/world.json', 'utf8')) : field, ['p'])
  const s = sim.state,
    p = s.players.p
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10, nextWave: 1e9 })
  let at = { x: 0, y: sim.ground(0, 100), z: 100, roof: '', inside: '' },
    from = { ...at, x: away }
  if (garage) {
    const site = parkingSites.find((q) => q.levels > 2)!
    const [x, z] = where === 'deck' ? parkingPoint(site, 0, 12) : parkingPoint(site, site.gate, -14),
      [u, v] = where === 'deck' ? parkingPoint(site, 0, 12 - away) : [x + away, z]
    at = where === 'deck' ? { x, z, y: site.base + site.rise, roof: parkingKey(site), inside: '' } : { x, z, y: sim.ground(x, z), roof: '', inside: '' }
    from = { ...at, x: u, z: v }
  } else if (where === 'room') {
    const room = sim.access.find((a) => a.id === 'hall')!,
      z = room.z - room.d * 0.32
    from = { x: room.x, y: lobbyY(room, z), z, roof: '', inside: room.id }
    at = { ...from, z: z + away, y: lobbyY(room, z + away) }
  } else if (where === 'lake') {
    at = { x: -1350, y: -0.7, z: 1325, roof: '', inside: '' }
    from = { ...at, x: at.x + away, y: lake.under }
  }
  const m = Object.assign(sim.spawn(from, from.inside, kind, true), from, { alert: 60 })
  m.beast = makeBeast(m.id)
  if (kind === 'brood') m.yaw = Math.PI
  if (kind === 'gorger') Object.assign(m, { mass, hp: 640 + 165 * mass })
  const spot = () => {
    // On their feet where they were, however they were thrown.
    if (Math.hypot(p.x - at.x, p.z - at.z) > (where === 'lake' ? 0.5 : 5) && !p.held) {
      Object.assign(p, at, { vy: 0, fall: 0 })
      delete p.flung
    }
    p.hp = 100
  }
  Object.assign(p, at, { yaw: 0, pitch: 0, hp: 100 })
  return { p, m, spot, step: () => sim.step({ p: {} }) }
}

// Hits that are the rest of something already told: what it does with whoever it has hold of.
const held = new Set(['shake', 'drag', 'toss'])
for (const [kind, where, mass, seconds, least] of [
  ['gorger', 'street', 0, 40, 5],
  ['gorger', 'street', 9, 40, 8],
  ['gorger', 'street', 22, 40, 8],
  ['gorger', 'deck', 0, 40, 5],
  ['gorger', 'deck', 9, 40, 8],
  ['gorger', 'gate', 9, 40, 8],
  ['howler', 'street', 0, 30, 5],
  ['howler', 'deck', 0, 30, 5],
  ['spire', 'street', 0, 40, 5],
  ['spire', 'deck', 0, 40, 5],
  ['brood', 'room', 0, 60, 5],
  ['drowned', 'lake', 0, 60, 2],
] as [Kind, 'street' | 'deck' | 'gate' | 'room' | 'lake', number, number, number][])
  test(`a ${kind} (${where}${mass ? ', ' + mass + ' eaten' : ''}) is heard before every blow`, async () => {
    const { p, m, step, spot } = await stage(kind, where, mass)
    step()
    // With no lungs left to call with, a Howler comes for you itself.
    if (kind === 'howler') m.beast!.wounds[2] = m.beast!.wounds[3] = 1
    let told = -1e9,
      last = '',
      hits = 0
    const quiet: string[] = []
    for (let t = 0; t < seconds * 60; t++) {
      m.alert = Math.max(m.alert, 30)
      if (kind === 'spire') m.beast!.mind.blows = 0
      if (kind === 'gorger') {
        m.beast!.mind.vomitIn = 9
        m.mass = mass
      }
      spot()
      const was = moveOf(m)
      const heard = step()
      // From the first noise it makes in the move, or in the one that led to it.
      const now = moveOf(m)
      if (now !== was) last = was
      const own = heard.filter((e) => e.type === 'beast' && e.id === m.id && (cues[e.name]?.sounds.length ?? 0) > 0)
      if (own.some((e) => /-(back|coil|sink|reach|gasp|roar|swell)$|^howler-swing$/.test(e.name))) told = t
      if (!heard.some((e) => e.type === 'hurt' && e.name === kind) || held.has(was) || p.hp >= 100) continue
      hits++
      const warned = (t - told) / 60
      if (warned < 0.4 || warned > 3.5) quiet.push(`${was} after ${last}: ${warned.toFixed(2)} s`)
    }
    assert.ok(hits >= least, `only ${hits} blows landed`)
    assert.deepEqual(quiet, [])
  })

test('a special infected that swings and misses is still heard swinging', async () => {
  for (const [kind, where, move, cue, when] of [
    ['gorger', 'street', 'sweep', 'gorger-rush', 0.72],
    ['gorger', 'street', 'grab', 'gorger-rush', 0.62],
    ['gorger', 'street', 'slam', 'gorger-slam', 1.02],
    ['gorger', 'deck', 'sweep', 'gorger-rush', 0.72],
    ['howler', 'street', 'lash', 'howler-lash', howlerTiming.lashBlow],
    ['howler', 'street', 'clutch', 'howler-clutch', howlerTiming.clutchBlow],
    ['howler', 'street', 'shriek', 'howler-shriek', howlerTiming.shriekBlow],
    ['spire', 'street', 'rake', 'spire-swing', spireTiming.rakeBlows[0]],
    ['spire', 'street', 'unfold', 'spire-dart', spireTiming.unfoldBlow[0]],
    ['spire', 'street', 'shove', 'spire-swing', spireTiming.shoveBlow[0]],
    ['brood', 'room', 'slam', 'brood-slam', 0.9],
    ['brood', 'room', 'sweep', 'brood-sweep', 1],
    ['brood', 'room', 'snatch', 'brood-snatch', 1.28],
  ] as [Kind, 'street' | 'deck' | 'room', string, string, number][]) {
    const { p, m, step } = await stage(kind, where, 9, where === 'room' ? 9 : 12)
    step()
    begin(m.beast!, minds[kind]!.moves, move, p.id, { x: p.x, y: p.y, z: p.z })
    let at = -1
    for (let t = 1; t < 100 && at < 0; t++) if (step().some((e) => e.type === 'beast' && e.name === cue)) at = t / 60
    assert.ok(at > 0 && Math.abs(at - when) < 0.25, `${kind} ${move}: ${cue} at ${at.toFixed(2)}, the blow at ${when}`)
    assert.equal(p.hp, 100, `${kind} ${move} was meant to miss`)
  }
})

test('every creature noise uses recordings that are loaded for effects', () => {
  // Beds are streamed and vehicles load their own: neither can be played as an effect.
  const beyond = /^ambience-|^motor-/
  for (const [name, cue] of Object.entries(cues)) {
    assert.ok(cue.sounds.length, name)
    for (const [key] of cue.sounds) assert.ok(key in bank && !beyond.test(key), `${name} plays ${key}`)
  }
})

test('each blow of a special infected draws back with a noise of its own', () => {
  const backs = Object.keys(cues).filter((n) => n.endsWith('-back'))
  assert.ok(backs.length >= 12)
  const made = backs.map((n) => cues[n].sounds.map(([key, , rate]) => key + rate.toFixed(1)).join())
  assert.equal(new Set(made).size, made.length)
})
