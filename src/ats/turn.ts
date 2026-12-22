// Gives the page a turn between two pieces of a long job. A browser slows a
// background tab's timers to about one a second, which would stretch the
// city's hundreds of slices from seconds to many minutes: there a message,
// which keeps its pace, stands in for the timer.
export function turn() {
  return new Promise<void>((resolve) => {
    if (!document.hidden) return void setTimeout(resolve)
    const { port1, port2 } = new MessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(0)
  })
}

// Runs steps for about `budget` ms at a time, letting the page answer in between.
export async function slices(steps: Iterator<unknown, unknown>, budget = 30, after?: () => void) {
  let start = performance.now()
  for (let r = steps.next(); !r.done; r = steps.next())
    if (performance.now() - start > budget) {
      after?.()
      await turn()
      start = performance.now()
    }
}

/**
 * A browser waits for ever on a download that stalls. Calls `stalled` once a
 * visible page has gone `quiet` ms without any file arriving; the returned
 * function ends the watch, once everything needed is here.
 */
export function watchDownloads(stalled: () => void, quiet = 60_000) {
  let last = performance.now()
  const files = new PerformanceObserver(() => (last = performance.now()))
  files.observe({ type: 'resource' })
  const timer = setInterval(() => {
    if (document.hidden) last = performance.now()
    else if (performance.now() - last > quiet) {
      stop()
      stalled()
    }
  }, quiet / 12)
  const stop = () => {
    clearInterval(timer)
    files.disconnect()
  }
  return stop
}
