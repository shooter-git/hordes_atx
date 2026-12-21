import type { Building, Point } from './world'
import type { Batch } from './mesh'
import { avenue as a } from './avenuePlan'
import { probeWindows } from './windowGrid'
import { office, holt, rusk, ninth, corner, low, guadalupeTenthPlates } from './guadalupeTenthPlan'
import {
  at,
  face,
  pier,
  shelf,
  windows,
  stone,
  shop,
  arch,
  mechanical,
  opening,
  cream,
  pearl,
  steel,
  slate,
  glass,
  sand,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
function paving(o: Pass, u: number, v: number, U: number, V: number, c: number, dy = 0.079) {
  const n = Math.ceil((U - u) / (o.near ? 2.25 : 4.96)),
    m = Math.ceil((V - v) / (o.near ? 2.34 : 4.8))
  function p(i: number, j: number) {
    const x = u + ((U - u) * i) / n,
      z = v + ((V - v) * j) / m
    return at(x, z, o.ground(...a(x, z)) + dy)
  }
  for (let i = 0; i < n; i++)
    for (let j = 0; j < m; j++) o.g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), c)
}

function lot(o: Pass, x: number, z: number, X: number, Z: number, vertical = true) {
  paving(o, x, z, X, Z, 0x605f5d)
  if (!o.near) return
  const n = Math.floor(((vertical ? Z - z : X - x) - 1.52) / 2.749)
  for (let j = 0; j <= n; j++) {
    const t = 0.73 + j * 2.749
    if (vertical) {
      for (const u of [x + 0.22, X - 5.014]) paving(o, u, z + t, u + 4.77, z + t + 0.082, 0xc6bfae, 0.112)
    } else {
      for (const v of [z + 0.22, Z - 5.014]) paving(o, x + t, v, x + t + 0.082, v + 4.77, 0xc6bfae, 0.112)
    }
  }
}
function county(o: Pass, q: Plates) {
  const { g, near } = o
  const main = face(g, o.b.p, 11),
    east = face(g, o.b.p, 10)
  shop(o, main, main.m, 15.21, 40.173, 3, 17)
  shop(o, east, east.m, east.length, 40.173, 3, 3)
  if (o.displayOnly) return
  for (let k = 0; k < 4; k++) {
    const [p, y, Y] = q[k]
    g.cap(p, Y, slate)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      const shared =
        k < 3
          ? q.slice(0, 3).find(([r]) => {
              const i = r.indexOf(p[(j + 1) % p.length])
              return i !== -1 && r[(i + 1) % r.length] === p[j]
            })
          : undefined
      if (shared && shared[2] >= Y) continue
      const bottom = shared?.[2] ?? y ?? 32.16
      stone(f, k === 0 ? sand : 0xb89c7d, bottom, Y, k === 3)
      if (!shared && f.length > 4.26 && k !== 0) {
        const n = Math.ceil(f.length / 3.83)
        for (let i = 0; i < n; i++) {
          const x = ((i + 0.5) * f.length) / n
          if (k === 2 && j === 6 && Math.abs(x - f.m) < 8.41) continue
          if (k === 2 && j === 5) continue
          if (k === 3)
            for (let l = 0; l < 3; l++) {
              const h = 41.62 + l * 2.81
              windows(f, glass, x, f.length / n - 0.584, h, h + 1.822, 0.064, 2, 1, l + i)
              if (near) f.plate(cream, x, h - 0.07, 0.121, f.length / n - 0.328, 0.113)
            }
          else windows(f, glass, x, f.length / n - 0.76, 37.11, Y - 0.718, 0.082, 2, k === 1 ? 2 : 1)
          pier(f, pearl, (i * f.length) / n + 0.109, 0.259, bottom, Y, 0.129)
        }
      }
      shelf(f, cream, f.m, f.length, Y - 0.299, 0.307, 0.217)
    }
  }
  shelf(main, steel, main.m, 16.88, 39.88, 0.341, 1.336)
  for (const p of q.slice(4)) mechanical(o, p)
  lot(o, -372.34, 244.1, -330.33, 258.9, false)
  lot(o, -372.34, 272.47, -342.18, 287.95, false)
  paving(o, -372.34, 258.9, -360.21, 272.47, 0x605f5d)
}
function ridge(g: Batch, [p, y, Y]: Plates[number], along: boolean) {
  const a = along ? 0 : 1
  const [l, r, u, v] = [0, 1, 2, 3].map((j) => p[(j + a) % 4])
  const top = (a: Point, b: Point): [number, number, number] => [(a[0] + b[0]) / 2, Y, (a[1] + b[1]) / 2]
  const pt = (a: Point): [number, number, number] => [a[0], y!, a[1]]
  const L = top(l, v),
    R = top(r, u)
  g.quad(pt(l), pt(r), R, L, 0x915138)
  g.quad(pt(v), pt(u), R, L, 0xa05e42)
  for (const tri of [
    [pt(l), pt(v), L],
    [pt(r), pt(u), R],
  ]) {
    const n = g.pos.length / 3
    for (const v of tri) g.vertex(...v, pearl)
    g.idx.push(n, n + 1, n + 2)
  }
}
function oldGarage(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , H], [p2, , Y]] = q
  const front = face(g, p, 7)
  shop(o, front, front.m, front.length, 39.43, 1, 0)
  if (o.displayOnly) return
  g.cap(p, H, slate)
  g.cap(p2, Y, slate)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, 0xddc6a3, 33.49, H)
    shelf(f, 0xa96442, f.m, f.length, H - 0.366, 0.372, 0.318)
    const n = Math.max(1, Math.round(f.length / 3.478))
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * f.length) / n
      if (j !== 7) {
        const w = Math.min(2.27, f.length / n - 0.588)
        windows(f, glass, x, w, 36.538, 38.927, 0.058, 2)
        arch(f, x, 38.914, w / 2, 0.668, 0.119, 0.071, cream, near ? 12 : 6)
        shelf(f, cream, x, w + 0.31, 36.394, 0.147, 0.161)
        if (near) f.plate(wood, x, 37.758, 0.125, 0.079, 2.482)
      }
    }
  }
  for (let j = 0; j < p2.length; j++) {
    const f = face(g, p2, j)
    stone(f, pearl, H, Y)
    if (f.length > 4.2)
      windows(f, glass, f.m, f.length - 0.996, H + 0.129, Y - 0.211, 0.068, Math.ceil(f.length / 2))
  }
  ridge(g, q[2], true)
  ridge(g, q[3], false)
  for (const [p, y, h] of q.slice(4)) {
    g.cap(p, h, wood)
    for (let j = 0; j < 4; j++) {
      const f = face(g, p, j)
      stone(f, 0xe4ceb1, y!, h)
      shelf(f, 0x854f37, f.m, f.length + 0.224, h - 0.278, 0.289, 0.306)
      windows(f, glass, f.m, 0.748, y! + 0.19, h - 0.531, 0.082, 1)
    }
  }
  // Keep the two north-south parking aisles clear from Tenth to the alley.
  for (const [x, X] of [
    [-372.2, -352.16],
    [-352.16, -331.26],
  ])
    lot(o, x, 359.66, X, 398.98)
  paving(o, -331.26, 359.66, -316.23, 398.99, 0x605f5d)
  paving(o, -316.23, 385.32, -290.08, 398.96, 0x605f5d)
  paving(o, -316.21, 358.67, -290.05, 362.67, 0x605f5d)
  paving(o, -307.97, 362.67, -290.11, 365.76, 0x605f5d)
}
const wood = 0x644739
function flats(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, b, near } = o,
    [[p, , Y]] = q
  g.cap(p, Y, slate)
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    stone(
      f,
      b.id === holt ? 0xbda489 : b.id === corner ? 0xab9e89 : 0xa89985,
      b.id === low ? 34.11 : 31.27,
      Y,
      b.id === holt
    )
    shelf(f, pearl, f.m, f.length, Y - 0.217, 0.221, 0.171)
    if (b.id === low) {
      if (j === 1) windows(f, steel, f.m, f.length - 0.267, 35.432, 36.786, 0.056, 1)
      continue
    }
    const n = Math.ceil(f.length / 4.69)
    if (b.id === holt || j === 1 || j === 2) {
      for (let i = 0; i < n; i++) {
        const x = (f.length * (i + 0.5)) / n
        if (b.id === corner && j === 2 && x > 17) continue
        if (b.id === ninth && j === 1 && x > 8 && x < 19) continue
        windows(f, glass, x, f.length / n - 0.929, Y - 3.37, Y - 0.793, 0.073, 2)
        if (near) f.plate(sand, x, Y - 3.414, 0.116, f.length / n - 0.489, 0.164)
      }
    }
    if (near)
      for (let i = 0; i < n; i++) pier(f, sand, (i * f.length) / n + 0.134, 0.286, 32.052, Y, 0.191)
  }
  if (b.id === corner) {
    const f = face(g, p, 2)
    for (const x of [21.95, 33.42]) {
      const y = 38.92
      f.plate(0x2f3639, x, y - 2.092, 0.224, 5.611, 4.424)
      shelf(f, steel, x, 5.86, y, 0.212, 0.384)
      if (near) for (let k = 0; k < 16; k++) f.plate(0x657071, x, y - k * 0.232, 0.248, 5.56, 0.103)
    }
    // Three narrow horizontal return bands sit above the flat roof.
    for (const h of [42.88, 44.48, 45.56])
      g.box(steel, ...at(-297.56, 417.14, h), 14.48, 0.097, 0.12, -0.306)
    for (const u of [-304.37, -297.11, -290.79])
      g.box(steel, ...at(u, 417.14, 42.8), 0.164, 5.57, 0.162, -0.306)
    lot(o, -328.78, 403.7, -305.81, 442.58)
  }
  if (b.id === holt) {
    opening(o, face(g, p, 2), 10.28, 6.601)
    mechanical(o, q[1])
    lot(o, -344.41, 296.12, -288.51, 317.91, false)
    lot(o, -344.41, 317.91, -288.51, 339.08, false)
    paving(o, -373.48, 295.1, -366.92, 337.96, 0x605f5d)
  }
  if (b.id === ninth) {
    opening(o, face(g, p, 2), 13.52, 7.288)
    lot(o, -376.46, 407.15, -353.78, 440.17)
  }
}
function render(o: Pass) {
  const q = guadalupeTenthPlates(o.b)
  if (o.b.id === rusk) oldGarage(o, q)
  if (o.b.id === office) county(o, q)
  if ([corner, holt, ninth, low].includes(o.b.id)) flats(o, q)
}
export function guadalupeTenthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const first = g.uv.length
  render({ b, g, ground, near, light: lighting })
  probeWindows(g, first, probe)
}
export function guadalupeTenthDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
