import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { crossStreet, direction, crossSection } from '../src/northStreets'
import { paving } from '../src/pavedEdges'
import { busLane, busStencil, sideRoads, sideIndex, westChord } from '../src/sideStreets'
import poles from '../src/data/sideLights.json'
import type { World, Point } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
const blocks = ['0350', '0369', '0386', '0402', '0374', '0389', '0404', '0416']

test('each block closes on four City junctions and has two layers on all eight bearings', () => {
  const ids = new Set<number>(),
    buildings = new Set<string>()
  for (const code of blocks) {
    const row = readFileSync('docs/blocks.csv', 'utf8')
      .split('\n')
      .find((line) => line.startsWith('block-' + code + ','))!
      .split(',')
    const streets = row[3].split(' ').map(Number)
    assert.equal(new Set(streets).size, 4)
    const ends = new Map<string, number>()
    let northSouth = 0
    for (const i of streets) {
      ids.add(i)
      const r = world.roads[i]
      assert.ok(paving(r))
      const [[x, z], [X, Z]] = r.p.map(([a, b]) => inAvenue(a, b))
      if (Math.abs(z - Z) > 90) northSouth++
      assert.ok(Math.min(Math.abs(x - X), Math.abs(z - Z)) < 6)
      for (const p of r.p) ends.set(p.join(), (ends.get(p.join()) ?? 0) + 1)
    }
    assert.equal(northSouth, 2)
    assert.deepEqual([...ends.values()], [2, 2, 2, 2])
    for (const id of row[5].split(' ')) buildings.add(id)
  }
  assert.equal(ids.size, 26)
  assert.equal(buildings.size, 20)
  const lines = readFileSync('docs/frontages.csv', 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((r) => r.split(','))
  for (const id of buildings)
    for (const layer of ['ground', 'projected']) {
      const rows = lines.filter((r) => r[1] === id && r[2] === layer)
      assert.deepEqual(
        rows.map((r) => r[3]),
        ['W', 'E', 'N', 'S', 'grid-W', 'grid-E', 'grid-N', 'grid-S']
      )
      assert.ok(rows.every((r) => Number(r[4]) > 0))
    }
})

test('opposing fitted curbs preserve the transverse coordinates at each surveyed station', () => {
  assert.equal(sideRoads.length, 135)
  let samples = 0
  for (const row of sideRoads) {
    const r = { ...westChord(world.roads[row.id]), w: row.width * 2 },
      n = crossStreet(r)
    assert.equal(sideIndex(r), n)
    assert.equal(direction(r), row.direction)
    assert.deepEqual(crossSection(n, r), { lanes: row.lanes, span: row.span })
    const fit = paving(r)!
    const [[x, z], [X, Z]] = r.p
    const length = Math.hypot(X - x, Z - z),
      u = (X - x) / length,
      v = (Z - z) / length
    for (const [t, a, b] of row.curbs)
      for (const q of [a, b]) {
        const [px, pz] = row.vertical ? avenue(q, t) : avenue(t, q)
        const s = (px - x) * u + (pz - z) * v,
          d = (px - x) * v - (pz - z) * u
        if (s < fit.first || s > fit.last) continue
        // The City chord can pass outside both measured curbs on
        // a turning lane. Orient each side by travel, not the chord offset.
        const side = Math.sign(row.vertical ? v : -u) * (q === a ? -1 : 1)
        const edge = fit.offset(s, side * r.w / 2)
        assert.ok(Math.abs(edge - d) < 0.001, [row.id, t, edge, d].join())
        samples++
      }
    for (const s of fit.cuts) {
      const l = fit.offset(s, -r.w / 2),
        h = fit.offset(s, r.w / 2)
      // Rio Grande narrows to 6.52 m at the crossing ramp by Twelfth.
      const minimum = row.id === 1053 ? 6.5 : row.id === 243 ? 6.4 : row.id === 1214 ? 2 : row.id === 1213 ? 5 : row.id === 352 ? 3.3 : row.id === 353 ? 5.9 : 7
      assert.ok(h - l > minimum, [row.id,s,h-l].join())
      assert.ok(l < fit.offset(s, 0) && fit.offset(s, 0) < h)
    }
  }
  assert.ok(samples > 600)
})

test('Lavaca transit markings sit between the northbound lanes and the bicycle buffer', () => {
  const marked: number[] = []
  for (const row of sideRoads) {
    const lane = busLane(crossStreet(world.roads[row.id]), 12, 96)
    if (!lane || lane.reverse) continue
    marked.push(row.id)
    assert.equal(row.direction, 1)
    assert.equal(row.bike, -1)
    assert.equal(lane.last, row.id === 1245 ? 69.5 : 96)
    const ink: Point[] = []
    busStencil(lane, (a, d, b, e) => ink.push([a, d], [b, e]))
    assert.ok(ink.length > 20)
    for (const [s, d] of ink) {
      assert.ok(s > 12 && s < lane.last)
      assert.ok(Math.abs(d - lane.center) < 0.5 * row.span)
    }
  }
  assert.deepEqual(
    marked.sort((a, b) => a - b),
    [527, 648, 658, 666, 692, 927, 1039, 1245]
  )
})

test('the relocated lamp clears drive aprons and both Fourth Street plinths are solid', () => {
  assert.ok(poles.some(([id, side, t]) => id === 727 && side === 1 && t === 31))
  for (const [id, side, t] of poles) {
    const section = sideRoads.find((row) => row.id === id)!
    for (const [s, a, b] of section.entries) if (side === s) assert.ok(t < a || t > b, [id, side, t].join())
  }
  assert.ok(city.blocked(...avenue(-186.85, 1007.93), 0.2))
  assert.ok(city.blocked(...avenue(-186.14, 1007.12), 0.2))
  assert.ok(!city.blocked(...avenue(-187.72, 1011.07), 0.3))
})
