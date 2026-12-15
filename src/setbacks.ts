import { ninthEastWall } from './ninthEast'
import { sixth, centerId as american } from './sixthPlan'
import { sixthFront } from './sixth'
import { probeWindows } from './windowGrid'
import { americanWall, arcade } from './american'
import { wall } from './frontage'
import { boathouse } from './boathouse'
import { Batch, hash, type V } from './mesh'
import type { Building, Point } from './world'
import { setbacks } from './roofPlan'
export { setbacks } from './roofPlan'
// Wall material, base tone, exposed trim, window pitch.
const palettes: Record<string, [number, number, number, number]> = {
  hotel: [6, 0xd6c6ab, 0xf1dfc4, 3.58],
  spring: [2, 0x71969e, 0xdbe1db, 1.56],
  office: [10, 0xb9a694, 0xdbcbbb, 2.35],
  plant: [0, 0xc1b5a4, 0xebe2ce, 5.8],
  collar: [0, 0x787d7b, 0xb1b2ae, 2.7],
  press: [0, 0xaeb8b8, 0xdde0db, 3.55],
  sand: [1, 0xd3bda4, 0xf0dbc3, 3.32],
  buff: [4, 0xdccab0, 0xf4eadb, 3.6],
  stone: [4, 0xb2aaa2, 0xe7dfd0, 3.4],
  deck: [5, 0x928f89, 0xc6bfb5, 3.2],
  ivory: [10, 0xb9c3c8, 0xf4f0e7, 2.86],
  copper: [10, 0x906046, 0xc88154, 3.1],
  blue: [2, 0x54809a, 0x94b3c8, 1.84],
  smoke: [3, 0x455664, 0x82959e, 1.77],
  silver: [11, 0xb5bcbe, 0xe1e2de, 2.7],
  terrace: [6, 0x8da1ac, 0xe9dbc7, 3.18],
  brick: [9, 0x9a543c, 0xe6cea9, 3.13],
  bronze: [10, 0x705a4a, 0x907e6b, 1.97],
  brass: [8, 0x907255, 0xc1a87f, 3.08],
  granite: [10, 0x976f66, 0xd39f88, 2.71],
  plaza: [8, 0xaa947d, 0xead7bc, 3.48],
  slate: [10, 0x496074, 0x7292a4, 1.93],
  black: [10, 0x282e33, 0x414a53, 1.77],
  cap: [0, 0x8d8982, 0xb0aba5, 3],
  crown: [0, 0x588398, 0xe6efff, 2],
}

function skylight(g: Batch, p: Point[], base: number, peak: number, vault: boolean, near: boolean) {
  const [[x, z], [a, b], , [u, v]] = p
  const width = Math.hypot(a - x, b - z),
    length = Math.hypot(u - x, v - z)
  const at = (s: number, t: number, h: number): V => [
    x + (a - x) * s + (u - x) * t,
    h,
    z + (b - z) * s + (v - z) * t,
  ]
  const level = (s: number) =>
    vault
      ? peak - 15.97 + Math.sqrt(15.97 ** 2 - ((s - 0.5) * width) ** 2)
      : peak - 2 * Math.abs(s - 0.5) * (peak - base)
  const n = vault ? 20 : 2
  for (let i = 0; i < n; i++) {
    const l = i / n,
      r = (i + 1) / n,
      L = level(l),
      R = level(r)
    g.quad(at(l, 0, L), at(r, 0, R), at(r, 1, R), at(l, 1, L), vault ? 0x668796 : 0x48728e)
    for (const t of [0, 1]) {
      const start = g.pos.length / 3
      for (const point of [at(0.5, t, base), at(l, t, L), at(r, t, R)]) g.vertex(...point, 0x435d70)
      g.idx.push(start, start + 1, start + 2)
    }
    if (!near) continue
    const count = Math.round(length / 2.22)
    for (let j = 0; j <= count; j++) {
      const t = j / count,
        w = 0.043 / length
      g.quad(
        at(l, t - w, L + 0.024),
        at(r, t - w, R + 0.024),
        at(r, t + w, R + 0.024),
        at(l, t + w, L + 0.024),
        0xb7c6cb
      )
    }
  }
  if (vault)
    for (const s of [0, 1]) {
      const h = level(s)
      g.quad(at(s, 0, base), at(s, 1, base), at(s, 1, h), at(s, 0, h), 0x6c858e)
      // Close the small triangles below each springing point.
      for (const t of [0, 1]) {
        const start = g.pos.length / 3
        for (const point of [at(0.5, t, base), at(s, t, base), at(s, t, h)]) g.vertex(...point, 0x435d70)
        g.idx.push(start, start + 1, start + 2)
      }
    }
}

export function steppedBuilding(
  b: Building,
  y: number,
  grade: (x: number, z: number) => number,
  near: boolean,
  walls: Batch,
  g: Batch,
  light: Batch,
  parcels: number[],
  probe: number
) {
  const layers = setbacks[b.id]
  if (!layers) return false
  if (b.id === '505907') {
    boathouse(g, light, near)
    return true
  }
  if (b.id === american || b.id === sixth) {
    const start = g.uv.length
    if (b.id === american) arcade(g, light, near)
    else sixthFront(g, light, near, grade)
    probeWindows(g, start, probe)
  }
  const phase = (hash(b.id) % 1103) * 0.015
  for (const [index, { parent, top, floors, finish, p = b.p }] of layers.entries()) {
    const low = parent < 0 ? y : layers[parent].top
    if (finish === 'hip') {
      // The shorter pair of opposite edges forms the two triangular ends.
      const length = (i: number) => Math.hypot(p[(i + 1) % 4][0] - p[i][0], p[(i + 1) % 4][1] - p[i][1])
      const k = length(0) < length(1) ? 0 : 1
      const t = (length(k) / length(1 - k)) * 0.5
      const e = p.map((_, i): V => [p[(k + i) % 4][0], low, p[(k + i) % 4][1]])
      function ridge(s: number): V {
        return [
          (e[0][0] + e[1][0]) * 0.5 + s * (e[3][0] - e[0][0]),
          top,
          (e[0][2] + e[1][2]) * 0.5 + s * (e[3][2] - e[0][2]),
        ]
      }
      const a = ridge(t),
        b = ridge(1 - t)
      g.quad(e[1], e[2], b, a, 0x777875)
      g.quad(e[3], e[0], a, b, 0x676a6b)
      for (const triangle of [
        [e[0], e[1], a],
        [e[2], e[3], b],
      ]) {
        const j = g.pos.length / 3
        for (const v of triangle) g.vertex(...v, 0x868682)
        g.idx.push(j, j + 1, j + 2)
      }
      continue
    }
    if (finish === 'vault' || finish === 'ridge') {
      skylight(g, p, low, top, finish === 'vault', near)
      continue
    }
    if (finish === 'spire') {
      const [[x, z]] = p
      for (let j = 0; j < 5; j++) {
        const h = (top - low) / 5
        light.cyl(0xd7eaff, x, low + (j + 0.5) * h, z, 0.54 - j * 0.092, h, 0, 0, 10)
        if (near) g.cyl(0x415869, x, low + j * h + 0.08, z, 0.595 - j * 0.092, 0.15)
      }
      continue
    }
    const [style, color, trim, pitch] = b.id === american ? palettes.cap : palettes[finish]
    const rise = top - low,
      step = rise / Math.max(floors, 1)
    // Custom terraces and gable close these roofs below.
    if (b.id !== '505265' || ![0, 1, 3, 4].includes(index))
      g.cap(p, top, finish === 'deck' ? 0x686961 : finish === 'cap' ? 0xbdb7ae : 0x928d82)
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [X, Z] = p[(i + 1) % p.length]
      const L = Math.hypot(X - x, Z - z)
      if (L < 0.001) continue
      const dx = (X - x) / L,
        dz = (Z - z) / L
      const at = (s: number, h: number, d = 0): V => [x + dx * s - dz * d, h, z + dz * s + dx * d]
      const panel = (c: number, t: number, w: number, h: number, H: number, d: number, to = g) =>
        to.quad(at(t, h, d), at(t + w, h, d), at(t + w, H, d), at(t, H, d), c)
      const bays = Math.max(1, Math.round(L / pitch)),
        span = L / bays
      if (parent < 0 && !(b.id === '505265' && (i === 4 || i === 5))) panel(0x746d64, 0, L, Math.min(y, grade(x, z), grade(X, Z)) - 1, y, 0)
      if (b.id === '505265' && ninthEastWall(wall(g, [x,z], [X,Z], 0), light, index, i, low, top, near, grade, probe)) continue
      if (b.id === american) {
        americanWall(
          wall(g, [x, z], [X, Z], 0),
          light,
          walls,
          parcels,
          probe,
          phase + i * 0.413 + index,
          index,
          low,
          top,
          floors,
          near
        )
        continue
      }
      if (b.id === sixth && (index === 0 || index === 1 || index === 6 || index >= 10)) {
        panel(index === 1 ? 0xbd9274 : index >= 10 ? 0x9d8775 : 0xc9b89d, 0, L, low, top, 0)
        continue
      }
      const cladding = finish === 'press' || finish === 'plant'
      if (floors && !cladding) {
        for (let k = 0; k < 4; k++) parcels.push(phase + i * 0.413 + index, probe)
        walls.quad(at(0, low), at(L, low), at(L, top), at(0, top), color, bays, floors, 0.84, style * 256)
      } else panel(color, 0, L, low, top, 0)
      if (finish === 'crown' && L > 1)
        for (let j = 0; j < bays; j++) {
          const start = (j + 0.31) * span
          panel(trim, start, 0.18, low + ((j * 13) % 7) * 0.53, top - 0.05, 0.06, light)
        }
      if (!near || L < 0.66) continue
      panel(trim, 0, L, top - 0.16, top, 0.045)
      panel(0x45423d, 0, L, top - 0.29, top - 0.16, 0.029)
      if (finish === 'office' && i === 2) {
        // Project the entry onto the long western elevation. The center
        // of the interaction zone is 1.4 m out on the sidewalk.
        const m = L / 2
        const [u, , v] = at(m, 0)
        const base = grade(u, v)
        for (let k = 0; k < 8; k++) {
          const t = m - 3.52 + k * 0.88
          const floor = (s: number, d: number): V => {
            const [x, , z] = at(s, 0, d)
            return [x, grade(x, z) + 0.048, z]
          }
          for (let j = 0; j < 5; j++) {
            const z = j * 0.91
            g.quad(
              floor(t, z),
              floor(t + 0.863, z),
              floor(t + 0.863, z + 0.896),
              floor(t, z + 0.896),
              [0xb4aa97, 0xb7ac97, 0xbdb4a0][(k * 2 + j) % 3]
            )
          }
        }
        const jamb = (
          c: number,
          t: number,
          h: number,
          d: number,
          w: number,
          height: number,
          depth: number
        ) => g.box(c, ...at(m + t, base + h, d - 0.19), w, height, depth, -Math.atan2(dz, dx))
        jamb(0x253032, 0, 1.52, 0.13, 5.3, 3.45, 0.34)
        for (const sign of [-1, 1]) {
          jamb(0x667f80, sign * 0.59, 1.48, 0.31, 1.06, 2.23, 0.04)
          jamb(0x445e64, sign * 1.86, 1.48, 0.31, 1.17, 2.23, 0.04)
          jamb(0xa89a81, sign * 0.14, 1.23, 0.405, 0.058, 0.78, 0.105)
          jamb(0xb3a18b, sign * 2.67, 1.55, 0.19, 0.31, 3.68, 0.48)
          jamb(0x789290, sign * 1.26, 2.92, 0.315, 2.39, 0.46, 0.025)
        }
        jamb(0x443d34, 0, 3.38, 1.07, 6.61, 0.21, 2.48)
        jamb(0xc49a65, 0, 3.53, 1.08, 6.71, 0.13, 2.54)
        panel(0xffdfa5, m - 2.4, 4.8, base + 3.305, base + 3.36, 2.135, light)
      }
      if (cladding) {
        if (L < 2) continue
        // Sheet joints, dark drip edge and clerestory. No office
        // window grid on the tall press enclosure.
        panel(0x514c46, 0, L, low, low + 0.33, 0.053)
        const upper = finish === 'press'
        if (upper) panel(0x3e585f, 0, L, top - 2.04, top - 0.79, 0.038)
        for (let j = 0; j < bays; j++) {
          panel(trim, j * span, 0.113, low, top - 0.19, 0.08)
          for (let k = 1; k < 4; k++)
            panel(
              0x948f87,
              j * span + (span * k) / 4,
              0.023,
              low + 0.3,
              top - (upper ? 2.04 : 0.28),
              0.022
            )
        }
        continue
      }
      if (!floors || L < 3) continue
      const historic = finish === 'brick',
        glass = style === 10 || style === 2 || style === 3
      for (let j = 0; j < bays; j++) {
        const t = span * j
        if (finish === 'office' && i === 2 && Math.abs(t - L / 2) < 2.6) {
          panel(trim, t, 0.078, low + step, top, 0.053)
          continue
        }
        let w = glass ? 0.078 : finish === 'deck' ? 0.18 : 0.23
        let accent = trim
        if (finish === 'copper') {
          w = j % 3 === 0 ? 0.78 : 0.38
          accent = [0xa85435, 0xca7541, 0x713f31][(j * 17 + i) % 3]
        }
        if (finish === 'ivory' || historic) w = historic ? 0.53 : 0.38
        if (historic || finish === 'ivory' || finish === 'copper' || (parent < 0 && j % 3 === 0))
          g.box(accent, ...at(t + w * 0.5, (top + low) / 2, 0.084), w, rise, 0.24, -Math.atan2(dz, dx))
        else panel(accent, t, w, low, top, 0.053)
      }
      for (let j = 0; j < floors; j++) {
        const h = low + j * step
        const depth =
          finish === 'terrace' ? 0.24 : finish === 'black' ? 0.47 : finish === 'deck' ? 0.39 : 0.12
        panel(trim, 0, L, h, h + depth, 0.049)
        // Keep balconies off party walls where adjoining wings still
        // rise over the slab. Edge indices refer to the clipped plates.
        const shared =
          b.id === '655236'
            ? (index === 1 && [4, 5, 6, 14, 15, 16].includes(i) && h < 57.7) ||
              ((index === 5 || index === 6) && [0, 1, 3].includes(i))
            : b.id === '653992' && index === 2 && i === 5 && h < 34.6
        if (
          (finish === 'terrace' ||
            (finish === 'hotel' && L > 12) ||
            (finish === 'spring' && index === 2 && L > 16)) &&
          L > 9 &&
          !shared &&
          j > 0
        ) {
          for (const t of finish === 'spring' ? [0.012, 0.78] : [0.05, 0.71]) {
            const l = L * t,
              r = l + L * (finish === 'spring' ? 0.208 : 0.24)
            g.quad(at(l, h), at(r, h), at(r, h, 1.04), at(l, h, 1.04), 0xa29988)
            panel(0x617d89, l, r - l, h, h + 0.85, 1.04)
            panel(0xc5bca8, l, r - l, h + 0.85, h + 0.93, 1.04)
            for (const p of [l, r])
              g.quad(at(p, h), at(p, h, 1.04), at(p, h + 0.93, 1.04), at(p, h + 0.93), 0x78898e)
          }
        }
      }
      if (historic)
        for (const h of [top - 1, top - 0.48, low + step, low + step * 6]) {
          g.box(trim, ...at(L / 2, h, 0.14), L + 0.36, 0.27, 0.67, -Math.atan2(dz, dx))
        }
    }
  }
  return true
}
