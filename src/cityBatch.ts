import * as T from 'three'
import { Batch, shade } from './mesh'
import { normals, sphere } from './meshMath'
import { column, type Column } from './column'

/**
 * A batch for whole city blocks. Builders use it like any other. Its lists
 * live in buffers that pass from block to block (src/column.ts): call
 * release() once the meshes are made.
 */
export class CityBatch extends Batch {
  override pos: Column = column()
  override rgb: Column = column()
  override uv: Column = column()
  override idx: Column = column(true)
  override vertex(x: number, y: number, z: number, c: number, u = 0, w = 0, k = 1) {
    const { pos, rgb, uv } = this
    const n = pos.length
    if (n + 3 > pos.data.length) (pos as unknown as Growing).grow(n + 3)
    const p = pos.data
    p[n] = x
    p[n + 1] = y
    p[n + 2] = z
    pos.length = n + 3
    const q = rgb.length
    if (q + 3 > rgb.data.length) (rgb as unknown as Growing).grow(q + 3)
    const t = shade(c),
      r = rgb.data
    r[q] = t[0] * k
    r[q + 1] = t[1] * k
    r[q + 2] = t[2] * k
    rgb.length = q + 3
    const m = uv.length
    if (m + 2 > uv.data.length) (uv as unknown as Growing).grow(m + 2)
    const s = uv.data
    s[m] = u
    s[m + 1] = w
    uv.length = m + 2
  }
  override triangle(a: number, b: number, c: number) {
    const { idx } = this,
      n = idx.length
    if (n + 3 > idx.data.length) (idx as unknown as Growing).grow(n + 3)
    const d = idx.data
    d[n] = a
    d[n + 1] = b
    d[n + 2] = c
    idx.length = n + 3
  }
  protected override get compact() {
    return true
  }
  protected override lists() {
    const { pos, rgb, uv, idx } = this
    const cut = (c: Column) => c.data.subarray(0, c.length)
    return { pos: cut(pos), rgb: cut(rgb), uv: cut(uv), idx: cut(idx) }
  }
  release() {
    for (const list of [this.pos, this.rgb, this.uv, this.idx]) list.release()
  }
}
type Growing = { grow(size: number): void }
