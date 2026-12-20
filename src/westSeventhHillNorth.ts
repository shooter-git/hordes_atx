import type { Building } from './world'
import type { Batch } from './mesh'
import { wall } from './frontage'
import { at, face, stone, type Ground } from './lavacaDetails'
import { inAvenue } from './avenuePlan'
import { probeWindows } from './windowGrid'
import { houseTrim, stairs, cutRoof } from './ninthNorth'
import { stairPoint } from './ninthNorthPlan'
import { ridgeCuts } from './westNinthNorth'
import { westSeventhHillShelters } from './westSeventhHillShelters'
import {
  endStacks,
  craftRoofParts,
  apronTop,
  upper,
  lower,
  craft,
  pair,
  rear,
  buildings,
  approaches,
  spans,
  landings,
  porchRails,
  hillRoof,
  isWestSeventhHillNorth,
  recessedWalls,
} from './westSeventhHillNorthPlan'
const trim = 0xf1e9d7,
  slate = 0x444b4c,
  grout = 0x9c9082
export function westSeventhHillNorth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const { id, p } = b
  if (!isWestSeventhHillNorth(id)) return
  const { base, eave, paint, roof, ridges } = buildings[id],
    start = g.uv.length
  const box = (c: number, u: number, v: number, y: number, w: number, d: number, h: number) =>
    g.box(c, ...at(u, v, y), w, h, d, -0.306)
  const { sash, entrance } = houseTrim(g, id, near)
  const body = recessedWalls(b),
    flight = approaches.find((s) => s.id === id)
  const low = Math.min(base, ...p.map((q) => ground(...q))) - 0.88
  const cottage = id === upper || id === lower
  for (let i = 0; i < body.length; i++) {
    const f = face(g, body, i),
      L = f.length
    stone(f, grout, low, base - 0.11)
    if (cottage || id === pair) stone(f, paint, base - 0.11, eave)
    else f.plate(paint, f.m, (base - 0.11 + eave) * 0.5, 0, L, eave - base + 0.11)
    f.box(trim, f.m, eave - 0.089, 0.011, L + 0.091, 0.176, 0.194)
    if (flight && i === body.length - 1) {
      const [u, v] = inAvenue(...body[i]),
        [U, V] = inAvenue(...body[0])
      const t = ((flight.u - u) * (U - u) + (flight.v - v) * (V - v)) / L
      entrance(f, t, base, 1.08, 2.17, cottage ? 0x746050 : 0x543824)
      for (const sign of [-1, 1]) {
        const x = t + sign * (cottage ? 3.24 : 2.14)
        sash(f, x, base + 0.639, cottage ? 1.032 : 1.452, cottage ? 1.617 : 1.86, cottage ? 1 : 2)
        if (near && cottage)
          for (const side of [-1, 1]) {
            f.box(0x555947, x + side * 0.793, base + 1.445, 0.045, 0.425, 1.69, 0.055)
            for (let j = 0; j < 11; j++)
              f.plate(0x414737, x + side * 0.793, base + 0.723 + 0.142 * j, 0.079, 0.353, 0.049)
          }
      }
      if (near) {
        f.plate(0x423728, t, base + 2.316, 0.056, 1.32, 0.277)
        if (light) f.plate(0xf5c384, t, base + 2.316, 0.068, 1.181, 0.172, light)
        for (let j = -2; j <= 2; j++) f.plate(trim, t + j * 0.23, base + 2.316, 0.078, 0.022, 0.187)
      }
      continue
    }
    if (L < 2.55) continue
    if (!flight && id !== pair) {
      if (i === 0) {
        const w = Math.min(2.24, L - 0.39),
          h = Math.min(eave - base - 0.18, 2.16)
        f.box(slate, f.m, base + h * 0.5, 0.043, w, h, 0.112)
        if (near)
          for (let j = 0; j < 9; j++)
            f.plate(0x988d7c, f.m, base + (h * (j + 0.5)) / 9, 0.115, w - 0.15, h / 9 - 0.027)
      } else if (id === rear && L > 5) sash(f, f.m, base + 0.88, 1.305, 1.13, 2)
      continue
    }
    if (id === pair && i === 3) {
      for (const x of [2.04, 4.68, 8.07, 10.63]) sash(f, x, base + 0.876, 1.163, 1.12, 1, 0x776d5e)
      if (near)
        for (let j = -2; j <= 2; j++) f.plate(slate, 6.07, eave + 0.94 + j * 0.071, 0.046, 1.016, 0.038)
      continue
    }
    const n = Math.max(1, Math.floor(L / (cottage ? 3.71 : 3.0)))
    for (let j = 0; j < n; j++) {
      const t = (L * (j + 0.5)) / n
      if (id === pair && L > 24 && (j === 2 || j === n - 3)) entrance(f, t, base, 1.06, 2.12, 0x584b3f)
      else
        sash(
          f,
          t,
          base + 0.802,
          id === craft ? 1.028 : 1.305,
          id === craft ? 1.913 : 1.274,
          1,
          id === craft ? slate : trim
        )
    }
    if (id === craft && (i === 1 || i === 3)) sash(f, f.m, eave + 0.414, 1.382, 1.559, 2, slate)
  }
  if (flight) {
    const [l, n, r, s] = landings[id],
      u = (l + r) * 0.5,
      v = (n + s) * 0.5
    const w = r - l,
      d = s - n
    box(grout, u, v, (base + low) * 0.5 - 0.073, w, d, base - low - 0.146)
    box(0xb8aa98, u, v, base - 0.073, w, d, 0.146)
    box(0xcfbfa9, u, v, eave - 0.13, w + 0.071, d + 0.076, 0.26)
    stairs(g, id, near, approaches)
    for (const t of spans[id]) {
      const [x, z] = stairPoint(flight, t, -0.185)
      const h = eave - base - 0.257
      const post = (tone: number, width: number, y: number, H: number) =>
        g.box(tone, x, base + y, z, width, H, width, -0.306)
      post(trim, cottage ? 0.154 : 0.302, h / 2, h + 0.018)
      post(
        cottage ? trim : grout,
        cottage ? 0.236 : 0.451,
        cottage ? 0.152 : 0.544,
        cottage ? 0.304 : 1.088
      )
      post(trim, cottage ? 0.273 : 0.467, h - 0.125, 0.25)
      if (near && id === craft) post(trim, 0.492, 1.094, 0.088)
    }
    for (const [x, z] of porchRails(flight)) {
      const f = wall(g, x, z, base)
      const h = cottage ? 0.824 : 1.018
      f.box(trim, f.m, h, 0, f.length + 0.071, 0.084, 0.107)
      if (id === craft) f.box(0xb2a693, f.m, h / 2, 0, f.length, h, 0.252)
      else {
        f.box(trim, f.m, 0.175, 0, f.length, 0.086, 0.096)
        const N = near ? Math.ceil(f.length / 0.164) : 2
        for (let j = 0; j <= N; j++) f.box(trim, (f.length * j) / N, h / 2, 0, 0.036, h, 0.046)
      }
    }
    if (id === craft) {
      const [projecting] = craftRoofParts(p)
      const f = face(g, projecting, projecting.length - 1)
      f.box(slate, f.m, eave + 2.08, 0.028, 3.82, 1.61, 0.065)
      for (const side of [-1, 1]) f.box(trim, f.m + side * 1.933, eave + 2.07, 0.07, 0.102, 1.735, 0.144)
      // A continuous window band above the porch. Keep the sill inside
      // the side trim so it cannot project over the lower roof.
      for (const y of [1.37, 2.78]) f.box(trim, f.m, eave + y, 0.063, 3.83, 0.092, 0.149)
      for (let i = -2; i <= 2; i++) {
        const t = f.m + i * 0.714
        f.plate(0x516474, t, eave + 2.08, 0.077, 0.61, 1.221)
        f.plate(slate, t, eave + 2.13, 0.094, 0.632, 0.051)
        if (near) {
          f.plate(slate, t, eave + 2.401, 0.093, 0.031, 0.536)
          f.plate(slate, t, eave + 2.426, 0.095, 0.621, 0.034)
        }
      }
      for (let i = -2; i <= 2; i++) f.plate(slate, f.m, eave + 3.73 + i * 0.082, 0.084, 0.72, 0.054)
    }
  }
  const [main, apron] = id === craft ? craftRoofParts(p) : [p]
  cutRoof(g, main, ridgeCuts(ridges, eave), (q) => hillRoof(id, ...q), eave, roof, paint, trim)
  if (apron)
    cutRoof(
      g,
      apron,
      [[1, 0, -737.753 + (28.363 - eave) / 0.726]],
      (q) => apronTop(q[0]),
      eave,
      roof,
      paint,
      trim
    )
  if (endStacks[id]) {
    const [u, v, y] = endStacks[id],
      h = y - eave
    box(0x998b77, u, v, eave + h / 2 - 0.06, 0.74, 0.64, h - 0.12)
    box(0xb9ad97, u, v, y - 0.06, 0.81, 0.71, 0.12)
    if (near) {
      box(0x403833, u, v, y + 0.006, 0.461, 0.341, 0.012)
      for (let j = 1; j <= 4; j++) box(grout, u, v, y - 0.12 - 0.172 * j, 0.759, 0.651, 0.024)
    }
  }
  probeWindows(g, start, probe)
  if (id === lower) westSeventhHillShelters(g, ground, near)
}
