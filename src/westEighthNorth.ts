import { wall } from './frontage'
import type { Building } from './world'
import type { Batch } from './mesh'
import { arch, face, stone, at, type Ground } from './lavacaDetails'
import { inAvenue, avenue } from './avenuePlan'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import { houseTrim, stairs, cutRoof } from './ninthNorth'
import { ridgeCuts } from './westNinthNorth'
import {
  buildings,
  approaches,
  porchRails,
  landings,
  columnSpan,
  eighthRoof,
  isWestEighthNorth,
  equipment,
  gambrel,
  lemon,
  craftsman,
  rear,
  bungalow,
  grid,
  duplex,
} from './westEighthNorthPlan'

const trim = 0xf3edde,
  steel = 0x373e41,
  grout = 0xa89f90
export function westEighthNorth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const { id, p } = b
  if (!isWestEighthNorth(id)) return
  const { paint, roof, eave, base, front, ridges } = buildings[id]
  const start = g.uv.length,
    { sash, entrance, hoodRoof } = houseTrim(g, id, near)
  const box = (c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(c, ...at(u, v, y), w, h, d, -0.306)
  const low = Math.min(...p.map((q) => ground(...q)), base) - 1.08
  const stair = approaches.find((s) => s.id === id)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i),
      L = f.length
    stone(f, grout, low, base - 0.11)
    const joint =
      id === gambrel
        ? 0x40516a
        : id === lemon
          ? 0xcdbb81
          : id === craftsman
            ? 0xa6aba8
            : id === duplex
              ? 0x81919a
              : undefined
    // Adjacent courses avoid a second almost coplanar surface on phone GPUs.
    if (near && joint) {
      const first = base - 0.11,
        count = Math.round((eave - first) / 0.18),
        pitch = (eave - first) / count
      for (let j = 0; j < count; j++) {
        const y = first + j * pitch
        f.plate(joint, f.m, y + 0.019, 0, L, 0.038)
        f.plate(paint, f.m, y + (pitch + 0.038) / 2, 0, L, pitch - 0.038)
      }
    } else f.plate(paint, f.m, (base + eave - 0.11) / 2, 0, L, eave - base + 0.11)
    f.box(id === grid ? 0xa09680 : trim, f.m, eave - 0.09, 0, L + 0.073, 0.18, id === grid ? 0.126 : 0.35)
    if (near) {
      f.box(trim, f.m, base - 0.116, 0.022, L, 0.086, 0.133)
    }
    const primary = i === front
    if (id === grid) {
      if (primary) {
        // The front screen runs the full height above the exposed concrete base.
        const span = L / 14
        for (let j = 0; j < 14; j++) {
          const t = (j + 0.5) * span
          if (j === 10) entrance(f, t, base, 1.29, 2.37, steel, true)
          else sash(f, t, base + 0.29, span - 0.196, 2.99, 1, 0xbfab8c, true)
          f.box(0xb7a281, t - span / 2, base + 1.818, 0.149, 0.119, 3.648, 0.31)
        }
        f.box(0xcabfa5, f.m, base + 2.53, 0.122, L, 0.102, 0.26)
      } else if (i === 3 || i === 1 || i === 5) {
        for (let j = 0; j < 4; j++)
          sash(f, ((j + 0.5) * L) / 4, base + 0.883, L / 4 - 0.51, 1.71, 2, steel, true)
      }
      continue
    }
    if (primary && stair) {
      const [u, v] = inAvenue(...p[i]),
        [U, V] = inAvenue(...p[(i + 1) % p.length])
      const t = ((stair.u - u) * (U - u) + (stair.v - v) * (V - v)) / L
      const span = columnSpan[id],
        depth = Math.abs((U - u) * (stair.v - v) - (V - v) * (stair.u - u)) / L
      entrance(f, t, base, id === gambrel ? 1.24 : 1.031, 2.169, id === craftsman ? 0x503522 : steel)
      if (id !== duplex) {
        for (const side of [-1, 1]) {
          const x = t + side * span
          f.box(trim, x, base + 1.26, depth - 0.16, 0.178, 2.55, 0.178)
          for (const y of [0.201, 2.417]) f.box(trim, x, base + y, depth - 0.16, 0.308, 0.266, 0.308)
          if (id === craftsman)
            f.box(trim, x + 0.234 * side, base + 1.24, depth - 0.16, 0.153, 2.48, 0.154)
        }
        f.box(trim, t, base + 2.497, depth / 2, 2 * span + 0.52, 0.223, depth + 0.344)
        hoodRoof(
          f,
          t,
          base + 2.627,
          2 * span + 0.617,
          depth + 0.273,
          id === gambrel ? 0.534 : 0.691,
          roof
        )
      } else {
        f.box(steel, t, base + 2.32, 0.296, 1.5, 0.095, 0.59)
        sash(f, t, base + 3.505, 1.109, 1.59, 1)
      }
      if (id === gambrel) {
        for (const sign of [-1, 1]) sash(f, t + sign * 0.87, base + 0.112, 0.281, 2.057, 1)
        // Page 39. The upper sash sits over the paired lower windows on
        // the projecting end, with a separate narrow light to their left.
        sash(f, 7.01, base + 0.91, 0.835, 1.161, 1)
        sash(f, 10.04, base + 0.466, 2.069, 1.594, 2)
        sash(f, 10.04, eave + 0.732, 1.018, 1.337, 1)
        arch(f, t, base + 2.194, 0.605, 0.494, 0.087, depth + 0.391, trim)
        if (near) {
          for (let j = 1; j < 5; j++) f.plate(trim, t, base + 0.271 + j * 0.341, 0.182, 1.095, 0.044)
          for (const side of [-1, 1]) f.plate(trim, t + side * 0.246, base + 1.146, 0.183, 0.044, 1.822)
          f.box(trim, 6.13, base + 1.384, 0.076, 0.079, 2.85, 0.117)
          for (const h of [0.332, 1.813, 2.499]) f.box(steel, 6.13, base + h, 0.12, 0.119, 0.032, 0.076)
        }
        f.box(trim, t, eave + 0.856, 0.327, 1.612, 1.823, 0.672)
        f.plate(0x485862, t, eave + 0.81, 0.689, 1.091, 1.32)
        f.plate(trim, t, eave + 0.81, 0.692, 0.054, 1.32)
        f.plate(trim, t, eave + 0.96, 0.694, 1.092, 0.061)
        hoodRoof(f, t, eave + 1.77, 1.832, 0.791, 0.438, roof)
      } else if (id === craftsman) {
        sash(f, 1.571, base + 0.799, 1.996, 1.398, 2)
        for (const sign of [-1, 1]) sash(f, t + sign * 0.84, base + 0.367, 0.34, 1.774, 1)
        for (let j = -3; j <= 3; j++) f.plate(steel, t, base + 3.58 + j * 0.085, 0.042, 0.763, 0.034)
      } else if (id === bungalow) {
        sash(f, 4.67, base + 0.649, 1.012, 1.48, 1)
      } else if (id === duplex) {
        sash(f, 1.437, base + 0.817, 1.102, 1.38, 1)
        sash(f, 1.437, base + 3.48, 1.53, 1.65, 2)
        for (const j of [-1, 1])
          for (let k = 0; k < 5; k++)
            f.box(trim, t + 0.756 * j, base + 0.239 + k * 0.458, 0.099, 0.251, 0.416, 0.179)
      }
      f.box(steel, t - 0.765, base + 1.813, 0.203, 0.13, 0.315, 0.156)
      if (light && near) f.plate(0xffda99, t - 0.765, base + 1.813, 0.29, 0.104, 0.24, light)
      if (near)
        lettering(
          f,
          id === gambrel
            ? '809'
            : id === lemon
              ? '807'
              : id === craftsman
                ? '805'
                : id === bungalow
                  ? '703'
                  : '804',
          t,
          base + 2.269,
          0.154,
          0.177,
          steel
        )
      continue
    }
    if (primary && id === rear) {
      entrance(f, f.m, base, 1.604, 2.13, steel, true)
      sash(f, f.m, base + 2.978, 1.317, 1.019, 2)
      continue
    }
    if (id === lemon && i === 2) {
      // A single light and paired windows face the low drive.
      sash(f, 1.014, base + 0.696, 0.923, 1.573, 1)
      sash(f, 4.125, base + 0.626, 2.369, 1.627, 2)
      if (near)
        for (const x of [1.014, 4.125])
          f.box(trim, x, base + 2.333, 0.063, x < 2 ? 1.178 : 2.602, 0.079, 0.214)
      continue
    }
    if (L < 2.94) continue
    const count = Math.max(1, Math.floor(L / (id === duplex ? 3.46 : 3.89)))
    for (let j = 0; j < count; j++) {
      const t = ((j + 0.5) * L) / count
      const wide = id === lemon || id === craftsman || id === duplex
      const w = Math.min(L / count - 0.728, wide ? 1.715 : 1.197)
      sash(f, t, base + 0.754, w, 1.419, wide ? 2 : 1)
      if (id === duplex) sash(f, t, base + 3.44, w, 1.568, wide ? 2 : 1)
    }
  }
  if (stair) {
    const [l, n, r, s] = landings[id],
      u = (r + l) / 2,
      v = (n + s) / 2,
      y = ground(...avenue(u, v)) - 0.92
    box(grout, u, v, (y + base) / 2 - 0.041, r - l, s - n, base - y - 0.082)
    box(0xccc2ac, u, v, base - 0.041, r - l, s - n, 0.082)
    stairs(g, id, near, approaches)
    for (const [x, z] of porchRails(stair)) {
      const rail = wall(g, x, z, base)
      const color = id === duplex || id === grid ? steel : trim
      rail.box(color, rail.m, 0.94, 0, rail.length + 0.07, 0.079, 0.083)
      const n = near ? Math.ceil(rail.length / 0.171) : 1
      for (let i = 0; i <= n; i++) rail.box(color, (i * rail.length) / n, 0.465, 0, 0.043, 0.95, 0.043)
    }
  }
  const cuts = ridgeCuts(ridges, eave)
  if (id === duplex) {
    // Keep the four diagonal edges of each raised strip in the triangulation.
    for (const u of [-766.2, -758.3, -755.6, -747.4]) cuts.push([1, 1, u + 503.7], [1, -1, u - 503.7])
    for (const u of [
      -766.88, -766.2, -758.3, -757.62, -757.0, -756.28, -755.6, -747.4, -746.72, -743.83, -742.65,
      -734.2, -730.3,
    ])
      cuts.push([1, 0, u])
    for (const v of [502.54, 503.2, 503.43, 503.7, 504.09, 504.36, 505.04]) cuts.push([0, 1, v])
  }
  cutRoof(g, p, cuts, (q) => eighthRoof(id, ...q), eave, roof, paint, trim)
  if (id === grid)
    for (const [u, v, w, d, h] of equipment) {
      box(0x968c7e, u, v, eave + h * 0.5, w, d, h)
      box(0xc5bdaf, u, v, eave + h - 0.043, w + 0.029, d + 0.029, 0.086)
      if (near) {
        g.cyl(steel, ...at(u, v, eave + h + 0.005), 0.384, 0.021, 0, 0, 14)
        for (let j = -4; j <= 4; j++) box(0x8b8d89, u + 0.074 * j, v, eave + h + 0.018, 0.023, 0.7, 0.014)
        for (let j = 0.167; j < h - 0.12; j += 0.062)
          box(steel, u, v + d / 2, eave + j, w * 0.87, 0.028, 0.029)
      }
    }
  probeWindows(g, start, probe)
}
