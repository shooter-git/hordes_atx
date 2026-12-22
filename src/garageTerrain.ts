import type { ParkingSite } from './parkingSites'
import * as T from 'three'
import { free } from './free'
import { sphere } from './meshMath'
import { halfLength, halfWidth, inGarage } from './garagePlan'

// A list of numbers that grows, without the boxes and copies of a plain array.
class Column {
  data: Float64Array
  length = 0
  constructor(from: ArrayLike<number> | number) {
    const size = typeof from === 'number' ? from : from.length
    this.data = new Float64Array(size + (size >> 4) + 256)
    if (typeof from !== 'number') {
      this.data.set(from)
      this.length = size
    }
  }
  push(v: number) {
    if (this.length === this.data.length) {
      const more = new Float64Array(this.length * 1.5)
      more.set(this.data)
      free(this.data)
      this.data = more
    }
    this.data[this.length++] = v
  }
  /** What a 32-bit attribute would hand back of the numbers from one place on. */
  round(from: number) {
    for (let i = from; i < this.length; i++) this.data[i] = Math.fround(this.data[i])
  }
  /** Append the point a share t of the way from point i to point j. */
  blend(i: number, j: number, t: number, n: number) {
    for (let k = 0; k < n; k++) {
      const a = this.data[i * n + k]
      this.push(a + t * (this.data[j * n + k] - a))
    }
  }
  floats() {
    return new Float32Array(this.data.subarray(0, this.length))
  }
}
class Indices {
  length = 0
  constructor(public data: Uint32Array) {}
  push(a: number, b: number, c: number) {
    if (this.length + 3 > this.data.length) {
      const more = new Uint32Array(this.length * 1.5 + 256)
      more.set(this.data)
      this.data = more
    }
    this.data[this.length++] = a
    this.data[this.length++] = b
    this.data[this.length++] = c
  }
}

// The street rises across the garage. Excavate the footprint, preserving
// the original terrain heights all the way to the four driveway sills.
// Both the 1 m apron patch and the surrounding coarse grid cross this cut.
export function garageTerrain(
  g: T.PlaneGeometry,
  coarse: ArrayLike<number>,
  site?: ParkingSite,
  fill?: number[]
): ArrayLike<number> {
  const tile = new GarageCuts(g, coarse)
  tile.excavate(site, fill)
  return tile.finish()
}

/**
 * One terrain tile taking any number of those cuts. A tile crosses up to a
 * dozen garages. It is copied once, not for each: that came to over a
 * gigabyte of garbage.
 */
export class GarageCuts {
  private xyz: Column
  private normals: Column
  private tex: Column
  private local = new Float64Array(0)
  private far: Indices
  private near: Indices
  private spare = new Indices(new Uint32Array(0))
  constructor(
    private g: T.PlaneGeometry,
    coarse: ArrayLike<number>
  ) {
    const { position, normal, uv } = g.attributes
    this.xyz = new Column(position.array)
    this.normals = new Column(normal.array)
    this.tex = new Column(uv.array)
    const list = (from: ArrayLike<number>) => {
      const own = new Indices(new Uint32Array(from.length + (from.length >> 4) + 256))
      own.data.set(from)
      own.length = from.length
      return own
    }
    this.far = list(coarse)
    this.near = list(g.index!.array)
  }

  excavate(site?: ParkingSite, fill?: number[]) {
    const { xyz, normals, tex } = this
    const count = xyz.length / 3
    if (this.local.length < count * 2) this.local = new Float64Array(count * 2 + (count >> 2) + 512)
    let local = this.local,
      points = 0
    const place = (u: number, v: number) => {
      if (points * 2 + 2 > local.length) {
        const more = new Float64Array(local.length * 1.5)
        more.set(local)
        this.local = local = more
      }
      local[points * 2] = u
      local[points * 2 + 1] = v
      return points++
    }
    // As parkingLocal and inGarage do, without a pair for every vertex.
    if (site) {
      const { x, z, dx, dz } = site
      for (let i = 0; i < count; i++) {
        const X = xyz.data[i * 3] - x,
          Z = xyz.data[i * 3 + 2] - z
        local[i * 2] = dz * X - dx * Z
        local[i * 2 + 1] = dx * X + dz * Z
      }
    } else
      for (let i = 0; i < count; i++) {
        const [u, v] = inGarage(xyz.data[i * 3], xyz.data[i * 3 + 2])
        local[i * 2] = u
        local[i * 2 + 1] = v
      }
    points = count
    const sides = site
      ? [site.width / 2 - 0.09, site.width / 2 - 0.09, site.length - 0.09, 0]
      : [halfWidth, halfWidth, halfLength, halfLength]
    function intersect(i: number, j: number, d: number, e: number) {
      const t = d / (d - e)
      xyz.blend(i, j, t, 3)
      normals.blend(i, j, t, 3)
      tex.blend(i, j, t, 2)
      const a = local[i * 2],
        b = local[i * 2 + 1]
      return place(a + t * (local[j * 2] - a), b + t * (local[j * 2 + 1] - b))
    }
    const cut = (from: Indices, planes: number[], save?: number[]) => {
      const distance = (i: number, side: number) => planes[side] + (side % 2 ? 1 : -1) * local[i * 2 + (side >> 1)]
      const clear = (a: number, b: number, c: number) => {
        for (let s = 0; s < 4; s++) if (distance(a, s) <= 0 && distance(b, s) <= 0 && distance(c, s) <= 0) return true
        return false
      }
      const indices = from.data,
        length = from.length
      // Nothing to copy until the first triangle the garage meets.
      let k = 0
      while (k < length && clear(indices[k], indices[k + 1], indices[k + 2])) k += 3
      if (k === length) return from
      const out = this.spare
      if (out.data.length < length) out.data = new Uint32Array(length + (length >> 4) + 256)
      out.data.set(indices.subarray(0, k))
      out.length = k
      for (; k < length; k += 3) {
        const a = indices[k],
          b = indices[k + 1],
          c = indices[k + 2]
        if (clear(a, b, c)) {
          out.push(a, b, c)
          continue
        }
        let polygon = [a, b, c]
        // Each plane emits its exterior fragment and passes the remainder
        // to the next. The final interior polygon is under the structure.
        for (let side = 0; side < 4 && polygon.length; side++) {
          const inside: number[] = [],
            outside: number[] = []
          let j = polygon[polygon.length - 1],
            e = distance(j, side)
          for (const i of polygon) {
            const d = distance(i, side)
            if (d < 0 !== e < 0) {
              const h = intersect(i, j, d, e)
              inside.push(h)
              outside.push(h)
            }
            ;(d < 0 ? outside : inside).push(i)
            j = i
            e = d
          }
          for (let n = 2; n < outside.length; n++) out.push(outside[0], outside[n - 1], outside[n])
          polygon = inside
        }
        // Preserve the discarded terrain for the distant view. The owner
        // cell removes exactly this patch when its real decks stream in.
        if (save)
          for (let n = 2; n < polygon.length; n++) {
            for (const i of [polygon[0], polygon[n - 1], polygon[n]])
              save.push(xyz.data[i * 3], xyz.data[i * 3 + 1], xyz.data[i * 3 + 2])
          }
      }
      this.spare = from
      return out
    }
    const excavate = (indices: Indices, save?: number[]) => {
      const interior = cut(indices, sides, save)
      // At West Fifth the cross-slope of the old terrain intersects
      // the new flat threshold. Trim only beneath its paved apron.
      if (site?.id !== '653216') return interior
      const half = site.span * 0.5 - 0.04
      return cut(interior, [site.gate + half, half - site.gate, 0.08, 3.27], save)
    }
    this.far = excavate(this.far, fill)
    this.near = excavate(this.near)
    xyz.round(count * 3)
    normals.round(count * 3)
    tex.round(count * 2)
  }

  /** Puts the tile back together. Returns its coarse indices. */
  finish() {
    const { g, xyz, normals, tex, near, far } = this
    const { position, normal, uv } = g.attributes
    free(position.array, normal.array, uv.array, g.index!.array)
    const fine = near.data.subarray(0, near.length)
    g.setIndex(new T.BufferAttribute(xyz.length / 3 > 65535 ? fine.slice() : new Uint16Array(fine), 1))
    g.setAttribute('position', new T.BufferAttribute(xyz.floats(), 3))
    g.setAttribute('normal', new T.BufferAttribute(normals.floats(), 3))
    g.setAttribute('uv', new T.BufferAttribute(tex.floats(), 2))
    g.boundingSphere = sphere(g.attributes.position.array)
    const coarse = far.data.slice(0, far.length)
    for (const own of [xyz, normals, tex, near, far, this.spare]) free(own.data)
    free(this.local)
    return coarse
  }
}
