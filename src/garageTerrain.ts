import { parkingLocal, type ParkingSite } from './parkingSites'
import * as T from 'three'
import { halfLength, halfWidth, inGarage } from './garagePlan'

// The street rises across the garage. Excavate the footprint, preserving
// the original terrain heights all the way to the four driveway sills.
// Both the 1 m apron patch and the surrounding coarse grid cross this cut.
export function garageTerrain(g: T.PlaneGeometry, coarse: number[], site?: ParkingSite, fill?: number[]) {
  const { position, normal, uv } = g.attributes
  const xyz = Array.from(position.array),
    normals = Array.from(normal.array),
    tex = Array.from(uv.array)
  const local = Array.from({ length: position.count }, (_, i) =>
    site
      ? parkingLocal(site, position.getX(i), position.getZ(i))
      : inGarage(position.getX(i), position.getZ(i))
  )
  const sides = site
    ? [site.width / 2 - 0.09, site.width / 2 - 0.09, site.length - 0.09, 0]
    : [halfWidth, halfWidth, halfLength, halfLength]
  function intersect(i: number, j: number, d: number, e: number) {
    const t = d / (d - e)
    const blend = (a: number, b: number) => a + t * (b - a)
    for (const [data, n] of [
      [xyz, 3],
      [normals, 3],
      [tex, 2],
    ] as const)
      for (let k = 0; k < n; k++) data.push(blend(data[i * n + k], data[j * n + k]))
    return local.push([blend(local[i][0], local[j][0]), blend(local[i][1], local[j][1])]) - 1
  }
  const cut = (indices: ArrayLike<number>, planes = sides, save?: number[]) => {
    const distance = (i: number, side: number) => planes[side] + (side % 2 ? 1 : -1) * local[i][side >> 1]
    const out: number[] = []
    for (let k = 0; k < indices.length; k += 3) {
      const a = indices[k],
        b = indices[k + 1],
        c = indices[k + 2]
      if (planes.some((_, s) => distance(a, s) <= 0 && distance(b, s) <= 0 && distance(c, s) <= 0)) {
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
            save.push(xyz[i * 3], xyz[i * 3 + 1], xyz[i * 3 + 2])
        }
    }
    return out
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
  g.setIndex(excavate(g.index!.array))
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  g.computeBoundingSphere()
  return far
}
