// What a shot or a blow looks like as it is played, first person and with the
// interface, from the built game:
//   node bench/gunfight.mjs <dist> <out prefix> [--scenes=shell,far,head] [--quality=High] [--hour=10]
// Each scene sets the infected out, does one thing, and keeps the frames named
// for it: <out>-<scene>-<nn>.jpg. PHONE=1 draws a phone held sideways, PHONE=2
// upright. An older build plays the same scenes without what it doesn't know.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, ...flags] = process.argv.slice(2)
const o = Object.fromEntries(flags.map((f) => f.replace(/^--/, '').split('=')).map(([k, v]) => [k, v ?? true]))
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
const phone = { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
const p = await b.newPage(process.env.PHONE === '1' ? { viewport: { width: 844, height: 390 }, ...phone } : process.env.PHONE === '2' ? { viewport: { width: 390, height: 844 }, ...phone } : { viewport: process.env.CANVAS ? { width: 800, height: 450 } : { width: 1280, height: 720 } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
p.on('console', (m) => m.type() === 'error' && console.log('LOG', m.text().slice(0, 300)))
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${o.quality ?? 'High'}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.evaluate(async (o) => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 2500))
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game, X = -170, Z = 420, face = 0.32
  s.infiltration = false
  const fleet = s.vehicles
  s.vehicles = s.vehicles.filter((v) => Math.hypot(v.x - X, v.z - Z) > 60)
  const mags = { Pistol: 16, Shotgun: 7, Rifle: 30, Revolver: 6 }
  let n = 0, act = () => ({}), who = []
  const at = (ahead, side) => { const x = X + Math.sin(face) * ahead + Math.cos(face) * side, z = Z - Math.cos(face) * ahead + Math.sin(face) * side; return { x, z, y: sim.ground(x, z) } }
  const stage = (gun, list, hour) => {
    s.hours = hour ?? +(o.hour ?? 10)
    if (hour === undefined) G.only = 'clear'
    s.shots = []; s.pickups = []; s.lures = []
    Object.assign(P, { x: X, z: Z, y: sim.ground(X, Z), yaw: face, pitch: 0, inside: '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0, slot: 0, reload: 0, cooldown: 0, kills: 0 })
    delete P.brace; delete P.recoil; delete P.strike
    P.gear = [{ name: gun, ammo: mags[gun] ?? 6, reserve: (mags[gun] ?? 0) * 4 }]
    // Nothing left lying from the scene before.
    for (const s of G.effects.scars.pool) s.life = 0
    s.zombies = []
    who = list.map(([ahead, side, kind = 'shambler', look]) => Object.assign(sim.spawn(at(ahead, side), '', kind), { yaw: face + Math.PI, alert: 30, tx: X, tz: Z, ...(look === undefined ? {} : { look }) }))
    sim.awake = [...s.zombies]
    sim.stale = true
    G.city.stream(X, Z, 3, true)
    n = 0
  }
  // Looks at a height on one of them, as someone aiming would be by now.
  const aimed = (m, h) => { const d = Math.hypot(m.x - P.x, m.z - P.z); return { yaw: Math.atan2(m.x - P.x, P.z - m.z), pitch: Math.atan2(m.y + h - P.y - 1.62, d) } }
  const first = () => who.filter((m) => m.hp > 0).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]
  const eye = (h) => { const m = first(); return m ? aimed(m, h) : { yaw: P.yaw, pitch: P.pitch } }
  // Each with a look of their own, so that two builds show the same people.
  const cast = [5, 9, 2, 11, 17, 7, 19, 1], dressed = (list) => list.map(([a, b], i) => [a, b, 'shambler', cast[i % 8]])
  const pack = dressed([[3.4, 0.1], [4.3, -1], [4.8, 0.9], [6, -0.2], [7, 1.6], [7.6, -1.7], [9, 0.4], [11, -0.8]])
  const close = dressed([[1.4, 0], [1.55, -0.75], [1.6, 0.75], [4, 0.2]])
  const lot = dressed([[9, -3], [10, 2.5], [12, -5], [13, 4], [15, -1], [16, 5], [18, -4], [19, 1]])
  const still = (yaw, pitch) => ({ yaw, pitch })
  const stand = (x, z, up) => { Object.assign(P, { x, z, y: sim.ground(x, z) + up }); G.city.stream(x, z, 3, true); G.city.stream(-300, 800, 3, true) }
  let held
  window.scenes = {
    // One shell into a pack a few steps off.
    shell: { keep: [1, 3, 6, 10, 18, 40], go() { stage('Shotgun', pack); act = (t) => (t < 30 ? eye(1.25) : { ...(held ??= eye(1.25)), fire: t === 30 }) }, from: 30 },
    // The same shell down the street.
    far: { keep: [1, 8, 20, 60], go() { stage('Shotgun', dressed([[26, 0], [27, -1.2], [27.5, 1.1], [29, 0.3], [30, -0.8], [31, 1.4]])); act = (t) => ({ ...(t < 30 ? eye(1.2) : (held ??= eye(1.2))), aim: true, fire: t === 30 }) }, from: 30 },
    head: { keep: [1, 3, 6, 10, 18, 40], go() { stage('Pistol', dressed([[4, 0], [8, -1.6], [9, 1.4]])); act = (t) => (t < 30 ? eye(1.58) : { ...(held ??= eye(1.58)), fire: t === 30 }) }, from: 30 },
    body: { keep: [1, 3, 6, 10, 18, 40], go() { stage('Pistol', [[5.5, 0], [8, -1.6], [9, 1.4]]); act = (t) => (t < 30 ? eye(1.15) : { ...(held ??= eye(1.15)), fire: t === 30 }) }, from: 30 },
    // A round into the shoulder, for where the blood leaves.
    side: { keep: [1, 4, 8, 14], go() { stage('Revolver', dressed([[3.2, 0]])); act = (t) => (t < 30 ? eye(1.25) : { ...(held ??= (() => { const e = eye(1.25); return { ...e, yaw: e.yaw - 0.075 } })()), fire: t === 30 }) }, from: 30 },
    // Two minutes of trigger, for what it costs: the counts go with the scene's line.
    cost: { keep: [420], go() { stage('Shotgun', Array.from({ length: 30 }, (_, i) => [3 + i * 0.5, ((i * 7) % 9) * 0.6 - 2.4, 'shambler', cast[i % 8]])); act = (t) => { P.gear[0].ammo = 7; return { ...eye(1.2), fire: t % 40 === 0 } } }, from: 0 },
    // Three on top of a reload.
    shove: { keep: [0, 4, 8, 14, 26, 50], go() { stage('Pistol', close); act = (t) => ({ yaw: face, pitch: -0.05, shove: t === 14 }) }, from: 14 },
    reshove: { keep: [0, 4, 8, 14, 26, 50], go() { stage('Pistol', close); P.gear[0].ammo = 0; act = (t) => ({ yaw: face, pitch: -0.05, reload: t === 2, shove: t === 24 }) }, from: 24 },
    butt: { keep: [0, 4, 8, 14, 26, 50], go() { stage('Shotgun', close); act = (t) => ({ yaw: face, pitch: -0.05, shove: t === 14 }) }, from: 14 },
    bat: { keep: [1, 10, 16, 22, 34, 60], go() { stage('Baseball bat', [[2, 0], [2.2, -0.9], [2.3, 0.9], [4, 0]]); act = (t) => ({ ...eye(1.5), fire: t === 12 }) }, from: 12 },
    // Thrown past a crowd after dark.
    bomb: { keep: [30, 110, 170, 250, 330, 384, 392, 420], go() { stage('Pipe bomb', lot, 21); act = (t) => ({ yaw: face, pitch: -0.1, fire: t === 2 }) }, from: 0 },
    crackers: { keep: [30, 90, 130, 170, 300, 480], go() { stage('Fireworks', lot, 21); act = (t) => ({ yaw: face, pitch: -0.12, fire: t === 2 }) }, from: 0 },
    // The pictures in the README, a step or two past the plain cases above.
    dusk: { keep: [2, 6, 9], go() { stage('Shotgun', dressed([[2.7, -0.1], [3.3, -1.3], [3.6, 1.2], [4.8, 0.3], [5.2, -2.2], [6.2, 2], [7.5, -0.8], [8.5, 1.1], [10, -2.6], [11, 0.2], [12, 2.4], [14, -1.2]]), 18.3); act = (t) => (t < 30 ? eye(1.35) : { ...(held ??= eye(1.35)), fire: t === 30 }) }, from: 30 },
    street: { keep: [60, 100], go() { stage('Pistol', Array.from({ length: 70 }, (_, i) => [5 + i * 0.55, ((i * 13) % 17) * 0.9 - 7.2, i % 9 ? 'shambler' : 'runner', (i * 7) % 23]), 21.5); act = () => ({ yaw: face, pitch: -0.02, aim: false }) }, from: 0 },
    maw: { keep: [20, 50, 80, 110], go() { stage('Rifle', [[9, -0.4, 'gorger'], ...dressed([[7, 3.4], [9, -4], [13, 4.5], [14, -3]])], 17.2); const g = who[0]; g.mass = 14; act = () => { const e = aimed(g, 1.6); return { yaw: e.yaw + 0.16, pitch: e.pitch } } }, from: 0 },
    // From the Grackle, above the lake.
    lake: { keep: [40], go() {
      stage('Pistol', []); s.hours = 17.2; stand(-500, 1330, 55)
      const v = fleet.find((v) => v.name === 'Grackle')
      if (!s.vehicles.includes(v)) s.vehicles.push(v)
      Object.assign(v, { x: P.x, z: P.z, y: P.y, driver: P.id }); Object.assign(v.air, { landed: false, battery: 1, vx: 0, vy: 0, vz: 0 })
      P.vehicle = v.id
      act = () => still(0, -0.08)
    }, from: 0 },
    // An officer with rounds on him, near and from a way off.
    rounds: { keep: [150, 210], go() {
      stage('Pistol', [[3.5, 0.2, 'shambler', 14], [6, -1.4, 'shambler', 23], [9, 1.6, 'shambler', 24]])
      for (const m of who) { m.hp = 0.5; m.stun = 9 }
      act = (t) => { if (t < 90 && t % 30 === 5) { P.cooldown = 0; return { ...eye(1.2), fire: true } } if (t === 100 && !s.pickups.length && sim.spill) for (const m of who) s.pickups.push({ id: 'r' + m.id, x: m.x + 0.5, y: m.y, z: m.z + 0.2, name: 'Rounds', inside: '', until: s.tick + 7000 }); return t < 160 ? still(face, -0.3) : still(face + 0.05, -0.62) }
    }, from: 0 },
    // The dead a minute and a half on, after a lot more shooting at the road.
    pools: { keep: [5700], skip: 4, go() {
      stage('Rifle', dressed([[3, -1.5], [4, 1], [5.5, -0.4], [6.5, 2], [7.5, -2.4], [9, 0.6], [10, -1.4], [11, 2.2]]))
      act = (t) => { P.gear[0].ammo = 30; if (t < 900) return { ...eye(1.25), aim: true, fire: t % 8 === 0 && !!first() } ; return t < 3800 ? { yaw: face + 0.9 * Math.sin(t / 90), pitch: -0.22, fire: true } : still(face, -0.26) }
    }, from: 0 },
  }
  let skip = 1, spent = [], calls = 0
  window.cost = () => { const a = spent.sort((x, y) => x - y), r = { calls, mid: +a[a.length >> 1]?.toFixed(2), slow: +a[Math.floor(a.length * 0.95)]?.toFixed(2), load: G.effects.load }; spent = []; calls = 0; return r }
  window.begin = (name) => { held = undefined; skip = scenes[name].skip ?? 1; scenes[name].go(); return { keep: scenes[name].keep, from: scenes[name].from } }
  window.run = (k) => {
    for (let i = 0; i < k; i += skip) {
      const e = []
      // Long waits are drawn only now and then, with everything that happened.
      for (let j = 0; j < skip; j++) {
        if (P.hp < 60) P.hp = 100
        e.push(...sim.step({ [P.id]: act(n) }))
        n++
      }
      const t0 = performance.now()
      G.draw(sim, P, skip / 60, e)
      spent.push(performance.now() - t0)
      calls = Math.max(calls, G.renderer.info.render.calls)
      atx.hud({}, e)
    }
    return n
  }
}, o)
// CANVAS=1 takes the picture without the interface, for a slow machine.
const pic = async (name) =>
  writeFile(name, process.env.CANVAS
    ? Buffer.from((await p.evaluate(() => { const G = atx.game; G.draw(atx.sim, atx.sim.state.players[atx.local], 1e-4, []); return document.querySelector('#world').toDataURL('image/jpeg', 0.9) })).split(',')[1], 'base64')
    : await p.screenshot({ type: 'jpeg', quality: 90 }))
for (const name of (o.scenes ?? 'shell,far,head,shove').split(',')) {
  const t0 = Date.now(), { keep, from } = await p.evaluate((x) => begin(x), name)
  let now = 0
  if (o.only) keep.splice(0, keep.length, ...o.only.split(',').map(Number))
  for (const [i, k] of keep.entries()) {
    const to = from + k + 1
    while (now < to) now = await p.evaluate((k) => run(k), Math.min(120, to - now))
    await pic(`${out}-${name}-${String(i).padStart(2, '0')}.jpg`)
  }
  console.log(name, Date.now() - t0, 'ms', JSON.stringify(await p.evaluate(() => { const s = atx.sim.state, P = s.players[atx.local]; return { kills: P.kills, hp: Math.round(P.hp), alive: s.zombies.filter((m) => m.hp > 0).length, pickups: s.pickups.length, ...cost() } })))
}
await b.close()
srv.close()
