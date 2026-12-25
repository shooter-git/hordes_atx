// Whether the plain entrances really hang on the walls of the built game:
//   node bench/entrances.mjs <dist> <output directory> [part/parts] [building,...]
// For each, level rays beside the doors find the wall as drawn. Prints how far
// behind the doors it is on either side and what stands in the way, and keeps a
// picture. Move the spots in src/data/entrances.json where a front was redrawn.
// ATX_GPU=1 draws on a real graphics card instead of the software renderer.
import { chromium } from 'playwright'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { preview } from 'vite'

const [dist, out, part = '0/1', only] = process.argv.slice(2)
const [turn, turns] = part.split('/').map(Number)
await mkdir(out, { recursive: true })
const server = await preview({ build: { outDir: dist }, preview: { host: '127.0.0.1', port: 4700 + turn } })
const browser = await chromium.launch({
  executablePath:
    process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH ||
    (!existsSync(chromium.executablePath()) && existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: process.env.ATX_GPU
    ? ['--use-angle=vulkan', '--ignore-gpu-blocklist']
    : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1000, height: 600 } })
page.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
await page.addInitScript(() => {
  localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false }))
  const raf = window.requestAnimationFrame.bind(window)
  window.requestAnimationFrame = (f) => (window.held ? 1 : raf(f))
})
await page.goto(server.resolvedUrls.local[0] + '?debug=1&quality=High')
await page.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 180000 })
await page.addStyleTag({ content: 'body>*:not(#world):not(#game):not(canvas){visibility:hidden} #hud{visibility:hidden}' })
const ids = await page.evaluate(async () => {
  atx.play()
  await atx.game.ready
  const { sim, game } = atx,
    p = sim.state.players[atx.local]
  window.draw = (n) => {
    for (let i = 0; i < n; i++) game.draw(sim, p, 1 / 60, [])
  }
  draw(1)
  await new Promise((r) => setTimeout(r, 4000))
  window.held = true
  sim.state.hours = 10
  game.hands.scale.setScalar(0.0001)
  return sim.access.filter((a) => a.front).map((a) => a.id)
})

/** Stand a few metres off, at a slant, where nothing is in the way. */
const visit = (id) =>
  page.evaluate((id) => {
    const { sim } = atx,
      d = sim.access.find((a) => a.id === id).front,
      p = sim.state.players[atx.local]
    const spots = [0.75, -0.75, 0.45, -0.45, 1, -1, 0].flatMap((t) =>
      [7, 5.5, 4].map((r) => ({ x: d.x + Math.sin(d.yaw + t) * r, z: d.z + Math.cos(d.yaw + t) * r }))
    )
    const { x, z } = spots.find((q) => !sim.blocked(q.x, q.z, 0.8)) ?? spots[0]
    Object.assign(p, { x, z, y: sim.ground(x, z, d.y), yaw: Math.atan2(d.x - x, z - d.z), pitch: 0.02, vehicle: '', inside: '', roof: '' })
    sim.state.zombies = []
    sim.state.vehicles = []
    sim.awake = []
    draw(40)
  }, id)

/** Depths of the first surface along rays into the wall, by the doors' own axes. */
const measure = (id) =>
  page.evaluate((id) => {
    draw(20)
    const d = atx.sim.access.find((a) => a.id === id).front,
      sin = Math.sin(d.yaw),
      cos = Math.cos(d.yaw),
      triangles = []
    const add = (mesh, m) => {
      const { index, attributes, drawRange } = mesh.geometry,
        pos = attributes.position
      const at = (i) => {
        const [x, y, z] = [pos.getX(i), pos.getY(i), pos.getZ(i)],
          a = m[0] * x + m[4] * y + m[8] * z + m[12] - d.x,
          b = m[2] * x + m[6] * y + m[10] * z + m[14] - d.z
        return [a * cos - b * sin, m[1] * x + m[5] * y + m[9] * z + m[13] - d.y, a * sin + b * cos]
      }
      const end = Math.min((index ?? pos).count, drawRange.start + drawRange.count)
      for (let t = drawRange.start; t + 2 < end; t += 3) {
        const q = [0, 1, 2].map((k) => at(index ? index.getX(t + k) : t + k))
        const beyond = (k, low, high) => q.every((v) => v[k] < low) || q.every((v) => v[k] > high)
        if (!beyond(0, -2, 2) && !beyond(1, 0.3, 3) && !beyond(2, -5, 5)) triangles.push(q)
      }
    }
    atx.game.scene.traverseVisible((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.isBatchedMesh || !o.geometry?.attributes.position) return
      const m = o.matrixWorld.elements
      if (o.isInstancedMesh) {
        for (let i = 0; i < o.count; i++) {
          const w = o.matrixWorld.clone().multiply({ elements: o.instanceMatrix.array.subarray(i * 16, i * 16 + 16) })
          if (Math.hypot(w.elements[12] - d.x, w.elements[14] - d.z) < 25) add(o, w.elements)
        }
        return
      }
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere()
      const s = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld)
      if (Math.hypot(s.center.x - d.x, s.center.z - d.z) < s.radius + 8) add(o, m)
    })
    const hits = (u, y) =>
      triangles.flatMap(([a, b, c]) => {
        const side = (p, q) => (u - q[0]) * (p[1] - q[1]) - (p[0] - q[0]) * (y - q[1]),
          k = [side(b, c), side(c, a), side(a, b)],
          sum = k[0] + k[1] + k[2]
        if (Math.abs(sum) < 1e-9 || (k.some((v) => v < 0) && k.some((v) => v > 0))) return []
        return (k[0] * a[2] + k[1] * b[2] + k[2] * c[2]) / sum
      })
    const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1]
    const wall = [-1, 1].map((s) => middle([0.6, 1.2, 1.8, 2.4].flatMap((y) => [1.42, 1.55].map((u) => Math.max(-9, ...hits(s * u, y).filter((n) => n < 0.6))))))
    // Clear of the doors' own pulls and closers.
    const inWay = [-0.8, -0.4, 0, 0.4, 0.8].flatMap((u) => [0.8, 1.4, 2].flatMap((y) => hits(u, y).filter((n) => n > 0.25 && n < 2.2)))
    return { behind: wall.map((n) => +n.toFixed(2)), inWay: inWay.length }
  }, id)

let loose = 0
for (const id of ids.filter((id, i) => i % turns === turn && (!only || only.split(',').includes(id)))) {
  await visit(id)
  await page.waitForTimeout(700)
  const r = await measure(id),
    held = r.behind.some((n) => n > -0.42) && !r.inWay
  if (!held) loose++
  console.log(held ? 'on the wall' : 'LOOSE      ', id, JSON.stringify(r))
  await page.locator('#world').screenshot({ path: `${out}/${id}.jpg`, type: 'jpeg', quality: 84 })
}
console.log(loose ? loose + ' to look at' : 'every one hangs on its wall')
await browser.close()
await server.close()
