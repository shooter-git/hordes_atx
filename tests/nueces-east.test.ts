import assert from 'node:assert/strict'
import test from 'node:test'
import { Mesh, DoubleSide, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue } from '../src/avenuePlan'
import { nuecesEast } from '../src/nuecesEast'
import {
  isNuecesEast,
  nuecesEastPlates,
  nuecesStoops,
  nuecesRails,
  profiles,
  steps,
} from '../src/nuecesEastPlan'
import { city, pos, down } from './lavacaChecks'
import type { Point } from '../src/world'

// Interior stations from the 2017 class 6 height bands, in metres.
// Two ridges on 509 and at 1107, the Tucker crossing, both shallow
// hipped roofs facing Nueces, the detached roof and 1101's east hip.
const stations: Record<string, number[][]> = {
  '507730': [
    [-585.4, 126.88, 33.05],
    [-582.2, 136, 33.02],
  ],
  '508033': [
    [-581, 162, 30.7],
    [-579, 153.53, 32.04],
  ],
  '568565': [
    [-582.45, 178, 32.74],
    [-571.9, 182.56, 32.74],
  ],
  '696837': [[-578, 199.28, 28.1]],
  '550196': [[-566, 197, 27.49]],
  '462804': [
    [-581, 216.54, 27.89],
    [-561, 213.66, 27.52],
  ],
}
const sites = city.world.buildings.filter((b) => isNuecesEast(b.id))
const area = (p: Point[]) =>
  p.reduce((s, [x, z], i) => {
    const [a, b] = p[(i + 1) % p.length]
    return s + (x * b - z * a) / 2
  }, 0)
test('Nueces east sheets retain the six City footprints and positive roof volumes', () => {
  assert.deepEqual(sites.map((b) => b.id).sort(), Object.keys(stations).sort())
  assert.deepEqual(nuecesEastPlates({ ...sites[0], id: '0' }), [])
  for (const b of sites) {
    const q = nuecesEastPlates(b)
    assert.deepEqual(
      q.filter(([, y]) => y === null).map(([p]) => p),
      [b.p]
    )
    for (const [p, y, h] of q) {
      assert.ok(area(p) < -0.1)
      if (y !== null) assert.ok(y < h)
    }
  }
})
for (const near of [false, true])
  test('Nueces east roof samples, detached walls and stairs ' + (near ? 'near' : 'far'), () => {
    for (const b of sites) {
      const g = new Batch(),
        light = new Batch()
      nuecesEast(b, g, city.ground, near, 73 / 65536, light)
      assert.ok(g.idx.length / 3 <= (near ? 3400 : 1530), b.id + ' triangles ' + g.idx.length / 3)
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
          assert.ok(
            g.pos[i + 1] > city.ground(g.pos[i], g.pos[i + 2]) + 0.068,
            'buried pane ' + b.id
          )
          panes++
        }
      if (b.id !== '550196') assert.ok(panes > 0)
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
      if (steps[b.id]) {
        const [u, v, , d, toe, n] = steps[b.id],
          top = profiles[b.id].sill
        for (let j = 0; j < n; j++) {
          const a = u - ((j + 0.5) * d) / n
          const y = nuecesStoops(...avenue(a, v), toe)
          const step = hit(a, v, top + 0.61)
          assert.ok(Math.abs(y - step) < 0.131, [b.id, j, y, step].join())
        }
        const [x, z] = avenue(u + 0.22, v)
        assert.equal(nuecesStoops(x, z, toe), top)
        assert.ok(Math.abs(hit(u + 0.22, v, top + 0.61) - top) < 0.007)
        assert.equal(nuecesStoops(...avenue(u - d - 0.5, v), toe), toe)
      }
      if (b.id === '508033')
        for (let v = 158.3; v < 162.7; v += 0.13) {
          const h = hit(-589.215, v, 26.08)
          assert.ok(Math.abs(h - nuecesStoops(...avenue(-589.215, v), 24)) < 0.013)
        }
      if (b.id === '568565')
        for (let j = 0; j < 16; j++) {
          const v = 181.06 - (0.5 + j) * 0.26
          const h = hit(-565.95, v, 27.44)
          assert.ok(Math.abs(h - nuecesStoops(...avenue(-565.95, v), 24)) < 0.052)
        }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  })

test('Railings stop side approaches and leave the blue house turn clear', () => {
  const posts = nuecesRails()
  const clear = (u: number, v: number) => {
    const [x, z] = avenue(u, v)
    return posts.every((p) => Math.hypot(x - p.x, z - p.z) > 0.35 + p.r)
  }
  for (const id of ['507730', '508033', '568565']) {
    const [u, v, w, d] = steps[id]
    for (let i = 0; i <= 20; i++) {
      const a = u - (d * i) / 20
      assert.ok(clear(a, v))
      for (const s of [-1, 1]) assert.ok(!clear(a, v + s * (w / 2 - 0.058)))
    }
  }
  for (let v = 158.24; v < 162.52; v += 0.05) assert.ok(clear(-589.21, v))
  assert.ok(!clear(-589.68, 161.71))
  assert.ok(!clear(-589.21, 162.917))
  assert.ok(!clear(-565.42, 178.3))
  const stack = nuecesEastPlates(sites.find((b) => b.id === '507730')!).at(-1)!
  assert.equal(stack[2], 33.1645)
})

test('Tucker rear rails stop ground and landing approaches while keeping the stair clear', () => {
  const grade = 24.41
  const support = (u: number, v: number) => nuecesStoops(...avenue(u, v), grade)
  const posts = nuecesRails().map((p) => ({ ...p, y: nuecesStoops(p.x, p.z, grade) }))
  const obstructed = (u: number, v: number, y: number) => {
    const [x, z] = avenue(u, v)
    return posts.some((p) => Math.abs(p.y - y) <= 2.5 && Math.hypot(p.x - x, p.z - z) < 0.35 + p.r)
  }
  for (const u of [-566.21, -565.99, -565.9]) {
    for (let v = 176.8; v < 182.1; v += 0.05) assert.ok(!obstructed(u, v, support(u, v)))
    assert.equal(support(u, 182.76), grade)
    assert.ok(obstructed(u, 182.76, grade))
    assert.ok(obstructed(u, 182.36, 27.26))
  }
  for (const v of [177, 179.1, 181.2, 181.95, 182.45]) {
    assert.equal(support(-565.22, v), grade)
    assert.ok(obstructed(-565.22, v, grade))
    assert.ok(obstructed(-565.62, v, support(-565.99, v)))
  }
})
