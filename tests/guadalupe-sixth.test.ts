import { test } from 'node:test'
import { Mesh, MeshBasicMaterial, DoubleSide, Vector3, Raycaster } from 'three'
import { Batch } from '../src/mesh'
import assert from 'node:assert/strict'
import {
  atx,
  lodge,
  vault,
  ironworks,
  isGuadalupeSixth,
  guadalupeSixthPlates,
} from '../src/guadalupeSixthPlan'
import { guadalupeSixthExterior, guadalupeSixthDisplays } from '../src/guadalupeSixth'
import { checkBlocks, city } from './lavacaChecks'
checkBlocks(
  {
    [atx]: [
      [-363, 806, 225.88],
      [-333, 803, 221.33],
      [-329.23, 814, 96.447],
      [-374, 820, 96.24],
    ],
    [lodge]: [
      [-316, 690, 41.77],
      [-307, 691, 39.02],
      [-297, 701, 37.16],
    ],
    [ironworks]: [
      [-294, 799, 26.19],
      [-303, 805, 29.38],
      [-314, 811, 24.97],
      [-298, 826, 26.56],
    ],
    [vault]: [
      [-344, 711, 46.27],
      [-374, 688, 49.66],
      [-326, 691, 49.29],
      [-368, 742, 109.86],
      [-359, 734.99, 114.75],
    ],
  },
  {
    [atx]: [1990, 6900, 20],
    [lodge]: [895, 1640, 16],
    [ironworks]: [587, 769, 24],
    [vault]: [2200, 6200, 40],
  },
  isGuadalupeSixth,
  guadalupeSixthPlates,
  guadalupeSixthExterior,
  guadalupeSixthDisplays,
  (id, hit) => {
    for (let u = -376; u < -291; u += 1.141)
      assert.equal(hit(u, id === atx || id === ironworks ? 834.78 : 781.19), undefined)
    if (id === vault) {
      const y = hit(-331, 749.22)
      assert.ok(Math.abs(y - 121.79) < 0.06)
      assert.ok(hit(-331, 737.24) < 116.9)
    }
  }
)

// At the northwest corner the original facade used two floor pitches.
// Sample the visible concrete immediately either side of each deck edge.
// A continuous backing wall alone would also block rays, so check depth.
for (const near of [false, true])
  test('300 West Sixth decks wrap the Guadalupe and Seventh corner, near=' + near, () => {
    const b = city.world.buildings.find((b) => b.id === vault)!
    const g = new Batch()
    guadalupeSixthExterior(b, g, city.ground, near)
    const mesh = new Mesh(g.geo(), new MeshBasicMaterial({ side: DoubleSide }))
    const [x, z] = b.p[0]
    const ray = new Raycaster()
    for (const j of [0, b.p.length - 1]) {
      const [a, c] = b.p[j === 0 ? 1 : j]
      const along = new Vector3(a - x, 0, c - z).normalize()
      const inward = new Vector3(along.z, 0, -along.x).multiplyScalar(j === 0 ? 1 : -1)
      for (const offset of [0.48, 1.7, 3.12]) {
        for (let i = 1; i <= 7; i++) {
          const top = 21.25 + (i * (46.27 - 21.25)) / 7
          for (const h of [-1.03, -0.53, -0.08, -1.43]) {
            const start = new Vector3(x, top + h, z)
              .addScaledVector(along, offset)
              .addScaledVector(inward, -2)
            ray.set(start, inward)
            const d = ray.intersectObject(mesh)[0]?.distance
            const label = [near, j, i, h, d].join()
            if (h === -1.43) assert.ok(d > 1.92 && d < 2.01, label)
            else assert.ok(d > 1.79 && d < 1.83, label)
          }
        }
      }
    }
    // Sweep the full corner at both the open band and the spandrel.
    for (let i = 0; i <= 18; i++) {
      const a = 0.306 + (Math.PI * i) / 36
      const inward = new Vector3(Math.cos(a), 0, Math.sin(a))
      for (const y of [25.4, 27.94, 29.8, 39]) {
        ray.set(new Vector3(x, y, z).addScaledVector(inward, -2), inward)
        const hit = ray.intersectObject(mesh)[0]
        assert.ok(hit && hit.distance < 1.69, [near, i, y, hit?.distance].join())
      }
    }
  })
