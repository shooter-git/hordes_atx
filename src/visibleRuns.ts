import * as T from 'three'
import type { StreetVisibility } from './streetVisibility'

// A tree owns matching runs of five attributes. A creek owns just its
// triangle indices. Keep the source order, including in reflected views,
// except that trees near the light's view lead, so its pass can stop there.
type Channel = {
  attribute: T.BufferAttribute
  source: T.TypedArray
  stride: number
}
function channel(attribute: T.BufferAttribute, instances: number): Channel {
  attribute.setUsage(T.DynamicDrawUsage)
  return { attribute, source: attribute.array.slice(), stride: instances * attribute.itemSize }
}

class Runs {
  private live: Uint8Array
  constructor(
    private bounds: T.Box3[],
    private channels: Channel[],
    private count: number,
    private batch: number,
    private apply: (count: number, lit: number) => void,
    // Put the runs that can shade the light's view first. Otherwise source order.
    private lightFirst = false
  ) {
    this.live = new Uint8Array(bounds.length).fill(lightFirst ? 2 : 1)
  }
  select(view?: StreetVisibility) {
    let dirty = false
    for (let i = 0; i < this.live.length; i++) {
      const box = this.bounds[i]
      const next = this.lightFirst && (!view || view.inLight(box)) ? 2 : !view || view.inFrame(box) ? 1 : 0
      if (next !== this.live[i]) {
        this.live[i] = next
        dirty = true
      }
    }
    if (!dirty) return
    let end = 0,
      lit = 0
    for (let want = 2; want > 0; want--) {
      for (let i = 0; i < this.live.length;) {
        if (this.live[i] !== want) {
          i++
          continue
        }
        const start = i * this.batch
        while (this.live[i] === want) i++
        const stop = Math.min(i * this.batch, this.count)
        for (const { attribute, source, stride } of this.channels) {
          attribute.array.set(source.subarray(start * stride, stop * stride), end * stride)
        }
        end += stop - start
      }
      if (want === 2) lit = end
    }
    for (const { attribute, stride } of this.channels) {
      attribute.clearUpdateRanges()
      if (!end) continue
      attribute.addUpdateRange(0, end * stride)
      attribute.needsUpdate = true
    }
    this.apply(end, lit)
  }
}

// Geometry follows each watercourse in order. Adjacent triangles tend to
// occupy a short bank segment. Include all three corners even at bends.
export function creekRuns(geometry: T.BufferGeometry) {
  const index = geometry.index!
  const batch = 3 * 24
  const p = geometry.getAttribute('position')
  const bounds: T.Box3[] = []
  const point = new T.Vector3()
  for (let i = 0; i < index.count; i += batch) {
    const box = new T.Box3()
    for (let k = i; k < Math.min(index.count, i + batch); k++) {
      box.expandByPoint(point.fromBufferAttribute(p, index.getX(k)))
    }
    bounds.push(box.expandByScalar(0.002))
  }
  return new Runs(bounds, [channel(index, 1)], index.count, batch, (n) => geometry.setDrawRange(0, n))
}

// Only streamed street trees use this path. The riverbank rewrites its own
// distant grove attributes after generation, so leave that pass independent.
export function treeRuns(
  wood: T.InstancedBufferGeometry,
  leaves: T.InstancedBufferGeometry,
  count: number
) {
  const base = wood.attributes.base as T.InstancedBufferAttribute
  const tip = wood.attributes.tip as T.InstancedBufferAttribute
  const color = wood.attributes.color as T.InstancedBufferAttribute
  const branch = leaves.attributes.branch as T.InstancedBufferAttribute
  const spread = leaves.attributes.spread as T.InstancedBufferAttribute
  const limbs = base.count / count,
    cards = branch.count / count
  const bounds: T.Box3[] = []
  const center = new T.Vector3(),
    size = new T.Vector3(),
    extent = new T.Box3()
  const include = (box: T.Box3, attr: T.BufferAttribute, k: number, r: number) => {
    center.fromBufferAttribute(attr, k)
    box.union(extent.setFromCenterAndSize(center, size.setScalar(2 * r)))
  }
  for (let i = 0; i < count; i++) {
    const box = new T.Box3()
    for (let j = i * limbs; j < (i + 1) * limbs; j++) {
      const radius = base.getW(j)
      include(box, base, j, radius)
      include(box, tip, j, radius)
    }
    for (let j = i * cards; j < (i + 1) * cards; j++) {
      // Camera-facing cards tilt about their centre. Bound the diagonal
      // at any tilt, plus both horizontal wind terms (0.074 + 0.025 m).
      const r = 0.5 * Math.hypot(spread.getX(j), spread.getY(j)) + 0.1
      include(box, branch, j, r)
    }
    bounds.push(box.expandByScalar(0.002))
  }
  return new Runs(
    bounds,
    [
      channel(base, limbs),
      channel(tip, limbs),
      channel(color, limbs),
      channel(branch, cards),
      channel(spread, cards),
    ],
    count,
    1,
    (n, lit) => {
      wood.instanceCount = n * limbs
      leaves.instanceCount = n * cards
      wood.userData.lit = lit * limbs
      leaves.userData.lit = lit * cards
    },
    true
  )
}
