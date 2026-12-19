import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { DoubleSide, Ray, Vector3 } from 'three'
import { MeshBVH } from 'three-mesh-bvh'
import { City } from '../src/city'
import { Batch } from '../src/mesh'
import { avenue, inAvenue } from '../src/avenuePlan'
import { middlePaving, middleWalks } from '../src/middlePaving'
import type { World } from '../src/world'
import returns from '../src/data/middleReturns.json'
import { inLane, clearRoads } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import sheets from '../src/data/middlePaving.json'
const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  city = new City(w)
const paving = new Batch(),
  parking = new Batch()
middlePaving(w.buildings, paving, parking, city.ground)
const surfaces = [paving, parking].map((g) => new MeshBVH(g.geo()))
function at(u: number, v: number) {
  const [x, z] = avenue(u, v)
  const y = city.ground(x, z)
  const ray = new Ray(new Vector3(x, y + 2, z), new Vector3(0, -1, 0))
  return Math.max(...surfaces.map((q) => q.raycastFirst(ray, DoubleSide)?.point.y ?? -Infinity)) - y
}
test('Both strips use one measured patch per block, with consistently upward faces', () => {
  const ids = Object.keys(sheets)
  assert.equal(ids.length, 20)
  for (const id of ids) assert.equal(w.buildings.filter((b) => b.id === id).length, 1)
  for (const groups of Object.values(sheets))
    for (const { p, i, rim, kind } of groups) {
      assert.equal(rim.length > 0, kind === 3)
      assert.ok([...p, ...i, ...rim].every(Number.isSafeInteger))
      for (let j = 0; j < i.length; j += 3) {
        const a = i[j] * 2,
          b = i[j + 1] * 2,
          c = i[j + 2] * 2
        assert.ok((p[b] - p[a]) * (p[c + 1] - p[a + 1]) < (p[b + 1] - p[a + 1]) * (p[c] - p[a]))
      }
    }
})
test('Measured alley mouths, parking courts and underpasses have a continuous contact surface', () => {
  for (const [u, v] of [
    [-341, 291.7],
    [-349, 400.2],
    [-334, 508.3],
    [-324, 834.4],
    [-324, 945.5],
    [250, 295.5],
    [234, 620.8],
    [260, 731],
    [259, 838.6],
    [255, 949],
    [260, 1044.7],
    [254, 1058.1],
    [251, 1165.7],
    [260, 1274.3],
  ]) {
    assert.ok(!city.blocked(...avenue(u, v), 0.31), 'wall ' + [u, v].join())
    const h = at(u, v)
    assert.ok(Math.abs(h - 0.054) < 0.09, [u, v, h].join())
  }
})
test('The two eastern Trinity island tips and Third Street pedestrian gaps stay distinct', () => {
  for (const [u, v] of [
    [320.8, 520],
    [320.8, 559.9],
    [212.5, 1114],
    [218, 1114],
    [297, 1114],
    [303.3, 1114.6],
  ]) {
    const h = at(u, v)
    assert.ok(Math.abs(h - 0.226) < 0.05, [u, v, h].join())
  }
  for (const [u, v] of [
    [320.68, 557.79],
    [323.59, 545],
    [216, 1114],
    [301.35, 1114],
  ]) {
    assert.ok(!(at(u, v) > 0.17))
  }
})
test('Trim old sidewalk chords only inside the two fitted strips', () => {
  const parts = middleWalks([{ p: [avenue(-398, 389), avenue(328, 389)], w: 2 }])
  assert.deepEqual(
    parts.map((r) => r.p.map((p) => Math.round(inAvenue(...p)[0]))),
    [
      [-398, -389],
      [-278, 208],
      [315, 328],
    ]
  )
})

test('Cross-street returns carry the sidewalk to the opposite corner without folding', () => {
  for (const [id, { p, i }] of Object.entries(returns)) {
    assert.equal(w.buildings.filter((b) => b.id === id).length, 1)
    assert.ok(i.length > 0 && i.length % 3 === 0)
    for (let j = 0; j < i.length; j += 3) {
      const a = i[j] * 2,
        b = i[j + 1] * 2,
        c = i[j + 2] * 2
      assert.ok((p[b] - p[a]) * (p[c + 1] - p[a + 1]) < (p[b + 1] - p[a + 1]) * (p[c] - p[a]), id)
    }
  }
  // City walks 711667, 629797, 512258, 458421, 602647, 693596,
  // 523264, 493974 and the paved edges immediately beside them.
  for (const [u, v] of [
    [-259, 881],
    [-395, 573.4],
    [-397, 899.6],
    [-285, 229.5],
    [-398, 681.9],
    [-379.35, 226.25],
    [-397, 790.1],
    [-397.3, 662.25],
    [-397.5, 773.5],
    [322.5, 796],
    [326.05, 686.19],
    [220, 231],
    [322, 905.5],
    [324, 781.5],
    [326, 578.8],
    [202.47, 228.9],
    [325.61, 695.09],
    [327.73, 561.04],
  ]) {
    const h = at(u, v)
    assert.ok(h > -0.035 && h < 0.06, [u, v, h].join())
  }
})

test('West Fifth carries the joint between both Guadalupe sections without a second walk', () => {
  const display = profileStreets(clearRoads(w), w)
  const cross = display.roads[605],
    crossing = { ...display, roads: [cross] }
  assert.equal(cross.name, 'W 5TH ST')
  assert.deepEqual(cross.p[0], display.roads[604].p[0])
  assert.deepEqual(cross.p[0], display.roads[1246].p[1])
  for (let v = 890.75; v < 891.26; v += 0.05) {
    const [x, z] = avenue(-391.88, v)
    assert.ok(inLane(crossing, x, z))
    assert.equal(at(-391.88, v), -Infinity)
  }
})
