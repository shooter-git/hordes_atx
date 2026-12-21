// Local opt-in diagnostics. Aggregate counters only. Never retain input,
// position, device identifiers, user agent, origin, save data or timestamps.
type Stats = { calls: number; triangles: number }
class Samples {
  private histogram = new Uint32Array(5001)
  // Long stalls are uncommon on target devices, but software rendering
  // can exceed the dense histogram. Retain only occupied overflow bins.
  private stalls = new Map<number, number>()
  private count = 0
  private ms = 0
  private calls = 0
  private triangles = 0
  private pixels = 0
  private heap = 0
  add(delta: number, stats: Stats, pixels: number, bytes?: number) {
    if (!Number.isFinite(delta) || delta <= 0) return
    const bin = Math.round(delta * 4)
    if (bin < this.histogram.length) this.histogram[bin]++
    else this.stalls.set(bin, (this.stalls.get(bin) ?? 0) + 1)
    this.ms += delta
    this.count++
    this.calls = Math.max(this.calls, stats.calls)
    this.triangles = Math.max(this.triangles, stats.triangles)
    this.pixels = Math.max(this.pixels, pixels)
    this.heap = Math.max(this.heap, bytes || 0)
  }
  report() {
    if (!this.count) return null
    const overflow = [...this.stalls].sort(([a], [b]) => a - b)
    const percentile = (p: number) => {
      let target = Math.ceil(this.count * p)
      const dense = this.histogram.findIndex((n) => (target -= n) <= 0)
      if (dense >= 0) return dense / 4
      return overflow.find(([, n]) => (target -= n) <= 0)![0] / 4
    }
    return {
      samples: this.count,
      seconds: Math.round(this.ms) / 1000,
      fps: Math.round((100000 * this.count) / this.ms) / 100,
      medianMs: percentile(0.5),
      p90Ms: percentile(0.9),
      p99Ms: percentile(0.99),
      peakCalls: this.calls,
      peakTriangles: this.triangles,
      peakPixels: this.pixels,
      peakSampledJSHeapBytes: this.heap || null,
    }
  }
}
export class SessionProfile {
  private buckets = new Map<string, Samples>()
  private skip = true
  resume() {
    this.skip = true
  }
  sample(quality: string, moving: boolean, delta: number, stats: Stats, pixels: number, heap?: number) {
    if (this.skip) {
      this.skip = false
      return
    }
    const key = quality + (moving ? ' moving' : ' stationary')
    let data = this.buckets.get(key)
    if (!data) this.buckets.set(key, (data = new Samples()))
    data.add(delta, stats, pixels, heap)
  }
  report() {
    return Object.fromEntries([...this.buckets].map(([key, values]) => [key, values.report()]))
  }
  button(panel: HTMLElement) {
    const button = document.createElement('button')
    button.id = 'profile'
    button.className = 'row'
    button.textContent = 'Save performance report'
    button.onclick = (event) => {
      event.stopPropagation()
      const a = document.createElement('a')
      const blob = new Blob([JSON.stringify(this.report(), null, 2)], { type: 'application/json' })
      a.href = URL.createObjectURL(blob)
      a.download = 'hordes-performance.json'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 60000)
    }
    panel.appendChild(button)
  }
}
