import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import districts from '../src/data/districts.json'
import { isRun } from '../src/friends/protocol'
import { beginAt, Deal, easeIn, joinStart, sceneOf, setupOf, splitStart, usualHour } from '../src/opening'
import { officer } from '../src/posts'
import { look } from '../src/scavenge'
import { createSim, starts, type Simulation } from '../src/sim'
import type { World } from '../src/world'

const world = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World
const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z)

test('the deal travels inside the start word and comes out the same', () => {
  for (const { id } of starts) {
    assert.deepEqual(splitStart(id), { start: id })
    for (const deal of [0, 1, 12778, 2 ** 32 - 1]) {
      const word = joinStart(id, deal)
      assert.deepEqual(splitStart(word), { start: id, deal })
      // The relay lets only short plain words through.
      assert.ok(isRun({ id: 'run', owner: 'p1', setup: { start: word, horde: 'apocalypse' } }), word)
    }
  }
  assert.equal(joinStart('congress'), 'congress')
})

test('finds change places between districts, and the district you start in keeps its own', () => {
  const rows = districts.sectors as (string | number)[][],
    all = (r: (string | number)[][], k: number) => r.map((a) => a[k]).sort()
  const seen = new Set<string>()
  for (let deal = 1; deal <= 20; deal++) {
    const dealt = new Deal(deal * 7919, 19).finds(rows, { x: -163, z: 466 })
    for (const k of [4, 5, 6]) assert.deepEqual(all(dealt, k), all(rows, k))
    assert.deepEqual(dealt[9], rows[9])
    assert.deepEqual(
      dealt.map((r) => r.slice(0, 4)),
      rows.map((r) => r.slice(0, 4))
    )
    seen.add(JSON.stringify(dealt))
  }
  assert.equal(seen.size, 20)
})

test('the opening crowd is as many as ever, however it stands', () => {
  const scenes = new Set<string>()
  for (let deal = 1; deal <= 60; deal++) {
    const d = new Deal(deal, 19),
      crowd = d.greet(108, 19)
    scenes.add(d.scene)
    assert.equal(crowd.length, 108, d.scene)
    // A peak in the first minute is worth keeping: most of them are ahead and in reach.
    assert.ok(crowd.filter((a) => a.ahead > 0).length >= 60, d.scene)
    // Whoever stands close has its mind on something else.
    const at = d.stand()
    for (const a of crowd) assert.ok(Math.hypot(a.ahead - at.ahead, a.right - at.right) >= (d.scene === 'alone' ? 6.5 : a.to ? 7 : a.herd ? 10 : a.as ? 8 : 25), `${d.scene}: ${a.ahead} ${a.right}`)
    // Starts made for their room before the first contact keep it.
    const far = new Deal(deal, 60)
    assert.ok(far.greet(108, 60).every((a) => Math.hypot(a.ahead, a.right) >= 59), far.scene)
  }
  assert.deepEqual([...scenes].sort(), ['alarm', 'alone', 'backs', 'feeding', 'fire', 'passing'])
})

test('districts are crowded unevenly but hold the same number in all', () => {
  const d = new Deal(4242, 19),
    shares = Array.from({ length: 21 }, (_, i) => d.crowd(i, 21))
  assert.ok(Math.abs(shares.reduce((a, b) => a + b) - 21) < 1e-9)
  assert.ok(Math.max(...shares) / Math.min(...shares) > 1.8)
})

const layout = (s: Simulation['state']) => JSON.stringify([s.pickups.map((a) => [a.name, a.x, a.z]), s.zombies.map((m) => [m.kind, m.x, m.z, m.inside])])
test('a run without a deal is the city it always was, and one with a deal is its own', { timeout: 600000 }, async () => {
  const plain = await createSim(world, ['p'])
  assert.equal(plain.state.pace, undefined)
  assert.equal(plain.state.deal, undefined)
  assert.equal(plain.state.setup?.start, 'congress')
  const one = await createSim(world, ['p'], 'runner', { start: joinStart('congress', 99), horde: 'heavy' })
  assert.equal(one.state.setup?.start, 'congress')
  assert.deepEqual(setupOf(one.state), { start: joinStart('congress', 99), horde: 'heavy' })
  // A friend builds the same from the same word.
  const friend = await createSim(world, ['q'], 'runner', setupOf(one.state))
  assert.equal(layout(friend.state), layout(one.state))
  assert.notEqual(layout(one.state), layout(plain.state))
  // About as many of them, all where a body can stand, and none on top of you.
  const p = one.state.players.p
  assert.ok(Math.abs(one.state.zombies.length / plain.state.zombies.length - 1) < 0.12, `${one.state.zombies.length} for ${plain.state.zombies.length}`)
  for (const m of one.state.zombies) {
    if (m.inside || m.roof || m.kind === 'drowned') continue
    assert.ok(!one.blocked(m.x, m.z, 0.3), `${m.id} ${m.kind} in a wall`)
    assert.ok(near(m, p) > (m.act === 'heed' ? 6.5 : 10), m.id)
  }
  assert.deepEqual(one.state.pickups.map((a) => a.name).sort(), plain.state.pickups.map((a) => a.name).sort())
})

test('a wreck burning as a run opens kills nobody, however long they stand about it', { timeout: 900000 }, async () => {
  for (const start of ['shores', 'longcenter', 'congress']) {
    let deal = 1
    while (sceneOf(joinStart(start, deal)) !== 'fire') deal++
    for (const word of start === 'longcenter' ? ['longcenter-1jpdhx9', joinStart(start, deal)] : [joinStart(start, deal)]) {
      const sim = await createSim(world, ['p'], 'runner', { start: word, horde: 'heavy' }),
        s = sim.state,
        [fire] = s.fires!
      beginAt(s, usualHour)
      for (const m of s.zombies) if (m.hp > 0 && !m.inside) assert.ok(near(m, fire) > fire.r, `${word}: ${near(m, fire)} m from the fire`)
      const living = s.zombies.filter((m) => m.hp > 0).length
      for (let i = 0; i < 60 * 125; i++) sim.step({ p: {} })
      assert.equal(s.zombies.filter((m) => m.hp > 0).length, living, word)
      // It burns whoever steps into it all the same.
      const { p } = s.players
      if (p.hp <= 0) continue
      Object.assign(p, { x: fire.x, z: fire.z, y: fire.y, roof: '', inside: '', hp: 100 })
      for (let i = 0; i < 30; i++) sim.step({ p: {} })
      assert.ok(p.hp < 100)
    }
  }
})

test('on a very first run whoever walks and then runs straight ahead is left alone for half a minute', { timeout: 900000 }, async () => {
  for (const [scene, deal] of Object.entries(openings)) {
    const sim = await createSim(world, ['p'], 'runner', { start: joinStart('congress', deal), horde: 'outbreak' }),
      s = sim.state,
      p = s.players.p,
      was = { ...p }
    beginAt(s, usualHour)
    easeIn(sim)
    // Still where they can see what is going on.
    assert.ok(!sim.blocked(p.x, p.z, 0.4) && near(p, was) < 20 && sim.visible({ x: p.x, y: p.y + 1.6, z: p.z }, { x: was.x, y: was.y + 1.6, z: was.z }), scene)
    const { yaw } = p
    for (let i = 0; i < 60 * 28; i++) {
      const t = i / 60,
        run = t > 7 && t < 8.7
      sim.step({ p: { yaw, ...((t > 2.5 && t < 4) || run ? { forward: 1 } : {}), ...(run ? { sprint: true } : {}) } })
    }
    assert.equal(p.hp, 100, scene)
  }
})

// One deal for each of the scenes, and what stands in the road in it.
const openings = { backs: 14, passing: 4, feeding: 13, fire: 2, alone: 10, alarm: 3 }
test('every opening leaves whoever stands and looks at it alone', { timeout: 900000 }, async () => {
  for (const [scene, deal] of Object.entries(openings)) {
    assert.equal(sceneOf(joinStart('congress', deal)), scene)
    const sim = await createSim(world, ['p'], 'runner', { start: joinStart('congress', deal), horde: 'outbreak' }),
      s = sim.state,
      p = s.players.p,
      about = () => s.zombies.filter((m) => m.hp > 0 && !m.inside && near(m, p) < 48)
    beginAt(s, usualHour)
    // It is all there at once, near enough to be seen for what it is.
    const them = about().filter((m) => scene === 'passing' || m.act === 'heed'),
      least = Math.min(...them.map((m) => near(m, p)))
    if (scene === 'alone') assert.equal(about().length, 1)
    else assert.ok(them.length >= (scene === 'feeding' ? 9 : 24), `${scene}: ${them.length}`)
    assert.ok(least > (scene === 'alone' ? 6 : 6.9) && least < 17, `${scene}: ${least}`)
    const car = s.vehicles.filter((v) => near(v, p) < 24 && v.name !== 'Police cruiser')[0]
    if (scene === 'feeding') assert.ok(s.vehicles.some((v) => v.name === 'Police cruiser' && v.lights && v.hp > 0 && near(v, p) < 20))
    if (scene === 'fire') assert.ok(car && !car.hp && near(car, s.fires![0]) < 0.1)
    if (scene === 'alarm') assert.ok(car?.alarmed && s.lures?.length === 1)
    // Nobody stands in front of what it is about.
    if (scene === 'fire' || scene === 'alarm')
      for (const m of them) {
        const d = near(car, p),
          along = ((m.x - p.x) * (car.x - p.x) + (m.z - p.z) * (car.z - p.z)) / d,
          side = ((m.x - p.x) * (car.z - p.z) - (m.z - p.z) * (car.x - p.x)) / d
        if (near(m, car) > 3) assert.ok(along > d - 1 || Math.abs(side) > 0.8, `${scene}: ${m.id} stands in the way`)
      }
    // And nobody beside somebody in the same clothes, but for the police.
    const cast = s.zombies.filter((m) => !m.inside && near(m, p) < 48 && (scene === 'passing' || m.act === 'heed' || m.meal || m.hp <= 0))
    for (const m of cast) for (const o of cast) if (m.id < o.id && look(m) === look(o) && look(m) !== officer) assert.ok(near(m, o) > 3, `${scene}: ${m.id} and ${o.id} wear the same, ${look(m)}`)
    if (scene === 'feeding') assert.equal(cast.filter((m) => m.hp <= 0 && look(m) === officer).length, 1)
    let blows = 0
    for (let i = 0; i < 60 * (scene === 'passing' ? 28 : 20); i++) blows += sim.step({ p: {} }).filter((e) => e.type === 'blow' && e.name === 'car').length
    assert.ok(scene === 'alarm' ? blows > 15 && car.hp === 100 : !blows, `${scene}: ${blows} blows on a car`)
    assert.equal(p.hp, 100, scene)
    assert.equal(s.zombies.filter((m) => m.hp > 0 && m.burn).length, 0, scene)
    // They stood quite still, or went by.
    if (scene === 'passing') assert.ok(them.filter((m) => near(m, p) > 30).length > them.length * 0.7)
    else assert.ok(them.filter((m) => m.act === 'heed').length > them.length * 0.9, `${scene}: ${them.map((m) => m.act)}`)
    // One shot, and all of them know.
    if (scene === 'passing') continue
    for (let i = 0; i < 60; i++) sim.step({ p: { fire: i < 5 } })
    assert.ok(them.filter((m) => m.alert).length > them.length * 0.8, scene)
  }
})

