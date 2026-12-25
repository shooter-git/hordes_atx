import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { City, within } from '../src/city'
import { bedCut, inBed } from '../src/creekBeds'
import { Batch } from '../src/mesh'
import { createSim } from '../src/sim'
import { playing } from '../src/sports'
import { lobby, onPlay, pairs, sportPosts, sports, standPlan } from '../src/sportsPlan'
import { uptownPlates } from '../src/uptownPlan'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const cells = () => {
  const out = new Set<string>()
  const put = (x: number, z: number) => out.add([Math.floor(x / 240), Math.floor(z / 240)].join())
  for (const [, x, z] of [...sports.rects, ...sports.poles]) put(x, z)
  for (const [, ...q] of sports.areas) for (const p of pairs(q)) put(...p)
  for (const [, , ...q] of sports.strips) for (const p of pairs(q)) put(...p)
  for (const [, ...q] of sports.fences) for (const p of pairs(q)) put(...p)
  for (const [x, z] of [...sports.diamonds, ...sports.benches, sports.board, ...pairs(sports.pins)]) put(x, z)
  put(1030, -858)
  return [...out].map((k) => k.split(',').map(Number) as Point)
}

test('pitches are as large as the rules have them', () => {
  const size = (kind: string) => sports.rects.filter((r) => r[0] === kind).map((r) => [r[3] * 2, r[4] * 2])
  for (const [l, w] of size('tennis')) assert.ok(Math.abs(l - 23.8) < 1.6 && Math.abs(w - 11) < 1.2, `${l} ${w}`)
  assert.equal(size('tennis').length, 8)
  const [field] = size('football')
  assert.ok(field[0] > 109.7 && field[0] < 113 && field[1] > 48.7 && field[1] < 51, field.join())
})

test('everything draws near and far without broken numbers, and stays light', () => {
  let near = 0,
    far = 0,
    most = 0
  for (const [i, j] of cells())
    for (const close of [true, false]) {
      const g = new Batch()
      playing(i * 240 + 1, j * 240 + 1, g, city.ground, close, city.ground)
      assert.ok(g.pos.every(Number.isFinite) && g.idx.every((k) => k < g.pos.length / 3), [i, j].join())
      const n = g.idx.length / 3
      if (close) {
        near += n
        most = Math.max(most, n)
      } else far += n
    }
  assert.ok(near > 20_000 && near < 160_000 && most < 45_000 && far < 30_000, [near, most, far].join())
})

test('turf and courts lie on the ground, not under it', () => {
  for (const [i, j] of cells()) {
    const g = new Batch()
    playing(i * 240 + 1, j * 240 + 1, g, city.ground, true, city.ground)
    for (let k = 0; k < g.idx.length; k += 3) {
      const [a, b, c] = [0, 1, 2].map((n) => g.idx[k + n] * 3),
        x = (g.pos[a] + g.pos[b] + g.pos[c]) / 3,
        y = (g.pos[a + 1] + g.pos[b + 1] + g.pos[c + 1]) / 3,
        z = (g.pos[a + 2] + g.pos[b + 2] + g.pos[c + 2]) / 3
      const flat = [a, b, c].every((v) => {
        const lift = g.pos[v + 1] - city.ground(g.pos[v], g.pos[v + 2])
        return lift > 0.06 && lift < 0.13
      })
      // The ground is bent between its posts, but drawn in triangles as these are.
      if (flat) assert.ok(y > city.ground(x, z) - 0.2, [x, y - city.ground(x, z), z].join())
    }
  }
})

test('one stands on the rows of a stand that are drawn', () => {
  for (const b of sports.stands) {
    const s = standPlan(b.id),
      [c, d] = [Math.cos(s.turn), Math.sin(s.turn)]
    assert.equal(uptownPlates(b).length, s.rows + (b.id === 'now-1301' ? 1 : 0))
    for (const u of [-0.8, 0.1, 0.45].map((t) => t * s.half))
      for (let k = 0; k < s.rows; k++) {
        const v = ((k + 0.5) * s.top) / s.rows
        if (u > s.hi(v) - 0.5 || u < s.lo(v) + 0.5 || (b.id === 'now-1301' && Math.abs(u) < 7 && v > 14)) continue
        const y = city.roofTop(s.x + u * c - v * d, s.z + u * d + v * c, 600)?.y
        assert.ok(y !== undefined && Math.abs(y - s.rise((k + 1) * s.top / s.rows)) < 0.03, [b.id, u, v, y].join())
      }
  }
})

test('the lower seats of Myers Stadium are a slope that can be walked', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  const p = pairs(sports.bank.slice(1)),
    [a, b] = [0, 4].map((k): Point => [(p[k][0] + p[k + 1][0]) / 2, (p[k][1] + p[k + 1][1]) / 2])
  let last = sim.ground(...a)
  assert.ok(Math.abs(last - 45.2) < 0.2, String(last))
  for (let t = 0; t <= 1; t += 0.05) {
    const [x, z] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    assert.ok(!sim.blocked(x, z, 0.35), [x, z].join())
    const y = sim.ground(x, z)
    assert.ok(y >= last - 0.1 && y - last < 0.7, [x, y, last, z].join())
    last = y
  }
  assert.ok(Math.abs(last - 50.8) < 0.6, String(last))
  // The track is level all the way round.
  const [, x, z, , , turn] = sports.rects.find((r) => r[0] === 'goals')!
  for (let k = 0; k < 40; k++) {
    const t = (k * Math.PI) / 20,
      u = Math.sign(Math.cos(t)) * 42.2 + 41 * Math.cos(t),
      v = 41 * Math.sin(t),
      y = sim.ground(x + u * Math.cos(turn) - v * Math.sin(turn), z + u * Math.sin(turn) + v * Math.cos(turn))
    assert.ok(Math.abs(y - 45.2) < 0.25, [k, y].join())
  }
})

test('whoever was saved in the garage lobby moves along with it', async () => {
  const sim = await createSim(world, ['p'], 'runner'),
    old = JSON.parse(sim.save())
  old.roofRevision = 1
  Object.assign(old.state.players.p, { x: 871.61, y: 42.61, z: -887.91, inside: lobby.id, roof: '' })
  sim.load(JSON.stringify(old))
  const room = sim.access.find((r) => r.id === lobby.id)!,
    { p } = sim.state.players
  assert.ok(p.inside === lobby.id && Math.hypot(p.x - room.x, p.y - room.y, p.z - room.z) < 0.05, [p.x, p.y, p.z].join())
})

test('the skate park has its bowl, and nothing grows or stands in the way', async () => {
  const sim = await createSim(world, ['p'], 'runner')
  let low = Infinity,
    high = -Infinity
  for (let x = -890; x < -855; x += 2.5)
    for (let z = -260; z < -235; z += 2.5)
      if (inBed(x, z)) {
        low = Math.min(low, bedCut(x, z))
        high = Math.max(high, bedCut(x, z))
      }
  assert.ok(low < -1 && high > 0.4, [low, high].join())
  assert.ok(onPlay(-965, -441) && onPlay(956, -875) && !onPlay(-965, -520))
  // No mast stands in a wall, and the middle of every pitch is free but for its net.
  const posts = sportPosts()
  for (const q of posts) if (within(q.x, q.z, city.boundary)) assert.ok(q.r > 0 && !city.blocked(q.x, q.z, 0.1), [q.x, q.z].join())
  for (const [kind, x, z, l, , turn] of sports.rects) {
    const [a, b] = [x + (l / 2) * Math.cos(turn), z + (l / 2) * Math.sin(turn)]
    assert.ok((!within(a, b, city.boundary) || !sim.blocked(a, b, 0.5)) && !posts.some((q) => Math.hypot(q.x - a, q.z - b) < q.r + 0.5), [kind, a, b].join())
  }
})
