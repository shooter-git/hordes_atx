// Close, repeatable views of the infected, weapons, vehicles and cockpits in the
// built game, for judging art before and after a change:
//   node bench/showroom.mjs <dist> <output directory> <Low|Medium|High|Ultra> [scene...]
// Scenes: zombies faces uniforms crowd weapons vehicles fleet pace parked kits cockpits creatures,
// how the arsenal moves: aims line scopes reloads swings shots marks blasts fires, and clips (short films),
// and hunts: the Spire and the Howler played for real on the streets, as sheets and short films
// (`hunts:den` for one; FILM names the encoder too, HOUR the time of day).
// `creatures:gorger` shows one kind; `creatures:gorger:sweep,slam` only the strips of
// those moves; `creatures:gorger:live` plays its best moments under the real rules.
// FILM=<ffmpeg> (Playwright's own will do) makes a 30 frame a second film of each.
// All but clips when none is named. ONLY=Rifle,Pistol keeps a strip to those items.
// PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH picks the browser; ATX_GPU=1 draws on a
// real graphics card instead of the software renderer.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, quality, ...scenes] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const types = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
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
const root = `http://127.0.0.1:${srv.address().port}/`
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU
    ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const [wide, tall] = (process.env.VIEW ?? '1600x900').split('x').map(Number)
const p = await b.newPage({ viewport: { width: wide, height: tall } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
p.on('console', (m) => {
  if (m.type() === 'error' || /shader|program/i.test(m.text())) console.log('CON', m.text().slice(0, 1200))
})
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  const cbs = new Map()
  let n = 0,
    t = 0,
    frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => {
    if (!frozen) return raf(f)
    cbs.set(++n, f)
    return n
  }
  window.freeze = () => {
    frozen = true
  }
  window.idOf = (look) => {
    const h = (s) => {
      let h = 27
      for (const c of s) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0
      return h >>> 0
    }
    for (let i = 0; ; i++) if (h('q' + i) % (window.LOOKS || 24) === look) return 'q' + i
  }
})
await p.goto(root + '?debug=1&quality=' + quality, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.addStyleTag({ content: 'body>*:not(#world):not(#game):not(canvas){visibility:hidden} #hud{visibility:hidden}' })
await p.evaluate(async () => {
  atx.play()
  await atx.game.ready
  try {
    await atx.skyline()
  } catch {}
  // The models load once a run is drawn.
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 4500))
  // Until its body has come, a creature is drawn as an ordinary infected.
  await atx.game.horde.menagerie?.loading
  freeze()
  const sim = atx.sim,
    s = sim.state
  s.infiltration = false
  window.P = s.players[atx.local]
  window.base = { x: P.x, z: P.z, yaw: P.yaw }
  window.at = (f, r) => {
    const u = Math.sin(base.yaw),
      v = Math.cos(base.yaw),
      x = base.x + f * u + r * v,
      z = base.z - f * v + r * u
    return { x, z, y: sim.ground(x, z, P.y) }
  }
  window.step = (n, dt = 1 / 60, ev = []) => {
    for (let i = 0; i < n; i++) atx.game.draw(sim, P, dt, i ? [] : ev)
  }
  // From the street: one off a parking deck would stand under the road's surface.
  window.proto = { ...structuredClone(s.zombies.find((z) => z.kind === 'shambler' && !z.inside)), roof: '' }
  window.parked = s.vehicles
  // The real rules at the real rate: n ticks of one command, all drawn.
  window.live = (n, c = {}) => {
    for (let i = 0; i < n; i++) atx.game.draw(sim, P, 1 / 60, sim.step({ [P.id]: c }))
  }
  window.ready = (name, o = {}) => {
    s.hours = o.hour ?? 10
    s.vehicles = []
    s.pickups = []
    s.fires = []
    sim.sight = 80
    s.nextWave = 1e9
    s.waves = 0
    s.zombies = o.zombies ?? []
    sim.awake = [...s.zombies]
    sim.recount?.()
    Object.assign(P, at(0, 0), { yaw: base.yaw + (o.turn ?? 0), pitch: o.pitch ?? 0, vehicle: '', speed: 0, vy: 0, reload: 0, cooldown: 0, aim: false, hp: 100, hurt: 0, strike: undefined, recoil: undefined })
    P.gear[P.slot] = { ...P.gear[P.slot], name, ammo: o.ammo ?? 9, reserve: o.reserve ?? 50 }
    atx.game.hands.scale.setScalar(1)
    atx.game.effects.puffs.empty()
    atx.game.effects.scars.empty()
    window.held = { yaw: P.yaw, pitch: P.pitch }
  }
  window.walker = (f, r = 0, more = {}) => ({ ...structuredClone(proto), id: 'w' + f + r, ...at(f, r), yaw: base.yaw + Math.PI, speed: 0, attack: 0, hit: 0, hp: 5000, dead: 0, phase: 1, alert: false, ...more })
})
if (process.env.HOUR) await p.evaluate((h) => (window.HOUR = h), +process.env.HOUR)
const only = process.env.ONLY ? process.env.ONLY.split(',') : null
const some = (names) => (only ? names.filter((n) => only.includes(n)) : names)
const file = (n) => n.replace(/ /g, '_')
const guns = ['Pistol', 'Revolver', 'Rifle', 'Shotgun', 'Scoped rifle', 'Lever-action', 'Double-barrel', 'Crossbow', 'Nail gun', 'Flare gun', 'Compound bow']
const clubs = ['Baseball bat', 'Fire axe', 'Machete', 'Crowbar', 'Sledgehammer', 'Shovel', 'Golf club', 'Guitar', 'Road sign', 'Chainsaw']
const throws = ['Molotov', 'Pipe bomb', 'Propane tank', 'Cinder block', 'Fireworks']
async function shot(name, fn, arg) {
  const r = await p.evaluate(fn, arg)
  await p.locator('#world').screenshot({ path: `${out}/${name}.png` })
  console.log(name, JSON.stringify(r ?? null))
}
const run = {
  async zombies() {
    const N = await p.evaluate(() => window.LOOKS || 24)
    for (const hour of [10, 21])
      for (let g = 0; g < N / 6; g++) {
        if (hour === 21 && g > 1) break
        await shot(
          `zombies-${hour}-${g}`,
          ({ g, hour }) => {
            const s = atx.sim.state
            s.hours = hour
            P.vehicle = ''
            P.pitch = -0.07
            P.gear = P.gear
            atx.game.hands.scale.setScalar(0.0001)
            Object.assign(P, at(0, 0), { yaw: base.yaw })
            s.vehicles = []
            s.zombies = Array.from({ length: 6 }, (_, i) => ({
              ...structuredClone(proto),
              id: idOf(g * 6 + i),
              ...at(2.9, (i - 2.5) * 0.82),
              yaw: base.yaw + Math.PI + (i - 2.5) * 0.12,
              speed: i % 2 ? 0.9 : 0,
              attack: 0,
              hit: 0,
              hp: 100,
              dead: 0,
              phase: i,
            }))
            atx.sim.recount?.()
            atx.sim.awake = atx.sim.state.zombies
            step(30, 1 / 30)
            return atx.stats()
          },
          { g, hour }
        )
      }
  },
  async faces() {
    for (let g = 0; g < 4; g++)
      await shot(
        `faces-${g}`,
        (g) => {
          const s = atx.sim.state
          s.hours = 10
          P.pitch = -0.03
          atx.game.hands.scale.setScalar(0.0001)
          Object.assign(P, at(0, 0), { yaw: base.yaw })
          s.vehicles = []
          s.zombies = [0, 1, 2].map((i) => ({
            ...structuredClone(proto),
            id: idOf(g * 6 + i * 2),
            ...at(1.15, (i - 1) * 0.62),
            yaw: base.yaw + Math.PI + (i - 1) * 0.4,
            speed: 0,
            attack: i === 1 ? 0.5 : 0,
            hit: 0,
            hp: 100,
            dead: 0,
          }))
          atx.sim.awake = atx.sim.state.zombies
          step(20, 1 / 30)
        },
        g
      )
  },
  // The posted uniforms and the emergency crews, from the front and the back.
  async uniforms() {
    for (const back of [0, 1])
      await shot('uniforms-' + (back ? 'back' : 'front'), (back) => {
        const s = atx.sim.state
        s.hours = 10
        P.pitch = -0.1
        atx.game.hands.scale.setScalar(0.0001)
        Object.assign(P, at(0, 0), { yaw: base.yaw })
        s.vehicles = []
        s.zombies = [24, 25, 14, 20].map((look, i) => ({
          ...structuredClone(proto),
          id: 'u' + i,
          look,
          ...at(2.1, (i - 1.5) * 0.84),
          yaw: base.yaw + (back ? 0 : Math.PI) + (i - 1.5) * 0.1,
          speed: 0,
          attack: 0,
          hit: 0,
          hp: 100,
          dead: 0,
        }))
        atx.sim.awake = s.zombies
        step(20, 1 / 30)
      }, back)
  },
  async crowd() {
    for (const hour of [10, 17.6])
      await shot(
        `crowd-${hour}`,
        (hour) => {
          const s = atx.sim.state
          s.hours = hour
          P.pitch = -0.05
          atx.game.hands.scale.setScalar(1)
          Object.assign(P, at(0, 0), { yaw: base.yaw })
          s.vehicles = parked
          s.zombies = Array.from({ length: 90 }, (_, i) => ({
            ...structuredClone(proto),
            id: 'c' + i,
            kind: i % 9 === 0 ? 'crawler' : i % 4 === 0 ? 'runner' : 'shambler',
            ...at(4 + ((i * 7.3) % 45), ((i * 3.7) % 16) - 8),
            yaw: base.yaw + Math.PI,
            speed: 1,
            attack: 0,
            dead: 0,
            hp: 100,
            phase: i,
          }))
          atx.sim.awake = atx.sim.state.zombies
          step(30, 1 / 30)
          return atx.stats()
        },
        hour
      )
  },
  async weapons() {
    const names = await p.evaluate(() => {
      atx.game.hands.scale.setScalar(1)
      return (
        window.WEAPONS ?? [
          'Pistol',
          'Revolver',
          'Rifle',
          'Shotgun',
          'Scoped rifle',
          'Lever-action',
          'Double-barrel',
          'Crossbow',
          'Nail gun',
          'Flare gun',
          'Compound bow',
          'Chainsaw',
          'Baseball bat',
          'Fire axe',
          'Machete',
          'Crowbar',
          'Sledgehammer',
          'Shovel',
          'Golf club',
          'Guitar',
          'Road sign',
          'Molotov',
          'Pipe bomb',
          'Propane tank',
          'Cinder block',
          'Fireworks',
        ]
      )
    })
    for (const n of some(names))
      for (const fire of ['Rifle', 'Pistol'].includes(n) ? [0, 1] : [0])
        await shot(
          `weapon-${n.replace(/ /g, '_')}${fire ? '-fire' : ''}`,
          ({ n, fire }) => {
            const s = atx.sim.state
            s.hours = 10
            P.pitch = -0.05
            s.zombies = []
            s.vehicles = []
            Object.assign(P, at(0, 0), { yaw: base.yaw, vehicle: '', speed: 0, reload: 0, aim: false })
            P.gear[P.slot] = { ...P.gear[P.slot], name: n, ammo: 9, reserve: 50 }
            atx.game.hands.scale.setScalar(1)
            atx.sim.awake = atx.sim.state.zombies
            step(40, 1 / 30)
            if (fire) step(1, 1 / 60, [{ type: 'shot', id: P.id, name: n, x: P.x, y: P.y + 1.5, z: P.z }])
          },
          { n, fire }
        )
  },
  // One weapon through the day, and indoors, for the metal and what it mirrors.
  async steel() {
    for (const n of some(['Pistol', 'Revolver', 'Scoped rifle', 'Shotgun']))
      for (const [when, hour] of [['day', 12], ['dusk', 17.5], ['night', 22], ['room', 12]])
        await shot(`steel-${file(n)}-${when}`, ({ n, when, hour }) => {
          ready(n, { hour })
          if (when === 'room') {
            const door = atx.sim.access.find((a) => a.name === 'Lobby')?.door ?? atx.sim.access[0].door
            Object.assign(P, { x: door.x, y: door.y, z: door.z, yaw: door.yaw ?? base.yaw })
            window.held = { yaw: P.yaw, pitch: P.pitch }
            live(1, { use: true, ...held })
          }
          live(50, held)
          return { hour: atx.sim.state.hours, inside: P.inside }
        }, { n, when, hour }).finally(() => p.evaluate(() => (P.inside = '')))
  },
  // A script of your own, run in the page: PROBE=file.js
  async probe() {
    console.log(JSON.stringify(await p.evaluate(await readFile(process.env.PROBE, 'utf8')), null, 1))
  },
  // Down each set of sights, with a body to aim at 14 m off.
  async aims() {
    for (const n of some([...guns, 'Chainsaw', 'Fire axe']))
      await shot(`aim-${file(n)}`, (n) => {
        ready(n, { zombies: [walker(14)] })
        live(70, { aim: true, ...held })
        return [atx.game.camera.fov, atx.game.hands.handling.aim]
      }, n)
  },
  // Each gun's sights on a body that stands still 12 m off, as the player sees
  // it, scope and all. VIEW=480x1040 gives another shape of screen.
  async line() {
    for (const n of some(guns)) {
      const seen = await p.evaluate((n) => {
        const m = walker(12)
        ready(n, { zombies: [m], pitch: -0.022, hour: window.HOUR })
        for (let i = 0; i < 90; i++) {
          Object.assign(m, at(12, 0), { yaw: base.yaw + Math.PI, speed: 0, attack: 0 })
          live(1, { aim: true, ...held })
        }
        const f = atx.game.focus, lens = document.getElementById('scope')
        lens.style.visibility = 'visible'
        document.getElementById('hud').hidden = false
        document.getElementById('home').hidden = true
        lens.hidden = f.kind !== 'round'
        lens.dataset.shape = f.kind
        lens.style.opacity = f.opacity
        lens.style.setProperty('--enter', 1)
        lens.style.setProperty('--dx', 0)
        lens.style.setProperty('--dy', 0)
        document.getElementById('power').textContent = f.scale + '×'
        // Where the front sight stands on the screen, -1 to 1.
        const hands = atx.game.hands, bead = hands.pivots?.bead?.at
        if (!bead) return
        const v = atx.game.camera.position.clone().set(...bead).applyMatrix4(hands.matrixWorld).project(atx.game.camera)
        return [v.x.toFixed(4), v.y.toFixed(4)]
      }, n)
      await p.screenshot({ path: `${out}/line-${file(n)}.png` })
      console.log('line', n, JSON.stringify(seen ?? null))
    }
    await p.evaluate(() => (document.getElementById('scope').hidden = document.getElementById('hud').hidden = true))
  },
  // Through the scopes, with the eyepiece the page lays over the picture.
  async scopes() {
    for (const n of some(['Rifle', 'Scoped rifle']))
      for (const [i, ticks] of [4, 5, 60].entries()) {
        await p.evaluate(({ n, i, ticks }) => {
          if (!i) ready(n, { zombies: [walker(38), walker(60, 3)] })
          live(ticks, { aim: true, ...held })
          const f = atx.game.focus, lens = document.getElementById('scope')
          lens.style.visibility = 'visible'
          document.getElementById('hud').hidden = false
          document.getElementById('home').hidden = true
          lens.hidden = !(f.progress > 0)
          lens.dataset.shape = f.kind
          lens.style.opacity = f.opacity
          lens.style.setProperty('--enter', 1.23 - 0.23 * f.progress)
          lens.style.setProperty('--dx', f.drift.x.toFixed(3))
          lens.style.setProperty('--dy', f.drift.y.toFixed(3))
        }, { n, i, ticks })
        await p.screenshot({ path: `${out}/scope-${file(n)}-${i}.png` })
      }
    await p.evaluate(() => (document.getElementById('scope').hidden = document.getElementById('hud').hidden = true))
  },
  // Short films at thirty frames a second, stepped so that none is dropped:
  // each gun brought up, fired and reloaded; swings; throws; the scopes.
  // FFMPEG names the encoder (Playwright's own will do).
  async clips() {
    const lens = () => {
      const f = atx.game.focus, el = document.getElementById('scope')
      el.style.visibility = 'visible'
      document.getElementById('hud').hidden = false
      document.getElementById('home').hidden = true
      el.hidden = !(f.progress > 0)
      el.dataset.shape = f.kind
      el.style.opacity = f.opacity
      el.style.setProperty('--enter', 1.23 - 0.23 * f.progress)
      el.style.setProperty('--dx', f.drift.x.toFixed(3))
      el.style.setProperty('--dy', f.drift.y.toFixed(3))
    }
    await p.evaluate('window.lens=' + lens)
    const film = async (name, frames, begin, arg, each) => {
      const enc = spawn(process.env.FFMPEG || 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '24', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/${name}.webm`], { stdio: ['pipe', 'inherit', 'inherit'] })
      const done = new Promise((r) => enc.on('close', r))
      await p.evaluate(begin, arg)
      for (let i = 0; i < frames; i++) {
        const over = await p.evaluate(each, { i, t: i / 30, ...arg })
        enc.stdin.write(await p.screenshot({ type: 'jpeg', quality: 92 }))
        if (over) break
      }
      enc.stdin.end()
      console.log('clip', name, await done)
    }
    for (const n of some(guns))
      await film('gun-' + file(n), 330, ({ n }) => {
        ready(n, { ammo: { Rifle: 14, 'Nail gun': 14, Crossbow: 1, 'Compound bow': 1, 'Flare gun': 1, 'Double-barrel': 2 }[n] ?? 3, zombies: [walker(11, -0.7, { hp: 90 }), walker(17, 1.1, { hp: 90 }), walker(26, 0.2, { hp: 90 })] })
        live(30, held)
        window.began = window.rest = 0
        window.line = { ...held }
      }, { n }, ({ n, t }) => {
        // Look about, bring it up, spend what is in it, then reload.
        // The eye follows whoever is nearest, at the neck, as a hand would.
        const foe = atx.sim.state.zombies.filter((z) => z.hp > 0).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0]
        const goal = foe && t > 1 && !began ? { yaw: held.yaw + Math.atan2(Math.sin(Math.atan2(foe.x - P.x, P.z - foe.z) - held.yaw), Math.cos(Math.atan2(foe.x - P.x, P.z - foe.z) - held.yaw)), pitch: Math.atan2(foe.y + 1.45 - P.y - 1.62, Math.hypot(foe.x - P.x, foe.z - P.z)) } : { yaw: held.yaw + (t < 1 ? 0.12 * Math.sin(t * 6.28) : 0), pitch: held.pitch }
        line.yaw += (goal.yaw - line.yaw) * 0.25
        line.pitch += (goal.pitch - line.pitch) * 0.25
        const look = { yaw: line.yaw, pitch: line.pitch }
        const aim = t > 1.2 && P.gear[P.slot].ammo > 0 && !began
        const auto = n === 'Rifle' || n === 'Nail gun'
        const shoot = aim && t > 2 && (auto || Math.floor(t * 30) % 24 === 0)
        if (!began && t > 2 && P.gear[P.slot].ammo === 0) window.began = t
        live(2, { ...look, aim: aim || (began && t < began + 0.35), fire: shoot, reload: began && t > began + 0.4 && t < began + 0.5 })
        lens()
        return began && t > began + 1.5 && P.reload <= 0 && !(window.rest = (window.rest ?? 0) + 1, window.rest < 20)
      })
    for (const n of some(['Fire axe', 'Machete', 'Baseball bat', 'Sledgehammer', 'Guitar', 'Chainsaw']))
      await film('swing-' + file(n), 130, ({ n }) => {
        ready(n, { ammo: 200, zombies: [walker(1.7, 0, { hp: 260 }), walker(4, 0.6, { hp: 160 })] })
        live(40, held)
      }, { n }, ({ n, t }) => void (live(2, { ...held, fire: t > 0.6 && (n === 'Chainsaw' ? t < 3 : t < 3.4) }), lens()))
    for (const n of some(['Molotov', 'Pipe bomb', 'Fireworks', 'Cinder block']))
      await film('throw-' + file(n), 200, ({ n }) => {
        ready(n, { ammo: 2, pitch: -0.13, hour: n === 'Fireworks' ? 21 : 18.6, zombies: [walker(13, -0.6), walker(15, 1), walker(16, 0)] })
        live(40, held)
      }, { n }, ({ t }) => void (live(2, { ...held, fire: t > 0.6 && t < 0.7 }), lens()))
    await p.evaluate(() => (document.getElementById('scope').hidden = document.getElementById('hud').hidden = true))
  },
  async reloads() {
    for (const n of some(guns))
      for (let i = 0; i < 10; i++)
        await shot(`reload-${file(n)}-${i}`, ({ n, i }) => {
          if (!i) {
            ready(n, { ammo: 4 })
            live(50, held)
            if (n !== 'Rifle') P.gear[P.slot].ammo = 0
            live(1, { reload: true, ...held })
            window.full = P.reload
          }
          // One round of a tube, or the whole of the rest.
          let guard = 0
          while (P.reload > 0 && 1 - P.reload / full < (i + 0.5) / 10 && guard++ < 400) live(1, held)
          return +(1 - P.reload / full).toFixed(2)
        }, { n, i })
  },
  async swings() {
    for (const n of some([...clubs, ...throws]))
      for (let i = 0; i < 10; i++)
        await shot(`swing-${file(n)}-${i}`, ({ n, i, thrown }) => {
          if (!i) {
            ready(n, { zombies: thrown ? [] : [walker(1.5)] })
            live(50, held)
          }
          live(i ? 3 : 2, { fire: i < 9, ...held })
        }, { n, i, thrown: throws.includes(n) })
  },
  async shots() {
    for (const n of some(guns))
      for (const [i, ticks] of [0, 1, 2, 3, 5, 8, 12, 14].entries())
        await shot(`shot-${file(n)}-${i}`, ({ n, i, ticks }) => {
          if (!i) {
            ready(n, { hour: 10 })
            live(50, held)
            live(1, { fire: true, ...held })
          } else live(ticks, held)
        }, { n, i, ticks })
  },
  // The air at a strike, and what it leaves.
  async marks() {
    for (const [name, surface] of [['Rifle', 'concrete'], ['Rifle', 'brick'], ['Rifle', 'glass'], ['Rifle', 'metal'], ['Rifle', 'wood'], ['Rifle', 'grass'], ['Rifle', 'water'], ['Shotgun', 'concrete'], ['Rifle', 'body'], ['Shotgun', 'body']])
      for (const [i, ticks] of [2, 6, 60].entries())
        await shot(`mark-${name}-${surface}-${i}`, ({ surface, i, ticks, name }) => {
          const fx = atx.game.effects
          if (!i) {
            ready(name, { pitch: surface === 'body' ? -0.12 : -0.35, zombies: surface === 'body' ? [walker(3.2)] : [] })
            fx.kindOf = surface === 'body' ? undefined : surface
            live(40, held)
            if (surface === 'water') {
              const q = at(4.2, 0)
              atx.game.draw(atx.sim, P, 1 / 60, [{ type: 'impact', id: 'x', name: 'water', x: q.x, y: q.y, z: q.z }])
            } else live(1, { fire: true, aim: true, ...held })
          }
          live(ticks, held)
        }, { surface, i, ticks, name })
  },
  async blasts() {
    for (const hour of [10, 21])
      for (const n of some(['Pipe bomb', 'Propane tank', 'Fireworks', 'Flare gun', 'Molotov']))
        for (const [i, ticks] of [2, 4, 8, 16, 30, 60, 100].entries())
          await shot(`blast-${hour}-${file(n)}-${i}`, ({ n, i, ticks, hour }) => {
            if (!i) {
              ready('Pistol', { hour, pitch: 0.12 })
              atx.game.hands.scale.setScalar(0.0001)
              live(20, held)
              const q = at(16, 0)
              atx.game.draw(atx.sim, P, 1 / 60, [{ type: 'blast', id: P.id, name: n, x: q.x, y: q.y, z: q.z }])
            }
            live(ticks, held)
            return { ...atx.game.effects.load, ...atx.stats() }
          }, { n, i, ticks, hour })
  },
  async fires() {
    for (const hour of [10, 21])
      for (const kind of ['fuel', 'thermite'])
        for (const [i, ticks] of [10, 25, 60, 120, 210].entries())
          await shot(`fire-${hour}-${kind}-${i}`, ({ kind, i, ticks, hour }) => {
            if (!i) {
              ready('Pistol', { hour })
              atx.game.hands.scale.setScalar(0.0001)
              live(20, held)
              atx.sim.state.fires = [{ id: 'f' + hour + kind, ...at(6, 0), r: kind === 'fuel' ? 2.6 : 2.5, left: kind === 'fuel' ? 6 : 40, owner: P.id, kind }]
            }
            live(ticks, held)
            return { ...atx.game.effects.load, ...atx.stats() }
          }, { kind, i, ticks, hour })
  },
  async vehicles() {
    const names = [
      'Sedan',
      'Police cruiser',
      'Pickup',
      'City bus',
      'Fire truck',
      'Golf cart',
      'Bike',
      'E-scooter',
      'Pedicab',
      'Kayak',
      'Pontoon boat',
      'Tesla Model 3',
      'Tesla Model Y',
      'Cybertruck',
      'Cybercab',
      'Waymo',
      'Zoox',
      'State trooper SUV',
      'Grackle',
    ]
    for (const n of names)
      for (const v of [0, 1])
        await shot(
          `vehicle-${n.replace(/ /g, '_')}-${v}`,
          ({ n, v }) => {
            const s = atx.sim.state
            s.hours = 10
            s.zombies = []
            atx.game.hands.scale.setScalar(0.0001)
            const src = parked.find((a) => a.name === n) ?? { ...parked.find((a) => a.name === 'Sedan'), name: n }
            const big = n === 'City bus' || n === 'Fire truck',
              small = ['Bike', 'E-scooter', 'Kayak'].includes(n)
            const d = big ? 9.5 : small ? 2.6 : 5.2
            const c = {
              ...structuredClone(src),
              id: 'show' + n,
              ...at(d, 0),
              yaw: base.yaw + (v ? 0.65 : Math.PI + 0.65),
              driver: '',
              speed: 0,
              hp: 100,
            }
            s.vehicles = [c]
            Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: big ? -0.03 : -0.17, vehicle: '' })
            atx.sim.awake = atx.sim.state.zombies
            step(10, 1 / 30)
            return atx.stats()
          },
          { n, v }
        )
  },
  // Close by, in the evening with somebody driving, wrecked, and a parked row.
  async fleet() {
    const names = ['Sedan', 'Police cruiser', 'Pickup', 'City bus', 'Fire truck', 'Golf cart', 'Pedicab', 'Bike']
    const pose = ({ names, hour, extra, far, turn, ids }) => {
      const s = atx.sim.state
      s.hours = hour
      s.zombies = []
      atx.sim.awake = []
      atx.game.hands.scale.setScalar(0.0001)
      s.vehicles = names.map((n, i) => {
        const [f, r] = far[i]
        return { ...structuredClone(parked.find((a) => a.name === n)), id: (ids ?? 'row') + i, ...at(f, r), yaw: base.yaw + turn[i % turn.length], driver: '', speed: 0, hp: 100, ...extra }
      })
      Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: -0.12, vehicle: '' })
      step(12, 1 / 30)
      return atx.stats()
    }
    const row = names.map((_, i) => [7 + 9 * (i >> 1), i % 2 ? 3.4 : -3.4])
    await shot('fleet-row', pose, { names, hour: 10, far: row, turn: [0.3, Math.PI - 0.3] })
    await shot('fleet-row-late', pose, { names, hour: 17.4, far: row, turn: [0.3, Math.PI - 0.3] })
    const cars = Array.from({ length: 10 }, (_, i) => (i % 3 === 2 ? 'Pickup' : 'Sedan'))
    await shot('fleet-parked', pose, { names: cars, hour: 13, far: cars.map((_, i) => [5 + 6.4 * (i >> 1), i % 2 ? 4 : -4]), turn: [0, Math.PI], ids: 'lot' })
    for (const n of names.slice(0, 5)) {
      const d = n === 'City bus' || n === 'Fire truck' ? 9 : 5
      const file = n.replace(/ /g, '_')
      await shot('fleet-night-front-' + file, pose, { names: [n], hour: 21, far: [[d, 0.6]], turn: [Math.PI + 0.5], extra: { driver: 'someone' } })
      await shot('fleet-night-back-' + file, pose, { names: [n], hour: 21, far: [[d, -0.6]], turn: [0.5], extra: { driver: 'someone' } })
      await shot('fleet-wreck-' + file, pose, { names: [n], hour: 10, far: [[d, 0]], turn: [Math.PI + 0.65], extra: { hp: 0 } })
      await shot('fleet-hurt-' + file, pose, { names: [n], hour: 10, far: [[d, 0]], turn: [Math.PI + 0.65], extra: { hp: 25 } })
    }
    await shot('fleet-close-Sedan', pose, { names: ['Sedan'], hour: 10, far: [[2.9, -0.9]], turn: [Math.PI + 0.9], ids: 'c' })
    await shot('fleet-close-Pickup', pose, { names: ['Pickup'], hour: 10, far: [[3.4, -0.9]], turn: [0.9], ids: 'c' })
  },
  // Milliseconds a frame with a street of parked cars, the card kept in step,
  // and without them: the difference is what the vehicles cost.
  async pace() {
    for (const full of [0, 1])
      await shot(
        'pace-' + full,
        (full) => {
          const s = atx.sim.state
          s.hours = 13
          s.zombies = []
          atx.sim.awake = []
          atx.game.hands.scale.setScalar(0.0001)
          const kinds = ['Sedan', 'Pickup', 'Sedan', 'Police cruiser', 'City bus', 'Sedan', 'Pickup', 'Fire truck', 'Sedan', 'Golf cart']
          s.vehicles = !full ? [] : Array.from({ length: 20 }, (_, i) => ({ ...structuredClone(parked.find((a) => a.name === kinds[i % 10])), id: 'pace' + i, ...at(5 + 7.5 * (i >> 1), i % 2 ? 4.2 : -4.2), yaw: base.yaw + (i % 2 ? Math.PI : 0), driver: '', speed: 0, hp: 100 }))
          Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: -0.08, vehicle: '' })
          step(20, 1 / 30)
          const gl = atx.game.renderer.getContext(), px = new Uint8Array(4)
          const sync = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
          const times = []
          for (let i = 0; i < 90; i++) {
            const t = performance.now()
            step(1, 1 / 60)
            sync()
            times.push(performance.now() - t)
          }
          times.sort((a, b) => a - b)
          return { median: +times[45].toFixed(2), slow: +times[85].toFixed(2), ...atx.stats() }
        },
        full
      )
  },
  // The cars where a new game leaves them, from above and at eye level.
  async parked() {
    const list = await p.evaluate(() => parked.filter((v) => !/^e/.test(v.id) && !v.wing).map((v) => v.id))
    for (const id of list)
      for (const high of [0, 1])
        await shot(
          `parked-${id}-${high ? 'above' : 'eye'}`,
          ({ id, high }) => {
            const s = atx.sim.state, v = parked.find((a) => a.id === id)
            s.hours = 13
            s.zombies = []
            atx.sim.awake = []
            s.vehicles = parked
            atx.game.hands.scale.setScalar(0.0001)
            const a = v.yaw + 2.5, d = high ? 1.5 : 7
            const x = v.x + Math.sin(a) * d, z = v.z - Math.cos(a) * d
            Object.assign(P, { x, z, y: high ? v.y + 19 : atx.sim.ground(x, z, v.y), yaw: Math.atan2(v.x - x, z - v.z), pitch: high ? -1.4 : -0.1, vehicle: '' })
            step(45, 1 / 30)
            return [v.name, v.x, v.z]
          },
          { id, high }
        )
  },
  // Every upgrade kit, on the body it is made for.
  async kits() {
    const sets = {
      'Fire truck': ['hose', 'ladder', 'foam'],
      'Police cruiser': ['bumper', 'lights', 'spikes', 'jingle'],
      'State trooper SUV': ['bumper', 'lights', 'spikes', 'jingle'],
      'City bus': ['armor', 'plow', 'fortress'],
      Pickup: ['lamp', 'generator'],
      'Golf cart': ['trailer'],
      Bike: ['rack'],
      Pedicab: ['seat'],
      'E-scooter': ['battery'],
      Kayak: ['tackle', 'drybag'],
      'Pontoon boat': ['bowgun', 'grill'],
    }
    for (const [n, list] of Object.entries(sets))
      for (const v of [0, 1])
        await shot(
          `kits-${n.replace(/ /g, '_')}-${v}`,
          ({ n, list, v }) => {
            const s = atx.sim.state
            s.hours = 10
            s.zombies = []
            atx.sim.awake = []
            atx.game.hands.scale.setScalar(0.0001)
            const big = n === 'City bus' || n === 'Fire truck'
            const c = { ...structuredClone(parked.find((a) => a.name === n) ?? { ...parked.find((a) => a.name === 'Sedan'), name: n }), id: 'kit' + n, ...at(big ? 10 : ['Bike', 'E-scooter', 'Kayak'].includes(n) ? 2.8 : 5.4, 0), yaw: base.yaw + (v ? 0.65 : Math.PI + 0.65), driver: '', speed: 0, hp: 100, cargo: true, rack: 'x', kits: Object.fromEntries(list.map((k) => [k, true])) }
            s.vehicles = [c]
            Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: big ? 0.02 : -0.12, vehicle: '' })
            step(10, 1 / 30)
          },
          { n, list, v }
        )
  },
  // Each rare creature by day, dusk and night, near and far, all round, at
  // every size it comes in, and a strip of frames through every move.
  async creatures(only, moves) {
    const kinds = { gorger: [0, 9, 26], howler: [0], spire: [0], brood: [0], drowned: [0] }
    const stand = (o) => {
      const s = atx.sim.state
      s.hours = o.hour ?? 10
      atx.game.hands.scale.setScalar(0.0001)
      s.vehicles = o.cars ? parked : []
      s.slicks = s.hurled = []
      const d = o.d ?? 6
      const m = {
        ...structuredClone(proto), id: o.id ?? 'show-' + o.kind + (o.mass ?? 0), kind: o.kind, mass: o.mass ?? 0,
        ...at(d, o.side ?? 0), yaw: base.yaw + Math.PI + (o.turn ?? 0), hp: o.dead ? 0 : 500, dead: o.dead ?? 0, speed: o.speed ?? 0, attack: 0, hit: 0,
        beast: { phase: o.phase ?? 0, move: o.move ?? 0, t: o.t ?? 0, wounds: o.wounds ?? Array(8).fill(0), gone: o.gone ?? 0, aim: P.id, seed: 1, mind: {} },
      }
      s.zombies = [m]
      atx.sim.awake = s.zombies
      Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: o.pitch ?? Math.atan2(o.aim ?? 0, d), hp: 100, vehicle: '' })
      if (o.up) P.y += o.up
      return m
    }
    await p.evaluate((f) => (window.stand = eval(f)), '(' + stand + ')')
    if (moves?.startsWith('live')) {
      const [, one] = moves.split('=')
      for (const [name, o] of Object.entries(moments[only] ?? {})) if (!one || one === name) await live(`live-${only}-${name}`, o)
      return
    }
    for (const [kind, masses] of Object.entries(kinds)) {
      if (only && only !== kind) continue
      const known = await p.evaluate((k) => atx.game.horde.menagerie?.moves(k) ?? [], kind)
      const tall = (mass) => (kind === 'gorger' ? 1.64 * (1.25 + 0.07 * mass) : kind === 'spire' ? 1.5 : 1.8)
      if (!moves)
        for (const mass of masses) {
          const h = tall(mass)
          const tag = `creature-${kind}${masses.length > 1 ? '-' + mass : ''}`
          for (const [name, o] of Object.entries({
            day: { hour: 10 }, dusk: { hour: 18.3 }, night: { hour: 21.5 },
            back: { hour: 10, turn: Math.PI * 0.85 }, side: { hour: 15, turn: Math.PI / 2 },
            close: { hour: 10, near: 0.42, aim: h * 0.62 - 1.62 }, 'close-dusk': { hour: 18.3, near: 0.42, turn: 0.5, aim: h * 0.62 - 1.62 },
            far: { hour: 10, d: 60 }, 'far-night': { hour: 21.5, d: 60 },
            hurt: { hour: 10, wounds: Array(8).fill(0.7) },
          }))
            await shot(`${tag}-${name}`, (o) => { stand(o); step(24, 1 / 30); return atx.stats() }, { kind, mass, d: Math.max(2.6, h * 1.35 * (o.near ?? 1)), aim: h * 0.5 - 1.62, ...o })
          await strip(`${tag}-turntable`, { kind, mass, h, frames: 8, spin: true })
        }
      // Every size from the same spot, with a car and a man beside them.
      if (!moves && masses.length > 1)
        for (const hour of [10, 21.5])
          await shot(`creature-${kind}-sizes${hour > 12 ? '-night' : ''}`, ({ kind, masses, hour }) => {
            const s = atx.sim.state
            const all = masses.map((mass, i) => stand({ kind, mass, hour, id: 'size' + i, d: 13, side: [-5.2, -1.6, 3.4][i], turn: [-0.35, -0.1, 0.25][i], aim: 0.9 }))
            const man = { ...structuredClone(proto), id: 'size-man', ...at(13, -7.4), yaw: base.yaw + Math.PI, hp: 100, dead: 0, speed: 0, attack: 0, hit: 0 }
            s.zombies = [...all, man]
            atx.sim.awake = s.zombies
            s.vehicles = [{ ...structuredClone(parked.find((v) => v.name === 'Sedan') ?? parked[0]), id: 'size-car', ...at(14, 8.6), yaw: base.yaw + 0.5, speed: 0, hp: 100, inside: '', roof: '', driver: '' }]
            step(24, 1 / 30)
            return atx.stats()
          }, { kind, masses, hour })
      const wanted = moves?.split(',')
      for (const [i, m] of known.entries()) {
        if (wanted && !wanted.includes(m.name)) continue
        const mass = masses[Math.min(1, masses.length - 1)]
        await strip(`strip-${kind}-${m.name}`, { kind, mass, h: tall(mass), move: i, time: m.time || 3, frames: 10 })
      }
    }
  },
  async hunts(only) {
    await p.evaluate(() => {
      const sim = atx.sim, s = sim.state
      window.clear = (hour) => {
        s.hours = hour
        s.vehicles = []
        Object.assign(s, { slicks: [], hurled: [], shots: [] })
        s.zombies = []
        Object.assign(P, { hp: 100, vehicle: '', roof: '', inside: '', idle: 0 })
        delete P.rig; delete P.held; delete P.flung
      }
      const face = (from, to) => Math.atan2(to.x - from.x, from.z - to.z)
      // The eye follows what it is told to, no faster than a person's.
      window.watch = (to, k = 0.12) => {
        const yaw = face(P, to), d = Math.hypot(to.x - P.x, to.z - P.z)
        P.yaw += Math.atan2(Math.sin(yaw - P.yaw), Math.cos(yaw - P.yaw)) * k
        P.pitch += (Math.atan2(to.y - P.y - 1.62, d) - P.pitch) * k
      }
      window.live = (n, cmd = {}) => {
        for (let i = 0; i < n; i++) atx.game.draw(sim, P, 1 / 60, sim.step({ [atx.local]: cmd }))
      }
      // A Spire asleep on a face that can be seen from the street.
      window.den = (lowest = 18, highest = 70) => {
        const list = sim.world.buildings.filter((b) => b.h > lowest && b.h < highest && Math.hypot(b.p[0][0] - base.x, b.p[0][1] - base.z) < 700)
        for (const b of list)
          for (let i = 0; i < b.p.length; i++) {
            const [ax, az] = b.p[i], [bx, bz] = b.p[(i + 1) % b.p.length], l = Math.hypot(bx - ax, bz - az)
            if (l < 14) continue
            for (const e of [1, -1]) {
              const nx = (e * (bz - az)) / l, nz = (-e * (bx - ax)) / l, cx = (ax + bx) / 2, cz = (az + bz) / 2
              const q = (d) => ({ x: cx + nx * d, z: cz + nz * d, y: sim.ground(cx + nx * d, cz + nz * d) })
              const here = q(13)
              if ([2, 6, 10, 14, 18].some((d) => { const g = q(d); return sim.solid(g.x, g.y + 1, g.z) || sim.solid(g.x, g.y + 9, g.z) }) || Math.abs(here.y - q(2).y) > 1.5) continue
              // It only takes to a wall while nobody is near.
              Object.assign(P, q(90))
              const m = sim.spawn(q(2.5), '', 'spire')
              live(3)
              Object.assign(P, here, { yaw: face(here, m), pitch: 0.3 })
              if (m.beast?.phase === 1 && m.y - here.y > 5 && m.y - here.y < 17 && Math.hypot(m.x - here.x, m.z - here.z) < 17 && sim.visible({ x: here.x, y: here.y + 1.6, z: here.z }, { x: m.x, y: m.y + 1, z: m.z })) return m
              s.zombies = s.zombies.filter((z) => z !== m)
            }
          }
        throw Error('no wall')
      }
    })
    const film = async (name, seconds, begin, each) => {
      if (only && only !== name) return
      // Set the scene first: an encoder left waiting keeps the whole run open.
      await p.evaluate(begin, +(process.env.HOUR ?? 10))
      const enc = spawn(process.env.FILM || 'ffmpeg', ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '24', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/hunt-${name}.webm`], { stdio: ['pipe', 'inherit', 'inherit'] })
      const done = new Promise((r) => { enc.on('close', r); enc.on('error', r) })
      enc.stdin.on('error', () => {})
      await mkdir(`${out}/hunt-${name}`, { recursive: true })
      const told = []
      try {
        for (let i = 0; i < seconds * 30; i++) {
          told.push(await p.evaluate(each, i / 30))
          const f = await p.screenshot({ type: 'jpeg', quality: 92 })
          enc.stdin.write(f)
          if (i % (process.env.EVERY ?? 6) === 0) await writeFile(`${out}/hunt-${name}/${String(i).padStart(4, '0')}.jpg`, f)
        }
      } finally {
        enc.stdin.end()
      }
      console.log('hunt', name, await done, [...new Set(told)].join(' '))
    }
    const say = () => {
      // A Howler keeps its distance; the camera keeps up with it, and leaves it no breath for shrieking.
      window.follow = () => {
        if (M.beast) M.beast.mind.hoarse = 9
        live(2, { yaw: P.yaw, pitch: P.pitch, aim: true, ...(Math.hypot(M.x - P.x, M.z - P.z) > 6 ? { forward: 1, sprint: true } : {}) })
      }
      window.said = (m) => (m.beast ? atx.game.horde.menagerie.moves(m.kind)[m.beast.move].name + m.beast.phase : '')
    }
    await p.evaluate(say)
    // The same meeting in any build, for setting an old one beside a new one.
    for (const kind of ['spire', 'howler'])
      if (only === 'meet-' + kind) await film(only, 14, `((kind) => {
        clear(${+(process.env.HOUR ?? 10)})
        Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: 0 })
        window.M = atx.sim.spawn(at(kind === 'spire' ? 16 : 9, 1), '', kind)
        Object.assign(M, { yaw: base.yaw + Math.PI, alert: 30 })
        if (kind === 'howler') atx.game.hands.scale.setScalar(0.0001)
        if (kind === 'howler') for (let i = 0; i < 16; i++) atx.sim.spawn(at(20 + (i % 5) * 3, ((i * 7.3) % 20) - 10), '', 'shambler')
      })('${kind}')`, (t) => {
        if (M.kind === 'howler') follow()
        else live(2)
        watch({ x: M.x, y: M.y + 1.1, z: M.z }, 0.2)
        P.hp = 100
        return said(M)
      })
    if (only?.startsWith('meet-')) return
    // Asleep, seen, still while you look; look away and it comes.
    await film('den', 16, (hour) => {
      clear(hour)
      window.M = den()
      window.away = { x: P.x * 2 - M.x + 6, z: P.z * 2 - M.z, y: P.y + 1.6 }
    }, (t) => {
      live(2)
      watch(t > 3 && t < 4.6 ? away : { x: M.x, y: M.y + (M.beast.phase === 1 ? 1.1 : 0.8), z: M.z }, t > 4.6 ? 0.3 : 0.12)
      P.hp = Math.max(P.hp, 40)
      return said(M)
    })
    // On a roof with it coming up the face: the look over the edge, the fight, the shove.
    await film('roof', 15, (hour) => {
      clear(hour)
      window.M = den(14, 40)
      const yaw = M.yaw, u = Math.sin(yaw), v = -Math.cos(yaw)
      let y = M.y
      while (atx.sim.solid(M.x + u * 1.2, y, M.z + v * 1.2) && y < M.y + 80) y += 0.5
      const f = atx.sim.support(M.x + u * 5, M.z + v * 5, y + 1)
      Object.assign(P, { x: M.x + u * 5, z: M.z + v * 5, y: f.y, roof: 'sky', yaw: yaw + Math.PI, pitch: -0.1 })
      window.edge = { x: M.x + u, y: f.y + 0.3, z: M.z + v }
      M.alert = 30
      M.beast.mind.will = 1
    }, (t) => {
      const beating = P.held && Math.floor(t * 8) % 2 === 0
      live(2, t > 14 && beating ? { use: true } : {})
      const over = M.beast.phase !== 1 || M.y > P.y - 2.4
      watch(over ? { x: M.x, y: M.y + 1, z: M.z } : edge, 0.2)
      P.hp = Math.max(P.hp, 40)
      return said(M)
    })
    // With your back to the drop: shoved, the ledge, one reach over it, and up.
    await film('ledge', 13, (hour) => {
      clear(hour)
      window.M = den(14, 40)
      const u = Math.sin(M.yaw), v = -Math.cos(M.yaw)
      let y = M.y
      while (atx.sim.solid(M.x + u * 1.2, y, M.z + v * 1.2) && y < M.y + 80) y += 0.5
      const f = atx.sim.support(M.x + u * 5, M.z + v * 5, y + 1)
      Object.assign(P, { x: M.x + u * 1.7, z: M.z + v * 1.7, y: f.y, roof: 'sky', yaw: Math.atan2(u, -v), pitch: 0 })
      Object.assign(M, { x: M.x + u * 6, z: M.z + v * 6, y: f.y, roof: 'sky', alert: 30 })
      M.beast.phase = 0
      M.beast.mind.will = 2
      window.hung = 0
    }, (t) => {
      if (P.held) hung ||= t
      live(2, hung && t > hung + 3.2 && Math.floor(t * 8) % 2 === 0 ? { jump: true } : {})
      watch({ x: M.x, y: M.y + (P.held ? 0.7 : 1.1), z: M.z }, 0.25)
      P.hp = Math.max(P.hp, 40)
      return said(M) + (P.held ? '-held' : '')
    })
    // The breath, the crowd turning to it, the call; then the next one cut off.
    await film('call', 13, (hour) => {
      clear(hour)
      Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: 0 })
      window.M = atx.sim.spawn(at(9, 0), '', 'howler')
      atx.game.hands.scale.setScalar(0.0001)
      M.yaw = base.yaw + Math.PI
      Object.assign(M, { alert: 30 })
      for (let i = 0; i < 26; i++) atx.sim.spawn(at(19 + (i % 7) * 3, ((i * 7.3) % 24) - 12), '', 'shambler')
    }, (t) => {
      follow()
      if (t > 5 && M.beast.mind.rest > 0.2) M.beast.mind.rest = 0.2
      if (t > 5.5 && t < 9 && said(M).startsWith('swell') && M.beast.t > 1) atx.sim.damage(M, P, 50, 'left lung')
      watch({ x: M.x, y: M.y + 1.3, z: M.z }, 0.2)
      P.hp = 100
      return said(M)
    })
  },
  // Friends in every seat: from the kerb, and what each of them sees.
  // `seats` for all, ONLY=Sedan,Zoox for some, EYES=0 for the outside alone.
  async seats() {
    const names = some(['Sedan', 'Police cruiser', 'State trooper SUV', 'Tesla Model 3', 'Tesla Model Y', 'Cybertruck', 'Cybercab', 'Waymo', 'Zoox', 'Pickup', 'Fire truck', 'City bus', 'Golf cart', 'Pedicab', 'Pontoon boat'])
    // Straight off the canvas: a frozen page never settles for a screenshot.
    const shot = async (name, fn, arg) => {
      await p.evaluate(fn, arg)
      const url = await p.evaluate(() => {
        step(1, 1 / 60)
        return document.getElementById('world').toDataURL('image/jpeg', 0.92)
      })
      await writeFile(`${out}/${name}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
      console.log(name)
    }
    for (const name of names) {
      const n = await p.evaluate((name) => {
        ready('Rifle')
        window.load = (seat) => {
          const s = atx.sim.state
          const v = { ...structuredClone(parked.find((a) => a.name === name)), id: 'ride', ...at(0, 0), yaw: base.yaw, driver: 'd', speed: 0, hp: 100, riders: [] }
          s.vehicles = [v]
          for (const id of Object.keys(s.players)) if (id !== atx.local) delete s.players[id]
          const guns = ['Rifle', 'Shotgun', 'Pistol', 'Lever-action']
          const free = atx.sim.berths(v).slice(0, 4)
          delete P.seat
          delete P.berth
          free.forEach((_, i) => {
            const id = i === seat ? P.id : 'friend' + i
            if (i !== seat) s.players[id] = { ...structuredClone(P), id, gear: [{ name: guns[i], ammo: 9, reserve: 9 }], slot: 0 }
            const side = free[i].at[2] < 0 ? -1 : 1
            Object.assign(s.players[id], { seat: v.id, berth: i, vehicle: '', yaw: v.yaw + side * [0.7, 1.3, 1.5, 0.9][i], pitch: 0 })
            v.riders.push(id)
          })
          s.players.d = { ...structuredClone(P), id: 'd', vehicle: v.id, yaw: v.yaw, pitch: 0 }
          delete s.players.d.seat
          for (const id of v.riders) atx.sim.settle(id)
          return free.length
        }
        const n = load(-1)
        window.outside = (f, r, up, turn, pitch) => {
          Object.assign(P, at(f, r), { yaw: base.yaw + turn, pitch })
          P.y += up
          atx.game.hands.scale.setScalar(0.0001)
        }
        return n
      }, name)
      // The people come after the vehicles.
      for (let k = 0; k < 40 && !(await p.evaluate(() => (step(1), !!atx.game.horde.maker))); k++) await p.waitForTimeout(500)
      const far = { 'City bus': 1.9, 'Fire truck': 1.7, 'Pontoon boat': 1.3 }[name] ?? 1
      for (const [view, f, r, turn] of [['front', 2.5, 3.1, Math.PI + 0.9], ['back', -3.1, -2.7, 0.72], ['side', -0.3, 3.6, -Math.PI / 2]])
        await shot(`seats-${file(name)}-${view}`, ({ f, r, turn, far }) => {
          outside(f * far, r * far, 0.1, turn, -0.14)
          step(9, 0.09)
        }, { f, r, turn, far })
      if (process.env.EYES === '0') continue
      for (let i = 0; i < n; i++)
        for (const [view, turn] of [['ahead', 0], ['out', 1.35], ['behind', 2.7]])
          await shot(`seats-${file(name)}-${i}-${view}`, ({ i, turn }) => {
            load(i)
            const v = atx.sim.state.vehicles[0], side = atx.sim.berths(v)[i].at[2] < 0 ? -1 : 1
            atx.game.hands.scale.setScalar(1)
            Object.assign(P, { yaw: v.yaw + side * turn, pitch: -0.03 })
            atx.sim.settle(P.id)
            step(9, 0.09)
          }, { i, turn })
    }
  },
  async cockpits() {
    for (const n of ['Sedan', 'Police cruiser', 'Pickup', 'City bus', 'Fire truck', 'Golf cart', 'Bike', 'E-scooter', 'Pedicab', 'Kayak', 'Pontoon boat', 'Tesla Model 3', 'Tesla Model Y', 'Cybertruck', 'Cybercab', 'Waymo', 'Zoox', 'State trooper SUV', 'Grackle'])
      await shot(
        `cockpit-${n.replace(/ /g, '_')}`,
        (n) => {
          const s = atx.sim.state
          s.hours = 10
          s.zombies = []
          const src = parked.find((a) => a.name === n) ?? { ...parked.find((a) => a.name === 'Sedan'), name: n }
          const c = { ...structuredClone(src), id: 'show' + n, ...at(0, 0), yaw: base.yaw, driver: P.id, speed: 0 }
          s.vehicles = [c]
          Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: -0.1, vehicle: c.id })
          atx.sim.awake = atx.sim.state.zombies
          step(10, 1 / 30)
          P.vehicle = ''
        },
        n
      )
    for (const [n, hour, look, hp] of [['Sedan', 21, 0, 100], ['Fire truck', 21, 0, 100], ['Sedan', 15, 0.9, 30], ['Pickup', 15, -0.9, 100], ['Police cruiser', 13, 2.9, 100], ['City bus', 13, 2.9, 100]])
      await shot(
        `cockpit-${n.replace(/ /g, '_')}-${hour}-${look}`,
        ({ n, hour, look, hp }) => {
          const s = atx.sim.state
          s.hours = hour
          s.zombies = []
          const c = { ...structuredClone(parked.find((a) => a.name === n)), id: 'show' + n + hour + look, ...at(0, 0), yaw: base.yaw, driver: P.id, speed: 14, hp }
          s.vehicles = [c]
          Object.assign(P, at(0, 0), { yaw: base.yaw + look, pitch: -0.2, vehicle: c.id })
          step(10, 1 / 30)
          P.vehicle = ''
        },
        { n, hour, look, hp }
      )
  },
}
// The best of each creature under the real rules, seen by whoever is there.
// `stage` sets the scene and returns the creature; `act` gives the player's
// command each tick (and may lay a hand on the scene). Both run in the page,
// with sim, P, at(), base, foe(), and eye(point) for the look that aims at it.
const moments = {
  gorger: {
    charge: {
      secs: 9, hour: 16.6,
      stage: () => { cars([['Sedan', 12, 0.6, 1.2]]); return foe('gorger', 21, 0, { mass: 18, move: 'alert', mind: { most: 3610 } }) },
      act: (m, t) => (t < 3.4 ? eye(m, 0.55) : t < 4.5 ? { ...eye(m, 0.5), right: 1, sprint: true } : { ...eye(m, 0.45), aim: true, fire: true }),
    },
    grab: {
      secs: 8, hour: 10,
      stage: () => foe('gorger', 2.3, 0, { mass: 9, move: 'grab', aim: P.id, mind: { most: 2125 } }),
      act: (m, t) => ({ ...eye(m, 0.7), use: t > 2.2 && Math.floor(t * 7) % 2 === 0, forward: t > 4.6 ? -1 : 0 }),
    },
    swallow: {
      secs: 10, hour: 16,
      stage: () => { const m = foe('gorger', 9.5, 0, { mass: 12, hp: 900, phase: 2, mind: { most: 2620, cool: 5, chargeIn: 30, throwIn: 30, vomitIn: 30 } }); other('shambler', 8.6, 3.2); return m },
      act: (m, t) => ({ ...eye(m, 0.55), aim: t > 1, fire: atx.game.horde.menagerie.moves('gorger')[m.beast.move].name === 'devour' && m.beast.t > 1.1 }),
    },
    larder: {
      secs: 11, hour: 16.6, watch: true,
      stage: () => { const m = foe('gorger', 30, -5, { mass: 20, alert: 0, phase: 0, yaw: 1.35, mind: { most: 3940 } }); body(30, -1.5); body(31, 6); body(32, 7); const h = at(31, 6.5); m.beast.mind.denSet = 1; m.beast.mind.denX = h.x; m.beast.mind.denZ = h.z; return m },
      act: (m, t) => ({ ...eye(m, 0.4), aim: true }),
    },
    death: {
      secs: 9, hour: 16.6,
      stage: () => foe('gorger', 11, 0, { mass: 22, hp: 1300, phase: 2, move: 'rage', wounds: { 1: 0.8, 2: 0.4 }, mind: { most: 4270, devourIn: 60, throwIn: 30, vomitIn: 60, chargeIn: 60 } }),
      act: (m, t) => ({ ...eye(m, 0.48), aim: t > 2.4, fire: t > 2.8 && m.hp > 0, forward: t < 6 ? -0.5 : 0 }),
    },
    bile: {
      secs: 7, hour: 10,
      stage: () => foe('gorger', 9, 0, { mass: 14, move: 'vomit', aim: P.id, mind: { most: 2950, chargeIn: 60, throwIn: 60 } }),
      act: (m, t) => ({ ...eye(m, 0.55), forward: t > 0.6 && t < 2 ? -1 : 0 }),
    },
  },
}
async function live(name, { secs, hour, stage, act, watch }) {
  const o = await p.evaluate(
    async ({ secs, hour, stage, act, watch, film }) => {
      const sim = atx.sim, s = sim.state, world = document.querySelector('#world')
      const names = (k) => atx.game.horde.menagerie.moves(k).map((m) => m.name)
      window.sim = sim
      window.cars = (list) => (s.vehicles = list.map(([name, f, r, yaw], i) => ({ ...structuredClone(parked.find((v) => v.name === name) ?? parked[0]), id: 'set' + i, name, ...at(f, r), yaw: base.yaw + yaw, speed: 0, hp: 100, inside: '', roof: '', driver: '' })))
      window.foe = (kind, f, r, o = {}) => {
        const m = sim.spawn(at(f, r), '', kind)
        Object.assign(m, { yaw: base.yaw + Math.PI + (o.yaw ?? 0), alert: o.alert ?? 20, mass: o.mass ?? 0, hp: o.hp ?? o.mind?.most ?? m.hp })
        const wounds = Array(8).fill(0)
        for (const [i, x] of Object.entries(o.wounds ?? {})) wounds[i] = x
        m.beast = { phase: o.phase ?? 1, move: Math.max(0, names(kind).indexOf(o.move ?? '')), t: 0, wounds, gone: 0, aim: o.aim, seed: 7, mind: { ...o.mind } }
        return m
      }
      window.other = (kind, f, r) => Object.assign(sim.spawn(at(f, r), '', kind), { yaw: base.yaw + Math.PI })
      window.body = (f, r) => Object.assign(sim.spawn(at(f, r), '', 'shambler'), { yaw: base.yaw + r, hp: 0, dead: 9 })
      window.eye = (m, up) => {
        const h = m.kind === 'gorger' ? 1.64 * (1.25 + 0.07 * (m.mass ?? 0)) : 1.8
        return { yaw: Math.atan2(m.x - P.x, P.z - m.z), pitch: Math.atan2(m.y + h * up - P.y - 1.62, Math.max(1, Math.hypot(m.x - P.x, m.z - P.z))) }
      }
      Object.assign(s, { hours: hour, zombies: [], vehicles: [], pickups: [], fires: [], slicks: [], hurled: [], nextWave: 1e9, waves: 0 })
      sim.awake = []
      sim.recount?.()
      Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: 0, vehicle: '', speed: 0, vy: 0, reload: 0, cooldown: 0, aim: false, hp: 100, hurt: 0 })
      delete P.held
      P.gear[P.slot] = { ...P.gear[P.slot], name: 'Rifle', ammo: 30, reserve: 120 }
      atx.game.hands.scale.setScalar(watch ? 0.0001 : 1)
      const m = eval('(' + stage + ')')(), each = eval('(' + act + ')')
      const cols = 5, shots = 15, w = 480, h = Math.round((w * world.height) / world.width)
      const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(shots / cols) * h }), g = sheet.getContext('2d')
      for (let i = 0; i < 20; i++) atx.game.draw(sim, P, 1 / 60, [])
      const frames = [], log = []
      let line, shown = 0
      for (let i = 0; i < secs * 60; i++) {
        const c = { ...each(m, i / 60) }
        // The eye follows as a hand would, not at once.
        line ??= { yaw: c.yaw, pitch: c.pitch }
        line.yaw += Math.atan2(Math.sin(c.yaw - line.yaw), Math.cos(c.yaw - line.yaw)) * 0.16
        line.pitch += (c.pitch - line.pitch) * 0.16
        const hp = P.hp
        const events = sim.step({ [P.id]: { ...c, ...line } })
        if (P.hp <= 0) P.hp = 1
        const now = names(m.kind)[m.beast?.move ?? 0]
        if (log.at(-1)?.[1] !== now) log.push([+(i / 60).toFixed(1), now])
        if (P.hp < hp - 1) log.push([+(i / 60).toFixed(1), 'hurt ' + Math.round(hp - P.hp)])
        atx.game.draw(sim, P, 1 / 60, events)
        if ((i / (secs * 60)) * shots >= shown) { g.drawImage(world, (shown % cols) * w, Math.floor(shown / cols) * h, w, h); shown++ }
        if (film && i % 2 === 0) frames.push(world.toDataURL('image/jpeg', 0.9))
      }
      return { sheet: sheet.toDataURL('image/jpeg', 0.9), frames, log }
    },
    { secs, hour, stage: String(stage), act: String(act), watch, film: Boolean(process.env.FILM) }
  )
  await writeFile(`${out}/${name}.jpg`, Buffer.from(o.sheet.split(',')[1], 'base64'))
  if (o.frames.length) await encode(name, o.frames)
  console.log(name, JSON.stringify(o.log))
}
// Frames (jpeg data addresses) into a film.
async function encode(name, frames) {
  const enc = spawn(process.env.FILM, ['-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', 'pipe:0', '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '24', '-deadline', 'realtime', '-cpu-used', '6', '-row-mt', '1', '-pix_fmt', 'yuv420p', `${out}/${name}.webm`], { stdio: ['pipe', 'inherit', 'inherit'] })
  const done = new Promise((r) => enc.on('close', r))
  for (const f of frames) if (!enc.stdin.write(Buffer.from(f.split(',')[1], 'base64'))) await new Promise((r) => enc.stdin.once('drain', r))
  enc.stdin.end()
  await done
}
// A sheet of frames through one move (or one turn), drawn in the page.
async function strip(name, o) {
  const film = Boolean(process.env.FILM)
  const r = await p.evaluate(
    async ({ o, film }) => {
      const world = document.querySelector('#world')
      const d = Math.max(2.8, o.h * 1.15)
      const cols = Math.min(5, o.frames), w = 480, h = Math.round((w * world.height) / world.width)
      const sheet = Object.assign(document.createElement('canvas'), { width: cols * w, height: Math.ceil(o.frames / cols) * h })
      const g = sheet.getContext('2d')
      // What walks is walked, with the eye going along beside it.
      const pace = { creep: 1.3, run: 5.4, stalk: 1.1, walk: 1.2, retreat: 2, drift: 1.1 }[o.name] ?? 0
      const m = stand({ ...o, id: 'strip-' + o.kind + (o.move ?? ''), d, aim: o.h * 0.5 - 1.62, turn: 0.55, speed: o.speed ?? 0, dead: 0 })
      const walk = (dt) => {
        const x = Math.sin(m.yaw) * pace * dt, z = -Math.cos(m.yaw) * pace * dt
        m.x += x; m.z += z; P.x += x; P.z += z
        m.speed = pace || m.speed
      }
      step(20, 1 / 30)
      const film_ = []
      const ticks = Math.round((o.spin ? 2 : o.time) * 60)
      let shown = 0
      for (let i = 0; i < ticks; i++) {
        if (o.spin) m.yaw = base.yaw + Math.PI + 0.3 + (i / ticks) * Math.PI * 2
        else m.beast.t = i / 60
        walk(1 / 60)
        if (/^(death|die)/.test(o.name ?? '')) { m.hp = 0; m.dead = i / 60 }
        const on = Math.floor((i / ticks) * o.frames) >= shown
        // Only the frames that will be looked at are drawn in full.
        step(1, 1 / 60)
        if (on) { g.drawImage(world, (shown % cols) * w, Math.floor(shown / cols) * h, w, h); shown++ }
        if (film && i % 2 === 0) film_.push(world.toDataURL('image/jpeg', 0.9))
      }
      return { sheet: sheet.toDataURL('image/jpeg', 0.9), film: film_ }
    },
    { o: { ...o, name: name.split('-').pop() }, film }
  )
  await writeFile(`${out}/${name}.jpg`, Buffer.from(r.sheet.split(',')[1], 'base64'))
  if (film) await encode(name, r.film)
  console.log(name)
}
for (const s of scenes.length ? scenes : Object.keys(run).filter((s) => s !== 'probe' && s !== 'clips')) {
  try {
    const [scene, ...rest] = s.split(':')
    await run[scene](...rest)
  } catch (e) {
    console.log('FAIL', s, e.message.slice(0, 500))
  }
}
await b.close()
srv.close()
