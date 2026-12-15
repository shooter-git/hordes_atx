import type { PlaneGeometry } from 'three'
import { inAvenue } from './avenuePlan'
import { firstEastGrade, gardenStairs, lakePool, lakePoolY, lawnRamp, lawnY } from './firstEastPlan'
import { gradePatch } from './squareTerrain'

const unit = (x: number) => Math.min(1, Math.max(0, x))
const clip = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x))
const blend = (a: number, b: number, t: number) => a + (b - a) * unit(t)
const pool = lakePool.map(([x, z]) => inAvenue(x, z))
const ramp = lawnRamp.slice(1).map(([u, v, h], i) => {
  const [x, z, H] = lawnRamp[i],
    length = Math.hypot(u - x, v - z)
  return { x, z, H, u, v, h, dx: (u - x) / length, dz: (v - z) / length }
})

// Project along the same miter lines as firstEast.ts. The cross-slope
// vanishes on the ramp and both adjacent legs agree at the joint.
function rampAt(u: number, v: number) {
  for (let i = 0; i < ramp.length; i++) {
    const a = ramp[i],
      before = ramp[i - 1] ?? a,
      after = ramp[i + 1] ?? a
    const side = Math.abs((u - a.x) * a.dz - (v - a.z) * a.dx)
    if (side > 1.67) continue
    const m =
      ((u - a.x) * (a.dx + before.dx) + (v - a.z) * (a.dz + before.dz)) /
      (1 + a.dx * before.dx + a.dz * before.dz)
    const n =
      ((a.u - u) * (a.dx + after.dx) + (a.v - v) * (a.dz + after.dz)) /
      (1 + a.dx * after.dx + a.dz * after.dz)
    if ((i && m < -1e-8) || (i + 1 < ramp.length && n < -1e-8) || m < -1 || n < -1) continue
    return { h: blend(a.H, a.h, m / (m + n)), amount: unit(Math.min((1.67 - side) / 0.63, m + 1, n + 1)) }
  }
}
function stairMask(u: number, v: number) {
  const stair = gardenStairs[+(v > 1296)]
  const { a, b, width } = stair,
    dx = stair.u - a,
    dz = stair.v - b,
    L = Math.sqrt(dx * dx + dz * dz)
  const t = ((u - a) * dx + (v - b) * dz) / L,
    q = Math.abs(((v - b) * dx - (u - a) * dz) / L)
  return unit(Math.min((width * 0.5 + 0.31 - q) / 0.451, t + 1, L + 1 - t))
}
function terraceDistance(u: number, v: number) {
  return Math.max(-20.83 - u, u - 10.34, 1381.8 - v, v - 1399.4 - (Math.min(0, u + 7.31) * 3.84) / 13.52)
}
function terraceTop(u: number, v: number) {
  let shore = Infinity
  for (let i = 0; i < pool.length; i++) {
    const [a, b] = pool[i],
      [x, z] = pool[(i + 1) % pool.length]
    shore = Math.min(shore, ((u - a) * (z - b) - (v - b) * (x - a)) / Math.hypot(x - a, z - b))
  }
  return blend(12.89, lakePoolY, (shore + 0.12) / 0.24)
}

function local(x: number, z: number, base: number, walk: boolean) {
  if (x < -447 || x > -308 || z < 1177 || z > 1344) return base
  const [u, v] = inAvenue(x, z)
  if (v > 1360) {
    const d = terraceDistance(u, v)
    if (d >= 3.36) return base
    return blend(base, walk ? terraceTop(u, v) : 12.78, 1 - d / 3.36)
  }
  const edge = Math.min((u + 24) / 4, (65 - u) / 5, (v - 1245) / 3, (1319 - v) / 3)
  if (edge <= 0) return base
  let h = firstEastGrade(clip(u, -20, 60), clip(v, 1248, 1316))!
  // Keep the southern lip of the level terrace clear of the sloping
  // earth. Compress its short planted return against the retaining wall.
  if (v > 1312 && v < 1316 && u > 6.35 && u < 50.55) {
    const f = unit(Math.min(u - 6.35, (50.55 - u) / 2))
    h = blend(h, Math.min(h, lawnY + Math.max(0, v - 1313.02) * 1.366), f)
  }
  if (walk) {
    // Treads slope continuously for the feet. The small offset follows
    // their mid-height instead of bouncing by one riser on every step.
    if (u < 16) {
      const r = v < 1291 ? rampAt(u, v) : undefined
      if (r) h = blend(h, r.h + 0.099, r.amount)
      h += 0.134 * stairMask(u, v)
    }
    h += 0.045 * unit(Math.min(u - 7.2, 48.7 - u, v - 1267.1, 1313.02 - v))
  }
  return blend(base, h, edge)
}

// Keep the substrate separate from the walk height. Passing the latter
// back to the model would lift the pool, seats and footings a second time.
export const firstEastGround = (x: number, z: number, base: number) => local(x, z, base, false)
export const firstEastWalk = (x: number, z: number, base: number) => local(x, z, base, true)

// These strips abut the existing Ann Richards bank at x=-410 and
// z=1240. Never superimpose a second surface over the original grid.
const patches = [
  [-430, 1170, -310, 1240],
  [-410, 1240, -310, 1290],
  [-410, 1300, -400, 1350],
] as const
export function refineFirstEast(x: number, z: number) {
  return patches.some(([l, t, r, b]) => x + 30 > l && x <= r && z + 30 > t && z <= b)
}
type Grade = (x: number, z: number) => number
function soil(x: number, z: number, dem: number, base: Grade) {
  const [u, v] = inAvenue(x, z)
  if (v > 1360) {
    const d = terraceDistance(u, v)
    if (d >= 3.36) return dem
    return blend(dem, 12.7, 1 - d / 3.36)
  }
  const weight = unit(Math.min((u + 24) / 4, (65 - u) / 5, (v - 1245) / 3, (1319 - v) / 3))
  if (!weight) return dem
  const bare = base(x, z)
  const h = firstEastGround(x, z, bare)
  let y = h - 0.109
  // Give the finished paving the exposed face along its level edge.
  if (u > 7.35 && u < 48.5 && v > 1267.34 && v < 1312.08) y = Math.min(y, lawnY - 0.129)
  if (u < 18 && v < 1292 && rampAt(u, v)) y -= 0.039
  return y + (1 - weight) * (dem - bare + 0.109)
}

// Keep the same sample spacing along every border, but emit large faces
// where the one-metre samples add nothing. Two neighbours decide whether
// to retain their shared midpoint from exactly the same three heights.
type PatchGrid = { start: number; width: number; height: number }
function simplify(g: PlaneGeometry, grids: PatchGrid[]) {
  const p = g.attributes.position
  const faces: number[] = []
  const original = g.index!.array
  for (let i = 0; i < original.length; i += 3)
    if (original[i] < grids[0].start) faces.push(original[i], original[i + 1], original[i + 2])
  const bend = (a: number, b: number) => Math.abs(p.getY((a + b) / 2) - (p.getY(a) + p.getY(b)) / 2)
  for (const { start, width: w, height: h } of grids)
    for (let z = 0; z < h - 1; z += 2)
      for (let x = 0; x < w - 1; x += 2) {
        const nw = start + z * w + x,
          sw = nw + 2 * w,
          ne = nw + 2,
          se = sw + 2
        const v = [nw, sw, se, ne, nw],
          mid = nw + w + 1
        if (
          bend(ne, sw) < 0.022 &&
          bend(nw, sw) < 2e-6 &&
          bend(sw, se) < 2e-6 &&
          bend(se, ne) < 2e-6 &&
          bend(ne, nw) < 2e-6
        ) {
          faces.push(nw, sw, ne, ne, sw, se)
          continue
        }
        for (let j = 0; j < 4; j++) {
          const a = v[j],
            b = v[j + 1],
            m = (a + b) / 2
          if (bend(a, b) < 2e-6) faces.push(a, b, mid)
          else faces.push(a, m, mid, m, b, mid)
        }
      }
  g.setIndex(faces)
}

// Run after the bank pass so both grades see the same bank vertices.
// The source coordinates, normals and UVs outside the footprint survive.
export function firstEastTerrain(g: PlaneGeometry, coarse: number[], base: Grade) {
  const { position } = g.attributes
  const ox = position.getX(0),
    oz = position.getZ(0)
  const X = ox + g.parameters.widthSegments * 10,
    Z = oz + g.parameters.heightSegments * 10
  if (X <= -447 || ox >= -310 || Z <= 1170 || oz >= 1350) return coarse
  const grids: PatchGrid[] = []
  for (const patch of patches) {
    if (ox >= patch[2] || oz >= patch[3] || X <= patch[0] || Z <= patch[1]) continue
    grids.push({
      start: g.attributes.position.count,
      width: Math.min(X, patch[2]) - Math.max(ox, patch[0]) + 1,
      height: Math.min(Z, patch[3]) - Math.max(oz, patch[1]) + 1,
    })
    coarse = gradePatch(g, coarse, patch, (x, z, dem) => soil(x, z, dem, base))
  }
  // The north shore is already at one metre spacing. Displace only
  // the existing samples there. Preserve the collinear fine/coarse seam.
  let changed = false
  if (ox < -410 && Z > 1240) {
    const pos = g.attributes.position
    const old = (g.parameters.widthSegments + 1) * (g.parameters.heightSegments + 1)
    const seam = new Map<number, number>()
    for (let k = position.count; k < pos.count; k++) {
      const x = pos.getX(k),
        z = pos.getZ(k)
      if (x === -410 || z === 1240) seam.set(x * 2000 + z, pos.getY(k))
    }

    for (let k = old; k < position.count; k++) {
      const x = pos.getX(k),
        z = pos.getZ(k)
      if (x < -447 || x > -410 || z < 1240 || z > 1344) continue
      const dem = pos.getY(k)
      const y = seam.get(x * 2000 + z) ?? soil(x, z, dem, base)
      if (y !== dem) {
        pos.setY(k, y)
        changed = true
      }
    }
  }
  if (grids.length) simplify(g, grids)
  if (changed || grids.length) {
    g.computeVertexNormals()
    g.computeBoundingSphere()
  }
  return coarse
}
