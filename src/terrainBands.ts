import * as T from 'three'
import type { Defer } from './city'
import { free } from './free'
import { lend } from './lent'
import { atOnce } from './slices'
import type { StreetVisibility } from './streetVisibility'

// Keep a single, compact copy of the 30 m elevation grid per 960 m
// neighborhood. Changing distance only uploads its visible index ranges.
// Fine tiles and their raycast geometry remain separate near the camera.
// A piece's triangles count from its first vertex, `base` in its region.
type Piece = { tile: T.Mesh; triangles: Uint16Array | Uint32Array; base: number; active: boolean }
type Region = { mesh: T.Mesh; pieces: Piece[] }
export class TerrainBands extends T.Group {
  private regions: Region[] = []
  constructor(terrain: T.Group, material: T.Material, defer: Defer = atOnce) {
    super()
    defer(this.packing(terrain, material))
  }
  private *packing(terrain: T.Group, material: T.Material): Generator<void, void> {
    const cells = new Map<number, T.Mesh[]>()
    for (const child of terrain.children) {
      if (!(child instanceof T.Mesh)) continue
      const center = child.geometry.boundingSphere.center
      const key = Math.floor(center.x / 960) * 1000 + Math.floor(center.z / 960)
      if (!cells.has(key)) cells.set(key, [])
      cells.get(key)!.push(child)
    }
    for (const members of cells.values()) {
      yield
      // Each tile's coarse vertices, numbered in the order it uses them.
      let count = 0,
        total = 0
      const locals = members.map((tile) => {
        const local = new Int32Array(tile.geometry.attributes.position.count).fill(-1)
        const coarse = tile.userData.coarse.array
        for (let i = 0; i < coarse.length; i++) if (local[coarse[i]] < 0) local[coarse[i]] = count++
        total += coarse.length
        return local
      })
      const xyz = new Float32Array(count * 3),
        uv = new Float32Array(count * 2),
        normals = new Float32Array(count * 3)
      // A region containing several fitted street grids can exceed
      // 65,535 shared vertices.
      const pieces: Piece[] = []
      let base = 0
      for (const [m, tile] of members.entries()) {
        const { position, normal, uv: tex } = tile.geometry.attributes
        const local = locals[m],
          coarse = tile.userData.coarse.array
        let next = base
        for (let i = 0; i < local.length; i++) if (local[i] >= next) next = local[i] + 1
        const triangles = next - base > 65536 ? new Uint32Array(coarse.length) : new Uint16Array(coarse.length)
        for (let i = 0; i < coarse.length; i++) triangles[i] = local[coarse[i]] - base
        for (let i = 0; i < local.length; i++) {
          const k = local[i]
          if (k < 0) continue
          for (let j = 0; j < 3; j++) {
            xyz[k * 3 + j] = position.array[i * 3 + j]
            normals[k * 3 + j] = normal.array[i * 3 + j]
          }
          uv[k * 2] = tex.array[i * 2]
          uv[k * 2 + 1] = tex.array[i * 2 + 1]
        }
        tile.geometry.computeBoundingBox()
        pieces.push({ tile, triangles, base, active: false })
        base = next
      }
      free(...locals)
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.BufferAttribute(xyz, 3))
      g.setAttribute('normal', new T.BufferAttribute(normals, 3))
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
      const index = new T.BufferAttribute(count > 65535 ? new Uint32Array(total) : new Uint16Array(total), 1).setUsage(T.DynamicDrawUsage)
      // The pieces in view, one after another; everything before the first look.
      lend(index, (into) => {
        const all = !pieces.some((part) => part.active)
        let used = 0
        for (const { active, triangles, base } of pieces)
          if (active || all) for (let i = 0; i < triangles.length; i++) into[used++] = triangles[i] + base
      })
      g.setIndex(index)
      g.computeBoundingSphere()
      const mesh = new T.Mesh(g, material)
      mesh.visible = false
      this.regions.push({ mesh, pieces })
      this.add(mesh)
    }
  }
  update(x: number, z: number, near: number, far: number, cover?: StreetVisibility) {
    for (const { mesh, pieces } of this.regions) {
      let dirty = false
      for (const part of pieces) {
        const p = part.tile.geometry.boundingSphere!.center
        const d = (p.x - x) ** 2 + (p.z - z) ** 2
        part.tile.visible = d < near * near
        const active =
          !part.tile.visible &&
          d < far * far &&
          (!cover || cover.visible(part.tile.geometry.boundingBox!))
        if (active !== part.active) {
          dirty = true
          part.active = active
        }
      }
      if (!dirty) continue
      const g = mesh.geometry,
        index = g.index!
      let used = 0
      for (const part of pieces) {
        if (part.active) used += part.triangles.length
      }
      g.setDrawRange(0, used)
      mesh.visible = used > 0
      if (used) {
        index.clearUpdateRanges()
        index.addUpdateRange(0, used)
        index.needsUpdate = true
      }
    }
  }
}

// Query each 3×3 cell at its local origin, including partial cells on the
// final row/column. A refined cell uses PlaneGeometry's NE–SW diagonals.
export function coarseIndices(
  dx: number,
  dz: number,
  refine?: (i: number, j: number) => boolean
): number[] {
  const result: number[] = []
  const at = (i: number, j: number) => j * (dx + 1) + i
  const fine = new Set<number>()
  if (refine) {
    for (let j = 0; j < dz; j += 3) {
      for (let i = 0; i < dx; i += 3) if (refine(i, j)) fine.add(at(i, j))
    }
  }
  const stride = dx <= 3 || dz <= 3 ? 1 : 3
  for (let j = 0; j < dz; j += stride) {
    const z = Math.min(j + stride, dz)
    for (let i = 0; i < dx; i += stride) {
      const x = Math.min(i + stride, dx)
      const west = i === 0 || fine.has(at(i - 3, j))
      const east = x === dx || fine.has(at(x, j))
      const north = j === 0 || fine.has(at(i, j - 3))
      const south = z === dz || fine.has(at(i, z))
      // A one-step edge is already fine. Don't split a longer shared
      // edge just because both of the short edges are marked.
      const opposite = (west && east && z - j > 1) || (north && south && x - i > 1)
      if (fine.has(at(i, j)) || (opposite && (x - i === 1 || z - j === 1))) {
        for (let v = j; v < z; v++)
          for (let u = i; u < x; u++) {
            const p = at(u, v)
            result.push(p, p + dx + 1, p + 1, p + dx + 1, p + dx + 2, p + 1)
          }
        continue
      }
      if (stride === 1 || (!west && !east && !north && !south)) {
        result.push(at(i, j), at(i, z), at(x, j), at(x, j), at(i, z), at(x, z))
        continue
      }
      // Two opposite fine edges leave no free corner. Fan to a strictly
      // interior raster sample, splitting only the requested edges.
      if (opposite) {
        const center = at(i + 1, j + 1)
        const edge = (a: number, b: number, step: number) => {
          for (let k = a; k !== b; k += step) result.push(center, k, k + step)
        }
        edge(at(i, j), at(i, z), (dx + 1) * (west ? 1 : z - j))
        edge(at(i, z), at(x, z), south ? 1 : x - i)
        edge(at(x, z), at(x, j), (dx + 1) * (east ? -1 : j - z))
        edge(at(x, j), at(i, j), north ? -1 : i - x)
        continue
      }
      // One fine edge or two adjacent edges share an opposite corner.
      const a = west ? x : i,
        b = north ? z : j
      const c = a === i ? x : i,
        d = b === j ? z : j
      const anchor = at(a, b),
        reverse = a < c !== b < d
      const fan = (start: number, end: number) => {
        if (reverse) result.push(anchor, end, start)
        else result.push(anchor, start, end)
      }
      const sx = Math.sign(c - a),
        sz = Math.sign(b - d)
      if (north || south) {
        for (let k = a; k !== c; k += sx) fan(at(k, d), at(k + sx, d))
      } else fan(at(a, d), at(c, d))
      if (west || east) {
        for (let k = d; k !== b; k += sz) fan(at(c, k), at(c, k + sz))
      } else fan(at(c, d), at(c, b))
    }
  }
  return result
}
