// Reproducible moving-camera browser workload. The simulated clock runs at
// a fixed rate per sample. Elapsed intervals use the browser's real timer.
import { chromium } from 'playwright'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const dest = process.argv[2] ?? 'test-results/traverse'
const qualities = process.argv.slice(3)
if (!qualities.length) qualities.push('Low', 'Medium')
const host = '127.0.0.1',
  port = 4288
const software = process.env.ATX_NATIVE !== '1'
const throttle = Number(process.env.ATX_CPU_RATE || 1)
const server = await preview({
  build: { outDir: process.env.ATX_BUILD_DIR || 'dist' },
  preview: { host, port, strictPort: true },
})
const br = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
      ? '/usr/bin/chromium'
      : undefined),
  args: software ? ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] : [],
})
try {
  for (const quality of qualities) {
    const path = dest + '/' + quality
    mkdirSync(path, { recursive: true })
    const page = await br.newPage({ viewport: { width: 960, height: 540 } })
    const cdp = await page.context().newCDPSession(page)
    await cdp.send('Network.enable')
    await cdp.send('Performance.enable')
    if (throttle !== 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle })
    let bytes = 0
    cdp.on('Network.loadingFinished', (e) => (bytes += e.encodedDataLength))
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('request', (r) => {
      if (/^https?:/.test(r.url()) && new URL(r.url()).hostname !== host) errors.push('Non-local request')
    })
    await page.addInitScript(() => {
      // Clock control applies only to the main loop. Input, streaming, animation,
      // horde logic and rendering all use the production code path.
      const raf = window.requestAnimationFrame.bind(window)
      // Use integral timestamps starting at zero so the first draw has no
      // debt from loading. An arbitrary time origin can lose a simulation
      // tick to rounding as the route crosses a power-of-two boundary.
      let base = -100,
        last = -1
      window.requestAnimationFrame = (fn) =>
        raf((t) => {
          if (!window.beginRoute) return fn(t)
          if (last !== t) {
            base += 100
            last = t
          }
          fn(base)
        })
    })
    await page.goto('http://' + host + ':' + port + '/?debug=1&quality=' + quality)
    await page.waitForFunction(() => window.atx?.sim, null, { timeout: 120000 })
    const trace = await page.evaluate(async () => {
      const canvas = document.querySelector('#world')
      const gl = canvas.getContext('webgl2')
      const ext = gl.getExtension('WEBGL_debug_renderer_info')
      const renderer = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
      const player = () => atx.sim.state.players[atx.local]
      const key = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code }))
      window.beginRoute = true
      document.querySelector('#play').click()
      await new Promise(requestAnimationFrame)
      key('keydown', 'KeyW')
      key('keydown', 'ShiftLeft')
      const start = { x: player().x, z: player().z }
      const samples = []
      let before = performance.now()
      for (let i = 0; i < 36; i++) {
        if (i === 16) key('keyup', 'ShiftLeft')
        await new Promise(requestAnimationFrame)
        const now = performance.now()
        const p = player()
        samples.push({
          ...atx.stats(),
          ms: now - before,
          x: p.x,
          z: p.z,
          tick: atx.sim.state.tick,
          w: canvas.width,
          h: canvas.height,
          heap: performance.memory?.usedJSHeapSize,
        })
        before = now
      }
      key('keyup', 'KeyW')
      key('keyup', 'ShiftLeft')
      const p = player()
      return { renderer, start, meters: Math.hypot(start.x - p.x, start.z - p.z), samples }
    })
    assert.ok(
      trace.samples.every((s, i) => !i || s.frames === trace.samples[i - 1].frames + 1),
      'Route paused or counter skipped'
    )
    assert.ok(
      trace.samples.every((s, i) => s.tick === 6 * (i + 1)),
      'Unexpected simulation timing'
    )
    const stable = trace.samples.slice(6)
    const durations = stable.map((s) => s.ms).sort((a, b) => a - b)
    const summary = {
      quality,
      throttle,
      renderer: trace.renderer,
      meters: trace.meters,
      bytes,
      medianMs: durations[14],
      p90Ms: durations[26],
      fps: (1000 * durations.length) / durations.reduce((a, b) => a + b),
      draws: Math.max(...stable.map((s) => s.calls)),
      triangles: Math.max(...stable.map((s) => s.triangles)),
      peakSampledJSHeap: Math.max(...stable.map((s) => s.heap || 0)),
    }
    console.log(JSON.stringify(summary))
    writeFileSync(path + '/route.json', JSON.stringify({ summary, ...trace, errors }, null, 2))
    await page.screenshot({ path: path + '/route.png' })
    await page.close()
    assert.deepEqual(errors, [])
    assert.ok(trace.meters > 10)
    assert.ok(bytes > 0 && bytes < 40000000)
    if (quality === 'Medium') assert.ok(summary.draws < 800)
  }
} finally {
  await br.close()
  await server.close()
}
