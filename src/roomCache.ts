import * as T from 'three'
import type { Access } from './sim'
import { interior } from './rooms'

type Room = { id: string; mesh: ReturnType<typeof interior> }

// Keep the two most recent lobbies warm for backtracking. Each owns a shell, a
// lamp mesh and its door letters, but their materials and the grain texture are
// shared citywide.
export class RoomCache {
  private latest?: Room
  private previous?: Room
  constructor(private scene: T.Scene) {}

  show(a?: Access) {
    if (!a) {
      if (this.latest) this.latest.mesh.visible = false
      return
    }
    if (a.id !== this.latest?.id) {
      if (this.latest) this.latest.mesh.visible = false
      const old = this.previous
      this.previous = this.latest
      if (old?.id === a.id) this.latest = old
      else {
        if (old) {
          old.mesh.removeFromParent()
          old.mesh.traverse((child) => {
            if (child instanceof T.Mesh) child.geometry.dispose()
          })
          old.mesh.material.dispose()
        }
        this.latest = { id: a.id, mesh: interior(a) }
        this.scene.add(this.latest.mesh)
      }
    }
    this.latest.mesh.visible = true
    return this.latest.mesh
  }
}
