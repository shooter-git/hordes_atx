import { capitals } from './capitals'
import type { Face } from './frontage'
import type { Batch } from './mesh'

const digits: Record<string, string> = {
  '1': '142620 1030',
  '2': '05163645440040',
  '5': '460603334241301001',
  '3': '06364543334241403000 1333',
  '8': '113041423313020111 133344453616050413',
  '4': '4046 460242',
  '6': '461605013041433303',
  '7': '064610',
  '9': '4313040516364543413000',
  '0': capitals.O,
}
// Vector strokes for house numbers and unbranded canopy signs.
export function lettering(
  f: Face,
  word: string,
  x: number,
  y: number,
  d: number,
  size: number,
  c: number,
  light?: Batch,
  weight = 0.368,
  mitred = false
) {
  const s = size / 6
  for (let i = 0; i < word.length; i++) {
    const glyph = digits[word[i]] ?? capitals[word[i]]
    if (!glyph) continue
    for (const line of glyph.split(' '))
      for (let j = 2; j < line.length; j += 2) {
        const t = x + size * (i - (word.length - 1) / 2) + (Number(line[j - 2]) - 2) * s,
          h = y + s * (Number(line[j - 1]) - 3)
        const a = s * (Number(line[j]) - Number(line[j - 2])),
          b = s * (Number(line[j + 1]) - Number(line[j - 1]))
        const l = Math.hypot(a, b),
          w = (s * weight) / l,
          X = w * a,
          Y = w * b
        // Heavy strokes poke out past each other where a letter turns by less
        // than a right angle. Mitred, they reach only as far as they meet.
        const shut = line.slice(0, 2) === line.slice(-2),
          reach = (k: number) => {
            const m = k >= 0 && k + 3 < line.length ? k : shut ? (k < 0 ? line.length - 4 : 0) : -1
            if (!mitred || m < 0) return 1
            const u = Number(line[m + 2]) - Number(line[m]),
              v = Number(line[m + 3]) - Number(line[m + 1])
            return Math.min(1, Math.tan(Math.abs(Math.atan2(a * v - b * u, a * u + b * v)) / 2))
          },
          from = reach(j - 4),
          to = reach(j)
        const p = f.at(t - X * from + Y, h - Y * from - X, d),
          q = f.at(t + a + X * to + Y, h + b + Y * to - X, d),
          r = f.at(t + a + X * to - Y, h + b + Y * to + X, d),
          u = f.at(t - X * from - Y, h - Y * from + X, d)
        f.g.quad(p, q, r, u, c)
        light?.quad(
          f.at(t - X + Y, h - Y - X, d + 0.006),
          f.at(t + a + X + Y, h + b + Y - X, d + 0.006),
          f.at(t + a + X - Y, h + b + Y + X, d + 0.006),
          f.at(t - X - Y, h - Y + X, d + 0.006),
          c
        )
      }
  }
}
