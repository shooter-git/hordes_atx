import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { secondArrival, secondArrivalRoad } from '../src/secondArrival'
import { arrival, facadePosts } from '../src/secondEastPlan'

// OSM service ways 1034698227 → 1034698225 → 1034698228.
const path = [
  [59.61, 1221.02],
  [58.37, 1215.31],
  [57.84, 1214.18],
  [57.09, 1212.58],
  [56.44, 1211.93],
  [56.08, 1211.58],
  [55.24, 1211],
  [54.11, 1210.55],
  [8.66, 1209.69],
  [7.6, 1209.7],
  [6.38, 1209.87],
  [5.07, 1210.54],
  [4.46, 1211.07],
  [4.03, 1211.48],
  [2.73, 1214.09],
  [1.96, 1215.64],
  [0.32, 1220.67],
]
// Deliberate nonuniform slope to exercise independent pavement samples.
function ground(x: number, z: number) {
  const [u, v] = inAvenue(x, z)
  return 12.9 + 0.0019 * u + 0.005 * (1216 - v) + 0.077 * Math.sin(0.115 * u)
}
const pavement = new Batch(),
  g = new Batch(),
  lights = new Batch()
secondArrivalRoad(pavement, ground)
secondArrival(g, lights, ground)
test('Hotel drive uses asphalt in both detail levels and small jointed pavers close up', () => {
  for (const [b, budget] of [
    [pavement, 640],
    [g, 4100],
    [lights, 158],
  ] as [Batch, number][]) {
    assert.ok(b.idx.length > 0 && b.idx.length / 3 < budget)
    assert.ok(b.pos.every(Number.isFinite))
    assert.ok(b.uv.every(Number.isFinite))
    assert.equal(b.pos.length, b.rgb.length)
    assert.equal(b.uv.length * 3, b.pos.length * 2)
    for (let i = 0; i < b.idx.length; i += 3) {
      const [a, p, q] = b.idx.slice(i, i + 3).map((k) => new Vector3().fromArray(b.pos, k * 3))
      const normal = p.sub(a).cross(q.sub(a))
      assert.ok(normal.lengthSq() > 1e-14)
      if (b === pavement) assert.ok(normal.y > 0)
    }
  }
  assert.ok(g.uv.some((u) => u > 1000 && u < 3000))
  assert.ok(g.uv.some((u) => u > 3000 && u < 4000))
  assert.ok(pavement.uv.every((u) => Math.abs(u) < 900))
})
for (const [name, b] of [
  ['asphalt', pavement],
  ['near', g],
] as const)
  test('OSM arrival loop, sidewalk and lobby clearance for ' + name, () => {
    const m = new Mesh(b.geo(), new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster(),
      down = new Vector3(0, -1, 0)
    function top(u: number, v: number) {
      const [x, z] = avenue(u, v)
      const y = ground(x, z)
      ray.set(new Vector3(x, y + 4, z), down)
      const hit = ray.intersectObject(m)[0]
      return hit ? hit.point.y - y : undefined
    }
    let samples = 0
    for (let i = 1; i < path.length; i++) {
      const [a, b] = path[i - 1],
        [u, v] = path[i],
        L = Math.hypot(u - a, v - b)
      for (let t = 0; t < L; t += 0.372)
        for (const d of [-1.525, 0, 1.525]) {
          const x = a + ((u - a) * t - (v - b) * d) / L,
            z = b + ((v - b) * t + (u - a) * d) / L
          if (z > (x < 20 ? 1216.076 + 0.0095 * x : 1216.64)) continue
          const h = top(x, z)
          assert.ok(h && h > 0.088 && h < 0.165, [x, z, h, d].join())
          samples++
        }
    }
    assert.ok(samples > 430)
    // Confirm no break immediately at or within the curb transitions.
    for (const [start, end, v] of [
      [-0.38, 4.9, 1216.075],
      [55.51, 60.98, 1216.63],
    ]) {
      for (let x = start; x < end; x += 0.212) {
        const y = top(x, v + (x < 20 ? 0.0095 * x : 0))
        assert.ok(y && y > 0.09 && y < 0.114, [x, v, y].join())
      }
    }
    for (let x = -19.09; x < 61.21; x += 0.325) {
      const y = top(x, 1213.15)
      assert.ok(!y || y < 0.17, [x, y].join())
    }
    for (let i = 1; i < facadePosts.length; i++) {
      const u = (facadePosts[i] + facadePosts[i - 1]) * 0.5
      for (let v = arrival.lobby + 0.32; v < 1209.2; v += 0.488) {
        const y = top(u, v)
        assert.ok(y && y > 0.051 && y < 0.17, [u, v, y].join())
      }
    }
    if (name === 'near') {
      for (const [u, v] of [
        [-18.1, 1212.2],
        [-13.64, 1214.76],
        [facadePosts[0] + 0.85, 1206.41],
      ])
        assert.ok(top(u, v)! > 0.74)
    }
    m.geometry.dispose()
    m.material.dispose()
  })
