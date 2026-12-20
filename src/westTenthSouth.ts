import { serviceSteps } from './tenthGarden'
import { avenue as a, inAvenue } from './avenuePlan'
import { wall, type Face } from './frontage'
import { at, face, stone, type Ground } from './lavacaDetails'
import { type Batch, type V } from './mesh'
import { decks, fronts, hips, southParts, southTop, tread } from './westTenthSouthPlan'
import type { Building, Point } from './world'

const trim = 0xe7e3d6,
  base = 0x908576,
  frame = 0xc6c2b8,
  shadow = 0x393b3b,
  glass = 0x33424b,
  rail = 0x4e504e
// Fit the hips and intersecting ridges at the same stations at both detail levels.
// Split the outline at the ridge and valley stations before lifting its vertices.
function roof(g: Batch, b: Building) {
  const id = b.id,
    clay = id === '569734',
    metal = id === '588672'
  const tone = metal ? 0x7a868e : clay ? 0x655f58 : id === '718140' ? 0x5f5854 : 0x6b645e
  const { eave } = fronts[id]
  const ridge: Record<string, number[][]> = {
    '569734': [
      [-802, -799.069, -798.42915, -797, -796.61, -796, -795.56, -794.48, -793.39, -792.2, -790],
      [308, 311.8, 313.24, 315.981, 317.21, 318.005, 319.06, 319.76, 320.5, 321.3, 323.2],
    ],
    '676753': [
      [-743, -742.1, -741.415, -740.8, -739.26, -737.78, -736, -734, -731.55],
      [314, 316, 317.15, 317.402, 318.46, 319.783, 321.11, 322.6, 324, 325.8],
    ],
    '718140': [
      [-745, -743.885, -743, -742.12, -742.08, -740, -738, -736.412, -735.45, -733, -732],
      [293.4, 295, 296.965, 299, 300.96, 301.02, 301.66, 302.8, 305, 306.2],
    ],
    '588672': [
      [-762.6, -761.111, -760, -759.2, -758.46],
      [308, 309.2, 312.073, 313.65, 315.5],
    ],
  }
  const levels = ridge[id]
  const fit = ([u, v]: Point) => southTop(id, u, v)
  let pieces = [b.p.map((p) => inAvenue(...p))]
  // Cut each roof plane where the two hip slopes are equal. Otherwise a
  // diagonal chosen by the cap triangulator can bridge across the ridge.
  const cuts: [number, number, number][] = []
  for (const x of levels[0]) cuts.push([1, 0, x])
  for (const z of levels[1]) cuts.push([0, 1, z])
  for (const [x, z, w, d] of hips[id])
    for (const i of [-1, 1]) for (const j of [-1, 1]) cuts.push([i, j, i * x + j * z + w - d])
  const distance = ([a, b, d]: [number, number, number], [x, z]: Point) => {
    const v = a * x + b * z - d
    return Math.abs(v) < 1e-7 ? 0 : v
  }
  for (const cut of cuts) {
    const result: Point[][] = []
    for (const p of pieces) {
      const lower: Point[] = [],
        upper: Point[] = []
      for (let i = 0; i < p.length; i++) {
        const l = p[i],
          r = p[(i + 1) % p.length],
          x = distance(cut, l),
          y = distance(cut, r)
        if (x <= 0) lower.push(l)
        if (x >= 0) upper.push(l)
        if (x * y < 0) {
          const f = x / (x - y),
            q: Point = [l[0] + (r[0] - l[0]) * f, l[1] + (r[1] - l[1]) * f]
          lower.push(q)
          upper.push(q)
        }
      }
      for (const poly of [lower, upper]) if (poly.length >= 3) result.push(poly)
    }
    pieces = result
  }
  for (const p of pieces) {
    const j = g.pos.length
    const white =
      (clay && p.every(([x, z]) => (x >= -796.01 && z < 313.25) || (x >= -792.21 && z > 319.05))) ||
      (id === '718140' && p.every(([x, z]) => x < -742.09 && z > 300.95))
    g.cap(
      p.map((q) => a(...q)),
      0,
      white ? 0xb2afa5 : tone
    )
    for (let i = 0; i < p.length; i++) {
      const [u, v] = p[i],
        P = p[(i + 1) % p.length]
      const y = fit(p[i])
      g.pos[j + 3 * i + 1] = y
      if (cuts.some((cut) => !distance(cut, p[i]) && !distance(cut, P))) continue
      // Close every outside return, including vertical gable ends.
      const sill =
        id === '718140' && Math.min(u, P[0]) < -742 && Math.max(v, P[1]) >= 301 ? 29.64 : eave - 0.105
      g.quad(at(u, v, sill), at(...P, sill), at(...P, fit(P)), at(u, v, y), tone)
    }
  }
  if (clay) {
    for (const [u, v] of [
      [-795.7, 308.48],
      [-788.67, 314.4],
      [-798.82, 319.12],
    ]) {
      const y = southTop(id, u, v)
      g.box(0xa48770, ...at(u, v, y + 0.38), 0.58, 1.55, 0.84, -0.306)
      g.box(trim, ...at(u, v, y + 1.113), 0.69, 0.146, 0.93, -0.306)
      g.box(shadow, ...at(u, v, y + 1.193), 0.39, 0.032, 0.51, -0.306)
    }
  }
}
function sash(f: Face, t: number, y: number, w: number, h: number, near: boolean, shutters = false) {
  const m = y + h * 0.5
  f.plate(shadow, t, m, 0.027, w + 0.22, h + 0.21)
  f.plate(trim, t, m, 0.041, w + 0.155, h + 0.144)
  f.plate(glass, t, m, 0.049, w, h)
  f.plate(0x485760, t, y + h * 0.76, 0.053, w - 0.035, h * 0.46)
  if (!near) return
  f.box(frame, t, y - 0.06, 0.091, w + 0.27, 0.104, 0.154)
  f.plate(trim, t, m, 0.067, w, 0.053)
  f.plate(0xe5e9db, t - w * 0.32, m, 0.065, 0.021, h * 0.93)
  if (shutters) {
    for (const s of [-1, 1]) {
      const x = t + s * (w * 0.745 + 0.088)
      f.box(frame, x, m, 0.061, w * 0.457, h + 0.11, 0.072)
      for (let j = 0; j < 14; j++) f.plate(0xb5aea1, x, y + 0.058 + (j * h) / 14, 0.101, 0.38 * w, 0.035)
    }
    f.box(0xd7cdb8, t, y + h + 0.244, 0.057, 1.34 * w, 0.22, 0.117)
  }
}
function door(f: Face, t: number, y: number, near: boolean, red = false) {
  const h = 2.36
  f.box(trim, t, y + h / 2, 0.049, 1.324, h + 0.176, 0.13)
  f.plate(red ? 0x87352b : 0x443932, t, y + h / 2, 0.122, 1.097, h)
  f.plate(glass, t, y + 1.55, 0.133, 0.826, 1.305)
  if (!near) return
  f.plate(0x887965, t, y + 2.018, 0.151, 0.819, 0.034)
  f.plate(0xaa926f, t + 0.417, y + 1.063, 0.154, 0.073, 0.219)
  f.box(0xd3ba7c, t + 0.429, y + 1.1, 0.201, 0.092, 0.073, 0.078)
  for (const d of [-0.212, 0.212]) f.plate(0x2e2621, t + d, y + 0.49, 0.131, 0.369, 0.605)
}
function balustrade(f: Face, l: number, r: number, y: number, depth: number, near: boolean) {
  if (r - l < 0.12) return
  const n = Math.ceil((r - l) / 0.17)
  f.box(trim, (l + r) / 2, y + 0.88, depth, r - l, 0.083, 0.156)
  f.box(frame, (l + r) / 2, y + 0.151, depth, r - l, 0.089, 0.118)
  for (let i = 0; i < n; i++) {
    const x = l + ((r - l) * (i + 0.5)) / n
    f.plate(trim, x, y + 0.51, depth, 0.062, 0.69)
    if (near) f.box(frame, x, y + 0.43, depth, 0.083, 0.271, 0.084)
  }
}
function lamp(f: Face, t: number, y: number, light?: Batch) {
  f.box(rail, t, y, 0.194, 0.24, 0.4, 0.255)
  f.plate(0xffebbf, t, y, 0.33, 0.167, 0.254)
  if (light) f.plate(0xffd98b, t, y, 0.335, 0.167, 0.254, light)
}
function portico(g: Batch, b: Building, near: boolean, light?: Batch) {
  const o = fronts[b.id],
    { door: t, depth: d, y, n, w, left: l, right: r } = o
  const f = face(g, b.p, o.index)
  const gold = b.id === '569734',
    green = b.id === '718140',
    blue = b.id === '676753'
  const back = wall(g, o.at(0, -d), o.at(f.length, -d), 0)
  for (let j = 0; j < n; j++) {
    const top = y - j * o.rise
    f.box(0x8b857c, t, top - 0.65, (j + 0.5) * tread, w, 1.28, tread + 0.01)
    f.box(0xc0b9ac, t, top - 0.023, (j + 0.5) * tread, w + 0.043, 0.046, tread + 0.027)
  }
  if (!d) {
    // Narrow auxiliary house looking south into the garden.
    door(f, t, y, near, true)
    for (const x of [1.33, 2.43, 5.98]) sash(f, x, y + 0.204, 1, 1.973, near)
    f.box(0x5d6871, t, y + 2.428, 0.589, 1.67, 0.111, 1.369, 0.329)
    for (let x = 0.18; x < f.length; x += 0.635) f.box(trim, x, y + 3.042, 0.155, 0.108, 0.17, 0.382)
    return
  }
  f.box(base, (l + r) / 2, y - 1.084, -d * 0.5, r - l, 2.088, d)
  f.box(frame, (l + r) / 2, y - 0.062, -d * 0.5, r - l + 0.022, 0.126, d + 0.088)
  f.box(0xeee4ce, (l + r) / 2, o.ceiling + 0.087, -d * 0.5, r - l + 0.07, 0.184, d + 0.149)
  const top = green ? o.ceiling : o.eave - 0.307
  if (!green) f.box(trim, (l + r) / 2, top + 0.124, -d * 0.5, r - l, 0.252, d + 0.12)
  for (const t0 of [l, r]) {
    const side = wall(g, o.at(t0, -0.17), o.at(t0, -d), 0)
    balustrade(side, 0, side.length, y, 0, near)
    if (!green) balustrade(side, 0, side.length, o.ceiling + 0.179, 0, near)
  }
  if (green) {
    f.box(0x63665f, f.m * 0.574, o.ceiling + 0.446, -0.069, r - l, 0.7, 0.231)
    f.box(trim, f.m * 0.574, o.ceiling + 0.163, 0.074, r - l + 0.1, 0.121, 0.153)
  }
  const entry = blue ? 4.55 : t
  door(back, entry, y, near)
  if (near) lamp(back, entry, y + 2.711, light)
  if (gold || blue) {
    for (const s of [-1, 1]) sash(back, entry + s * 0.963, y + 0.355, 0.476, 1.78, near)
    const span = gold ? 1.416 : 1.394
    for (let i = 0; i < 22; i++) {
      const q = (k: number, o: number): V =>
        back.at(
          entry + (span + o) * Math.cos((k * Math.PI) / 22),
          y + 2.451 + (0.617 + o) * Math.sin((k * Math.PI) / 22),
          0.081
        )
      g.quad(q(i, 0), q(i + 1, 0), q(i + 1, 0.187), q(i, 0.187), gold ? 0xc4aa87 : trim)
      const start = g.pos.length / 3
      for (const v of [q(i, 0), q(i + 1, 0), back.at(entry, y + 2.39, 0.066)]) g.vertex(...v, 0x3d4547)
      g.idx.push(start, start + 1, start + 2)
    }
  }
  if (gold) {
    // The low western gable has a raking edge over its paired windows.
    for (const side of [-1, 1]) {
      const u = -799.069 + side * 1.327
      const v = 325.4284 - (u + 801.5718) * 0.02026
      g.box(trim, ...at(u, v + 0.056, 35.315), 3.856, 0.142, 0.181, -0.286, 0, -side * 0.782)
    }
    for (const h of [y + 0.764, y + 4.733])
      for (const x of [1.746, 4.016]) sash(f, x, h, 1.158, 2.138, near, true)
    sash(back, 12.713, y + 0.822, 1.08, 2.015, near)
    for (const x of [7.57, 10.13, 12.793]) sash(back, x, y + 4.493, 1.11, 2.133, near)
    for (let k = 0; k < 5; k++)
      back.box(0xddcba7, 10.43, y + 0.799 + k * 0.332, 0.097, 1.218, 0.258, 0.129)
    for (const t0 of [t - w * 0.5, t, t + w * 0.5]) {
      for (let j = 0; j <= n; j += 2)
        f.box(trim, t0, y + 0.427 - j * o.rise, (j + 0.164) * tread, 0.06, 0.896, 0.068)
      f.box(
        trim,
        t0,
        y + 0.909 - n * 0.5 * o.rise,
        tread * n * 0.5,
        0.079,
        0.089,
        Math.hypot(tread, o.rise) * n,
        Math.atan2(o.rise, tread)
      )
    }
  }
  if (blue) {
    sash(back, 1.439, y + 0.65, 1.13, 1.89, near)
    for (const x of [1.48, 3.422, 5.381]) sash(back, x, y + 4.17, 1.071, 1.887, near)
  }
  if (green) {
    for (const x of [8.862, 10.02]) sash(f, x, y + 0.199, 1.045, 2.284, near)
    for (const x of [1.212, 2.748, 4.224]) sash(back, x, y + 0.322, 1.028, 1.994, near)
  }
  const c = blue ? 0.177 : 0.123
  for (const x of o.posts) {
    const h = top - y
    if (blue) {
      g.cyl(trim, ...f.at(x, y + h * 0.5, -0.167), c, h, 0, 0, 12)
      if (near)
        for (let i = 0; i < 10; i++) {
          const angle = (i * Math.PI) / 5
          back.plate(
            frame,
            x + 0.164 * Math.cos(angle),
            y + h * 0.5,
            d - 0.166 + 0.164 * Math.sin(angle),
            0.021,
            h - 0.724
          )
        }
    } else f.box(trim, x, y + h / 2, -0.163, c * 1.66, h, c * 1.66)
    for (const [h0, w0] of [
      [y + 0.247, 0.472],
      [y + 0.531, 0.526],
      [top - 0.177, 0.423],
      [top - 0.061, 0.574],
    ])
      f.box(h0 < y + 0.25 ? frame : trim, x, h0, -0.163, w0, h0 < y + 0.25 ? 0.493 : 0.112, w0)
  }
  balustrade(f, l + 0.13, t - w / 2, y, -0.158, near)
  balustrade(f, t + w / 2, r - 0.13, y, -0.158, near)
  if (!green) balustrade(f, l + 0.13, r - 0.13, o.ceiling + 0.179, -0.155, near)
}

function deck(g: Batch, id: string) {
  const [p, y] = decks[id === '676753' ? 0 : 1]
  g.cap(p, y, 0x987455)
  for (let i = 0; i < p.length; i++) {
    const f = face(g, p, i)
    f.box(0x705445, f.m, y - 0.49, 0, f.length, 0.98, 0.084)
    if ((id === '676753' && (i === 3 || i === 4)) || (id === '718140' && i === 2))
      balustrade(f, 0, f.length, y, 0.019, true)
  }
}
export function westTenthSouth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  _probe = 0.5,
  light?: Batch
) {
  const { body } = southParts(b),
    id = b.id,
    f = fronts[id],
    gold = id === '569734',
    green = id === '718140',
    blue = id === '676753'
  const tone = gold ? 0xcaa880 : green ? 0x626965 : blue ? 0xb2b9be : 0xbac2c5
  const lo = Math.min(...b.p.map((p) => ground(...p))) - 1.51
  for (let i = 0; i < body.length; i++) {
    const F = face(g, body, i),
      [x, , z] = F.at(F.m, 0, 0),
      [t, d] = f.local(x, z)
    const front =
      Math.abs(d) < 0.029 || (d >= -f.depth - 0.024 && d < 0 && t >= f.left - 0.05 && t <= f.right + 0.05)
    const y = green && inAvenue(x, z)[0] < -742 && inAvenue(x, z)[1] > 301 ? 29.76 : f.eave
    F.plate(base, F.m, (f.y + lo) * 0.5, 0, F.length, f.y - lo)
    if (gold) stone(F, tone, f.y - 0.033, y, true)
    else {
      F.plate(tone, F.m, (y + f.y) * 0.5 - 0.01, 0.001, F.length, y - f.y + 0.042)
      if (near)
        for (let h = f.y + 0.151; h < y - 0.134; h += 0.176)
          F.plate(green ? 0x515753 : 0x979fa1, F.m, h, 0.009, F.length, 0.017)
    }
    F.box(frame, F.m, f.y - 0.026, 0.021, F.length, 0.177, 0.166)
    F.box(trim, F.m, y - 0.135, 0.084, F.length + 0.032, 0.182, 0.254)
    if (near) {
      F.box(0x756f65, F.m, y - 0.292, 0.029, F.length, 0.041, 0.123)
      F.box(trim, 0.042, (f.y + y) / 2, 0.027, 0.101, y - f.y, 0.072)
    }
    if (front || F.length < 2.48) continue
    const n = Math.max(1, Math.floor(F.length / (gold ? 3.27 : 2.77)))
    for (let j = 0; j < n; j++) {
      const x = (F.length * (j + 0.5)) / n
      if (j === 0 && F.length > 6 && d < -9) door(F, x, f.y, near)
      else sash(F, x, f.y + 0.573, 1.04, 1.907, near, gold && F.length / n > 2.83)
      if (gold || blue)
        sash(F, x, f.y + (blue ? 4.072 : 4.516), 1.04, 1.905, near, gold && F.length / n > 2.83)
    }
  }
  const edge = face(g, b.p, f.index)
  // Apron and projecting cornice continue over the recessed gallery.
  if (f.depth) edge.box(trim, edge.m, f.eave - 0.204, 0, edge.length + 0.227, 0.388, 0.34)
  roof(g, b)
  portico(g, b, near, light)
  if (gold) serviceSteps(g)
  if (blue || green) deck(g, id)
}
