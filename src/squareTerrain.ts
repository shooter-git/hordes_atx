import { westSoil } from './seventhGrade'
import { avenueGrade } from './avenueGrade'
import { creekPatches } from './bridgeGrade'
import * as T from 'three'
import { garageGrade, inGarage } from './garagePlan'
import { inCounty, lawn } from './civicGrade'

// Retessellate just the park and the approach aprons. The original
// 10 m terrain vertices around the border are shared by neighbouring
// tiles. Interpolate the old triangle heights on those edges, including
// the recess under roads. Keep identical heights for both detail levels.
export function squareTerrain(
  g: T.PlaneGeometry,
  coarse: number[],
  ground: (x: number, z: number) => number
) {
  return gradePatch(g, coarse, [-610, 180, -460, 330], (x, z, dem) => {
    const [u, v] = inCounty(x, z)
    const bare = ground(x, z)
    // Continue the same survey through the western edge of this patch.
    if(z>236 && x< -520)dem=westSoil(x,z,dem,avenueGrade(x,z,bare))
    // Bring the soil underneath the two apron flares up to the same
    // surveyed surface as their rims. Leave the roadbed recessed.
    if (u < 10) {
      const [a, b] = inGarage(x, z)
      const fill = Math.max(
        0,
        Math.min(1, (a - 28) / 2, (40 - a) / 2, (23 - Math.abs(b)) / 3, (x + 610) / 2, (z - 180) / 2)
      )
      return dem + (garageGrade(x, z, bare) - 0.018 - dem) * fill
    }
    const height = lawn(u, v, bare) - 0.085
    const blend = Math.min(1, Math.max(0, Math.min(u - 16, 117 - u, v - 63, 162 - v) / 2))
    return dem + (height - dem) * blend
  })
}
export function gradePatch(
  g: T.PlaneGeometry,
  coarse: number[],
  bounds: readonly number[],
  height: (x: number, z: number, dem: number) => number
) {
  const [left, top, right, bottom] = bounds
  const { position, uv } = g.attributes
  const ox = position.getX(0),
    oz = position.getZ(0),
    stride = g.parameters.widthSegments + 1
  const x0 = Math.max(left, ox),
    x1 = Math.min(right, ox + g.parameters.widthSegments * 10)
  const z0 = Math.max(top, oz),
    z1 = Math.min(bottom, oz + g.parameters.heightSegments * 10)
  if (x0 >= x1 || z0 >= z1) return coarse
  const xyz = Array.from(position.array),
    tex = Array.from(uv.array)
  const old = position.count
  for (let z = z0; z <= z1; z++)
    for (let x = x0; x <= x1; x++) {
      const a = Math.min(Math.floor((x - ox) / 10), stride - 2),
        b = Math.min(Math.floor((z - oz) / 10), g.parameters.heightSegments - 1)
      const k = a + b * stride,
        s = (x - ox) / 10 - a,
        t = (z - oz) / 10 - b
      const dem =
        s + t < 1
          ? position.getY(k) * (1 - s - t) + position.getY(k + 1) * s + position.getY(k + stride) * t
          : position.getY(k + stride + 1) * (s + t - 1) +
            position.getY(k + stride) * (1 - s) +
            position.getY(k + 1) * (1 - t)
      xyz.push(x, height(x, z, dem), z)
      tex.push(x / 8, z / 8)
    }
  // The two levels share the boundary of each 240 m terrain tile.
  // Keep every other border vertex collinear when just one tile recedes.
  const width = x1 - x0 + 1
  for (let z = z0; z <= z1; z++)
    for (let x = x0; x <= x1; x++) {
      const step =
        (x === x0 || x === x1) && (z - z0) % 2 ? width : (z === z0 || z === z1) && (x - x0) % 2 ? 1 : 0
      if (step) {
        const i = 3 * (old + (z - z0) * width + x - x0) + 1
        xyz[i] = (xyz[i - step * 3] + xyz[i + step * 3]) * 0.5
      }
    }
  const replace = (indices: ArrayLike<number>, step: number) => {
    const result: number[] = []
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2]
      const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3
      const z = (position.getZ(a) + position.getZ(b) + position.getZ(c)) / 3
      if (x < left || x > right || z < top || z > bottom) result.push(a, b, c)
    }
    const row = x1 - x0 + 1
    for (let z = z0; z < z1; z += step)
      for (let x = x0; x < x1; x += step) {
        const i = old + (z - z0) * row + x - x0
        if (step === 2) {
          const center = i + row + 1
          const y = (k: number) => xyz[k * 3 + 1]
          if (Math.abs(y(center) - (y(i + 2) + y(i + row * 2)) * 0.5) > 0.052) {
            const corners = [i, i + row * 2, i + row * 2 + 2, i + 2]
            for (let j = 0; j < 4; j++) result.push(corners[j], corners[(j + 1) % 4], center)
            continue
          }
        }
        result.push(i, i + step * row, i + step, i + step, i + step * row, i + step * (row + 1))
      }
    return result
  }
  // North Lamar rises just beyond the trail edge. Preserve its 1 m
  // grid across the whole patch to prevent a seam at the LOD change.
  const far = replace(coarse, bounds === northLamar ? 1 : 2),
    near = replace(g.index!.array, 1)
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.deleteAttribute('normal')
  g.setIndex(near)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return far
}

// Retain the old terrain on the edges of each patch. The lower lake
// trails follow the surveyed ground even when a road crosses above.
const northLamar = [-1660, 820, -1510, 950] as const
export const bankPatches = [
  ...creekPatches,
  // North, Corgan and Hartman landings on Waller Creek
  [-50, 1470, -20, 1500],
  [-10, 1510, 20, 1540],
  [-100, 1550, -70, 1580],
  [-40, 1560, -10, 1590],
  [-120, 1610, -90, 1640],
  [-100, 1660, -70, 1690],
  [-1510, 860, -1470, 920],
  [-580, 1240, -410, 1430],
  [-410, 1350, -360, 1430],
  [-590, 1520, -480, 1660],
  [-830, 1150, -640, 1260],
  [-880, 1380, -760, 1550],
  [-1650, 1060, -1530, 1150],
  northLamar,
  [-1510, 920, -1470, 960],
  [-1470, 850, -1430, 880],
] as const
// coarseIndices supplies the north-west corner of a three-cell block.
// Split every intersecting block into the same 10 m squares as the
// detailed mesh before replacing the triangles inside each bank.
export function refineBank(x: number, z: number) {
  return bankPatches.some(([l, t, r, b]) => x + 30 > l && x <= r && z + 30 > t && z <= b)
}
