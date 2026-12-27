import type { Face } from './frontage'

// The metal letters of Fire Station 1, drawn from an open photograph of
// 12 December 2025 (docs/fronts.md): heavy upright strokes, lighter level
// ones, round bowls and a small spur wherever a stroke ends. One unit is the
// height of a capital.
type P = [number, number]
const heavy = 0.2,
  light = 0.155,
  spur = 0.036

/** An upright, spurred at the ends it is told to. */
const stem = (x: number, from = 0, to = 1, ends = 'both', w = heavy): P[][] => {
  const a = x - w / 2,
    b = x + w / 2,
    out: P[][] = [
      [
        [a, from],
        [b, from],
        [b, to],
        [a, to],
      ],
    ]
  if (ends !== 'top' && ends !== 'none')
    out.push([
      [a - spur, from],
      [b + spur, from],
      [b, from + 0.09],
      [a, from + 0.09],
    ])
  if (ends !== 'foot' && ends !== 'none')
    out.push([
      [a, to - 0.09],
      [b, to - 0.09],
      [b + spur, to],
      [a - spur, to],
    ])
  return out
}
/** A level stroke from the letter's body to a free end, which is spurred. */
const arm = (from: number, to: number, y: number): P[][] => {
  const lo = y - light / 2,
    hi = y + light / 2,
    s = Math.sign(to - from),
    low = Math.max(0, lo - spur),
    high = Math.min(1, hi + spur),
    quad = (a: P, b: P, c: P, d: P): P[] => (s > 0 ? [a, b, c, d] : [b, a, d, c])
  return [
    quad([from, lo], [to, lo], [to, hi], [from, hi]),
    quad([to - 0.1 * s, lo], [to, low], [to, high], [to - 0.1 * s, hi]),
  ]
}
const bar = (from: number, to: number, y: number, h = light): P[] => [
  [from, y - h / 2],
  [to, y - h / 2],
  [to, y + h / 2],
  [from, y + h / 2],
]
/** A slanting stroke of one breadth, measured level. */
const slant = ([x, y]: P, [X, Y]: P, w = 0.21): P[] =>
  y < Y
    ? [
        [x - w / 2, y],
        [x + w / 2, y],
        [X + w / 2, Y],
        [X - w / 2, Y],
      ]
    : [
        [X - w / 2, Y],
        [X + w / 2, Y],
        [x + w / 2, y],
        [x - w / 2, y],
      ]
const foot = (x: number, w = 0.21): P[] => [
  [x - w / 2 - spur, 0],
  [x + w / 2 + spur, 0],
  [x + w / 2, 0.08],
  [x - w / 2, 0.08],
]
const head = (x: number, w = 0.21): P[] => [
  [x - w / 2, 0.92],
  [x + w / 2, 0.92],
  [x + w / 2 + spur, 1],
  [x - w / 2 - spur, 1],
]
const around = (cx: number, cy: number, a: number, b: number, deg: number): P => {
  const k = (v: number) => Math.sign(v) * Math.abs(v) ** 0.84
  return [cx + a * k(Math.cos((deg * Math.PI) / 180)), cy + b * k(Math.sin((deg * Math.PI) / 180))]
}
type Bowl = [cx: number, cy: number, rx: number, ry: number]
/** Part of a bowl, in degrees against the clock from the right. */
const bowl = ([cx, cy, rx, ry]: Bowl, from: number, to: number, w = heavy, h = light): P[][] => {
  const n = Math.max(3, Math.ceil(Math.abs(to - from) / 20))
  return Array.from({ length: n }, (_, i) => {
    const a = from + ((to - from) * i) / n,
      b = from + ((to - from) * (i + 1)) / n
    return [
      around(cx, cy, rx, ry, a),
      around(cx, cy, rx, ry, b),
      around(cx, cy, rx - w, ry - h, b),
      around(cx, cy, rx - w, ry - h, a),
    ]
  })
}
/** The spur at the end of an open bowl, towards its middle. */
const lip = ([cx, cy, rx, ry]: Bowl, deg: number): P[] => {
  const a = around(cx, cy, rx, ry, deg),
    b = around(cx, cy, rx - heavy, ry - light, deg)
  return [
    b,
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2],
    a,
    [a[0] + Math.sign(a[0] - cx) * 0.012, b[1] - Math.sign(a[1] - cy) * 0.035],
  ]
}
const whole: Bowl = [0.31, 0.5, 0.31, 0.5],
  upper: Bowl = [0.27, 0.725, 0.265, 0.275],
  lower: Bowl = [0.28, 0.305, 0.28, 0.305]
const letters: Record<string, [number, P[][]]> = {
  A: [
    0.7,
    [
      slant([0.115, 0], [0.32, 1]),
      slant([0.585, 0], [0.38, 1]),
      foot(0.115),
      foot(0.585),
      bar(0.2, 0.5, 0.29, 0.14),
    ],
  ],
  C: [0.58, [...bowl(whole, 40, 320), lip(whole, 40), lip(whole, 320)]],
  D: [
    0.61,
    [
      ...stem(0.1),
      bar(0.1, 0.24, 1 - light / 2),
      bar(0.1, 0.24, light / 2),
      ...bowl([0.24, 0.5, 0.37, 0.5], -90, 90),
    ],
  ],
  E: [
    0.52,
    [
      ...stem(0.1),
      ...arm(0.1, 0.5, 1 - light / 2),
      ...arm(0.1, 0.43, 0.51),
      ...arm(0.1, 0.52, light / 2),
    ],
  ],
  G: [
    0.62,
    [
      ...bowl(whole, 40, 305),
      lip(whole, 40),
      ...stem(0.525, 0.02, 0.5, 'none', 0.19),
      bar(0.34, 0.65, 0.45, 0.14),
    ],
  ],
  H: [0.64, [...stem(0.1), ...stem(0.54), bar(0.1, 0.54, 0.51)]],
  I: [0.2, stem(0.1)],
  K: [
    0.64,
    [
      ...stem(0.1),
      slant([0.2, 0.38], [0.51, 1], 0.19),
      slant([0.54, 0], [0.27, 0.56], 0.22),
      foot(0.54, 0.22),
      head(0.51, 0.19),
    ],
  ],
  L: [0.5, [...stem(0.1), ...arm(0.1, 0.5, light / 2)]],
  M: [
    0.8,
    [
      ...stem(0.09, 0, 1, 'both', 0.17),
      ...stem(0.71, 0, 1, 'both', 0.17),
      slant([0.4, 0.08], [0.11, 1], 0.19),
      slant([0.4, 0.08], [0.69, 1], 0.19),
    ],
  ],
  N: [
    0.64,
    [
      ...stem(0.09, 0, 1, 'both', 0.16),
      ...stem(0.55, 0, 1, 'both', 0.16),
      slant([0.53, 0], [0.11, 1], 0.2),
    ],
  ],
  O: [0.62, bowl(whole, 0, 360)],
  R: [
    0.62,
    [
      ...stem(0.1),
      bar(0.1, 0.27, 1 - light / 2),
      bar(0.1, 0.3, 0.505),
      ...bowl([0.27, 0.714, 0.32, 0.286], -90, 90),
      slant([0.51, 0], [0.33, 0.48], 0.21),
      foot(0.51),
    ],
  ],
  S: [0.56, [...bowl(upper, 32, 280), ...bowl(lower, 100, -148), lip(upper, 32), lip(lower, -148)]],
  T: [
    0.6,
    [...arm(0.3, 0.59, 1 - light / 2), ...arm(0.3, 0.01, 1 - light / 2), ...stem(0.3, 0, 0.95, 'foot')],
  ],
  U: [
    0.62,
    [
      ...stem(0.1, 0.3, 1, 'top'),
      ...stem(0.52, 0.3, 1, 'top'),
      ...bowl([0.31, 0.31, 0.31, 0.31], 180, 360),
    ],
  ],
  V: [0.66, [slant([0.3, 0], [0.105, 1]), slant([0.36, 0], [0.555, 1]), head(0.105), head(0.555)]],
  Y: [
    0.66,
    [
      slant([0.33, 0.38], [0.105, 1]),
      slant([0.33, 0.38], [0.555, 1]),
      head(0.105),
      head(0.555),
      ...stem(0.33, 0, 0.42, 'foot'),
    ],
  ],
  '1': [
    0.34,
    [
      ...stem(0.2, 0, 1, 'foot'),
      [
        [0, 0.76],
        [0.1, 0.8],
        [0.1, 1],
        [0, 0.88],
      ],
    ],
  ],
  '3': [
    0.55,
    [
      ...bowl([0.26, 0.735, 0.27, 0.265], 150, -95),
      ...bowl([0.26, 0.312, 0.285, 0.312], 95, -148),
      lip([0.26, 0.735, 0.27, 0.265], 150),
      lip([0.26, 0.312, 0.285, 0.312], -148),
    ],
  ],
  '6': [
    0.6,
    [
      ...bowl([0.3, 0.315, 0.3, 0.315], 0, 360),
      ...bowl([0.32, 0.5, 0.32, 0.5], 42, 180),
      lip([0.32, 0.5, 0.32, 0.5], 42),
      ...stem(0.1, 0.3, 0.51, 'none'),
    ],
  ],
  // The small raised letter of a numero sign.
  º: [0.36, bowl([0.18, 0.76, 0.175, 0.24], 0, 360, 0.085, 0.07)],
  '-': [0.3, [bar(0, 0.3, 0.44, 0.13)]],
}
const gap = 0.13,
  space = 0.42,
  // The photograph looks along the wall. Seen from the front, its letters are this much broader.
  broad = 1.2

/** Whether a shape runs against the clock, and so faces the street. */
const turns = (p: P[]) =>
  p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - y * p[(i + 1) % p.length][0], 0) > 0

/** The shapes of a line of letters and its breadth, both by the height of a capital. */
export function stationWord(word: string) {
  const shapes: P[][] = []
  let x = 0
  for (const c of word) {
    if (c === ' ') {
      x += space - gap
      continue
    }
    const [w, parts] = letters[c]
    for (const p of parts)
      shapes.push((turns(p) ? p : [...p].reverse()).map(([a, b]) => [(x + a) * broad, b]))
    x += w + gap
  }
  return { shapes, width: (x - gap) * broad }
}
/** Sets a line on a wall, centred on t and y, with capitals of height h. */
export function stationLettering(
  f: Face,
  word: string,
  t: number,
  y: number,
  d: number,
  h: number,
  c: number
) {
  const { shapes, width } = stationWord(word)
  for (const p of shapes) {
    const [q, r, s, u] = p.map(([a, b]) => f.at(t + (a - width / 2) * h, y + (b - 0.5) * h, d))
    f.g.quad(q, r, s, u, c)
  }
}
