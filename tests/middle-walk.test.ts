import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { City } from '../src/city'
import { clearRoads, inLane } from '../src/clearance'
import { fixture } from '../src/furniture'
import { lampSites } from '../src/lampSites'
import { Batch } from '../src/mesh'
import { constructionRoute, middleDocks, middleSites, middleWalk } from '../src/middleWalk'
import { sideRoads } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import lights from '../src/data/sideLights.json'
import type { World } from '../src/world'

const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(raw)
const display = profileStreets(clearRoads(raw), raw)

function clearance(g: Batch, road: boolean) {
  assert.ok(g.idx.length > 0)
  for (let i = 0; i < g.pos.length; i += 3) {
    const x = g.pos[i],
      z = g.pos[i + 2]
    if (city.blocked(x, z, 0.075) || inLane(display, x, z) !== road)
      assert.fail('Unexpected obstruction at ' + inAvenue(x, z).join(','))
  }
}

test('Transit furniture fits through the full shelter projection on each curb', () => {
  const counts = ['stop', 'shelter', 'bench', 'bin', 'rack'].map(
    (k) => middleSites.filter(([name]) => name === k).length
  )
  assert.deepEqual(counts, [12, 9, 11, 6, 4])
  for (const [kind, u, v, ...detail] of middleSites) {
    const g = new Batch()
    fixture({ kind, row: [...avenue(u, v), ...detail] }, g, new Batch(), city.ground)
    clearance(g, false)
  }
})
test('All dock bays and bicycles sit behind the road edge, channelizers stay on the work lanes', () => {
  assert.deepEqual(
    middleDocks.map((b) => b.length),
    [23, 11, 15]
  )
  for (const id of ['697347', '527558', '656414', '655736']) {
    assert.equal(display.buildings.filter((b) => b.id === id).length, 1)
    const g = new Batch(),
      lights = new Batch()
    middleWalk(id, g, lights, city.ground)
    clearance(g, id === '655736')
    if (id !== '655736') assert.ok(lights.idx.length)
  }
  for (const [u, v] of constructionRoute) {
    if (v === 1107.45) assert.ok(u <= 304)
    else assert.ok(u >= 315 && !city.blocked(...avenue(311, v), 1.6))
  }
})
test('New block lights match their display poles and leave each driveway clear', () => {
  const roads = sideRoads.slice(54, 95)
  const rows = lights.filter(([id]) => roads.some((s) => s.id === id))
  const banner = rows.filter((r) => r[3]).map((r) => r[3])
  assert.equal(new Set(banner).size, 24)
  assert.equal(rows.length, 242)
  let count = 0
  for (const { id, entries } of roads) {
    const r = display.roads[id],
      [[a, b], [c, d]] = r.p,
      length = Math.hypot(c - a, d - b)
    lampSites(display, r, 1, (s, t, side) => {
      const x = a + ((c - a) * s + (d - b) * t) / length,
        z = b + ((d - b) * s - (c - a) * t) / length
      assert.ok(
        !entries.some(([dir, lo, hi]) => side === dir && s > lo - 0.9 && s < hi + 0.9),
        [id, s, side].join()
      )
      assert.ok(!city.blocked(x, z, 0.22) && !inLane(display, x, z), [id, s, side].join())
      count++
    })
  }
  assert.equal(count, rows.length)
})
