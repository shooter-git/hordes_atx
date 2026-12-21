import type { Building } from './world'
import type { Batch, V } from './mesh'
import { avenue as a } from './avenuePlan'
import { radial, type Face } from './frontage'
import { probeWindows } from './windowGrid'
import {
  residence,
  cottage,
  carriage,
  shed,
  garage,
  county,
  guadalupeEighthPlates,
} from './guadalupeEighthPlan'
import {
  at,
  face,
  pier,
  shelf,
  windows,
  stone,
  shop,
  curtain,
  mechanical,
  opening,
  parking,
  cream,
  pearl,
  silver,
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

const trim = 0xeedfc6,
  shingle = 0x564b44,
  wood = 0x785237
function hip(g: Batch, [p, y, Y]: Plates[number], c: number) {
  const u = face(g, p, 0).length,
    w = face(g, p, 1).length
  const [A, B, C, D] = p.map(([x, z]): V => [x, y!, z])
  const m = (a: V, b: V, j: number): V => [a[0] + j * (b[0] - a[0]), Y, a[2] + j * (b[2] - a[2])]
  const top = (a: V, b: V, c: V, d: V, j: number) => {
    const l = m(m(a, d, j), m(b, c, j), 0.5),
      r = m(m(a, d, 1 - j), m(b, c, 1 - j), 0.5)
    g.quad(a, d, r, l, shingle)
    g.quad(b, c, r, l, shingle)
    for (const tri of [
      [a, l, b],
      [d, r, c],
    ]) {
      const n = g.pos.length / 3
      for (const v of tri) g.vertex(...v, 0x654e43)
      g.idx.push(n, n + 1, n + 2)
    }
  }
  if (u < w) top(A, B, C, D, 0.276)
  else top(D, A, B, C, 0.276)
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    shelf(f, c, f.m, f.length + 0.09, y! - 0.166, 0.171, 0.267, wood)
  }
}
function lights(f: Face, x: number, w: number, y: number, near: boolean, pair = true) {
  const h = 2.189
  windows(f, glass, x, w, y, y + h, 0.057, pair ? 2 : 1)
  for (const s of [-1, 1]) pier(f, trim, x + (s * w) / 2, 0.107, y - 0.061, y + h, 0.126)
  f.plate(trim, x, y + h / 2, 0.132, w, 0.083)
  if (pair) f.plate(trim, x, y + h / 2, 0.147, 0.121, h)
  shelf(f, sand, x, w + 0.28, y - 0.133, 0.149, 0.206)
  shelf(f, trim, x, w + 0.366, y + h, 0.231, 0.182)
  if (near) {
    for (const d of [-1, 1]) radial(f, wood, x + d * (w / 2 - 0.09), y + h + 0.119, 0.198, 0.061, 0.061)
    for (const d of [-1, 1]) f.plate(pearl, x + d * w * 0.246, y + h / 2, 0.109, 0.029, h)
  }
}
function lace(o: Pass, f: Face, y: number, Y: number) {
  const n = Math.max(1, Math.ceil(f.length / 2.513))
  for (let j = 0; j < n; j++) {
    const x = (f.length * j) / n
    f.box(trim, x, (y + Y) / 2, 0, 0.151, Y - y, 0.166)
    if (o.near) for (const h of [y + 0.238, Y - 0.34]) f.box(wood, x, h, 0, 0.251, 0.21, 0.239)
    const t = (f.length * (j + 0.5)) / n
    if (o.near)
      for (const s of [-1, 1])
        f.box(trim, t + s * 0.219, Y - 0.257, 0.04, 0.056, 0.725, 0.123, 0, s * 0.673)
  }
  for (const [h, d] of [
    [Y + 0.47, 0.071],
    [Y + 1.249, 0.103],
    [Y - 0.054, 0.145],
  ])
    f.box(trim, f.m, h, 0.03, f.length, d, 0.151)
  const k = Math.ceil(f.length / (o.near ? 0.219 : 0.462))
  for (let i = 0; i < k; i++) f.plate(cream, (f.length * (i + 0.5)) / k, Y + 0.861, 0.084, 0.065, 0.721)
}
function home(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near } = o,
    [[p, , floor], [, , deck]] = q
  g.cap(p, floor, sand)
  g.cap(p, deck, pearl)
  g.cap(p, 38.92, 0xc0a57e)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, sand, 32.62, floor)
    stone(f, trim, 38.92, deck)
    if (j >= 16 || j <= 3) lace(o, f, floor, 38.92)
  }
  for (const [p, y, Y] of q.slice(2, 4)) {
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j),
        n = Math.max(1, Math.round(f.length / 3.522))
      stone(f, 0xd2b89b, y!, Y)
      shelf(f, trim, f.m, f.length, 41.956, 0.19, 0.252)
      for (let i = 0; i < n; i++) {
        const x = ((i + 0.5) * f.length) / n
        if (j === 3 && i === 1) {
          windows(f, wood, x, 1.705, floor, 37.997, 0.114, 2)
          shelf(f, trim, x, 2.208, 38.02, 0.201, 0.254)
        } else lights(f, x, 1.417, 35.65, near)
        if (Y > 44) lights(f, x, 1.548, 39.661, near)
      }
    }
  }
  for (const p of q.slice(4)) hip(g, p, trim)
  for (const [x, z] of [
    [-312.01, 476.72],
    [-300.72, 485.27],
  ]) {
    g.box(0x915a43, ...at(x, z, 45.69), 0.883, 4.07, 0.892, -0.306)
    g.box(sand, ...at(x, z, 47.76), 1.029, 0.224, 1.071, -0.306)
  }
  for (let i = 0; i < 5; i++)
    g.box(
      trim,
      ...at(-304.54, 472.57 - i * 0.273, 34.418 - i * 0.084),
      2.73,
      1.221 - i * 0.168,
      0.285,
      -0.306
    )
}
function cottages(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near, b } = o,
    [[p, , Y]] = q
  g.cap(p, Y, 0x66584f)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, b.id === carriage ? 0xb7936e : 0xc9b69c, 32.662, Y)
    if (f.length < 3.016) continue
    const n = Math.max(1, Math.floor(f.length / 3.218))
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * f.length) / n
      if (b.id === carriage) {
        f.plate(wood, x, 35.137, 0.087, f.length / n - 0.181, 2.994)
        windows(f, glass, x, 1.44, 36.91, 38.07, 0.076, 2)
        if (near) for (const s of [-1, 1]) f.box(trim, x, 35.123, 0.139, 0.112, 3.817, 0.09, 0, s * 0.789)
      } else if (b.id === cottage) lights(f, x, 1.219, 34.683, near, false)
      else if (j === 1) f.plate(wood, x, 35.36, 0.116, 1.284, 2.915)
      else windows(f, glass, x, 1.37, 35.39, 36.63, 0.078, 2)
    }
  }
  for (const p of q.slice(1)) hip(g, p, b.id === carriage ? wood : cream)
  if (b.id === cottage) {
    const f = face(g, p, 10)
    shelf(f, trim, f.m, f.length, 37.652, 0.232, 1.023)
    for (let i = 0; i < 4; i++) f.box(cream, (i * f.length) / 3, 35.82, 0.934, 0.129, 3.726, 0.125)
    paving(o, -368.9, 469.97, -349.47, 506.1, 0x666567)
    if (near)
      for (let i = 0; i <= 12; i++)
        for (const x of [-368.62, -354.51])
          paving(o, x, 471.54 + i * 2.687, x + 4.863, 471.63 + i * 2.687, 0xc8beac, 0.113)
  }
}

function civic(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , Y], [upper, , H]] = q
  const east = face(g, p, 11)
  shop(o, east, east.m, east.length, 35.931, 4, 2)
  if (o.displayOnly) return
  g.cap(p, Y, slate)
  g.cap(upper, H, steel)
  for (let j = 0; j < p.length; j++) {
    const f = face(g, p, j)
    stone(f, 0xb4a594, 23.34, Y)
    const n = Math.max(1, Math.round(f.length / 4.46))
    if (f.length > 4.3 && j !== 11) {
      windows(f, glass, f.m, f.length - 0.58, 31.261, Y - 0.729, 0.076, n * 2, 2, j)
      f.plate(sand, f.m, 35.099, 0.146, f.length, 0.559)
      for (let i = 0; i < n; i++) pier(f, pearl, ((i + 0.5) * f.length) / n, 0.474, 30.83, Y, 0.268)
    }
    shelf(f, pearl, f.m, f.length, Y - 0.43, 0.408, 0.318)
  }
  shelf(east, steel, east.m, 14.27, 35.78, 0.387, 1.503)
  for (let j = 0; j < upper.length; j++) {
    const f = face(g, upper, j)
    curtain(f, Y, H, 13, near, 0x40484a, 0xb7a894, 4 + j)
    const n = Math.ceil(f.length / 6.234)
    for (let k = 0; k < n; k++) pier(f, sand, ((k + 0.5) * f.length) / n, 0.485, Y, H, 0.24)
    windows(f, 0x313a3e, f.m, Math.min(6.231, f.length * 0.33), Y, H, 0.308, 3, 13)
    shelf(f, silver, f.m, f.length, H - 0.582, 0.592, 0.269)
  }
  for (const p of q.slice(2)) mechanical(o, p)
  paving(o, -322.74, 578.01, -293.944, 585.82, 0xc4b8a7)
  for (let j = 0; j < 12; j++) paving(o, -317.61 + j * 1.68, 586 + j * 3, -293.49, 589 + j * 3, 0xc4b8a7)
  paving(o, -368.51, 646.79, -349.53, 662.41, 0x696663)
}
function decks(o: Pass, q: Plates) {
  if (o.displayOnly) return
  const { g, near } = o,
    [[p, , Y]] = q
  g.cap(p, Y, slate)
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    parking(f, 30.183, Y, 8, near, 0xb9ab99)
    if (near)
      for (let k = 0; k < 8; k++) {
        const y = 30.183 + ((k + 0.99) * (Y - 30.183)) / 8
        f.plate(0xcec3b6, f.m, y - 0.283, 0.127, f.length, 0.084)
      }
  }
  for (const [r, , h] of q.slice(1, 6)) {
    g.cap(r, h, slate)
    for (let j = 0; j < 4; j++) stone(face(g, r, j), pearl, Y, h)
  }
  for (const s of q.slice(6)) mechanical(o, s, pearl)
  const south = face(g, p, 2),
    east = face(g, p, 3)
  opening(o, south, 31.14, 5.81)
  opening(o, south, 47.74, 6.87)
  opening(o, east, 29.24, 6.483)
  const t = face(g, q[6][0], 1)
  windows(south, glass, t.m + 36.23, 4.99, 32.59, 61.93, 0.378, 3, 9)
  for (const d of [-1, 1]) pier(south, sand, t.m + 36.23 + d * 2.631, 0.47, 31.86, 62.38, 0.492)
}
function render(o: Pass) {
  const q = guadalupeEighthPlates(o.b)
  if (o.b.id === county) civic(o, q)
  if (o.b.id === garage) decks(o, q)
  if (o.b.id === residence) home(o, q)
  if ([carriage, cottage, shed].includes(o.b.id)) cottages(o, q)
}
export function guadalupeEighthExterior(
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
export function guadalupeEighthDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
