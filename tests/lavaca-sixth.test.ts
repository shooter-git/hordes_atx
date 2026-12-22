import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DoubleSide, Mesh, MeshBasicMaterial, PlaneGeometry, Raycaster } from 'three'
import { avenue } from '../src/avenuePlan'
import {
  isLavacaSixth,
  lavacaSixthPlates,
  sixthFixtures,
  sixthGround,
  sixthWalk,
  tip,
  bank,
  post,
  sixTower,
} from '../src/lavacaSixthPlan'
import { lavacaSixthExterior, lavacaSixthDisplays, sixthTerrain, refineSixth } from '../src/lavacaSixth'
import { city, checkBlocks, down, pos } from './lavacaChecks'
const ground = (x: number, z: number) => sixthGround(x, z, city.ground(x, z))
const walk = (u: number, v: number) => {
  const [x, z] = avenue(u, v)
  return sixthWalk(x, z, ground(x, z) + 0.116)
}
checkBlocks(
  {
    [bank]: [
      [-237, 812, 118.14],
      [-251, 821, 113.95],
      [-192, 809, 31.12],
      [-228, 837, 21.89],
      [-234, 867, 35.88],
      [-250, 843, 43.76],
      [-279, 839, 33.31],
      [-314, 869, 57.76],
      [-306, 848, 61.37],
    ],
    [post]: [
      [-261, 754, 29.46],
      [-222, 744, 29.58],
      [-241, 744, 33.19],
      [-246, 757, 37.91],
    ],
    [sixTower]: [
      [-236, 696, 34.31],
      [-190, 732, tip - 20.52],
    ],
  },
  {
    [bank]: [2800, 7500, 38, 546.55],
    [post]: [2050, 6900, 0],
    [sixTower]: [3680, 9350, 30, 65.336],
  },
  isLavacaSixth,
  lavacaSixthPlates,
  lavacaSixthExterior,
  lavacaSixthDisplays,
  (id, hit) => {
    if (id === bank) {
      for (let v = 816; v < 867; v += 0.883)
        for (const u of [-286, -281, -273]) assert.equal(hit(u, v, 27), undefined)
      for (let u = -374; u < -292; u += 1.22) assert.equal(hit(u, 837.38, 27), undefined)
      for (let u = -265; u < -246; u += 0.61)
        assert.ok(Math.abs(hit(u, 834.5, walk(u, 834.5) + 3.12) - walk(u, 834.5)) < 0.096)
    } else if (id === post) {
      for (let v = 766.78; v < 770.3; v += 0.163) {
        const h = hit(-242.45, v, 23.5)
        assert.ok(Math.abs(h - walk(-242.45, v)) < 0.165, [v, h, walk(-242.45, v)].join())
      }
    } else {
      for (const [u, v] of [
        [-241.1, 692],
        [-235.27, 711],
        [-258.45, 707.4],
        [-232.95, 718.71],
        [-224.39, 728.01],
      ]) {
        const y = hit(u, v, 28.5)
        assert.ok(Math.abs(y - walk(u, v)) < 0.244, [u, v, y, walk(u, v)].join())
      }
      assert.ok(Math.abs(hit(-236.2, 695, 30) - 26.04) < 0.02)
    }
  },
  ground
)
test('walk routes and descending driveway clear terrain at both detail levels', () => {
  const g = new PlaneGeometry(140, 210, 14, 21).rotateX(-Math.PI / 2).translate(-470, 29, 655)
  const coarse = Array.from(sixthTerrain(g, g.index!.array, ground))
  assert.ok(refineSixth(-480, 609) && !refineSixth(-210, 390))
  assert.equal(sixthFixtures(sixTower).length, 6)
  assert.deepEqual(sixthFixtures(post), [])
  assert.equal(sixthWalk(21, 21, 4), 4)
  for (const q of [g.index!, coarse]) {
    g.setIndex(q)
    const m = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide })),
      ray = new Raycaster()
    for (const [u, v, U, V] of [
      [-261, 692.53, -240.13, 694.77],
      [-240.17, 687.36, -240.22, 692.98],
      [-236, 709, -230.5, 728.26],
      [-265, 832.82, -246, 832.82],
    ]) {
      for (let k = 0; k <= 18; k++) {
        const x = u + ((U - u) * k) / 18,
          z = v + ((V - v) * k) / 18
        ray.set(pos(x, z, 31), down)
        const y = ray.intersectObject(m)[0].point.y
        assert.ok(y < walk(x, z) - 0.043, [x, z, y, walk(x, z)].join())
      }
    }
    m.material.dispose()
  }
  g.dispose()
})
