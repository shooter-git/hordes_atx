import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { anatomy } from '../src/creatures/gorger'
import { gorger, gorgerMind, gorgerMove, gorgerMoves } from '../src/creatures/gorgerMind'
import { readForms } from '../src/creatures/model'
import { Rig } from '../src/creatures/rig'
import { GorgerBody, loadGorger } from '../src/gorger'
import { createSim } from '../src/sim'

const file = readFileSync('public/models/creatures/gorger.bin')
await MeshoptDecoder.ready
const forms = readForms(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, MeshoptDecoder)

test('the Gorger’s three bodies share a skeleton, and each is drawn at three levels of detail', () => {
  assert.deepEqual([...forms.keys()], ['small', 'grown', 'huge'])
  const names = forms.get('small')!.bones.map((b) => b.name)
  let last = 0
  for (const f of forms.values()) {
    assert.deepEqual(f.bones.map((b) => b.name), names)
    assert.ok(f.height > last * 1.3, 'each stands well over the one before')
    last = f.height
    const tris = f.levels.map((g) => g.index!.count / 3)
    assert.ok(tris[0] <= 60000 && tris[1] <= 23000 && tris[2] <= 8000, tris.join(' / '))
    const weights = f.levels[0].getAttribute('skinIndex')
    for (let i = 0; i < weights.count; i += 97) assert.ok(weights.getX(i) < names.length)
  }
})

test('every move has a clip on every body, and none puts a hand or the bag through the street', () => {
  for (const f of forms.values()) {
    const { limbs, gait, sways, clips } = anatomy(f)
    for (const m of gorgerMoves) {
      assert.ok(clips.has(m.name), m.name)
      if (m.time && !clips.get(m.name)!.loop) assert.ok(Math.abs(clips.get(m.name)!.time - m.time) < 0.01, `${m.name} lasts as long as the move`)
      if (m.name.startsWith('death')) continue
      const rig = new Rig(f.bones, { limbs, gait, sways })
      for (const [name, clip] of clips) rig.add(name, clip)
      const o = new T.Group()
      rig.play(m.name)
      for (const l of limbs ?? []) if (l.name.startsWith('arm')) rig.plant(l.name, 0)
      const soft = ['crop1', 'crop2', 'crop3', 'hand_l', 'hand_r'].map((b) => rig.index(b))
      for (let i = 0; i < Math.max(2, m.time) * 60; i++) {
        rig.update(o, 1 / 60, new T.Vector3(), 0, (p) => void (p.y = 0))
        for (const b of soft) assert.ok(rig.pos[b].y > -0.05 * f.height, `${f.name} ${m.name}: ${rig.names[b]} at ${rig.pos[b].y.toFixed(2)} m, ${(i / 60).toFixed(2)} s in`)
      }
    }
  }
})

// What they spill, the marks they leave, and the lake over the Drowned.
test('a frame rehearsed behind the menu meets every shader the creatures need, and few of them', async () => {
  await loadGorger()
  const body = new GorgerBody()
  const shaders = new Set<string>()
  body.object.traverse((o) => {
    assert.ok(o.visible)
    const m = (o as T.Mesh).material as T.Material | undefined
    if (m) shaders.add(m.type + m.customProgramCacheKey())
    assert.ok(!(o as T.Light).isLight, 'a new light would remake every shader in the game')
  })
  assert.ok(shaders.size && shaders.size <= 3, [...shaders].join())
  body.dispose()
  assert.equal(body.object.parent, null)
})

// ---- The fight ------------------------------------------------------------

/** A flat street, somebody on it, and a Gorger `away` metres off that has seen them. */
async function duel(mass: number, away: number) {
  const field = { buildings: [{ id: 'hall', h: 50, p: [[-60, -10], [-40, -10], [-40, 10], [-60, 10]] }], terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] }, water: [], roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }] }
  const sim = await createSim(field as never, ['one'])
  const s = sim.state
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10, nextWave: 1e9 })
  const p = s.players.one
  Object.assign(p, { x: 300, y: 4, z: 300 + away, yaw: 0, pitch: 0 })
  const g = sim.spawn({ x: 300, y: 4, z: 300 }, '', 'gorger')
  Object.assign(g, { mass, hp: 640 + 165 * mass, yaw: Math.PI })
  sim.step({ one: {} })
  const b = g.beast!
  b.phase = 1
  /** One tick of running about it: right, sideways to it; out, away from it. What it cost. */
  const step = (right: number, out = 0) => {
    p.hp = 100
    s.zombies = s.zombies.filter((o) => o === g || o.mother === g.id)
    const yaw = Math.atan2(g.x - p.x, p.z - g.z)
    const events = sim.step({ one: { yaw, right, forward: -out, sprint: true } })
    return { cost: 100 - p.hp, events }
  }
  /** Lets it see which way they are running, then starts a move. */
  const provoke = (name: string, right: number) => {
    for (let i = 0; i < 45; i++) {
      Object.assign(b.mind, { cool: 9, chargeIn: 9, throwIn: 9, vomitIn: 9 })
      b.move = 0
      Object.assign(g, { x: 300, z: 300 })
      step(right)
    }
    Object.assign(b, { move: gorgerMoves.findIndex((m) => m.name === name), t: 0, aim: 'one' })
    b.mind.landed = 0
  }
  return { sim, s, p, g, b, step, provoke }
}

test('the Gorger charges where you are going, and a change of direction beats it', async () => {
  for (const mass of [0, 9, 20])
    for (const turns of [false, true]) {
      const { b, step, provoke } = await duel(mass, 10)
      provoke('charge-tell', 1)
      let cost = 0,
        way = 1
      for (let i = 0; i < 60 * 4; i++) {
        if (turns && gorgerMoves[b.move].name === 'charge' && b.t > 0.35) way = -1
        cost += step(way).cost
        if (gorgerMoves[b.move].name === 'skid') break
      }
      if (turns) assert.equal(cost, 0, `${mass} eaten: turned back and still hit for ${cost}`)
      else assert.ok(cost > 20, `${mass} eaten: ran on in a line and lost only ${cost}`)
    }
})

test('a charge knocks you out of its way: you are never left inside the Gorger', async () => {
  for (const mass of [0, 9, 18, 26]) {
    const { sim, s, p, g, b } = await duel(mass, 21)
    const body = gorgerMind.hull!(g).girth
    let inside = 0,
      charges = 0
    for (let i = 0; i < 60 * 25; i++) {
      p.hp = 100
      g.hp = Math.max(g.hp, 600)
      s.zombies = s.zombies.filter((o) => o === g)
      const was = gorgerMoves[b.move].name
      sim.step({ one: { yaw: Math.atan2(g.x - p.x, p.z - g.z) } })
      if (was !== 'charge' && gorgerMoves[b.move].name === 'charge') charges++
      if (!p.held && Math.hypot(g.x - p.x, g.z - p.z) < body * 0.8) inside++
    }
    assert.ok(charges, `${mass} eaten: it never charged`)
    assert.ok(inside <= 6, `${mass} eaten: ${inside} ticks inside its body`)
  }
})

test('running rings round the Gorger is no longer safe, and getting out of reach of a blow is', async () => {
  for (const mass of [0, 9, 20])
    for (const name of ['sweep', 'slam', 'grab']) {
      const run = async (leaves: boolean) => {
        const { b, step, provoke } = await duel(mass, 1.6 + mass * 0.07)
        provoke(name, 1)
        let cost = 0
        for (let i = 0; i < 70 && gorgerMove(b) === name; i++) {
          const out = leaves && b.t > 0.4
          cost += step(out ? 0 : 1, out ? 1 : 0).cost
        }
        return cost
      }
      assert.ok((await run(false)) > 5, `${mass} eaten: circled a ${name} for nothing`)
      assert.equal(await run(true), 0, `${mass} eaten: backed out of a ${name} and still hit`)
    }
})

test('every blow is heard coming, more than half a second ahead, and none kills from full health', async () => {
  const warning = /^gorger-(heave|roar|retch|rage|charge)$/
  for (const mass of [0, 9, 20, gorger.maxMass]) {
    const { s, b, step } = await duel(mass, 6)
    let heard = -99,
      move = ''
    for (let i = 0; i < 60 * 50; i++) {
      const flying = s.hurled?.length
      const { cost, events } = step(i % 1500 < 750 ? 1 : 0)
      for (const e of events) if (e.type === 'beast' && warning.test(e.name) && e.name !== 'gorger-charge') heard = i
      assert.ok(cost < 85, `${mass} eaten: one blow took ${cost}`)
      // Not the spat-up ones; a shaking was heard as the grab, a
      // body in the air as the throw.
      if (cost > 15 && !flying && events.some((e) => e.type === 'hurt' && e.name === 'gorger') && !['shake', 'toss', 'torn-loose'].includes(gorgerMove(b))) assert.ok(i - heard > 30, `${mass} eaten: ${gorgerMove(b)} after ${move} came ${(i - heard) / 60} s after its warning`)
      move = gorgerMove(b)
    }
  }
})

test('choking, the Gorger stands helpless for two seconds', async () => {
  const { b, step } = await duel(9, 6)
  Object.assign(b, { move: gorgerMoves.findIndex((m) => m.name === 'choke'), t: 0 })
  let ticks = 0
  while (gorgerMove(b) === 'choke' && ticks < 600) {
    step(0)
    ticks++
  }
  assert.ok(Math.abs(ticks / 60 - gorger.choke) < 0.1, ticks / 60 + ' s')
})
