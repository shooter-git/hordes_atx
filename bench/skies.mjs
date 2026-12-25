// The same places under every sky (src/skyMood.ts), from the built game:
//   node bench/skies.mjs <dist> <out dir> <quality> [scene,scene] [mood,mood]
// Scenes: street, dusk, night, lake, roof, near, south, under. PHONE=1 draws a phone's screen.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, quality = 'High', scenes = 'street,lake', moods = 'clear,broken,overcast,smoke,fog,storm'] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' }
const srv = createServer(async (q, r) => {
  try {
    const u = new URL(q.url, 'http://x').pathname, f = join(dist, u === '/' ? 'index.html' : decodeURIComponent(u)), d = await readFile(f)
    r.setHeader('content-type', types[extname(f)] || 'application/octet-stream')
    r.end(d)
  } catch { r.statusCode = 404; r.end() }
}).listen(0, '127.0.0.1')
await new Promise((r) => srv.once('listening', r))
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const p = await b.newPage(process.env.PHONE ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 720 } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
p.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text().slice(0, 400)))
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.evaluate(async () => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 3000))
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game, all = s.zombies
  s.infiltration = false
  let next = 1
  const crowd = (list, yaw) => {
    const proto = all.find((z) => z.kind === 'shambler' && !z.inside)
    s.zombies = list.map(([ahead, side, kind = 'shambler'], i) => {
      const x = P.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side, z = P.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side
      return Object.assign(structuredClone(proto), { id: 'z9' + next++, kind, x, z, y: sim.ground(x, z), yaw: yaw + Math.PI + ((i % 3) - 1) * 0.3, speed: 1.1, hp: 60, dead: 0, roof: '', look: undefined })
    })
    sim.awake = [...s.zombies]
    sim.stale = true
  }
  const some = [[7, -2], [11, 1.5, 'runner'], [16, -4], [22, 3], [30, -1], [30, 5], [42, 2], [55, -3], [70, 1], [90, 4], [120, -2]]
  const stand = (x, z, yaw, hour, o = {}) => {
    s.hours = hour
    s.zombies = all
    Object.assign(P, { x, z, y: sim.ground(x, z) + (o.up ?? 0), yaw, pitch: o.pitch ?? 0, inside: '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0 })
    G.city.stream(x, z, 3, true)
    sim.awake = [...s.zombies]
  }
  const places = {
    street: () => { stand(-170, 420, 0.32, 10); crowd(some, 0.32) },
    dusk: () => { stand(-170, 420, 0.32, 17.25); crowd(some, 0.32) },
    night: () => { stand(-170, 420, 0.32, 21); crowd(some, 0.32) },
    // Over the water below the Congress Avenue bridge, toward the sun.
    lake: () => { stand(-370, 1520, 2.48, 14); P.y = 7; crowd([], 0) },
    // Well under a roof: a garage or a deck.
    under: () => {
      const over = (x, z) => sim.support(x, z, Infinity).y > sim.ground(x, z, 0) + 3
      for (let x = -600; x < 600; x += 8)
        for (let z = 0; z < 1200; z += 8)
          if ([[0, 0], [11, 11], [-11, 11], [11, -11], [-11, -11]].every(([a, b]) => over(x + a, z + b)) && !sim.blocked?.(x, z, 1)) {
            stand(x, z, 0.32, 14)
            P.y = sim.ground(x, z, 0)
            crowd([], 0)
            return
          }
      throw new Error('no roof found')
    },
    south: () => { stand(-170, 420, 0.32 + Math.PI, 14); crowd(some, 0.32 + Math.PI) },
    roof: () => { stand(-170, 420, 0.32, 10, { up: 70, pitch: -0.12 }); crowd(some, 0.32) },
    near: () => { stand(-170, 420, 0.32, 10); crowd([[3.2, -1], [3.8, 1.1], [5, 0]], 0.32) },
  }
  window.picture = (place, only) => {
    places[place]()
    G.only = only
    for (let i = 0; i < 30; i++) G.draw(sim, P, 1 / 30, [])
    const c = document.querySelector('#world'), k = Object.assign(document.createElement('canvas'), { width: 1280, height: Math.round((1280 * c.height) / c.width) })
    k.getContext('2d').drawImage(c, 0, 0, k.width, k.height)
    return k.toDataURL('image/jpeg', 0.92)
  }
})
for (const place of scenes.split(','))
  for (const mood of moods.split(',')) {
    const r = await p.evaluate(([a, b]) => picture(a, b), [place, mood])
    await writeFile(`${out}/${place}-${mood}.jpg`, Buffer.from(r.split(',')[1], 'base64'))
  }
await b.close()
srv.close()
