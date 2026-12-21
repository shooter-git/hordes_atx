import * as T from 'three'
import type { StreetVisibility } from './streetVisibility'

type Model = { path: string; lod: number; triangles: number; count: number; bytes: number }
type Block = { x: number; z: number; levels: Model[] }
type Index = { size: number; tiles: Block[] }
type Entry = { model: Model; object: T.Group; last: number }
const home = () => new URL('skyline/', new URL(import.meta.env.BASE_URL, document.baseURI))

// The outlying neighborhoods never enter the collision or AI world. Each
// network object is a complete independently decodable, 720 m Meshopt GLB.
async function loader() {
  const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
    import('three/addons/loaders/GLTFLoader.js'),
    import('three/addons/libs/meshopt_decoder.module.js'),
  ])
  await MeshoptDecoder.ready
  return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
}

export class FarBuildings extends T.Group {
  private index?: Index
  private opening?: Promise<void>
  private gltf?: ReturnType<typeof loader>
  private pending = new Map<string, Promise<void>>()
  private loaded = new Map<string, Entry>()
  private failed = new Set<string>()
  private retryAt = 0
  private wanted = new Map<Block, Model>()
  private frame = 0
  private bounds = new T.Box3()
  private frustum = new T.Frustum()
  private projection = new T.Matrix4()
  private limit = 18
  revision = 0
  constructor(
    private surface: T.Material,
    private base = home()
  ) {
    super()
  }
  private fail(path: string) {
    if (!this.failed.size) this.retryAt = performance.now() + 5000
    this.failed.add(path)
  }
  private allowRetry() {
    if (this.failed.size && performance.now() >= this.retryAt) {
      if (this.failed.has('manifest.json')) this.opening = undefined
      this.failed.clear()
    }
  }
  private fetchIndex() {
    this.allowRetry()
    this.opening ??= fetch(new URL('manifest.json', this.base))
      .then(async (response) => {
        if (!response.ok) throw Error('Skyline index unavailable')
        this.index = await response.json()
        this.revision++
      })
      .catch(() => {
        this.fail('manifest.json')
      })
    return this.opening
  }
  private async read(model: Model) {
    try {
      const decoder = await (this.gltf ??= loader())
      const { scene } = await decoder.loadAsync(new URL(model.path, this.base).href)
      scene.traverse((child) => {
        if (child instanceof T.Mesh) {
          child.material.dispose()
          child.material = this.surface
        }
      })
      scene.visible = false
      this.add(scene)
      this.loaded.set(model.path, { model, object: scene, last: this.frame })
      this.revision++
    } catch {
      this.fail(model.path)
    } finally {
      this.pending.delete(model.path)
    }
  }
  private dispatch() {
    for (const model of this.wanted.values()) {
      if (this.pending.size >= 4) break
      const k = model.path
      if (this.failed.has(k) || this.loaded.has(k) || this.pending.has(k)) continue
      this.pending.set(k, this.read(model))
    }
  }
  update(camera: T.PerspectiveCamera, quality: number, cover?: StreetVisibility) {
    this.allowRetry()
    if (!this.index) {
      void this.fetchIndex()
      return
    }
    this.frame++
    const { x, y, z } = camera.position
    const size = this.index.size
    const distance = [880, 1450, 2350, 3300][quality]
    const full = [380, 650, 1180, 1850][quality]
    this.limit = [12, 19, 32, 48][quality]
    this.frustum.setFromProjectionMatrix(
      this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    )
    const visible: Array<{ tile: Block; d: number }> = []
    for (const tile of this.index.tiles) {
      const px = tile.x * size,
        pz = tile.z * size
      this.bounds.min.set(px - 140, -30, pz - 140)
      this.bounds.max.set(px + size + 140, 155, pz + size + 140)
      const d = Math.hypot(px + size * 0.5 - x, pz + size * 0.5 - z)
      if (d > distance + size * 0.71 || !this.frustum.intersectsBox(this.bounds)) continue
      if (cover && !cover.visible(this.bounds)) continue
      visible.push({ tile, d })
    }
    visible.sort((a, b) => a.d - b.d)
    this.wanted.clear()
    for (const { tile, d } of visible) {
      const useFull = d < full + size * 0.5 || (y > 95 && quality >= 2)
      const model = tile.levels[useFull ? 0 : 1]
      if (model) this.wanted.set(tile, model)
      if (this.wanted.size === this.limit) break
    }
    this.dispatch()
    const keep = new Set<Entry>()
    for (const [tile, model] of this.wanted) {
      const entry = this.loaded.get(model.path) ?? this.loaded.get(tile.levels[1 - model.lod]?.path)
      if (entry) {
        entry.last = this.frame
        keep.add(entry)
      }
    }
    for (const entry of this.loaded.values()) {
      const show = keep.has(entry)
      if (entry.object.visible !== show) this.revision++
      entry.object.visible = show
    }
    if (this.loaded.size > this.limit + 4) {
      const unused = [...this.loaded.values()].filter((e) => !keep.has(e)).sort((a, b) => a.last - b.last)
      for (const entry of unused) {
        if (this.loaded.size <= this.limit + 4) break
        entry.object.removeFromParent()
        entry.object.traverse((o) => {
          if (o instanceof T.Mesh) o.geometry.dispose()
        })
        this.loaded.delete(entry.model.path)
      }
    }
  }
  // Only inspection cameras wait for the selected batch. Gameplay never does.
  async settle(camera: T.PerspectiveCamera, quality: number) {
    await this.fetchIndex()
    this.update(camera, quality)
    while (this.pending.size) {
      await Promise.all(this.pending.values())
      this.dispatch()
    }
    this.update(camera, quality)
    return this.stats()
  }
  stats() {
    let visible = 0,
      triangles = 0
    for (const entry of this.loaded.values())
      if (entry.object.visible) {
        visible++
        triangles += entry.model.triangles
      }
    return {
      visible,
      triangles,
      resident: this.loaded.size,
      wanted: this.wanted.size,
      failed: this.failed.size,
      pending: this.pending.size,
    }
  }
}
