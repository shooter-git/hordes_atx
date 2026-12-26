// The same infected in the same places, from any built game, to judge how the
// bodies look: at rest, close, in a crowd, crawling, and coming out of the dark.
//   node bench/bodies.mjs <dist> <out dir> <quality> <scene-hour,scene-hour>
// Scenes: rest, near, faces, arms, row, crowd, mob, crawl, shot, legs, side, approach,
// swap (the same seven at any distance, to see far bodies change into near ones) and
// chase, which is played and not posed: it writes an .mjpeg, 15 frames a second. Hours
// past 24 are later days: 22 has street lamps, 46 is after the grid fails.
// PHONE=1 draws a phone's screen. It prints what a frame of each scene costs.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, quality = 'High', scenes = 'rest-10'] = process.argv.slice(2)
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
const p = await b.newPage(process.env.PHONE ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1600, height: 900 } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
p.on('console', (m) => (m.type() === 'error' || /shader|program/i.test(m.text())) && console.log('LOG', m.text().slice(0, 900)))
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
  // The id that wears a look, the nth of them.
  const h = (s) => { let h = 27; for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return h >>> 0 }
  window.idOf = (look, nth = 0) => { for (let i = 1; ; i++) if (h('e' + i) % 24 === look && !nth--) return 'e' + i }
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 150000 })
await p.evaluate(async () => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 4000))
  await atx.game.horde.menagerie?.loading
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game, turn = 0.02
  s.infiltration = false
  const base = { x: P.x, z: P.z, yaw: P.yaw }
  const model = structuredClone(s.zombies.find((z) => z.kind === 'shambler' && !z.inside))
  const one = (id, ahead, side, more = {}) => {
    const x = base.x + Math.sin(base.yaw) * ahead + Math.cos(base.yaw) * side, z = base.z - Math.cos(base.yaw) * ahead + Math.sin(base.yaw) * side
    return { ...structuredClone(model), id, x, z, y: sim.ground(x, z), roof: '', look: undefined, yaw: base.yaw + Math.PI, speed: 0, attack: 0, hit: 0, hp: 90, dead: 0, phase: (Number(id.slice(1)) * 1.7) % 6, alert: 0, ...more }
  }
  const kinds = (i) => (i % 17 === 0 ? 'heavy' : i % 7 === 0 ? 'runner' : i % 11 === 3 ? 'crawler' : 'shambler')
  const sets = {
    rest: () => [[0, 5, 9, 14, 7, 11, 17].map((l, i) => one(idOf(l, 2), 4.6, (i - 3) * 1.05, { yaw: base.yaw + Math.PI + (i - 3) * 0.12 })), -0.08],
    near: () => [[4, 5, 8].map((l, i) => one(idOf(l), 1.4, (i - 1) * 0.68, { yaw: base.yaw + Math.PI + (i - 1) * 0.35 })), -0.03],
    faces: () => [[15, 6, 13].map((l, i) => one(idOf(l, 1), 1.4, (i - 1) * 0.68, { yaw: base.yaw + Math.PI + (i - 1) * 0.35 })), -0.03],
    row: () => [[1, 2, 3, 12, 19, 23, 16].map((l, i) => one(idOf(l, 1), 8, (i - 3) * 1.1, { speed: 0.9 })), -0.05],
    crowd: () => [Array.from({ length: 16 }, (_, i) => one('e' + (300 + i), 6 + ((i * 3.7) % 9), ((i * 2.31) % 8.4) - 4.2, { kind: i === 5 ? 'runner' : 'shambler', speed: i % 3 ? 0.9 : 0 })), -0.05],
    mob: () => [Array.from({ length: 34 }, (_, i) => one('e' + (500 + i), 4.5 + ((i * 5.3) % 17), ((i * 3.37) % 11) - 5.5, { kind: kinds(i), speed: i % 3 ? 0.9 : 0 })), -0.05],
    crawl: () => [[5, 4, 9, 0].map((l, i) => one(idOf(l, i), 2.1 + (i % 2) * 0.9, (i - 1.5) * 1.15, { kind: 'crawler', speed: 0.8, yaw: base.yaw + Math.PI + (i - 1.5) * 0.7 })), -0.36],
    // Walkers whose legs were shot out, on their bellies to one side.
    shot: () => [[1, 2, 17, 11].map((l, i) => one(idOf(l, i), 2.4 + (i % 2) * 0.8, (i - 1.5) * 1.3, { kind: 'crawler', legs: 60, speed: 0.8, yaw: base.yaw + Math.PI / 2 + i * 0.4 })), -0.36],
    // Bodies known to have lost a forearm or a hand, and part of a leg (src/wreck.ts).
    arms: () => [['e98', 'e112', 'e249', 'e1267'].map((id, i) => one(id, 1.9, (i - 1.5) * 0.72)), -0.12],
    // Crawling past, seen from the side: whether they lie on the road.
    side: () => [[4, 9, 5, 13].map((l, i) => one(idOf(l, i), 2.5 + (i > 1 ? 1.4 : 0), i % 2 ? 0.95 : -0.95, { kind: 'crawler', speed: 0.8, yaw: base.yaw + Math.PI / 2 })), -0.42],
    legs: () => [['e5', 'e29', 'e36', 'e13'].map((id, i) => one(id, 2.1 + (i % 2) * 0.5, (i - 1.5) * 1.05, { kind: 'crawler', speed: 0.8, yaw: base.yaw - 0.7 + i * 0.4 })), -0.5],
  }
  // One group from far to near, a frame each.
  const walk = (d) => [Array.from({ length: 9 }, (_, i) => one('e' + (700 + i), d + ((i * 2.3) % 6), ((i * 3.1) % 7) - 3.5, { kind: i === 4 ? 'runner' : 'shambler', speed: 0.9 })), -0.02]
  const swap = (d) => [[1, 2, 3, 9, 19, 5, 16].map((l, i) => one(idOf(l, 3), d, (i - 3) * 1.15, { speed: 0.9 })), -0.03]
  const chase = () => [Array.from({ length: 20 }, (_, i) => one('e' + (900 + i), 17 + ((i * 5.3) % 13), ((i * 3.37) % 11) - 5.5, { kind: i === 6 ? 'crawler' : i === 11 ? 'heavy' : i % 9 === 4 ? 'runner' : 'shambler', alert: 60, tx: base.x, tz: base.z })), -0.03]
  window.stage = (name, hour, d) => {
    const [bodies, pitch] = name === 'approach' ? walk(d) : name === 'swap' ? swap(d) : name === 'chase' ? chase() : sets[name]()
    s.hours = hour
    s.vehicles = []; s.pickups = []; s.fires = []; s.zombies = bodies
    sim.recount?.()
    sim.awake = [...bodies]; sim.stale = true
    Object.assign(P, { x: base.x, z: base.z, y: sim.ground(base.x, base.z), yaw: base.yaw + turn, pitch, vehicle: '', speed: 0, hp: 100, hurt: 0 })
    G.hands.scale.setScalar(0.0001)
    for (let i = 0; i < (name === 'chase' ? 6 : 40); i++) G.draw(sim, P, 1 / 30, [])
  }
  const c = document.querySelector('#world')
  // A fifteenth of a second of the real simulation, with someone in it who stands still.
  window.play = () => {
    for (let i = 0; i < 4; i++) sim.step({ [P.id]: { yaw: P.yaw, pitch: P.pitch } })
    P.hp = 100
    G.draw(sim, P, 1 / 15, [])
    return c.toDataURL('image/jpeg', 0.85)
  }
  window.picture = (name, hour, d) => {
    stage(name, hour, d)
    const url = c.toDataURL('image/jpeg', 0.93)
    const gl = G.renderer.getContext(), px = new Uint8Array(4), t = performance.now(), script = [0]
    const update = G.horde.update
    G.horde.update = function (...a) { const t = performance.now(); update.apply(this, a); script[0] += performance.now() - t }
    for (let i = 0; i < 30; i++) { G.draw(sim, P, 1 / 60, []); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px) }
    delete G.horde.update
    const { calls, triangles } = G.renderer.info.render
    return { url, cost: `${((performance.now() - t) / 30).toFixed(1)} ms a frame, horde ${(script[0] / 30).toFixed(2)} ms, ${calls} draws, ${triangles} triangles, ${G.renderer.info.programs.length} programs` }
  }
})
await p.addStyleTag({ content: 'body>*:not(#world):not(#game):not(canvas){visibility:hidden} #hud{visibility:hidden}' })
for (const name of scenes.split(',')) {
  const [scene, hour, far] = name.split('-')
  if (scene === 'chase') {
    await p.evaluate(([a, b]) => stage(a, b), [scene, +hour])
    const frames = []
    for (let i = 0; i < 15 * +(far ?? 16); i++) frames.push(Buffer.from((await p.evaluate(() => play())).split(',')[1], 'base64'))
    await writeFile(`${out}/${quality}-${name}.mjpeg`, Buffer.concat(frames))
    console.log(quality, name, frames.length)
    continue
  }
  const { url, cost } = await p.evaluate(([a, b, c]) => picture(a, b, c), [scene, +hour, +(far ?? 10)])
  await writeFile(`${out}/${quality}-${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
  console.log(quality, name, cost)
}
await b.close()
srv.close()
