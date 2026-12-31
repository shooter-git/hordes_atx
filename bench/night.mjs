// The dark, from the built game: night, blackout, dim rooms, the headlamp and
// a car's lights, the failing grid, and how well a body reads in the beam:
//   node bench/night.mjs <dist> <out dir> <quality> <what,what...>
// What: a place and a light (street-night), film (the grid failing), seen
// (contrast of one body by distance), cost (time a frame), turn (the beam
// trailing a turn of the head, six frames), settings (the Brightness slider,
// moved in the running game), slider (the same with the mouse, as the page shows
// it, last of all). PHONE=1 draws a phone's screen. Places: street
// alley lake lobby hall garage deck car near air south friends gore. Lights:
// day dusk night dark.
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
const p = await b.newPage(process.env.PHONE ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: process.env.SIZE ? { width: +process.env.SIZE.split('x')[0], height: +process.env.SIZE.split('x')[1] } : { width: 1280, height: 720 } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
let said = 0
p.on('console', (m) => m.type() === 'error' && said++ < 6 && console.log('LOG', m.text().slice(0, 900)))
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false, held
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? ((held = f), 1) : raf(f))
  window.freeze = () => (frozen = true)
  window.thaw = () => { frozen = false; if (held) raf(held) }
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.evaluate(async (SITE) => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 3000))
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game, all = s.zombies
  s.infiltration = false
  Object.assign(window, { sim, s, P, G })
  let next = 1
  const proto = structuredClone(all.find((z) => z.kind === 'shambler' && !z.inside))
  window.crowd = (list, yaw) => {
    s.zombies = list.map(([ahead, side, kind = 'shambler', id], i) => {
      const x = P.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side, z = P.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side
      const y = P.inside || P.roof ? P.y : sim.ground(x, z)
      return Object.assign(structuredClone(proto), { id: id ?? 'z9' + next++, kind, x, z, y: P.inside ? P.y : y, yaw: yaw + Math.PI + ((i % 3) - 1) * 0.3, speed: 1.1, hp: 60, dead: 0, inside: P.inside, roof: P.roof, look: undefined })
    })
    sim.awake = [...s.zombies]
    sim.stale = true
  }
  const some = [[7, -2], [11, 1.5, 'runner'], [16, -4], [22, 3], [30, -1], [30, 5], [42, 2], [55, -3], [70, 1], [90, 4]]
  const N = 0.32
  window.stand = (x, z, yaw, o = {}) => {
    for (const v of s.vehicles) if (v.driver === P.id) Object.assign(v, { driver: '', x: v.x + 900 })
    Object.assign(P, { x, z, y: o.y ?? sim.ground(x, z) + (o.up ?? 0), yaw, pitch: o.pitch ?? 0, inside: o.inside ?? '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0 })
    if (o.deck) { const q = sim.support(x, z, o.deck); P.y = q.y; P.roof = q.id }
    G.city.stream(x, z, 3, true)
  }
  const lobby = (name, k) => { const a = name ? sim.access.find((a) => a.name === name) : sim.access[k]; stand(a.x, a.z + a.d / 2 - 1.5, 0, { inside: a.id, y: a.y }) }
  const site = { x: SITE.x, z: SITE.z, dx: SITE.dx, dz: SITE.dz }
  const places = {
    street: () => { stand(-170, 420, N); crowd(some, N) },
    south: () => { stand(-170, 420, N + Math.PI); crowd(some, N + Math.PI) },
    alley: () => { stand(-256, 458, N); crowd([[9, 0.6], [18, -0.8], [27, 0.5]], N) },
    lake: () => { stand(-500, 1318, N + 0.9); crowd([[12, 1], [22, -3]], N + 0.9) },
    lobby: () => { lobby('austonian'); crowd([[7, -2], [10, 2]], 0) },
    hall: () => { lobby('', 12); crowd([[6, 1.5], [10, -2]], 0) },
    garage: () => { stand(-627, 201, 1.25, { deck: 32.5 }); crowd([[9, -1], [16, 2]], P.yaw) },
    mouth: () => { stand(-627 + 8, 201 - 34, Math.PI + N); crowd([[9, -1]], P.yaw) },
    deck: () => {
      const at = (u, v) => [site.x + site.dz * u + site.dx * v, site.z - site.dx * u + site.dz * v]
      const [x, z] = at(1, 9)
      stand(x, z, Math.atan2(site.dx, -site.dz), { deck: SITE.base + SITE.rise + 0.03 })
      crowd([[9, -1], [17, 2], [25, 0]], P.yaw)
    },
    car: () => {
      stand(-170, 420, N)
      crowd([[7, -1.4], [14, 0.6], [22, 2], [35, -2], [50, 1]], N)
      const v = s.vehicles.find((v) => v.name === 'Sedan')
      Object.assign(v, { x: P.x, z: P.z, y: P.y, yaw: N, speed: 0, hp: 100, driver: P.id })
      P.vehicle = v.id
    },
    near: () => { stand(-170, 420, N); crowd([[1.25, 0.1], [2.5, -1.5], [2.2, 1.9], [5, 0.6]], N) },
    lair: () => {
      const m = all.find((z) => z.kind === 'brood'), a = sim.access.find((a) => a.id === m.inside)
      const x = m.x + 2, z = Math.min(a.z + a.d / 2 - 1, m.z + 9)
      stand(x, z, Math.atan2(m.x - x, z - m.z), { inside: a.id, y: a.y, pitch: 0.03 })
      s.zombies = [m]
      sim.awake = [m]
    },
    friends: () => {
      stand(-170, 420, N)
      crowd([[13, 3.4], [19, 1], [24, -5], [8, -3.2]], N)
      const at = (id, ahead, side, yaw, pitch = 0) => {
        const q = s.players[id] ?? sim.join(id, 'runner')
        const x = P.x + Math.sin(N) * ahead + Math.cos(N) * side, z = P.z - Math.cos(N) * ahead + Math.sin(N) * side
        Object.assign(q, { x, z, y: sim.ground(x, z), yaw: N + yaw, pitch, inside: '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0 })
      }
      at('ally1', 5, 2.4, 0.12)
      at('ally2', 15, -3, 2.9)
      at('ally3', 5.5, -1.7, 2.75)
    },
    gore: () => {
      stand(-170, 420, N, { pitch: -0.16 })
      crowd([[5, 1.4], [8, -1.5]], N)
      for (let i = 0; i < 40; i++) G.draw(sim, P, 1 / 30, [])
      // Blood on the road from a while ago, a grenade's smoke, and a hit just now.
      const hits = () => s.zombies.map((z) => ({ type: 'hit', id: z.id, name: 'head', x: z.x, y: z.y, z: z.z }))
      for (let k = 0; k < 8; k++) G.draw(sim, P, 1 / 60, hits())
      G.draw(sim, P, 1 / 60, [{ type: 'blast', id: 'x', name: 'Grenade', x: P.x + Math.sin(N) * 13 + 2, y: P.y, z: P.z - Math.cos(N) * 13 }])
      for (let k = 0; k < 45; k++) G.draw(sim, P, 1 / 30, [])
      G.draw(sim, P, 1 / 60, hits())
    },
    air: () => { stand(-170, 420, N, { up: 80, pitch: -0.4 }); crowd([], N) },
    over: () => { stand(-170, 420, N + Math.PI, { up: 95, pitch: -0.24 }); crowd([], N) },
    roof: () => { stand(-170, 420, N - 0.75, { up: 60, pitch: 0.02 }); crowd([], N) },
    aim: () => { stand(-170, 420, N); crowd([[8, 0.2], [15, 1.5], [25, -1]], N); P.aim = true },
  }
  const hours = { day: 11, noon: 14, dusk: 17.7, night: 21, dark: 45 }
  const skies = { day: 'overcast', noon: 'clear' }
  window.set = (place, light, frames = place === 'gore' ? 5 : 40) => {
    P.aim = false
    if (place !== 'friends') for (const id of ['ally1', 'ally2', 'ally3']) delete s.players[id]
    s.outage = undefined
    s.hours = hours[light]
    places[place]()
    G.only = skies[light]
    for (let i = 0; i < frames; i++) G.draw(sim, P, 1 / 30, [])
  }
  window.shot = (wide = 1280) => {
    const c = document.querySelector('#world'), k = Object.assign(document.createElement('canvas'), { width: wide, height: Math.round((wide * c.height) / c.width) })
    k.getContext('2d').drawImage(c, 0, 0, k.width, k.height)
    window.last = k
    return k.toDataURL('image/jpeg', 0.92)
  }
  const lin = Array.from({ length: 256 }, (_, i) => { const a = i / 255; return a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4 })
  window.lum = () => {
    const d = last.getContext('2d').getImageData(0, 0, last.width, last.height).data, Y = new Float32Array(d.length / 4)
    for (let i = 0; i < Y.length; i++) Y[i] = 0.2126 * lin[d[4 * i]] + 0.7152 * lin[d[4 * i + 1]] + 0.0722 * lin[d[4 * i + 2]]
    return Y
  }
  // Light of the picture: middle value, the share too dark to see (L* under 5) and burned out.
  window.tone = () => {
    const Y = lum().sort(), star = (y) => (y > 0.008856 ? 116 * Math.cbrt(y) - 16 : 903.3 * y)
    let low = 0, high = 0
    for (const y of Y) { if (star(y) < 5) low++; if (star(y) > 96) high++ }
    return { median: +star(Y[Y.length >> 1]).toFixed(1), dark: Math.round((100 * low) / Y.length) + '%', burned: ((100 * high) / Y.length).toFixed(1) + '%' }
  }
  // How far one body stands out from the street behind it.
  window.seen = (yaw, d) => {
    G.grip.visible = false
    const draw = () => { for (let i = 0; i < 4; i++) G.draw(sim, P, 0, []); shot(); return lum() }
    crowd([], yaw)
    const a = draw()
    let sum = 0, tall = 0
    for (const id of ['z901', 'z917', 'z933']) {
      crowd([[d, 0, 'shambler', id]], yaw)
      const c = draw(), m = s.zombies[0], W = last.width, H = last.height
      const at = (y) => { const v = G.toSun.clone().set(m.x, m.y + y, m.z).project(G.camera); return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] }
      const [cx, y1] = at(0), [, y0] = at(1.85), half = (y1 - y0) * 0.32
      let n = 0, e = 0, back = 0
      for (let y = Math.max(0, Math.floor(y0)); y < Math.min(H, y1); y++) for (let x = Math.max(0, Math.floor(cx - half)); x < Math.min(W, cx + half); x++) {
        const i = y * W + x, k = Math.abs(a[i] - c[i])
        if (k > 0.0004) { n++; e += k; back += a[i] }
      }
      if (n) sum += e / n / (0.005 + back / n)
      tall = y1 - y0
    }
    G.grip.visible = true
    return { d, tall: Math.round(tall), contrast: +(sum / 3).toFixed(2) }
  }
}, { x: -499.2579, z: 969.1689, dx: -0.95069, dz: -0.31013, base: 14.1, rise: 3.21 })
// The survivors' models are fetched once somebody else is there; until then a plain figure stands in.
if (/friends|cost/.test(want))
  console.log('survivors', await p.evaluate(async () => {
    set('friends', 'dark', 2)
    for (let i = 0; i < 300 && !G.horde.maker; i++) await new Promise((r) => setTimeout(r, 100))
    return !!G.horde.maker
  }))
const save = async (name, data) => writeFile(`${out}/${name}.jpg`, Buffer.from(data.split(',')[1], 'base64'))
for (const w of want.split(',')) {
  try {
    if (w === 'film' || w === 'filmair') {
      // The grid goes: a still every so often, looking up Congress, or over the blocks to the lake.
      const at = (process.env.AT || '-0.5,0.7,2.9,5,7,8.5,9.6,10.6,11.6,12.8,13.5,16').split(',').map(Number)
      await p.evaluate((a) => { set(a, 'night', 10); s.outage = 21; s.secondsPerHour = 1800 }, w === 'film' ? 'street' : 'over')
      for (const t of at) await save(w + '-' + String(Math.round((t + 1) * 10)).padStart(3, '0'), await p.evaluate((t) => { s.hours = 21 + t / 1800; for (let i = 0; i < 6; i++) G.draw(sim, P, 1 / 30, []); return shot(960) }, t))
    } else if (w === 'still') {
      // Standing still at nightfall on Low or Medium: how often in a minute the street is drawn anew.
      console.log(JSON.stringify({ still: await p.evaluate(() => {
        set('street', 'dusk', 20)
        const calls = []
        for (let i = 0; i < 1200; i++) { s.hours += 1 / 20 / s.secondsPerHour; s.tick += 3; G.draw(sim, P, 1 / 20, []); calls.push(G.stats().calls) }
        const least = Math.min(...calls)
        return { least, most: Math.max(...calls), anew: calls.filter((c) => c > least * 1.6).length }
      }) }))
    } else if (w === 'turn') {
      await p.evaluate(() => { set('alley', 'dark'); window.turned = P.yaw })
      for (let i = 0; i < 6; i++) await save('turn-' + i, await p.evaluate((i) => { for (let k = 0; k < 4; k++) { P.yaw = turned + 0.16 * Math.max(0, i * 4 + k - 3) * +(i < 4) + (i >= 4 ? 0.16 * 12 : 0); G.draw(sim, P, 1 / 60, []) } return shot(960) }, i))
    } else if (w === 'slider') {
      await p.evaluate(() => { set('street', 'dark', 10); s.zombies = []; sim.awake = []; thaw() })
      await p.waitForTimeout(600)
      const open = p.getByRole('button', { name: /settings/i }).first()
      if (!(await open.count())) await p.evaluate(() => atx.pause())
      await open.click({ timeout: 40000 })
      const box = await p.locator('#brightness').boundingBox(), y = box.y + box.height / 2
      await p.mouse.move(box.x + box.width * 0.29, y)
      await p.mouse.down()
      for (const k of [0.29, 0.95]) {
        await p.mouse.move(box.x + box.width * k, y)
        await p.waitForTimeout(process.env.SIZE ? 5000 : 700)
        await p.screenshot({ path: `${out}/slider-${k}.jpg`, type: 'jpeg', quality: 90 })
      }
      await p.mouse.up()
      await p.screenshot({ path: `${out}/slider-let-go.jpg`, type: 'jpeg', quality: 90 })
    } else if (w === 'settings') {
      // The slider itself, from the menu of the game as it runs.
      const now = () => p.evaluate(() => { set('street', 'dark', 6); shot(); return tone() })
      const before = await now()
      await p.evaluate(() => atx.pause())
      await p.getByRole('button', { name: /settings/i }).first().click({ timeout: 8000 })
      const moved = await p.evaluate(() => {
        const el = document.querySelector('#brightness')
        if (!el) return 'no slider'
        el.value = '2'
        el.dispatchEvent(new Event('input'))
        return el.value + ' ' + JSON.parse(localStorage.getItem('atx-prefs')).brightness
      })
      console.log(w, moved, JSON.stringify([before, await now()]))
      await save('bright', await p.evaluate(() => last.toDataURL('image/jpeg', 0.92)))
      await p.evaluate(() => { const el = document.querySelector('#brightness'); el.value = '1'; el.dispatchEvent(new Event('input')) })
    } else if (w === 'seen') {
      for (const light of ['noon', 'night', 'dark'])
        console.log(JSON.stringify({ seen: light, r: await p.evaluate((l) => { set('street', l, 12); return [5, 10, 15, 20, 25, 35, 45, 60].map((d) => seen(0.32, d)) }, light) }))
    } else if (w === 'cost') {
      for (const [place, light] of [['street', 'dark'], ['street', 'noon'], ['deck', 'dark'], ['lobby', 'dark'], ['friends', 'dark']])
        console.log(JSON.stringify({ cost: place + '-' + light, ms: await p.evaluate(([a, l]) => {
          set(a, l, 20)
          const gl = G.renderer.getContext(), px = new Uint8Array(4), t = []
          for (let i = 0; i < 70; i++) { P.x += 0.02; const a = performance.now(); G.draw(sim, P, 1 / 60, []); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a) }
          t.sort((a, b) => a - b)
          return [t[20], t[35]].map((v) => +v.toFixed(2))
        }, [place, light]), ...(await p.evaluate(() => ({ calls: G.stats().calls, ...G.renderer.info.memory, programs: G.renderer.info.programs.length }))) }))
    } else {
      const [place, light] = w.split('-')
      const [data, tone] = await p.evaluate(([a, l]) => { set(a, l); const d = shot(); return [d, tone()] }, [place, light])
      await save(w, data)
      console.log(w, JSON.stringify(tone))
    }
  } catch (e) {
    console.log('FAILED', w, e.message.slice(0, 400))
    if (w === 'slider') await p.screenshot({ path: `${out}/slider-failed.jpg`, type: 'jpeg' })
  }
}
await b.close()
srv.close()
