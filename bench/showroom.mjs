// Close, repeatable views of the infected, weapons, vehicles and cockpits in the
// built game, for judging art before and after a change:
//   node bench/showroom.mjs <dist> <output directory> <Low|Medium|High|Ultra> [scene...]
// Scenes: zombies faces uniforms crowd weapons vehicles fleet pace kits cockpits creatures (all when none is named).
// `creatures:gorger` shows one kind; `creatures:gorger:sweep,slam` only the strips of
// those moves; `creatures:gorger:live` plays its best moments under the real rules.
// FILM=<ffmpeg> (Playwright's own will do) makes a 30 frame a second film of each.
// PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH picks the browser; ATX_GPU=1 draws on a
// real graphics card instead of the software renderer.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { spawn } from 'node:child_process'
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
const p = await b.newPage({ viewport: { width: 1600, height: 900 } })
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
})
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
    for (const n of names)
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
  // Every upgrade kit, on the body it is made for.
  async kits() {
    const sets = {
      'Fire truck': ['hose', 'ladder', 'foam'],
      'Police cruiser': ['bumper', 'lights', 'spikes', 'jingle'],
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
      const known = await p.evaluate((k) => atx.game.horde.menagerie.moves(k) ?? [], kind)
      const tall = (mass) => (kind === 'gorger' ? 1.64 * (1.25 + 0.07 * mass) : kind === 'spire' ? 2.4 : 1.8)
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
  async cockpits() {
    for (const n of ['Sedan', 'Police cruiser', 'Pickup', 'City bus', 'Fire truck', 'Golf cart', 'Bike', 'E-scooter', 'Pedicab', 'Kayak', 'Pontoon boat', 'Grackle'])
      await shot(
        `cockpit-${n.replace(/ /g, '_')}`,
        (n) => {
          const s = atx.sim.state
          s.hours = 10
          s.zombies = []
          const src = parked.find((a) => a.name === n) ?? { ...parked.find((a) => a.name === 'Sedan'), name: n }
          const c = { ...structuredClone(src), id: 'show' + n, ...at(0, 0), yaw: base.yaw, driver: P.id, speed: 0 }
          s.vehicles = [c]
          Object.assign(P, at(0, 0), { yaw: base.yaw, pitch: -0.04, vehicle: c.id })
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
      const m = stand({ ...o, id: 'strip-' + o.kind + (o.move ?? ''), d, aim: o.h * 0.5 - 1.62, turn: 0.55, speed: o.speed ?? 0, dead: 0 })
      step(20, 1 / 30)
      const film_ = []
      const ticks = Math.round((o.spin ? 2 : o.time) * 60)
      let shown = 0
      for (let i = 0; i < ticks; i++) {
        if (o.spin) m.yaw = base.yaw + Math.PI + 0.3 + (i / ticks) * Math.PI * 2
        else m.beast.t = i / 60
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
for (const s of scenes.length ? scenes : Object.keys(run)) {
  try {
    const [scene, ...rest] = s.split(':')
    await run[scene](...rest)
  } catch (e) {
    console.log('FAIL', s, e.message.slice(0, 500))
  }
}
await b.close()
srv.close()
