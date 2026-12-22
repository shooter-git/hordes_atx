import * as T from 'three'
import { handheld } from './device'

// Keep a stable parent in the draw order. Prepare one section per stream
// tick on approach. Teleports finish the group before making it visible.
export class Scenery extends T.Group {
  private pending?: Generator<void>
  private ready = false
  constructor(
    private readonly assemble: (group: T.Group) => Generator<void>,
    private margin: number
  ) {
    super()
    this.visible = false
  }

  updateDistance(distance: number) {
    const steps = this.approach(distance)
    for (;;) {
      const { done, value } = steps.next()
      if (done) return value
    }
  }
  /** The same a section at a time, for a page that has to keep answering. */
  *approach(distance: number): Generator<void, boolean> {
    const show = distance < 0
    if (distance < this.margin && !this.ready) {
      this.pending ??= this.assemble(this)
      do {
        this.ready = !!this.pending.next().done
        yield
      } while (show && !this.ready)
      if (this.ready) this.pending = undefined
    } else if (distance > this.margin * (handheld ? 1.3 : 2) && (this.pending || this.ready)) {
      // It can't be seen from here, and a phone hasn't the memory to keep it at hand.
      this.pending?.return(undefined)
      this.pending = undefined
      this.ready = false
      this.traverse((obj) => {
        if (obj instanceof T.Mesh) obj.geometry.dispose()
      })
      this.clear()
    }
    const changed = this.visible !== show
    this.visible = show
    return changed
  }
}
