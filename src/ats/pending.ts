// What a page asks of WebGL is only queued: the browser draws it in a process
// of its own. On a device that draws on its processor that falls far behind,
// and the first call that must wait for room, or for an answer, then holds the
// page up until all of it is done, for tens of seconds on a slow one. The app
// takes that for frozen. So the page asks how far the drawing has come, which
// it can do without waiting, and sends no more until it has caught up.
import { turn } from '../slices'

export class Pending {
  private sync: WebGLSync | null = null
  constructor(private gl: WebGL2RenderingContext) {}
  /** Everything sent so far is what `busy` speaks of. */
  mark() {
    const { gl } = this
    gl.deleteSync(this.sync)
    this.sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
  }
  /** Still drawing what was sent before the last mark. The browser answers anew once a task. */
  get busy() {
    const { gl, sync } = this
    if (!sync) return false
    if (!gl.isContextLost() && gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED) return true
    gl.deleteSync(sync)
    this.sync = null
    return false
  }
  /** Waits, with the page answering, until everything sent so far is drawn. */
  async done() {
    this.mark()
    // A background tab's timers go off about once a second (src/slices.ts).
    while (this.busy) await (document.hidden ? turn() : new Promise((resolve) => setTimeout(resolve, 8)))
  }
}
