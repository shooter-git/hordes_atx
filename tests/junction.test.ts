import { signsFor } from '../src/streetSigns'
import { cut } from '../src/roadJoin'
import { paving } from '../src/pavedEdges'
import { direction, surveyNode } from '../src/northStreets'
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
  const planted = streetTrees(w, city)
  const occupied = planted.slice()
  const paths = registerPedestrians(w, planted, occupied)
  const signs = signsFor(w, city, occupied)
  // Road, approach sign, City signal, and whether traffic travels out of
  // this crossing on that road. The opposite direction only paints a stop.
  const corners = new Map<string, [number, boolean]>([
    ['53:1', [256, true]],
    ['470:-1', [317, false]],
    ['494:-1', [147, true]],
    ['546:-1', [296, false]],
    ['610:1', [316, true]],
    ['762:1', [272, false]],
    ['800:1', [286, false]],
    ['800:-1', [287, true]],
    ['802:1', [300, true]],
    ['833:1', [251, true]],
  ])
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
        if ([479, 481, 870, 1040].includes(w.roads.indexOf(r))) {
          assert.ok(!city.blocked(px, pz, 0.21) && !city.wet(px, pz), [r.name, px, pz].join())
        }
        const corner = w.roads.indexOf(r) + ':' + arm.sign
        const expected = corners.get(corner)
        if (expected) {
          assert.ok(
            table.some(([e, s, id]) => e === nx && s === nz && id === expected[0]),
            corner
          )
          assert.equal(!direction(r) || direction(r) === arm.sign, expected[1], corner)
          assert.ok(!city.blocked(px, pz, 0.36) && !city.wet(px, pz), corner)
          assert.ok(
            signs.every(([x, z]) => Math.hypot(px - x, pz - z) > 0.78),
            corner
          )
          // Check the full foot of the mast, including the fitted curb of
          // its own road and the adjacent sidewalk, trunks and lamps.
          for (let j = 0; j < 12; j++) {
            const angle = (j * Math.PI) / 6
            const X = px + 0.124 * Math.cos(angle),
              Z = pz + 0.124 * Math.sin(angle)
            assert.ok(!inLane(w, X, Z) && !inLane(paths, X, Z), corner)
          }
          const join = cut(r, i),
            profile = paving(r)
          assert.ok(Math.abs(arm.end - arm.start - arm.sign * 2.7) < 1e-6)
          // At Sixth the north flare reaches the edge of Guadalupe.
          // Check the full width of the return on this fitted approach.
          const reach = r.w / 2 - (corner === '802:1' ? 0.05 : 0.48)
          for (const t of [arm.start, (arm.start + arm.end) / 2, arm.end]) {
            for (let j = -12; j <= 12; j++) {
              const d = (reach * j) / 12
              const [X, , Z] = at(t + join(t, d), profile?.offset(t, d) ?? d)
              assert.ok(!inLane(w, X, Z, r), [corner, t, d].join())
            }
          }
          corners.delete(corner)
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
  assert.deepEqual([...corners.keys()], [])
  // Fitting the north arm of West Seventh clears the mast at City node 290.
  assert.ok(poles.some(([x, z]) => Math.hypot(x + 580.406, z - 511.62) < 0.02))
  assert.equal(poles.length, 679)
  for (const s of ['-662.1,1947.8', '-271.3,735.7', '-107.1,216.1']) assert.ok(locations.has(s))
  console.log('Mapped visible junctions', locations.size, 'approaches', poles.length)
})
