import walnut from './data/atelier.json'
import enamel from './data/enamel.json'
import type { Batch } from './mesh'

// Load the evaluated Blender artwork once into the existing foreground batch.
// The serialized arrays use little-endian values on all platforms.
function decode(text: string) {
  const bytes = Uint8Array.from(atob(text), (c) => c.charCodeAt(0))
  return new DataView(bytes.buffer)
}

export function atelier(batch: Batch, compact = false) {
  const data = compact ? enamel : walnut
  const points = decode(data.vertices)
  const faces = decode(data.faces)
  const start = batch.pos.length / 3
  let offset = 0
  for (const [color, count] of data.colors) {
    for (let i = 0; i < count; i++, offset += 6) {
      const x = points.getInt16(offset, true) / 100000
      const y = points.getInt16(offset + 2, true) / 100000
      const z = points.getInt16(offset + 4, true) / 100000
      batch.vertex(x, y, z, color)
    }
  }
  for (let i = 0; i < faces.byteLength; i += 2) batch.idx.push(start + faces.getUint16(i, true))
}
