// ATX_BUILD_DIR=dist node bench/congress.mjs [output directory] [Low|Medium]
// Stationary production cameras at walking height. No actors or HUD.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'

export function cameras() {
  const sim = atx.sim,
    p = sim.state.players[atx.local]
  // Metres north along Congress and east across it, relative to 10th.
  const point = ([s, d]) => [
    -139.5 + Math.sin(0.305) * s + Math.cos(0.305) * d,
    320.9 - Math.cos(0.305) * s + Math.sin(0.305) * d,
  ]
  const shots = []
  function aim(id, building, [x, z], [tx, tz], pitch, fov = 70) {
    // Confirm the bearing intersects the intended footprint in plan view.
    // Tree and awning occlusion must still be inspected in the PNGs.
    const yaw = Math.atan2(tx - x, z - tz),
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    const ring = sim.world.buildings.find((b) => String(b.id) === String(building)).p
    const local = ring.map(([a, b]) => [(a - x) * s - (b - z) * c, (a - x) * c + (b - z) * s])
    let range = Infinity
    for (const [i, [f, d]] of local.entries()) {
      const [f1, d1] = local[(i + 1) % local.length]
      if (d < 0 !== d1 < 0) range = Math.min(range, f + ((f1 - f) * d) / (d - d1))
    }
    shots.push({
      id,
      building,
      x,
      y: sim.ground(x, z) + 1.62,
      z,
      yaw,
      range,
      pitch: (pitch * Math.PI) / 180,
      fov,
    })
  }
  const street = (id, building, from, to, ...lens) => aim(id, building, point(from), point(to), ...lens)
  aim('start', 533822, [p.x, p.z], [-33.155, 1.845], 3)
  street('ninth-west', 548575, [-113, -6], [-93, -16], 12)
  street('ninth-east', 505265, [-112, 4], [-95, 19], 14)
  street('west-front', 548575, [-55, 8], [-55, -16], 18)
  street('east-front', 505265, [-69, -9], [-69, 19], 14)
  street('east-tower', 505265, [-28, -10], [-28, 23], 29, 78)
  street('tenth-west-edge', 548575, [0, -10], [-24, -16], 10)
  street('tenth-east-edge', 505265, [0, 13], [-24, 23], 10)
  street('tenth-ne', 734453, [-12, -11], [13, 22], 16)
  street('tenth-west', 593966, [8, -6], [33, -13], 7)
  street('west-entry', 593966, [34, 4], [34, -13], 9)
  street('tower-1005', 734453, [41, -10], [41, 21], 26, 76)
  street('eleventh-return', 734453, [69, 12], [48, 21], 15)
  // Close angles on the building side of sidewalk trees and signal poles.
  street('west-walk', 548575, [-9, -13.4], [-19, -16], 9)
  street('east-walk', 505265, [-93, 15], [-82, 20], 9)
  street('tower-walk', 734453, [56, 17], [46, 21], 10)
  return shots
}

export async function runViews(cameraPlan, folder, port, checkpoints) {
  const out = process.argv[2] || join('test-results', folder),
    qualities = process.argv.slice(3)
  if (!qualities.length) qualities.push('Low', 'Medium')
  const host = '127.0.0.1',
    root = 'http://' + host + ':' + port + '/'
  const rows = [],
    errors = []
  let stage = 'preview',
    browser,
    server

  async function capture(quality) {
    stage = quality
    assert.ok(['Low', 'Medium'].includes(quality))
    const phone = quality === 'Low'
    const viewport = phone ? { width: 393, height: 852 } : { width: 1280, height: 720 }
    const page = await browser.newPage({
      viewport,
      isMobile: phone,
      hasTouch: phone,
      deviceScaleFactor: phone ? 3 : 1,
    })
    try {
      await page.route(/^https?:/, (r) => (r.request().url().startsWith(root) ? r.continue() : r.abort()))
      page.on('pageerror', (e) => errors.push(stage + ' ' + e.name))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(stage + ' console')
      })
      await page.addInitScript(() => {
        localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
        window.requestAnimationFrame = () => 0
      })
      await page.goto(root + '?debug=1&quality=' + quality, {
        waitUntil: 'domcontentloaded',
        timeout: 120000,
      })
      await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
      await page.evaluate(() => {
        performance.now = () => 5000
      })
      const views = await page.evaluate(cameraPlan)
      const hashes = new Set()
      let previous = 0
      for (const shot of views)
        for (const [label, hour, phase, repeat] of checkpoints ?? [
          ['day', 10],
          ['night', 22],
        ]) {
          stage = [quality, shot.id, label].join('-')
          assert.ok(shot.range > 0 && Number.isFinite(shot.range), 'Invalid camera target')
          const result = await page.evaluate(
            async ({ shot, hour, phase }) => {
              if (phase !== undefined) {
                const { sim } = atx
                sim.state.tick = phase
                sim.state.hours = hour
                const saved = sim.save()
                sim.state.hours = 10
                sim.state.tick = 0
                sim.load(saved)
                if (sim.state.hours !== hour) throw Error('Clock changed during reload')
              }
              const { x, y, z, yaw, pitch, fov } = shot
              atx.view(x, y, z, yaw, pitch, hour, fov)
              const stream = await atx.skyline()
              const canvas = document.querySelector('#world')
              return {
                stream,
                projection: atx.projection(),
                tick: atx.sim.state.tick,
                width: canvas.width,
                height: canvas.height,
                ...atx.stats(),
                image: canvas.toDataURL().split(',')[1],
              }
            },
            { shot, hour, phase }
          )
          const { image, ...metrics } = result,
            { stream, projection, calls, triangles, width, height, tick } = metrics
          assert.equal(stream.failed, 0)
          assert.equal(stream.pending, 0)
          assert.equal(stream.visible, stream.wanted)
          assert.equal(tick, phase ?? 0)
          assert.equal(projection.fov, shot.fov)
          assert.ok(Math.abs(width / height - viewport.width / viewport.height) < 0.01)
          assert.ok(calls > 0 && triangles > 0)
          assert.ok(metrics.frames > previous)
          previous = metrics.frames
          const bytes = Buffer.from(image, 'base64'),
            hash = createHash('sha256').update(bytes).digest('hex')
          assert.ok(bytes.length > 8000, 'Blank framebuffer')
          if (repeat) assert.equal(hash, rows.at(-1)?.hash, 'Blink changed an unpowered frame')
          else assert.ok(!hashes.has(hash), 'Repeated framebuffer')
          hashes.add(hash)
          writeFileSync(join(out, stage + '.png'), bytes)
          rows.push({ stage, shot, hour, hash, ...metrics })
          console.log(stage, width, height, calls, triangles)
        }
    } finally {
      await page.close()
    }
  }

  try {
    mkdirSync(out, { recursive: true })
    server = await preview({
      configFile: false,
      base: './',
      logLevel: 'silent',
      build: { outDir: process.env.ATX_BUILD_DIR || 'dist' },
      preview: { host, port, strictPort: true },
    })
    browser = await chromium.launch({
      executablePath:
        process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
        (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
          ? '/usr/bin/chromium'
          : undefined),
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
    })
    for (const quality of qualities) await capture(quality)
  } catch (error) {
    errors.push(stage + ' ' + (error.code === 'ERR_ASSERTION' ? error.message : error.name))
  } finally {
    await browser?.close()
    await server?.close()
    writeFileSync(join(out, 'measurements.json'), JSON.stringify(rows, null, 2) + '\n')
  }
  console.log(JSON.stringify({ captures: rows.length, errors }))
  if (errors.length) process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  await runViews(cameras, 'congress', 4313)
