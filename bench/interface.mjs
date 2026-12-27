// Every menu and the display in play, from the built game:
//   node bench/interface.mjs <dist> <out dir> <menus|play> [wide|phone]
// menus: the menu's screens and the wait, without ever loading the city.
// play: a run's display, scene by scene (a graphics card helps: ATX_GPU=1).
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, what = 'menus', only] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.webp': 'image/webp' }
let held = []
const srv = createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x').pathname
  // The menus alone: the city never comes.
  if (what === 'menus' && /^\/data\//.test(u)) return void held.push(r)
  try {
    const d = await readFile(join(dist, u === '/' ? 'index.html' : decodeURIComponent(u)))
    r.setHeader('content-type', types[extname(u === '/' ? '.html' : u)] || 'application/octet-stream')
    if (u === '/') r.setHeader('content-type', 'text/html')
    r.end(d)
  } catch { r.statusCode = 404; r.end() }
}).listen(0, '127.0.0.1')
await new Promise((r) => srv.once('listening', r))
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
// BRIEF=1 leaves out what only the newer interface has.
const brief = !!process.env.BRIEF
const t0 = Date.now(),
  log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1), ...a)
const sizes = { wide: [['1280', 1280, 720]], phone: [['844', 844, 390], ['390', 390, 844]] }
for (const kind of only ? [only] : ['wide', 'phone']) {
  const phone = kind === 'phone',
    [, width, height] = sizes[kind][0],
    ctx = await b.newContext(phone ? { viewport: { width, height }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width, height } }),
    p = await ctx.newPage()
  p.on('pageerror', (e) => log('ERR', e.message.slice(0, 300)))
  await p.addInitScript(() => localStorage.getItem('atx-prefs') ?? localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: 0 })))
  const shot = async (name) => {
      for (const [size, w, h] of sizes[kind]) {
        if (sizes[kind].length > 1) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(what === 'play' ? 500 : 250) }
        await p.screenshot({ path: join(out, `${size}-${name}.jpg`), type: 'jpeg', quality: 88 })
      }
      if (sizes[kind].length > 1) await p.setViewportSize({ width, height })
    },
    press = (id) => p.evaluate((id) => document.getElementById(id)?.click(), id),
    wait = (ms) => p.waitForTimeout(ms),
    url = `http://127.0.0.1:${srv.address().port}/?debug=1`
  if (what === 'menus') {
    await p.goto(url, { waitUntil: 'commit' })
    await p.waitForSelector('#menu button', { timeout: 60000 })
    await p.evaluate(() => document.fonts.ready)
    await wait(700)
    await shot('menu')
    for (const id of ['roles', 'starts', 'outbreak', 'settings', 'controls']) {
      await press(id)
      await wait(id === 'controls' ? 900 : 300)
      await shot(id)
      await press('back')
      await wait(100)
    }
    await press('play')
    await wait(2500)
    await shot('wait')
    await press('roles')
    await wait(400)
    await shot('wait-roles')
  } else {
    await p.goto(url + '&teach=1' + (phone ? '' : '&quality=High'), { waitUntil: 'commit' })
    await p.waitForSelector('#menu button', { timeout: 60000 })
    await wait(300)
    await press('play')
    const seen = []
    for (let i = 0; await p.evaluate(() => document.querySelector('#hud').hidden); i++) {
      seen.push([(Date.now() - t0) / 1000, await p.evaluate(() => [document.querySelector('#play')?.textContent, document.querySelector('#wait b')?.style.transform])])
      await wait(500)
      if (Date.now() - t0 > 110000) throw Error('never started')
    }
    log('in play')
    await writeFile(join(out, `wait-${kind}.json`), JSON.stringify(seen))
    const act = (f, a) => p.evaluate(f, a)
    await act(() => {
      window.s = atx.sim.state
      window.P = s.players[atx.local]
      window.D = (m) => Math.hypot(m.x - P.x, m.z - P.z)
      // What a step of the run is to tell of: the display hears it with the rest.
      let extra
      const step = atx.sim.step
      atx.sim.step = function (...a) { const all = step.apply(this, a); if (extra) { this.fx(...extra); extra = undefined } return this.events ?? all }
      window.tell = (...e) => (extra = e)
      // The run after someone was taken out of it, or put somewhere else.
      window.roll = () => { const on = new Set(s.zombies); atx.sim.awake = atx.sim.awake.filter((m) => on.has(m)); atx.sim.stale = true }
      // Nobody walks in on a picture.
      window.quiet = (r = 45) => { for (const m of s.zombies) if (m.hp > 0 && D(m) < r) Object.assign(m, { hp: 0, dead: 99 }); s.zombies = s.zombies.filter((m) => m.hp > 0); roll(); P.hp = 100 }
      window.sector = () => s.sectors.reduce((a, b) => (D(a) <= D(b) ? a : b))
      window.nearest = (m) => s.sectors.reduce((a, b) => (Math.hypot(a.x - m.x, a.z - m.z) <= Math.hypot(b.x - m.x, b.z - m.z) ? a : b))
      window.doors = new Map(atx.sim.access.map((a) => [a.id, a.door]))
      window.thin = (n) => { const a = sector(); let k = 0; s.zombies = s.zombies.filter((m) => nearest(doors.get(m.inside) ?? m) !== a || (m.kind !== 'drowned' && D(m) > 25 && k++ < n)); roll() }
    })
    await wait(1500)
    await shot('first')
    // Every lesson learnt, with the keys and thumbs it takes, and back to the start.
    if (!brief) {
      await act(() => { quiet(); window.from = { x: P.x, y: P.y, z: P.z, yaw: P.yaw } })
      const run = 1800
      if (phone) {
        const box = await p.locator('#stick').boundingBox(), cdp = await ctx.newCDPSession(p), at = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] })
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: at.x, y: at.y - 60 }] })
        await wait(run)
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      } else {
        await p.keyboard.down('KeyW')
        await p.keyboard.down('ShiftLeft')
        await wait(run)
        await p.keyboard.up('ShiftLeft')
        await p.keyboard.up('KeyW')
      }
      await act(async () => {
        const till = async (word) => { for (let i = 0; i < 400 && !word.test(document.querySelector('#lesson').textContent); i++) await new Promise(requestAnimationFrame) }
        tell('shot', P)
        await till(/reload/i)
        P.gear[P.slot].ammo = 5
        await new Promise((r) => setTimeout(r, 1200))
        P.reload = 0.2
        await new Promise((r) => setTimeout(r, 600))
        Object.assign(P, from)
        P.gear[P.slot].ammo = 16
      })
      if (phone) await p.tap('#touch .map'); else await p.keyboard.press('KeyM')
      await wait(600)
      await press('back')
      log('taught', await act(() => document.querySelector('#lesson').textContent))
    }
    // At rest: the crowds are there, the hands are still.
    await wait(brief ? 2000 : phone ? 7000 : 9000)
    await act(() => quiet(20))
    await wait(3000)
    await shot('rest')
    await act(() => {
      quiet(9)
      const yaw = P.yaw, some = s.zombies.filter((m) => m.hp > 0 && !m.inside && !m.roof && (m.kind === 'shambler' || m.kind === 'runner')).slice(0, 7)
      ;[[7, -1.6], [9, 1.2], [11, -3], [13, 2.4], [16, -0.6], [19, 3], [22, -4]].forEach(([a, r], i) => { const m = some[i]; if (m) Object.assign(m, { x: P.x + Math.sin(yaw) * a + Math.cos(yaw) * r, z: P.z - Math.cos(yaw) * a + Math.sin(yaw) * r, y: P.y, yaw: yaw + Math.PI, alert: 9, tx: P.x, tz: P.z }) })
      roll()
      Object.assign(P, { hp: 58 }); P.gear[P.slot].ammo -= 6
    })
    await wait(300)
    await shot('fight')
    if (!brief) {
      // The map, opened in the middle of a fight.
      if (phone) await p.tap('#touch .map'); else await p.keyboard.press('KeyM')
      await wait(700)
      await shot('map-fight')
      await press('back')
    }
    await act(() => { quiet(60); P.gear[P.slot].ammo = 3; P.gear[P.slot].reserve = 0; P.hp = 34 })
    await wait(700)
    if (!brief) {
      await shot('last-rounds')
      await act(() => { P.gear[P.slot].ammo = 0 })
      await wait(700)
      await shot('dry')
    }
    await act(() => { quiet(); P.gear[P.slot].ammo = 12; P.gear[P.slot].reserve = 128; P.kills = 90; thin(9) })
    await wait(brief ? 800 : 8000)
    await shot('few')
    await act(() => thin(0))
    for (const [n, ms] of [[1, 250], [2, 500], [3, 900], [4, 2700]]) { await wait(ms); if (brief ? n === 3 : !phone || n !== 1) await shot('clear-' + n) }
    await act(() => {
      const v = s.vehicles.filter((v) => v.hp > 0 && !v.air && !v.wing && !v.bag && /Police|Sedan|SUV|Truck/i.test(v.name)).sort((a, b) => D(a) - D(b))[0], q = atx.sim.free(v.x + 2.6, v.z + 1)
      Object.assign(P, { x: q.x, y: q.y, z: q.z, yaw: Math.atan2(v.x - q.x, q.z - v.z), pitch: -0.05 })
      atx.bind(atx.local); quiet(30)
    })
    await wait(900)
    await act(() => quiet(30))
    await shot('car')
    // New ones breaking in, a few blocks off.
    await act(() => {
      const q = atx.sim.free(63.5, 860)
      Object.assign(P, { x: q.x, y: q.y, z: q.z, yaw: Math.PI + 0.32, pitch: 0 })
      atx.bind(atx.local); quiet(40)
    })
    await wait(3500)
    await act(() => { quiet(40); const w = [256, 1188]; s.waves--; tell('spawn', { id: 'wave', x: w[0], y: P.y, z: w[1] }) })
    await wait(500)
    await shot('breach')
    await act(() => { s.hours = 21.2; quiet(30) })
    if (!brief) {
      await wait(6500)
      await act(() => quiet(20))
      await shot('night')
    }
    await act(() => { s.hours = 10.4; thin(12) })
    await wait(400)
    await act(() => atx.menu?.('map') ?? (document.querySelector('#touch .map') || {}).click?.())
    if (await act(() => document.querySelector('#overlay').hidden)) { if (phone) await p.tap('#touch .map'); else await p.keyboard.press('KeyM') }
    await wait(900)
    await shot('map')
    await press('back')
    await wait(400)
    await act(() => atx.pause())
    await wait(400)
    await shot('pause')
    if (!brief) {
      await press('controls')
      await wait(700)
      await shot('controls')
      await press('back')
      await wait(200)
    }
    await press('resume')
    await wait(300)
    await act(() => { s.waves = 0; s.zombies = []; roll(); s.streak = 14.2 })
    await wait(brief ? 800 : 7500)
    await shot('hold')
  }
  log(kind, 'done')
  await ctx.close()
}
await b.close()
for (const r of held) r.destroy()
srv.close()
process.exit(0)
