import { MeshBVH } from 'three-mesh-bvh'
import { free } from './free'
import { completeIndices } from './streetVisibility'
import { BufferAttribute, BufferGeometry, DoubleSide, Ray, Vector3, type Mesh } from 'three'

// Static road and sidewalk batches already store world coordinates. Keep a
// broad grid per loaded block and build a tree only on first contact.
// The render index can change on every turn, the complete one never does.
const bin = (v: number) => Math.floor(v / 64)
const key = (x: number, z: number) => x + z * 4096
/** Gives back a tree's own arrays: its boxes and the order of its triangles. The batch is gone for good. */
export function dropTree(tree: MeshBVH) {
  for (const root of (tree as unknown as { _roots: ArrayBuffer[] })._roots) free(new Uint8Array(root))
  free((tree as unknown as { _indirectBuffer?: Uint32Array })._indirectBuffer ?? tree.geometry.index?.array)
}
export class Paving {
  private blocks = new Map<number, Set<BufferGeometry>>()
  private trees = new WeakMap<BufferGeometry, MeshBVH>()
  private ray = new Ray(new Vector3(), new Vector3(0, -1, 0))
  track(mesh: Mesh) {
    const g = mesh.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    const { min, max } = g.boundingBox!
    const keys: number[] = []
    for (let x = bin(min.x); x <= bin(max.x); x++)
      for (let z = bin(min.z); z <= bin(max.z); z++) {
        const id = key(x, z)
        keys.push(id)
        if (!this.blocks.has(id)) this.blocks.set(id, new Set())
        this.blocks.get(id)!.add(g)
      }
    const unload = () => {
      g.removeEventListener('dispose', unload)
      for (const id of keys) {
        const set = this.blocks.get(id)!
        set.delete(g)
        if (!set.size) this.blocks.delete(id)
      }
      const tree = this.trees.get(g)
      if (tree) dropTree(tree)
      this.trees.delete(g)
    }
    g.addEventListener('dispose', unload)
    return mesh
  }
  /** Prepares the paving around a point for height(), a batch at a time. */
  *near(x: number, z: number, range: number) {
    for (const set of [...this.blocks.values()])
      for (const g of set) {
        const { min, max } = g.boundingBox!
        if (this.trees.has(g) || Math.hypot(Math.max(min.x - x, x - max.x, 0), Math.max(min.z - z, z - max.z, 0)) > range) continue
        yield
        this.tree(g)
      }
  }
  private tree(g: BufferGeometry) {
    let tree = this.trees.get(g)
    if (!tree) {
      const full = new BufferGeometry()
      full.setAttribute('position', g.attributes.position)
      const indices = completeIndices(g)
      if (indices) full.setIndex(new BufferAttribute(indices, 1))
      // Indirect: the tree sorts a list of triangles of its own, not the index.
      tree = new MeshBVH(full, { indirect: true })
      this.trees.set(g, tree)
    }
    return tree
  }
  height = (x: number, z: number, ground: number) => {
    const cell = this.blocks.get(key(bin(x), bin(z)))
    if (!cell) return ground
    let top = ground
    // Limit the query to one curb step above this actor's own level.
    const start = ground + 0.28
    this.ray.origin.set(x, start, z)
    for (const g of cell) {
      const { min, max } = g.boundingBox!
      if (x < min.x || x > max.x || z < min.z || z > max.z || start < min.y || top > max.y) continue
      const hit = this.tree(g).raycastFirst(this.ray, DoubleSide, 0, start - top)
      if (hit && hit.face && Math.abs(hit.face.normal.y) > 0.75) top = Math.max(top, hit.point.y)
    }
    return top
  }
}
