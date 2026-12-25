import type { Point } from './world'
import type { Ground } from './lavacaDetails'
import { hash, type Batch, type V } from './mesh'
import { wall, type Face } from './frontage'
import { lettering } from './rioLetters'
import { edgeFace, equipment, facing, pane, skin, slope, tint, type Stage } from './uptownKit'
import { uptownPlates } from './uptownPlan'
import { beds, bed, body, cheek, court, dome, foot, fountain, front, hall, inner, overhang, parapets, place, plinth, end, poles, ramp, rampLevel, roof, top, west, back } from './lbjPlan'
import { rod } from './substation'
import type { Planting } from './trees'

// The LBJ Library, its plaza and the fountain on the lawn, from open
// photographs of 2022 and 2025: docs/lbj.md. src/lbjPlan.ts has the levels.
type Work = (g: Batch, ground: Ground, near: boolean, bare: Ground) => void
type File = (x: number, z: number, work: Work) => void

const stone = 0xd8cdb8,
  pale = 0xe6e1d5,
  slate = 0x2b3236,
  joint = 0x8f8674,
  granite = 0x55524f
/** A number from 0 to 1 for a name. Names that differ in one letter must not come out alike. */
const roll = (k: string) => {
  let h = hash(k)
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
  return ((h ^ (h >>> 15)) >>> 0) / 2 ** 32
}
const at = (d: number, t: number, y: number): V => {
  const [x, z] = place(d, t)
  return [x, y, z]
}
const face = (g: Batch, d: number, t: number, D: number, T: number) => wall(g, place(d, t), place(D, T), 0)
/** A level sheet, seen from above. */
const sheet = (g: Batch, d: number, t: number, D: number, T: number, y: number, c: number) => g.quad(at(d, t, y), at(D, t, y), at(D, T, y), at(d, T, y), c)
/** And one seen from below. */
const ceiling = (g: Batch, d: number, t: number, D: number, T: number, y: number, c: number) => g.quad(at(d, t, y), at(d, T, y), at(D, T, y), at(D, t, y), c, 1, 1, 0.8)

// Paler level stone would wear through to asphalt, as the city's old lane paint does.
const floor = 0xa9a599,
  square = [0x716c65, 0x69645e, 0x787269],
  pitch = 4.55,
  tile = 3
/** The squares of the plaza: pale joints a metre and a half wide, darker stone between. */
function paving(file: File) {
  const squares: [number, number][] = []
  for (let d = -10.25; d < hall; d += pitch)
    for (let t = -20.2 - pitch * 16; t < back - 1; t += pitch) {
      const plaza = t > inner + tile / 2 || (d < ramp[0] - 1.6 && t > front + tile / 2) || (d > plinth + 1.2 && t > end + 1)
      if (!plaza || (d > 63.4 && t > inner)) continue
      if (d > body[0][0] - 1 && d < body[1][0] + 1 && t > body[0][1] - 1 && t < body[1][1] + 1) continue
      if (beds.some(([a, b]) => d > a - 1 && d < a + bed + 1 && t > b - 1 && t < b + bed + 1)) continue
      squares.push([d, t])
    }
  // Sixteen metres to a piece, so that every cell draws its own.
  const base = (d: number, t: number, D: number, T: number) => {
    const n = Math.ceil((D - d) / 16),
      m = Math.ceil((T - t) / 16)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < m; j++) {
        const [a, b, A, B] = [d + ((D - d) * i) / n, t + ((T - t) * j) / m, d + ((D - d) * (i + 1)) / n, t + ((T - t) * (j + 1)) / m]
        file(...place((a + A) / 2, (b + B) / 2), (g) => sheet(g, a, b, A, B, top + 0.012, floor))
      }
  }
  base(west, inner, hall, back)
  base(west, front, ramp[0], inner)
  base(plinth, end, hall, inner)
  for (const [d, t] of squares)
    file(...place(d, t), (g, _, near) => {
      const tone = square[hash(`${d.toFixed(1)}/${t.toFixed(1)}`) % 3],
        y = top + (near ? 0.02 : 0.06),
        w = tile / 2
      sheet(g, d - w, t - w, d + w, t + w, y, tone)
    })
}

/** Travertine in courses, its lower edge in the ground. */
function courses(g: Batch, f: Face, low: number, high: number, near: boolean) {
  const n = near ? Math.max(1, Math.round((high - low) / 1.9)) : 1
  for (let i = 0; i < n; i++) {
    const [y, Y] = [low + ((high - low) * i) / n, low + ((high - low) * (i + 1)) / n]
    skin(f, 'stone', tint(stone, 0.88 + 0.12 * roll(`${i}/${f.length.toFixed(2)}`)), 0, f.length, y, Y - (near ? 0.03 : 0))
    if (near) skin(f, 'plain', joint, 0, f.length, Y - 0.03, Y)
  }
}
/** A wall of the terrace, with the long bench of stone that is its parapet. */
function parapet(file: File, { a, b, h }: (typeof parapets)[number]) {
  const run = Math.hypot(b[0] - a[0], b[1] - a[1]),
    n = Math.ceil(run / 12)
  for (let i = 0; i < n; i++) {
    const p = [i / n, (i + 1) / n].map((k): Point => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]),
      across = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]),
      w = 0.25
    file(...place((p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2), (g, _, near, bare) => {
      const low = (d: number, t: number) => Math.min(top, bare(...place(d, t))) - 0.5
      const sides = across
        ? [
            [p[0][0], p[0][1] - w, p[1][0], p[0][1] - w],
            [p[1][0], p[0][1] + w, p[0][0], p[0][1] + w],
          ]
        : [
            [p[0][0] + w, Math.min(p[0][1], p[1][1]), p[0][0] + w, Math.max(p[0][1], p[1][1])],
            [p[0][0] - w, Math.max(p[0][1], p[1][1]), p[0][0] - w, Math.min(p[0][1], p[1][1])],
          ]
      const deck = h - 0.85,
        ground = Math.min(...sides.map(([d, t, D, T]) => Math.min(low(d, t), low(D, T))), deck - 0.3)
      for (const [d, t, D, T] of sides) {
        const f = face(g, d, t, D, T)
        courses(g, f, ground, deck + (near ? 0.36 : 0.85), near)
        if (near) skin(f, 'stone', tint(stone, 1.04), 0, f.length, deck + 0.53, deck + 0.85)
        // Short blocks carry the rail, with daylight between them.
        if (near) for (let k = 0.6; k < f.length; k += 1.52) skin(f, 'plain', tint(stone, 0.8), k - 0.2, Math.min(f.length, k + 0.2), deck + 0.36, deck + 0.53)
      }
      const [d, t, D, T] = across ? [Math.min(p[0][0], p[1][0]), p[0][1] - w, Math.max(p[0][0], p[1][0]), p[0][1] + w] : [p[0][0] - w, Math.min(p[0][1], p[1][1]), p[0][0] + w, Math.max(p[0][1], p[1][1])]
      if (near) {
        sheet(g, d, t, D, T, deck + 0.85, tint(stone, 1.08))
        ceiling(g, d, t, D, T, deck + 0.53, tint(stone, 0.6))
        sheet(g, d, t, D, T, deck + 0.36, tint(stone, 0.75))
      }
    })
  }
}

function descent(file: File) {
  const n = 10
  for (let i = 0; i < n; i++) {
    const [d, D] = [i, i + 1].map((k) => ramp[0] + ((ramp[1] - ramp[0]) * k) / n),
      [y, Y] = [rampLevel(d) + 0.015, rampLevel(D) + 0.015]
    file(...place((d + D) / 2, (front + inner) / 2), (g, _, near) => {
      g.quad(at(d, front, y), at(D, front, Y), at(D, inner, Y), at(d, inner, y), i % 2 ? 0xa5a094 : floor)
      if (near) g.quad(at(D - 0.05, front, Y + 0.012), at(D, front, Y + 0.004), at(D, inner, Y + 0.004), at(D - 0.05, inner, Y + 0.012), joint)
    })
  }
  // The lower court, with the doors of the auditorium under the plaza.
  file(...place(49, -30), (g, ground, near) => {
    const m = near ? 9 : 1,
      { d, D, t, T } = court,
      y = (a: number, b: number) => ground(...place(a, b)) + 0.07
    for (let i = 0; i < m; i++)
      for (let j = 0; j < m; j++) {
        const [a, A, b, B] = [d + ((D - d) * i) / m, d + ((D - d) * (i + 1)) / m, t + ((T - t) * j) / m, t + ((T - t) * (j + 1)) / m]
        g.quad(at(a, b, y(a, b)), at(A, b, y(A, b)), at(A, B, y(A, B)), at(a, B, y(a, B)), (i + j) % 2 ? 0xa39279 : 0xa8977d)
      }
    const f = face(g, 41, inner - 0.27, 57, inner - 0.27)
    skin(f, 'plain', slate, 0, f.length, foot - 0.2, foot + 3)
    if (near) for (let k = 0; k <= 8; k++) f.box(0x6d6a63, (f.length * k) / 8, foot + 1.45, 0.05, 0.09, 3.1, 0.12)
    skin(f, 'stone', tint(stone, 0.95), -0.4, f.length + 0.4, foot + 3, foot + 3.5, 0.2)
  })
}

/** Beds of shrubs between low kerbs of dark granite. */
function bedsOf(file: File) {
  for (const [d, t] of beds)
    file(...place(d + bed / 2, t + bed / 2), (g) => {
      const ring: [number, number, number, number][] = [
        [d, t, d + bed, t],
        [d + bed, t, d + bed, t + bed],
        [d + bed, t + bed, d, t + bed],
        [d, t + bed, d, t],
      ]
      for (const q of ring) skin(face(g, ...q), 'plain', granite, 0, bed, top, top + 0.46)
      sheet(g, d, t, d + bed, t + bed, top + 0.46, 0x6a6764)
      sheet(g, d + 0.4, t + 0.4, d + bed - 0.4, t + bed - 0.4, top + 0.48, 0x6b5a3e)
    })
}
/** The shrubs of one cell of 240 metres. */
export function lbjPlanting(x: number, z: number, planting: Planting) {
  const cell = (n: number) => Math.floor(n / 240)
  for (const [d, t] of beds)
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++) {
        const id = `${d}/${t}/${i}/${j}`
        if (roll(id) < 0.22) continue
        const [a, b] = place(d + 1.2 + i * 1.62 + roll(id + 'd'), t + 1.2 + j * 1.62 + roll(id + 't')),
          r = 0.5 + 0.5 * roll(id + 'r')
        if (cell(a) === cell(x) && cell(b) === cell(z)) planting.shrub([a, top + 0.42, b], r, r * (roll(id + 'h') < 0.1 ? 2.6 : 0.9 + 0.7 * roll(id + 'k')))
      }
}

/** The flags of the country and the state on two tall dark poles. */
function flags(file: File) {
  poles.forEach(([d, t], i) =>
    file(...place(d, t), (g, _, near) => {
      const high = 22
      rod(g, slate, at(d, t, top), at(d, t, top + high), near ? 0.2 : 0.3)
      if (near) g.cyl(granite, ...at(d, t, top + 0.12), 0.45, 0.24)
      const long = 3.6,
        drop = 2.4,
        n = near ? 8 : 2
      const cloth = (k: number, h: number): V => {
        const s = (k * long) / n
        return at(d + 0.12 + s * 0.94, t + 0.28 * Math.sin(k * (8 / n) * 0.9 + i) * (s / long) + s * 0.2, top + high - 0.35 - drop * h - s * 0.12)
      }
      const piece = (k: number, K: number, h: number, H: number, c: number) => {
        for (let j = k; j < K; j++) {
          const q = [cloth(j, H), cloth(j + 1, H), cloth(j + 1, h), cloth(j, h)] as const
          const [s, t] = [j, j + 1].map((k) => 13000 + (k / n) * 1.9)
          g.quad(...q, c)
          g.uv.splice(-8, 8, s, i, t, i, t, i, s, i)
          g.quad(q[1], q[0], q[3], q[2], tint(c, 0.86))
          g.uv.splice(-8, 8, t, i, s, i, s, i, t, i)
        }
      }
      const third = Math.round(n * 0.38)
      if (i) {
        piece(0, third, 0, 1, 0x1f3566)
        piece(third, n, 0, 0.5, 0xe9e6df)
        piece(third, n, 0.5, 1, 0xa82832)
      } else {
        const m = near ? 13 : 3
        for (let k = 0; k < m; k++) piece(k / m < 0.53 ? third : 0, n, k / m, (k + 1) / m, k % 2 ? 0xe9e6df : 0xa82832)
        piece(0, third, 0, near ? 7 / 13 : 0.6, 0x26365f)
      }
    })
  )
}

/** A round basin filled to the brim, spilling into a dark trough, and one tall jet. */
function basin(file: File) {
  const { x, z, r, rim, jet } = fountain
  file(x, z, (g, _, near, bare) => {
    const n = near ? 64 : 16
    const spot = (i: number, R: number, y?: number): V => {
      const a = (i * 2 * Math.PI) / n,
        [u, v] = [x + R * Math.cos(a), z + R * Math.sin(a)]
      return [u, y ?? bare(u, v) + 0.05, v]
    }
    const ring = (R: number, S: number, y: number, Y: number, c: number) => {
      for (let i = 0; i < n; i++) g.quad(spot(i, S, Y), spot(i, R, y), spot(i + 1, R, y), spot(i + 1, S, Y), c)
    }
    for (let i = 0; i < n; i++) {
      const [a, b] = [spot(i, r), spot(i + 1, r)],
        brown = [0x57422f, 0x5d4732, 0x523e2d][hash(`basin/${i}`) % 3]
      // Water runs down the polished wall and lightens it here and there.
      g.quad([b[0], b[1] - 0.4, b[2]], [a[0], a[1] - 0.4, a[2]], spot(i, r, rim - 0.12), spot(i + 1, r, rim - 0.12), brown)
      g.quad(spot(i + 1, r, rim - 0.12), spot(i, r, rim - 0.12), spot(i, r - 0.04, rim), spot(i + 1, r - 0.04, rim), 0x8b6c4b)
      if (!near) continue
      // The trough round its foot, and its dark kerb.
      g.quad(spot(i, r + 0.9), spot(i, r), spot(i + 1, r), spot(i + 1, r + 0.9), 0x24302f)
      const lift = (p: V): V => [p[0], p[1] + 0.07, p[2]]
      g.quad(lift(spot(i, r + 1.25)), lift(spot(i, r + 0.9)), lift(spot(i + 1, r + 0.9)), lift(spot(i + 1, r + 1.25)), 0x2e2f31)
    }
    // The water, lighter where the jet falls back.
    if (near) {
      ring(r - 0.04, 8.6, rim, rim, 0x7fae97)
      ring(8.6, 6.6, rim, rim, 0x77a68f)
      ring(6.6, 3.4, rim, rim, 0x86b49e)
      ring(3.4, 1.5, rim, rim, 0x97bfad)
      ring(1.5, 0, rim, rim, 0xa9c8bb)
    } else ring(r - 0.04, 0, rim, rim, 0x81ae98)
    // The jet: a slim core and streaks of spray, close in the middle, loose above.
    const streak = (a: number, R: number, y: number, Y: number, w: number, c: number, out = 0) => {
      const [u, v] = [x + R * Math.cos(a), z + R * Math.sin(a)],
        [U, W] = [x + (R + out) * Math.cos(a), z + (R + out) * Math.sin(a)]
      for (let k = 0; k < 3; k++) {
        const [p, q] = [k, k + 1].map((j) => [Math.cos((j * 2 * Math.PI) / 3) * w, Math.sin((j * 2 * Math.PI) / 3) * w])
        g.quad([u + q[0], y, v + q[1]], [u + p[0], y, v + p[1]], [U + p[0] * 0.35, Y, W + p[1] * 0.35], [U + q[0] * 0.35, Y, W + q[1] * 0.35], c)
      }
    }
    // The column in the middle, ragged at its edge, then the spray that falls
    // round it: dense and close above, thin and wide below.
    const m = near ? 12 : 5,
      rows = near ? 18 : 4,
      core = (i: number, j: number): V => {
        const h = i / rows,
          a = (j * 2 * Math.PI) / m + i * 0.35,
          R = i === rows ? 0.03 : (0.24 + 0.85 * Math.sin(Math.PI * h ** 0.8)) * (0.6 + 0.75 * roll(`core/${i}/${j % m}`))
        return [x + R * Math.cos(a), rim + jet * (h - (i === rows ? 0 : 0.03 * roll(`rag/${i}/${j % m}`) * Math.min(1, i))), z + R * Math.sin(a)]
      }
    for (let i = 0; i < rows; i++)
      for (let j = 0; j < m; j++) g.quad(core(i, j + 1), core(i, j), core(i + 1, j), core(i + 1, j + 1), [0xf4f8f8, 0xe6eeef, 0xdbe6e8][hash(`${i}|${j}`) % 3])
    for (let k = 0; k < (near ? 900 : 12); k++) {
      const id = `spray/${k}`,
        h = roll(id) ** 0.9,
        wide = 0.35 + 3 * (1 - h) ** 0.6,
        out = roll(id + 'r') ** 0.75,
        R = wide * out,
        y = rim + 0.1 + jet * h * (1 - 0.12 * out * out),
        l = 0.25 + 1.2 * roll(id + 'l') * (1 - 0.5 * out)
      streak(roll(id + 'a') * 6.283, R, Math.max(rim, y - l), y, ((near ? 0.05 : 0.34) + 0.07 * roll(id + 's')) * (1.25 - 0.6 * out), [0xf6fafa, 0xe4eeee, 0xd4e2e3][k % 3], -0.1)
    }
  })
}

/** The kerb where the terrace meets the land, at its two open ends. */
function kerbs(file: File) {
  for (const [d, t, D, T] of [
    [hall, back, 47, back],
    [plinth, end, hall, end],
  ])
    file(...place((d + D) / 2, (t + T) / 2), (g) => {
      const f = face(g, d, t, D, T)
      skin(f, 'stone', tint(stone, 0.9), 0, f.length, top - 1.2, top + 0.012)
    })
}

export function lbjWorks(file: File) {
  kerbs(file)
  paving(file)
  for (const p of parapets) parapet(file, p)
  descent(file)
  bedsOf(file)
  flags(file)
  basin(file)
}

/**
 * The library: two long walls of travertine that swell towards the ground,
 * plain end walls set back between them over a low glazed entrance, and one
 * storey that overhangs all round on tapered beams.
 */
export function library({ g, near }: Stage) {
  const [[d0, t0], [d1, t1]] = body,
    [D, T] = [37.63, 62.66],
    high = roof,
    crown = 70.3
  // Offset of the long walls at each level.
  const swell: Point[] = [
    [top - 0.6, 0.62],
    [top + 3, 0.44],
    [top + 7, 0.24],
    [top + 12, 0.08],
    [top + 16, 0],
    [crown, 0],
  ]
  const thick = cheek
  for (const s of [-1, 1]) {
    const f = s > 0 ? face(g, d1, t0, d1, t1) : face(g, d0, t1, d0, t0),
      n = near ? 6 : 1
    for (let i = 1; i < swell.length; i++) {
      const [y, a] = swell[i - 1],
        [Y, b] = swell[i]
      for (let k = 0; k < n; k++) {
        const [u, U] = [(f.length * k) / n, (f.length * (k + 1)) / n]
        g.quad(f.at(u, y, a), f.at(U, y, a), f.at(U, Y, b), f.at(u, Y, b), tint(stone, 0.94 + 0.08 * roll(`${s}/${i}/${k}`)))
        g.uv.splice(-8, 8, 3000 + u / 1.21, y / 0.57, 3000 + U / 1.21, y / 0.57, 3000 + U / 1.21, Y / 0.57, 3000 + u / 1.21, Y / 0.57)
      }
      if (near) skin(f, 'plain', joint, 0, f.length, Y - 0.04, Y, b + 0.012)
      // Both ends of the wall, and its inner cheek beside the set-back front.
      const wide = (o: number) => (s > 0 ? [d1 - thick, d1 + o] : [d0 - o, d0 + thick])
      const [p, q] = [wide(a), wide(b)]
      g.quad(at(p[0], t0, y), at(p[1], t0, y), at(q[1], t0, Y), at(q[0], t0, Y), tint(stone, 0.97))
      g.quad(at(p[1], t1, y), at(p[0], t1, y), at(q[0], t1, Y), at(q[1], t1, Y), tint(stone, 0.9))
      const e = s > 0 ? d1 - thick : d0 + thick
      for (const [t, U] of [
        [t0, t0 + 3],
        [t1 - 3, t1],
      ])
        if (s > 0) g.quad(at(e, U, y), at(e, t, y), at(e, t, Y), at(e, U, Y), tint(stone, 0.86))
        else g.quad(at(e, t, y), at(e, U, y), at(e, U, Y), at(e, t, Y), tint(stone, 0.86))
    }
    if (near && s > 0) {
      lettering(f, 'THE LYNDON BAINES JOHNSON', 6.6, top + 3.35, 0.52, 0.36, 0x3d3932, undefined, 0.52)
      lettering(f, 'LIBRARY AND MUSEUM', 6.6, top + 2.8, 0.55, 0.36, 0x3d3932, undefined, 0.52)
    }
    // Dark glass between the wall and the storey above.
    skin(f, 'plain', slate, 0, f.length, crown, overhang + 2, -0.3)
  }
  for (const f of [face(g, d0 + thick, t0 + 3, d1 - thick, t0 + 3), face(g, d1 - thick, t1 - 3, d0 + thick, t1 - 3)]) {
    const L = f.length,
      ledge = [top + 2.9, top + 3.75, top + 4.05, top + 4.75]
    pane(f, 0x20282b, 0, L, top - 0.3, ledge[0], -2.6, 9, 0, 4600)
    ceilingOf(f, 0, L, ledge[0], -2.6, 1.2)
    for (const t of [0, L]) g.quad(f.at(t, top - 0.3, t ? 0 : -2.6), f.at(t, top - 0.3, t ? -2.6 : 0), f.at(t, ledge[0], t ? -2.6 : 0), f.at(t, ledge[0], t ? 0 : -2.6), tint(stone, 0.7))
    // The balcony over the doors: two bands of stone with blocks between.
    skin(f, 'stone', tint(stone, 1.02), 0, L, ledge[0], ledge[1], 1.2)
    skin(f, 'plain', 0x4b463d, 0, L, ledge[1], ledge[2], 1.0)
    if (near) for (let t = 1; t < L; t += 2.3) skin(f, 'plain', tint(stone, 0.85), t - 0.25, t + 0.25, ledge[1], ledge[2], 1.12)
    skin(f, 'stone', tint(stone, 1.04), 0, L, ledge[2], ledge[3], 1.2)
    g.quad(f.at(0, ledge[3], 1.2), f.at(L, ledge[3], 1.2), f.at(L, ledge[3], 0), f.at(0, ledge[3], 0), stone)
    pane(f, 0x2d3639, 0, L, ledge[3], top + 6.7, -0.25, 13, 0, 4600)
    const rows = near ? 5 : 1
    for (let k = 0; k < rows; k++) {
      const [y, Y] = [top + 6.7 + ((crown - top - 6.7) * k) / rows, top + 6.7 + ((crown - top - 6.7) * (k + 1)) / rows]
      skin(f, 'stone', tint(stone, 0.92 + 0.08 * roll(`end/${k}`)), 0, L, y, Y - (near ? 0.04 : 0))
      if (near) skin(f, 'plain', joint, 0, L, Y - 0.04, Y)
    }
    skin(f, 'plain', slate, 0, L, crown, overhang + 2, -0.3)
  }
  // The top storey. Its long sides are blank down to the beams; the ends are
  // open, a dark gallery behind a parapet over one white beam.
  const soffit = overhang + 1.9
  ceiling(g, 0, 0, D, T, soffit, 0xb9b3a3)
  for (const f of [face(g, D, 0, D, T), face(g, 0, T, 0, 0)]) {
    skin(f, 'stone', stone, 0, T, soffit, high)
    if (!near) {
      skin(f, 'plain', 0xa9a394, 0, T, overhang + 0.4, soffit, -1)
      continue
    }
    for (let k = 0; k < 14; k++)
      for (const o of [-0.32, 0.32]) {
        const t = 1.75 + (k * (T - 3.5)) / 13 + o,
          w = 0.13,
          deep = 3.3,
          [y, Y] = [overhang + 0.15, overhang]
        g.quad(f.at(t - w, y, -0.04), f.at(t + w, y, -0.04), f.at(t + w, soffit, -0.04), f.at(t - w, soffit, -0.04), pale)
        g.quad(f.at(t + w, y, -0.04), f.at(t + w, Y, -deep), f.at(t + w, soffit, -deep), f.at(t + w, soffit, -0.04), tint(pale, 0.86))
        g.quad(f.at(t - w, Y, -deep), f.at(t - w, y, -0.04), f.at(t - w, soffit, -0.04), f.at(t - w, soffit, -deep), tint(pale, 0.8))
        g.quad(f.at(t - w, Y, -deep), f.at(t + w, Y, -deep), f.at(t + w, y, -0.04), f.at(t - w, y, -0.04), tint(pale, 0.7))
      }
  }
  for (const f of [face(g, 0, 0, D, 0), face(g, D, T, 0, T)]) {
    const rail = high - 2.75,
      lintel = high - 1.35,
      deep = 2.4
    skin(f, 'plain', pale, 0, D, overhang, soffit)
    g.quad(f.at(0, overhang, -0.5), f.at(D, overhang, -0.5), f.at(D, overhang, 0), f.at(0, overhang, 0), tint(pale, 0.7))
    g.quad(f.at(D, overhang, -0.5), f.at(0, overhang, -0.5), f.at(0, soffit, -0.5), f.at(D, soffit, -0.5), tint(pale, 0.75))
    skin(f, 'stone', stone, 0, D, soffit, rail)
    if (near) for (let t = 0.7; t < D - 1; t += 2.05) skin(f, 'plain', 0x3f3b34, t, t + 1.7, soffit + 0.55, soffit + 0.72, 0.012)
    skin(f, 'stone', stone, 0, D, lintel, high)
    for (const [a, b] of [
      [0, 0.45],
      [D - 0.45, D],
    ])
      skin(f, 'stone', stone, a, b, rail, lintel)
    pane(f, 0x243033, 0.45, D - 0.45, rail, lintel, -deep, 14, 0, 4600)
    g.quad(f.at(0.45, rail, 0), f.at(D - 0.45, rail, 0), f.at(D - 0.45, rail, -deep), f.at(0.45, rail, -deep), stone)
    ceilingOf(f, 0.45, D - 0.45, lintel, -deep, 0)
    g.quad(f.at(0.45, rail, 0), f.at(0.45, rail, -deep), f.at(0.45, lintel, -deep), f.at(0.45, lintel, 0), tint(stone, 0.8))
    g.quad(f.at(D - 0.45, rail, -deep), f.at(D - 0.45, rail, 0), f.at(D - 0.45, lintel, 0), f.at(D - 0.45, lintel, -deep), tint(stone, 0.8))
    // Ribs under the ends, from the beam to the wall.
    if (near)
      for (let t = 2; t < D; t += 2.4)
        for (const s of [-1, 1]) {
          const q = [f.at(t + s * 0.08, overhang + 0.7, -0.5), f.at(t + s * 0.08, overhang + 0.7, -6.4), f.at(t + s * 0.08, soffit, -6.4), f.at(t + s * 0.08, soffit, -0.5)] as const
          if (s > 0) g.quad(...q, tint(pale, 0.82))
          else g.quad(q[1], q[0], q[3], q[2], tint(pale, 0.76))
        }
  }
  g.cap([place(0, 0), place(D, 0), place(D, T), place(0, T)].reverse(), high, 0xd9d6cc)
  // On the white roof the low dome over the great hall, and grilles round the plant behind it.
  const white = 0xe2e0d8,
    { d: u, t: v, r } = dome,
    n = near ? 32 : 16
  const ring = (R: number, y: number, i: number) => at(u + R * Math.cos((i * 2 * Math.PI) / n), v + R * Math.sin((i * 2 * Math.PI) / n), high + y)
  sheet(g, u - 9.5, v - 9.5, u + 9.5, v + 9.5, high + 0.03, 0xcfccc2)
  const profile: Point[] = [
    [r, 0],
    [r, 0.4],
    [r * 0.72, 0.8],
    [r * 0.38, 1.05],
    [0, 1.12],
  ]
  for (let k = 1; k < profile.length; k++)
    for (let i = 0; i < n; i++) {
      const [[R, y], [S, Y]] = [profile[k - 1], profile[k]]
      g.quad(ring(R, y, i + 1), ring(R, y, i), ring(S, Y, i), ring(S, Y, i + 1), k > 1 ? white : tint(white, 0.88))
    }
  for (const [a, b, A, B] of [
    [11, 30, 12.4, 43.4],
    [24.8, 30, 26.2, 43.4],
    [12.4, 43.4, 24.8, 44.8],
  ])
    sheet(g, a, b, A, B, high + 0.03, 0x34322e)
}
const ceilingOf = (f: Face, t: number, T: number, y: number, d: number, D: number) => f.g.quad(f.at(t, y, d), f.at(T, y, d), f.at(T, y, D), f.at(t, y, D), tint(stone, 0.55))

/**
 * Sid Richardson Hall beside it: two rows of deep square bays in pale concrete
 * over a glazed ground floor behind round columns.
 */
export function richardson(s: Stage) {
  const { g, near } = s,
    [[ring, , low], upper] = uptownPlates(s.b),
    p = facing(ring ?? s.b.p),
    concrete = 0xcdc7ba,
    // From the roof down: parapet, bays, spandrel, bays, band, ground floor.
    [a, b, c, d, e] = [1.6, 4, 4.7, 7.2, 8.65].map((h) => low - h)
  p.forEach((_, i) => {
    const f = edgeFace(g, p, i),
      L = f.length
    if (L < 0.2) return
    const [lo] = slope(s, f)
    if (L < 9) return skin(f, 'concrete', concrete, 0, L, lo - 0.5, low)
    skin(f, 'concrete', concrete, 0, L, a, low)
    skin(f, 'concrete', concrete, 0, L, c, b)
    skin(f, 'concrete', tint(concrete, 1.03), 0, L, e, d)
    const n = Math.max(1, Math.round((L - 0.9) / 2.75)),
      w = (L - 0.9) / n,
      deep = 1.1
    for (const [y, Y, key] of [
      [b, a, 5100],
      [d, c, 5200],
    ]) {
      pane(f, 0x2b3a42, 0.45, L - 0.45, y, Y, -deep, n, 0, key + i)
      if (!near) {
        // From afar the fins are lines before the glass.
        for (let k = 0; k <= n; k += 2) skin(f, 'plain', concrete, k * w + 0.1, k * w + 0.8, y, Y, -0.2)
        continue
      }
      g.quad(f.at(0, y, 0), f.at(L, y, 0), f.at(L, y, -deep), f.at(0, y, -deep), tint(concrete, 0.95))
      g.quad(f.at(0, Y, -deep), f.at(L, Y, -deep), f.at(L, Y, 0), f.at(0, Y, 0), 0x9c9682)
      for (let k = 0; k <= n; k++) {
        const [t, T] = [k * w + 0.2, k * w + 0.7]
        skin(f, 'concrete', concrete, t, T, y, Y)
        g.quad(f.at(T, y, 0), f.at(T, y, -deep), f.at(T, Y, -deep), f.at(T, Y, 0), tint(concrete, 0.84))
        g.quad(f.at(t, y, -deep), f.at(t, y, 0), f.at(t, Y, 0), f.at(t, Y, -deep), tint(concrete, 0.8))
      }
    }
    // The school's name on the band, towards the library.
    if (near && L > 60 && f.at(0, 0, 1)[0] < f.at(0, 0, 0)[0]) {
      lettering(f, 'LYNDON B. JOHNSON', L * 0.5, (d + e) / 2 + 0.24, 0.04, 0.3, 0x46423a, undefined, 0.52)
      lettering(f, 'SCHOOL OF PUBLIC AFFAIRS', L * 0.5, (d + e) / 2 - 0.24, 0.04, 0.3, 0x46423a, undefined, 0.52)
    }
    pane(f, 0x232d31, 0, L, lo - 0.3, e, -1.2, Math.max(1, Math.round(L / 1.9)), 0, 5300 + i)
    ceilingOf(f, 0, L, e, -1.2, 0)
    if (near) for (let k = 0; k <= n; k += 3) g.cyl(tint(concrete, 1.04), ...f.at(k * w + 0.45, (lo - 0.3 + e) / 2, -0.4), 0.33, e - lo + 0.3)
  })
  // Dark gravel, as the aerial shows it.
  g.cap(p, low, 0x6b645a)
  if (upper) {
    const q = facing(upper[0])
    q.forEach((_, i) => {
      const f = edgeFace(g, q, i)
      if (f.length > 0.2) skin(f, 'concrete', tint(concrete, 0.96), 0, f.length, low, upper[2])
    })
    g.cap(q, upper[2], 0x6f685e)
  }
  if (near) equipment(s, p, low, 0.4)
}
