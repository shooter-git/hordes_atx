import { isRiverside, driveways, apron, isDrive } from '../src/southCongress'
import {fourthTree,thirdTree,sideTree} from '../src/avenuePlan'
import { streetTrees } from '../src/trees'
import { lampSites } from '../src/lampSites'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { Batch } from '../src/mesh'
import { profileStreets, paintSixth, paveSixth } from '../src/streetProfiles'
import type { Road, World } from '../src/world'

const source: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const original = JSON.stringify(source)
const display = clearRoads(source)
const revised = profileStreets(display, source)
const changedRoads = revised.roads.filter((r, i) => r !== display.roads[i])
const changes = changedRoads.filter((r) => r.name === 'E 6TH ST')

test('three East Sixth display widths change without moving the street centerlines', () => {
  assert.equal(JSON.stringify(source), original)
  assert.equal(changes.length, 3)
  assert.deepEqual(changes.map((r) => r.w).sort(), [12, 13.6, 13.6])
  for (const r of changes) {
    assert.equal(r.name, 'E 6TH ST')
    const i = revised.roads.indexOf(r)
    assert.equal(source.roads[i].w, 16)
    assert.equal(r.p, source.roads[i].p)
  }
})

test('recovered Third through Sixth trees and continuous south walks clear the revised carriageways', () => {
  const prior = new Set(display.trees)
  const trees = revised.trees!.filter((t) => !prior.has(t) && t[1]>800 && t[1]<1000)
  assert.equal(trees.length, 88)
  for (const p of trees) {
    assert.ok(source.trees!.includes(p) || source.trees!.some(q=>{
      const moved=sideTree(q)??fourthTree(q)??thirdTree(q)
      return moved && moved[0]===p[0]&&moved[1]===p[1]
    }))
    assert.ok(!inLane(revised, ...p))
  }
  verifyPaving((r) => r.p[0][1] > 800 && r.p[0][1] < 1000, 2, 65.821, false)
})

test('Sixth markings have three or four westbound lanes with no competing centerline', () => {
  const city = new City(source)
  const paint = new Batch()
  for (const r of revised.roads) {
    const start = paint.pos.length
    assert.equal(paintSixth(r, paint, city.ground), changes.includes(r))
    if (!changes.includes(r)) {
      assert.equal(paint.pos.length, start)
      continue
    }
    const [[x, z], [X, Z]] = r.p
    const L = Math.hypot(X - x, Z - z)
    const n = r.w === 12 ? 3 : 4
    const marks = new Set<number>()
    const station = (i: number) => ((paint.pos[i] - x) * (X - x) + (paint.pos[i + 2] - z) * (Z - z)) / L
    for (let i = start; i < paint.pos.length; i += 12) {
      const width = Math.abs(station(i + 3) - station(i))
      if (Math.abs(width - 2.9) < 0.01) {
        const lateral = ((paint.pos[i] - x) * (Z - z) - (paint.pos[i + 2] - z) * (X - x)) / L
        marks.add(Math.round((lateral + 0.064) * 1000))
      }
      assert.ok(station(i) > 7 && station(i) < L - 7)
    }
    assert.equal(marks.size, n - 1)
    // The arrow begins at its western tip and widens back to the east.
    const arrow = paint.pos.length - 36
    assert.ok(station(arrow) < station(arrow + 3))
    const pavement = new Batch()
    paveSixth(r, pavement, city.ground, revised)
    assert.ok(pavement.idx.length > 0)
    for (const g of [paint, pavement]) {
      assert.ok(g.pos.every(Number.isFinite))
      assert.ok(g.idx.every((j) => j >= 0 && j * 3 < g.pos.length))
    }
  }
})

test('Rainey tapers to its City intersections and recovers western paving with no planned-only infill', () => {
  assert.deepEqual(
    changedRoads.filter((r) => r.bridge === undefined).map((r) => r.name).sort(),
    ['CONGRESS AVE', 'CONGRESS AVE', 'E 10TH ST', 'E 11TH ST', 'E 11TH ST', 'E 11TH ST', 'E 6TH ST', 'E 6TH ST', 'E 6TH ST', 'E 9TH ST', 'E RIVERSIDE DR', 'N IH 35 SVRD SB', 'NUECES ST', 'RAINEY ST', 'SAN ANTONIO ST', 'SAN ANTONIO ST', 'W 10TH ST', 'W 11TH ST', 'W 11TH ST', 'W 11TH ST', 'W 11TH ST', 'W 11TH ST', 'W 11TH ST', 'W 12TH ST', 'W 12TH ST', 'W 12TH ST', 'W 12TH ST', 'W 12TH ST', 'W 12TH ST', 'W 12TH ST', 'W 12TH ST', 'W 17TH ST', 'W 7TH ST', 'W 7TH ST', 'W 9TH ST']
  )
  assert.equal(changedRoads.filter(r => r.bridge === 13.1 && r.w === 81.2*.3048).length, 2)
  assert.equal(changedRoads.length, 37)
  const street = changedRoads.find((r) => r.name === 'RAINEY ST')!
  const input = source.roads[revised.roads.indexOf(street)]
  assert.equal(input.w, 11)
  assert.equal(street.w, 8.4)
  assert.equal(street.p.length, 4)
  assert.equal(street.p[0], input.p[0])
  assert.equal(street.p[3], input.p[1])
  const [[x, z], [X, Z]] = input.p
  const L = Math.hypot(X - x, Z - z)
  for (const [a, b] of street.p.slice(1, 3)) {
    const east = ((a - x) * (z - Z) + (b - z) * (X - x)) / L
    assert.ok(Math.abs(east - 2.15) < 1e-6)
  }
  verifyPaving((r) => r.p[0][1] > 1500 && r.p[0][0] > 0, 11, 172.298, true)
  assert.ok(revised.trees!.every((p) => !inLane(revised, ...p)))
})

function verifyPaving(include: (r: Road) => boolean, count: number, expected: number, west: boolean) {
  const prior = new Set(display.sidewalks)
  const paths = revised.sidewalks!.filter((r) => !prior.has(r) && include(r))
  assert.equal(paths.length, count)
  for (const r of paths) {
    assert.ok(source.sidewalks!.includes(r))
    for (let i = 1; i < r.p.length; i++) {
      const [x, z] = r.p[i - 1],
        [X, Z] = r.p[i]
      const len = Math.hypot(X - x, Z - z)
      const steps = Math.ceil(len / 0.1)
      for (let j = 0; j <= steps; j++) {
        for (const side of [-0.5, 0, 0.5]) {
          const a = x + ((X - x) * j) / steps + ((Z - z) * side * r.w) / len
          const b = z + ((Z - z) * j) / steps - ((X - x) * side * r.w) / len
          assert.ok(!inLane(revised, a, b))
          if (west) assert.ok(b < 1683 || b > 1717)
        }
      }
    }
  }
  const length = (w: World) =>
    w
      .sidewalks!.filter(include)
      .reduce(
        (s, r) =>
          s + r.p.slice(1).reduce((d, [x, z], i) => d + Math.hypot(x - r.p[i][0], z - r.p[i][1]), 0),
        0
      )
  assert.ok(Math.abs(length(revised) - length(display) - expected) < 0.01)
}

test('Riverside keeps its junctions and clears six City paths using one display-only taper', () => {
  const street = changedRoads.find(isRiverside)!
  const original = source.roads[revised.roads.indexOf(street)]
  assert.equal(street.w, original.w)
  assert.equal(street.p[0], original.p[0])
  assert.deepEqual(street.p.slice(4), original.p.slice(1))
  const [[x, z], [X, Z]] = original.p,
    L = Math.hypot(X - x, Z - z)
  for (const [i, [t, d]] of [
    [28, 4.4],
    [100, 3.7],
    [168, 1.1],
  ].entries()) {
    const [a, b] = street.p[i + 1]
    assert.ok(Math.abs((a - x) * (X - x) + (b - z) * (Z - z) - t * L) < 1e-6)
    assert.ok(Math.abs((a - x) * (Z - z) - (b - z) * (X - x) - d * L) < 1e-6)
  }
  verifyPaving((r) => r.p[0][1] > 1900 && r.p[0][0] < -400, 6, 97.534, false)
  const changed = { ...source, sidewalks: source.sidewalks!.filter(({p}) => p[0][0] !== -605.2 || p[0][1] !== 2023.8) }
  assert.equal(profileStreets(display, changed).roads.find(isRiverside), original)
})

test('ten South Congress aprons span the mapped driveway crossings and exclude lights and beds', () => {
  const city = new City(source)
  const starts: Record<number, [number,number]> = {
    180465933:[-591.9,1787.2], 180344937:[-601.2,1815.9], 180467501:[-610,1843.6],
    180344957:[-617.2,1865.9], 180502824:[-636.7,1925.2], 180478154:[-629,1799.8],
    180344816:[-643,1838.1], 180558517:[-649.3,1861.2], 180477887:[-661,2001],
    180469048:[-689.4,1979.4],
  }
  const actual = new Set<number>()
  for (const road of revised.roads) {
    const drives = driveways(road, 1)
    if (!drives.length) continue
    const [[x, z], [X, Z]] = road.p,
      L = Math.hypot(X - x, Z - z),
      u = (X - x) / L,
      v = (Z - z) / L
    const point = (t: number, d: number): [number, number] => [x + t * u + d * v, z + t * v - d * u]
    lampSites(revised, road, 1, (a, d) => assert.ok(!isDrive(...point(a, d), 0.42)))
    for (const drive of drives) {
      const { start, end, side, near, far } = drive
      actual.add(drive.id)
      const [cx,cz] = starts[drive.id]
      const endpoints = [point(start, side * near), point(end, side * far)]
      // Multiple paths can begin at the same corner. Require both surveyed ends.
      const crossings = source.sidewalks!.filter(({p}) => p[0][0] === cx && p[0][1] === cz &&
        endpoints.every(([a, b]) => p.some(([x, z]) => Math.hypot(a - x, b - z) < 0.001)))
      assert.equal(crossings.length, 1)
      const batch = new Batch()
      apron(batch, drive, start, end, (t, s, h) => {
        const [p, q] = point(t, side * (9.5 + s))
        return [p, h, q]
      })
      assert.equal(batch.idx.length, 36)
      for (let i = 0; i < batch.pos.length; i += 3) {
        const [a, h, b] = batch.pos.slice(i, i + 3)
        assert.ok(h > 0.06 && h < 0.1)
        assert.ok(isDrive(a, b, 0.001))
        assert.ok(!inLane(revised, a, b, road))
      }
    }
  }
  assert.equal(actual.size, 10)
  for (const p of streetTrees(revised, city)) assert.ok(!isDrive(...p, 1.13))
})
