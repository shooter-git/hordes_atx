// Gives the page a turn between two pieces of a long job. A browser holds
// back a page's repeated timers by 4 ms each, and slows a background tab's to
// about one a second, which would stretch the city's hundreds of slices from
// seconds to many minutes. A message keeps its pace. A page in view still
// uses a timer five times a second, for whatever else waits on one.
let timed = 0
export function turn() {
  return new Promise<void>((resolve) => {
    const now = performance.now()
    if (typeof document !== 'undefined' && !document.hidden && now - timed > 200) {
      timed = now
      return void setTimeout(resolve)
    }
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(0)
  })
}

/** All the steps at once, for whoever can't wait between them. */
export function atOnce<T>(steps: Generator<unknown, T>): T {
  for (;;) {
    const step = steps.next()
    if (step.done) return step.value
  }
}

/**
 * Runs steps for about 30 ms at a time, letting the page answer in between:
 * a phone or a host takes a page that stops answering for a frozen one, and
 * the browser can only collect what a step dropped once it has the page back.
 * What `after` answers with is waited for too.
 */
export async function slices(steps: Iterator<unknown, unknown>, budget = 30, after?: () => void | Promise<void>) {
  let start = performance.now()
  for (let r = steps.next(); !r.done; r = steps.next())
    if (performance.now() - start > budget) {
      const more = after?.()
      if (more) await more
      await turn()
      start = performance.now()
    }
}
