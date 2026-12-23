import * as T from 'three'
import { free } from './free'

/**
 * Makes one of the vertices of a batch that are the same in everything, down to
 * the bit: its place, its normal, its colour and its pattern. The strips of a
 * street are laid piece by piece, and a third of their vertices repeat a
 * neighbour's. The triangles, their order and what they look like stay as they
 * were. Works a turn at a time; nobody may read the batch until it's done.
 */
export function* weld(g: T.BufferGeometry): Generator<void, void> {
  const attributes = Object.entries(g.attributes) as [string, T.BufferAttribute][],
    { index } = g
  if (!index) return
  const count = attributes[0][1].count
  // Each vertex as whole numbers, whatever they stand for.
  const rows = attributes.map(([, { array, itemSize }]) => {
    const bytes = itemSize * array.BYTES_PER_ELEMENT
    const Word = bytes % 4 ? (bytes % 2 ? Uint8Array : Uint16Array) : Uint32Array
    return { words: new Word(array.buffer as ArrayBuffer, array.byteOffset, array.byteLength / Word.BYTES_PER_ELEMENT), n: bytes / Word.BYTES_PER_ELEMENT }
  })
  const size = 2 ** Math.ceil(Math.log2(count * 2 + 1)),
    // The first vertex kept at each place in the table, plus one.
    table = new Uint32Array(size),
    // Which vertices stay, and where each one went.
    kept = new Uint32Array(count),
    to = new Uint32Array(count)
  let n = 0
  for (let i = 0; i < count; i++) {
    if (i % 20000 === 19999) yield
    let h = 0
    for (const { words, n: k } of rows)
      for (let j = i * k, end = j + k; j < end; j++) {
        h = Math.imul(h ^ words[j], 0x9e3779b1)
        h ^= h >>> 15
      }
    let at = h & (size - 1)
    for (; table[at]; at = (at + 1) & (size - 1)) if (same(rows, kept[table[at] - 1], i)) break
    if (!table[at]) {
      kept[n] = i
      table[at] = ++n
    }
    to[i] = table[at] - 1
  }
  if (n < count) {
    yield
    for (const [name, attribute] of attributes) {
      const { array, itemSize, normalized } = attribute
      const own = new (array.constructor as new (length: number) => T.TypedArray)(n * itemSize)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < itemSize; j++) own[i * itemSize + j] = array[kept[i] * itemSize + j]
      g.setAttribute(name, new T.BufferAttribute(own, itemSize, normalized))
      free(array)
    }
    const { array } = index
    const own = n < 65536 ? new Uint16Array(array.length) : new Uint32Array(array.length)
    for (let i = 0; i < array.length; i++) own[i] = to[array[i]]
    g.setIndex(new T.BufferAttribute(own, 1))
    free(array)
  }
  free(table, kept, to)
}
type Row = { words: Uint32Array | Uint16Array | Uint8Array; n: number }
function same(rows: Row[], a: number, b: number) {
  for (const { words, n } of rows) for (let j = 0; j < n; j++) if (words[a * n + j] !== words[b * n + j]) return false
  return true
}
