// What gives a run its shape, seen from the player's eyes in the built game:
// the openings and the set pieces as film strips.
//   node bench/shape.mjs <dist> <out dir> [scene,scene] [quality]
// Scenes: open:<seed> (the first sight of a run dealt that number; open:0 is the
// city as it always was), hour:<seed>:<hour>, doors:<seed>, herd:<seed>,
// crowd:<seed>, relief:<seed>. Any but the hour at another one: crowd:7:21; they
// begin at dusk. With a build from before the director: still:<seed>, the crowd's
// place a minute and a half after it was cleared.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, scenes = 'open:0,open:1', quality = 'High'] = process.argv.slice(2)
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
const T0 = Date.now(), say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's', ...a)
async function open(seed) {
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
  await p.addInitScript(() => {
    localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false, hour: 240, horde: 'outbreak' }))
    let frozen = false
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
    window.freeze = () => (frozen = true)
  })
  await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}${seed ? '&seed=' + seed : ''}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 150000 })
  return p
}
let page, now
const ready = async (seed) => {
  if (now === seed) return page
  await page?.close()
  page = await open(seed)
  now = seed
  await page.evaluate(async () => {
    atx.play()
    await atx.game.ready
    await new Promise((r) => setTimeout(r, 2500))
    freeze()
    const s = atx.sim.state, P = s.players[atx.local]
    P.role = 'clearer'
    P.gear = ['Shotgun', 'Pistol', 'Machete'].map((name) => ({ name, ammo: { Shotgun: 7, Pistol: 16 }[name] ?? 60, reserve: 60 }))
    P.slot = 0
    atx.bind(atx.local)
    const D = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
    Object.assign(window, { sim: atx.sim, s, P, D, told: [] })
    // On by so many ticks without a picture, or with one every other tick.
    window.on = (n, draw, look) => {
      for (let i = 0; i < n; i += 2) {
        if (look) P.yaw += Math.atan2(Math.sin(look() - P.yaw), Math.cos(look() - P.yaw)) * 0.12
        const e = [1, 2].flatMap(() => sim.step({ [P.id]: { yaw: P.yaw, pitch: P.pitch } }))
        for (const x of e) if (x.id === 'news' || x.type === 'beast') told.push(x.name)
        if (draw) { atx.game.draw(sim, P, 1 / 30, e); atx.hud({}, e) }
        P.hp = Math.max(P.hp, 60)
      }
    }
    // Round about cleared, so that what follows can be seen for what it is.
    window.clear = (r) => { for (const m of s.zombies) if (!m.inside && D(m, P) < r) Object.assign(m, { hp: 0, dead: 1, flesh: 0 }); sim.stale = true; on(4) }
    // So many metres back, or as far as the street goes.
    window.back = (n) => {
      for (let i = 0; i < n * 2; i++) {
        const x = P.x - Math.sin(P.yaw) / 2, z = P.z + Math.cos(P.yaw) / 2
        if (sim.blocked(x, z, 0.8)) break
        Object.assign(P, { x, z, y: sim.ground(x, z) })
      }
    }
    window.toward = (a) => Math.atan2(a.x - P.x, P.z - a.z)
  })
  return page
}
const shot = async (name) => { await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 88 }); say(name) }
for (const scene of scenes.split(',')) {
  const [kind, a = '0', c] = scene.split(':'), seed = +a
  try {
    now = undefined
    await ready(seed)
    await page.evaluate((h) => { s.hours = h; s.nextWave = h + 1.25 }, +(c ?? 17 + 2 / 3))
    const tag = seed + (c ? '-' + c : '')
    if (kind === 'open' || kind === 'hour') {
      await page.evaluate(() => on(50, true))
      await shot(`${kind}-${seed}${c ? '-' + c : ''}`)
    } else if (kind === 'doors') {
      const at = await page.evaluate(() => {
        clear(70)
        const d = sim.director()
        for (let i = 0; i < 60 && !(d.band.length > 30 && d.way?.ready); i++) { s.pace.phase = 'quiet'; s.pace.until = s.tick + 9999; on(60) }
        s.pace.phase = 'build'
        s.pace.until = s.tick + 9999
        d.walls = { row: { id: 'doors', reach: [10, 38], tell: 8.5 }, at: 0, list: [] }
        while (d.walls) d.front(P)
        const { door } = d
        if (!door) return
        window.door = door
        P.yaw = toward(door.at)
        P.pitch = 0
        d.door = { ...door, since: s.tick + 60, give: true, first: [] }
        d.stray = 1e9
        on(60 * 4, true, () => toward(door.at))
        return { d: D(door.at, P), band: d.band.length }
      })
      say(JSON.stringify(at))
      let t = 4
      for (const until of [6, 8.6, 9.8, 11, 12.5, 15]) {
        await page.evaluate((n) => on(n, true, () => toward(door.at)), Math.round((until - t) * 30) * 2)
        t = until
        await shot(`doors-${seed}-${until}`)
      }
    } else if (kind === 'herd') {
      const at = await page.evaluate(() => {
        clear(80)
        const d = sim.director(), row = { id: 'herd', reach: [9.5, 30] }
        s.pace.phase = 'quiet'
        for (let i = 0; i < 40 && !(d.band.length > 60 && d.way?.ready); i++) { s.pace.until = s.tick + 9999; on(60) }
        s.pace.phase = 'build'
        for (let i = 0; i < 60 && !(s.pace.herd?.ids.length > 20); i++) { s.pace.until = s.tick + 60 * 60; d.stray = 1e9; if (!s.pace.herd && !d.plot && !d.wish) d.wish = { row, tries: 90 }; on(60) }
        const h = s.pace.herd
        return { herd: h?.ids.length, told: told.filter((t) => / /.test(t)) }
      })
      say(JSON.stringify(at))
      let k = 0
      for (let i = 0; i < 45 && k < 6; i++) {
        const v = await page.evaluate(() => {
          const middle = () => { const l = s.zombies.filter((m) => s.pace.herd?.ids.includes(m.id) && m.hp > 0 && sim.visible({ x: P.x, y: P.y + 1.6, z: P.z }, { x: m.x, y: m.y + 1.4, z: m.z })); return l }
          const l = middle()
          window.herdAt = l.length ? { x: l.reduce((a, m) => a + m.x, 0) / l.length, z: l.reduce((a, m) => a + m.z, 0) / l.length } : window.herdAt
          on(90, l.length > 5, herdAt ? () => toward(herdAt) : undefined)
          return { n: l.length, near: Math.min(...l.map((m) => D(m, P))), left: s.pace.herd?.ids.length ?? 0 }
        })
        if (v.n > 8 && i % 2 === 0) { await shot(`herd-${seed}-${k++}`); say(JSON.stringify(v)) }
        if (!v.left) break
      }
    } else if (kind === 'still') {
      await page.evaluate(() => {
        back(30)
        clear(75)
        on(60 * 88)
        on(60 * 2, true)
      })
      await shot(`still-${tag}`)
    } else if (kind === 'relief') {
      // Two dozen round them in the open street, and nothing done about it.
      await page.evaluate(() => {
        back(30)
        clear(75)
        const pool = s.zombies.filter((m) => m.hp > 0 && !m.inside && !m.roof && !m.alert && ['shambler', 'runner', 'heavy'].includes(m.kind) && D(m, P) > 90).slice(0, 26)
        pool.forEach((m, i) => {
          const a = P.yaw + ((i % 13) - 6) * 0.17, r = 4.5 + (i % 5) * 1.3 + (i > 12 ? 3 : 0)
          sim.relocate(m, sim.free(P.x + Math.sin(a) * r, P.z - Math.cos(a) * r, 0.4))
          m.alert = 14
        })
        P.hp = 100
        window.fell = undefined
        window.live = (n) => { for (let i = 0; i < n; i += 2) { const e = [1, 2].flatMap(() => sim.step({ [P.id]: { yaw: P.yaw, pitch: P.pitch } })); atx.game.draw(sim, P, 1 / 30, e); atx.hud({}, e); if (s.pace.did.relief && !window.fell) { window.fell = { tick: s.tick, hp: P.hp }; return true } } return false }
        for (let i = 0; i < 60 && !live(6); i++);
      })
      await shot(`relief-${tag}-0`)
      for (const [k, n] of [[1, 90], [2, 120], [3, 180]]) {
        const v = await page.evaluate((n) => { window.live(n); const l = s.zombies.filter((m) => m.hp > 0 && !m.inside); return { hp: P.hp, then: window.fell, within10: l.filter((m) => D(m, P) < 10).length, within25: l.filter((m) => D(m, P) < 25).length } }, n)
        await shot(`relief-${tag}-${k}`)
        say(JSON.stringify(v))
      }
    } else if (kind === 'crowd') {
      const at = await page.evaluate(() => {
        // Out in the open street, thirty metres back from the cars.
        back(30)
        clear(75)
        const d = sim.director()
        s.pace.phase = 'quiet'
        for (let i = 0; i < 40 && !(d.band.length > 40 && d.way?.ready); i++) { s.pace.until = s.tick + 9999; on(60) }
        s.pace.phase = 'build'; s.pace.plan = 'mob'; s.pace.peaks = 3; s.pace.power = 1.2; d.stray = 1e9; s.pace.until = s.tick + 60 * 9
        for (let i = 0; i < 40 && s.pace.phase !== 'peak'; i++) on(60)
        for (let i = 0; i < 20 && d.queue.length; i++) on(6)
        return { size: s.pace.size, mob: d.mob.length }
      })
      say(JSON.stringify(at))
      // One picture each time so many of them are within 18 m, facing the middle of
      // those in sight. Whoever gets to them first is shot.
      const marks = [0, 6, 14]
      for (let i = 0, k = 0; i < 60 && k < marks.length; i++) {
        const v = await page.evaluate(() => {
          const d = sim.director(),
            seen = () => d.mob.filter((m) => m.hp > 0 && D(m, P) > 5 && sim.visible({ x: P.x, y: P.y + 1.6, z: P.z }, { x: m.x, y: m.y + 1.4, z: m.z })),
            middle = () => {
              const l = seen()
              return l.length > 2 ? toward({ x: l.reduce((a, m) => a + m.x, 0) / l.length, z: l.reduce((a, m) => a + m.z, 0) / l.length }) : P.yaw
            }
          on(24, true, middle)
          for (const m of d.mob) if (D(m, P) < 3) Object.assign(m, { hp: 0, dead: 0.01 })
          const l = d.mob.filter((m) => m.hp > 0).map((m) => D(m, P))
          return { near: Math.round(Math.min(...l)), mob: l.length, seen: seen().length, met: l.filter((a) => a < 18).length }
        })
        if (v.seen < 6 || v.met < marks[k]) continue
        await shot(`crowd-${tag}-${k++}`)
        say(JSON.stringify(v))
      }
    }
  } catch (e) { say('FAILED', scene, e.message.slice(0, 300)) }
}
await b.close()
srv.close()
