import type { Building } from './world'
import type { Batch, V } from './mesh'
import { radial, type Face } from './frontage'
import { probeWindows } from './windowGrid'
import { atx, ironworks, lodge, vault, guadalupeSixthPlates } from './guadalupeSixthPlan'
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
  iron,
  glass,
  sand,
  type Ground,
  type Pass,
  type Plates,
} from './lavacaDetails'
function railing(f: Face, x: number, w: number, y: number, near: boolean, balustrade: number) {
  if (!near) {
    f.plate(silver, x, y + 0.184, 0.671, w, 0.271)
    return
  }
  shelf(f, pearl, x, w, y, 0.266, 0.783, slate)
  f.plate(balustrade, x, y + 0.754, 0.719, w, 0.959)
  f.plate(silver, x, y + 1.234, 0.75, w, 0.058)
  for (const s of [-1, 0, 1]) f.plate(iron, x + (s * (w - 0.091)) / 2, y + 0.754, 0.749, 0.067, 0.933)
}

function modern(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , H], [off, , Y], [club, , h], [upper, , L]] = q
  const north = face(g, p, 0),
    west = face(g, p, 1)
  shop(o, north, north.m, north.length, 28.93, 8, 7)
  shop(o, west, 6.51, 12.9, 28.93, 2, 3)
  if (o.displayOnly) return
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    stone(f, 0x3e454a, 17.07, 29.27)
    parking(f, 29.27, H, 10, near, 0x545c5d)
    const n = Math.ceil(f.length / 0.939)
    for (let k = 0; k < n; k++) {
      const x = ((k + 0.5) * f.length) / n
      f.plate(k % 9 === 0 ? 0x797d7b : 0x616966, x, 43.52, 0.293, 0.786, 28.5)
      if (near) f.plate(0x919a94, x - 0.361, 43.52, 0.366, 0.081, 28.5)
    }
    shelf(f, silver, f.m, f.length, H - 0.407, 0.381, 0.506)
    curtain(face(g, off, j), H, Y, 10, near, 0x506b7f, 0x616e75, j)
    const hall = face(g, club, j)
    curtain(hall, Y, h, 1, near, 0x384a4f, 0x484c49, 5 + j)
    // Columns change direction where the office slab hands off to residences.
    const wide = j === 1 || j === 3
    const start = face(g, off, j),
      end = face(g, upper, j)
    for (let k = 0; k < 6; k++) {
      const s = (k + 0.5) / 6
      const v = (f: Face, i: number, y: number) => f.at(f.length * s + i * 0.449, y, 0.3)
      g.quad(v(start, -1, Y), v(start, 1, Y), v(end, 1, h), v(end, -1, h), 0xb9a996)
    }
    curtain(end, h, L, 36, near, 0x536e81, 0x68747a, 31 + j)
    if (wide)
      for (const s of [-1, 1]) {
        for (let k = 0; k < 36; k++)
          railing(end, end.m + s * 6.97, 4.07, h + (k * (L - h)) / 36, near, 0x587487)
      }
    for (let k = 0; k <= 6; k++) pier(end, silver, (k * end.length) / 6, 0.154, h, L, 0.22)
    shelf(end, silver, end.m, end.length, L - 0.386, 0.393, 0.452)
  }
  for (const [p, , Y] of q.slice(0, 4)) g.cap(p, Y, slate)
  mechanical(o, q[4], steel)
  for (const [x, w] of [
    [11.63, 15.581],
    [31.61, 9.2],
  ]) {
    const n = near ? Math.ceil(w / 0.344) : 10
    for (let i = 0; i < n; i++) {
      const u = x + w * ((i + 0.5) / n - 0.5)
      pier(north, 0x9c6345, u, 0.161, Math.abs(u - x) < 2.8 ? 24.66 : 20.48, 29.64, 0.41)
    }
    shelf(north, 0x8e5941, x, w, 24.73, 0.23, 1.31)
  }
  g.box(0x468e99, ...at(-330.14, 814.31, Y + 0.11), 3.68, 0.194, 14.95, -0.306)
}
function row(o: Pass, q: Plates) {
  const { g, b } = o
  const northeast = face(g, b.p, 10),
    front = face(g, b.p, 11),
    east = face(g, b.p, 9)
  shop(o, northeast, northeast.m, northeast.length, 24.68, 1, 3)
  shop(o, front, front.m, front.length, 24.68, 3, 8)
  shop(o, east, east.m, east.length, 24.41, 8, 0)
  if (o.displayOnly) return
  for (let k = 0; k < q.length; k++) {
    const [p, , H] = q[k]
    g.cap(p, H, slate)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      const other = q.find(([r]) => {
        const b = r.indexOf(p[(j + 1) % p.length])
        return b !== -1 && r[(b + 1) % r.length] === p[j]
      })
      if (other && other[2] >= H) continue
      stone(f, 0x865643, other ? other[2] : 17.59, H, true)
      shelf(f, 0xbca98b, f.m, f.length, H - 0.392, 0.251, 0.261)
      if (!other && f.length > 5) {
        f.plate(0xc5b296, f.m, H - 0.83, 0.091, f.length, 0.171)
        if (k === 1)
          windows(f, glass, f.m, f.length - 0.97, 25.89, 27.827, 0.074, Math.ceil(f.length / 1.738))
      }
    }
  }
  for (const f of [east, front, northeast]) {
    shelf(f, iron, f.m, f.length, 24.673, 0.247, 0.737)
    const n = Math.max(1, Math.round(f.length / 4.531))
    for (let i = 0; i < n; i++) pier(f, 0x986b51, (f.length * (i + 0.5)) / n, 0.319, 19.196, 24.63, 0.268)
  }
}
function lodgeFace(o: Pass, f: Face, n: number) {
  const { near } = o,
    h = f.length / n,
    w = f.length - h * 2
  pier(f, 0xd6c096, f.m, w, 26.81, 37.16, 0.173)
  shelf(f, sand, f.m, w + 0.068, 30.86, 0.33, 0.339)
  shelf(f, cream, f.m, w + 0.392, 36.06, 0.44, 0.458)
  for (const d of [-1, 1]) {
    const x = f.m + d * (w / 2 - 0.65)
    radial(f, sand, x, 35.57, 0.257, 0.381, 0.381)
    radial(f, cream, x, 35.57, 0.279, 0.262, 0.262)
    pier(f, pearl, f.m + (d * w) / 2, 0.372, 26.382, 36.292, 0.26)
  }
  for (let i = 1; i < n - 1; i++) {
    const x = (i + 0.5) * h
    for (const [lo, hi] of [
      [31.356, 33.171],
      [33.68, 35.239],
    ]) {
      windows(f, glass, x, h * 0.592, lo, hi, 0.224, 2)
      shelf(f, sand, x, h * 0.632, lo - 0.177, 0.167, 0.336)
      if (!near) continue
      for (let l = -2; l <= 2; l++)
        f.plate(cream, x + l * h * 0.099, (hi + lo) / 2, 0.255, l === 0 ? 0.076 : 0.035, hi - lo)
      for (let l = 1; l < 4; l++) f.plate(silver, x, lo + ((hi - lo) * l) / 4, 0.268, h * 0.596, 0.034)
    }
  }
}
function meeting(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , Y]] = q
  const front = face(g, p, 0),
    east = face(g, p, 3),
    w = (front.length * 5) / 7
  shop(o, front, front.m, w, 30.783, 5, 11, 0.228)
  shop(o, east, east.m, east.length * 0.606, 30.701, 3, 4, 0.224)
  if (o.displayOnly) return
  g.cap(p, Y, steel)
  for (let j = 0; j < 4; j++) {
    const f = face(g, p, j)
    stone(f, sand, 22.41, 27.41)
    stone(f, 0xc6ad81, 27.41, Y, true)
    if (j === 0 || j === 3) lodgeFace(o, f, j === 0 ? 7 : 5)
    else
      windows(f, glass, f.m, f.length - 0.722, 27.51, 35.343, 0.061, Math.floor(f.length / 2.739), 3, j)
  }
  shelf(front, 0x494a43, front.m, w + 0.126, 30.342, 0.281, 1.681)
  for (let i = 0; i <= 5; i++) {
    const x = front.m + w * (i / 5 - 0.5)
    front.box(iron, x, 31.24, 0.901, 0.065, 1.964, 0.056, -0.819)
    radial(front, sand, x, 31.94, 0.307, 0.115, 0.115)
  }
  radial(front, cream, front.m, Y - 0.046, 0.201, 0.919, 0.919, true)
  radial(front, sand, front.m, Y - 0.046, 0.224, 0.713, 0.713, true)
  if (near)
    for (let k = 0; k < 63; k++)
      front.plate(0x9d9584, front.m + w * (k / 62 - 0.5), 30.498, 1.694, 0.071, 0.249)
  for (const p of q.slice(1)) mechanical(o, p, 0xb6a17a)
}
function roof(o: Pass, [p, base, peak]: Plates[number]) {
  const { g, near } = o,
    [[x, z], [X, Z], , [u, v]] = p
  const xyz = (s: number, d: number, y: number): V => [
    x + (X - x) * s + (u - x) * d,
    y,
    z + (Z - z) * s + (v - z) * d,
  ]
  const h = (s: number) =>
    peak - 15.97 + Math.sqrt(15.97 ** 2 - ((s - 0.5) * Math.hypot(X - x, Z - z)) ** 2)
  for (let j = 0; j < 24; j++) {
    const l = j / 24,
      r = (j + 1) / 24
    g.quad(xyz(l, 0, h(l)), xyz(r, 0, h(r)), xyz(r, 1, h(r)), xyz(l, 1, h(l)), 0x668796)
    for (const s of [0, 1])
      g.quad(xyz(l, s, base!), xyz(r, s, base!), xyz(r, s, h(r)), xyz(l, s, h(l)), 0x455b6a)
    if (near)
      for (let k = 0; k <= 30; k++) {
        const t = k / 30,
          d = 0.00076
        g.quad(
          xyz(l, t - d, h(l) + 0.03),
          xyz(l, t + d, h(l) + 0.03),
          xyz(r, t + d, h(r) + 0.03),
          xyz(r, t - d, h(r) + 0.03),
          silver
        )
      }
  }
  for (const i of [0, 1])
    g.quad(xyz(i, 0, base!), xyz(i, 1, base!), xyz(i, 1, h(i)), xyz(i, 0, h(i)), 0x688192)
}
// 300 West Sixth. The street climbs across the garage. All facades
// share level slab edges even where the sidewalk obscures a lower bay.
function vaultGarage(o: Pass, f: Face, top: number, edge: number) {
  const base = 21.25,
    pitch = (top - base) / 7
  const n = Math.max(1, Math.round(f.length / 7.2))
  const concrete = 0xb7a292
  f.plate(0x394047, f.m, (top + base) / 2, 0, f.length, top - base)
  for (let k = 1; k <= 7; k++) {
    const y = base + pitch * k
    f.plate(concrete, f.m, y - 0.549, 0.186, f.length, 1.098)
    if (!o.near) continue
    // Shadow reveal, coping and the soffit recessed between the piers.
    f.plate(0x746458, f.m, y - 1.154, 0.131, f.length, 0.112)
    f.plate(0xd3c4ae, f.m, y - 0.054, 0.194, f.length, 0.092)
    f.g.quad(
      f.at(0, y - 1.098, 0),
      f.at(f.length, y - 1.098, 0),
      f.at(f.length, y - 1.098, 0.186),
      f.at(0, y - 1.098, 0.186),
      0x645951
    )
    f.plate(0x514e49, f.m, y - 1.45, 0.018, f.length, 0.42)
    if (k < 7) f.plate(0x716a61, f.m, y + 0.292, 0.072, f.length, 0.04)
    if (o.light && f.length > 12 && edge !== 14) {
      for (let i = (edge + k) % 2; i < n; i += 2)
        f.plate(0xd3b78a, ((i + 0.32) * f.length) / n, y - 1.59, 0.036, 1.21, 0.057, o.light)
    }
  }
  // Include each shared corner exactly once. Each full-depth pier
  // overlaps the projecting edges of both adjacent slab faces.
  for (let i = 0; i < n; i++) {
    const x = (i * f.length) / n
    f.box(concrete, x, (base + top) / 2, 0, 0.686, top - base, 0.69)
    if (o.near) f.plate(0xc3af99, x, (base + top) / 2, 0.352, 0.465, top - base)
  }
}
function office(o: Pass, q: Plates) {
  const { g, near } = o,
    [[p, , H], [high, , Y]] = q
  for (const j of [1, 5, 9, 10]) {
    const f = face(g, p, j)
    shop(o, f, f.m, f.length, 26.94, Math.ceil(f.length / 5.89), j + 8)
  }
  if (o.displayOnly) return
  g.cap(p, H, slate)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    if (i === 0) {
      const v = face(g, p, 0)
      const h = v.at(43.68, 0, 0)
      const garage = face(g, [p[0], [h[0], h[2]]], 0),
        wall = face(g, [[h[0], h[2]], p[1]], 0)
      vaultGarage(o, garage, H, i)
      stone(wall, 0x9f988d, 18.61, 26.88)
      curtain(wall, 26.88, H, 5, near, 0x48545a, 0x7b6654, 21)
    } else if (i >= 11) vaultGarage(o, f, H, i)
    else {
      stone(f, 0x9e8e7f, 17.68, 26.88)
      curtain(f, 26.88, H, 5, near, 0x4c555b, 0x775e50, i)
      shelf(f, 0xa4866e, f.m, f.length, 26.688, 0.399, 0.423)
    }
  }
  opening(o, face(g, p, 14), 13.64, 5.92)
  opening(o, face(g, p, 12), 1.98, 3.02)
  const entrance = face(g, p, 5)
  shelf(entrance, steel, 8.62, 12.42, 26.39, 0.292, 2.531, 0x846647)
  windows(entrance, glass, 8.61, 13.52, 21, 29.61, 0.296, 8, 2)
  for (let i = 0; i < 6; i++) pier(entrance, silver, 1.887 + i * 2.716, 0.145, 20.673, 29.91, 0.564)
  g.cap(high, Y, slate)
  for (let j = 0; j < high.length; j++) {
    const f = face(g, high, j)
    curtain(f, H, Y, 16, near, 0x495660, 0x725d4f, j * 3, 1.86)
    if (f.length < 4.5) continue
    const n = Math.ceil(f.length / 7.115)
    for (let k = 0; k < n; k++) pier(f, 0x987968, ((k + 0.5) * f.length) / n, 0.312, H, Y, 0.258)
    shelf(f, 0xa8927a, f.m, f.length, Y - 0.69, 0.69, 0.394)
  }
  mechanical(o, q[2], 0x795e4f)
  roof(o, q[3])
  for (const p of q.slice(4)) mechanical(o, p)
}
function render(o: Pass) {
  const q = guadalupeSixthPlates(o.b)
  if (o.b.id === atx) modern(o, q)
  if (o.b.id === vault) office(o, q)
  if (o.b.id === ironworks) row(o, q)
  if (o.b.id === lodge) meeting(o, q)
}
export function guadalupeSixthExterior(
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
export function guadalupeSixthDisplays(b: Building, g: Batch, ground: Ground) {
  render({ b, g, ground, near: true, displayOnly: true })
}
