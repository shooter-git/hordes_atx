import packed from './data/westBlocksPaving.json'

// The sheets are 33,000 faces, so the file holds them as text: numbers in
// groups of five bits, lowest first, in the 64 characters from "0" (with "~"
// for the backslash). Corners are numbered in the order the faces use them.
type Pack = { kind: number; p: string; i: string }

function* numbers(text: string) {
  let value = 0,
    unit = 1
  for (let k = 0; k < text.length; k++) {
    const c = text[k] === '~' ? 44 : text.charCodeAt(k) - 48
    value += (c & 31) * unit
    unit *= 32
    if (c & 32) continue
    yield value
    value = 0
    unit = 1
  }
}

// Centimetre corners, each the step from the corner before, with the sign in
// the lowest bit. An index is its distance below the next unused corner.
export function unpackSheets(data: Record<string, Pack[]>) {
  return Object.fromEntries(
    Object.entries(data).map(([id, sheets]) => [
      id,
      sheets.map(({ kind, p, i }) => {
        const corners: number[] = [],
          faces: number[] = []
        for (const n of numbers(p))
          corners.push((n % 2 ? -(n + 1) / 2 : n / 2) + (corners[corners.length - 2] ?? 0))
        let next = 0
        for (const n of numbers(i)) {
          faces.push(next - n)
          if (!n) next++
        }
        return { kind, p: corners, i: faces, rim: [] as number[] }
      }),
    ])
  )
}

export const westBlocks = unpackSheets(packed)
