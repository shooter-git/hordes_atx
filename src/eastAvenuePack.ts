import type { Point } from './world'

// Compact forms of the measured data beside the freeway. The writers are in
// pipeline/east_avenue.py.
const bytes = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

/** Lines in decimetres: a count and a start, then byte steps. -128 leads a long step. */
export function lines(text: string | undefined, left: number, top: number): Point[][] {
  if (!text) return []
  const v = new DataView(bytes(text).buffer),
    out: Point[][] = []
  for (let at = 0; at < v.byteLength; ) {
    const n = v.getUint16(at, true)
    let x = v.getInt16(at + 2, true),
      z = v.getInt16(at + 4, true)
    at += 6
    const row: Point[] = [[left + x / 10, top + z / 10]]
    for (let k = 1; k < n; k++) {
      if (v.getInt8(at) === -128) {
        x += v.getInt16(at + 1, true)
        z += v.getInt16(at + 3, true)
        at += 5
      } else {
        x += v.getInt8(at)
        z += v.getInt8(at + 1)
        at += 2
      }
      row.push([left + x / 10, top + z / 10])
    }
    out.push(row)
  }
  return out
}

/** Crowns as x, z, height and radius: five bytes each, sorted from the north. */
export function crowns(d: { x: number; z: number; data: string }) {
  const b = bytes(d.data),
    out: [number, number, number, number][] = []
  let z = 0
  for (let i = 0; i < b.length; i += 5) {
    z += b[i + 2]
    out.push([d.x + (b[i] + b[i + 1] * 256) / 10, d.z + z / 10, b[i + 3] / 5, b[i + 4] / 10])
  }
  return out
}

const symbols = 91
const digit = (s: string, i: number) => {
  const c = s.charCodeAt(i)
  return c > 92 ? c - 36 : c - 35
}
/**
 * Whole numbers on a raster of square cells. Each is stored as its miss from
 * the median of the left, upper and level guesses, two to a character; a miss
 * beyond four takes two characters more.
 */
export function raster(cells: number[], cols: number, n: number, text: string) {
  const out = new Map<number, Int8Array>()
  let at = 0,
    held = -1
  const next = () => {
    if (held >= 0) {
      const v = held - 4
      held = -1
      return v
    }
    const c = digit(text, at++)
    if (c < 81) {
      held = c % 9
      return Math.floor(c / 9) - 4
    }
    return digit(text, at++) * symbols + digit(text, at++) - 4096
  }
  for (const c of cells) {
    const own = new Int8Array(n * n),
      left = c % cols ? out.get(c - 1) : undefined,
      up = out.get(c - cols),
      corner = c % cols ? out.get(c - cols - 1) : undefined
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const l = i ? own[j * n + i - 1] : (left?.[j * n + n - 1] ?? 0),
          u = j ? own[j * n - n + i] : (up?.[n * n - n + i] ?? 0),
          d = i ? (j ? own[j * n - n + i - 1] : (up?.[n * n - n + i - 1] ?? 0)) : j ? (left?.[j * n - 1] ?? 0) : (corner?.[n * n - 1] ?? 0)
        own[j * n + i] = next() + Math.max(Math.min(l, u), Math.min(Math.max(l, u), l + u - d))
      }
    out.set(c, own)
  }
  return out
}
