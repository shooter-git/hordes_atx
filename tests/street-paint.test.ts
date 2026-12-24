import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { clearRoads } from '../src/clearance'
import { markStreets, paintStreet, sectionOf, streetPaint, type Plan } from '../src/streetPaint'
import type { World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const table = JSON.parse(readFileSync('src/data/streetPaint.json', 'utf8')) as {
  count: number
  plans: Plan[]
  roads: Record<string, Record<string, number[]>>
}
markStreets(world)

test('Every lane plan fits its street and keeps traffic on the right', () => {
  assert.equal(table.count, world.roads.length)
  for (const plan of table.plans)
    for (const half of [3, 3.5, 4.5, 5.5, 6.5, 8, 9.5]) {
      const s = sectionOf(plan, half),
        name = plan.join() + ' at ' + half
      assert.ok(s.lanes.length > 0 && s.lane <= 3.6001, name)
      assert.ok(s.lane >= 2.3 || s.lanes.length <= 2, name)
      for (const l of [...s.lanes, ...s.cycle, ...s.lines]) assert.ok(Math.abs(l.b) <= half, name)
      // One direction, or both: what the survey says survives a narrow street.
      for (const way of [1, -1]) {
        const own = s.lanes.filter((l) => l.way === way)
        assert.equal(own.length > 0, plan[way > 0 ? 0 : 1] > 0, name)
      }
      const right = s.lanes.filter((l) => l.way === 1).map((l) => l.b),
        left = s.lanes.filter((l) => l.way === -1).map((l) => l.b)
      if (right.length && left.length) assert.ok(Math.max(...right) < Math.min(...left), name)
      // Only a street with traffic both ways has a yellow line.
      if (!(right.length && left.length)) assert.ok(!s.lines.some((l) => l.kind === 'centre'), name)
    }
})

test('Paint lies on its own street, clear of the junctions', () => {
  let streets = 0,
    walks = 0
  for (const r of clearRoads(world).roads)
    for (let i = 1; i < r.p.length; i++) {
      if (r.foot) continue
      const part = streetPaint(r, i)
      if (!part) continue
      const length = Math.hypot(r.p[i][0] - r.p[i - 1][0], r.p[i][1] - r.p[i - 1][1])
      if (length < 24) continue
      streets++
      walks += part.walks.length
      const edge = { from: 8, to: length - 8 },
        check = (a: number, b: number, color: number) => {
          assert.ok(Number.isFinite(a) && Number.isFinite(b), r.name)
          assert.ok(Math.abs(b) <= r.w / 2 + 0.3, `${r.name} ${b} of ${r.w}`)
          assert.ok(a > -9 && a < length + 9, `${r.name} ${a} of ${length}, ${color.toString(16)}`)
        }
      paintStreet(
        part,
        length,
        edge,
        (a, a1, b, b1, color) => {
          assert.ok(a1 > a && b1 > b, `${r.name} ${a} ${a1} ${b} ${b1}`)
          check(a, b, color)
          check(a1, b1, color)
        },
        (points, color) => points.forEach(([a, b]) => check(a, b, color))
      )
    }
  assert.ok(streets > 700, `${streets} segments`)
  assert.ok(walks > 850, `${walks} walks`)
})

test('One-way streets run the way they do in the city', () => {
  // Guadalupe runs south, Lavaca north, West Fifth east and West Sixth west.
  for (const [name, axis, sign] of [
    ['GUADALUPE ST', 1, 1],
    ['LAVACA ST', 1, -1],
    ['W 5TH ST', 0, 1],
    ['W 6TH ST', 0, -1],
  ] as const) {
    let right = 0,
      wrong = 0
    for (const r of world.roads) {
      if (r.name !== name || r.p[0][1] < -100) continue
      const lanes = streetPaint(r, 1)?.runs[0]?.section.lanes
      if (!lanes) continue
      const along = Math.sign(r.p[r.p.length - 1][axis] - r.p[0][axis])
      for (const l of lanes)
        if (l.way * along === sign) right++
        else wrong++
    }
    assert.ok(right > 6 && wrong / right < 0.1, `${name}: ${right} right, ${wrong} wrong`)
  }
})
