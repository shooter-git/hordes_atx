// Compare the actual framebuffer of two local static builds. Run the normal
// route benchmark separately. Readbacks and a frozen wind clock cost time.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const [before, after = 'dist', out = 'test-results/sightlines', ...qualities] = process.argv.slice(2)
if (!qualities.length) qualities.push('Low', 'Medium', 'High')
assert.ok(before, 'Pass the directory of the earlier static build first')
for (const folder of [before, after]) assert.ok(existsSync(join(folder, 'index.html')))
const host = '127.0.0.1',
  port = 4389
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
      ? '/usr/bin/chromium'
      : undefined),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const results = []
async function capture(build, label, quality) {
  const server = await preview({ build: { outDir: build }, preview: { host, port, strictPort: true } })
  const page = await browser.newPage({ viewport: { width: 800, height: 450 } })
  const errors = []
  const dir = join(out, label)
  mkdirSync(dir, { recursive: true })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route(/^https?:/, (route) =>
    new URL(route.request().url()).hostname === host ? route.continue() : route.abort()
  )
  try {
    await page.addInitScript(() => {
      localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: 0 }))
      let t = 5000,
        id = 0
      const pending = new Map()
      window.requestAnimationFrame = (cb) => {
        pending.set(++id, cb)
        return id
      }
      window.cancelAnimationFrame = (k) => pending.delete(k)
      window.stepFrame = () => {
        const callbacks = [...pending.values()]
        pending.clear()
        t += 100
        for (const cb of callbacks) cb(t)
      }
      window.freezeTime = () => {
        performance.now = () => t
      }
    })
    await page.goto('http://' + host + ':' + port + '/?debug=1&quality=' + quality)
    await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
    await page.evaluate(() => window.freezeTime())
    const rows = []
    const shot = async (id, view) => {
      const row = await page.evaluate(
        async ({ view, id }) => {
          const sim = atx.sim,
            p = sim.state.players[atx.local]
          if (view) {
            const [x, z, above, yaw, pitch, hour, fov] = view
            if (id.startsWith('lake-') && !sim.water(x, z)) throw Error('Camera missed the lake')
            atx.view(x, sim.ground(x, z) + above, z, yaw, pitch, hour, fov)
            const result = await atx.skyline()
            if (result.failed || result.pending || result.wanted !== result.visible)
              throw Error('Incomplete stream ' + id)
          } else {
            if (id === 'walk-1') {
              atx.play()
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
            }
            if (id === 'turn' || id === 'return') {
              p.yaw += id === 'turn' ? Math.PI : -Math.PI
              atx.bind(atx.local)
              window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))
            }
            window.stepFrame()
          }
          const canvas = document.querySelector('#world')
          return {
            id,
            view,
            tick: sim.state.tick,
            x: p.x,
            z: p.z,
            yaw: p.yaw,
            width: canvas.width,
            height: canvas.height,
            ...atx.stats(),
            image: canvas.toDataURL().split(',')[1],
          }
        },
        { view, id }
      )
      const bytes = Buffer.from(row.image, 'base64')
      delete row.image
      assert.ok(bytes.length > 8000)
      const filename = quality + '-' + id + '.png'
      writeFileSync(join(dir, filename), bytes)
      rows.push({ ...row, filename, hash: createHash('sha256').update(bytes).digest('hex') })
      console.log(label, quality, id, row.calls, row.triangles)
      assert.deepEqual(errors, [])
    }
    if (process.env.ATX_WATER === '1') {
      // Cross the reflection boundary and return to the exact same stream.
      const shoal = [-1196.8, 655.2, 13, -0.31, -0.65, 12, 70]
      await shot('shoal', shoal)
      await shot('lake-sunset', [-600, 1400, 7, 0.18, -0.09, 18, 70])
      await shot('lake-night', [-600, 1400, 5, 0, -0.13, 22, 70])
      await shot('shoal-return', shoal)
    } else {
      await shot('north', [-163, 466, 1.62, 0, 0, 10, 70])
      for (const id of ['walk-1', 'walk-2', 'turn', 'return']) await shot(id)
      assert.ok(Math.abs(rows[3].yaw - rows[2].yaw - Math.PI) < 1e-6)
      assert.ok(Math.abs(rows[4].yaw - rows[2].yaw) < 1e-6)
      assert.deepEqual(
        rows.slice(1, 5).map((r) => r.tick),
        [6, 12, 18, 24]
      )
      await shot('canopy', [440.5, 107.3, 5, Math.PI - 0.02, -0.35, 12, 70])
      await shot('narrow', [440.5, 107.3, 5, -Math.PI + 0.02, -0.35, 12, 15])
      await shot('overlook', [-145, 946, 54, -0.08, -0.31, 18, 70])
      await shot('wall', [-145, 946, 2, -0.08, -0.12, 22, 70])
      await shot('north-again', [-163, 466, 1.62, 0, 0, 10, 70])
    }
    writeFileSync(join(dir, quality + '.json'), JSON.stringify(rows, null, 2))
    assert.deepEqual(errors, [])
    return rows
  } finally {
    await page.close()
    await server.close()
  }
}
try {
  for (const quality of qualities) {
    const a = await capture(before, 'before', quality)
    const b = await capture(after, 'after', quality)
    for (const [i, x] of a.entries()) {
      const y = b[i]
      for (const key of ['id', 'tick', 'x', 'z', 'yaw', 'width', 'height', 'view'])
        assert.deepEqual(x[key], y[key], key)
      results.push({
        quality,
        id: x.id,
        file: x.filename,
        identical: x.hash === y.hash,
        calls: [x.calls, y.calls],
        triangles: [x.triangles, y.triangles],
      })
    }
    writeFileSync(join(out, 'comparison.json'), JSON.stringify(results, null, 2))
    console.log(
      quality,
      'non-identical',
      results.filter((r) => !r.identical).map((r) => r.file)
    )
  }
  assert.ok(
    results.every((r) => r.identical),
    'Inspect non-identical frames'
  )
} finally {
  await browser.close()
}
