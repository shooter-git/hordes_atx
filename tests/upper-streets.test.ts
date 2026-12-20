import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { avenue, inAvenue } from '../src/avenuePlan'
import { profileStreets } from '../src/streetProfiles'
import { clearRoads, inLane } from '../src/clearance'
import { sideSites, upperDocks } from '../src/sideWalk'
import { westEighthBounds } from '../src/westEighthRoad'
import { westTenthBounds } from '../src/westTenthRoad'
import { sideIndex, sideRoads } from '../src/sideStreets'
import { City } from '../src/city'
import type { World } from '../src/world'

const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(raw)
city.addAccess()
const display = profileStreets(clearRoads(raw), raw)
const codes = ['0328', '0312', '0293', '0278', '0260', '0244', '0356', '0330', '0315', '0297', '0280', '0262']
const read = (name: string) =>
  readFileSync('docs/' + name + '.csv', 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((line) => line.split(','))

test('Fifth to Eleventh closes on both axes, including all seven segments around the mansion', () => {
  const buildings = new Set<string>()
  const streets = new Set<number>()
  const groups = read('blocks')
  for (const code of codes) {
    const group = groups.find((row) => row[0] === 'block-' + code)!
    const edges = group[3].split(' ').map(Number)
    assert.equal(edges.length, code === '0244' ? 7 : 4)
    const vertices = new Map<string, number>()
    let vertical = 0
    for (const id of edges) {
      streets.add(id)
      const r = raw.roads[id]
      const [[u, v], [U, V]] = r.p.map((p) => inAvenue(...p))
      if (Math.abs(v - V) > Math.abs(u - U)) vertical++
      for (const node of r.p) vertices.set(node.join(), (vertices.get(node.join()) ?? 0) + 1)
    }
    assert.equal(vertical, 2, code)
    assert.equal(vertices.size, edges.length, code)
    for (const degree of vertices.values()) assert.equal(degree, 2, code)
    for (const id of group[5].split(' ')) {
      assert.ok(!buildings.has(id))
      buildings.add(id)
    }
  }
  assert.equal(streets.size, 41)
  assert.equal(buildings.size, 33)
  const fronts = read('frontages')
  for (const id of buildings) {
    for (const layer of ['ground', 'projected']) {
      const rows = fronts.filter((row) => row[1] === id && row[2] === layer)
      assert.deepEqual(
        rows.map((row) => row[3]),
        ['W', 'E', 'N', 'S', 'grid-W', 'grid-E', 'grid-N', 'grid-S']
      )
      assert.ok(
        rows.every((row) => Number(row[4]) > 0),
        id
      )
    }
  }
  const g = read('grades').filter((row) => streets.has(Number(row[0])))
  assert.equal(g.length, 41)
  assert.equal(
    g.reduce((n, row) => n + Number(row[12]), 0),
    935
  )
  for (const row of g) assert.ok(Number(row[15]) < 0.14, row[0])
})

test('four-way intersections with coincident starts retain each individual survey', () => {
  const matches = display.roads.filter((r) => sideIndex(r))
  assert.equal(matches.length, 140)
  for (const r of matches) {
    const row = sideRoads[sideIndex(r) - 16]
    assert.equal(r.name, row.name)
    assert.deepEqual(r.p, [row.start, row.end])
    const stations = row.curbs.map((a) => a[0])
    for (let i = 1; i < stations.length; i++) assert.ok(stations[i] > stations[i - 1], String(row.id))
    // The terminal samples must still cover the main stretch of each
    // roadway after reducing collinear points on either curb.
    const length = Math.hypot(r.p[0][0] - r.p[1][0], r.p[0][1] - r.p[1][1])
    // The circle owns the last stretch of each of the two approach profiles.
    const arm = westTenthBounds(r) ?? westEighthBounds(r)
    const run = arm ? arm.end - arm.start : length
    assert.ok(stations.at(-1)! - stations[0] > run - (arm ? 12 : 27), String(row.id))
  }
})

test('upper station rows keep capacity and their full bicycle length out of traffic', () => {
  assert.deepEqual(
    upperDocks.map((hub) => hub.length),
    [7, 7, 15]
  )
  for (const hub of upperDocks)
    for (const [u, v] of hub) {
      for (const d of [-0.27, 0.4, 1.16, 1.54]) {
        const p = avenue(u - d, v)
        assert.ok(!city.blocked(...p, 0.31) && !inLane(display, ...p), [u, v, d].join())
      }
    }
  const stops = sideSites.filter(([k, , v]) => k === 'stop' && v < 890)
  const shelters = sideSites.filter(([k, , v]) => k === 'shelter' && v < 890)
  assert.equal(stops.length, 9)
  assert.equal(shelters.length, 5)
  for (const [, u, v, a, depth, , , length] of shelters) {
    for (const end of [-1, 1])
      for (const front of [-1, 1]) {
        const [x, z] = avenue(u, v)
        const X = x + (Math.cos(a) * end * length) / 2 - (Math.sin(a) * front * depth) / 2
        const Z = z + (Math.sin(a) * end * length) / 2 + (Math.cos(a) * front * depth) / 2
        assert.ok(!inLane(display, X, Z) && !city.blocked(X, Z, 0.21), [u, v].join())
      }
  }
})

test('East Eleventh follows the low side of the Capitol bank up to the north curb', () => {
  const level = (u: number, v: number) => city.ground(...avenue(u, v))
  // USGS 3097433c1 ground cells below the bank along East Eleventh.
  for (const [u, v, y] of [
    [106.14, 230.83, 32.8],
    [120.98, 230.3, 33.55],
    [108, 233.8, 33.11],
    [135, 233.8, 34.43],
  ]) {
    assert.ok(Math.abs(level(u, v) - y) < 0.06)
  }
  // The former outer lane spanned a 0.7 m drop between sampled points.
  for (let u = 96; u <= 138; u += 0.5)
    for (let v = 228.25; v < 235; v += 0.25)
      assert.ok(Math.abs(level(u, v + 0.25) - level(u, v)) < 0.04, [u, v].join(' '))
})
