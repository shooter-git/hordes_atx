import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { upperPaving, upperWalks } from '../src/upperPaving'
import type { Road } from '../src/world'

const ids = [
  '465443',
  '734968',
  '527540',
  '570316',
  '626371',
  '653216',
  '613254',
  '465188',
  '612995',
  '677777',
  '697223',
  '527903',
]
const grade = (x: number, z: number) => 12 + x * 0.012 - z * 0.033
function draw(owners: string[]) {
  const walk = new Batch(),
    parking = new Batch(),
    paint = new Batch()
  upperPaving(
    owners.map((id) => ({ id })),
    walk,
    parking,
    paint,
    grade
  )
  return { walk, parking, paint }
}
const all = draw(ids)
const material = new MeshBasicMaterial({ side: DoubleSide })
const pavement = [all.walk, all.parking].map((g) => new Mesh(g.geo(), material))
function rise(u: number, v: number) {
  const [x, z] = avenue(u, v),
    h = grade(x, z)
  const hits = new Raycaster(new Vector3(x, h + 1, z), new Vector3(0, -1, 0), 0, 1.5).intersectObjects(
    pavement
  )
  return hits.map((hit) => hit.point.y - h)
}
function check(u: number, v: number, height = 0.054) {
  const hits = rise(u, v)
  assert.ok(
    hits.some((y) => Math.abs(y - height) < 0.001),
    [u, v, hits].join('/')
  )
}
test('twelve stream owners emit independent meshes and small batches with upward winding', () => {
  const tiles = ids.map((id) => draw([id]))
  assert.ok(tiles.every((t) => t.walk.pos.length > 0))
  const foreign = draw(['620000'])
  for (const name of ['walk', 'parking', 'paint'] as const) {
    const g = all[name]
    assert.equal(foreign[name].pos.length, 0)
    assert.equal(
      tiles.reduce((n, t) => n + t[name].idx.length, 0),
      g.idx.length
    )
    assert.ok(g.idx.length > 0)
    for (let i = 0; i < g.idx.length; i += 3) {
      const [a, b, c] = g.idx.slice(i, i + 3).map((j) => 3 * j)
      const p = g.pos,
        y = (p[b + 2] - p[a + 2]) * (p[c] - p[a]) - (p[b] - p[a]) * (p[c + 2] - p[a + 2])
      assert.ok(y >= -1e-8, 'reversed pavement face')
      assert.ok(Number.isFinite(p[c + 1]))
    }
  }

  assert.ok(all.walk.idx.length + all.parking.idx.length + all.paint.idx.length < 70000)
})

test('covered drives reach the closed portals and the court paths remain separate', () => {
  for (const [u, v] of [
    [167.1, 284.5],
    [167.1, 291.8],
    [188.2, 411.7],
    [196, 417.5],
    [182.1, 546.7],
    [170.4, 551.1],
    [186.1, 699.2],
    [193.8, 701.25],
    [131.2, 710.54],
    [116.7, 712.4],
    [119.1, 849.2],
    [114, 851.4],
    [-214, 806.54],
    [-201.4, 428],
    [-245.32, 361.72],
    [150.7, 489],
    [138.8, 550.2],
    [134.22, 537.78],
    [147, 382],
    [158, 554],
    [154.85, 261.52],
    [154.85, 285],
    [129.83, 650.43],
  ])
    check(u, v)
  for (const [u, v] of [
    [-254.8, 700],
    [-221, 716],
    [-253.12, 836],
    [-242.1, 768.15],
    [-222.5, 550],
    [-254.1, 530.1],
    [-186.88, 525],
    [162, 314],
    [165.26, 282.44],
    [125.5, 815.71],
    [123.27, 849],
    [181.32, 699.88],
  ])
    assert.deepEqual(rise(u, v), [], [u, v].join('/'))
})
test('both ends of each through aisle and the overhead link remain continuous', () => {
  for (const [v, a, b] of [
    // Use the measured inner sidewalk edges. Beyond these extents the
    // integrated curb panels supply the paving through to both roads.
    [401.4, -261.8, -182.9],
    [510.12, -264, -182],
    [619.18, -261.65, -186.15],
    [295.1, 115.5, 194.05],
    [404.86, 114, 193.21],
    [512.07, 114, 195],
    [731.05, 114.74, 192.82],
    [839.18, 114.53, 193],
  ])
    for (let u = a; u <= b; u += 1.832) check(u, v)
  check(181.4, 511.1)
  check(181.4, 514.14)
})
test('only grass patches use the verge shader, including the pockets around the measured church walk', () => {
  const walk = pavement[0]
  for (const [u, v] of [
    [144.2, 540.1],
    [145.3, 549],
    [-199, 320.2],
    [120.7, 324.8],
    [142, 333.21],
    [-173.31, 282.4],
  ]) {
    const [x, z] = avenue(u, v)
    const hit = new Raycaster(new Vector3(x, grade(x, z) + 1, z), new Vector3(0, -1, 0)).intersectObject(
      walk
    )[0]
    assert.ok(hit && hit.uv && hit.uv.y > 20, [u, v].join('/'))
  }
  for (const [u, v] of [
    [133.38, 538],
    [139.2, 548.21],
    [154.7, 277.2],
    [117.5, 850.1],
    [112, 711.2],
  ]) {
    const [x, z] = avenue(u, v)
    const hit = new Raycaster(new Vector3(x, grade(x, z) + 1, z), new Vector3(0, -1, 0)).intersectObject(
      walk
    )[0]
    assert.ok(hit && hit.uv && hit.uv.y <= 20, [u, v].join('/'))
  }
  for (let j = 0; j < all.walk.idx.length; j += 3) {
    const modes = all.walk.idx.slice(j, j + 3).map((k) => all.walk.uv[2 * k + 1] > 20)
    assert.equal(new Set(modes).size, 1, 'mixed lawn and concrete triangle')
  }
})
test('parking paint stays on asphalt and clear of the entry aisles', () => {
  const ray = new Raycaster(),
    lot = pavement[1]
  const seen = new Set<string>()
  for (let i = 0; i < all.paint.pos.length; i += 3) {
    const [x, y, z] = all.paint.pos.slice(i, i + 3)
    const key = x + '/' + z
    if (seen.has(key)) continue
    seen.add(key)
    ray.set(new Vector3(x, y + 0.1, z), new Vector3(0, -1, 0))
    const hit = ray.intersectObject(lot)[0]
    assert.ok(hit && Math.abs(hit.distance - 0.123) < 0.001, inAvenue(x, z).join('/'))
  }
  assert.ok(seen.size > 500)
})
test('crossing Fifth in either direction retains only the outer sections of a walk', () => {
  const outside: Road = { w: 2, p: [avenue(-320, 425), avenue(-289, 446)] }
  const line: Road = { w: 2, p: [avenue(-243, 156), avenue(-243, 767), avenue(-243, 902)] }
  const reverse: Road = { ...line, p: [...line.p].reverse() }
  assert.equal(upperWalks([outside])[0], outside)
  for (const [r, expected] of [
    [line, [156, 237, 892, 902]],
    [reverse, [902, 892, 237, 156]],
  ] as const)
    assert.deepEqual(
      upperWalks([r]).flatMap((t) => t.p.map((p) => Math.round(inAvenue(...p)[1]))),
      expected
    )
})
