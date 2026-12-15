// Capture the actual gameplay renderer, including active actors, on a
// deterministic series of short walks. These are staged district excerpts.
import { chromium } from 'playwright'
import { preview } from 'vite'
import { existsSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { roomStyle } from '../src/rooms.ts'
import { City } from '../src/city.ts'
const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
city.addAccess()
const rooms = new Map()
for (const a of city.access)
  if (!rooms.has(roomStyle(a)) || a.name !== 'Lobby') rooms.set(roomStyle(a), a.id)
const mode = process.argv[2] || 'rooms'
const encounter = process.env.ATX_ENCOUNTER === '1'
const root = (encounter ? 'previews/latest/' : 'previews/active/') + mode
const nFrames = Number(process.env.ATX_STEPS || 4)
assert(['rooms', 'streets', 'changes'].includes(mode))
mkdirSync(root, { recursive: true })
const host = '127.0.0.1',
  port = 4289
const server = await preview({ preview: { host, port, strictPort: true } })
const br = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium')
      ? '/usr/bin/chromium'
      : undefined),
  args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
try {
  const page = await br.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text())
  })
  await page.addInitScript(() => {
    const callbacks = new Map()
    let id = 0
    window.requestAnimationFrame = (fn) => {
      callbacks.set(++id, fn)
      return id
    }
    window.cancelAnimationFrame = (i) => callbacks.delete(i)
    window.advance = (t) => {
      const batch = Array.from(callbacks.values())
      callbacks.clear()
      for (const cb of batch) cb(t)
    }
  })
  // Adaptive resolution depends on the load on the capture host. Pin
  // the actual drawing buffer so matched images share the same pixels.
  if (encounter) {
    await page.addInitScript(() =>
      localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false }))
    )
  }
  await page.goto('http://' + host + ':' + port + '/?debug=1&quality=High')
  await page.waitForFunction(() => typeof window.atx !== 'undefined', null, {
    timeout: 180000,
    polling: 300,
  })
  if (encounter)
    await page.evaluate(() => {
      window.original = atx.sim.save()
    })
  const sectors = await page.evaluate(() => atx.sim.state.sectors)
  const scenes =
    mode === 'rooms'
      ? [...rooms].map(([name, room]) => ({ name, room, hour: 10 }))
      : sectors
          .filter((s) => mode === 'streets' || ['s9', 's10', 's11', 's17', 's19', 's20'].includes(s.id))
          .flatMap((s) => [12, 22].map((hour) => ({ name: s.name, sector: s.id, hour })))
  const log = []
  for (const scene of scenes) {
    const id = scene.sector ? scene.sector + '-' + scene.hour : scene.name
    const result = await page.evaluate(
      async ({ scene, nFrames }) => {
        if (window.original) atx.sim.load(window.original)
        const sim = atx.sim,
          p = sim.state.players[atx.local]
        const key = (kind, code) => window.dispatchEvent(new KeyboardEvent(kind, { code }))
        const room = sim.access.find((a) => a.id === scene.room)
        const pos = room ? room.door : sim.state.sectors.find((s) => s.id === scene.sector)
        if (!room) {
          atx.view(pos.x, pos.y + 1.62, pos.z, pos.yaw, 0, scene.hour, 70)
          const status = await atx.skyline()
          if (status.failed || status.wanted !== status.visible) throw Error('Skyline tile unavailable')
          if (window.original) {
            // Match the same staged encounter at each hour. The actor mix is
            // sampled from the existing roster and the road remains unchanged.
            const number = Number(scene.sector.slice(1))
            const offsets = [
              [8.6, -1.1],
              [11.6, 1.35],
              [15, -2.35],
              [17, 1.78],
            ]
            const pool = sim.state.zombies.filter((a) => !a.inside)
            const u = Math.sin(pos.yaw),
              v = Math.cos(pos.yaw)
            for (let j = 0; j < offsets.length; j++) {
              const [d, r] = offsets[j],
                a = pool[(number * 4 + j) % pool.length]
              const point = sim.free(pos.x + u * d + v * r, pos.z - v * d + u * r, 0.5)
              Object.assign(a, point, { yaw: pos.yaw + Math.PI, alert: 3, tx: pos.x, tz: pos.z })
            }
            sim.recount()
          }
        }
        Object.assign(p, {
          x: pos.x,
          y: pos.y,
          z: pos.z,
          inside: '',
          roof: '',
          vehicle: '',
          yaw: pos.yaw || 0,
          pitch: 0,
          vy: 0,
          speed: 0,
        })
        sim.state.hours = scene.hour
        atx.play()
        const start = performance.now()
        if (room) key('keydown', 'KeyE')
        else key('keydown', 'KeyW')
        const frames = []
        for (let i = 0; i < (room ? 2 : nFrames); i++) {
          window.advance(start + (i + 1) * 83.34)
          if (room) key('keyup', 'KeyE')
          const png = document.querySelector('#world').toDataURL('image/png').split(',')[1]
          frames.push({
            png,
            x: p.x,
            z: p.z,
            tick: sim.state.tick,
            hp: p.hp,
            inside: p.inside,
            stats: atx.stats(),
          })
        }
        key('keyup', 'KeyW')
        return frames
      },
      { scene, nFrames }
    )
    if (scene.room) assert.equal(result.at(-1).inside, scene.room, 'Interaction at ' + id)
    let i = 0
    for (const { png, ...frame } of result) {
      const file = id + '-' + i++ + '.png'
      const bytes = Buffer.from(png, 'base64')
      if (encounter) {
        assert.equal(bytes.readUInt32BE(16), 960, 'width ' + file)
        assert.equal(bytes.readUInt32BE(20), 540, 'height ' + file)
      }
      assert.ok(bytes.length > 16000, 'empty image ' + file)
      writeFileSync(root + '/' + file, bytes)
      log.push({ ...scene, file, ...frame })
    }
    assert.deepEqual(errors, [])
    console.log(id, result.length, result.at(-1).stats.calls)
    writeFileSync(root + '/frames.json', JSON.stringify(log, null, 2))
  }
} finally {
  await br.close()
  await server.close()
}
