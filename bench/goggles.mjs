// The headlamp lit, the lamp put out and the night vision goggles, from the built
// game, each time from the same spot:
//   node bench/goggles.mjs <dist> <out dir> <quality> <what,what...>
// What: a place and a light (street-dark), drawn three ways: -lamp, -out (eyes
// used to the dark) and -goggles; or one of them alone (street-dark-goggles);
// seen:street-dark (how far a body stands out, by distance and by way of
// seeing); shots:street-dark-Rifle (held on for a second: frames 0, 1, 3, 6 and
// 12, in the goggles and with the lamp out); comfort (every weapon at its full
// rate for three seconds: how often the picture changes), or one place of it
// (comfort:street-dark, comfort:street-dark-goggles); bars:bar-dark (the same
// before a police car with its lights going); blast:street-dark (a rocket's blast
// 14 m off, frames 1, 4, 10 and 24); down:street-dark (the
// goggles coming down and going up, frame by frame); switch (the shaders and the
// picture before, during and after); cost (time a frame, standing and moving);
// thermal:street-dark (beside the picture of the thermal imager). PHONE=1 draws
// a phone's screen, PHONE=up one held upright, NOFLOAT=1 a card without float
// buffers. Places and lights: see `places` and `hours`.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, quality, want] = process.argv.slice(2)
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
const phone = process.env.PHONE && { viewport: process.env.PHONE === 'up' ? { width: 390, height: 844 } : { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }
const [wide, high] = (process.env.SIZE || '1280x720').split('x').map(Number)
const p = await b.newPage(phone || { viewport: { width: wide, height: high } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
let said = 0
p.on('console', (m) => ['error', 'warning'].includes(m.type()) && said++ < 8 && console.log('LOG', m.text().slice(0, 900)))
await p.addInitScript((bare) => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
  if (bare) {
    const get = WebGL2RenderingContext.prototype.getExtension
    WebGL2RenderingContext.prototype.getExtension = function (n) { return /color_buffer/.test(n) ? null : get.call(this, n) }
  }
}, !!process.env.NOFLOAT)
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.evaluate(async () => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 3000))
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game, all = s.zombies, cars = s.vehicles, c = document.querySelector('#world')
  s.infiltration = false
  s.skies = 7
  Object.assign(window, { sim, s, P, G, own: P.gear.map((g) => ({ ...g })) })
  let next = 1
  const proto = structuredClone(all.find((z) => z.kind === 'shambler' && !z.inside))
  // Which are fresh and which are old goes by the name (src/thermal.ts).
  const seeds = (id) => {
    let h = 2166136261
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296
  }
  const called = (how) => {
    for (;;) {
      const id = 'z9' + String(next++).padStart(2, '0'), lot = (seeds(id) * 97) % 1
      if (!/^(fresh|old)$/.test(how ?? '') || (how === 'fresh' ? lot < 0.33 : lot > 0.67)) return id
    }
  }
  const at = (ahead, side, yaw) => ({ x: P.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side, z: P.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side })
  window.crowd = (list, yaw, more = {}) => {
    s.zombies = list.map(([ahead, side, how, kind = 'shambler', extra], i) => {
      const { x, z } = at(ahead, side, yaw)
      return Object.assign(structuredClone(proto), { id: /^z\d/.test(how ?? '') ? how : called(how), kind, x, z, y: P.inside || P.roof ? P.y : sim.ground(x, z), yaw: yaw + Math.PI + ((i % 3) - 1) * 0.3, speed: 1.1, hp: 60, dead: 0, alert: 0, inside: P.inside, roof: P.roof, look: undefined }, more, extra)
    })
    sim.awake = [...s.zombies]
    sim.stale = true
  }
  const N = 0.32, three = [[5, -1.3, 'z901'], [15, 1.5, 'z917'], [30, -0.6, 'z933']],
    some = [[7, -2], [11, 1.5, , 'runner'], [16, -4], [22, 3], [30, -1], [30, 5], [42, 2], [55, -3], [70, 1], [90, 4]]
  window.stand = (x, z, yaw, o = {}) => {
    Object.assign(P, { x, z, y: o.y ?? sim.ground(x, z) + (o.up ?? 0), yaw, pitch: o.pitch ?? 0, inside: o.inside ?? '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0 })
    if (o.deck) { const q = sim.support(x, z, o.deck); P.y = q.y; P.roof = q.id }
    G.city.stream(x, z, 3, true)
  }
  const lobby = (name, k) => { const a = name ? sim.access.find((a) => a.name === name) : sim.access[k]; stand(a.x, a.z + a.d / 2 - 1.5, 0, { inside: a.id, y: a.y }) }
  const park = (name, ahead, side, yaw, o = {}) => {
    const v = s.vehicles.find((v) => v.name === name), q = at(ahead, side, N)
    return v && Object.assign(v, q, { y: sim.ground(q.x, q.z), yaw: N + yaw, speed: 0, driver: '' }, o)
  }
  const drive = (name) => () => {
    stand(-170, 420, N)
    crowd([[7, -1.4], [14, 0.6], [22, 2], [35, -2], [50, 1]], N)
    P.vehicle = park(name, 0, 0, 0, { hp: 100, driver: P.id }).id
  }
  const friend = (id, ahead, side, yaw, more = {}) => {
    const q = s.players[id] ?? sim.join(id, 'runner'), { x, z } = at(ahead, side, N)
    Object.assign(q, { x, z, y: sim.ground(x, z), yaw: N + yaw, pitch: 0, inside: '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0, unlit: undefined, goggles: undefined }, more)
  }
  // The County's garage, two decks up.
  const deck = (u, v) => {
    const g = { x: -492.49868, z: 595.22687, dx: -0.951721548, dz: -0.306962692, y: 24.82 + 2 * 3.53 + 0.03 }
    stand(g.x + g.dz * u + g.dx * v, g.z - g.dx * u + g.dz * v, Math.atan2(g.dx, -g.dz), { deck: g.y })
  }
  const garage = () => { deck(1, 14); crowd(three, P.yaw) }
  window.places = {
    street: () => { stand(-170, 420, N); crowd(three, N) },
    south: () => { stand(-170, 420, N + Math.PI); crowd(some, N + Math.PI) },
    old: () => { stand(-170, 420, N); crowd([[5, -1.6, 'fresh'], [5.5, 0.9, 'old'], [11, -2.4, 'old'], [12, 2, 'fresh'], [20, -1, 'old'], [21, 2.6, 'fresh'], [34, 0.4, 'old']], N) },
    alley: () => { stand(-256, 458, N); crowd([[5, -0.9, 'z901'], [15, 0.7, 'z917'], [30, -0.3, 'z933']], N) },
    lake: () => { stand(-500, 1318, N + 0.9); crowd([[12, 1], [22, -3]], N + 0.9) },
    // Out over the water, with swimmers in it.
    shore: () => {
      let z = 1410
      while (sim.water(-690, z)) z--
      stand(-690, z - 5, Math.PI - 0.35)
      crowd([[13, 1, , 'drowned', { y: -0.75 }], [21, -5, , 'drowned', { y: -0.75 }], [4.6, 2.6, , 'drowned'], [5, -3], [8, -5.5]], P.yaw)
    },
    lobby: () => { lobby('austonian'); crowd([[7, -2], [10, 2]], 0) },
    hall: () => { lobby('', 12); crowd([[6, 1.5], [10, -2]], 0) },
    case: () => { const b = sim.crewCase; stand(b.x + 6, b.z + 4.5, -0.93, { inside: b.inside, y: b.y, pitch: -0.12 }); crowd([[9, 3]], -0.93) },
    garage,
    near: () => { stand(-170, 420, N); crowd([[1.25, 0.1], [2.5, -1.5], [2.2, 1.9], [5, 0.6]], N) },
    // Five that have seen you.
    eyes: () => { stand(-170, 420, N); crowd([[40, -2.5], [48, 3], [56, -0.5], [65, 4], [75, 1.5]], N, { alert: 7 }) },
    calm: () => { stand(-170, 420, N); crowd([[40, -2.5], [48, 3], [56, -0.5], [65, 4], [75, 1.5]], N) },
    fire: () => {
      stand(-170, 420, N)
      crowd([[14, -4.6], [19, 4.5], [24, -2.4], [9, 3.4, , 'shambler', { burn: 5 }], [30, 2]], N)
      park('Sedan', 14, 0.6, 0.7, { hp: 0, wreck: 1 })
      s.fires = [{ id: 'f' + s.tick, ...at(12.2, -1.2, N), y: P.y, r: 2, left: 30 }]
    },
    lair: () => {
      const m = all.find((z) => z.kind === 'brood'), a = sim.access.find((a) => a.id === m.inside), x = m.x + 2, z = Math.min(a.z + a.d / 2 - 1, m.z + 9)
      stand(x, z, Math.atan2(m.x - x, z - m.z), { inside: a.id, y: a.y, pitch: 0.03 })
      s.zombies = [m]
      sim.awake = [m]
    },
    beasts: () => { stand(-170, 420, N); crowd([[7, -3.6, , 'gorger'], [8, 0, , 'howler'], [7, 3.4, , 'spire'], [12, 5.5, , 'drowned'], [13, -1.5, , 'heavy']], N) },
    // One lit, one with the lamp put out, one behind goggles of their own; then from behind.
    friends: () => {
      stand(-170, 420, N)
      crowd([[13, 3.4], [19, 1], [24, -5]], N)
      friend('ally1', 6, -2.2, 2.9)
      friend('ally2', 6.5, 0.3, 3, { unlit: true })
      friend('ally3', 6, 2.6, -2.9, { goggles: 'down' })
      friend('ally4', 14, -4, 0.1)
      friend('ally5', 14, 1.4, 0.1, { goggles: 'down' })
    },
    gore: () => {
      stand(-170, 420, N, { pitch: -0.16 })
      crowd([[5, 1.4], [8, -1.5]], N)
      run(40)
      const hits = () => s.zombies.map((z) => ({ type: 'hit', id: z.id, name: 'head', x: z.x, y: z.y, z: z.z }))
      for (let k = 0; k < 8; k++) G.draw(sim, P, 1 / 60, hits())
      run(45)
    },
    car: drive('Sedan'),
    police: drive('Police cruiser'),
    bus: drive('City bus'),
    electric: drive('Tesla Model 3'),
    // Cars of others: one driven with its lights on, one dark.
    traffic: () => {
      stand(-170, 420, N)
      crowd([[9, 0.4], [20, 1]], N)
      friend('ally1', 13, -3, 3)
      friend('ally2', 12, 3.4, 3, { unlit: true })
      park('Sedan', 13, -3, 2.9, { hp: 100, driver: 'ally1' })
      park('Pickup', 12, 3.4, 3.3, { hp: 100, driver: 'ally2' })
      s.players.ally1.vehicle = s.vehicles.find((v) => v.name === 'Sedan').id
      s.players.ally2.vehicle = s.vehicles.find((v) => v.name === 'Pickup').id
    },
    balloon: () => {
      stand(-170, 420, N, { up: 60, pitch: -0.35 })
      crowd(some, N)
      const v = s.vehicles.find((v) => v.bag)
      Object.assign(v, { x: P.x, y: P.y, z: P.z, yaw: N, driver: P.id })
      P.vehicle = v.id
    },
    // What there is to aim a throw by, and the balloon's bombs: name the thing thrown after the light.
    throw: () => { stand(-170, 420, N, { pitch: -0.28 }); crowd([[13, 2.4], [22, -2]], N) },
    bombs: () => { places.balloon(); P.pitch = -1.2; const v = s.vehicles.find((v) => v.bag); Object.assign(v, { kits: { bombs: true }, mode: 'bombs', bombs: 4 }); v.bag.landed = false },
    grackle: () => {
      stand(-170, 420, N, { up: 60, pitch: -0.35 })
      crowd(some, N)
      const v = s.vehicles.find((v) => v.name === 'Grackle')
      Object.assign(v, { x: P.x, z: P.z, y: P.y, yaw: N, driver: P.id })
      Object.assign(v.air, { landed: false, battery: 1, vx: 0, vy: 0, vz: 0, thermal: false })
      P.vehicle = v.id
    },
    canopy: () => { stand(-170, 420, N, { up: 70, pitch: -0.35 }); crowd(some, N); P.rig = { phase: 'canopy', heading: N, bank: 0, left: 0.3, right: 0.3, t: 5, open: 1 } },
    // A friend's lamp straight in the face, from four steps away.
    face: () => { stand(-170, 420, N); crowd([[13, 2.4], [22, -2]], N); friend('ally1', 4, 0, Math.PI) },
    bar: () => { stand(-170, 420, N); crowd([], N); park('Police cruiser', 2.6, 0, Math.PI, { hp: 100, lights: true }) },
    // Between street lamps, and before a theatre's lights.
    lamps: () => { stand(-119.7, 268.1, N + Math.PI); crowd([[8, -2], [15, 2.6], [30, 0.4], [45, -2.5]], P.yaw) },
    theatre: () => { stand(-226.6, 590.9, N); crowd([[8, -2], [15, 2.6], [30, 0.4], [45, -2.5]], P.yaw) },
    air: () => { stand(-170, 420, N, { up: 80, pitch: -0.4 }); crowd([], N) },
    capitol: () => { stand(0, -200, 0); crowd([[12, -2], [25, 3], [45, 0]], 0) },
  }
  const hours = { day: 11, noon: 14, dusk: 17.7, late: 18.17, night: 21, dark: 45, rain: 45, fog: 45, wet: 21, dawn: 30.7 },
    skies = { day: 'overcast', rain: 'storm', wet: 'storm', fog: 'fog' }
  window.run = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) { sim.state.tick += Math.round(dt * 60); G.draw(sim, P, dt, []) } }
  // A weapon, down its sights with a + at the end.
  window.hold = (name) => {
    P.aim = /\+$/.test(name ?? '')
    P.gear.forEach((g, i) => Object.assign(g, own[i]))
    if (name) P.gear[P.slot] = { ...P.gear[P.slot], name: name.replace('+', ''), ammo: name.includes('Double') ? 2 : 9, reserve: 50 }
  }
  window.set = (place, light, item, frames = 40) => {
    // The same bodies each time, or two pictures of one place could not be told apart by the light alone.
    next = 1
    for (const id of Object.keys(s.players)) if (id !== P.id) delete s.players[id]
    s.hours = hours[light]
    s.fires = []
    s.vehicles = cars.map((v) => ({ ...v, air: v.air && { ...v.air } }))
    delete P.rig
    delete P.unlit
    delete P.goggles
    G.night.lids.set(false)
    for (const pool of ['puffs', 'scars', 'chips', 'brass', 'hulls']) G.effects[pool].empty()
    G.effects.burning.clear()
    hold(item)
    places[place]()
    G.only = skies[light] ?? 'clear'
    run(frames)
  }
  // lamp, out (for so long that the eyes are used to it) or goggles.
  window.way = (how, settle = 12) => {
    delete P.unlit
    delete P.goggles
    if (how === 'out') P.unlit = true
    if (how === 'goggles') P.goggles = 'down'
    if (how === 'raised') P.goggles = 'up'
    G.night.lids.set(how === 'goggles')
    G.eyes.set(how === 'out' ? 1 : 0)
    G.night.dazzle.left = G.night.dazzle.shock = 0
    run(settle, 1 / 15)
  }
  window.shot = (w = c.width, type = 'image/jpeg') => {
    const k = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((w * c.height) / c.width) })
    k.getContext('2d', { willReadFrequently: !type }).drawImage(c, 0, 0, k.width, k.height)
    window.last = k
    return type ? k.toDataURL(type, 0.92) : k
  }
  const lin = Array.from({ length: 256 }, (_, i) => { const a = i / 255; return a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4 })
  window.lum = (k = last) => {
    const d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data, Y = new Float32Array(d.length / 4)
    for (let i = 0; i < Y.length; i++) Y[i] = 0.2126 * lin[d[4 * i]] + 0.7152 * lin[d[4 * i + 1]] + 0.0722 * lin[d[4 * i + 2]]
    return Y
  }
  const star = (y) => (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y)
  // Light of the picture, in the disc if there is one: middle value, the share too dark to see (L* under 5) and the lightest hundredth.
  window.tone = () => {
    const all = lum(), W = last.width, H = last.height, R = G.goggled ? (0.46 * G.night.side * W) / c.width : Infinity,
      Y = all.filter((_, i) => Math.hypot((i % W) - W / 2, Math.floor(i / W) - H / 2) < R).sort()
    let low = 0
    for (const y of Y) if (star(y) < 5) low++
    return { L: [0.05, 0.5, 0.99].map((f) => Math.round(star(Y[Math.floor(f * (Y.length - 1))]))), dark: Math.round((100 * low) / Y.length) + '%' }
  }
  window.told = () => ({ e: +G.renderer.toneMappingExposure.toFixed(2), gloom: +G.gloom.toFixed(2), hemi: +G.hemi.intensity.toFixed(3), sun: +G.sun.intensity.toFixed(3), lamp: +G.headlamp.intensity.toFixed(0), ...(G.goggled ? { gain: +G.night.gain.toFixed(1), wash: +G.night.wash.toFixed(2), rows: G.night.rows, side: G.night.side, calls: G.stats().calls, held: held() } : { keen: G.eyes.keen }) })
  // What the picture remembers of its light: at once and slowly, how light it is and how much of it is lamps.
  window.held = () => {
    const gl = G.renderer, px = new Uint8Array(8)
    gl.readRenderTargetPixels(G.night.held[0], 0, 0, 2, 1, px)
    return [0, 4].map((i) => [0, 1].map((k) => +((px[i + k] + px[i + k + 2] / 255) / 255).toFixed(3)))
  }
  window.seen = (yaw, d, side = 0, ids = ['z901', 'z917', 'z933', 'z945', 'z952', 'z964', 'z971', 'z988', 'z995', 'z999', 'z907', 'z923']) => {
    G.grip.visible = false
    // Grain is not a body: the mean of a few pictures.
    const draw = () => {
      let sum
      const n = G.goggled ? 6 : 1
      for (let k = 0; k < n; k++) {
        G.elapsed += 0.05
        for (let i = 0; i < 2; i++) G.draw(sim, P, 0, [])
        shot(1688, '')
        const y = lum()
        if (sum) for (let i = 0; i < y.length; i++) sum[i] += y[i]
        else sum = y
      }
      return sum.map((v) => v / n)
    }
    crowd([], yaw)
    const a = draw(), out = [], lit = []
    let tall = 0
    for (const id of ids) {
      crowd([[d, side, id]], yaw)
      const c = draw(), m = s.zombies[0], W = last.width, H = last.height
      const at = (y) => { const v = G.toSun.clone().set(m.x, m.y + y, m.z).project(G.camera); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] }
      const [cx, y1] = at(0), [, y0] = at(1.85), half = (y1 - y0) * 0.32
      let n = 0, area = 0, r = 0, body = 0, back = 0
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++) for (let x = Math.max(0, Math.floor(cx - half)); x < Math.min(W, cx + half); x++) {
        const i = y * W + x, k = Math.abs(a[i] - c[i])
        area++
        if (k > 0.0004 + 0.04 * a[i]) { n++; r += k / (0.02 + a[i]); body += c[i]; back += a[i] }
      }
      // Taken over 45 % of the box, about what a body fills, so a body that only shows in part counts for less.
      out.push(r / Math.max(n, 0.45 * area))
      lit.push([body / Math.max(1, n), back / Math.max(1, n)])
      tall = y1 - y0
    }
    G.grip.visible = true
    const mid = (l) => { const v = [...l].sort((a, b) => a - b); return [v[1], v[v.length >> 1]] },
      srgb = (y) => Math.round(255 * (y <= 0.0031308 ? 12.92 * y : 1.055 * y ** (1 / 2.4) - 0.055))
    return { d, tall: Math.round(tall), room: mid(out).map((x) => +x.toFixed(2)), body: srgb(mid(lit.map((l) => l[0]))[1]), back: srgb(mid(lit.map((l) => l[1]))[1]) }
  }
  // How often parts of a picture change by a tenth of full brightness and back, in any one second, by the usual rule for flashes.
  window.flashes = (frames) => {
    const n = frames[0].length, most = new Float32Array(n)
    for (let i = 0; i < n; i++) {
      const turns = []
      let low = frames[0][i], high = low, way = 0
      frames.forEach((f, k) => {
        const y = f[i]
        if (way >= 0 && y > high) high = y
        if (way <= 0 && y < low) low = y
        if (way >= 0 && high - y >= 0.1 && y < 0.8) { turns.push(k); way = -1; low = y }
        else if (way <= 0 && y - low >= 0.1 && low < 0.8) { turns.push(k); way = 1; high = y }
      })
      // Two changes the opposite way are one flash.
      for (let a = 0, b = 0; b < turns.length; b++) { while (turns[b] - turns[a] >= 60) a++; most[i] = Math.max(most[i], (b - a + 1) / 2) }
    }
    return most
  }
})
const save = async (name, data) => writeFile(`${out}/${name}.jpg`, Buffer.from(data.split(',')[1], 'base64'))
const ways = ['lamp', 'out', 'goggles']
if (/friends|traffic|face/.test(want))
  await p.evaluate(async () => {
    set('friends', 'night', '', 2)
    for (let i = 0; i < 300 && !G.horde.maker; i++) await new Promise((r) => setTimeout(r, 100))
  })
const programs = () => p.evaluate(() => {
  const own = new Map()
  G.scene.traverse((o) => {
    for (const m of [o.material].flat())
      if (m) for (const q of G.renderer.properties.get(m).programs?.values?.() ?? []) own.set(q.id, [m.type, o.name || o.parent?.name || o.type, m.customProgramCacheKey().slice(0, 60)].join(' '))
  })
  return G.renderer.info.programs.map((q) => [q.id, own.get(q.id) ?? q.name])
})
for (const w of want.split(',')) {
  try {
    const [task, rest] = w.includes(':') ? w.split(':') : ['', w], [place, light, tail] = rest.split('-')
    if (task === 'seen') {
      const by = await p.evaluate(([a, l]) => {
        set(a, l)
        return ['lamp', 'out', 'goggles'].map((how) => {
          way(how, 40)
          return [how, tone(shot(1688, '')), [10, 15, 20, 30, 45, 60].map((d) => window.seen(P.yaw, d, 1))]
        })
      }, [place, light])
      for (const [how, o, l] of by) console.log(w, how, JSON.stringify(o), l.map((q) => `${q.d}m ${q.room.join('/')} (${q.body} on ${q.back})`).join('  '))
    } else if (task === 'shots') {
      for (const how of ['goggles', 'out']) {
        const r = await p.evaluate(([a, l, item, how]) => {
          set(a, l, item)
          way(how, 40)
          const w = P.gear[P.slot].name, delay = { Rifle: 0.115, Pistol: 0.22, 'Double-barrel': 0.18 }[w] ?? 0.9, o = []
          let since = 9
          for (let i = 0; i <= 60; i++) {
            const bang = since >= delay
            since = bang ? 1 / 60 : since + 1 / 60
            G.draw(sim, P, 1 / 60, bang ? [{ type: 'shot', id: P.id, name: w, x: P.x, y: P.y + 1.5, z: P.z }] : [])
            if ([0, 1, 3, 6, 12, 59].includes(i)) o.push([i, shot(+1000), tone(), +G.night.dazzle.shock.toFixed(2)])
          }
          return o
        }, [place, light, tail, how])
        for (const [i, d, o, k] of r) { await save(`shots-${rest}-${how}-${String(i).padStart(2, '0')}`, d); console.log(w, how, i, JSON.stringify(o), k) }
      }
    } else if (w === 'comfort' || task === 'comfort') {
      const list = [['Rifle', 0.115], ['Pistol', 0.22], ['Shotgun', 0.81], ['Double-barrel', 0.18], ['Scoped rifle', 0.94], ['Revolver', 0.42], ['Lever-action', 0.6], ['Flare gun', 0.5], ['Rocket launcher', 0.9, 14], ['Bazooka', 1.2, 14], ['Pipe bomb', 1.15, 9], ['Fireworks', 0.88, 12], ['Molotov', 1.02, 12]]
      for (const [place, light] of task ? [rest.split('-')] : [['street', 'dark'], ['street', 'night'], ['garage', 'dark']])
        for (const how of tail ? [tail] : ['goggles', 'out'])
          for (const [item, delay, far] of list) {
            const r = await p.evaluate(([a, l, how, item, delay, far]) => {
              set(a, l, item, 20)
              way(how, 30)
              const F = [], M = [], blasts = []
              let since = 9
              for (let i = 0; i < 180; i++) {
                const bang = since >= delay, ev = []
                since = bang ? 1 / 60 : since + 1 / 60
                sim.state.tick++
                if (bang) { ev.push({ type: 'shot', id: P.id, name: item, x: P.x, y: P.y + 1.5, z: P.z }); if (far) blasts.push(i + 12) }
                if (blasts.includes(i)) ev.push({ type: 'blast', id: P.id, name: item, x: P.x + Math.sin(P.yaw) * far, y: P.y, z: P.z - Math.cos(P.yaw) * far })
                G.draw(sim, P, 1 / 60, ev)
                const y = lum(shot(160, ''))
                F.push(y)
                M.push(y)
              }
              const W = last.width, H = last.height, R = how === 'goggles' ? (0.47 * G.night.side * W) / document.querySelector('#world').width : Infinity,
                keep = (_, i) => Math.hypot((i % W) - W / 2, Math.floor(i / W) - H / 2) < R,
                each = flashes(F).filter(keep).sort(), mean = M.map((y) => { const v = y.filter(keep); return v.reduce((a, b) => a + b, 0) / v.length })
              return { quarter: each[Math.floor(each.length * 0.75)], often: +((100 * each.filter((v) => v > 3).length) / each.length).toFixed(1), whole: flashes(mean.map((v) => [v]))[0], first: +mean[0].toFixed(3), low: +Math.min(...mean).toFixed(3), high: +Math.max(...mean).toFixed(3) }
            }, [place, light, how, item, delay, far])
            console.log(`comfort ${place}-${light} ${how} ${item}: a quarter of the picture flashes ${r.quarter} times a second or more, ${r.often} % of it over 3 times, the whole ${r.whole}; mean light ${r.first}, ${r.low} to ${r.high}`)
          }
    } else if (task === 'bars') {
      for (const how of ways) {
        const r = await p.evaluate(([a, l, how]) => {
          set(a, l)
          way(how, 30)
          const F = []
          for (let i = 0; i < 180; i++) { sim.state.tick++; G.draw(sim, P, 1 / 60, []); F.push(lum(shot(160, ''))) }
          const W = last.width, H = last.height, R = how === 'goggles' ? (0.47 * G.night.side * W) / document.querySelector('#world').width : Infinity,
            each = flashes(F).filter((_, i) => Math.hypot((i % W) - W / 2, Math.floor(i / W) - H / 2) < R)
          return { d: shot(), often: +((100 * each.filter((v) => v > 3).length) / each.length).toFixed(1), most: Math.max(...each) }
        }, [place, light, how])
        await save(`${rest}-${how}`, r.d)
        console.log(w, how, `${r.often} % of the picture flashes over 3 times a second, at most ${r.most} times`)
      }
    } else if (task === 'blast') {
      for (const how of tail ? [tail] : ['out', 'goggles']) {
        const r = await p.evaluate(([a, l, how]) => {
          set(a, l)
          way(how, 40)
          const at = { x: P.x + Math.sin(P.yaw) * 14, z: P.z - Math.cos(P.yaw) * 14 }, o = []
          for (let i = 0; i <= 24; i++) {
            G.draw(sim, P, 1 / 60, i ? [] : [{ type: 'blast', id: P.id, name: 'Rocket launcher', ...at, y: P.y + 0.3 }])
            if ([1, 4, 10, 24].includes(i)) o.push([i, shot()])
          }
          return o
        }, [place, light, how])
        for (const [i, d] of r) await save(`blast-${place}-${light}-${how}-${String(i).padStart(2, '0')}`, d)
      }
    } else if (task === 'down') {
      const r = await p.evaluate(([a, l]) => {
        set(a, l)
        way('raised', 20)
        const o = []
        for (let i = 0; i < 60; i++) {
          if (i === 0) P.goggles = 'down'
          if (i === 40) P.goggles = 'up'
          G.draw(sim, P, 1 / 60, [])
          shot(480, '')
          o.push(tone().L[1] + (G.goggled ? '*' : ''))
        }
        return o.join(' ')
      }, [place, light])
      console.log(w, r)
    } else if (w === 'switch') {
      await p.evaluate(() => {
        let k = 1
        performance.now = () => 100000
        Math.random = () => (k = (k * 16807) % 2147483647) / 2147483647
      })
      const now = () => p.evaluate(() => ({ calls: G.stats().calls, triangles: G.stats().triangles, ...G.renderer.info.memory, autoClear: G.renderer.autoClear, exposure: +G.renderer.toneMappingExposure.toFixed(4), haze: G.sky.material.uniforms.hazeSeen.value[3], heat: G.sky.material.uniforms.heatOn.value[0], lamp: G.headlamp.intensity, sheen: G.hands.dim, image: G.background.image.width, on: G.night.on }))
      const png = () => p.evaluate(() => {
        // A street kept from before is drawn anew after the goggles, so draw it anew each time.
        G.background.invalidate()
        G.eyes.set(0)
        G.headlamp.fresh = true
        run(4, 0)
        const k = shot(undefined, ''), d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data
        if (!d.some((v, i) => i % 4 < 3 && v > 40)) throw new Error('an empty picture proves nothing')
        const o = { other: 0, most: 0 }
        if (window.kept) for (let i = 0; i < d.length; i += 4) {
          const by = Math.max(Math.abs(d[i] - kept[i]), Math.abs(d[i + 1] - kept[i + 1]), Math.abs(d[i + 2] - kept[i + 2]))
          if (by) o.other++
          o.most = Math.max(o.most, by)
        }
        window.kept = d
        return o
      })
      for (const [place, light, item] of [['street', 'dark'], ['street', 'night', 'Rifle'], ['fire', 'dark'], ['shore', 'dark'], ['lobby', 'dark'], ['garage', 'dark'], ['beasts', 'dark'], ['car', 'dark'], ['bus', 'night'], ['balloon', 'dark'], ['grackle', 'dark'], ['street', 'rain'], ['street', 'dark', 'Bazooka'], ['street', 'dark', 'Rocket launcher'], ['near', 'dark', 'Scoped rifle+']]) {
        await p.evaluate(([a, l, i]) => { set(a, l, i, 60); way('raised', 10) }, [place, light, item])
        await p.waitForTimeout(500)
        await p.evaluate(() => run(6))
        await png()
        const a = await png(), had = await programs(), before = await now()
        await p.evaluate(() => { P.goggles = 'down'; G.night.lids.set(true); run(2, 0) })
        const during = await now(), made = (await programs()).filter(([id]) => !had.some(([i]) => i === id))
        await p.evaluate(() => { P.goggles = 'up'; G.night.lids.set(false) })
        const c = await png(), after = await now(), left = (await programs()).length - had.length
        console.log(JSON.stringify({ switch: [place, light, item].join('-'), programs: had.length, made, left, before, during, after, unswitched: [a.other, a.most], switched: [c.other, c.most] }))
      }
    } else if (w === 'cost') {
      for (const [place, light] of [['street', 'dark'], ['south', 'dark'], ['south', 'night'], ['shore', 'dark'], ['lobby', 'dark'], ['street', 'rain']])
        console.log(JSON.stringify({ cost: place + '-' + light, ...(await p.evaluate(([a, l]) => {
          set(a, l, '', 20)
          const gl = G.renderer.getContext(), px = new Uint8Array(4), o = {}
          for (const how of ['lamp', 'out', 'goggles'])
            for (const step of [0, 0.02]) {
              way(how, 40)
              const t = []
              for (let i = 0; i < 70; i++) { P.x += step; const a = performance.now(); G.draw(sim, P, 0.034, []); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a) }
              t.sort((a, b) => a - b)
              o[how + (step ? ' moving' : ' still')] = [+t[35].toFixed(2), G.stats().calls, G.stats().triangles]
              P.x -= 70 * step
            }
          return o
        }, [place, light])) }))
    } else if (task === 'thermal') {
      await save(rest + '-thermal', await p.evaluate(([a, l]) => {
        set(a, l)
        const seeing = G.seeing
        G.seeing = () => ({ kind: 'imager', black: false })
        run(10, 0.05)
        const d = shot(1688)
        G.seeing = seeing
        run(2)
        return d
      }, [place, light]))
    } else {
      const [how, item] = ways.includes(tail) ? [[tail], rest.split('-')[3]] : [ways, tail]
      for (const each of how) {
        const r = await p.evaluate(([a, l, how, item]) => { set(a, l, item); way(how, 40); const d = shot(); return { d, ...tone(), ...told() } }, [place, light, each, item])
        await save([place, light, each, item].filter(Boolean).join('-').replaceAll(' ', '_'), r.d)
        console.log(w, each, JSON.stringify({ ...r, d: undefined }))
      }
    }
  } catch (e) { console.log('FAILED', w, e.message.slice(0, 600)) }
}
await b.close()
srv.close()
