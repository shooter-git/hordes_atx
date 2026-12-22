import * as T from 'three'

/**
 * Sends what `objects` hold (meshes, or groups of them) to the graphics card
 * now, rather than when they first come into view, by drawing none of their
 * triangles into one pixel.
 */
export function uploader(renderer: T.WebGLRenderer, camera: T.Camera) {
  const holder = new T.Scene()
  holder.overrideMaterial = new T.MeshBasicMaterial()
  const target = new T.WebGLRenderTarget(1, 1)
  return (objects: T.Object3D[]) => {
    const meshes = objects
      .flatMap((o) => [o, ...o.children])
      .filter((o): o is T.Mesh => o instanceof T.Mesh)
    const saved = meshes.map((m) => [m, m.frustumCulled, m.geometry.drawRange.count] as const)
    const shown = [...objects, ...meshes].map((o) => [o, o.visible] as const)
    for (const m of meshes) {
      m.frustumCulled = false
      m.geometry.drawRange.count = 0
    }
    for (const [o] of shown) o.visible = true
    holder.children = objects
    const previous = renderer.getRenderTarget()
    renderer.setRenderTarget(target)
    renderer.render(holder, camera)
    renderer.setRenderTarget(previous)
    holder.children = []
    for (const [m, culled, count] of saved) {
      m.frustumCulled = culled
      m.geometry.drawRange.count = count
    }
    for (const [o, visible] of shown) o.visible = visible
  }
}
