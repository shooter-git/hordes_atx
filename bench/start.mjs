// How long the start of a run takes, and what still holds up its first frames:
//   npm run build && node bench/start.mjs dist mine Medium [picture.png]
// `late` counts shaders made during the first frames instead of before them
// (NAMES=1 lists them). SOFT=1 draws on the processor. For a cold start on an
// NVIDIA card under Linux, set __GL_SHADER_DISK_CACHE=0.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, label, quality = 'Medium', shot] = process.argv.slice(2)
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
}
const srv = createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x').pathname
    const f = join(dist, u === '/' ? 'index.html' : decodeURIComponent(u))
    const d = await readFile(f)
    r.setHeader('content-type', types[extname(f)] || 'application/octet-stream')
    r.end(d)
  } catch {
    r.statusCode = 404
    r.end()
  }
}).listen(0, '127.0.0.1')
await new Promise((r) => srv.once('listening', r))
const gpu = process.env.SOFT
  ? []
  : ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: gpu,
})
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
const errs = []
p.on('pageerror', (e) => errs.push(e.message.slice(0, 300)))
p.on('console', (m) => {
  if (m.type() === 'error' && !/404/.test(m.text())) errs.push(m.text().slice(0, 300))
})
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  window.L = []
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) L.push([Math.round(e.startTime), Math.round(e.duration)])
  }).observe({ entryTypes: ['longtask'] })
  addEventListener('atx-city-ready', () => (window.R = performance.now()))
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&music=0&quality=${quality}`, {
  waitUntil: 'domcontentloaded',
  timeout: 120000,
})
await p.waitForFunction(() => window.R && window.atx, null, { polling: 100, timeout: 600000 })
const armoury = Object.keys(JSON.parse(await readFile(new URL('../src/data/gear.json', import.meta.url), 'utf8')).weapons)
const w = await p.evaluate(async (armoury) => {
  const r = atx.game.renderer
  const programs = () => r.info.programs.map((x) => x.cacheKey)
  // Frames as they come, the graphics card's work included.
  const watch = async (count) => {
    const before = new Set(programs()),
      ms = []
    for (let i = 0, last = performance.now(); i < count; i++) {
      await new Promise(requestAnimationFrame)
      r.getContext().finish()
      ms.push(Math.round(performance.now() - last))
      last = performance.now()
    }
    const late = programs().filter((x) => !before.has(x))
    // Whose they are, for those still in the scene.
    const whose = new Map()
    atx.game.scene.traverse((o) => {
      for (const m of [o.material].flat()) {
        const key = m && r.properties.get(m).currentProgram?.cacheKey
        if (key && !whose.has(key)) whose.set(key, `${o.type} ${o.name || o.parent?.name || o.parent?.type} ${m.type} ${m.name}`)
      }
    })
    return {
      late: late.length,
      first: ms.slice(0, 6),
      worst: Math.max(...ms),
      names: late.map((x) => `[${whose.get(x) ?? '?'}] ${x.slice(-90).replace(/\s+/g, ' ')}`),
    }
  }
  const made = r.info.programs.length
  atx.play()
  const street = await watch(90)
  const p = atx.sim.state.players[atx.local],
    near = (v) => Math.hypot(v.x - p.x, v.z - p.z)
  const car = atx.sim.state.vehicles
    .filter((v) => v.name === 'Sedan')
    .sort((a, b) => near(a) - near(b))[0]
  Object.assign(p, { x: car.x, y: car.y, z: car.z, vehicle: car.id })
  car.driver = p.id
  const wheel = await watch(60)
  // Every weapon in turn, in the hand and fired once.
  car.driver = undefined
  p.vehicle = undefined
  const guns = { late: 0, worst: 0, names: [] }
  for (const name of armoury) {
    p.gear[p.slot] = { name, ammo: 9, reserve: 90 }
    atx.sim.fx?.('shot', p, name)
    const seen = await watch(8)
    guns.late += seen.late
    guns.worst = Math.max(guns.worst, seen.worst)
    guns.names.push(...seen.names.map((x) => name + ' ' + x))
  }
  return {
    ready: Math.round(R),
    made,
    street,
    wheel,
    guns,
    long: L.filter((x) => x[1] > 300).slice(0, 14),
    draws: atx.stats(),
  }
}, armoury)
const names = [...w.street.names.map((x) => 'street ' + x), ...w.wheel.names.map((x) => 'wheel ' + x), ...w.guns.names]
delete w.guns.names
delete w.street.names
delete w.wheel.names
console.log('START ' + label + ' ' + quality + ' ' + JSON.stringify(w))
if (process.env.NAMES) console.log(names.join('\n'))
if (errs.length) console.log('ERR', [...new Set(errs)].slice(0, 5))
if (shot) await p.screenshot({ path: shot })
await b.close()
srv.close()
