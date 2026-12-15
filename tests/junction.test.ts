import { surveyNode } from '../src/northStreets'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import type { World, Road } from '../src/world'
import { paintBounds, approaches, registerPedestrians, mast } from '../src/junction'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets, paintSixth } from '../src/streetProfiles'
import { Batch } from '../src/mesh'
import { City } from '../src/city'
import { streetTrees } from '../src/trees'
import table from '../src/data/signals.json'

test('road paint clears crossing widths, including oblique junctions, without cutting bridge or path continuations', () => {
  const road: Road = {
    p: [
      [0, 0],
      [80, 0],
    ],
    w: 12,
  }
  const roads: Road[] = [
    road,
    {
      p: [
        [0, 0],
        [0, 20],
      ],
      w: 16,
    },
    {
      p: [
        [80, 0],
        [90, 10],
      ],
      w: 8,
    },
    {
      p: [
        [80, 0],
        [80, 14],
      ],
      w: 40,
      bridge: 4,
    },
    {
      p: [
        [0, 0],
        [0, -10],
      ],
      w: 20,
      foot: true,
    },
  ]
  const w = { roads } as World
  const b = paintBounds(w, road, 1)
  assert.equal(b.from, 8.42)
  assert.ok(Math.abs(80 - b.to - (4 * Math.sqrt(2) + 6 + 0.42)) < 1e-6)
  assert.deepEqual(paintBounds(w, roads[3], 1), { from: 0, to: 14 })
  assert.equal(approaches(w, road, 1).start, undefined)
  const straight: Road = {
    p: [
      [0, 0],
      [-50, 0],
    ],
    w: 20,
  }
  assert.equal(paintBounds({ roads: [road, straight] } as World, road, 1).from, 0)
})

test('City signal nodes drive far-side lights and stay out of mapped lanes, paths and tree beds', () => {
  const original: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const w = profileStreets(clearRoads(original), original)
  const city = new City(original)
  city.addAccess()
  const paths = registerPedestrians(w, streetTrees(w, city))
  const locations = new Set<string>(),
    poles: number[][] = []
  assert.equal(table.length, 202)
  assert.equal(new Set(table.map((row) => row[2])).size, 202)
  assert.ok(table.every((row) => row[3] <= 5))
  for (const r of w.roads) {
    if (r.bridge != null || r.foot || r.w < 6 || paintSixth(r, new Batch(), () => 0)) continue
    for (let i = 1; i < r.p.length; i++) {
      const [x, z] = r.p[i - 1],
        [a, b] = r.p[i],
        phi = Math.atan2(a - x, b - z)
      const { from, to, start, end } = approaches(w, r, i)
      assert.ok(to >= from)
      for (const arm of [start, end]) {
        if (!arm) continue
        const [nx, nz] = surveyNode(r.p[i - (arm === start ? 1 : 0)])
        assert.ok(table.some(([e, s]) => e === nx && s === nz))
        locations.add(nx + ',' + nz)
        const at = (t: number, h: number, y = 0): [number, number, number] => [
          x + t * Math.sin(phi) + h * Math.cos(phi),
          y,
          z + t * Math.cos(phi) - h * Math.sin(phi),
        ]
        const [px, , pz] = at(arm.post, arm.side)
        assert.ok(arm.sign * arm.side < 0)
        assert.ok(!inLane(w, px, pz, r) && !inLane(paths, px, pz))
        assert.ok(!poles.some(([u, v]) => (u - px) ** 2 + (v - pz) ** 2 < 0.55 ** 2))
        if ([479,481,870,1040].includes(w.roads.indexOf(r))) {
          assert.ok(!city.blocked(px,pz,.21) && !city.wet(px,pz), [r.name,px,pz].join())
        }
        poles.push([px, pz])
        const solid = new Batch(),
          light = new Batch()
        mast(solid, light, at, arm, phi, r.name)
        if (r.name === 'CONGRESS AVE') {
          for (const batch of [solid, light]) {
            for (let j = 0; j < batch.pos.length; j += 3) {
              const offset = (batch.pos[j] - x) * Math.cos(phi) - (batch.pos[j + 2] - z) * Math.sin(phi)
              assert.ok(offset * Math.sign(arm.side) > 1.9)
            }
          }
        }
        assert.ok(solid.pos.every(Number.isFinite) && light.pos.every(Number.isFinite))
        assert.equal((solid.idx.length + light.idx.length) / 3, 196)
        assert.equal(light.pos.length, 180)
      }
    }
  }
  assert.equal(locations.size, 201)
  console.log(
    'No mast placed',
    table.filter(([x, z]) => !locations.has(x + ',' + z))
  )
  assert.equal(poles.length, 676)
  for (const s of ['-662.1,1947.8', '-271.3,735.7', '-107.1,216.1']) assert.ok(locations.has(s))
  console.log('Mapped visible junctions', locations.size, 'approaches', poles.length)
})
