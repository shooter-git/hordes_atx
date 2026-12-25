// The Brood in its lobbies and the Drowned in the lake, where they really are,
// in the built game:
//   node bench/lairs.mjs <dist> <output directory> <Low|Medium|High|Ultra> [scene...]
// Scenes: street lobby brood strips lake shore lakestrips films (all but films when
// none is named). `strips:slam,sweep` and `lakestrips:board` pick moves, and
// `films:lobby,kayak` picks films, encoded by FFMPEG (Playwright's own will do).
// PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH and ATX_GPU as for bench/showroom.mjs.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, quality, ...scenes] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' }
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
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
p.on('console', (m) => {
  if (m.type() === 'error' || /shader|program|failed to load/i.test(m.text())) console.log('CON', m.text().slice(0, 1500))
})
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.addStyleTag({ content: 'body>*:not(#world):not(#game):not(canvas){visibility:hidden} #hud{visibility:hidden}' })
await p.evaluate(async () => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await atx.game.horde.menagerie?.loading
  await new Promise((r) => setTimeout(r, 2500))
  freeze()
  const sim = atx.sim,
    s = sim.state
  Object.assign(window, { sim, s, P: s.players[atx.local] })
  // Shaders made after the first frame stop the picture. The game makes these
  // behind its menu (src/ats/warm.ts); here one of each is drawn once, and any
  // made after that is named with what sets it apart from the one made then.
  const mine = () => atx.game.renderer.info.programs.filter((a) => /creature-|brood-/.test(a.cacheKey))
  const name = (a) => a.cacheKey.match(/(creature|brood)-[\w-]+/)[0]
  {
    const { menagerie } = atx.game.horde, some = menagerie.samples()
    const shown = [menagerie.wake.mesh, menagerie.mess]
    for (const c of some) {
      atx.game.horde.add(c.object)
      c.object.position.set(P.x, P.y - 9, P.z)
      c.object.traverse((o) => ((o.frustumCulled = false), (o.visible = true)))
    }
    atx.game.scene.traverse((o) => shown.some((q) => { let n = o; while (n && n !== q) n = n.parent; return n }) && ((o.visible = true), (o.frustumCulled = false)))
    atx.game.render()
    for (const c of some) atx.game.horde.remove(c.object)
    window.kept = some
  }
  const first = mine().map((a) => ({ name: name(a), key: a.cacheKey.split(','), id: a.id }))
  console.log('shaders at the start:', first.map((a) => a.id + ' ' + a.name).join(', '))
  const stats = atx.stats
  atx.stats = () => ({
    ...stats(),
    late: mine().filter((a) => !first.some((b) => b.id === a.id)).map((a) => {
      const key = a.cacheKey.split(','), was = first.find((b) => b.name === name(a))?.key ?? []
      return a.id + ' ' + name(a) + ' ' + key.map((k, i) => (k === was[i] ? '' : `${i}:${was[i]}>${k}`)).filter(Boolean).slice(0, 6).join(' ').slice(0, 200)
    }),
  })
  s.infiltration = false
  s.vehicles = s.vehicles.filter((v) => v.name === 'Kayak' || v.name === 'Pontoon boat')
  window.broods = s.zombies.filter((z) => z.kind === 'brood')
  // Those a player can reach: the lake runs on past the edge of play.
  const within = (x, z, p) => p.reduce((k, [a, b], i) => { const [c, d] = p[(i || p.length) - 1]; return b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a ? !k : k }, false)
  window.lake = s.zombies.filter((z) => z.kind === 'drowned' && within(z.x, z.z, sim.world.boundary))
  window.proto = structuredClone(s.zombies.find((z) => z.kind === 'crawler') ?? broods[0])
  window.beast = (o = {}) => ({ phase: 0, move: 0, t: 0, wounds: Array(8).fill(0), gone: 0, aim: P.id, seed: 5, mind: {}, ...o })
  const all = (kind) => atx.game.horde.menagerie?.moves(kind) ?? []
  window.moveOf = (kind, name) => Math.max(0, all(kind).findIndex((m) => m.name === name))
  // Draws without the world moving on; `each` poses whatever is being looked at.
  window.step = (n, dt = 1 / 30, each) => {
    for (let i = 0; i < n; i++) {
      each?.(i)
      atx.game.draw(sim, P, dt, [])
    }
  }
  // Really plays: n ticks, drawn every other one.
  window.live = (n, cmd = {}) => {
    const heard = []
    for (let i = 0; i < n; i++) {
      heard.push(...sim.step({ [P.id]: cmd }))
      P.hp = Math.max(P.hp, 60)
      if (i % 2) atx.game.draw(sim, P, 1 / 30, heard.splice(0))
    }
  }
  window.look = (at) => {
    const dx = at.x - P.x, dz = at.z - P.z
    return { yaw: Math.atan2(dx, -dz), pitch: Math.atan2((at.y ?? P.y + 1.4) - P.y - 1.62, Math.hypot(dx, dz)) }
  }
  const floor = (r, z) => {
    const t = Math.min(1, Math.max(0, (r.z - r.d * 0.1 - z) / (r.d * 0.4 - 1)))
    return r.y + 1.8 * (r.name === 'garage' ? t : Math.floor(t * 10 + 1e-5) / 10)
  }
  // Into the i-th infested lobby, `f` metres in front of the Brood and `r` to its left.
  window.enter = (i, f, r = 0, o = {}) => {
    const m = broods[i], room = sim.access.find((a) => a.id === m.inside)
    s.zombies = [m]
    sim.awake = [...s.zombies]
    m.hp = o.hp ?? 900
    m.dead = o.dead ?? 0
    m.beast = beast(o.beast)
    const x = m.x + r, z = Math.min(room.z + room.d / 2 - 0.8, m.z + f)
    Object.assign(P, { x, z, y: floor(room, z), inside: room.id, roof: '', vehicle: '', hp: 100, vy: 0 })
    Object.assign(P, look({ x: m.x + (o.ax ?? 0), y: m.y + (o.ay ?? 1.6), z: m.z }))
    atx.game.hands.scale.setScalar(o.hands ? 1 : 0.0001)
    return { m, room }
  }
  window.street = (i, d, hour, side = 0) => {
    const m = broods[i], room = sim.access.find((a) => a.id === m.inside), q = room.door
    s.hours = hour
    s.zombies = [m]
    sim.awake = [...s.zombies]
    const a = Math.atan2(q.x - room.x, q.z - room.z) + side
    const x = q.x + Math.sin(a) * d, z = q.z + Math.cos(a) * d
    Object.assign(P, { x, z, y: sim.ground(x, z, q.y), inside: '', roof: '', vehicle: '', hp: 100 })
    Object.assign(P, look({ x: q.x, y: q.y + 2, z: q.z }))
    atx.game.hands.scale.setScalar(0.0001)
    atx.game.city.stream(P.x, P.z, 3, true)
  }
  // The farthest place under `most` metres with nothing between it and the door.
  window.clear = (i, most) => {
    const room = sim.access.find((a) => a.id === broods[i].inside), q = room.door, a = Math.atan2(q.x - room.x, q.z - room.z)
    for (let d = most; d > 20; d -= 2) for (let side = -0.9; side <= 0.9; side += 0.06) {
      let k = 2.5
      while (k < d && !sim.blocked(q.x + Math.sin(a + side) * k, q.z + Math.cos(a + side) * k, 0.3)) k += 0.7
      if (k >= d) return [d, side]
    }
    return [20, 0]
  }
  // Onto open water by the i-th of the Drowned; 'Kayak', 'Pontoon boat' or swimming.
  window.afloat = (i, boat, hour, o = {}) => {
    const m = lake[i]
    window.dens ??= lake.map((q) => ({ x: q.x, z: q.z }))
    const h = dens[i]
    s.hours = hour
    s.zombies = [m]
    sim.awake = [...s.zombies]
    Object.assign(P, { x: h.x, z: h.z, y: -0.7, inside: '', roof: '', vehicle: '', hp: 100, vy: 0, yaw: o.yaw ?? 0, pitch: o.pitch ?? -0.1 })
    delete P.held
    // The boats of the shots before this one, out of the way.
    for (const v of s.vehicles) if (!v.moored) v.moored = [v.x, v.z]
    for (const v of s.vehicles) if (v.name !== boat) { v.driver = ''; [v.x, v.z] = v.moored }
    if (boat) {
      const v = s.vehicles.find((a) => a.name === boat)
      Object.assign(v, { x: h.x, z: h.z, yaw: o.heading ?? 0, hp: 400, speed: 0, driver: P.id })
      Object.assign(P, { vehicle: v.id, y: v.y })
    }
    Object.assign(m, { x: h.x + (o.x ?? 0), z: h.z - (o.d ?? 5), y: o.y ?? -1.66, yaw: o.turn ?? Math.PI, hp: o.hp ?? 120, dead: 0, beast: beast(o.beast) })
    atx.game.hands.scale.setScalar(0.0001)
    atx.game.city.stream(P.x, P.z, 3, true)
    return m
  }
})
const [firstScene] = scenes
const names = scenes.map((a) => a.split(':')[0])
const picked = (scene) => scenes.find((a) => a.startsWith(scene + ':'))?.split(':')[1].split(',')
async function shot(name, fn, arg) {
  const r = await p.evaluate(fn, arg)
  await p.locator('#world').screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 92 })
  console.log(name, JSON.stringify(r ?? null))
}
// Ten frames through one move on a sheet, posed by the clock.
async function strip(name, begin, arg) {
  const data = await p.evaluate(
    async ({ begin, arg }) => {
      const m = (0, eval)('(' + begin + ')')(arg)
      const world = document.querySelector('#world')
      const cols = 5, w = 512, h = 288, n = 10
      const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: 2 * h }), g = sheet.getContext('2d')
      const dies = arg.move.startsWith('die')
      const pose = (t) => {
        m.beast.move = moveOf(arg.kind, arg.move)
        m.beast.t = t
        if (dies) Object.assign(m, { hp: 0, dead: t })
        if (arg.y !== undefined) m.y = arg.y
      }
      m.beast.move = 0
      if (!dies) step(20)
      let shown = 0
      const ticks = Math.round(arg.time * 30)
      for (let i = 0; i < ticks; i++) {
        pose(i / 30)
        step(1, 1 / 30)
        if (Math.floor((i / ticks) * n) >= shown) {
          g.drawImage(world, (shown % cols) * w, Math.floor(shown / cols) * h, w, h)
          shown++
        }
      }
      return sheet.toDataURL('image/jpeg', 0.9)
    },
    { begin: begin.toString(), arg }
  )
  await writeFile(`${out}/${name}.jpg`, Buffer.from(data.split(',')[1], 'base64'))
  console.log(name)
}
async function film(name, seconds, begin, each, arg) {
  const enc = spawn(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '26', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/${name}.webm`], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((r) => enc.on('close', r))
  await p.evaluate(begin, arg)
  for (let i = 0; i < seconds * 30; i++) {
    const over = await p.evaluate(each, { i, t: i / 30, ...arg })
    enc.stdin.write(await p.screenshot({ type: 'jpeg', quality: 90 }))
    if (over) break
  }
  enc.stdin.end()
  console.log('film', name, await done)
}
const run = {
  async street() {
    for (const [name, i, d, hour, side] of [['day', 0, 14, 10, 0.3], ['dusk', 1, 22, 18.6, -0.4], ['night', 0, 16, 21.5, 0.2], ['night-far', 1, 45, 21.5, -0.2], ['close', 2, 5, 15, 0.5], ['gallery', 3, 16, 21.5, 0], ['far-day', 1, 0, 10, 80], ['far-night', 1, 0, 21.5, 80], ['far-night-0', 0, 0, 21.5, 100], ['far-dusk-3', 3, 0, 19, 100]])
      await shot('street-' + name, ([i, d, hour, side]) => {
        const [far, turn] = d ? [d, side] : clear(i, side)
        street(i, far, hour, turn)
        step(60)
        return { far, ...atx.stats() }
      }, [i, d, hour, side])
  },
  async lobby() {
    for (let i = 0; i < 5; i++) await shot('lobby-' + i, (i) => (enter(i, 30), step(40), atx.stats()), i)
    await shot('lobby-side', () => (enter(0, 6, 5), step(40), atx.stats()))
    await shot('lobby-up', () => (enter(0, 7, 1, { ay: 5 }), step(40), atx.stats()))
    await shot('lobby-behind', () => (enter(0, -2.6, -3.4), step(40), atx.stats()))
  },
  async brood() {
    const o = { a: [5, 0, {}], close: [2.9, 0.3, { ay: 1.75 }], face: [2.5, 0.95, { ax: 0.98, ay: 2.05 }], left: [4, 3.4, {}], stage1: [5, 0.4, { hp: 500, beast: { phase: 1, wounds: [0.3, 0.4, 0.3, 0.2, 0, 0, 0, 0] } }], stage2: [5, 0.4, { hp: 200, beast: { phase: 2, gone: 5, wounds: [0.6, 0.7, 0.6, 0.5, 0, 0, 0, 0] } }], dead: [6, 0.4, { hp: 0, dead: 12, beast: { phase: 2, move: 11, wounds: [0.6, 0.7, 0.6, 0.5, 0, 0, 0, 0] } }] }
    for (const [name, a] of Object.entries(o)) await shot('brood-' + name, (a) => (enter(0, ...a), step(50), atx.stats()), a)
    for (const [name, move, t, d] of [['young-idle', 'hunt', 0, 2.2], ['young-born', 'unfold', 0.5, 2.2], ['young-hang', 'hang', 1, 3]])
      await shot('brood-' + name, ({ move, t, d }) => {
        const { m, room } = enter(1, 8, 1.5)
        const web = move === 'hang'
        const c = { ...structuredClone(proto), id: 'young', kind: 'crawler', mother: m.id, inside: room.id, x: P.x - 0.4, z: P.z - d, y: web ? room.y + 4.88 : P.y, yaw: Math.PI, hp: 40, dead: 0, attack: 0, hit: 0, speed: 0, beast: beast({ move: ['unfold', 'hunt', 'climb', 'hang'].indexOf(move), t }) }
        s.zombies = [m, c]
        sim.awake = [m, c]
        Object.assign(P, look({ x: c.x, y: c.y + (web ? 0 : 0.4), z: c.z }))
        step(move === 'unfold' ? 10 : 30, 1 / 30, (i) => (c.beast.t = move === 'unfold' ? t * (i / 9) : t))
        return atx.stats()
      }, { move, t, d })
  },
  async strips() {
    for (const [move, time, d] of [['listen', 3.4, 7], ['notice', 1.6, 6], ['slam', 2.1, 5.5], ['sweep', 2.3, 5], ['snatch', 2.2, 9], ['haul', 2, 7], ['swell', 1.8, 6], ['birth', 2.4, 5], ['cry', 2.4, 6], ['open', 2.2, 6], ['die-wither', 9, 7], ['die-burst', 5, 7]]) {
      if (picked('strips') && !picked('strips').includes(move)) continue
      await strip('brood-' + move, ({ d, move }) => {
        const { m } = enter(0, d, 0.8, { beast: { phase: move === 'open' ? 2 : 0 } })
        // A sac bursts beside you; everything else comes for where you stand.
        const k = move === 'swell' ? 0.45 : 0
        m.beast.to = { x: P.x + (m.x - P.x) * k, y: P.y, z: P.z + (m.z - P.z) * k }
        return m
      }, { kind: 'brood', move, time, d })
    }
  },
  async lake() {
    for (const [name, o] of Object.entries({
      'deep-day': { hour: 10, d: 6, y: -2.3, move: 'deep' }, 'eyes-day': { hour: 10, d: 4, move: 'stalk' }, 'eyes-dusk': { hour: 19.2, d: 5, move: 'stalk' }, 'eyes-night': { hour: 21.8, d: 6, move: 'stalk' },
      'peer-day': { hour: 10, d: 2.6, y: -1.3, move: 'edge' }, 'peer-night': { hour: 21.8, d: 2.6, y: -1.3, move: 'edge' }, 'up-day': { hour: 10, d: 1.9, y: -0.9, move: 'edge' }, 'up-close': { hour: 15, d: 1.0, y: -1.0, move: 'edge' },
      'far-day': { hour: 10, d: 60, move: 'stalk' }, 'far-night': { hour: 21.8, d: 60, move: 'stalk' }, 'far-night-up': { hour: 21.8, d: 80, y: -1.2, move: 'edge' }, 'far-dusk': { hour: 19.2, d: 70, move: 'stalk' },
    }))
      await shot('lake-' + name, (o) => {
        const m = afloat(0, o.boat ?? 'Kayak', o.hour, { d: o.d, y: o.y, heading: Math.PI / 2, pitch: Math.atan2(-0.9, o.d) * 0.8 })
        m.beast.move = moveOf('drowned', o.move)
        const from = m.x
        // Coming across, so there is a wake to see.
        step(o.move === 'stalk' ? 80 : 40, 1 / 30, (i) => o.move === 'stalk' && Object.assign(m, { x: from - 3.2 + (i / 80) * 3.6, yaw: Math.PI / 2 }))
        return atx.stats()
      }, o)
    await shot('lake-under', () => {
      const m = afloat(0, '', 10, { d: 0.75, y: -1.95, pitch: 0 })
      P.y = -1.85
      P.held = { by: m.id, at: { x: P.x, y: P.y, z: P.z }, grip: 0.3, until: 1e9 }
      m.beast.move = moveOf('drowned', 'drag')
      step(40, 1 / 30, () => (m.beast.t = 2.5))
      delete P.held
      return atx.stats()
    })
  },
  async lakestrips() {
    for (const [move, time, boat, d, y] of [['stalk', 1.5, 'Kayak', 4, -1.0], ['circle', 2.6, 'Kayak', 4, -1.0], ['hand', 1.7, 'Kayak', 0.9, -1.22], ['board', 4.2, 'Kayak', 0.9, -0.42], ['board', 4.2, 'Pontoon boat', 1.71, -0.05], ['coil', 0.85, '', 4, -1.0], ['lunge', 0.85, '', 3, -0.7], ['drag', 5.4, '', 0.9, -1.2], ['edge', 7, '', 2.4, -1.2], ['spent', 1.7, '', 3, -1.05], ['burst', 1.6, '', 3, -1.05], ['die-sink', 6, 'Kayak', 2.4, -1.05], ['die-float', 6, 'Kayak', 2.4, -1.05]]) {
      if (picked('lakestrips') && !picked('lakestrips').includes(move)) continue
      await strip(`drowned-${move}${boat ? '-' + boat[0] : ''}`, ({ boat, d, y, hour, move }) => {
        // Boats lie across, so it comes over the side in front of you.
        const m = afloat(0, boat, hour, { d, y, heading: Math.PI / 2, pitch: -0.12 })
        if (boat === 'Kayak') Object.assign(P, { yaw: 0 })
        if (['stalk', 'circle'].includes(move)) m.yaw = Math.PI / 2
        return m
      }, { kind: 'drowned', move, time, boat, d, y, hour: 10 })
    }
  },
  async shore() {
    for (const [name, move, hour, t, i] of [['edge', 'edge', 21.8, 2, 2], ['bank', 'bank', 15, 0.45, 4], ['crawl', 'crawl', 15, 0.6, 5], ['crawl-day', 'crawl', 10, 0.6, 2], ['crawl-night', 'crawl', 21.8, 0.6, 2], ['edge-dusk', 'edge', 19, 2, 5]])
      await shot('shore-' + name, ({ move, hour, t, i }) => {
        // The nearest bank to one of them, looked at from the land.
        window.dens ??= lake.map((q) => ({ x: q.x, z: q.z }))
        const h = dens[i]
        let a = 0, r = 4, best
        for (; r < 160 && !best; r += 2) for (a = 0; a < 6.28; a += 0.2) {
          const x = h.x + Math.cos(a) * r, z = h.z + Math.sin(a) * r
          if (!sim.water(x, z) && ![0, 1, 2, 3, 4].some((k) => sim.blocked(x + Math.cos(a) * k, z + Math.sin(a) * k, 1.2)) && sim.ground(x, z) < 2.4) { best = { x, z, a }; break }
        }
        const { x, z } = best, ux = Math.cos(best.a), uz = Math.sin(best.a)
        const m = afloat(2, '', hour, {})
        const on = move !== 'edge'
        const at = { x: x + ux * (on ? 0.9 : -2), z: z + uz * (on ? 0.9 : -2) }
        Object.assign(m, at, { y: on ? sim.ground(at.x, at.z) : -1.35 })
        Object.assign(P, { x: x + ux * 4.2, z: z + uz * 4.2, vehicle: '' })
        P.y = sim.ground(P.x, P.z)
        Object.assign(P, look({ ...at, y: m.y + (on ? 0.4 : 1.4) }))
        m.yaw = P.yaw + Math.PI
        m.beast.move = moveOf('drowned', move)
        m.beast.aim = P.id
        step(30, 1 / 30, () => (m.beast.t = t))
        return { ...atx.stats(), at }
      }, { move, hour, t, i })
  },
  async films() {
    const want = picked('films')
    const some = (n) => !want || want.includes(n)
    const ease = `window.track = (at, k = 0.14) => { const l = look(at), d = Math.atan2(Math.sin(l.yaw - P.yaw), Math.cos(l.yaw - P.yaw)); return { yaw: P.yaw + d * k, pitch: P.pitch + (l.pitch - P.pitch) * k } }`
    await p.evaluate(ease)
    if (some('lobby'))
      await film('film-lobby', 34, () => {
        enter(0, 30, 0, { hands: 1 })
        P.gear = [{ name: 'Rifle', ammo: 30, reserve: 240 }]
        P.slot = 0
        window.foe = broods[0]
      }, ({ t }) => {
        const young = s.zombies.filter((z) => z.mother === foe.id && z.hp > 0 && Math.hypot(z.x - P.x, z.z - P.z) < 5)[0]
        const at = young ? { x: young.x, y: young.y + 0.4, z: young.z } : { x: foe.x, y: foe.y + 1.5, z: foe.z }
        const d = Math.hypot(foe.x - P.x, foe.z - P.z)
        const shoot = t > 9 && Math.floor(t * 2) % 3 > 0
        if (t > 9 && foe.hp > 0) foe.hp -= 0.9
        live(2, { ...track(at), forward: t < 4 && d > 7 ? 0.6 : 0, right: t > 6 ? Math.sin(t * 1.4) : 0, fire: shoot && P.gear[0].ammo > 0, reload: P.gear[0].ammo === 0, jump: foe.beast?.move === 4 && foe.beast.t > 1 && foe.beast.t < 1.1 })
        return foe.hp <= 0 && foe.dead > 10
      })
    for (const [name, boat, hour] of [['kayak', 'Kayak', 19.3], ['pontoon', 'Pontoon boat', 10], ['swim', '', 18.8]])
      if (some(name))
        await film('film-' + name, name === 'swim' ? 24 : 26, ({ boat, hour }) => {
          window.foe = afloat(0, boat, hour, { d: 16, y: -2.4, heading: 0.5 })
          delete foe.beast.mind.cool
        }, ({ t }) => {
          const at = { x: foe.x, y: Math.max(-0.2, foe.y + 1.5), z: foe.z }
          live(2, { ...track(at, 0.1), jump: !!P.held && t % 0.4 < 0.2 })
        }, { boat, hour })
  },
}
for (const [k, f] of Object.entries(run)) if (firstScene ? names.includes(k) : k !== 'films') await f()
await b.close()
srv.close()
process.exit(0)
