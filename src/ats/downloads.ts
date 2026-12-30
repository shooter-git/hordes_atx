/**
 * A browser waits for ever on a download that stalls. Calls `stalled` once a
 * visible page has gone `quiet` ms without any file arriving; the returned
 * function ends the watch, once everything needed is here. Only time the page
 * was free to notice a file counts: one kept busy for a minute has seen none
 * arrive, whether they did or not.
 */
export function watchDownloads(stalled: () => void, quiet = 60_000) {
  const every = quiet / 12
  let still = 0,
    last = performance.now()
  const files = new PerformanceObserver(() => (still = 0))
  files.observe({ type: 'resource' })
  const timer = setInterval(() => {
    const now = performance.now()
    still = document.hidden ? 0 : still + Math.min(now - last, every * 1.2)
    last = now
    if (still > quiet) {
      stop()
      stalled()
    }
  }, every)
  const stop = () => {
    clearInterval(timer)
    files.disconnect()
  }
  return stop
}
