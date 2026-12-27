// Reduces a cast, keeping what the light shows. pack.mjs uses it.
import { existsSync, readFileSync } from 'node:fs'
import { MeshoptSimplifier } from 'meshoptimizer'
await MeshoptSimplifier.ready
MeshoptSimplifier.useExperimentalFeatures = true
const read = (f, Type) => {
  const b = readFileSync(f)
  return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))
}
/** One cast with about this many triangles: its folds, edges and features stay longest. */
export function thin(path, want) {
  const pos = read(path + '.v', Float32Array), nor = read(path + '.n', Float32Array), ao = read(path + '.ao', Float32Array), idx = read(path + '.t', Uint32Array)
  const n = ao.length, a = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    a.set(nor.subarray(i * 3, i * 3 + 3), i * 4)
    a[i * 4 + 3] = ao[i]
  }
  // Faces and hands count as larger than they are, so more of them is left.
  const big = Float32Array.from(pos)
  for (const [x, y, z, r, k] of existsSync(path + '.foci') ? JSON.parse(readFileSync(path + '.foci', 'utf8')) : [])
    for (let i = 0; i < n * 3; i += 3) {
      const d = [pos[i] - x, pos[i + 1] - y, pos[i + 2] - z], far = Math.hypot(...d) || 1, push = (k - 1) * Math.min(far, r) / far
      for (let q = 0; q < 3; q++) big[i + q] += d[q] * push
    }
  const list = MeshoptSimplifier.simplifyWithAttributes(idx, big, 3, a, 4, [0.3, 0.3, 0.3, 0.12], null, want * 3, 1, ['Prune'])[0]
  const place = new Map(), order = [], t = new Uint32Array(list.length)
  list.forEach((i, k) => {
    if (!place.has(i)) place.set(i, order.push(i) - 1)
    t[k] = place.get(i)
  })
  return {
    v: Float32Array.from(order.flatMap((i) => [...pos.subarray(i * 3, i * 3 + 3)])),
    n: Float32Array.from(order.flatMap((i) => [...nor.subarray(i * 3, i * 3 + 3)])),
    ao: Float32Array.from(order, (i) => ao[i]),
    t,
  }
}
