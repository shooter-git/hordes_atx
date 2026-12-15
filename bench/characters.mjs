// ATX_BUILD_DIR=dist node bench/characters.mjs [output directory] [Low|Medium]
// A staged encounter in the production game. Keep the simulation, animation,
// city, lighting and camera running. Freeze only the clock between comparisons.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const out = process.argv[2] || 'test-results/characters'
const qualities = process.argv.slice(3)
if (!qualities.length) qualities.push('Low', 'Medium')
const samples = [],
  errors = []
let stage = 'preview'
function init() {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  const callbacks = new Map()
  let seq = 0
  window.requestAnimationFrame = (fn) => {
    callbacks.set(++seq, fn)
    return seq
  }
  window.cancelAnimationFrame = (i) => callbacks.delete(i)
  // Count the instances animated via the game's baked vertex poses. Do
  // not infer which representation was chosen from distance alone.
  const gl = WebGL2RenderingContext.prototype
  const use = gl.useProgram,
    draw = gl.drawElementsInstanced
  const isBaked = new WeakMap()
  let active
  gl.useProgram = function (program) {
    active = program
    return use.call(this, program)
  }
  gl.drawElementsInstanced = function (...args) {
    if (active) {
      if (!isBaked.has(active)) isBaked.set(active, !!this.getUniformLocation(active, 'anim'))
      if (isBaked.get(active)) window.baked += args[4]
    }
    return draw.apply(this, args)
  }
  let t = 0
  window.advance = (steps = 0) => {
    t += (steps * 1000) / 60
    window.baked = 0
    const batch = [...callbacks.values()]
    callbacks.clear()
    for (const fn of batch) fn(t)
  }
}

function arrange(mobile) {
  const sim = atx.sim,
    s = sim.state,
    p = s.players[atx.local]
  const { x, y, z, yaw } = p
  const u = Math.sin(yaw),
    v = Math.cos(yaw)
  const at = (forward, right) => {
    const a = x + forward * u + right * v,
      b = z - forward * v + right * u
    return { x: a, y: sim.ground(a, b, y), z: b }
  }
  // Stable identities from the same campaign roster and initial phases.
  const roster = ['e7', 'e4', 'e21', 'e20', 'e5'].map((id) => s.zombies.find((a) => a.id === id))
  if (roster.some((a) => !a || a.inside)) throw Error('Roster changed')
  s.infiltration = false
  s.zombies = roster
  sim.recount()
  const radius = mobile
    ? 15 * Math.max(1, Math.min(2.5, document.querySelector('#world').height / 600))
    : 24
  const camera = (forward, pitch) => {
    Object.assign(p, at(forward, 0), { yaw, pitch })
    atx.bind(atx.local)
  }
  const place = (spots, pitch) => {
    camera(0, pitch)
    for (const [i, [d, r]] of spots.entries()) {
      Object.assign(roster[i], at(d, r), {
        yaw: yaw + Math.PI + Math.atan2(r, d),
        tx: x,
        tz: z,
        alert: 30,
      })
    }
  }
  window.arrange = (name) => {
    if (name === 'distance') {
      place(
        [-4.8, -2.4, 0, 2.4, 4.8].map((r) => [34, r]),
        -0.034
      )
    } else if (name === 'outside') {
      place(
        [-2.8, -1.4, 0, 1.4, 2.8].map((r) => [Math.sqrt(radius ** 2 - r ** 2), r]),
        -0.038
      )
      camera(-0.14, -0.038)
    } else if (name === 'inside') {
      // Advance only the eye. A pose change here is a detail transition.
      camera(0.14, -0.038)
    } else if (name === 'approach') {
      place(
        [
          [3.7, -1.8],
          [4.1, -0.61],
          [4.55, 0.55],
          [3.93, 1.9],
          [3.9, -3.25],
        ],
        -0.17
      )
    } else if (name === 'faces') {
      place(
        [
          [1.33, -1.08],
          [2.23, 0.36],
          [1.64, -0.46],
          [2.1, 1.59],
          [4, 2.81],
        ],
        -0.1
      )
    }
  }
  atx.play()
  window.arrange('distance')
  advance()
  return { radius, actors: roster.map((a) => [a.id, a.kind]) }
}

async function capture(browser, root, quality) {
  if (!['Low', 'Medium'].includes(quality)) throw Error('Unknown quality')
  stage = quality
  const mobile = quality === 'Low'
  const page = await browser.newPage({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 720 },
    deviceScaleFactor: mobile ? 2 : 1,
    isMobile: mobile,
    hasTouch: mobile,
  })
  try {
    await page.route(/^https?:/, (route) =>
      route.request().url().startsWith(root) ? route.continue() : route.abort()
    )
    page.on('pageerror', () => errors.push(stage + ' exception'))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(stage + ' console')
    })
    await page.addInitScript(init)
    await page.goto(root + '?debug=1&quality=' + quality, {
      waitUntil: 'domcontentloaded',
      timeout: 120000,
    })
    await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
    // Hide only the DOM overlay. Capture the actual gameplay canvas.
    await page.addStyleTag({ content: '#hud{visibility:hidden}' })
    const roster = await page.evaluate(arrange, mobile)
    await page.evaluate(() => atx.skyline())
    const plan = [
      ['distance', 0],
      ['stride', 18],
      ['outside', 0],
      ['inside', 0],
      ['approach', 0],
      ['advance', 15],
      ['faces', 0],
    ]
    let ticksTotal = 0,
      previous
    for (const [name, ticks] of plan) {
      ticksTotal += ticks
      stage = quality + '-' + name
      await page.evaluate(
        ({ name, ticks }) => {
          window.arrange(name)
          for (let i = 0; i < ticks; i += 3) advance(3)
        },
        { name, ticks }
      )
      for (const [light, hour] of [
        ['day', 10],
        ['night', 22],
      ]) {
        stage = quality + '-' + name + '-' + light
        const result = await page.evaluate((hour) => {
          const s = atx.sim.state,
            p = s.players[atx.local]
          s.hours = hour
          advance()
          return {
            tick: s.tick,
            baked: window.baked,
            distances: s.zombies.map((a) => Math.round(Math.hypot(a.x - p.x, a.z - p.z) * 100) / 100),
            ...atx.stats(),
          }
        }, hour)
        await page.screenshot({ path: join(out, stage + '.png'), scale: 'device' })
        const far = ['distance', 'stride', 'outside'].includes(name)
        if (result.distances.length !== roster.actors.length) errors.push(stage + ' roster size changed')
        if (light === 'night' && result.distances.some((d, i) => d !== previous[i]))
          errors.push(stage + ' positions changed with lighting')
        if (light === 'day' && ticks && result.distances.some((d, i) => d >= previous[i]))
          errors.push(stage + ' incomplete approach')
        previous = result.distances
        if (result.tick !== ticksTotal) errors.push(stage + ' simulation tick mismatch')
        if (result.baked !== (far ? roster.actors.length : 0))
          errors.push(stage + ' unexpected animated count ' + result.baked)
        samples.push({ stage, ...result, ...roster })
        if (process.env.ATX_TRACE) console.error(stage, result.baked, result.tick)
      }
    }
  } finally {
    await page.close()
  }
}

let server, browser
try {
  mkdirSync(out, { recursive: true })
  const host = '127.0.0.1',
    port = 4312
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
  for (const quality of qualities) await capture(browser, 'http://' + host + ':' + port + '/', quality)
  writeFileSync(join(out, 'measurements.json'), JSON.stringify(samples, null, 2) + '\n')
} catch (error) {
  errors.push(stage + ' ' + error.name)
} finally {
  await browser?.close()
  await server?.close()
}
console.log(JSON.stringify({ captures: samples.length, errors }))
if (errors.length) process.exitCode = 1
