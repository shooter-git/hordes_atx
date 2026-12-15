import { within } from './city'
import { Batch, random, type V } from './mesh'
import { bankLevel, crossing, landings, pierLevel } from './landingPlan'

type Ground = (x: number, z: number) => number

// The deck outline and its sidewall use the same water datum as the walker.
// Clip each board seam against all the fingers, including reentrant corners.
export function docks(g: Batch) {
  const rng = random(36247)
  const bank = landings.bank
  g.cap(bank, bankLevel, 0x897e67)
  for (let i = 0; i < bank.length; i++) {
    const [x, z] = bank[i],
      [X, Z] = bank[(i + 1) % bank.length]
    g.quad([x, bankLevel, z], [X, bankLevel, Z], [X, -1.65, Z], [x, -1.65, z], 0x625749)
  }
  for (const { id, p } of landings.docks) {
    const h = (x: number, z: number): number => pierLevel(id, x, z)
    const index = g.pos.length
    g.cap(p, 0, 0xae9576)
    for (let j = index; j < g.pos.length; j += 3) g.pos[j + 1] = h(g.pos[j], g.pos[j + 2])
    let angle = 0,
      longest = 0
    for (let i = 0; i < p.length; i++) {
      const [x, z] = p[i],
        [a, b] = p[(i + 1) % p.length]
      const L = Math.hypot(a - x, b - z)
      if (L > longest) {
        longest = L
        angle = Math.atan2(b - z, a - x)
      }
      const at = (s: number, y: number, d = 0): V => {
        const X = x + ((a - x) * s - (b - z) * d) / L,
          Z = z + ((b - z) * s + (a - x) * d) / L
        return [X, h(X, Z) + y, Z]
      }
      g.quad(at(0, -0.62), at(L, -0.62), at(L, -0.12), at(0, -0.12), 0x364446)
      g.quad(at(0, -0.12), at(L, -0.12), at(L, 0), at(0, 0), 0x927456)
      if (L > 3)
        for (let t = 1; t < L; t += 4.6) {
          g.cyl(0x45443b, ...at(t, -0.23), 0.085, 0.92, 0, 0, 8)
          g.cyl(0xc8b9a1, ...at(t, 0.24), 0.096, 0.045, 0, 0, 8)
        }
    }
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const points = p.map(([x, z]) => [c * x + s * z, c * z - s * x])
    const start = Math.min(...points.map(([a]) => a)),
      end = Math.max(...points.map(([a]) => a))
    for (let t = start + 0.19; t < end; t += 0.217) {
      const values: number[] = []
      for (let i = 0; i < p.length; i++) {
        const [a, b] = points[i],
          [u, v] = points[(i + 1) % p.length]
        if (t > a !== t > u) values.push(b + ((v - b) * (t - a)) / (u - a))
      }
      values.sort((a, b) => a - b)
      const at = (a: number, b: number): V => [
        a * c - b * s,
        h(a * c - b * s, b * c + a * s) + 0.016,
        b * c + a * s,
      ]
      for (let j = 0; j + 1 < values.length; j += 2) {
        const a = values[j],
          b = values[j + 1]
        g.quad(at(t, a), at(t, b), at(t + 0.019, b), at(t + 0.019, a), rng() > 0.22 ? 0x635948 : 0x89715d)
      }
    }
  }
}

export function confluence(g: Batch, ground: Ground) {
  for (const [id, path] of Object.entries(landings.walks)) {
    if (+id === 1525865921) continue // covered by the wider City gangway
    if ([1518521971, 1355259849, 1503654938].includes(+id)) continue
    for (let j = 1; j < path.length; j++) {
      const [x, z] = path[j - 1],
        [a, b] = path[j]
      const l = Math.hypot(a - x, b - z)
      const at = (t: number, d: number): V => {
        const X = x + t * (a - x) + (d * (b - z)) / l,
          Z = z + t * (b - z) - (d * (a - x)) / l
        return [X, Math.max(ground(X, Z), within(X, Z, landings.bank) ? bankLevel : -2) + 0.065, Z]
      }
      const n = Math.ceil(l / 1.6)
      for (let k = 0; k < n; k++)
        g.quad(at(k / n, -0.85), at(k / n, 0.85), at((k + 1) / n, 0.85), at((k + 1) / n, -0.85), 0xcdbda6)
    }
  }
  for (const r of crossing) {
    const at = (t: number, d: number, h = 0): V => [
      r.x + t * r.u + d * r.v,
      r.high(t) + h,
      r.z + t * r.v - d * r.u,
    ]
    const n = Math.ceil(r.l / 1.73)
    g.quad(at(0, -1.32), at(r.l, -1.32), at(r.l, 1.32), at(0, 1.32), 0xd1c2ac)
    g.quad(at(0, -1.32, -0.34), at(r.l, -1.32, -0.34), at(r.l, 1.32, -0.34), at(0, 1.32, -0.34), 0x8d7764)
    for (const side of [-1, 1]) {
      const d = side * 1.32
      const rail = (h: number, H: number, col: number) =>
        g.quad(at(0, d, h), at(r.l, d, h), at(r.l, d, H), at(0, d, H), col)
      rail(-0.34, 0, 0x966844)
      rail(0.074, 0.132, 0x3a3934)
      rail(1.12, 1.19, 0x4d453c)
      for (let j = 1; j <= 7; j++) rail(0.12 + j * 0.123, 0.134 + j * 0.123, 0x777268)
      const pitch = -Math.atan2(r.high(r.l) - r.high(0), r.l)
      g.box(0xb18b66, ...at(r.l / 2, d, 1.2), 0.117, 0.055, r.l + 0.04, Math.atan2(r.u, r.v), pitch)
      for (let k = 0; k <= n; k++) {
        const t = (k * r.l) / n
        g.box(0x50453b, ...at(t, d, 0.53), 0.079, 1.29, 0.049, Math.atan2(r.u, r.v))
        if (side > 0)
          g.quad(
            at(t, -1.3, 0.007),
            at(t, 1.3, 0.007),
            at(t + 0.024, 1.3, 0.007),
            at(t + 0.024, -1.3, 0.007),
            0x685d53
          )
      }
    }
  }
}
