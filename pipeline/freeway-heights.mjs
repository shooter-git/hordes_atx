// Heights of the finished I-35 surfaces, for pipeline/freeway_check.py.
// Usage: node --import tsx pipeline/freeway-heights.mjs points.f32 out.f32
// In: x, z pairs. Out: ground and the topmost deck at each, NaN for none.
import { readFileSync, writeFileSync } from 'node:fs'
import { freewayFloor, freewayDecks, freewayKind } from '../src/freeway.ts'

const [, , from, to] = process.argv
const b = readFileSync(from)
const p = new Float32Array(b.buffer, b.byteOffset, b.length / 4)
const out = new Float32Array((p.length / 2) * 3)
for (let i = 0; i < p.length; i += 2) {
  const k = (i / 2) * 3
  out[k] = freewayFloor(p[i], p[i + 1]) ?? NaN
  out[k + 1] = freewayDecks(p[i], p[i + 1])[0]?.y ?? NaN
  out[k + 2] = freewayKind(p[i], p[i + 1]) ?? NaN
}
writeFileSync(to, Buffer.from(out.buffer))
