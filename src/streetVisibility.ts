import type { FacadeCuts } from './parkingCuts'
import * as T from 'three'
import { isLent, lend } from './lent'

const slices = 256,
  perRad = slices / (2 * Math.PI)
const full = Math.PI * 2

// Each azimuth bin covers its entire angular interval. Partial bins at both
// ends of an occluding wall are omitted so that gaps remain visible.
export class StreetVisibility {
  private depth = new Float32Array(slices)
  private slope = new Float32Array(slices)
  private eye = new T.Vector3()
  readonly frustum = new T.Frustum()
  private matrix = new T.Matrix4()
  private shadow?: T.Frustum
  begin(camera: T.PerspectiveCamera, walls: T.Mesh[], shadow?: T.Frustum) {
    this.shadow = shadow
    this.depth.fill(Infinity)
    this.slope.fill(-Infinity)
    this.eye.copy(camera.position)
    this.frustum.setFromProjectionMatrix(
      this.matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    )
    for (const m of walls) {
      if (!this.frustum.intersectsObject(m)) continue
      // Facade geometry stores four distinct vertices per projected wall.
      const p = m.geometry.getAttribute('position')
      const cuts: FacadeCuts | undefined = m.geometry.userData.facadeCuts
      for (let i = 0; i < (cuts?.count ?? p.count); i += 4) {
        if (cuts?.open.has(i)) continue
        const ax = p.getX(i) - this.eye.x,
          az = p.getZ(i) - this.eye.z
        const bx = p.getX(i + 1) - this.eye.x,
          bz = p.getZ(i + 1) - this.eye.z
        const y = p.getY(i + 2) - this.eye.y
        if (y < 1 || p.getY(i) > this.eye.y) continue
        const d = Math.max(ax * ax + az * az, bx * bx + bz * bz)
        if (d > 250 * 250) continue
        this.wall(ax, az, bx, bz, Math.sqrt(d), y)
      }
    }
  }
  wall(ax: number, az: number, bx: number, bz: number, d: number, h: number) {
    let a = Math.atan2(ax, az),
      b = Math.atan2(bx, bz)
    if (Math.abs(a - b) > Math.PI) {
      if (a < b) a += full
      else b += full
    }
    const start = Math.ceil(Math.min(a, b) * perRad),
      end = Math.floor(Math.max(a, b) * perRad)
    for (let k = start; k < end; k++) {
      const i = k & (slices - 1)
      if (d < this.depth[i]) {
        this.depth[i] = d
        this.slope[i] = h / d
      }
    }
  }
  covers(x: number, z: number, r: number, top: number) {
    const d = Math.sqrt(x * x + z * z)
    if (d < r + 2) return false
    const a = Math.atan2(x, z),
      delta = Math.asin(r / d)
    const start = Math.floor((a - delta) * perRad),
      end = Math.ceil((a + delta) * perRad)
    const rise = Math.max(0, top) / (d - r)
    for (let k = start; k < end; k++) {
      const i = k & (slices - 1)
      if (this.depth[i] + 0.25 >= d - r || this.slope[i] <= rise) return false
    }
    return true
  }
  // Below-eye surfaces can be visible beneath a wall. Only use plane
  // tests for these, and retain the separate light view on shaded passes.
  inFrame(box: T.Box3) {
    return this.frustum.intersectsBox(box) || !!this.shadow?.intersectsBox(box)
  }
  visible(box: T.Box3) {
    // An off-camera object can still shade the street in front of us.
    if (this.shadow?.intersectsBox(box)) return true
    if (!this.frustum.intersectsBox(box)) return false
    const { min, max } = box
    const x = (min.x + max.x) * 0.5 - this.eye.x,
      z = (min.z + max.z) * 0.5 - this.eye.z
    const dx = max.x - min.x,
      dz = max.z - min.z
    return !this.covers(x, z, Math.sqrt(dx * dx + dz * dz) * 0.5, max.y - this.eye.y)
  }
}

// `indices` count from `base` once a portion is packed.
type Portion = { box: T.Box3; indices: Uint32Array | Uint16Array; base: number; start: number; end: number; showing: boolean }
const parts = new WeakMap<T.BufferGeometry, Portion[]>()

// Keep one draw per material. Rebuild the visible index prefix only when a
// group actually enters or leaves the view. Vertex buffers never move.
function partition(g: T.BufferGeometry) {
  const pos = g.getAttribute('position'),
    index = g.index!
  const buckets = new Map<number, { box: T.Box3; indices: number[] }>()
  const tmp = new T.Vector3()
  for (let k = 0; k < index.count; k += 3) {
    const a = index.getX(k),
      b = index.getX(k + 1),
      c = index.getX(k + 2)
    const x = Math.floor((pos.getX(a) + pos.getX(b) + pos.getX(c)) / 60)
    const z = Math.floor((pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 60)
    const code = x * 65536 + z
    let bucket = buckets.get(code)
    if (!bucket) {
      bucket = { box: new T.Box3(), indices: [] }
      buckets.set(code, bucket)
    }
    bucket.box.expandByPoint(tmp.fromBufferAttribute(pos, a))
    bucket.box.expandByPoint(tmp.fromBufferAttribute(pos, b))
    bucket.box.expandByPoint(tmp.fromBufferAttribute(pos, c))
    bucket.indices.push(a, b, c)
  }
  const sorted = index.array instanceof Uint16Array ? new Uint16Array(index.count) : new Uint32Array(index.count)
  const list: Portion[] = []
  let start = 0
  for (const { box, indices } of buckets.values()) {
    sorted.set(indices, start)
    list.push({ box, indices: sorted, base: 0, start, end: start + indices.length, showing: false })
    start += indices.length
  }
  parts.set(g, list)
  return list
}
// After partitioning, the active index buffer only contains the visible
// prefix. This immutable copy still includes every triangle in the cell.
export function completeIndices(g: T.BufferGeometry) {
  return parts.get(g)?.[0]?.indices ?? g.index?.array
}
// Write the triangles of the portions in view, one after another.
function write(groups: Portion[], into: T.TypedArray) {
  let end = 0
  for (const { indices, base, start, end: stop, showing } of groups) {
    if (!showing) continue
    if (base) for (let i = start; i < stop; i++) into[end++] = indices[i] + base
    else {
      into.set(indices.subarray(start, stop), end)
      end += stop - start
    }
  }
}
/**
 * After the first cullDecor: keep only the immutable copy, not a second array
 * for the part in view. Packed, each portion counts from its first vertex and
 * most fit in half the space, but completeIndices can't be asked for.
 */
export function lendIndex(g: T.BufferGeometry, packed: boolean) {
  const groups = parts.get(g),
    index = g.index
  if (!groups || !index || isLent(index)) return
  if (packed)
    for (const group of groups) {
      const own = group.indices.subarray(group.start, group.end)
      let least = Infinity,
        most = 0
      for (const i of own) {
        if (i < least) least = i
        if (i > most) most = i
      }
      const near = most - least < 65536
      group.base = near ? least : 0
      group.indices = near ? Uint16Array.from(own, (i) => i - least) : own.slice()
      group.start = 0
      group.end = own.length
    }
  lend(index, (into) => write(groups, into))
}
export function cullDecor(m: T.Mesh, visibility?: StreetVisibility) {
  const g = m.geometry,
    index = g.index
  if (!index || index.count < 900) return
  const known = parts.get(g)
  if (!visibility && !known) return
  const groups = known ?? partition(g)
  let dirty = !known
  for (const group of groups) {
    const showing = !visibility || visibility.visible(group.box)
    if (showing !== group.showing) {
      group.showing = showing
      dirty = true
    }
  }
  if (!dirty) return
  let end = 0
  for (const group of groups) if (group.showing) end += group.end - group.start
  if (!isLent(index)) write(groups, index.array)
  g.setDrawRange(0, end)
  index.clearUpdateRanges()
  if (end) {
    index.addUpdateRange(0, end)
    index.needsUpdate = true
  }
}
