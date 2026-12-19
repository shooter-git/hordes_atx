import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Raycaster, Mesh, MeshBasicMaterial, DoubleSide } from 'three'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import type { Building, World, Point } from '../src/world'
import { avenue } from '../src/avenuePlan'
import type { Ground, Plates } from '../src/lavacaDetails'
const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
export const city = new City(world)
function area(p: Point[]) {
  return p.reduce((s, [x, z], i) => {
    const [u, v] = p[(i + 1) % p.length]
    return s + (x * v - z * u) / 2
  }, 0)
}
export function pos(u: number, v: number, y: number) {
  const [x, z] = avenue(u, v)
  return new Vector3(x, y, z)
}
export const down = new Vector3(0, -1, 0)
export function checkBlocks(
  ids: Record<string, number[][]>,
  limits: Record<string, number[]>,
  match: (id: string) => boolean,
  plan: (b: Building) => Plates,
  geometry: (b: Building, g: Batch, ground: Ground, near: boolean, probe: number, l: Batch) => void,
  displays: (b: Building, g: Batch, ground: Ground) => void,
  extra: (id: string, hit: (u: number, v: number, h?: number, d?: Vector3) => number) => void,
  ground: Ground = city.ground
) {
  const selected = world.buildings.filter((b) => match(b.id))
  test('City perimeter and positive thickness ' + selected.map((b) => b.id).join(', '), () => {
    assert.deepEqual(selected.map((b) => b.id).sort(), Object.keys(ids).sort())
    assert.deepEqual(plan(world.buildings.find((b) => !match(b.id))!), [])
    for (const b of selected) {
      const q = plan(b)
      for (const [p, h, H] of q) {
        assert.ok(area(p) < -1, b.id + ' area ' + area(p))
        if (h !== null) assert.ok(H > h)
      }
      const low = q.filter(([, h]) => h === null)
      const total = low.reduce((n, [p]) => n + area(p), 0)
      assert.ok(
        Math.abs(total - area(b.p) - (limits[b.id][3] ?? 0)) < 0.012,
        [b.id, total, area(b.p)].join()
      )
      for (const pt of b.p) assert.ok(q.some(([r]) => r.includes(pt)))
    }
  })
  for (const b of selected)
    for (const near of [false, true])
      test(b.id + ' roof samples, probes and mesh limits ' + (near ? 'near' : 'far'), () => {
        const g = new Batch(),
          l = new Batch(),
          d = new Batch()
        geometry(b, g, ground, near, 73 / 65536, l)
        displays(b, d, ground)
        assert.ok(g.idx.length / 3 <= limits[b.id][+near], 'triangles ' + g.idx.length / 3)
        assert.equal(d.idx.length / 3, limits[b.id][2])
        assert.ok(l.idx.length / 3 <= 200)
        for (let i = 0; i < d.uv.length; i += 2) assert.ok(d.uv[i] >= -512 && d.uv[i] < -460)
        for (const m of [g, l, d]) {
          assert.equal(m.pos.length, m.rgb.length)
          assert.equal(m.uv.length * 3, m.pos.length * 2)
          assert.ok(m.pos.every((n) => Number.isFinite(n) && Math.abs(n) < 1180))
          assert.ok(m.uv.every(Number.isFinite))
          const vertex = (i: number) => new Vector3().fromArray(m.pos, m.idx[i] * 3)
          for (let i = 0; i < m.idx.length; i += 3) {
            const a = vertex(i),
              b = vertex(i + 1),
              c = vertex(i + 2)
            assert.ok(b.sub(a).cross(c.sub(a)).lengthSq() > 1e-9, 'collapsed triangle ' + i / 3)
          }
        }
        let count = 0
        for (let i = 0; i < g.uv.length; i += 2)
          if (g.uv[i] < -5000) {
            assert.equal(Math.floor(g.uv[i + 1] / 128), 74)
            count++
          }
        assert.ok(count > 0)
        const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide })),
          ray = new Raycaster()
        function hit(u: number, v: number, h = 250, d = down) {
          ray.set(pos(u, v, h), d)
          return ray.intersectObject(mesh)[0]?.point.y
        }
        for (const [u, v, y] of ids[b.id]) {
          const Y = hit(u, v)
          assert.ok(Math.abs(y - Y) < 0.002, [u, v, y, Y].join())
        }
        extra(b.id, hit)
        mesh.geometry.dispose()
        mesh.material.dispose()
      })
}
