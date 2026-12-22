import type { BufferAttribute, TypedArray } from 'three'

// Some buffers are only ever a selection from arrays the game holds anyway:
// the triangles in view, a pattern laid out from positions. Keeping an array
// for each beside its copy on the graphics card doubles them. A lent buffer is
// written out when three.js asks for it, into one piece of memory they share.
let room = new ArrayBuffer(0)
let holder: BufferAttribute | undefined
let version = -1
let view: TypedArray
const lent = new WeakSet<BufferAttribute>()

export const isLent = (attribute: BufferAttribute) => lent.has(attribute)

/**
 * Drops the attribute's own array. Whoever changes what `fill` writes marks the
 * attribute with needsUpdate. The array read from it afterwards holds only until
 * another lent one is read, so nothing but an upload may use it.
 */
export function lend(attribute: BufferAttribute, fill: (into: TypedArray) => void) {
  const { length, BYTES_PER_ELEMENT: width } = attribute.array
  const Kind = attribute.array.constructor as new (room: ArrayBuffer, from: number, length: number) => TypedArray
  lent.add(attribute)
  Object.defineProperty(attribute, 'array', {
    configurable: true,
    enumerable: true,
    get() {
      if (holder !== attribute || version !== attribute.version) {
        if (room.byteLength < length * width) room = new ArrayBuffer(length * width)
        view = new Kind(room, 0, length)
        fill(view)
        holder = attribute
        version = attribute.version
      }
      return view
    },
  })
}
