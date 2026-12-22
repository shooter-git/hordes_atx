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
