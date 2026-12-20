import assert from 'node:assert/strict'
import { test } from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { inLane } from '../src/clearance'
import survey from '../src/data/peasePaving.json'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { northStreets } from '../src/northStreets'
import { peaseStreet, peaseStripes } from '../src/peaseStreet'
import { sideEntrances, sideIndex, sideRoads } from '../src/sideStreets'
import type { World } from '../src/world'
import { city } from './lavacaChecks'

const panels = survey.sheets['734780']
function covers(kind: number, u: number, v: number) {
  const { p, i } = panels.find((item) => item.kind === kind)!
  const outside = (a: number, b: number) =>
    (p[2 * b] - p[2 * a]) * (v * 100 - p[2 * a + 1]) -
      (p[2 * b + 1] - p[2 * a + 1]) * (u * 100 - p[2 * a]) >
    1e-5
  for (let k = 0; k < i.length; k += 3) {
    const a = i[k],
      b = i[k + 1],
      c = i[k + 2]
    if (!outside(a, b) && !outside(b, c) && !outside(c, a)) return true
  }
  return false
}

test('Pease retains the median, both north and south walks, main door and two recesses', () => {
  for (const [kind, u, v] of [
    [0, -767, 83.8],
    [0, -767, 111.3],
    [0, -735, 169.5],
    [0, -777.95, 148.05],
    [1, -717.6, 133],
    [1, -719.9, 177],
    [1, -775.4, 225],
    [4, -756, 143],
    [4, -750, 194],
    [5, -805, 121],
    [7, -748, 118],
    [8, -728, 133],
    [5, -810, 220],
    [3, -725, 97.8],
    [3, -769, 99.8],
    [6, -766, 90.5],
    [6, -766, 108],
  ])
    assert.ok(covers(kind, u, v), String([kind, u, v]))
  for (const { kind } of panels) {
    assert.ok(!covers(kind, -756, 169))
    assert.ok(!covers(kind, -789, 133))
  }
  assert.ok(!covers(1, -805, 184.85))
  assert.ok(!covers(1, -793, 180.4))
})
test('The split through lanes and three school approaches meet at their original nodes', () => {
  const ids = [210, 211, 1278, 1313, 1053]
  const world = { roads: city.world.roads } as World
  const display = northStreets(world, world)
  const subset = ids.map((id) => display.roads[id])
  subset.forEach(({ p }, i) => {
    assert.deepEqual(p[0], world.roads[ids[i]].p[0])
    assert.deepEqual(p.at(-1), world.roads[ids[i]].p.at(-1))
  })
  for (let u = -799; u < -749; u += 2) {
    assert.ok(inLane(display, ...avenue(u, 93.5)))
    assert.ok(inLane(display, ...avenue(u, 105)))
    assert.ok(!inLane(display, ...avenue(u, 99)))
  }
  const [, , west, eleventh, rio] = subset
  assert.equal(sideRoads[sideIndex(west) - 16].id, 1278)
  assert.equal(sideRoads[sideIndex(eleventh) - 16].id, 1313)
  for (const [road, side, s] of [
    [rio, 1, 55],
    [rio, 1, 106],
    [eleventh, -1, 60],
    [west, 1, 104],
  ] as const)
    assert.ok(sideEntrances(road, side)?.some(([a, b]) => a < s && s < b))
})

test('Lot paint and wheel stops stay inside the surveyed paved outline and off the approach', () => {
  const walk = new Batch(),
    parking = new Batch(),
    paint = new Batch()
  const grade = (x: number, z: number) => 26 - 0.02 * x + 0.014 * z
  peaseStreet(walk, parking, grade)
  peaseStripes(paint, grade)
  for (const g of [walk, parking, paint]) {
    assert.ok(g.pos.length > 0 && g.pos.every(Number.isFinite))
    assert.ok(g.idx.every((i) => i >= 0 && 3 * i < g.pos.length))
  }
  let inside = 0
  for (let i = 0; i < paint.pos.length; i += 3) {
    const x = paint.pos[i],
      z = paint.pos[i + 2]
    const [u, v] = inAvenue(x, z)
    if (v < 150 || v > 217) continue
    assert.ok(covers(1, u, v), String([u, v]))
    assert.ok(u < -788 && (u < -802 || u > -796))
    inside++
  }
  assert.ok(inside > 1000)
})

test('West bank seams follow both edges of the grade change', () => {
  for (let v = 114; v < 222; v += 2) {
    const foot = -810.623 - (v - 112) * 0.00966 + 0.03
    for (const u of [foot, foot + 0.24]) {
      const found = panels.some(({ p }) =>
        p.some((x, i) => !(i % 2) && p[i + 1] === v * 100 && Math.abs(x - u * 100) <= 0.51)
      )
      assert.ok(found, String([u, v]))
    }
  }
})

test('Estimated lights clear the travel strips and all lowered driveway edges', () => {
  const world = { roads: city.world.roads } as World
  const display = northStreets(world, world)
  for (const [id, n] of [
    [1278, 7],
    [1313, 6],
    [1053, 8],
  ]) {
    const road = display.roads[id]
    const [[x, z], [X, Z]] = road.p
    const len = Math.hypot(X - x, Z - z)
    let count = 0
    lampSites(display, road, 1, (s, t, side) => {
      const a = x + ((X - x) * s + (Z - z) * t) / len
      const b = z + ((Z - z) * s - (X - x) * t) / len
      assert.ok(!inLane(display, a, b))
      assert.ok(!sideEntrances(road, side)?.some(([l, r]) => s > l - 0.9 && s < r + 0.9))
      count++
    })
    assert.equal(count, n)
  }
})
