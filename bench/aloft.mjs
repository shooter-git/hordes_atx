// The open craft in the built game, played under the real rules with the real
// interface on the screen:
//   node bench/aloft.mjs <dist> <output directory> <Low|Medium|High|Ultra> [scene...]
// Scenes: wing wing-night wing-phone roof roof-night walk balloon balloon-night balloon-phone.
// `film` steps a scene at thirty frames a second into <scene>.webm: film:wing.
// FFMPEG names the encoder (Playwright's own will do); ATX_GPU=1 draws on a
// real graphics card. The scripts are in aloft-scenes.mjs.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { readFile, mkdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { scenes } from './aloft-scenes.mjs'
// VIEWS='name:x,y,z,yaw,pitch,hour;...' adds stills of the empty city to `views`.
if (process.env.VIEWS)
  scenes.views = {
    begin: '0',
    shots: Object.fromEntries(process.env.VIEWS.split(';').map((v) => [v.split(':')[0], `(async () => { document.getElementById('hud').hidden = true; for (let i = 0; i < 3; i++) { atx.view(${v.split(':')[1]}); await atx.skyline(); document.getElementById('hud').hidden = true } })()`])),
  }

const [dist, out, quality = 'High', ...wanted] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.gltf': 'model/gltf+json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.webp': 'image/webp' }
const server = createServer(async (q, r) => {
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
await new Promise((r) => server.once('listening', r))
const browser = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
for (const entry of wanted.length ? wanted : Object.keys(scenes)) {
  const filming = entry.startsWith('film:'),
    name = entry.replace('film:', ''),
    scene = scenes[name]
  if (!scene) throw Error('No scene ' + name)
  const phone = scene.phone
  const page = await browser.newPage({
    viewport: phone ? { width: phone[0], height: phone[1] } : filming ? { width: 1280, height: 720 } : { width: 1600, height: 900 },
    ...(phone ? { deviceScaleFactor: 2, isMobile: true, hasTouch: true } : {}),
  })
  page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
  page.on('console', (m) => {
    if (m.type() === 'error' || /shader|program/i.test(m.text())) console.log('CON', m.text().slice(0, 600))
  })
  await page.addInitScript((touch) => {
    localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
    let frozen = false
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (frozen ? 0 : raf(f))
    window.freeze = () => (frozen = true)
    window.touching = touch
  }, !!phone)
  await page.goto(`${process.env.SITE ?? `http://127.0.0.1:${server.address().port}/`}?debug=1&quality=${phone ? 'Low' : quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
  await page.evaluate(async () => {
    atx.play()
    await atx.game.ready
    await atx.skyline().catch(() => {})
    atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
    await new Promise((r) => setTimeout(r, 4500))
    await atx.game.horde.menagerie?.loading
    freeze()
    const sim = atx.sim
    window.S = sim.state
    window.P = S.players[atx.local]
    S.infiltration = false
    S.nextWave = 1e9
    sim.sight = 400
    window.proto = { ...structuredClone(S.zombies.find((z) => z.kind === 'shambler' && !z.inside)), roof: '' }
    // n ticks of one command, all drawn, with the interface over them.
    window.live = (n, c = {}) => {
      const pad = { touch: touching, pad: false }
      for (let i = 0; i < n; i++) {
        const events = sim.step({ [P.id]: { assist: touching, ...c } })
        atx.game.draw(sim, P, 1 / 60, events)
        atx.hud(pad, events)
      }
    }
    // The world from a place of its own, without the hands or the interface.
    // n frames first let the streaming city and the eye settle there.
    const hud = document.getElementById('hud'),
      hands = atx.game.hands,
      update = hands.update
    window.look = async (x, y, z, tx, ty, tz, n = 3) => {
      const yaw = Math.atan2(tx - x, z - tz),
        pitch = Math.atan2(ty - y, Math.hypot(tx - x, tz - z))
      const eye = { ...structuredClone(P), x, y: y - 1.62, z, yaw, pitch, vehicle: '', seat: '', roof: 'sky', inside: '', speed: 0 }
      hud.style.visibility = 'hidden'
      hands.update = () => (hands.visible = false)
      for (let i = 0; i < n; i++) {
        atx.game.draw(sim, eye, 1 / 60, window.bang?.splice(0) ?? [])
        if (i < 2 && n < 9) await atx.skyline().catch(() => {})
      }
      hands.update = update
    }
    window.show = () => (hud.style.visibility = '')
    // Ticks of the rules alone, to get somewhere.
    window.skip = (n, c = {}) => {
      for (let i = 0; i < n; i++) sim.step({ [P.id]: c })
    }
    window.hold = (name, ammo = 30, reserve = 120) => {
      P.gear[P.slot] = { name, ammo, reserve }
      P.reload = P.cooldown = 0
    }
    window.body = (x, z, more = {}) => ({ ...structuredClone(proto), id: 'w' + Math.round(x * 10) + '.' + Math.round(z * 10), x, z, y: sim.ground(x, z), tx: x, tz: z, yaw: 0, speed: 0, attack: 0, hit: 0, hp: 60, dead: 0, alert: 0, ...more })
    window.street = document.getElementById('home')
    street.hidden = true
  })
  await page.evaluate(scene.begin)
  if (filming) {
    const enc = spawn(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', process.env.CRF || '27', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/${name}.webm`], { stdio: ['pipe', 'inherit', 'inherit'] })
    const done = new Promise((r) => enc.on('close', r))
    for (let i = 0; i < scene.seconds * 30; i++) {
      await page.evaluate(`(${scene.film})(${i / 30})`)
      enc.stdin.write(await page.screenshot({ type: 'jpeg', quality: 92 }))
    }
    enc.stdin.end()
    console.log('film', name, await done)
  } else
    for (const [label, step] of Object.entries(scene.shots)) {
      if (process.env.ONLY && !process.env.ONLY.split(",").some((n) => label.startsWith(n))) continue
      const said = await page.evaluate(step)
      await page.screenshot({ path: `${out}/${name}-${label}.png` })
      console.log(name, label, JSON.stringify(said ?? null))
    }
  await page.close()
}
await browser.close()
server.close()
