import assert from 'node:assert/strict'

/**
 * Draws twice on a canvas that only counts itself and keeps the words put on
 * it. A word bent round an arc goes down a letter at a time: those that follow
 * each other come back as one. Letters drawn as outlines come back as `paths`.
 */
export async function drawn(draw: () => void | Promise<void>) {
  let sheets = 0,
    apart = false
  const words: string[] = [],
    paths: string[] = []
  const pen = new Proxy({} as Record<string, unknown>, {
    get: (o, k) =>
      k in o
        ? o[k as string]
        : k === 'fillText'
          ? (t: string) => {
              if (t.length === 1 && apart) words.push(words.pop() + t)
              else words.push(t)
              apart = t.length === 1
            }
          : k === 'getImageData'
            ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255) })
            : () => ({ width: 50, actualBoundingBoxAscent: 70, actualBoundingBoxDescent: 0 }),
    set: (o, k, v) => {
      o[k as string] = v
      return true
    },
  })
  const page = { document: { createElement: () => (sheets++, { width: 0, height: 0, getContext: () => pen }) }, Path2D: class { constructor(d: string) { paths.push(d) } } }
  const was = Object.keys(page).map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)] as const)
  for (const [k, value] of Object.entries(page)) Object.defineProperty(globalThis, k, { configurable: true, value })
  try {
    await draw()
    await draw()
  } finally {
    for (const [k, d] of was)
      if (d) Object.defineProperty(globalThis, k, d)
      else delete (globalThis as Record<string, unknown>)[k]
  }
  return { sheets, words, paths }
}

/**
 * The game shows violence towards people in uniform, so the forces in it are
 * invented: no name, initials or motto of a real one is on a uniform or a car.
 */
export function nobodys(words: string[]) {
  const real =
    /austin|travis|capital|state of texas|texas highway|highway patrol|public safety|department|university of|system|ranger|\bUT\b|A\.?P\.?D|D\.?P\.?S|T\.?C\.?S\.?O|T\.?H\.?P|courtesy|keeping you|your family|community safe|protect|serve/i
  for (const line of words) assert.doesNotMatch(line, real)
}
