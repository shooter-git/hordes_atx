import test from 'node:test'
import assert from 'node:assert/strict'
import { Mesh, MeshBasicMaterial, DoubleSide, Raycaster, Vector3 } from 'three'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { sidePaving, sideWalks } from '../src/sidePaving'
import type { Road } from '../src/world'

const ids = ['550157', '463431', '527469', '624210', '699336', '623539', '718665', '652515']
const grade = (x: number, z: number) => 12 + x * 0.012 - z * 0.033
function draw(owners: string[]) {
  const walk = new Batch(),
    parking = new Batch(),
    paint = new Batch()
  sidePaving(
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
test('eight stream owners emit independent meshes and small batches with upward winding', () => {
  const tiles = ids.map((id) => draw([id]))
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
  assert.ok(
    all.walk.uv.every((v, i) => i % 2 === 0 || v <= 20),
    'avoid grass shader tag'
  )
  assert.ok(all.walk.idx.length + all.parking.idx.length + all.paint.idx.length < 33000)
})
test('garage throats, both Lavaca alleys and all four Brazos service aisles reach their rear walls', () => {
  for (const [u, v] of [
    [117, 1153.5],
    [182.6, 1151],
    [117, 1258],
    [181, 1258],
    [117, 1287],
    [180.4, 1287],
    [183.65, 1069],
  ]) {
    for (const dv of [-1, 0, 1]) check(u, v + dv)
  }
  // The walk panels already cover the flared ends. The new pavement
  // begins exactly at the measured back edge of each sidewalk.
  for (const [v, a, b] of [
    [945, -265, -185],
    [1054, -267, -184],
    [947, 112, 192],
    [1043, 110, 192],
    [1056, 110, 192],
    [1165, 109, 188],
    [1274.8, 107, 190],
  ]) {
    for (let u = a; u <= b; u += 1.24) check(u, v)
  }
  check(119.2, 1049.8)
  check(174, 958.5)
  check(177, 969.81)
})
test('preserve the court, steps, pub, Railyard courtyard and through crossings between the refuge noses', () => {
  for (const [u, v] of [
    [-227, 1308],
    [-223, 980],
    [-223, 986],
    [120, 1187],
    [130, 1023],
    [148, 1018],
    [172, 1028],
    [-225, 1145],
    [130, 1285],
  ])
    assert.deepEqual(rise(u, v), [])
  for (const [u, v] of [
    [-264, 1327],
    [-227, 1317.8],
    [189.26, 1114.25],
    [-187, 1111.5],
  ])
    check(u, v, 0.226)
  for (const [u, v] of [
    [193.1, 1114.44],
    [-183.3, 1111.6],
  ])
    assert.ok(!rise(u, v).some((y) => y > 0.2))
})
test('only suppress overlapping sidewalk sections and preserve both continuation directions', () => {
  const outside: Road = { w: 1.5, p: [avenue(-330, 960), avenue(-315, 980)] }
  const inside: Road = { w: 1.5, p: [avenue(120, 1165), avenue(180, 1165)] }
  const crossing: Road = { w: 1.5, p: [avenue(-300, 1165), avenue(240, 1165)] }
  const rows = sideWalks([outside, inside, crossing])
  assert.equal(rows[0], outside)
  assert.equal(rows.length, 4)
  assert.deepEqual(
    rows.slice(1).map((r) => r.p.map((p) => Math.round(inAvenue(...p)[0]))),
    [
      [-300, -281],
      [-171, 97],
      [206, 240],
    ]
  )
  assert.equal(crossing.p.length, 2)
})
