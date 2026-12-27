import type { FacadeCuts } from './parkingCuts'
import { parkingLocal, parkingPoint, type ParkingSite } from './parkingSites'
import * as T from 'three'
import { free } from './free'
import { isLent, lend } from './lent'
import { atOnce } from './slices'

const slices = 256,
  perRad = slices / (2 * Math.PI)
const full = Math.PI * 2

// Each azimuth bin covers its entire angular interval. Partial bins at both
// ends of an occluding wall are omitted so that gaps remain visible.
export class StreetVisibility {
  private depth = new Float32Array(slices)
  private slope = new Float32Array(slices)
  // The steepest wall besides the nearest: a tower behind a low shed still hides.
  private far = new Float32Array(slices)
  private steep = new Float32Array(slices)
  private eye = new T.Vector3()
  readonly frustum = new T.Frustum()
  private matrix = new T.Matrix4()
  private shadow?: T.Frustum
  begin(camera: T.PerspectiveCamera, walls: T.Mesh[], shadow?: T.Frustum) {
    this.shadow = shadow
    this.depth.fill(Infinity)
    this.slope.fill(-Infinity)
    this.far.fill(Infinity)
    this.steep.fill(-Infinity)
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
        const behind = cuts?.open.get(i)
        if (behind && !behind.length) continue
        const ax = p.getX(i) - this.eye.x,
          az = p.getZ(i) - this.eye.z
        const bx = p.getX(i + 1) - this.eye.x,
          bz = p.getZ(i + 1) - this.eye.z
        const y = p.getY(i + 2) - this.eye.y
        if (y < 1 || p.getY(i) > this.eye.y) continue
        const d = Math.max(ax * ax + az * az, bx * bx + bz * bz)
        if (d > 250 * 250) continue
        let reach = Math.sqrt(d)
        if (behind) {
          const back = this.back(behind)
          if (!back) continue
          reach = Math.max(reach, back)
        }
        this.wall(ax, az, bx, bz, reach, y)
      }
    }
  }
  // How far off these garages end. What stands in one can be seen through its
  // gate, but nothing beyond. From inside, a gate shows the whole street.
  private back(sites: ParkingSite[]) {
    let far = 0
    for (const p of sites) {
      const [u, v] = parkingLocal(p, this.eye.x, this.eye.z),
        w = p.width / 2
      if (Math.abs(u) < w + 1 && v > -1.2 && v < p.length + 1) return 0
      for (const a of [-w, w])
        for (const b of [0, p.length]) {
          const [x, z] = parkingPoint(p, a, b)
          far = Math.max(far, Math.hypot(x - this.eye.x, z - this.eye.z))
        }
    }
    return far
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
      if (h / d > this.steep[i]) {
        this.far[i] = d
        this.steep[i] = h / d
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
      if (
        (this.depth[i] + 0.25 >= d - r || this.slope[i] <= rise) &&
        (this.far[i] + 0.25 >= d - r || this.steep[i] <= rise)
      )
        return false
    }
    return true
  }
  /** In front of the camera and not behind the walls, whatever shade it casts. */
  open(box: T.Box3) {
    return this.frustum.intersectsBox(box) && !this.hidden(box)
  }
  // Below-eye surfaces can be visible beneath a wall. Only use plane
  // tests for these, and retain the separate light view on shaded passes.
  inFrame(box: T.Box3) {
    return this.frustum.intersectsBox(box) || !!this.shadow?.intersectsBox(box)
  }
  inLight(box: T.Box3) {
    return !!this.shadow?.intersectsBox(box)
  }
  visible(box: T.Box3) {
    // An off-camera object can still shade the street in front of us.
    if (this.shadow?.intersectsBox(box)) return true
    return this.open(box)
  }
  private hidden({ min, max }: T.Box3) {
    const x = (min.x + max.x) * 0.5 - this.eye.x,
      z = (min.z + max.z) * 0.5 - this.eye.z
    const dx = max.x - min.x,
      dz = max.z - min.z
    return this.covers(x, z, Math.sqrt(dx * dx + dz * dz) * 0.5, max.y - this.eye.y)
  }
}

// `indices` count from `base` once a portion is packed.
type Portion = { box: T.Box3; indices: Uint32Array | Uint16Array; base: number; start: number; end: number; showing: boolean }
const parts = new WeakMap<T.BufferGeometry, Portion[]>()

// Keep one draw per material. Rebuild the visible index prefix only when a
// group actually enters or leaves the view. Vertex buffers never move.
function* partition(g: T.BufferGeometry) {
  const pos = g.getAttribute('position'),
    index = g.index!,
    { count } = index
  const known = new Map<number, number>(),
    boxes: number[][] = [],
    sizes: number[] = []
  const member = new Uint16Array(count / 3)
  const plain = pos instanceof T.BufferAttribute && !pos.normalized && pos.itemSize === 3 ? pos.array : undefined
  const from = index.array
  for (let t = 0, k = 0; k < count; t++, k += 3) {
    if (t % 20000 === 19999) yield
    const a = from[k],
      b = from[k + 1],
      c = from[k + 2]
    let ax, ay, az, bx, by, bz, cx, cy, cz
    if (plain) {
      ax = plain[a * 3]
      ay = plain[a * 3 + 1]
      az = plain[a * 3 + 2]
      bx = plain[b * 3]
      by = plain[b * 3 + 1]
      bz = plain[b * 3 + 2]
      cx = plain[c * 3]
      cy = plain[c * 3 + 1]
      cz = plain[c * 3 + 2]
    } else {
      ax = pos.getX(a)
      ay = pos.getY(a)
      az = pos.getZ(a)
      bx = pos.getX(b)
      by = pos.getY(b)
      bz = pos.getZ(b)
      cx = pos.getX(c)
      cy = pos.getY(c)
      cz = pos.getZ(c)
    }
    const code = Math.floor((ax + bx + cx) / 60) * 65536 + Math.floor((az + bz + cz) / 60)
    let n = known.get(code)
    if (n === undefined) {
      known.set(code, (n = sizes.length))
      sizes.push(0)
      boxes.push([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity])
    }
    member[t] = n
    sizes[n] += 3
    const box = boxes[n]
    box[0] = Math.min(box[0], ax, bx, cx)
    box[1] = Math.min(box[1], ay, by, cy)
    box[2] = Math.min(box[2], az, bz, cz)
    box[3] = Math.max(box[3], ax, bx, cx)
    box[4] = Math.max(box[4], ay, by, cy)
    box[5] = Math.max(box[5], az, bz, cz)
  }
  yield
  const sorted = from instanceof Uint16Array ? new Uint16Array(count) : new Uint32Array(count)
  const list: Portion[] = []
  const at: number[] = []
  let start = 0
  for (const [n, size] of sizes.entries()) {
    const [a, b, c, d, e, f] = boxes[n]
    const box = new T.Box3(new T.Vector3(a, b, c), new T.Vector3(d, e, f))
    at.push(start)
    list.push({ box, indices: sorted, base: 0, start, end: start + size, showing: false })
    start += size
  }
  for (let t = 0, k = 0; k < count; t++, k += 3) {
    if (t % 100000 === 99999) yield
    const to = at[member[t]]
    sorted[to] = from[k]
    sorted[to + 1] = from[k + 1]
    sorted[to + 2] = from[k + 2]
    at[member[t]] += 3
  }
  parts.set(g, list)
  return list
}
const splits = (g: T.BufferGeometry) => !!g.index && g.index.count >= 900
/** Splits a batch ahead of its first cullDecor, a turn at a time. */
export function* splitting(m: T.Mesh) {
  if (splits(m.geometry) && !parts.has(m.geometry)) yield* partition(m.geometry)
}
// After partitioning, the active index buffer only contains the visible
// prefix. This immutable copy still includes every triangle in the cell.
export function completeIndices(g: T.BufferGeometry) {
  return parts.get(g)?.[0]?.indices ?? g.index?.array
}
/** The triangles that may lie over or under a point, in view or not. */
export function eachPortion(
  g: T.BufferGeometry,
  x: number,
  z: number,
  visit: (indices: T.TypedArray, start: number, end: number) => void
) {
  const groups = parts.get(g)
  if (!groups) {
    const { array, count } = g.index!
    visit(array, g.drawRange.start, Math.min(count, g.drawRange.start + g.drawRange.count))
    return
  }
  for (const { box, indices, start, end } of groups)
    if (x >= box.min.x - 0.01 && x <= box.max.x + 0.01 && z >= box.min.z - 0.01 && z <= box.max.z + 0.01)
      visit(indices, start, end)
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
// A portion's triangles in runs that count from a vertex of their own, each in
// half the space. A block's builders add one thing after another, so a portion
// takes a run or two. Only a triangle wider than that keeps its long numbers.
function short({ box, indices, start, end, showing }: Portion): Portion[] {
  const runs: Portion[] = []
  for (let from = start; from < end; ) {
    let to = from,
      base = Infinity,
      top = 0
    for (; to < end; to += 3) {
      const least = Math.min(base, indices[to], indices[to + 1], indices[to + 2]),
        most = Math.max(top, indices[to], indices[to + 1], indices[to + 2])
      if (most - least > 65535 && to > from) break
      base = least
      top = most
    }
    const wide = top - base > 65535,
      own = wide ? new Uint32Array(to - from) : new Uint16Array(to - from)
    if (wide) base = 0
    // Not Uint16Array.from: it gathers every number in a list first.
    for (let i = from; i < to; i++) own[i - from] = indices[i] - base
    runs.push({ box, indices: own, base, start: 0, end: own.length, showing })
    from = to
  }
  return runs
}
/**
 * After the first cullDecor: keep only the immutable copy, not a second array
 * for the part in view. Packed, it takes half the space, but completeIndices
 * can't be asked for.
 */
export function lendIndex(g: T.BufferGeometry, packed: boolean) {
  const groups = parts.get(g),
    index = g.index
  if (!groups || !index || isLent(index)) return
  const { array } = index,
    whole = groups[0]?.indices
  if (packed) groups.splice(0, Infinity, ...groups.flatMap(short))
  lend(index, (into) => write(groups, into))
  free(array)
  if (packed) free(whole)
}
/** Frees a lent index's own copy. The batch is gone for good. */
export function dropIndex(g: T.BufferGeometry) {
  for (const { indices } of parts.get(g) ?? []) free(indices)
}
export function cullDecor(m: T.Mesh, visibility?: StreetVisibility) {
  const g = m.geometry,
    index = g.index
  if (!index || !splits(g)) return
  const known = parts.get(g)
  if (!visibility && !known) return
  const groups = known ?? atOnce(partition(g))
  // A batch split ahead of time still draws everything until its first pass.
  let dirty = !known || g.drawRange.count === Infinity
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
