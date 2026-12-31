// What the thermal cameras show, from the built game:
//   node bench/thermal.mjs <dist> <out dir> <quality> <what,what...>
// What: a place and an hour (street-night), drawn twice, by eye and through a
// camera; plain (fixed views and frames by eye alone, as png, to compare two
// builds); switch (the shaders, the draws, the memory and the picture by eye,
// before, during and after); cost (time a frame by eye and through each camera);
// glow (how much of the picture has the colours of a body in 240 places with
// nobody there, on foot and from the air, and the worst of them);
// turned (the screen's size changed while a camera is on, and the graphics
// context lost). PHONE=1 draws a phone's screen, CAMERA=imager looks through
// the one in the hands, BLACK=1 has the hot parts black. Places: see `places`.
// Hours: noon dusk evening night late dawn rain.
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
const [wide, high] = (process.env.SIZE || '1280x720').split('x').map(Number)
const p = await b.newPage(process.env.PHONE ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: wide, height: high } })
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
let said = 0
p.on('console', (m) => m.type() === 'error' && said++ < 6 && console.log('LOG', m.text().slice(0, 900)))
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await p.evaluate(async (camera) => {
  atx.play()
  await atx.game.ready
  atx.game.draw(atx.sim, atx.sim.state.players[atx.local], 1 / 60, [])
  await new Promise((r) => setTimeout(r, 3000))
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game, all = s.zombies, cars = s.vehicles
  s.infiltration = false
  // Through a camera nobody holds, until it is told otherwise.
  const own = G.seeing
  const hold = (kind, black = false) => (G.seeing = kind ? () => ({ kind, black }) : own)
  Object.assign(window, { sim, s, P, G, all, camera, hold })
  // Which are fresh and which are old goes by the name (src/thermal.ts).
  const seeds = (id) => {
    let h = 2166136261
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296
  }
  let next = 1, flown
  const proto = structuredClone(all.find((z) => z.kind === 'shambler' && !z.inside))
  const called = (how) => {
    for (;;) {
      const id = 'z9' + next++, lot = (seeds(id) * 97) % 1
      if (!how || (how === 'fresh' ? lot < 0.33 : how === 'old' ? lot > 0.67 : lot > 0.34 && lot < 0.66)) return id
    }
  }
  const at = (ahead, side, yaw) => ({ x: P.x + Math.sin(yaw) * ahead + Math.cos(yaw) * side, z: P.z - Math.cos(yaw) * ahead + Math.sin(yaw) * side })
  window.crowd = (list, yaw = P.yaw, more = {}) => {
    s.zombies = list.map(([ahead, side, how, kind = 'shambler', extra], i) => {
      const { x, z } = at(ahead, side, yaw), y = P.inside ? P.y : sim.ground(x, z)
      return Object.assign(structuredClone(proto), { id: called(how), kind, x, z, y, yaw: yaw + Math.PI + ((i % 3) - 1) * 0.5, speed: 1.1, hp: 60, dead: 0, inside: P.inside, roof: '', look: undefined }, more, extra)
    })
    sim.awake = [...s.zombies]
    sim.stale = true
  }
  const N = 0.32
  window.stand = (x, z, yaw, o = {}) => {
    Object.assign(P, { x, z, y: o.y ?? sim.ground(x, z) + (o.up ?? 0), yaw, pitch: o.pitch ?? 0, inside: o.inside ?? '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0, aim: false })
    G.city.stream(x, z, 3, true)
  }
  // Rows of them going away from the eye, each fresh, middling, old.
  const rows = [5, 10, 17, 26, 40, 60].flatMap((d) => ['fresh', 'middling', 'old'].map((how, i) => [d, (i - 1) * (1.3 + d * 0.13) + 0.6, how]))
  // A street full, as a horde is: here and there, all sorts.
  const horde = (n, wide, from, to) => {
    let k = 7
    const r = () => ((k = (k * 16807) % 2147483647) / 2147483647)
    return Array.from({ length: n }, () => [from + (to - from) * r(), wide * (r() - 0.5), undefined, r() < 0.12 ? 'runner' : r() < 0.08 ? 'crawler' : 'shambler'])
  }
  const high = (up, down, n = 90) => () => {
    stand(-170, 420, N, { up: 0 })
    crowd([...horde(n, 16, 25, 260), ...horde(30, 120, 40, 200)], N)
    stand(-170, 420, N, { up, pitch: down })
  }
  const park = (name, ahead, side, yaw, o = {}) => {
    const v = s.vehicles.find((v) => v.name === name)
    if (v) Object.assign(v, at(ahead, side, N), { y: sim.ground(...Object.values(at(ahead, side, N))), yaw: N + yaw, speed: 0, driver: '' }, o)
    return v
  }
  const lobby = (name, k) => { const a = name ? sim.access.find((a) => a.name === name) : sim.access[k]; stand(a.x, a.z + a.d / 2 - 1.5, 0, { inside: a.id, y: a.y }) }
  const friend = (id, ahead, side, yaw) => {
    const q = s.players[id] ?? sim.join(id, 'runner'), { x, z } = at(ahead, side, N)
    Object.assign(q, { x, z, y: sim.ground(x, z), yaw: N + yaw, pitch: 0, inside: '', roof: '', vehicle: '', hp: 100, hurt: 0, vy: 0, speed: 0 })
  }
  window.places = {
    street: () => { stand(-170, 420, N); crowd(rows, N) },
    south: () => { stand(-170, 420, N + Math.PI); crowd(horde(60, 14, 8, 110), P.yaw) },
    near: () => { stand(-170, 420, N); crowd([[1.7, -0.9, 'fresh'], [2.1, 0.3, 'middling'], [2.4, 1.6, 'old'], [5, -2.4, 'fresh', 'runner'], [4, 2.8, 'old', 'crawler']], N) },
    air60: high(60, -0.42),
    air150: high(150, -0.72),
    air250: high(250, -0.95),
    air200: high(200, -0.9),
    look: high(120, -0.18),
    // From the bank, over the water: three of them swimming, one out on the bank.
    lake: () => {
      let z = 1410
      while (sim.water(-690, z)) z--
      stand(-690, z - 5, Math.PI - 0.35)
      crowd([[13, 1, undefined, 'drowned', { y: -0.75 }], [21, -5, undefined, 'drowned', { y: -0.75 }], [34, 6, undefined, 'drowned', { y: -0.75 }], [4.6, 2.6, undefined, 'drowned'], [5, -3, 'fresh'], [8, -5.5, 'old']], P.yaw)
    },
    fire: () => {
      stand(-170, 420, N)
      crowd([[14, -4, 'fresh'], [19, 4.5, 'old'], [24, -2, 'middling'], [9, 3.4, 'old', 'shambler', { burn: 5 }], [30, 1, 'fresh']], N)
      park('Sedan', 13, 0.6, 0.7, { hp: 0, wreck: 1 })
      s.fires = [{ id: 'f1', ...at(13, 0.6, N), y: P.y, r: 2, left: 30 }]
    },
    cars: () => {
      stand(-170, 420, N)
      crowd([[22, -2.4, 'fresh'], [26, 3, 'old']], N)
      park('Sedan', 8, -2.2, 2.6)
      const v = park('Pickup', 9, 2.6, 2.75)
      // As if it had come a long way and just stopped.
      Object.assign(v, { driver: 'someone', speed: 14 })
      run(120, 0.5)
      Object.assign(v, { driver: '', speed: 0 })
    },
    // At the Grackle's own switch, and not held on by the bench.
    pilot: () => {
      high(70, -0.3)()
      flown = s.vehicles.find((v) => v.name === 'Grackle')
      Object.assign(flown, { x: P.x, z: P.z, y: P.y, yaw: N, driver: P.id })
      Object.assign(flown.air, { landed: false, battery: 1, vx: 0, vy: 0, vz: 0, thermal: false, kits: { ...flown.air.kits, thermal: true } })
      P.vehicle = flown.id
    },
    room: () => { lobby('austonian'); crowd([[7, -2, 'fresh'], [8.5, 0.6, 'middling'], [10, 2.6, 'old']], 0) },
    friends: () => {
      stand(-170, 420, N)
      crowd([[13, 3.4, 'fresh'], [19, 1, 'old'], [24, -5, 'middling'], [8, -3.2, 'old']], N)
      friend('ally1', 5, 2.4, 0.12)
      friend('ally2', 12, -2, 2.9)
      friend('ally3', 5.5, -1.7, 2.75)
    },
    beasts: () => { stand(-170, 420, N); crowd([[7, -3.6, undefined, 'gorger'], [8, 0, undefined, 'howler'], [7, 3.4, undefined, 'spire'], [12, 5.5, undefined, 'drowned'], [13, -1.5, undefined, 'heavy']], N) },
    lair: () => {
      const m = all.find((z) => z.kind === 'brood'), a = sim.access.find((a) => a.id === m.inside)
      const x = m.x + 2, z = Math.min(a.z + a.d / 2 - 1, m.z + 9)
      stand(x, z, Math.atan2(m.x - x, z - m.z), { inside: a.id, y: a.y, pitch: 0.03 })
      s.zombies = [m]
      sim.awake = [m]
    },
    dead: () => { stand(-170, 420, N, { pitch: -0.12 }); crowd([[6, -2, 'fresh', 'shambler', { hp: 0, dead: 2 }], [7, 0.4, 'fresh', 'shambler', { hp: 0, dead: 60 }], [6.5, 2.6, 'fresh', 'shambler', { hp: 0, dead: 150 }], [14, 0, 'fresh']], N) },
    trees: () => { stand(6, -700, 0); crowd([[14, -3, 'fresh'], [22, 2, 'old'], [30, -1, 'middling'], [40, 6, 'fresh']], 0) },
    capitol: () => { stand(0, -330, 0, { up: 45, pitch: -0.12 }); crowd(horde(40, 80, 30, 200), 0) },
  }
  const hours = { noon: 13, dusk: 17.7, evening: 20, night: 23, late: 28.5, dawn: 30.7, rain: 23 }
  // Seconds a frame, and enough of them for the light, the horde's bodies and the noise to settle.
  window.set = (place, light, frames = 45) => {
    for (const id of ['ally1', 'ally2', 'ally3']) if (place !== 'friends') delete s.players[id]
    s.hours = hours[light]
    s.fires = []
    flown = undefined
    s.vehicles = cars.map((v) => ({ ...v }))
    places[place]()
    G.only = light === 'rain' ? 'storm' : 'clear'
    hold()
    run(frames)
  }
  window.run = (n, dt = 1 / 30) => { for (let i = 0; i < n; i++) G.draw(sim, P, dt, []) }
  window.look = (kind = camera, black = false) => {
    if (flown) flown.air.thermal = !!kind
    else hold(kind, black)
    // It takes a moment to wake.
    run(8, 0.05)
  }
  window.shot = (canvas, w, type = 'image/jpeg') => {
    const k = Object.assign(document.createElement('canvas'), { width: w, height: Math.round((w * canvas.height) / canvas.width) })
    k.getContext('2d').drawImage(canvas, 0, 0, k.width, k.height)
    return type ? k.toDataURL(type, 0.93) : k
  }
  window.pair = (w, black) => {
    const c = document.querySelector('#world')
    run(1)
    const a = shot(c, w, '')
    look(camera, black)
    const t = shot(c, w, '')
    const k = Object.assign(document.createElement('canvas'), { width: 2 * w + 8, height: a.height }), g = k.getContext('2d')
    g.drawImage(a, 0, 0)
    g.drawImage(t, w + 8, 0)
    look('')
    return k.toDataURL('image/jpeg', 0.93)
  }
}, process.env.CAMERA || 'aircraft')
const save = (name, data) => writeFile(`${out}/${name}`, Buffer.from(data.split(',')[1], 'base64'))
if (/friends/.test(want))
  await p.evaluate(async () => {
    set('friends', 'night', 2)
    for (let i = 0; i < 300 && !G.horde.maker; i++) await new Promise((r) => setTimeout(r, 100))
  })
// Every program there is, by the materials that wear it.
const programs = () => p.evaluate(() => {
  const own = new Map()
  G.scene.traverse((o) => {
    for (const m of [o.material].flat())
      if (m) for (const q of G.renderer.properties.get(m).programs?.values?.() ?? []) own.set(q.id, [m.type, o.name || o.parent?.name || o.type, m.customProgramCacheKey().slice(0, 80)].join(' '))
  })
  return G.renderer.info.programs.map((q) => [q.id, own.get(q.id) ?? q.name])
})
// Leaves go by the clock and blood by chance: the same in every picture then.
const still = () => p.evaluate(() => {
  let k = 1
  performance.now = () => 100000
  Math.random = () => (k = (k * 16807) % 2147483647) / 2147483647
})
for (const w of want.split(',')) {
  try {
    if (w === 'plain') {
      await still()
      for (const [i, v] of [[-170, 422, 480, 0.32, 0, 21], [-170, 500, 480, 0.32, -0.2, 13], [0, 460, -250, 0, -0.1, 18], [-430, 432, 1290, 1.2, -0.05, 22], [-170, 422, 480, 2, 0.1, 30.5]].entries())
        await save(`plain-${quality}-view${i}.png`, await p.evaluate((v) => { G.view(...v); return shot(document.querySelector('#world'), document.querySelector('#world').width, 'image/png') }, v))
      for (const [place, light] of [['street', 'night'], ['cars', 'dusk'], ['room', 'night'], ['lake', 'noon'], ['fire', 'night'], ['beasts', 'night'], ['air60', 'night']])
        await save(`plain-${quality}-${place}.png`, await p.evaluate(([a, l]) => { set(a, l, 20); return shot(document.querySelector('#world'), document.querySelector('#world').width, 'image/png') }, [place, light]))
    } else if (w === 'switch') {
      const now = () => p.evaluate(() => ({ calls: G.stats().calls, triangles: G.stats().triangles, ...G.renderer.info.memory, autoClear: G.renderer.autoClear, shadows: G.renderer.shadowMap.autoUpdate, background: G.scene.background }))
      await still()
      // Drawn and read in one go: the page's canvas is empty again after that.
      const png = () => p.evaluate(() => {
        run(4, 0)
        const c = document.querySelector('#world'), k = shot(c, c.width, ''), d = k.getContext('2d').getImageData(0, 0, k.width, k.height).data
        if (!d.some((v, i) => i % 4 < 3 && v > 40)) throw new Error('an empty picture proves nothing')
        const o = { data: k.toDataURL('image/png'), other: 0, most: 0 }
        if (window.kept) for (let i = 0; i < d.length; i += 4) {
          const by = Math.max(Math.abs(d[i] - kept[i]), Math.abs(d[i + 1] - kept[i + 1]), Math.abs(d[i + 2] - kept[i + 2]))
          if (by) o.other++
          o.most = Math.max(o.most, by)
        }
        window.kept = d
        return o
      })
      for (const [place, light] of [['street', 'night'], ['fire', 'night'], ['lake', 'night'], ['room', 'night'], ['beasts', 'night'], ['air150', 'night'], ['pilot', 'night']]) {
        await p.evaluate(([a, l]) => set(a, l, 60), [place, light])
        // What has only just come up is drawn once by eye.
        await p.waitForTimeout(500)
        const fresh = await programs()
        await p.evaluate(() => run(6))
        console.log(place, 'by eye', JSON.stringify((await programs()).filter(([id]) => !fresh.some(([i]) => i === id))))
        await png()
        // Two by eye with nothing between them, and then one after the cameras.
        const a = await png(), had = await programs(), before = await now()
        await p.evaluate(() => { hold('aircraft'); G.elapsed += 1; run(1, 0) })
        const during = await now(), made = (await programs()).filter(([id]) => !had.some(([i]) => i === id))
        await p.evaluate(() => { hold('imager', true); G.elapsed += 1; run(1, 0); hold(); G.elapsed -= 2 })
        const c = await png(), after = await now(), left = (await programs()).length - had.length
        await save(`switch-${place}-before.png`, a.data)
        await save(`switch-${place}-after.png`, c.data)
        console.log(JSON.stringify({ switch: place, programs: had.length, made, left, before, during, after, unswitched: [a.other, a.most], switched: [c.other, c.most] }))
      }
    } else if (w === 'cost') {
      for (const [place, light] of [['street', 'night'], ['south', 'night'], ['air60', 'night'], ['air150', 'night'], ['lake', 'night'], ['room', 'night']])
        console.log(JSON.stringify({ cost: place, ...(await p.evaluate(([a, l]) => {
          set(a, l, 20)
          const gl = G.renderer.getContext(), px = new Uint8Array(4), o = {}
          for (const kind of ['', 'aircraft', 'imager']) {
            hold(kind)
            const t = []
            // Every frame a new picture: in play every second one is.
            for (let i = 0; i < 70; i++) { P.x += 0.02; const a = performance.now(); G.draw(sim, P, 0.034, []); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - a) }
            t.sort((a, b) => a - b)
            o[kind || 'eye'] = { ms: +t[35].toFixed(2), calls: G.stats().calls, triangles: G.stats().triangles }
          }
          hold()
          return o
        }, [place, light])) }))
    } else if (w === 'glow') {
      const found = await p.evaluate(async () => {
        set('street', 'night', 20)
        let k = 5
        const r = () => ((k = (k * 16807) % 2147483647) / 2147483647),
          spots = all.filter((z) => !z.inside && !z.roof && z.hp > 0 && z.kind !== 'drowned').map(({ x, y, z }) => ({ x, y, z })),
          c = document.querySelector('#world'), out = {}
        for (let i = 0; i < 240; i++) {
          const a = spots[Math.floor(r() * spots.length)], up = i % 4 === 3 ? 50 : 0, yaw = r() * 6.283
          s.hours = [17.9, 22, 28.5][i % 3]
          stand(a.x, a.z, yaw, { y: a.y + up, pitch: up ? -0.4 : 0.02 })
          s.zombies = []
          sim.awake = []
          // The street about this place is fetched while it is drawn.
          for (let j = 0; j < 5; j++) { run(1, 0.1); await new Promise((q) => setTimeout(q, 15)) }
          hold(up ? 'aircraft' : 'imager')
          run(1, 0.05)
          run(1, 0.5)
          const t = shot(c, 640, ''), d = t.getContext('2d').getImageData(0, 0, 640, t.height).data, n = d.length / 4
          let warm = 0, amber = 0, light = 0
          for (let j = 0; j < d.length; j += 4) { const by = d[j] - d[j + 2]; if (by > 12) warm++; if (by > 45) amber++; light += (d[j] + d[j + 1] + d[j + 2]) / 3 }
          ;(out[s.hours + (up ? ' air' : '')] ??= []).push({ warm: +((100 * warm) / n).toFixed(2), amber: +((100 * amber) / n).toFixed(2), light: Math.round(light / n), at: [Math.round(a.x), Math.round(a.z), +yaw.toFixed(2)], picture: t.toDataURL('image/jpeg', 0.9) })
          hold()
          run(1)
        }
        return out
      })
      for (const [hour, list] of Object.entries(found)) {
        const of = (f) => { const v = list.map(f).sort((a, b) => a - b); return [v[v.length >> 1], v[Math.floor(v.length * 0.9)], v.at(-1)] },
          [worst] = [...list].sort((a, b) => b.warm - a.warm)
        await save(`glow-${hour.replace(' ', '-')}.jpg`, worst.picture)
        console.log(JSON.stringify({ hour, places: list.length, 'per cent warm: median, nine in ten, worst': of((o) => o.warm), amber: of((o) => o.amber), light: of((o) => o.light), worst: worst.at }))
      }
    } else if (w === 'turned') {
      await p.evaluate(() => { set('street', 'night', 30); look() })
      for (const [i, size] of [[390, 844], [844, 390], [1280, 720]].entries()) {
        await p.setViewportSize({ width: size[0], height: size[1] })
        await p.waitForTimeout(400)
        await save(`turned-${i}.jpg`, await p.evaluate(() => { G.resize(); run(2, 0.05); const c = document.querySelector('#world'); return shot(c, c.width) }))
        console.log('turned', size.join('x'), JSON.stringify(await p.evaluate(() => { const t = G.sensor.target; return [t.width, t.height, G.renderer.domElement.width, G.renderer.domElement.height] })))
      }
      // A phone's page loads itself again then (graphicsLost in src/main.ts).
      if (process.env.PHONE) continue
      await p.evaluate(async () => {
        const x = G.renderer.getContext().getExtension('WEBGL_lose_context')
        x.loseContext()
        await new Promise((r) => setTimeout(r, 400))
        run(2, 0.05)
        x.restoreContext()
        await new Promise((r) => setTimeout(r, 1500))
      })
      await save('turned-restored.jpg', await p.evaluate(() => { run(3, 0.05); const c = document.querySelector('#world'); return shot(c, c.width) }))
      await save('turned-eye.jpg', await p.evaluate(() => { hold(); run(6, 0.05); const c = document.querySelector('#world'); return shot(c, c.width) }))
    } else {
      const [place, light] = w.split('-')
      await save(`${process.env.PREFIX || 'view'}-${w}${process.env.BLACK ? '-black' : ''}.jpg`, await p.evaluate(([a, l, w, black]) => { set(a, l); return pair(w, black) }, [place, light, +(process.env.WIDE || 960), !!process.env.BLACK]))
      console.log(w, JSON.stringify(await p.evaluate(() => G.stats())))
    }
  } catch (e) {
    console.log('FAILED', w, e.message.slice(0, 400))
  }
}
await b.close()
srv.close()
