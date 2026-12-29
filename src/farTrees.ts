import * as T from 'three'
import { grove } from './trees'
import type { Point } from './world'

/** A tree as it was measured, or only where it stands. */
export type Row = [x: number, z: number, height: number, spread: number, kind: number] | Point
/** A stand of trees. While `near` holds, the full trees of the street stand in its place. */
export type Stand = { x: number; z: number; rows: Row[]; near?: () => boolean }

const size = 960
// The trunk of a tree in full has six sides.
const pole = new T.CylinderGeometry(0.57, 1, 1, 3, 1, true)
type Held = Stand & { at: number; spans?: Float32Array; roots?: Float32Array; hidden: boolean }
type Square = {
  box: [number, number, number, number]
  stands: Held[]
  trees: number
  built: number
  leaf?: T.Mesh<T.InstancedBufferGeometry>
  wood?: T.Mesh<T.InstancedBufferGeometry>
  bounds: T.Box3
}

/**
 * Trees past the reach of street detail: a trunk and three leaf sprays each.
 * All of a 960 m square go into one draw, since a frame costs by the draw and
 * hardly by the crown. Stands are added to it one by one as they come in reach.
 */
export class FarTrees {
  readonly group = new T.Group()
  private squares: Square[]
  constructor(
    stands: Stand[],
    private ground: (x: number, z: number) => number
  ) {
    this.group.name = 'Trees in the distance'
    const squares = new Map<string, Square>()
    for (const s of stands) {
      if (!s.rows.length) continue
      const k = Math.floor(s.x / size) + ',' + Math.floor(s.z / size)
      let q = squares.get(k)
      if (!q)
        squares.set(
          k,
          (q = {
            box: [Infinity, Infinity, -Infinity, -Infinity],
            stands: [],
            trees: 0,
            built: 0,
            bounds: new T.Box3(),
          })
        )
      q.stands.push({ ...s, at: -1, hidden: false })
      q.trees += s.rows.length
      for (const [x, z] of s.rows)
        q.box = [
          Math.min(q.box[0], x),
          Math.min(q.box[1], z),
          Math.max(q.box[2], x),
          Math.max(q.box[3], z),
        ]
    }
    this.squares = [...squares.values()]
  }
  /** Reach is how far crowns are drawn, and trunks for part of it. */
  update(x: number, z: number, reach: number, trunks: number, all = false) {
    let left = all ? Infinity : 2
    for (const q of this.squares) {
      const away = Math.hypot(
          Math.max(q.box[0] - x, 0, x - q.box[2]),
          Math.max(q.box[1] - z, 0, z - q.box[3])
        ),
        show = away < reach
      if (show)
        for (const s of q.stands) {
          if (left <= 0) break
          if (s.at >= 0 || (!all && Math.hypot(s.x - x, s.z - z) > reach + 200)) continue
          this.add(q, s)
          left--
        }
      if (!q.leaf || !q.wood) continue
      q.leaf.visible = show
      q.wood.visible = show && away < trunks
      if (show)
        for (const s of q.stands) if (s.near && s.at >= 0 && s.near() !== s.hidden) this.hide(q, s)
    }
  }
  private add(q: Square, s: Held) {
    const one = grove(s.rows, this.ground, true),
      [wood, leaf] = one.children as T.Mesh<T.InstancedBufferGeometry>[]
    if (!q.leaf || !q.wood) {
      for (const [m, count] of [[wood, q.trees] as const, [leaf, 3 * q.trees] as const]) {
        const g = new T.InstancedBufferGeometry(),
          shape = m === wood ? pole : m.geometry
        g.index = shape.index
        for (const [name, a] of Object.entries({ ...m.geometry.attributes, ...shape.attributes }))
          g.setAttribute(
            name,
            a instanceof T.InstancedBufferAttribute
              ? new T.InstancedBufferAttribute(new Float32Array(count * a.itemSize), a.itemSize)
              : a
          )
        g.instanceCount = 0
        g.boundingSphere = new T.Sphere()
        const mesh = new T.Mesh(g, m.material)
        if (m === wood) q.wood = mesh
        else q.leaf = mesh
        this.group.add(mesh)
      }
    }
    s.at = q.built
    q.built += s.rows.length
    for (const [from, to, each] of [[wood, q.wood!, 1] as const, [leaf, q.leaf!, 3] as const]) {
      for (const [name, a] of Object.entries(from.geometry.attributes)) {
        if (!(a instanceof T.InstancedBufferAttribute)) continue
        const b = to.geometry.attributes[name] as T.InstancedBufferAttribute
        b.array.set(a.array, s.at * each * a.itemSize)
        b.addUpdateRange(s.at * each * a.itemSize, a.array.length)
        b.needsUpdate = true
      }
      to.geometry.instanceCount = q.built * each
    }
    if (s.near) {
      s.spans = leaf.geometry.attributes.spread.array as Float32Array
      s.roots = wood.geometry.attributes.base.array as Float32Array
    }
    const { center, radius } = leaf.geometry.boundingSphere!
    q.bounds
      .expandByPoint(center.clone().addScalar(radius))
      .expandByPoint(center.clone().subScalar(radius))
    q.bounds.getBoundingSphere(q.leaf!.geometry.boundingSphere!)
    q.wood!.geometry.boundingSphere!.copy(q.leaf!.geometry.boundingSphere!)
  }
  /** Take a stand out of the draw, or put it back: sprays and trunks of no size. */
  private hide(q: Square, s: Held) {
    s.hidden = !s.hidden
    for (const [mesh, name, own] of [
      [q.leaf!, 'spread', s.spans!] as const,
      [q.wood!, 'base', s.roots!] as const,
    ]) {
      const a = mesh.geometry.attributes[name] as T.InstancedBufferAttribute,
        at = (s.at * own.length) / s.rows.length
      if (s.hidden) a.array.fill(0, at, at + own.length)
      else a.array.set(own, at)
      a.addUpdateRange(at, own.length)
      a.needsUpdate = true
    }
  }
}
