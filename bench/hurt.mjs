// What the player sees when hurt, dying, bloodied, helping a friend and in a
// car, from the built game with its interface, a strip of pictures a scene:
//   node bench/hurt.mjs <dist> <out prefix> [--scenes=blow,death,...] [--end='In the lake'] [--quality=High] [--w=1280] [--h=720] [--phone]
// Every picture says what it is of; the time in it is the game's.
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
  args: [...(process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader']), '--autoplay-policy=no-user-gesture-required'],
})
const started = Date.now(), said = (s) => console.log(((Date.now() - started) / 1000).toFixed(0) + 's', s)
const w = +(o.w ?? 1280), h = +(o.h ?? 720)
const p = await b.newPage({ viewport: { width: w, height: h }, ...(o.phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}) })
p.setDefaultTimeout(240000)
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)))
p.on('console', (m) => m.type() === 'error' && console.log('console', m.text().slice(0, 600)))
await p.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  let frozen = false
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (frozen ? 1 : raf(f))
  window.freeze = () => (frozen = true)
})
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${o.quality ?? 'High'}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 150000 })
said('in')
await p.evaluate(async () => {
  atx.play()
  await atx.game.ready
  await new Promise((r) => setTimeout(r, 2500))
  freeze()
  const sim = atx.sim, s = sim.state, P = s.players[atx.local], G = atx.game
  sim.sight = 500
  const mags = { Pistol: 16, Shotgun: 7, Rifle: 30, Machete: 60, Sledgehammer: 60, 'Baseball bat': 60 }
  Object.assign(window, { sim, s, P, G })
  // The player on an open street, with only these round them: ahead, aside, kind.
  window.stand = (x, z, yaw, hour, gun, list, more = {}) => {
    for (const id of Object.keys(s.players)) if (id !== atx.local) delete s.players[id]
    if (!document.getElementById('overlay').hidden) atx.play()
    Object.assign(P, sim.free(x, z), { yaw, pitch: more.pitch ?? 0, hp: more.hp ?? 100, hurt: 0, vehicle: '', inside: '', roof: '', speed: 0, vy: 0, aim: false, reload: 0, cooldown: 0, gear: [{ name: gun, ammo: mags[gun], reserve: 90 }], slot: 0 })
    P.y = sim.ground(P.x, P.z, 0)
    for (const k of ['down', 'help', 'helping', 'seat', 'flung', 'held', 'strike', 'recoil']) delete P[k]
    s.hours = hour
    s.zombies = []
    for (const [ahead, aside, kind = 'shambler'] of list) {
      const m = sim.spawn({ x: P.x + Math.sin(yaw) * ahead + Math.cos(yaw) * aside, y: P.y, z: P.z - Math.cos(yaw) * ahead + Math.sin(yaw) * aside }, '', kind, true)
      const n = m ?? s.zombies.at(-1)
      Object.assign(n, { kind, yaw: yaw + Math.PI + Math.atan2(aside, ahead), alert: 1, speed: 0 })
      if (kind === 'heavy') n.hp = 400
    }
    sim.awake = [...s.zombies]
    sim.stale = true
    G.hands.handling.body?.reset() // Clean hands and an easy breath.
    G.city.stream(P.x, P.z, 3, true)
    events = []
  }
  let events = []
  window.fx = (type, at, name, more = {}) => events.push({ type, id: at.id, name, x: at.x, y: at.y ?? P.y, z: at.z, ...more })
  // k steps of a sixtieth, drawn once.
  window.go = (command = {}, k = 1) => {
    const e = events.splice(0)
    for (let i = 0; i < k; i++) e.push(...sim.step({ [atx.local]: { yaw: P.yaw, pitch: P.pitch, ...command } }))
    G.draw(sim, P, k / 60, e)
    atx.hud({}, e)
    return e
  }
  // Pictures are of the street and never of what is still loading.
  window.settle = (command = {}) => { for (let i = 0; i < 9; i++) go(command, 3) }
})
const shots = []
const shoot = async (label) => {
  shots.push([label, (await p.screenshot({ type: 'jpeg', quality: 88 })).toString('base64')])
  if (o.calls) said(label + ': ' + (await p.evaluate(() => JSON.stringify(atx.game.stats?.() ?? atx.game.stats))))
}
const at = '-163, 420, 0'
const run = (f, a) => p.evaluate(f, a)
// Seconds after the blow, drawn a sixtieth at a time to each.
async function strip(times, name, command) {
  let t = 0
  for (const to of times) {
    await run(([n, c]) => { for (let i = 0; i < n; i++) go(c) }, [Math.round((to - t) * 60), command ?? {}])
    t = to
    await shoot(`${name} ${to.toFixed(2)} s`)
  }
}
const hit = (i, kind) => run(([i, kind]) => { const m = s.zombies[i]; fx('blow', m, 'hit'); P.hp -= kind === 'heavy' ? 23 : 9; P.hurt = 4; fx('hurt', P, kind) }, [i, kind])
const scenes = {
  // A blow from the right, from the left, and a Heavy in front.
  async blow() {
    await run(([x, z, y]) => { stand(x, z, y, 15.5, 'Pistol', [[0.55, 0.85], [6, -2], [9, 3, 'runner']]); settle() }, at.split(',').map(Number))
    await shoot('Before the blow')
    await hit(0, 'shambler')
    await strip([0.05, 0.1, 0.2, 0.45], 'Struck from the right')
    await run(([x, z, y]) => { stand(x, z, y, 15.5, 'Shotgun', [[1, -0.05, 'heavy'], [7, -2]]); settle() }, at.split(',').map(Number))
    await hit(0, 'heavy')
    await strip([0.07], 'A Heavy in front')
  },
  async low() {
    for (const [hp, hour] of [[38, 15.5], [16, 15.5], [16, 22]]) {
      await run(([x, z, y, hp, hour]) => { stand(x, z, y, hour, 'Pistol', [[7, 1.5], [9, -2], [12, 0]], { hp }); settle(); for (let i = 0; i < 90; i++) { P.hp = hp; go() } }, [...at.split(',').map(Number), hp, hour])
      await shoot(`${hp} health, ${hour < 18 ? 'day' : 'night'}`)
    }
  },
  async death() {
    for (const [hour, list, tag] of [[15.5, [[0.75, 0.6], [2, -0.9], [3, 1.5, 'runner'], [1.1, -0.2]], 'day'], [22, [[-0.6, -0.7], [2.5, 0.8], [4, -1]], 'night']]) {
      await run(([x, z, y, hour, list]) => { stand(x, z, y, hour, 'Pistol', list, { hp: 6 }); settle(); P.hp = 6 }, [...at.split(',').map(Number), hour, list])
      await hit(0, 'shambler')
      await run(() => (P.hp = 0))
      await strip(hour < 18 ? [0.1, 0.35, 0.6, 1.0, 1.5, 1.9, 2.15, 2.4] : [0.3, 0.9, 1.6, 2.3], 'Dying, ' + tag)
    }
    await run(() => atx.pause())
    await p.waitForTimeout(300)
    await shoot('The panel')
  },
  // Other ways to go: what each looks like at the worst of it.
  async ends() {
    const spots = [
      ['A crawler', '-163, 420', 15.5, [[0.9, 0.3, 'crawler'], [3, -1]], 'crawler'],
      ['A Gorger', '-163, 420', 17.5, [[3, 0.6, 'gorger']], 'gorger'],
      ['From behind', '-163, 420', 15.5, [[-0.9, 0.1], [4, 1]], 'shambler'],
      ['Burned, nobody near', '-163, 420', 15.5, [], 'Fire'],
      ['In the lake', '-690, 1410', 15.5, [[2.5, 0.4, 'drowned']], 'drowned'],
      ['Indoors', '', 15.5, [[1, 0.2]], 'shambler'],
    ]
    for (const [tag, where, hour, list, name] of spots) {
      if (o.end && o.end !== tag) continue
      await run(([x, z, hour, list]) => { stand(x, z, 0, hour, 'Rifle', list, { hp: 6 }); settle(); P.hp = 6 }, [...(where || '-163, 420').split(',').map(Number), hour, list])
      await run((tag) => {
        if (tag === 'In the lake') { Object.assign(P, { x: -690, z: 1410, y: -0.7 }); Object.assign(s.zombies[0], { x: P.x + 0.4, z: P.z - 2.5, y: -0.7 }) }
        if (tag === 'Indoors') { const [id, q] = [...sim.rooms][3], y = q.floor ?? sim.ground(q.x, q.z, 0); Object.assign(P, { x: q.x, z: q.z, y, inside: id }); Object.assign(s.zombies[0], { x: q.x + 0.2, z: q.z - 1, y, inside: id }) }
        for (let i = 0; i < 10; i++) { P.hp = 6; go() }
      }, tag)
      if (list.length) await run((name) => { const m = s.zombies[0]; fx('blow', m, 'hit'); P.hp = 0; fx('hurt', P, name) }, name)
      else await run((name) => { P.hp = 0; fx('hurt', P, name) }, name)
      await strip([0.5, 2.2], tag)
    }
  },
  async wheel() {
    await run(([x, z, y]) => {
      stand(x, z, y, 15.5, 'Pistol', [[2.4, 0.9], [2.2, -1.2], [5, 0]])
      const v = s.vehicles.find((a) => a.name === 'Sedan')
      Object.assign(v, { x: P.x, z: P.z, y: P.y, yaw: y, speed: 0, hp: v.hp || 100, driver: P.id })
      Object.assign(P, { vehicle: v.id, x: v.x, z: v.z, yaw: y, pitch: 0 })
      for (let i = 0; i < 40; i++) go({}, 1)
      P.hp = 0
      fx('hurt', P, 'Blast')
    }, at.split(',').map(Number))
    await strip([0.4, 1.4, 2.3], 'At the wheel')
  },
  async blood() {
    for (const [gun, kills, dry, hour] of [['Pistol', 0, 0, 15.5], ['Pistol', 5, 0, 15.5], ['Pistol', 5, 40, 15.5], ['Machete', 6, 0, 15.5], ['Shotgun', 9, 0, 15.5], ['Shotgun', 9, 0, 22]]) {
      await run(([x, z, y, gun, kills, dry, hour]) => {
        stand(x, z, y, hour, gun, [[14, 1], [11, -2]])
        settle()
        for (let i = 0; i < kills; i++) { fx('death', { id: 'k' + i, x: P.x + 0.4, z: P.z - 1.2 }, 'shambler'); fx('hit', { id: 'k' + i, x: P.x + 0.4, z: P.z - 1.2 }, gun); go() }
        for (let i = 0; i < 20; i++) go({}, 3)
        for (let i = 0; i < dry * 15; i++) G.hands.handling.body?.update(sim, P, [], 1 / 15)
        for (let i = 0; i < 20; i++) go()
      }, [...at.split(',').map(Number), gun, kills, dry, hour])
      await shoot(`${gun}, ${kills} close kills${dry ? ', ' + dry + ' s later' : ''}${hour > 18 ? ', night' : ''}`)
    }
  },
  async help() {
    // The friends' figures are fetched when the first one arrives.
    await run(([x, z, y]) => { stand(x, z, y, 15.5, 'Pistol', []); sim.join('friend', 'marksman', atx.local); go() }, at.split(',').map(Number))
    for (let i = 0; i < 60 && !(await run(() => { go(); return !!G.horde.maker })); i++) await p.waitForTimeout(250)
    await p.waitForTimeout(1500)
    for (const [hour, pitch, up] of [[15.5, -0.25, 0], [15.5, -0.8, 0], [22, -0.25, 0], [15.5, -0.1, 1]]) {
      await run(([x, z, y, hour, pitch, up]) => {
        stand(x, z, y, hour, 'Pistol', [[13, 1], [15, -2]], { pitch })
        P.role = up ? 'medic' : 'runner'
        sim.join('friend', 'marksman', atx.local)
        const f = s.players.friend
        Object.assign(f, { x: P.x + 0.2, z: P.z - 1.15, y: P.y, yaw: P.yaw + 1.35, hp: up ? 50 : 0, hurt: 0, role: 'marksman' })
        if (!up) f.down = 60
        window.F = f
        for (let i = 0; i < 45; i++) { if (up) f.hp = 50; else { f.hp = 0; f.help = 0; f.down = 60 }; go({ hold: true }) }
      }, [...at.split(',').map(Number), hour, pitch, up])
      await shoot(`${up ? 'Patching up a friend' : 'Helping a friend up'}, ${hour < 18 ? 'day' : 'night'}, looking ${pitch}`)
      said('helping ' + (await run(() => P.helping + ' ' + G.tending?.amount)))
    }
    await run(() => { delete s.players.friend; P.role = 'runner' })
  },
  async car() {
    await run(([x, z, y]) => {
      stand(x, z, y, 15.5, 'Pistol', [])
      const v = s.vehicles.find((a) => a.name === 'Sedan') ?? s.vehicles.find((a) => a.name === 'Pickup')
      window.V = v
      Object.assign(v, { x: P.x, z: P.z, y: P.y, yaw: y, speed: 0, hp: v.hp || 100, driver: P.id })
      Object.assign(P, { vehicle: v.id, x: v.x, z: v.z, yaw: y, pitch: 0 })
      sim.recount?.()
      for (let i = 0; i < 40; i++) go({}, 1)
    }, at.split(',').map(Number))
    await shoot('Standing still')
    const felt = []
    const drive = async (n, c, label, each) => {
      felt.push(...(await run(([n, c, each]) => {
        const f = new Function('i', each ?? ''), out = []
        for (let i = 0; i < n; i++) { f(i); go({ yaw: V.yaw, pitch: 0, ...c }); const r = G.camera.rotation; out.push([+V.speed.toFixed(2), +(r.x * 57.3).toFixed(2), +(r.z * 57.3).toFixed(2), +(G.camera.position.y - V.y).toFixed(3)]) }
        return out
      }, [n, c, each])))
      if (label) await shoot(label)
    }
    await drive(100, { forward: 1 }, '')
    await drive(20, { forward: 1 }, 'Speeding up')
    await drive(9, { brake: true }, 'Braking hard')
    await drive(60, { forward: 1 }, '')
    await drive(40, { forward: 1, right: 1 }, 'Turning right')
    await run(([x, z]) => { const v = V; Object.assign(v, { x, z, yaw: 0, speed: 17, y: sim.ground(x, z, 0) }); for (let i = 0; i < 6; i++) go({ yaw: 0, forward: 1 }); for (let i = 0; i < 5; i++) { const m = sim.spawn({ x: v.x + (i % 3 - 1) * 0.7, y: v.y, z: v.z - 7 - i * 1.6 }, '', 'shambler', true) ?? s.zombies.at(-1); Object.assign(m, { kind: 'shambler', yaw: Math.PI, alert: 1 }) } sim.awake = [...s.zombies] }, at.split(',').map(Number))
    await drive(17, { forward: 1 }, 'Into the infected')
    await drive(14, { forward: 1 }, 'Over the infected')
    // Into the side of a parked bus, by the simulation's own rules.
    await run(([x, z]) => {
      s.zombies = []; sim.awake = []; sim.stale = true
      const bus = s.vehicles.find((a) => a.name === 'City bus')
      Object.assign(bus, { x, z: z - 34, y: sim.ground(x, z - 34, 0), yaw: Math.PI / 2, speed: 0, driver: '' })
      Object.assign(V, { x, z, yaw: 0, speed: 19, hp: 100, y: sim.ground(x, z, 0) })
      sim.recount?.()
      for (let i = 0; i < 200; i++) if (go({ yaw: 0, forward: 1 }).some((e) => e.type === 'crash')) break
    }, at.split(',').map(Number))
    await drive(4, {}, 'Into a bus, 0.07 s')
    await drive(8, {}, 'Into a bus, 0.2 s')
    await drive(14, {}, 'Into a bus, 0.43 s')
    await writeFile(out + '-felt.json', JSON.stringify(felt))
  },
}
const wanted = String(o.scenes ?? Object.keys(scenes).join(',')).split(',')
for (const name of wanted) {
  shots.length = 0
  try { await scenes[name]() } catch (e) { console.log('FAILED', name, e.message.slice(0, 500)) }
  if (!shots.length) continue
  const cw = +(o.cell ?? 800), ch = Math.round((cw * h) / w), columns = +(o.columns ?? 2)
  const q = await b.newPage({ viewport: { width: cw * columns, height: Math.ceil(shots.length / columns) * ch } })
  await q.setContent(`<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(${columns},${cw}px);font:600 22px sans-serif;color:#fff">${shots.map(([t, x]) => `<div style="position:relative;height:${ch}px"><img width=${cw} height=${ch} src="data:image/jpeg;base64,${x}"><b style="position:absolute;left:8px;top:6px;background:#000c;padding:3px 9px">${t}</b></div>`).join('')}</body>`)
  await q.waitForTimeout(200)
  await writeFile(`${out}-${name}.jpg`, await q.screenshot({ type: 'jpeg', quality: 86 }))
  if (o.each) for (const [i, [, x]] of shots.entries()) await writeFile(`${out}-${name}-${i}.jpg`, Buffer.from(x, 'base64'))
  await q.close()
  said(name + ' ' + shots.length)
}
await b.close()
srv.close()
