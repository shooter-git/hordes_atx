// Run with a production build and a local Chromium. Only loopback is allowed.
import { chromium } from 'playwright'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const host = '127.0.0.1'
const folder = 'previews/university/clock'
const times = [5.5, 7, 7.5, 8.25, 10, 12.5, 15, 16.75, 17.5, 18, 19.5, 23.75]
const faces = [
  ['south', 59.63, -1277.702],
  ['east', 68.052, -1283.456],
  ['north', 60.957, -1291.441],
  ['west', 52.607, -1284.644],
]
const server = await preview({
  build: { outDir: process.argv[2] ?? 'dist' },
  preview: { host, port: 4682, strictPort: true },
})
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width: 640, height: 384 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.route(/^https?:/, (r) =>
    new URL(r.request().url()).hostname === host ? r.continue() : r.abort()
  )
  await page.addInitScript(() =>
    localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  )
  await page.goto('http://' + host + ':4682/?debug=1&quality=High', { timeout: 120000 })
  await page.waitForFunction(() => window.atx?.sim, null, { timeout: 120000 })
  mkdirSync(folder, { recursive: true })
  const rows = []
  for (const [i, [direction, x, z]] of faces.entries()) {
    // Look squarely at each face from above the adjacent roofs. Camera
    // coordinates and hand samples are independent of the render matrices.
    for (const [j, hour] of times.entries()) {
      const { png, readings } = await page.evaluate(
        ({ x, z, hour, i }) => {
          const yaw = 0.086 - (i * Math.PI) / 2
          window.atx.view(x - 70 * Math.sin(yaw), 125.284, z + 70 * Math.cos(yaw), yaw, 0, hour, 10)
          const frame = document.createElement('canvas')
          frame.width = 640
          frame.height = 384
          const ctx = frame.getContext('2d')
          ctx.drawImage(document.querySelector('#world'), 0, 0, 640, 384)
          const pixels = ctx.getImageData(0, 0, 640, 384).data
          const readings = []
          for (const minute of [true, false]) {
            const t = (hour * 2 * Math.PI) / (minute ? 1 : 12)
            const other = (hour * 2 * Math.PI) / (minute ? 12 : 1)
            function detect(angle) {
              let n = 0
              for (let k = 0; k < 9; k++) {
                const r = 12 + k * (minute ? 3.75 : 2.76)
                const x = Math.floor(320 + r * Math.sin(angle)),
                  y = Math.floor(192 - r * Math.cos(angle))
                let darkest = 255
                for (let u = x - 1; u <= x + 1; u++)
                  for (let v = y - 1; v <= y + 1; v++) {
                    const off = (v * 640 + u) * 4
                    darkest = Math.min(
                      darkest,
                      0.21 * pixels[off] + 0.72 * pixels[off + 1] + 0.07 * pixels[off + 2]
                    )
                  }
                if (darkest < 105) n++
              }
              return n / 9
            }
            const control = detect(t + ((Math.sin(other - t) > 0 ? -1 : 1) * Math.PI) / 2)
            readings.push({ minute, hand: detect(t), control })
          }
          return { png: frame.toDataURL().split(',')[1], readings }
        },
        { x, z, i, hour }
      )
      writeFileSync(join(folder, direction + j + '.png'), Buffer.from(png, 'base64'))
      rows.push({ direction, hour, readings })
      for (const { hand, control } of readings)
        assert.ok(hand >= 0.75 && control <= 0.25, JSON.stringify(rows.at(-1)))
    }
    console.log(direction, times.length, 'clock readings passed')
  }
  assert.deepEqual(errors, [])
  writeFileSync(join(folder, 'readings.json'), JSON.stringify(rows, null, 2))
} finally {
  await browser?.close()
  await server.close()
}
