import { parkingLocal, type ParkingSite } from './parkingSites'
import * as T from 'three'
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
      this.data = more
    }
    this.data[this.length++] = v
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
  private data: Uint32Array
  private length = 0
  constructor(size: number) {
    this.data = new Uint32Array(size + (size >> 4) + 256)
  }
  push(a: number, b: number, c: number) {
    if (this.length + 3 > this.data.length) {
      const more = new Uint32Array(this.length * 1.5)
      more.set(this.data)
      this.data = more
    }
    this.data[this.length++] = a
    this.data[this.length++] = b
    this.data[this.length++] = c
  }
  list() {
    return this.data.slice(0, this.length)
  }
}

// The street rises across the garage. Excavate the footprint, preserving
// the original terrain heights all the way to the four driveway sills.
// Both the 1 m apron patch and the surrounding coarse grid cross this cut.
export function garageTerrain(g: T.PlaneGeometry, coarse: ArrayLike<number>, site?: ParkingSite, fill?: number[]) {
  const { position, normal, uv } = g.attributes
  // Typed throughout: a tile crosses up to a dozen garages, and lists of
  // numbers and pairs for each came to over a gigabyte of garbage.
  const xyz = new Column(position.array),
    normals = new Column(normal.array),
    tex = new Column(uv.array),
    local = new Column(position.count * 2)
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      z = position.getZ(i)
    const [u, v] = site ? parkingLocal(site, x, z) : inGarage(x, z)
    local.push(u)
    local.push(v)
  }
  const sides = site
    ? [site.width / 2 - 0.09, site.width / 2 - 0.09, site.length - 0.09, 0]
    : [halfWidth, halfWidth, halfLength, halfLength]
  function intersect(i: number, j: number, d: number, e: number) {
    const t = d / (d - e)
    xyz.blend(i, j, t, 3)
    normals.blend(i, j, t, 3)
    tex.blend(i, j, t, 2)
    local.blend(i, j, t, 2)
    return local.length / 2 - 1
  }
  const cut = (indices: ArrayLike<number>, planes = sides, save?: number[]) => {
    const distance = (i: number, side: number) => planes[side] + (side % 2 ? 1 : -1) * local.data[i * 2 + (side >> 1)]
    const out = new Indices(indices.length)
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2]
      let clear = false
      for (let s = 0; s < 4 && !clear; s++) clear = distance(a, s) <= 0 && distance(b, s) <= 0 && distance(c, s) <= 0
      if (clear) {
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
    return out.list()
  }
  function excavate(indices: ArrayLike<number>, save?: number[]) {
    const interior = cut(indices, sides, save)
    // At West Fifth the cross-slope of the old terrain intersects
    // the new flat threshold. Trim only beneath its paved apron.
    if (site?.id !== '653216') return interior
    const half = site.span * 0.5 - 0.04
    return cut(interior, [site.gate + half, half - site.gate, 0.08, 3.27], save)
  }
  const far = excavate(coarse, fill)
  const near = excavate(g.index!.array)
  g.setIndex(new T.BufferAttribute(xyz.length / 3 > 65535 ? near : new Uint16Array(near), 1))
  g.setAttribute('position', new T.BufferAttribute(xyz.floats(), 3))
  g.setAttribute('normal', new T.BufferAttribute(normals.floats(), 3))
  g.setAttribute('uv', new T.BufferAttribute(tex.floats(), 2))
  g.computeBoundingSphere()
  return far
}
