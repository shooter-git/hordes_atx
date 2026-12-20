import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { readFileSync } from 'node:fs'
import { westTenthNorth } from '../src/westTenthNorth'
import {
  entries,
  entryPoint,
  forms,
  mass,
  isWestTenthNorth,
  westTenthNorthWalk,
  westTenthNorthPosts,
  westTenthNorthPlates,
} from '../src/westTenthNorthPlan'
import { inAvenue } from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import type { World } from '../src/world'
import { city, pos, down } from './lavacaChecks'
const { buildings }: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const group = buildings.filter((b) => isWestTenthNorth(b.id))
const samples: Record<string, number[][]> = {
  '507697': [
    [-800, 252.42, 35.47],
    [-788.82, 267, 29.11],
  ],
  '653326': [
    [-798, 276.91, 31.68],
    [-804, 274.79, 30.87],
  ],
  '732931': [
    [-773.93, 258.23, 36.21],
    [-772.41, 247.12, 29.95],
  ],
  '655063': [
    [-758.49, 247.17, 31.52],
    [-757.03, 256.7, 32.55],
  ],
  '593943': [
    [-730.7, 252.51, 35.32],
    [-735.11, 252.68, 36.81],
    [-725.25, 256.48, 30.55],
  ],
  '661156': [[-745.54, 264.96, 29.02]],
  '551727': [
    [-736.18, 278.82, 35.23],
    [-734.7, 273.01, 30.38],
    [-728.17, 276.6, 30.03],
  ],
  '592609': [[-759.13, 283.53, 33.04]],
}
test('Block 0218 north has eight independent plans and six approaches', () => {
  assert.deepEqual(group.map((b) => b.id).sort(), Object.keys(samples).sort())
  assert.equal(Object.keys(entries).length, 6)
  for (const b of group) {
    for (const [p, floor, H] of westTenthNorthPlates(b)) {
      assert.ok(p.length >= 3 && H > (floor ?? 23))
      const area = p.reduce(
        (s, [x, z], i) => s + (x * p[(i + 1) % p.length][1] - z * p[(i + 1) % p.length][0]) / 2,
        0
      )
      assert.ok(area < -0.25, b.id + ' area ' + area)
    }
  }
})
for (const b of group)
  for (const near of [false, true])
    test('North ' + b.id + ' roof and stoop ' + (near ? 'near' : 'far'), () => {
      const g = new Batch(),
        l = new Batch()
      westTenthNorth(b, g, city.ground, near, 0.5, l)
      assert.ok(g.idx.length / 3 < (near ? 6150 : 1950))
      for (const m of [g, l]) {
        assert.equal(m.pos.length, m.rgb.length)
        assert.equal(m.uv.length * 3, m.pos.length * 2)
        assert.ok(m.pos.every(Number.isFinite))
        assert.ok(m.uv.every(Number.isFinite))
        const vertex = (i: number) => new Vector3().fromArray(m.pos, m.idx[i] * 3)
        for (let j = 0; j < m.idx.length; j += 3) {
          const p = vertex(j)
          assert.ok(
            vertex(j + 1)
              .sub(p)
              .cross(vertex(j + 2).sub(p))
              .lengthSq() > 1e-10,
            'degenerate ' + j
          )
        }
      }
      const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
      const hit = (q: Vector3) => new Raycaster(q, down).intersectObject(mesh)[0]?.point.y
      for (const [u, v, y] of samples[b.id]) {
        const Y = hit(pos(u, v, 60))
        assert.ok(Math.abs(y - Y) < 0.051, [b.id, u, v, y, Y].join())
      }
      const s = entries[b.id]
      if (s) {
        const top = forms[b.id].floor
        const posts = westTenthNorthPosts(b)
        for (let i = -1; i < s.n; i++) {
          const [x, z] = entryPoint(s, 0, i === -1 ? -s.back * 0.42 : ((i + 0.5) * s.run) / s.n)
          const y = top - ((top - s.toe) * Math.max(0, i)) / s.n
          assert.ok(Math.abs(y - westTenthNorthWalk(x, z, s.toe)) < 0.002)
          assert.ok(Math.abs(y - hit(new Vector3(x, y + 0.28, z))) < 0.002)
          assert.ok(posts.every((p) => Math.hypot(p.x - x, p.z - z) > p.r + 0.36))
        }
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    })

test('Every upper and service wall meets a roof underside across the entire run', () => {
  for (const b of group)
    for (const { p, high } of mass(b)) {
      for (let i = 0; i < p.length; i++) {
        const [u, v] = inAvenue(...p[i]),
          [U, V] = inAvenue(...p[(i + 1) % p.length])
        const steps = Math.ceil(Math.hypot(U - u, V - v) / 0.075)
        for (let j = 0; j <= steps; j++) {
          const x = u + ((U - u) * j) / steps,
            z = v + ((V - v) * j) / steps
          const covered = forms[b.id].covers.some(
            ([w, n, e, s, h]) =>
              x >= w && x <= e && z >= n && z <= s && h > high - 0.44 && h <= high + 0.267
          )
          assert.ok(covered, [b.id, i, x, z].join())
        }
      }
    }
})
