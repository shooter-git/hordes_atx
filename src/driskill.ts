import { driskillId, driskillParts, porchPosts, porches } from './driskillPlan'
import { radial, wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { probeWindows, windowBand } from './windowGrid'
import type { Building, Point } from './world'

type Ground = (x: number, z: number) => number
const brick = 0xb76c48,
  ochre = 0xc79166,
  stone = 0xe2caa1,
  cream = 0xf4e5c8,
  shade = 0x876952,
  granite = 0xa57865,
  bronze = 0x513828,
  glass = 0x30343a,
  iron = 0x3a3930,
  tile = 0x635953

function triangle(g: Batch, c: number, a: V, b: V, d: V) {
  const k = g.pos.length / 3
  for (const p of [a, b, d]) g.vertex(...p, c)
  g.idx.push(k, k + 1, k + 2)
}
function skin(f: Face, y: number, Y: number, c: number) {
  const stonework = c === stone
  f.plate(c, f.m, (y + Y) / 2, 0, f.length, Y - y)
  const u = stonework ? 3000 : 1000,
    U = u + f.length / (stonework ? 1.06 : 0.239),
    size = stonework ? 0.51 : 0.087
  f.g.uv.splice(-8, 8, u, y / size, U, y / size, U, Y / size, u, Y / size)
}
function groundAt(f: Face, t: number, ground: Ground) {
  const [x, , z] = f.at(t, 0, 0)
  return ground(x, z)
}
function pane(f: Face, t: number, y: number, w: number, h: number, d: number, n = 1) {
  f.plate(glass, t, y, d, w, h)
  windowBand(f.g, n, Math.floor(y / 3.37), Math.floor(147 + t * 3.31))
}
// Recessed segmental and semicircular heads. The fanlight, reveal and
// staggered limestone arch are separate surfaces on the same material.
// A gridded storefront with a solid sill and a brass transom. Do not
// stretch the upper-storey blind shader across the public ground arches.
function storefront(f: Face, t: number, y: number, top: number, w: number, near: boolean) {
  const height = top - y,
    middle = (y + top) / 2,
    transom = top - 0.61
  const edge = 0x302b23,
    brass = 0x99754b
  f.plate(0x273939, t, middle, 0.061, w, height)
  f.plate(0x544537, t, y + 0.26, 0.101, w, 0.52)
  f.plate(edge, t, transom, 0.123, w, 0.109)
  if (!near) return
  const panes = w > 3 ? 4 : 3
  for (let i = 0; i < panes; i++) {
    const u = t + ((i + 0.5 - panes / 2) * w) / panes
    const h = transom - y - 0.52
    f.plate(
      (Math.floor(3 * t) + i) % 3 === 0 ? 0x2a3737 : 0x384743,
      u,
      y + 0.52 + h / 2,
      0.08,
      w / panes - 0.059,
      h - 0.075
    )
    f.plate(0x78654a, u, top - 0.31, 0.084, w / panes - 0.072, 0.41)
    f.plate(0x392e25, u, y + 0.28, 0.108, w / panes - 0.125, 0.292)
  }
  f.plate(brass, t, y + 0.536, 0.121, w, 0.044)
  f.plate(edge, t, y + 1.35, 0.114, w, 0.053)
  f.plate(brass, t, transom + 0.05, 0.128, w, 0.027)
}
// The main entrance and clipped corner have glazed double doors with
// independent reveals and raised pulls. Their leaves are fixed scenery.
function entrance(f: Face, t: number, y: number, near: boolean) {
  const bronze = 0x59402d,
    brass = 0xc49a60
  f.plate(0x242b2b, t, y + 1.29, 0.131, 2.1, 2.59)
  for (const s of [-1, 1]) {
    const u = t + s * 0.491
    f.plate(bronze, u, y + 1.28, 0.145, 0.964, 2.51)
    f.plate(0x2c3937, u, y + 1.514, 0.156, 0.77, 1.75)
    if (!near) continue
    f.plate(0x30251d, u, y + 0.356, 0.16, 0.784, 0.421)
    f.plate(0x705038, u, y + 0.356, 0.17, 0.69, 0.319)
    f.plate(brass, u, y + 0.146, 0.182, 0.909, 0.16)
    f.plate(brass, u, y + 1.55, 0.184, 0.765, 0.038)
    f.plate(brass, u, y + 1.514, 0.185, 0.03, 1.75)
    f.box(brass, t + s * 0.113, y + 1.17, 0.246, 0.039, 0.535, 0.044)
    f.box(bronze, t + s * 1.034, y + 1.315, 0.157, 0.114, 2.666, 0.129)
  }
  f.plate(0x9e8157, t, y + 2.563, 0.196, 2.18, 0.079)
}

function arch(
  f: Face,
  t: number,
  bottom: number,
  spring: number,
  w: number,
  rise: number,
  near: boolean,
  trim: number
) {
  const { g } = f
  const n = near ? (w > 2 ? 10 : w > 1 ? 6 : 4) : w > 2 ? 4 : 3
  const carved = near && w > 1
  const r = w / 2,
    mid = (bottom + spring) / 2,
    h = spring - bottom
  const top = 0.055,
    edge = near ? 0.198 : 0.109
  if (bottom < 24) storefront(f, t, bottom, spring, w, near)
  else pane(f, t, mid, w, h, top, w > 3.8 ? 2 : 1)
  const pt = (i: number, out: number, z: number) =>
    f.at(
      t + (r + out) * Math.cos((Math.PI * i) / n),
      spring + (rise + out) * Math.sin((Math.PI * i) / n),
      z
    )
  for (let i = 0; i < n; i++) {
    triangle(g, glass, f.at(t, spring, top), pt(i, 0, top), pt(i + 1, 0, top))
    if (carved) g.quad(pt(i, 0, top), pt(i, 0, edge), pt(i + 1, 0, edge), pt(i + 1, 0, top), shade)
    g.quad(
      pt(i, 0, edge),
      pt(i, trim, edge),
      pt(i + 1, trim, edge),
      pt(i + 1, 0, edge),
      i % 2 ? stone : cream
    )
  }
  if (!carved) return
  for (const s of [-1, 1]) {
    const a = t + s * r
    g.quad(
      f.at(a, bottom, top),
      f.at(a, spring, top),
      f.at(a, spring, edge),
      f.at(a, bottom, edge),
      shade
    )
    f.plate(stone, a + s * trim * 0.42, mid, edge, trim * 0.84, h)
    if (w > 1.7) f.plate(cream, a + s * trim * 0.31, spring, edge + 0.032, trim * 1.7, 0.117)
  }
  f.plate(bronze, t, spring - 0.046, top + 0.038, w, 0.089)
  if (w > 1.15) f.plate(bronze, t, mid, top + 0.034, 0.065, h)
  if (w > 1.65) {
    f.plate(cream, t, spring + rise + trim * 0.44, edge + 0.021, 0.22, trim * 1.27)
    for (let i = 2; i < n; i += 2)
      g.quad(
        f.at(t - 0.02, spring, top + 0.024),
        f.at(t + 0.02, spring, top + 0.024),
        pt(i - 0.05, 0, top + 0.024),
        pt(i + 0.05, 0, top + 0.024),
        bronze
      )
  }
}
function ledge(f: Face, t: number, w: number, h: number, d: number, near: boolean) {
  if (near) f.box(cream, t, h, d / 2, w, 0.139, d)
  else f.plate(stone, t, h, d, w, 0.187)
  f.plate(shade, t, h - 0.143, 0.032, w, 0.18)
}
// Square end posts and turned stone balusters. Side rails wrap the
// projecting platforms instead of stopping abruptly at the street face.
function balustrade(f: Face, t: number, w: number, y: number, d: number, near: boolean) {
  const { g } = f
  const n = Math.ceil(w / 0.26)
  if (near) {
    f.box(stone, t, y + 0.094, d, w, 0.18, 0.21)
    f.box(cream, t, y + 0.879, d, w + 0.05, 0.148, 0.245)
  } else {
    f.plate(stone, t, y + 0.094, d, w, 0.18)
    f.plate(cream, t, y + 0.879, d, w + 0.05, 0.148)
  }
  for (let i = 0; i <= n; i++) {
    const u = t + (i / n - 0.5) * w
    if (near && i > 0 && i < n) {
      for (const s of [-1, 1])
        g.quad(
          f.at(u - 0.07, y + 0.495, d),
          f.at(u + 0.07, y + 0.495, d),
          f.at(u + 0.04, y + 0.495 + s * 0.32, d),
          f.at(u - 0.04, y + 0.495 + s * 0.32, d),
          stone
        )
    } else if (near || !(i % 2)) f.plate(stone, u, y + 0.49, d, i === 0 || i === n ? 0.208 : 0.094, 0.68)
  }
}
function balcony(f: Face, t: number, w: number, y: number, d: number, near: boolean, thickness = 0.31) {
  f.box(stone, t, y - thickness / 2, (d - 0.02) / 2, w, thickness, d + 0.02)
  f.plate(shade, t, y - thickness + 0.057, d + 0.01, w, 0.118)
  balustrade(f, t, w - 0.18, y, d - 0.117, near)
  for (const s of [-1, 1]) {
    const side = t + s * (w / 2 - 0.12)
    const edge = (offset: number): Point => {
      const [x, , z] = f.at(side, 0, offset)
      return [x, z]
    }
    balustrade(wall(f.g, edge(0.08), edge(d - 0.117), 0), (d - 0.197) / 2, d - 0.197, y, 0, near)
  }
}
function portico(f: Face, t: number, porch: (typeof porches)[number], near: boolean, ground: Ground) {
  const { depth, shaft, first, second } = porch
  for (const y of [first, second]) balcony(f, t, 10.96, y, depth, near, 0.47)
  for (const dx of porchPosts) {
    const [x, , z] = f.at(t + dx, 0, shaft)
    const low = ground(x, z)
    for (const [base, top] of [
      [low - 0.53, first - 0.47],
      [first, second - 0.47],
    ]) {
      f.g.cyl(stone, x, (base + top) / 2, z, 0.228, top - base, 0, 0, near ? 8 : 5)
      if (!near) continue
      f.box(
        granite,
        t + dx,
        base < low ? low + 0.273 : base + 0.204,
        shaft,
        0.565,
        base < low ? 0.76 : 0.41,
        0.565
      )
      f.box(stone, t + dx, top - 0.131, shaft, 0.692, 0.268, 0.692)
      f.box(cream, t + dx, top - 0.336, shaft, 0.544, 0.144, 0.544)
      f.plate(shade, t + dx, top - 0.149, depth + 0.03, 0.577, 0.237)
    }
  }
}
// A pitched roof runs inland behind each masonry gable. The carved rim
// rises above the roof, with a short crest at the center of each front.
function gable(
  f: Face,
  t: number,
  width: number,
  peak: number,
  run: number,
  near: boolean,
  main = false
) {
  const { g } = f
  const eave = 39.81,
    offset = main ? 0.25 : 0.17
  const P = (x: number, h: number, z: number) => f.at(t + x, h, z)
  triangle(g, brick, P(-width / 2, eave, offset), P(width / 2, eave, offset), P(0, peak, offset))
  for (const s of [-1, 1]) {
    const w = (s * width) / 2,
      ridge = peak - (main ? 1.22 : 0.3)
    g.quad(P(w, eave, 0), P(0, ridge, 0), P(0, ridge, -run), P(w, eave, -run), s < 0 ? tile : 0x87796b)
    g.quad(P(0, ridge, 0), P(w, eave, 0), P(w, eave, offset), P(0, peak, offset), granite)
    g.quad(
      P(0, peak, offset + 0.06),
      P(w, eave, offset + 0.06),
      P(w, eave - 0.3, offset + 0.06),
      P(0, peak - 0.38, offset + 0.06),
      cream
    )
  }
  triangle(
    g,
    granite,
    P(-width / 2, eave, -run),
    P(width / 2, eave, -run),
    P(0, peak - (main ? 1.22 : 0.3), -run)
  )
  if (near || main) {
    const { length } = f
    // Small circular opening at the apex of the clipped corner.
    if (length < 6) {
      radial(f, cream, t, eave + 0.76, 0.198, 0.486, 0.486)
      radial(f, shade, t, eave + 0.76, 0.218, 0.253, 0.253)
    }
    f.box(stone, t, peak + 0.166, offset, 0.258, 0.463, 0.254)
    if (main) {
      f.g.cyl(stone, ...P(0, peak + 0.983, offset), 0.18, 1.235, 0, 0, 6)
      f.g.oval(cream, ...P(0, peak + 1.67, offset), 0.21, 0.334, 0.19, 0, 0, 0, true)
    }
    if (near && length > 8) f.plate(cream, t, eave + 0.575, offset + 0.023, main ? 1.68 : 0.62, 0.281)
  }
}

function historicFace(f: Face, side: 'east' | 'south' | 'west', near: boolean, ground: Ground) {
  const south = side === 'south',
    east = side === 'east'
  const center = south ? 63.76 - 44.11 : east ? 768.46 - 743.64 : 743.64 - 720.35
  const lower = (groundAt(f, 0, ground) + groundAt(f, f.length, ground)) * 0.5
  for (const h of [25.48, 30.67, 35.16, 39.65]) ledge(f, f.m, f.length, h, 0.242, near)
  gable(f, center, south ? 11.4 : 12.8, 47.05, south ? 13.9 : east ? 13.83 : 13.62, near, true)
  if (side === 'west') {
    // The west wall faces the narrow alley. Keep the two measured
    // crests and use simpler recessed glazing above the lower roofs.
    for (const t of [center - 9.43, center + 16.84]) gable(f, t, 4.13, 42.08, 3.13, near)
    for (const y of [27.73, 32.64, 37.13]) {
      const n = 12
      for (let k = 0; k < n; k++) {
        const t = ((k + 0.5) * f.length) / n
        if (y < 30 && t < 16.15) continue
        arch(f, t, y - 1.02, y + 0.42, 1.4, 0.63, false, 0.132)
      }
    }
    return
  }
  for (const s of [-1, 1]) {
    const span = s < 0 ? center : f.length - center
    const small = center + s * (south ? 12.26 : east ? (s < 0 ? 17.03 : 13.77) : s < 0 ? 9.43 : 16.84)
    const half = Math.min(2.07, Math.abs(small - center) - 6.05)
    gable(f, small, half * 2, 42.08, 3.13, near)
    // The two outer runs flank a narrow, pointed pavilion.
    const bounds = [
      [5.75, Math.abs(small - center) - half],
      [Math.abs(small - center) + half, span],
    ]
    for (const [a, b] of bounds) {
      const L = b - a
      if (L < 1.5) continue
      const n = Math.max(1, Math.round(L / 4.8)),
        step = L / n
      for (let i = 0; i < n; i++) {
        const t = center + s * (a + step * (i + 0.5))
        const groundY = groundAt(f, t, ground)
        arch(
          f,
          t,
          groundY - 0.065,
          22.665,
          Math.min(4.05, step - 0.48),
          Math.min(1.98, step * 0.4),
          near,
          0.26
        )
        arch(f, t, 26.12, 28.72, Math.min(2.08, step * 0.48), 0.47, near, 0.24)
        for (const dir of [-1, 1])
          arch(f, t + dir * step * 0.138, 31.34, 33.57, Math.min(1.11, step * 0.224), 0.551, near, 0.15)
        for (let j = 0; j < 4; j++)
          arch(
            f,
            t + (j - 1.5) * step * 0.188,
            36.05,
            37.88,
            Math.min(0.685, step * 0.141),
            0.4,
            near,
            0.099
          )
        if (near) {
          f.plate(cream, t, 26.13, 0.211, Math.min(2.51, step * 0.57), 0.114)
          f.plate(cream, t, 36.02, 0.205, step * 0.788, 0.115)
        }
      }
    }
    for (const dir of [-1, 1]) {
      const post = small + dir * (half - 0.072)
      f.plate(stone, post, 32.43, 0.178, 0.211, 14.88)
      if (near) f.box(cream, post, 39.88, 0.21, 0.335, 0.542, 0.325)
    }
    arch(f, small, groundAt(f, small, ground) - 0.082, 22.814, 2.919, 1.648, near, 0.288)
    arch(f, small, 35.98, 38.07, 2.37, 1.236, near, 0.3)
    for (const sign of [-1, 1]) {
      pane(f, small + sign * 0.49, 32.65, 0.785, 2.486, 0.062)
      pane(f, small + sign * 0.49, 27.604, 0.756, 2.885, 0.062)
    }
    f.plate(stone, small, 30.05, 0.095, half * 1.64, 1.413)
    if (near)
      for (const h of [25.1, 29.52, 30.6, 34.26]) f.plate(cream, small, h, 0.189, half * 1.74, 0.155)
  }
  // Deep central arch and the pair of smaller lights over the balcony.
  arch(f, center, lower - 0.32, 22.797, 4.657, 1.56, near, 0.341)
  entrance(f, center, groundAt(f, center, ground) + 0.08, near)
  arch(f, center, 25.443, 28.462, 3.883, 1.492, near, 0.295)
  arch(f, center, 31.194, 36.917, 4.312, 2.41, near, 0.332)
  for (const dir of [-1, 1]) {
    const t = center + dir * 4.04
    arch(f, t, groundAt(f, t, ground) - 0.15, 22.765, 2.556, 1.423, near, 0.227)
    pane(f, t, 27.694, 1.918, 3.68, 0.066)
    arch(f, t, 35.452, 37.0, 2.036, 1.11, near, 0.223)
    f.plate(stone, t, 32.609, 0.093, 2.41, 4.73)
    if (near) f.box(stone, center + dir * 5.46, 32.48, 0.14, 0.36, 14.99, 0.31)
  }
  ledge(f, center, 11.32, 39.913, 0.414, near)
  portico(f, center, porches[south ? 0 : 1], near, ground)
}

function chamfer(f: Face, near: boolean, ground: Ground) {
  const t = f.m
  gable(f, t, f.length, 42.13, 2.27, near)
  arch(f, t, groundAt(f, t, ground) - 0.146, 22.344, 2.447, 1.36, near, 0.34)
  entrance(f, t, groundAt(f, t, ground) + 0.08, near)
  for (const [bottom, spring, w] of [
    [25.14, 28.246, 2.131],
    [30.287, 33.013, 2.072],
    [35.08, 36.86, 2.36],
  ]) {
    arch(f, t, bottom, spring, w, 1.281, near, 0.263)
    balcony(f, t, 3.81, bottom, 0.994, near)
    if (near)
      for (const dir of [-1, 1]) f.box(stone, t + dir * 1.57, bottom - 0.496, 0.374, 0.235, 0.478, 0.67)
  }
  for (const h of [25.48, 30.67, 35.16, 39.65]) f.plate(cream, t, h, 0.052, f.length, 0.132)
  for (const x of [0.08, f.length - 0.08]) f.plate(stone, x, 32.36, 0.258, 0.15, 14.93)
}
function tower(f: Face, north: boolean, near: boolean, ground: Ground) {
  const { m, length: L } = f
  const bands = [30, 33.4, 36.7, 40.1, 43.4, 46.8, 50.2, 53.5, 56.8, 60.15]
  if (north) {
    const pitch = L / 3
    for (let i = 0; i < 3; i++) {
      const t = pitch * (i + 0.5)
      arch(f, t, groundAt(f, t, ground) - 0.235, 26.061, pitch - 0.821, 2.452, near, 0.326)
      if (i === 1) entrance(f, t, groundAt(f, t, ground) + 0.08, near)
      f.plate(i === 1 ? 0x73432f : 0x955d39, t, 46.692, 0.032, 2.306, 33.24)
      for (const s of [-1, 1]) {
        f.plate(i === 1 ? brick : stone, t + s * 1.067, 46.7, 0.127, 0.194, 33.17)
        if (near) f.plate(cream, t + s * 1.226, 46.13, 0.104, 0.062, 32.08)
      }
      for (const [k, h] of bands.entries()) {
        pane(f, t, h + 1.255, 1.752, 2.08, 0.075)
        const color = i === 1 ? ochre : stone
        f.plate(color, t, h - 0.291, 0.135, 1.83, 0.923)
        if (near) f.plate(0x85563d, t, h - 0.29, 0.166, 1.532, 0.603)
        if (near) f.plate(color, t, h - 0.29, 0.176, 1.289, 0.389)
        if (k === 8)
          for (const sign of [-1, 1]) {
            const x = t + sign * 1.91
            f.plate(stone, x, 57.967, 0.105, 1.324, 2.563)
            if (near)
              for (let j = 0; j < 4; j++)
                for (let b = 0; b < 2; b++)
                  f.plate(shade, x + (b - 0.5) * 0.585, 57.035 + j * 0.61, 0.141, 0.392, 0.4)
          }
      }
    }
    for (let i = 0; i <= 3; i++) {
      const t = pitch * i
      const floor = groundAt(f, t, ground) - 0.45
      f.box(stone, t, (floor + 29.91) / 2, 0.213, 0.454, 29.91 - floor, 0.426)
      f.box(cream, t, 26.22, 0.289, 0.91, 0.32, 0.604)
      if (near) f.box(cream, t, 26.601, 0.24, 0.671, 0.487, 0.477)
    }
    for (const h of [29.68, 56.433, 59.599, 64.03]) ledge(f, m, L, h, 0.329, near)
    return
  }
  const n = L > 25 ? 8 : 4
  for (const y of bands) {
    if (!near) {
      pane(f, m, y + 1.275, L - 2.096, 1.914, 0.033, n * 2)
      continue
    }
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * L) / n,
        width = i === 0 || i === n - 1 ? 1.464 : 2.037
      f.plate(shade, t, y + 1.27, 0.029, width + 0.232, 2.091)
      pane(f, t, y + 1.274, width, 1.893, 0.057, width > 2 ? 2 : 1)
      f.plate(stone, t, y + 0.284, 0.099, width + 0.27, 0.144)
    }
  }
  ledge(f, m, L, 64.02, 0.219, near)
  if (L > 25) f.plate(cream, m, 60.256, 0.059, L, 0.124)
}

export function driskillExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5) {
  if (b.id !== driskillId) return
  const start = g.uv.length
  for (const {
    kind,
    plate: [ring, base, top],
  } of driskillParts) {
    if (kind === 'deck' || kind === 'column' || kind === 'roof') continue
    g.cap(ring, top, kind === 'old' ? 0x897c70 : 0x998f85)
    for (const [j, a] of ring.entries()) {
      const end = ring[(j + 1) % ring.length],
        f = wall(g, a, end, 0)
      const dark = kind === 'old' || kind === 'court'
      const low = base ?? Math.min(ground(...a), ground(...end)) - 1.65
      const foundation = kind === 'low' || (kind === 'tower' && j === 3)
      skin(f, low, top, dark ? brick : kind === 'cap' ? 0xad876e : foundation ? stone : ochre)
      if (kind === 'old') {
        if (j === 0 || j === 2 || j === 4)
          historicFace(f, j === 0 ? 'west' : j === 2 ? 'south' : 'east', near, ground)
        else if (j === 1 || j === 3 || j === 5) chamfer(f, near, ground)
        else if (f.length > 5)
          for (let y = 34.13; y < 39; y += 3.2)
            pane(f, f.m, y, f.length - 0.93, 1.693, 0.05, Math.round(f.length / 2.51))
      } else if (kind === 'tower') {
        tower(f, j === 3, near, ground)
        // The front's warm brick rises above the stone arcade.
        if (j === 3) f.plate(ochre, f.m, 47.06, 0.012, f.length, 34.1)
      } else if (kind === 'low' || kind === 'wing') {
        if (f.length < 5.5 || (kind === 'low' && (j === 0 || j === 1 || j === 3 || j === 4 || j === 5)))
          continue
        const n = Math.round(f.length / 3.86),
          pitch = f.length / n
        ledge(f, f.m, f.length, top - 0.198, 0.2, near)
        if (kind === 'low' || j === 1 || j === 2)
          for (let i = 0; i < n; i++) {
            const t = (i + 0.5) * pitch
            const floor = groundAt(f, t, ground)
            const w = pitch - 0.64
            pane(f, t, (floor + 25.749) / 2, w, 25.749 - floor, 0.055, 2)
            pane(f, t, 27.037, w, 1.744, 0.055, 2)
            if (near) {
              f.plate(shade, t, 25.824, 0.116, w + 0.19, 0.136)
              f.plate(bronze, t, (floor + 25.75) / 2, 0.086, 0.072, 25.75 - floor)
            }
          }
        if (kind === 'wing')
          for (let k = 0; k < 3; k++)
            pane(f, f.m, 30.906 + k * 3.39, f.length - 1.277, 2.13, 0.057, n * 2)
      } else if (kind === 'cap' && f.length > 2.8) {
        f.plate(stone, f.m, top - 0.184, 0.061, f.length, 0.189)
        if (near && top - low > 2.6) f.plate(iron, f.m, top - 0.956, 0.05, f.length - 0.972, 0.55)
      }
    }
  }
  probeWindows(g, start, probe)
}
