import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { avenue, inAvenue } from '../src/avenuePlan'
import { within } from '../src/city'
import { mappedCrowns } from '../src/mappedCrowns'
import { busLane, busStencil, sideIndex, sideRoads } from '../src/sideStreets'
import { profileStreets } from '../src/streetProfiles'
import { clearRoads } from '../src/clearance'
import { paving } from '../src/pavedEdges'
import type { World } from '../src/world'

const raw: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const display = profileStreets(clearRoads(raw), raw)
const streets = sideRoads.slice(54, 95)
test('Guadalupe and Trinity connect to their surveyed cross streets with both laybys and alleys', () => {
  assert.equal(streets.length, 41)
  assert.equal(
    streets.reduce((n, r) => n + r.entries.length, 0),
    68
  )
  assert.equal(
    streets.reduce((n, r) => n + r.curbs.length, 0),
    724
  )
  for (const { id, name, start, end, width } of streets) {
    const road = display.roads[id]
    assert.equal(road.name, name)
    assert.equal(road.w, 2 * width)
    assert.deepEqual(road.p, [start, end])
    assert.equal(sideRoads[sideIndex(road) - 16].id, id)
    const fit = paving(road)!
    assert.ok(fit)
    for (const s of fit.cuts) {
      let prev = -Infinity
      for (let d = -width; d <= width; d += 0.25) {
        const p = fit.offset(s, d)
        assert.ok(p > prev, [id, s, d, p, prev].join())
        prev = p
      }
    }
  }
  const rows = streets.filter((r) => r.name === 'TRINITY ST')
  assert.equal(rows.length, 10)
  assert.ok(rows.every((r) => r.direction === 1))
  assert.ok(!streets.some((r) => r.name === 'E 9TH ST'))
})
test('Guadalupe has a west-side southbound bus lane from Eleventh down to Third', () => {
  const ids = []
  for (const r of streets) {
    const lane = busLane(sideIndex(raw.roads[r.id]), 12, 96)
    if (!lane) continue
    assert.equal(r.name, 'GUADALUPE ST')
    assert.equal(r.direction, -1)
    assert.equal(r.bike, 1)
    assert.equal(lane.reverse, true)
    assert.ok(lane.inner > 0)
    const ink: number[][] = []
    busStencil(lane, (s, d, t, e) => ink.push([s, d], [t, e]))
    assert.ok(ink[1][0] < ink[0][0])
    for (const [s, d] of ink) {
      assert.ok(s >= lane.first && s <= lane.last)
      assert.ok(d > lane.inner && d < lane.inner + r.span)
    }
    ids.push(r.id)
  }
  assert.deepEqual(ids, [242, 390, 473, 515, 604, 632, 762, 1246])
})
test('Hold the eastern Fourth Street curb pinch and preserve the widened Eleventh edge', () => {
  const r = display.roads[1055],
    fit = paving(r)!
  const [[x, z], [X, Z]] = r.p
  const n = Math.hypot(X - x, Z - z)
  for (const [u, v] of [
    [247, 1013.1],
    [255, 1007.6],
    [270, 1013.4],
    [298, 1007.2],
  ]) {
    const [px, pz] = avenue(u, v)
    const s = ((px - x) * (X - x) + (pz - z) * (Z - z)) / n
    const d = ((px - x) * (Z - z) - (pz - z) * (X - x)) / n
    assert.ok(Math.abs(fit.offset(s, -r.w / 2) - d) < 0.55, [u, v, d, fit.offset(s, -r.w / 2)].join())
  }
  assert.equal(display.roads[833].w, 15.8)
  assert.equal(display.roads[107].w, 20.5)
})

test('Mapped trees clear the old library walls and retain the three measured crowns', () => {
  const library = raw.buildings.find((b) => b.id === '502652')!
  const crown = mappedCrowns(raw.trees)
  const near = display.trees!.filter(([x, z]) => {
    const [u, v] = inAvenue(x, z)
    return ((u > -414 && u < -409) || (u > -456 && u < -453)) && v > 473 && v < 481
  })
  assert.equal(near.length, 3)
  for (const row of near) {
    const tree = crown(row)
    assert.equal(tree.length, 5)
    assert.ok(!within(tree[0], tree[1], library.p, 0.9))
  }
  for (const a of near) {
    for (const b of near) if (a !== b) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 2.5)
  }
})
