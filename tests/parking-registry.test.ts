import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Batch } from '../src/mesh'
import { openParking } from '../src/parkingCuts'
import {
  parkingGrid,
  parkingMove,
  parkingSolid,
  rampCenter,
  walkParking,
  gateFloor,
} from '../src/parkingPlan'
import { parkingSites, parkingPoint, parkingLocal } from '../src/parkingSites'
import { countyGarage } from '../src/garagePlan'
import { city } from './lavacaChecks'
import type { Body } from '../src/sim'

test('Every surveyed structure is represented once and all its mapped levels can be traversed', () => {
  const keys = readFileSync('docs/parking-audit.csv', 'utf8')
    .trim()
    .split('\n')
    .slice(1)
    .map((row) => row.split(',')[0])
  const ids = [countyGarage, ...parkingSites.map((p) => p.id)]
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(ids.sort(), keys.sort())
  for (const p of parkingSites) {
    const entry = gateFloor(p, city.ground)
    const [x, z] = parkingPoint(p, p.gate, 0)
    const actor: Body = { x, y: entry, z, id: 'patrol', yaw: 0, hp: 100, inside: '', speed: 0, roof: '' }
    const [center, back] = [rampCenter(p), p.length - 2.5]
    // Freeze the sampled sill as the sole exterior reference for the
    // internal sweep. Real approaches are covered by the gate harness.
    const ground = () => entry
    function leg(u: number, v: number, k: number) {
      const [a, b] = parkingPoint(p, u, v)
      const n = Math.ceil(Math.hypot(a - actor.x, b - actor.z) / 0.147)
      const dx = (a - actor.x) / n,
        dz = (b - actor.z) / n
      for (let i = 0; i < n; i++) {
        const old = actor.y
        parkingMove(p, actor, dx, dz, ground)
        if (Math.abs(actor.y - old) > 0.16) assert.fail('floor step at ' + p.id)
      }
      assert.ok(
        Math.hypot(actor.x - a, actor.z - b) < 0.001,
        p.id + ' stopped before ' + [u, v] + ' at ' + parkingLocal(p, actor.x, actor.z)
      )
      if (v >= (p.apron ?? 3))
        assert.ok(Math.abs(actor.y - (p.base + k * p.rise)) < 0.001, p.id + ' deck ' + k)
    }
    const street = p.entryLevel ?? 0
    leg(p.gate, 4, street)
    leg(0, 4, street)
    leg(0, back, street)
    leg(0, 4, street)
    function up(k: number) {
      leg(center, 4, k - 1)
      leg(center, back, k)
      leg(0, back, k)
      leg(0, 4, k)
    }
    function down(k: number) {
      leg(0, back, k)
      leg(center, back, k)
      leg(center, 4, k - 1)
      leg(0, 4, k - 1)
    }
    for (let k = street; k > 0; k--) down(k)
    for (let k = 1; k < p.levels; k++) up(k)
    for (let k = p.levels - 1; k > street; k--) down(k)
    leg(p.gate, 4, street)
    leg(p.gate, 0.03, street)
    for (const u of parkingGrid(p).columns)
      for (const v of parkingGrid(p).rows) {
        assert.ok(parkingSolid(p, u, v, p.base + 1.5, entry))
        assert.equal(walkParking(p, u, v, p.base, entry), undefined)
      }
  }
})

test('Saw cuts preserve material channels, skip occlusion only on intersected walls and open the gate', () => {
  const p = parkingSites[0]
  const g = new Batch()
  const point = (offset: number, h: number): [number, number, number] => {
    const [x, z] = parkingPoint(p, p.gate + offset, 0)
    return [x, h + p.base, z]
  }
  for (const [a, b] of [
    [-6, 6],
    [8, 11],
  ])
    g.quad(point(a, -1), point(b, -1), point(b, 5), point(a, 5), 0x965555)
  const parcel = g.uv.map((_, i) => (i % 2 ? 23 : 64))
  const cuts = openParking(g, [p], () => p.base, parcel, true)
  assert.deepEqual(cuts, { count: 8, open: new Map([[0, [p]]]) })
  assert.equal(g.uv.length, parcel.length)
  assert.equal(g.pos.length, g.rgb.length)
  assert.ok(parcel.every((s, i) => s === (i % 2 ? 23 : 64)))
  for (let i = 0; i < g.idx.length; i += 3) {
    let x = 0,
      y = 0,
      z = 0
    for (const index of g.idx.slice(i, i + 3)) {
      x += g.pos[3 * index]
      y += g.pos[3 * index + 1]
      z += g.pos[3 * index + 2]
    }
    const [u] = parkingLocal(p, x / 3, z / 3)
    assert.ok(
      Math.abs(u - p.gate) >= p.span / 2 - 1e-6 || y / 3 <= p.base || y / 3 >= p.base + p.rise - 0.23
    )
  }
})
