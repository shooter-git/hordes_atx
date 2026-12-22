import { countyPoint as p } from './civicGrade'
import { edge, stand, seating, tops } from './woodmanseePlan'
import { wall, type Face } from './frontage'
import { capitals } from './capitals'
import { random, type Batch, type V } from './mesh'

const limestone = 0xe7e0cf,
  cap = 0xf1e9dc,
  bronze = 0x514837,
  metal = 0x3c403b,
  gold = 0xc8af77
type Grade = (x: number, z: number) => number
export function title(f: Face, text: string, t: number, y: number, pitch: number, d: number, c: number) {
  for (let i = 0; i < text.length; i++) {
    const glyph = capitals[text[i]]
    if (!glyph) continue
    const s = pitch / 6
    for (const line of glyph.split(' ')) {
      for (let j = 2; j < line.length; j += 2) {
        const at = (k: number) => [
          t + s * (Number(line[k]) - 2) + (i - (text.length - 1) / 2) * pitch,
          y + s * (Number(line[k + 1]) - 3),
        ]
        const [a, b] = at(j - 2),
          [u, v] = at(j)
        const r = (s * 0.39) / Math.hypot(u - a, v - b),
          x = r * (v - b),
          h = r * (u - a)
        f.g.quad(
          f.at(a + x - h, b - h - x, d),
          f.at(u + x + h, v - h + x, d),
          f.at(u - x + h, v + h + x, d),
          f.at(a - x - h, b + h - x, d),
          c
        )
      }
    }
  }
}
function plaques(f: Face, near: boolean) {
  const face = (t: number, y: number, w: number, h: number) => {
    f.box(bronze, t, y, 0.224, w, h, 0.048)
    if (near)
      for (const s of [-1, 1]) {
        f.plate(gold, t, y + s * (h / 2 - 0.018), 0.25, w - 0.026, 0.008)
        f.plate(gold, t + s * (w / 2 - 0.018), y, 0.25, 0.008, h - 0.028)
        for (const a of [-1, 1])
          f.plate(0x978465, t + s * (w / 2 - 0.034), y + a * (h / 2 - 0.034), 0.252, 0.013, 0.013)
      }
  }
  face(0.54, 30.66, 0.68, 0.934)
  face(1.46, 30.93, 0.91, 0.37)
  if (!near) return
  title(f, 'RONNY L WOODMANSEE', 0.54, 31.032, 0.032, 0.255, gold)
  title(f, 'IN MEMORY', 1.46, 31.014, 0.051, 0.255, gold)
  // Schematic metal relief and text rules. No reproduction of an
  // individual's likeness, dedication text or an official seal.
  const star = (i: number) => {
    const angle = (i * Math.PI) / 5,
      r = i % 2 ? 0.063 : 0.158
    return f.at(0.54 + r * Math.sin(angle), 30.82 + r * Math.cos(angle), 0.264)
  }
  for (let i = 0; i < 10; i++) {
    const k = f.g.pos.length / 3,
      c = i % 2 ? 0xb48d50 : 0xe3c47b
    for (const v of [f.at(0.54, 30.82, 0.282), star(i + 1), star(i)]) f.g.vertex(...v, c)
    f.g.idx.push(k, k + 1, k + 2)
  }
  for (let i = 0; i < 8; i++)
    f.plate(0xba9e6b, 0.54, 30.59 - i * 0.043, 0.255, i === 7 ? 0.38 : 0.52 + (i % 3) * 0.024, 0.011)
  for (let i = 0; i < 3; i++) f.plate(0xbca77a, 1.46, 30.936 - i * 0.047, 0.255, 0.71 - i * 0.064, 0.012)
}
export function woodmansee(g: Batch, grade: Grade, near: boolean) {
  const y = (u: number, v: number) => grade(...p(u, v))
  const at = (u: number, v: number, h: number): V => {
    const [x, z] = p(u, v)
    return [x, h, z]
  }
  // Paving runs with the street, then fans out behind the three poles.
  // Keep the central pedestrian axis open between the two raised links.
  const east = (v: number) => {
    for (let i = 1; i < edge.length; i++) {
      const [a, b] = edge[i - 1],
        [u, V] = edge[i]
      if (v <= V) return a + ((u - a) * (v - b)) / (V - b)
    }
    return 21.32
  }
  const stops = [20, ...edge.map((q) => q[1]), 49.85]
  for (let j = 1; j < stops.length; j++) {
    const n = Math.ceil((stops[j] - stops[j - 1]) / 0.72)
    for (let row = 0; row < n; row++) {
      const a = stops[j - 1] + ((stops[j] - stops[j - 1]) * row) / n
      const b = stops[j - 1] + ((stops[j] - stops[j - 1]) * (row + 1)) / n
      for (let k = 0; k < 16; k++) {
        const pt = (v: number, q: number) => {
          const u = 4.05 + ((east(v) - 4.05) * q) / 16
          return at(u, v, y(u, v) + 0.088)
        }
        const c = [0xc8b59f, 0xc6b39e, 0xccb8a1, 0xcbb9a4][(j + Math.floor(row / 2) * 3 + k) % 4]
        g.quad(pt(a, k), pt(b, k), pt(b, k + 1), pt(a, k + 1), c)
        // Use the same aggregate as the justice center concrete.
        g.uv.splice(-8, 8, 11000 + k, a, 11000 + k, b, 11001 + k, b, 11001 + k, a)
      }
    }
  }
  // Thin beds screen the change in level behind the zigzag seat wall.
  const rnd = random(425)
  for (let i = 0; i < edge.length - 1; i++) {
    const f = wall(g, p(...edge[i]), p(...edge[i + 1]), 0)
    for (let t = 0.22; t < f.length; t += 0.44) {
      if (i >= 5 && i <= 7) continue
      const [x, , z] = f.at(t, 0, -0.86 - rnd() * 0.27)
      const r = 0.33 + rnd() * 0.38
      const h = grade(x, z)
      g.oval(rnd() > 0.5 ? 0x52612e : 0x3f5626, x, h + 0.04, z, r, r * 0.76, r, 0.11, rnd(), 0.15, true)
    }
  }
  // A flat circle is still present in the 2017 returns.
  const [x, z] = p(14.75, 30.18)
  g.cyl(0xb19b84, x, 29.825, z, 2.293, 0.216, 0, 0, near ? 48 : 20)
  g.cyl(0xdacbb5, x, 29.932, z, 2.13, 0.021, 0, 0, near ? 48 : 20)
  for (let i = 0; i < edge.length - 1; i++) {
    const a = edge[i],
      b = edge[i + 1],
      f = wall(g, p(...a), p(...b), 0),
      l = f.length
    const bottom = Math.min(y(...a), y(...b)) - 0.4,
      H = tops[i],
      T = tops[i + 1]
    const strip = (lo: number, hi: number, C: number, d: number) => {
      g.quad(f.at(0, lo, d), f.at(l, lo, d), f.at(l, T - hi, d), f.at(0, H - hi, d), C)
    }
    strip(bottom, 0, i < 6 ? 0xb3a28d : limestone, 0.205)
    strip(bottom, 0, 0x95856f, -0.205)
    for (const [q, h] of [
      [0, H],
      [l, T],
    ]) {
      g.quad(
        f.at(q, bottom, -0.205),
        f.at(q, bottom, 0.205),
        f.at(q, h, 0.205),
        f.at(q, h, -0.205),
        limestone
      )
    }
    g.quad(f.at(0, H, -0.205), f.at(0, H, 0.205), f.at(l, T, 0.205), f.at(l, T, -0.205), cap)
    if (near)
      for (let j = 0; j < Math.ceil(l / 1.4); j++) {
        const t = j / Math.ceil(l / 1.4),
          h = H + (T - H) * t
        f.plate(0xb5a68e, t * l, (h + bottom) * 0.5, 0.208, 0.012, h - bottom)
      }
    if (i === 6) plaques(f, near)
    if (i === 8) title(f, 'WOODMANSEE PLAZA', f.m, 31.12, 0.232, 0.217, bronze)
    if (seating.includes(i)) {
      const top = 29.78 + 0.52
      const width = l - 1.15
      for (const side of [-1, 1])
        f.box(metal, f.m + side * width * 0.34, top - 0.292, 0.484, 0.13, 0.51, 0.44)
      for (let k = 0; k < 5; k++)
        f.box(k % 2 ? 0x80664b : 0x92775b, f.m, top, 0.273 + k * 0.105, width, 0.086, 0.095)
      f.box(0x685542, f.m, top - 0.07, 0.69, width, 0.06, 0.068)
    }
  }
  const sign = wall(g, p(...stand[0]), p(...stand[1]), 0)
  const base = y(...stand[0])
  sign.box(0xaaa79a, sign.m, base + 0.38, 0, 1.39, 0.85, 0.17)
  sign.box(0x888779, sign.m, base + 1.13, 0, sign.length, 1.28, 0.23)
  sign.plate(0xe2e0d8, sign.m, base + 1.13, 0.119, sign.length - 0.062, 1.208)
  if (near) {
    title(sign, 'PLAZA', sign.m, base + 1.612, 0.107, 0.125, metal)
    for (let j = 0; j < 3; j++)
      for (let k = 0; k < 11; k++) {
        const t = sign.m + (j - 1) * 0.532
        sign.plate(
          k % 4 === 0 ? 0x687679 : 0x928a79,
          t,
          base + 1.445 - k * 0.077,
          0.125,
          0.4 - (k % 3) * 0.039,
          k % 4 === 0 ? 0.035 : 0.012
        )
      }
  }
}
