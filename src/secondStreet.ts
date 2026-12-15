import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import layout from './data/secondStreet.json'
type Height = (x: number, z: number) => number

// The City design shows the through route on each side of the
// median line. The west bike bypass bends behind the residential drop-off.
export function along(line: number[][], v: number) {
  for (let j = 1; j < line.length; j++) {
    const [a, l] = line[j - 1],
      [b, h] = line[j]
    if (v <= b) return l + (h - l) * Math.max(0, (v - a) / (b - a))
  }
  return line[line.length - 1][1]
}
export function secondMarkings(g: Batch, ground: Height) {
  function pt(x: number, v: number, h: number): V {
    const [a, b] = avenue(x, v)
    return [a, ground(a, b) + h, b]
  }
  const chalk = 0xe0ddd0
  function band(v: number, V: number, u: number, U: number, w: number, c: number, y: number) {
    g.quad(pt(u - w / 2, v, y), pt(U - w / 2, V, y), pt(U + w / 2, V, y), pt(u + w / 2, v, y), c)
  }
  // Split the pavement frequently so cut edges rise with the ground.
  for (let i = 0; i < 86; i++) {
    const v = 1124 + i,
      V = v + 1,
      u = along(layout.yellow, v),
      U = along(layout.yellow, V)
    for (const s of [-1, 1]) {
      band(v, V, u + s * 0.112, U + s * 0.112, 0.115, 0xdab14d, 0.115)
      if (i % 9 < 3) band(v, V, u + s * 3.048, U + s * 3.048, 0.128, chalk, 0.115)
      band(v, V, u + s * 6.4, U + s * 6.4, 0.112, chalk, 0.115)
      const line = s < 0 ? layout.trackWest : layout.trackEast
      const l = along(line, v),
        r = along(line, V)
      const lift = (n: number) =>
        s < 0 ? 0.108 + 0.099 * Math.max(0, Math.min(1, (n - 1153) / 4, (1191 - n) / 4)) : 0.108
      function strip(d: number, k: number, c: number, h: number) {
        g.quad(
          pt(l + d, v, lift(v) + h),
          pt(r + d, V, lift(V) + h),
          pt(r + k, V, lift(V) + h),
          pt(l + k, v, lift(v) + h),
          c
        )
      }
      strip(-1.13, 1.13, 0x6b6862, 0)
      for (const d of [-1.06, 1.06]) strip(d - 0.053, d + 0.053, chalk, 0.011)
    }
  }
  // Light grey raised dividers with narrow drainage breaks.
  for (const [[first, v], [last, V]] of [...layout.barrierEast, ...layout.barrierWest]) {
    const u = first > -35 ? Math.min(first, along(layout.trackEast, v) - 1.37) : first,
      U = last > -35 ? Math.min(last, along(layout.trackEast, V) - 1.37) : last
    // The two drop-off islands flare. Their chords cross the bike lane.
    if (Math.abs(U - u) > 1) continue
    for (const [x, z] of [
      [u, v],
      [U, V],
    ])
      g.cyl(0xb5aca0, ...pt(x, z, 0.182), 0.226, 0.21, 0, 0, 10)
    const len = Math.hypot(U - u, V - v),
      n = Math.ceil(len / 1.9),
      angle = -0.306 + Math.atan((U - u) / (V - v))
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n,
        a = u + (U - u) * t,
        b = v + (V - v) * t
      const l = len / n - 0.025
      const first = g.pos.length
      g.box(0x8d877e, ...pt(a, b, 0.166), 0.457, 0.192, l, angle)
      g.box(0xbcb5a6, ...pt(a, b, 0.271), 0.397, 0.035, l - 0.023, angle)
      // Keep the cap and footing level relative to the local grade.
      const y = pt(a, b, 0)[1]
      for (let k = first; k < g.pos.length; k += 3) g.pos[k + 1] += ground(g.pos[k], g.pos[k + 2]) - y
    }
  }
  // Cut the long sides into horizontal spans before draping the return.
  function patch(p: number[][], top: number, c: number) {
    const rows = [...new Set(p.map(([, v]) => v))].sort((a, b) => a - b)
    for (let j = 1; j < rows.length; j++) {
      const lower = rows[j - 1],
        upper = rows[j],
        mid = (lower + upper) / 2,
        n = Math.ceil(upper - lower)
      const f = p
        .flatMap(([x, z], i) => {
          const [X, Z] = p[(i + 1) % p.length]
          return z < mid === Z < mid ? [] : [(v: number) => x + ((X - x) * (v - z)) / (Z - z)]
        })
        .sort((a, b) => a(mid) - b(mid))
      for (let k = 0; k < f.length; k += 2)
        for (let i = 0; i < n; i++) {
          const a = lower + ((upper - lower) * i) / n,
            b = lower + ((upper - lower) * (i + 1)) / n,
            l = f[k],
            r = f[k + 1],
            start = g.pos.length / 3
          for (const [x, z] of [
            [l(a), a],
            [l(b), b],
            [r(b), b],
            [r(a), a],
          ])
            g.vertex(...pt(x, z, top), c)
          if (r(a) - l(a) > 1e-4) g.idx.push(start, start + 2, start + 3)
          if (r(b) - l(b) > 1e-4) g.idx.push(start, start + 1, start + 2)
        }
    }
  }
  // The city drawing shows both noses separately. Split the outline
  // at each track bend before offsetting the inner lip for wheel clearance.
  for (const taper of layout.westTapers) {
    const ring: number[][] = []
    for (let j = 1; j < taper.length; j++) {
      const [u, v] = taper[j - 1],
        [U, V] = taper[j]
      const rows = [v, ...layout.trackWest.map(([s]) => s).filter((s) => (s - v) * (s - V) < 0)]
      rows.sort((a, b) => Math.sign(V - v) * (a - b))
      for (const s of rows) {
        const x = V === v ? u : u + ((U - u) * (s - v)) / (V - v)
        ring.push([Math.max(x, along(layout.trackWest, s) + 1.16), s])
      }
    }
    patch(ring, 0.287, 0xbcb5a6)
    for (let i = 0; i < ring.length; i++) {
      const [u, v] = ring[i],
        [U, V] = ring[(i + 1) % ring.length]
      if (Math.hypot(U - u, V - v) < 0.001) continue
      g.quad(pt(u, v, 0.07), pt(U, V, 0.07), pt(U, V, 0.287), pt(u, v, 0.287), 0x8d877e)
    }
  }
  patch(layout.bedEast, 0.239, 0x514335)
  patch(layout.accessibleEast, 0.191, 0x63605d)
  patch(layout.accessibleWest, 0.191, 0x63605d)
  for (const p of layout.accessibleEastStripes) patch(p, 0.2, 0xe4dfce)
  for (const v of [1142.58, 1149.53]) band(v, v + 0.108, -50.05, -50.05, 4.42, chalk, 0.201)
  for (let i = 0; i < 4; i++) {
    const v = 1163.1 + i * 3.9
    band(v, v + 2.05, -45.13, -45.15, 0.105, chalk, 0.121)
  }
}
