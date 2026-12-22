// The same sums as BufferGeometry's own computeVertexNormals and
// computeBoundingSphere, to the last bit, over plain arrays. The city makes
// millions of vertices as a run starts, and three.js reads each one through
// several calls and objects.
import * as T from 'three'

/** Area-weighted unit normals. Accumulates in 32-bit floats, as three.js does. */
export function normals(p: ArrayLike<number>, index: ArrayLike<number>) {
  const n = new Float32Array(p.length)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3,
      b = index[i + 1] * 3,
      c = index[i + 2] * 3
    const bx = p[b],
      by = p[b + 1],
      bz = p[b + 2]
    const x = p[c] - bx,
      y = p[c + 1] - by,
      z = p[c + 2] - bz
    const u = p[a] - bx,
      v = p[a + 1] - by,
      w = p[a + 2] - bz
    const nx = y * w - z * v,
      ny = z * u - x * w,
      nz = x * v - y * u
    // A triangle that names a vertex twice counts once, from the last write.
    if (a === b || b === c || a === c) {
      const list = [a, b, c],
        sums = list.map((k) => [n[k] + nx, n[k + 1] + ny, n[k + 2] + nz])
      list.forEach((k, j) => n.set(sums[j], k))
      continue
    }
    n[a] += nx
    n[a + 1] += ny
    n[a + 2] += nz
    n[b] += nx
    n[b + 1] += ny
    n[b + 2] += nz
    n[c] += nx
    n[c + 1] += ny
    n[c + 2] += nz
  }
  for (let i = 0; i < n.length; i += 3) {
    const x = n[i],
      y = n[i + 1],
      z = n[i + 2]
    const k = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    n[i] = x * k
    n[i + 1] = y * k
    n[i + 2] = z * k
  }
  return n
}

/** The bounding sphere around the middle of the bounding box. */
export function sphere(p: ArrayLike<number>) {
  let l = Infinity,
    t = Infinity,
    f = Infinity,
    r = -Infinity,
    b = -Infinity,
    k = -Infinity
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i],
      y = p[i + 1],
      z = p[i + 2]
    if (x < l) l = x
    if (x > r) r = x
    if (y < t) t = y
    if (y > b) b = y
    if (z < f) f = z
    if (z > k) k = z
  }
  if (l > r) return new T.Sphere(new T.Vector3(), 0)
  const x = (l + r) * 0.5,
    y = (t + b) * 0.5,
    z = (f + k) * 0.5
  let most = 0
  for (let i = 0; i < p.length; i += 3) {
    const u = x - p[i],
      v = y - p[i + 1],
      w = z - p[i + 2],
      d = u * u + v * v + w * w
    if (d > most) most = d
  }
  return new T.Sphere(new T.Vector3(x, y, z), Math.sqrt(most))
}

/** Normals and bounds for a finished, indexed geometry. */
export function finish(g: T.BufferGeometry) {
  const p = g.attributes.position.array
  g.setAttribute('normal', new T.BufferAttribute(normals(p, g.index!.array), 3))
  g.boundingSphere = sphere(p)
}
