import { avenue } from './avenuePlan'
import type { Ground } from './lavacaDetails'
import { random, type Batch, type V } from './mesh'

// Existing north court in the City review photographs (478020, p. 2).
// Estimate the faded keys from the two hoop centres in peaseGrounds.
// All stripes follow the local slab grade, including along the curves.
export function peaseCourt(g: Batch, h: Ground) {
  const palette = [0xded9c6, 0xe2dac3, 0xcfc7af, 0xd4ceb9, 0xbdb499]
  const rand = random(734780)
  const point = (u: number, v: number, dy = 0): V => {
    const [x, z] = avenue(u - 756.2, v + 140)
    return [x, h(x, z) + 0.075 + dy, z]
  }
  const paint = () => palette[Math.floor(rand() * palette.length)]
  function line(u: number, v: number, U: number, V: number, w = 0.059) {
    const du = U - u,
      dv = V - v,
      L = Math.hypot(du, dv)
    const steps = Math.ceil(L / 0.48)
    const at = (i: number, k: number) =>
      point(u + (du * i) / steps - (k * dv * w) / (2 * L), v + (dv * i) / steps + (k * du * w) / (2 * L))
    for (let i = 0; i < steps; i++) g.quad(at(i, -1), at(i, 1), at(i + 1, 1), at(i + 1, -1), paint())
  }
  const pi = Math.PI
  function arc(u: number, v: number, r: number, begin: number, end: number, n: number, broken = false) {
    const at = (i: number, d: number) => {
      const t = begin + ((end - begin) * i) / n
      return point(u + (r + d) * Math.cos(t), v + (r + d) * Math.sin(t), 0.002)
    }
    for (let i = 0; i < n; i++) {
      if (broken && i % 4 >= 2) continue
      g.quad(at(i, -0.032), at(i + 1, -0.032), at(i + 1, 0.032), at(i, 0.032), paint())
    }
  }
  const end = 10.72,
    half = 6.76,
    key = 1.823,
    free = 5.28
  for (const s of [-1, 1]) {
    line(-end, s * half, end, s * half)
    line(s * end, -half + 0.03, s * end, half - 0.03)
    line(s * free, -key, s * free, key)
    for (const t of [-1, 1]) {
      line(s * (free + 0.03), t * key, s * (end - 0.03), t * key)
      for (const setback of [1.72, 2.65, 3.58, 4.51]) {
        const u = s * (end - setback)
        line(u, t * (key + 0.03), u, t * (key + 0.268), setback === 1.72 ? 0.142 : 0.061)
      }
    }
    const angle = s < 0 ? -pi / 2 : pi / 2
    arc(s * free, 0, key, angle, angle + pi, 32)
    arc(s * free, 0, key, angle + pi, angle + 2 * pi, 32, true)
  }
  line(0, -half + 0.03, 0, half - 0.03)
  arc(0, 0, 1.56, 0, 2 * pi, 56)
  // Faded multicolour play circle southwest of midcourt. The colour
  // segments are an interpretation of the small painted yard marking.
  const u = -8.19,
    v = 4.86
  const colors = [0x74a6b6, 0x72b4bf, 0x85abb3, 0xc68c99, 0xcd9399, 0xe2bc81, 0xdbae79, 0x98bba9]
  const spoke = (i: number, r: number) =>
    point(u + r * Math.cos((i * pi) / 16), v + r * Math.sin((i * pi) / 16))
  for (let i = 0; i < 32; i++) {
    const k = g.pos.length / 3
    const color = colors[Math.floor(i / 4)]
    g.vertex(...point(u, v), color)
    g.vertex(...spoke(i + 1, 0.774), color)
    g.vertex(...spoke(i, 0.774), color)
    g.idx.push(k, k + 1, k + 2)
  }
  arc(u, v, 0.804, 0, pi * 2, 32)
  arc(u, v, 0.29, 0, pi * 2, 20)
}
