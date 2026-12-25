import { westSoil } from './seventhGrade'
import { avenueGrade } from './avenueGrade'
import { creekPatches } from './bridgeGrade'
import * as T from 'three'
import { garageGrade, inGarage } from './garagePlan'
import { inCounty, lawn } from './civicGrade'
import { free } from './free'
import { finish } from './meshMath'

// Retessellate just the park and the approach aprons. The original
// 10 m terrain vertices around the border are shared by neighbouring
// tiles. Interpolate the old triangle heights on those edges, including
// the recess under roads. Keep identical heights for both detail levels.
export function squareTerrain(
  g: T.PlaneGeometry,
  coarse: ArrayLike<number>,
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
// Tiles whose normals are left for the end: a tile takes up to a dozen
// patches, and each one replaces the normals of the one before.
const waiting = new WeakSet<T.BufferGeometry>()
export function holdNormals(g: T.BufferGeometry) {
  waiting.add(g)
}
export function releaseNormals(g: T.BufferGeometry) {
  waiting.delete(g)
  if (!g.attributes.normal) finish(g)
}
/** Normals and bounds after a change to a tile, unless they are being held. */
export function regrade(g: T.BufferGeometry) {
  if (waiting.has(g)) g.deleteAttribute('normal')
  else finish(g)
}

export function gradePatch(
  g: T.PlaneGeometry,
  coarse: ArrayLike<number>,
  bounds: readonly number[],
  height: (x: number, z: number, dem: number) => number
): ArrayLike<number> {
  const [left, top, right, bottom] = bounds
  const { position, uv } = g.attributes
  const before = position.array,
    old = position.count
  const ox = before[0],
    oz = before[2],
    stride = g.parameters.widthSegments + 1
  const x0 = Math.max(left, ox),
    x1 = Math.min(right, ox + g.parameters.widthSegments * 10)
  const z0 = Math.max(top, oz),
    z1 = Math.min(bottom, oz + g.parameters.heightSegments * 10)
  if (x0 >= x1 || z0 >= z1) return coarse
  const width = x1 - x0 + 1,
    depth = z1 - z0 + 1
  const heights = new Float64Array(width * depth)
  for (let z = z0, i = 0; z <= z1; z++)
    for (let x = x0; x <= x1; x++, i++) {
      const a = Math.min(Math.floor((x - ox) / 10), stride - 2),
        b = Math.min(Math.floor((z - oz) / 10), g.parameters.heightSegments - 1)
      const k = a + b * stride,
        s = (x - ox) / 10 - a,
        t = (z - oz) / 10 - b
      const northeast = before[(k + 1) * 3 + 1],
        southwest = before[(k + stride) * 3 + 1]
      const dem =
        s + t < 1
          ? before[k * 3 + 1] * (1 - s - t) + northeast * s + southwest * t
          : before[(k + stride + 1) * 3 + 1] * (s + t - 1) + southwest * (1 - s) + northeast * (1 - t)
      heights[i] = height(x, z, dem)
    }
  // The two levels share the boundary of each 240 m terrain tile.
  // Keep every other border vertex collinear when just one tile recedes.
  for (let z = z0, i = 0; z <= z1; z++)
    for (let x = x0; x <= x1; x++, i++) {
      const step =
        (x === x0 || x === x1) && (z - z0) % 2 ? width : (z === z0 || z === z1) && (x - x0) % 2 ? 1 : 0
      if (step) heights[i] = (heights[i - step] + heights[i + step]) * 0.5
    }
  const xyz = new Float32Array(before.length + heights.length * 3),
    tex = new Float32Array(uv.array.length + heights.length * 2)
  xyz.set(before)
  tex.set(uv.array)
  for (let z = z0, i = 0, p = before.length, q = uv.array.length; z <= z1; z++)
    for (let x = x0; x <= x1; x++) {
      xyz[p++] = x
      xyz[p++] = heights[i++]
      xyz[p++] = z
      tex[q++] = x / 8
      tex[q++] = z / 8
    }
  const replace = (indices: ArrayLike<number>, step: number) => {
    const result = new Uint32Array(indices.length + (Math.ceil((width - 1) / step) * Math.ceil((depth - 1) / step) + 1) * 12)
    let n = 0
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2]
      const x = (before[a * 3] + before[b * 3] + before[c * 3]) / 3
      const z = (before[a * 3 + 2] + before[b * 3 + 2] + before[c * 3 + 2]) / 3
      if (x < left || x > right || z < top || z > bottom) {
        result[n++] = a
        result[n++] = b
        result[n++] = c
      }
    }
    for (let z = z0; z < z1; z += step)
      for (let x = x0; x < x1; x += step) {
        const j = (z - z0) * width + x - x0,
          i = old + j
        if (step === 2) {
          const middle = j + width + 1
          if (Math.abs(heights[middle] - (heights[j + 2] + heights[j + width * 2]) * 0.5) > 0.052) {
            const corners = [i, i + width * 2, i + width * 2 + 2, i + 2]
            for (let c = 0; c < 4; c++) {
              result[n++] = corners[c]
              result[n++] = corners[(c + 1) % 4]
              result[n++] = old + middle
            }
            continue
          }
        }
        result[n++] = i
        result[n++] = i + step * width
        result[n++] = i + step
        result[n++] = i + step
        result[n++] = i + step * width
        result[n++] = i + step * (width + 1)
      }
    const exact = result.slice(0, n)
    free(result)
    return exact
  }
  // North Lamar rises just beyond the trail edge. Preserve its 1 m
  // grid across the whole patch to prevent a seam at the LOD change.
  const far = replace(coarse, bounds === northLamar ? 1 : 2),
    near = replace(g.index!.array, 1)
  g.setAttribute('position', new T.BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.BufferAttribute(tex, 2))
  const wide = old + heights.length > 65535
  free(before, uv.array, g.index!.array, coarse, heights)
  g.setIndex(new T.BufferAttribute(wide ? near : new Uint16Array(near), 1))
  if (!wide) free(near)
  regrade(g)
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

/** Vertices only the distant mesh uses get their normal from that one. Without any they draw black. */
export function farNormals(g: T.BufferGeometry, coarse: ArrayLike<number>) {
  const { position, normal } = g.attributes,
    n = normal.array,
    missing = new Map<number, [number, number, number]>()
  for (let k = 0; k < coarse.length; k++) {
    const v = coarse[k] * 3
    if (!n[v] && !n[v + 1] && !n[v + 2]) missing.set(coarse[k], [0, 0, 0])
  }
  if (!missing.size) return
  const p = position.array
  for (let k = 0; k < coarse.length; k += 3) {
    const [a, b, c] = [coarse[k], coarse[k + 1], coarse[k + 2]]
    if (!missing.has(a) && !missing.has(b) && !missing.has(c)) continue
    const [i, j, l] = [a * 3, b * 3, c * 3],
      [ux, uy, uz] = [p[j] - p[i], p[j + 1] - p[i + 1], p[j + 2] - p[i + 2]],
      [vx, vy, vz] = [p[l] - p[i], p[l + 1] - p[i + 1], p[l + 2] - p[i + 2]]
    for (const v of [a, b, c]) {
      const sum = missing.get(v)
      if (!sum) continue
      sum[0] += uy * vz - uz * vy
      sum[1] += uz * vx - ux * vz
      sum[2] += ux * vy - uy * vx
    }
  }
  for (const [v, [x, y, z]] of missing) {
    const l = Math.hypot(x, y, z)
    // A sliver with no area is level ground.
    if (l > 1e-9) normal.setXYZ(v, x / l, y / l, z / l)
    else normal.setXYZ(v, 0, 1, 0)
  }
}
