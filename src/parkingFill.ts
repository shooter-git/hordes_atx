import * as T from 'three'

// Keep the low-detail triangles removed by garageTerrain until their
// interior arrives. A single index update covers all changed cells.
const concrete = new T.MeshLambertMaterial({ color: 0x625f58, side: T.DoubleSide })
export class ParkingFill extends T.Mesh<T.BufferGeometry, T.MeshLambertMaterial> {
  private patches = new Map<string, { start: number; end: number; visible: boolean }>()
  private dirty = true
  constructor(sites: Map<string, number[]>) {
    super(new T.BufferGeometry(), concrete)
    const count = [...sites.values()].reduce((n, q) => n + q.length, 0)
    const pos = new Float32Array(count)
    let offset = 0
    for (const [id, xyz] of sites) {
      pos.set(xyz, offset)
      this.patches.set(id, { start: offset / 3, end: (offset + xyz.length) / 3, visible: true })
      offset += xyz.length
    }
    const g = this.geometry
    g.setAttribute('position', new T.BufferAttribute(pos, 3))
    g.computeVertexNormals()
    const Index = count / 3 > 65535 ? Uint32Array : Uint16Array
    g.setIndex(new T.BufferAttribute(new Index(count / 3), 1).setUsage(T.DynamicDrawUsage))
    this.update()
  }
  show(owners: readonly { id: string }[], visible: boolean) {
    for (const owner of owners) {
      const patch = this.patches.get(owner.id)
      if (!patch || patch.visible === visible) continue
      patch.visible = visible
      this.dirty = true
    }
  }
  update() {
    if (!this.dirty) return
    const index = this.geometry.index!
    let cursor = 0
    for (const patch of this.patches.values()) {
      if (!patch.visible) continue
      for (let i = patch.start; i < patch.end; i++) index.array[cursor++] = i
    }
    this.geometry.setDrawRange(0, cursor)
    this.visible = cursor > 0
    index.needsUpdate = true
    this.dirty = false
  }
}
