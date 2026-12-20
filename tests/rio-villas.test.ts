import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { within } from '../src/city'
import { avenueGrade } from '../src/avenueGrade'
import { avenue } from '../src/avenuePlan'
import { rioVillas } from '../src/rioVillas'
import {
  porchBase,
  isRioVilla,
  rioVillaPlates,
  rioVillaWalk,
  rioVillaPosts,
  villas,
  original,
  link,
  well,
  stoops,
} from '../src/rioVillasPlan'
import { city, pos, down } from './lavacaChecks'
import type { Point } from '../src/world'

// Roof stations in the 2017 strip, including a low section outside
// the City polygon on the street side of the Hatzfeld House.
const stations: Record<string, number[][]> = {
  '507823': [
    [-687.635, 203.1, 36.08],
    [-689.41, 211.12, 34.69],
  ],
  '588678': [
    [-650.9, 210.52, 32.89],
    [-644.55, 208.74, 32.2],
  ],
  '699100': [
    [-669.31, 193.13, 32.49],
    [-666.5, 204.78, 29.01],
  ],
  '502450': [
    [-631.23, 211, 29.97],
    [-628.74, 212.35, 31.2],
  ],
  '486760': [
    [-619, 180.8, 31.92],
    [-620, 194.89, 32.1],
    [-623.3, 186.1, 30.82],
  ],
  '506281': [[-662.31, 180.7, 31.43]],
  '614706': [[-681.35, 184.88, 32.07]],
  '700214': [[-692.56, 177.46, 32.89]],
}
const sites = city.world.buildings.filter((b) => isRioVilla(b.id))
// Match Downtown's bilinear terrain and local grade. City.ground also
// supports walkers on the exterior stair above the porch approaches.
function grade(x: number, z: number) {
  const { x: x0, z: z0, step, cols, heights } = city.world.terrain
  const a = (x - x0) / step,
    b = (z - z0) / step,
    i = Math.floor(a) + cols * Math.floor(b)
  const row = (j: number) => heights[j] * (1 - (a % 1)) + heights[j + 1] * (a % 1)
  return avenueGrade(x, z, row(i) * (1 - (b % 1)) + row(i + cols) * (b % 1))
}
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [a, b] = p[(i + 1) % p.length]
    return s + (x * b - z * a) / 2
  }, 0)
test('Rio Grande south sheets retain the eight City footprints and positive roof volumes', () => {
  assert.deepEqual(sites.map((b) => b.id).sort(), Object.keys(stations).sort())
  assert.deepEqual(rioVillaPlates({ ...sites[0], id: '0' }), [])
  for (const b of sites) {
    const q = rioVillaPlates(b)
    assert.deepEqual(
      q.filter(([, y]) => y === null).map(([p]) => p),
      b.id === '699100' ? [b.p, original, link] : b.id === '588678' ? [b.p, porchBase] : [b.p]
    )
    for (const [p, y, h] of q) {
      assert.ok(area(p) < -0.1)
      if (y !== null) assert.ok(y < h)
    }
  }
})
for (const near of [false, true])
  test(
    'Rio Grande south roof samples, detached walls and stairs ' + (near ? 'near' : 'far'),
    () => {
      for (const b of sites) {
        const g = new Batch(),
          light = new Batch()
        rioVillas(b, g, grade, near, 73 / 65536, light)
        assert.ok(g.idx.length / 3 <= (near ? 3700 : 1810), b.id + ' triangles ' + g.idx.length / 3)
        assert.ok(light.idx.length / 3 <= 12)
        for (const m of [g, light]) {
          assert.equal(m.pos.length, m.rgb.length)
          assert.equal(m.pos.length * 2, m.uv.length * 3)
          assert.ok(m.pos.every(Number.isFinite) && m.uv.every(Number.isFinite))
          const vertex = (i: number) => new Vector3().fromArray(m.pos, m.idx[i] * 3)
          for (let i = 0; i < m.idx.length; i += 3) {
            const a = vertex(i),
              d = vertex(i + 1),
              c = vertex(i + 2)
            assert.ok(
              d.sub(a).cross(c.sub(a)).lengthSq() > 1e-9,
              'collapsed ' + b.id + ' triangle ' + i / 3
            )
          }
        }
        let panes = 0
        for (let k = 0; k < g.uv.length; k += 2)
          if (g.uv[k] < -5000) {
            assert.equal(Math.floor(g.uv[k + 1] / 128), 74)
            const i = k * 1.5
            assert.ok(g.pos[i + 1] > grade(g.pos[i], g.pos[i + 2]) + 0.068, 'buried pane ' + b.id)
            panes++
          }
        assert.ok(panes > 0)
        const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
          ray = new Raycaster()
        const hit = (u: number, v: number, h = 70) => {
          ray.set(pos(u, v, h), down)
          return ray.intersectObject(mesh)[0]?.point.y
        }
        for (const [u, v, y] of stations[b.id]) {
          const roof = hit(u, v)
          assert.ok(Math.abs(roof - y) < 0.081, [b.id, u, v, roof, y].join())
        }

        if (b.id === '588678')
          for (const [u, v] of [
            [-644.834, 203.353],
            [-651.13, 215.86],
          ]) {
            const plates = rioVillaPlates(b).filter(([p]) => within(...avenue(u, v), p))
            assert.ok(Math.abs(Math.max(...plates.map(([, , h]) => h)) - hit(u, v)) < 0.04)
            assert.ok(!plates.some(([, base, top]) => (base ?? 0) < 29.98 && top > 29.98))
          }
        const stair = stoops[b.id]
        if (stair) {
          const [u, v, , landing, d, , n] = stair,
            top = villas[b.id].sill
          for (let i = 0; i < n; i++) {
            const t = v + landing + ((i + 0.5) * d) / n,
              p = avenue(u, t)
            const h = rioVillaWalk(...p, grade(...p))
            assert.ok(Math.abs(hit(u, t, top + 0.47) - h) < 0.01, b.id + ' tread ' + i)
          }
          assert.ok(Math.abs(hit(u, v + 0.5, top + 0.47) - top) < 0.01, b.id + ' landing')
        }
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    }
  )
test('The three staircases have guarded flanks, clear centerlines and a continuous approach', () => {
  for (const b of sites) {
    const posts = rioVillaPosts(b)
    const clear = (u: number, v: number) => {
      const [x, z] = avenue(u, v)
      return posts.every((p) => Math.hypot(p.x - x, p.z - z) > 0.35 + p.r)
    }
    if (b.id === '699100') assert.ok(!clear(...well))
    if (b.id === '588678') for (let v = 215.51; v < 217.92; v += 0.12) assert.ok(!clear(-646.21, v))
    if (b.id === '502450') for (let v = 218.48; v < 220.16; v += 0.12) assert.ok(!clear(-625.11, v))
    if (!stoops[b.id]) continue
    const [u, v, width, landing, d] = stoops[b.id]
    let last = villas[b.id].sill
    for (let t = 0.45; t <= landing + d + 0.37; t += 0.06) {
      const p = avenue(u, v + t)
      const y = rioVillaWalk(...p, grade(...p))
      assert.ok(clear(u, v + t))
      assert.ok(Math.abs(y - last) < 0.074)
      last = y
      if (t < landing + d)
        for (const sign of [-1, 1]) assert.ok(!clear(u + (sign * width) / 2, v + t))
    }
  }
})

test('The east return foundation at 602 cannot be used for a spawn', () => {
  assert.ok(city.blocked(...avenue(-646.767, 217.206), 0.01))
  assert.ok(!city.blocked(...avenue(-653.53, 218.31), 0.35))
})
