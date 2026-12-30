import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { createSim } from '../src/sim'
import { byRaised, creekStreet, creekStreetBarrier, creekStreets, hangs, keepOn, overCreek, walksBeside } from '../src/creekStreets'
import { creekSoil } from '../src/creekStreetBridges'
import { creekWays } from '../src/creekWay'
import { shoalBarrier } from '../src/shoalSpans'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const bridges = creekStreets.filter((c) => c.bridged)
const id = (c: (typeof creekStreets)[number], ...more: unknown[]) => [c.name, c.row.road, ...more].join(' ')

test('Every street crosses its creek without dropping into it', () => {
  assert.equal(bridges.length, 31)
  for (const c of bridges)
    for (const d of [-c.kerb / 2, c.kerb / 2]) {
      let last = city.ground(...c.at(c.from - 6, d), 60)
      for (let s = c.from - 6; s <= c.to + 6; s += 0.5) {
        const y = city.ground(...c.at(s, d), last)
        assert.ok(Math.abs(y - last) < 0.45, id(c, 's', s, 'd', d, 'from', last, 'to', y))
        last = y
      }
    }
})
test('No street sags at its sides, and each lies on its lanes', () => {
  for (const c of bridges)
    for (let s = c.start(0); s <= c.stop(0); s += 1)
      for (const d of [c.left + 0.2, c.right - 0.2]) {
        const lean = Math.abs(c.height(s, d) - c.height(s, 0)) / Math.abs(d)
        // The last metres come down to the ground there.
        if (s > c.from + 8 && s < c.to - 8) assert.ok(lean < 0.065, id(c, s.toFixed(1), d, lean.toFixed(3)))
      }
  // What would hang over the wall is drawn in, and nothing else moves.
  const c = bridges.find((b) => b.name === 'E 3RD ST')!
  assert.ok(Math.abs(c.across(...keepOn(...c.at(0, c.right + 1))) - c.right + 0.3) < 0.01)
  assert.deepEqual(keepOn(...c.at(0, 2)), c.at(0, 2))
  assert.deepEqual(keepOn(...c.at(0, c.right + 6)), c.at(0, c.right + 6))
})
test('The records still name the streets they were fitted to', () => {
  for (const c of bridges) assert.equal(world.roads[c.row.road].name, c.name)
})
test('Rails stand over the water and the abutments below', () => {
  for (const c of bridges) {
    for (const [side, d] of [c.left + 0.15, c.right - 0.15].entries()) {
      if (!c.rails[side]) continue
      for (let s = c.start(d) + 1; s < c.stop(d) - 1; s++) assert.ok(creekStreetBarrier(...c.at(s, d), c.height(s, d), 0.32), id(c, s, d))
    }
    // The lanes stay open from end to end.
    for (let s = c.from; s < c.to; s++) assert.ok(!creekStreetBarrier(...c.at(s, 0), c.height(s, 0), 0.32), id(c, 'lane', s))
    const s = (c.start(0) + c.stop(0)) / 2,
      bed = c.height(s, 0) - c.clear
    if (c.passable) {
      assert.equal(creekStreet(...c.at(s, 0), bed), undefined, id(c))
      assert.ok(!creekStreetBarrier(...c.at(s, 0), bed, 0.32), id(c, 'under'))
    } else assert.ok(creekStreet(...c.at(s, 0), bed)! > bed)
  }
})
test('No soil comes up through the asphalt', () => {
  for (const c of bridges)
    for (let s = c.from + 1; s < c.to; s += 2) {
      const [x, z] = c.at(s, 0)
      assert.ok(creekSoil(x, z, 99) <= c.height(s, 0) - 0.3)
    }
})
test('Paving, walks, trees and lamps keep off the bridges', () => {
  const c = bridges.find((b) => b.name === 'E 8TH ST')!,
    s = (c.start(0) + c.stop(0)) / 2
  assert.ok(hangs([c.at(s, c.right - 1), c.at(s, c.right + 1), c.at(s + 1, c.right + 1)]))
  assert.ok(!hangs([c.at(s, c.right + 3), c.at(s, c.right + 5), c.at(s + 1, c.right + 5)]))
  assert.ok(overCreek(...c.at(s, c.right + 1), 2) && !overCreek(...c.at(c.from + 1, 0), 2))
  // A tree stands neither on the raised street nor does a kerb run down beside it.
  assert.ok(byRaised(...c.at(s, c.right - 1)) && !byRaised(...c.at(s, c.right + 2)) && byRaised(...c.at(s, c.right + 2), 4))
  // A walk along the bridge loses that stretch; the creek trail under it stays whole.
  const along = { p: [c.at(c.from - 30, c.right - 1), c.at(c.to + 30, c.right - 1)], w: 1.5 }
  const parts = walksBeside(along as never)
  assert.equal(parts.length, 2)
  const trail = { p: [c.at(s, -30), c.at(s, 30)], w: 2 }
  assert.deepEqual(walksBeside(trail as never), [trail])
})

test('A walker crosses on foot, and wades through below', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  sim.state.zombies = []
  sim.state.infiltration = false
  sim.state.vehicles = []
  const p = sim.state.players.p
  let crossed = 0
  for (const c of bridges) {
    const [x, z] = c.at(c.from + 1, 0),
      [X, Z] = c.at(c.to - 1, 0)
    // Two of them lie past the edge of play, and the viaduct's far end does.
    if (sim.blocked(x, z, 0.4) || sim.blocked(X, Z, 0.4)) continue
    crossed++
    Object.assign(p, { x, z, y: c.height(c.from + 1, 0), hp: 100 })
    let least = Infinity
    for (let i = 0; i < 1600 && Math.hypot(p.x - X, p.z - Z) > 1; i++) {
      sim.step({ p: { forward: 1, sprint: true, yaw: Math.atan2(X - p.x, p.z - Z) } })
      least = Math.min(least, p.y - c.height(c.along(p.x, p.z), c.across(p.x, p.z)))
    }
    assert.ok(Math.hypot(p.x - X, p.z - Z) < 2, id(c, 'stopped at', c.along(p.x, p.z).toFixed(1)))
    assert.ok(least > -0.6, id(c, 'fell', least))
  }
  assert.equal(crossed, 28)
})
test('The infected get round to somebody on a bridge or beyond it', () => {
  const failed: string[] = [],
    way = creekWays(city.ground)
  // Each field is laid out over the first few dozen askings.
  for (const c of bridges)
    for (let i = 0; i < 60; i++) {
      const [x, z] = c.at((c.start(0) + c.stop(0)) / 2, 0)
      way({ x, z, y: c.height(0, 0) }, { x: x + 1, z, y: c.height(0, 0) })
    }
  for (const c of bridges) {
    const s = (c.start(0) + c.stop(0)) / 2
    for (const side of [-1, 1]) {
      const d = side < 0 ? c.left - 3 : c.right + 3
      for (const [S, D] of [[s, 0], [s, side < 0 ? c.right + 3 : c.left - 3], [c.from - 12, -d], [c.to + 12, d]]) {
        const spot = (a: number, b: number, up = false) => {
          const [x, z] = c.at(a, b)
          return { x, z, y: up ? c.height(a, b) : city.ground(x, z, 0) }
        }
        const m = spot(s, d),
          t = spot(S, D, D === 0)
        let there = false
        for (let i = 0; i < 3000 && !there; i++) {
          there = Math.hypot(m.x - t.x, m.z - t.z) < 1.2 && Math.abs(m.y - t.y) < 1.6
          const [X, Z] = way(m, t) ?? [t.x, t.z],
            l = Math.hypot(X - m.x, Z - m.z) || 1,
            x = m.x + ((X - m.x) / l) * 0.15,
            z = m.z + ((Z - m.z) / l) * 0.15
          if (creekStreetBarrier(x, z, m.y, 0.32)) {
            failed.push(id(c, 'stuck at', c.along(m.x, m.z).toFixed(1), c.across(m.x, m.z).toFixed(1), 'bound for', S.toFixed(1), D.toFixed(1)))
            break
          }
          Object.assign(m, { x, z, y: city.ground(x, z, m.y) })
        }
        if (!there) failed.push(id(c, 'never came from', d, 'to', D, 'now', c.along(m.x, m.z).toFixed(1), c.across(m.x, m.z).toFixed(1)))
      }
    }
  }
  assert.deepEqual(failed, [])
})
test('A car an earlier save left in the creek bed stands on the bridge', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    c = bridges.find((b) => b.name === 'E 8TH ST')!,
    v = sim.state.vehicles.find((a) => !a.wing && !a.air && !a.bag)!,
    [x, z] = c.at(8, 2)
  Object.assign(v, { x, z, y: 10 })
  const later = await createSim(world, ['p'], 'runner'),
    saved = JSON.parse(sim.save())
  delete saved.bedRevision
  later.load(JSON.stringify(saved))
  assert.ok(Math.abs(later.state.vehicles.find((a) => a.id === v.id)!.y - c.height(8, 2)) < 0.05)
})

test('Whoever comes down close beside a wall gets away from it again, and not through it', async () => {
  const sim = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['p']),
    s = sim.state,
    p = s.players.p
  Object.assign(s, { zombies: [], vehicles: [], infiltration: false })
  // At the foot of a bank and of a bridge's abutment, nearer to the wall than a walker can come.
  for (const [x, y, z] of [[-1169.18, 5.54, 561.42], [128.7, 12.21, 1097.35]]) {
    assert.ok(shoalBarrier(x, z, y, 0.32), 'beside a wall')
    let far = 0
    for (let k = 0; k < 16; k++) {
      Object.assign(p, { x, y, z, vy: 0, inside: '', roof: '', hp: 100 })
      for (let i = 0; i < 60; i++) {
        const was = p.y
        sim.step({ p: { yaw: (k * Math.PI) / 8, pitch: 0, forward: 1, sprint: true } })
        assert.ok(Math.abs(p.y - was) < 0.35, `up the wall at ${p.x.toFixed(1)}, ${p.z.toFixed(1)}`)
      }
      far = Math.max(far, Math.hypot(p.x - x, p.z - z))
    }
    assert.ok(far > 4, `${far.toFixed(1)} m from ${x}, ${z}`)
  }
})
