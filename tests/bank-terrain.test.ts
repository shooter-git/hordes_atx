import assert from 'node:assert/strict'
import test from 'node:test'
import { PlaneGeometry } from 'three'
import { bankPatches, gradePatch, refineBank } from '../src/squareTerrain'
import { coarseIndices } from '../src/terrainBands'

// Every replaced patch must cover the original rectangle exactly once.
// Check all nine alignments between the 10 m boundary and 30 m mesh.
test('both lake bank mesh resolutions cover every patch without gaps or double coverage', () => {
  for (const patch of bankPatches)
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++) {
        const [l, t, r, b] = patch
        const x0 = l - 30 - 10 * i,
          z0 = t - 30 - 10 * j
        const g = new PlaneGeometry(240, 240, 24, 24)
        const p = g.attributes.position
        for (let k = 0; k < p.count; k++) p.setXYZ(k, x0 + 10 * (k % 25), 0, z0 + 10 * Math.floor(k / 25))
        const coarse = gradePatch(
          g,
          coarseIndices(24, 24, (a, b) => refineBank(x0 + a * 10, z0 + b * 10)),
          patch,
          () => 0
        )
        const pos = g.attributes.position
        for (const indices of [coarse, g.index!.array]) {
          let area = 0
          for (let k = 0; k < indices.length; k += 3) {
            const a = indices[k],
              b = indices[k + 1],
              c = indices[k + 2]
            const dx = (i: number) => pos.getX(i) - pos.getX(a)
            const dz = (i: number) => pos.getZ(i) - pos.getZ(a)
            area += Math.abs(dx(b) * dz(c) - dz(b) * dx(c)) / 2
          }
          assert.equal(area, 240 * 240)
        }
        for (let x = x0; x < r; x += 30)
          for (let z = z0; z < b; z += 30) if (x + 30 > l && z + 30 > t) assert.ok(refineBank(x, z))
        g.dispose()
      }
})
