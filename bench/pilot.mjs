// ATX_BUILD_DIR=dist node bench/pilot.mjs .cache/pilot Low Landscape Medium
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const out = process.argv[2] || '.cache/pilot'
mkdirSync(out, { recursive: true })
const host = '127.0.0.1',
  port = 4489
const server = await preview({
  configFile: false,
  base: './',
  logLevel: 'silent',
  build: { outDir: process.env.ATX_BUILD_DIR || 'dist' },
  preview: { host, port, strictPort: true },
})
let browser
const errors = []
try {
  browser = await chromium.launch({
    executablePath:
      process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
      (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
        ? '/usr/bin/chromium'
        : undefined),
    args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  for (const mode of process.argv.length > 3 ? process.argv.slice(3) : ['Low', 'Landscape', 'Medium']) {
    const landscape = mode === 'Landscape'
    const quality = landscape ? 'Low' : mode
    const phone = quality === 'Low'
    const viewport = landscape
      ? { width: 852, height: 393 }
      : phone
        ? { width: 393, height: 852 }
        : { width: 1280, height: 720 }
    const page = await browser.newPage({
      viewport,
      deviceScaleFactor: phone ? 3 : 1,
      isMobile: phone,
      hasTouch: phone,
    })
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0
      localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
    })
    await page.goto('http://' + host + ':' + port + '/?debug=1&quality=' + quality, {
      waitUntil: 'domcontentloaded',
    })
    await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
    const lawn = await page.evaluate(() => {
      const { x, z } = atx.sim.state.vehicles.find((v) => v.wing)
      return { x, z }
    })
    for (const [id, pitch, bank, hour, phase] of [
      ['glide', -1.4, 0, 10, 0],
      ['bank', -1.18, 0.38, 16, 2],
      ['run', -1.4, 0, 13, 1.1],
      ['night', -1.34, 0, 22, 3],
      ['flare', -0.92, 0, 15, 1.5],
      ['forward', 0, 0, 12, 0],
    ]) {
      const { png, stats } = await page.evaluate(
        ({ id, pitch, bank, hour, phase, lawn }) => {
          const { sim, local, game } = atx,
            p = sim.state.players[local],
            v = sim.state.vehicles.find((v) => v.wing)
          const landed = id === 'run'
          const pos = landed
            ? { x: lawn.x, y: sim.ground(lawn.x, lawn.z), z: lawn.z }
            : { x: -137.3, z: 344.9, y: 156 }
          const pose = { ...pos, yaw: 0.306, speed: landed ? 4 : 10.7 }
          Object.assign(v, pose, { driver: local })
          Object.assign(v.wing, {
            landed,
            inflation: landed ? 0.68 : 1,
            bank,
            phase,
            throttle: landed ? 1 : 0,
            brake: id === 'flare' ? 1 : 0,
          })
          Object.assign(p, pose, { pitch, vehicle: v.id })
          sim.state.hours = hour
          // Sample the settled pose independently of the preceding camera.
          for (const side of [-1, 1]) {
            const hip = game.cabin?.getObjectByName('hip' + side)
            if (hip) delete hip.userData.seated
          }
          game.draw(sim, p, 1 / 60, [])
          return { png: document.querySelector('#world').toDataURL().split(',')[1], stats: atx.stats() }
        },
        { id, pitch, bank, hour, phase, lawn }
      )
      const data = Buffer.from(png, 'base64')
      assert.ok(data.length > 8000)
      writeFileSync(join(out, mode + '-' + id + '.png'), data)
      console.log(id, mode, stats.calls, stats.triangles)
    }
    await page.close()
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  await server.close()
}
