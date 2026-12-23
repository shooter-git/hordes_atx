import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { northExterior } from '../src/northExterior'
import { northPlan } from '../src/northPlan'
import { blocks, center, curb, isSoco, socoPlates } from '../src/socoPlan'
import { area, isSouth, quietStreet, southOf, southPlates, steps } from '../src/southPlan'
import { signRect, signs } from '../src/southSigns'
import { southTrees, southernLine } from '../src/southTrees'
import { isPavilion, pavilionId } from '../src/shores'
import { duskFlight, setGridTime } from '../src/gridPower'
import { streetModel } from '../src/streetModels'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
city.addAccess()
const mine = world.buildings.filter((b) => isSouth(b.id) || isSoco(b.id))

test('every southern record belongs to one surveyed outline and one model', () => {
  assert.ok(mine.length > 1100)
  for (const b of mine) {
    assert.ok(!(isSouth(b.id) && isSoco(b.id)), b.id)
    const plan = southOf(b.id)
    if (plan) assert.ok(plan.front >= 0 && plan.front < b.p.length, b.id)
  }
})

test('southern roof levels stay above ground and account for each whole outline', () => {
  for (const b of mine) {
    const plates = isSoco(b.id) ? socoPlates(b) : southPlates(b)
    assert.ok(plates.length, b.id)
    for (const [p, low, top] of plates) {
      // Sheds dug into the hill are counted from their downhill corner.
      const floor = low ?? Math.min(...p.map(([x, z]) => city.ground(x, z)))
      assert.ok(top > floor + (low === null ? 2 : 0.3), b.id + ' ' + top)
      assert.ok(area(p) > 0.5, b.id)
    }
  }
  for (const id of Object.keys(steps)) {
    const b = world.buildings.find((b) => b.id === id)!,
      sum = southPlates(b).reduce((s, [p]) => s + area(p), 0)
    // Higher blocks stand on the main level, so the sum may exceed the site.
    assert.ok(sum > area(b.p) * 0.98, id + ' ' + sum + ' ' + area(b.p))
  }
})

test('southern meshes are finite, light at a distance and free of stray indices', () => {
  let close = 0,
    distant = 0
  for (const b of mine)
    for (const near of [true, false]) {
      const g = new Batch(),
        lamps = new Batch(),
        shops = new Batch()
      northExterior(b.id)!(b, g, city.ground, near, 0.5, lamps)
      if (near) streetModel(b.id)!.displays(b, shops, city.ground)
      for (const q of [g, lamps, shops]) {
        assert.ok(q.pos.every(Number.isFinite) && q.uv.every(Number.isFinite), b.id)
        assert.equal(q.uv.length / 2, q.pos.length / 3, b.id)
        assert.ok(q.idx.every((i) => i < q.pos.length / 3), b.id)
      }
      if (near) close += g.idx.length / 3
      else distant += g.idx.length / 3
    }
  assert.ok(close < 1.6e6, String(close))
  assert.ok(distant < close * 0.35, String(distant))
})

test('no two painted signs share space on their sheet', () => {
  const r = signs.map(signRect)
  r.forEach(([x, y, w, h], i) => {
    assert.ok(x >= 0 && y >= 0 && x + w <= 2048 && y + h <= 1024, signs[i])
    for (let j = 0; j < i; j++) {
      const [X, Y, W, H] = r[j]
      assert.ok(x >= X + W || X >= x + w || y >= Y + H || Y >= y + h, signs[i] + ' ' + signs[j])
    }
  })
})

test('surveyed trees keep off walls, lanes and the angled stalls', () => {
  const trees = southTrees(world, city)
  assert.ok(trees.length > 2000)
  for (const [x, z, h, r] of trees) {
    assert.ok(z > southernLine - 60 && h > 2 && r > 0.5)
    assert.ok(!city.blocked(x, z, 0.5))
    const [u, v] = inAvenue(x, z),
      d = u - center(v)
    if (blocks.some((b) => b.side === Math.sign(d) && v > b.from && v < b.to)) assert.ok(Math.abs(d) > curb - 0.1, x + ' ' + z)
  }
})

test('lobby doors south of the lake open and their roofs hold a player', () => {
  const rooms = city.access.filter((a) => isSouth(a.id) || isSoco(a.id))
  assert.ok(rooms.length >= 10)
  for (const a of rooms) {
    assert.ok(!city.blocked(a.door.x, a.door.z, 0.35), a.id)
    assert.ok(city.onRoof(a.roofX, a.roofZ, a.id), a.id)
    const b = world.buildings.find((b) => b.id === a.id)!
    const top = Math.max(...northPlan(a.id)!(b).map((p) => p[2]))
    assert.ok(Math.abs(top - a.roofY) < 0.06 || isSoco(a.id), a.id + ' ' + top + ' ' + a.roofY)
  }
})

test('house streets lose their centre stripe while the main roads keep it', () => {
  const quiet = new Set(world.roads.filter(quietStreet).map((r) => r.name))
  assert.ok(quiet.size > 10)
  for (const n of quiet) assert.ok(!/CONGRESS|RIVERSIDE|LAMAR|BARTON SPRINGS|IH 35/.test(n!), n)
})

test('the shore pavilion is open to walk through between its piers', () => {
  const b = world.buildings.find((b) => isPavilion(b.id))!
  assert.equal(b.id, pavilionId)
  const x = b.p.reduce((s, p) => s + p[0], 0) / b.p.length,
    z = b.p.reduce((s, p) => s + p[1], 0) / b.p.length
  assert.ok(!city.blocked(x, z, 0.35))
  let open = 0,
    shut = 0
  for (let a = 0; a < 360; a += 3) {
    const u = Math.cos((a * Math.PI) / 180),
      v = Math.sin((a * Math.PI) / 180)
    let hit = false
    for (let d = 0; d < 8; d += 0.1) hit ||= city.blocked(x + u * d, z + v * d, 0.35)
    if (hit) shut++
    else open++
  }
  assert.ok(open > 8 && shut > 60, open + ' ' + shut)
})

test('the bridge colony flies at dusk only', () => {
  for (const [hour, share] of [[10, 0], [17.1, 0], [18, 1], [19.1, 0], [42, 1]]) {
    setGridTime(hour, 0)
    assert.equal(duskFlight.value, share)
  }
  setGridTime(10, 0)
})
