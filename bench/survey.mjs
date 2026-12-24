// The whole map from places that never move, so a change to the city can be
// judged against the city before it:
//   node bench/survey.mjs <dist> <output directory> [High|Medium|Low] [view...]
// The edge of play is cut into squares of 300 m, lettered from the west and
// numbered from the north. Each square has a view straight down, one from the
// air looking north, and one along its longest street each way at eye height.
//   down air ahead back   only these kinds
//   E7 E7-air             only these squares or views
//   --time                frame times too: run it alone on the machine
//   --hour=10 --size=1280x720
//   --at=name:x,z,yaw,up,pitch,fov  one more place, in metres and degrees, alone
//                         (yaw 0 looks north and grows to the west; fov is the picture's height)
// Writes <view>.jpg and views.json with the draw calls, triangles and times.
// ATX_GPU=1 draws on a real graphics card.
import { chromium } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'

const side = 300,
  west = -3150,
  north = -1650
// Where to stand, from the map itself.
export function survey(roads, boundary) {
  const inside = (x, z, ring) => {
    let hit = false
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, az] = ring[i],
        [bx, bz] = ring[j]
      if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) hit = !hit
    }
    return hit
  }
  const plays = (x, z) => inside(x, z, boundary),
    views = []
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 16; j++) {
      const cx = west + (i + 0.5) * side,
        cz = north + (j + 0.5) * side,
        name = String.fromCharCode(65 + i) + (j + 1)
      // A square counts when a fair part of it can be walked.
      let part = 0
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) part += +plays(cx + a * 60, cz + b * 60)
      if (part < 3) continue
      views.push({
        name: name + '-down',
        x: cx,
        z: cz,
        up: 640,
        yaw: 0,
        pitch: -Math.PI / 2 + 0.0001,
        fov: 26.4,
        square: true,
      })
      views.push({ name: name + '-air', x: cx, z: cz + 230, up: 150, yaw: 0, pitch: -0.52, fov: 62 })
      let best
      for (const road of roads) {
        if (road.foot || road.bridge) continue
        for (let k = 1; k < road.p.length; k++) {
          const [ax, az] = road.p[k - 1],
            [bx, bz] = road.p[k],
            x = (ax + bx) / 2,
            z = (az + bz) / 2,
            long = Math.hypot(bx - ax, bz - az)
          if (Math.abs(x - cx) > side / 2 || Math.abs(z - cz) > side / 2 || !plays(x, z)) continue
          if (!best || long > best.long)
            best = { x, z, long, yaw: Math.atan2(bx - ax, az - bz), street: road.name }
        }
      }
      if (best)
        for (const [kind, turn] of [
          ['ahead', 0],
          ['back', Math.PI],
        ])
          views.push({
            name: `${name}-${kind}`,
            x: best.x,
            z: best.z,
            up: 1.7,
            yaw: best.yaw + turn,
            pitch: 0.05,
            fov: 65,
            street: best.street,
          })
    }
  return views
}

async function run() {
  const flags = process.argv.slice(2).filter((a) => a.startsWith('--')),
    [dist, out, quality = 'High', ...wanted] = process.argv.slice(2).filter((a) => !a.startsWith('--')),
    flag = (name, or) => flags.find((f) => f.startsWith(`--${name}`))?.split('=')[1] ?? or
  const timed = flags.includes('--time'),
    hour = Number(flag('hour', 10)),
    [width, height] = flag('size', '1280x720').split('x').map(Number)
  await mkdir(out, { recursive: true })
  const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.wasm': 'application/wasm',
    '.png': 'image/png',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
  }
  const server = createServer(async (q, r) => {
    try {
      const path = new URL(q.url, 'http://x').pathname,
        file = join(dist, path === '/' ? 'index.html' : decodeURIComponent(path)),
        data = await readFile(file)
      r.setHeader('content-type', types[extname(file)] || 'application/octet-stream')
      r.end(data)
    } catch {
      r.statusCode = 404
      r.end()
    }
  }).listen(0, '127.0.0.1')
  await new Promise((r) => server.once('listening', r))
  const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
    args: process.env.ATX_GPU
      ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist']
      : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
  })
  const page = await browser.newPage({ viewport: { width, height } })
  page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
  await page.addInitScript(() =>
    localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  )
  await page.goto(`http://127.0.0.1:${server.address().port}/?debug=1&quality=${quality}`, {
    waitUntil: 'domcontentloaded',
    timeout: 120000,
  })
  await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
  await page.evaluate(async () => {
    atx.play()
    await atx.game.ready
  })
  const { edge, streets } = await page.evaluate(() => ({
      edge: atx.sim.boundary,
      streets: (atx.sim.world ?? atx.game.city).roads.map(({ p, name, bridge, foot }) => ({
        p,
        name,
        bridge,
        foot,
      })),
    })),
    kinds = ['down', 'air', 'ahead', 'back']
  const only = wanted.filter((w) => kinds.includes(w)),
    places = wanted.filter((w) => !kinds.includes(w))
  const own = flags
    .filter((f) => f.startsWith('--at='))
    .map((f) => {
      const [name, at] = f.slice(5).split(':'),
        [x, z, yaw = 0, up = 1.7, pitch = 0, fov = 65] = at.split(',').map(Number)
      return { name, x, z, up, yaw: (yaw * Math.PI) / 180, pitch: (pitch * Math.PI) / 180, fov }
    })
  const fixed = own.length && !wanted.length ? [] : survey(streets, edge)
  const views = fixed.filter((v) => {
    const [square, kind] = v.name.split('-')
    return (
      (!only.length || only.includes(kind)) &&
      (!places.length || places.includes(square) || places.includes(v.name))
    )
  })
  views.push(...own)
  const rows = []
  for (const v of views) {
    const row = await page.evaluate(
      async ({ v, hour, timed }) => {
        const y = atx.sim.ground(v.x, v.z) + v.up,
          draw = () => atx.view(v.x, y, v.z, v.yaw, v.pitch, hour, v.fov, true)
        // What streams in near a new place needs a few frames to stand there.
        for (let i = 0; i < 3; i++) {
          draw()
          await atx.skyline().catch(() => {})
        }
        const ms = [],
          gl = atx.game.renderer.getContext(),
          pixel = new Uint8Array(4)
        for (let i = 0; timed && i < 24; i++) {
          const from = performance.now()
          atx.game.render()
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
          ms.push(performance.now() - from)
        }
        ms.sort((a, b) => a - b)
        const { calls, triangles } = atx.stats()
        return {
          calls,
          triangles,
          ...(timed ? { ms: +ms[12].toFixed(2), slow: +ms[21].toFixed(2) } : {}),
        }
      },
      { v, hour, timed }
    )
    rows.push({ ...v, ...row })
    if (!timed)
      await page.screenshot({
        path: join(out, v.name + '.jpg'),
        type: 'jpeg',
        quality: 88,
        ...(v.square ? { clip: { x: (width - height) / 2, y: 0, width: height, height } } : {}),
      })
  }
  await writeFile(join(out, 'views.json'), JSON.stringify(rows, null, 1))
  const middle = (key) => rows.map((r) => r[key]).sort((a, b) => a - b)[rows.length >> 1]
  console.log(
    JSON.stringify({
      quality,
      views: rows.length,
      calls: middle('calls'),
      triangles: middle('triangles'),
      ...(timed ? { ms: middle('ms'), slow: middle('slow') } : {}),
    })
  )
  await browser.close()
  server.close()
}
if (process.argv[2]) await run()
