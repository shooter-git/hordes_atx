import * as T from 'three'
import type { V } from './mesh'
import { rim } from './rtin'

/** Added to a vertex's second pattern coordinate, marks the park's ground for the shader. */
export const parkMark = 1024
/** The same for bare limestone, however level it lies. */
export const rockMark = 2048

/** A sheet of ground with walls down from its open edges to hide the seams. */
export function sheet(
  at: ArrayLike<number>,
  index: number[],
  place: (c: number, r: number) => V,
  slope: (c: number, r: number) => V,
  drop: number,
  lean = 0
) {
  const edges = rim(index),
    n = at.length / 2,
    under = new Map<number, number>()
  for (const [a, b] of edges)
    for (const v of [a, b]) if (!under.has(v)) under.set(v, n + under.size)
  const count = n + under.size,
    pos = new Float32Array(count * 3),
    normal = new Int8Array(count * 4),
    uv = new Float32Array(count * 2)
  const put = (i: number, k: number, down: number) => {
    const [x, y, z] = place(at[i * 2], at[i * 2 + 1]),
      [u, v, w] = slope(at[i * 2], at[i * 2 + 1])
    pos.set([x, y - down, z], k * 3)
    normal.set([Math.round(u * 127), Math.round(v * 127), Math.round(w * 127)], k * 4)
    // The rock's pattern leans with its height, so that a steep face is not one long smear.
    uv.set([(x + y * lean) / 8, (z + y * lean * 0.75) / 8 + parkMark], k * 2)
  }
  for (let i = 0; i < n; i++) put(i, i, 0)
  for (const [i, k] of under) put(i, k, drop)
  for (const [a, b] of edges) index.push(a, under.get(a)!, b, b, under.get(a)!, under.get(b)!)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(pos, 3))
  g.setAttribute('normal', new T.BufferAttribute(normal, 4, true))
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.setIndex(new T.BufferAttribute(count > 65535 ? new Uint32Array(index) : new Uint16Array(index), 1))
  g.computeBoundingSphere()
  return g
}

