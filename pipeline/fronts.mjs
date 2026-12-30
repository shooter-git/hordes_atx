// Where a crowd can break out of a shop: the ground floor windows as the game
// draws them, read from the built page and written to src/data/fronts.json.
// Run it again when shop fronts or outlines change (docs/pace.md):
//   node --import tsx pipeline/fronts.mjs <dist> [out] [panes.json]
// The last keeps what the page drew; given in place of <dist> it is read again.
// By building, each front is the middle of a pane at the glass, in decimetres,
// which way it looks in degrees, how wide the pane is and how high its sill, how
// many more like it stand to its left and right, and what lights it: 1 for a
// street lamp beside it, 2 for a shop's own lamps. Fronts of one wall are at least
// seven metres apart. Garages, lobbies with a door of their own and the places
// made by hand without a shop have none.
import { createServer } from 'node:http'
import { readFile, writeFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
import { lampSites } from '../src/lampSites.ts'
import { mendGround } from '../src/shoalSpans.ts'
import { createSim } from '../src/sim.ts'
import { beside as dig } from '../src/siteCrowd.ts'
import { bowl } from '../src/stadiumPlan.ts'
import { lampStreets } from '../src/streetWidths.ts'
import { beside as tracks } from '../src/unionCrowd.ts'
import { inletId } from '../src/waterlooPlan.ts'
import { joinZilker, unpackZilker } from '../src/zilker.ts'
const [dist, out = 'src/data/fronts.json', keep] = process.argv.slice(2)

async function drawn() {
  const { chromium } = await import('playwright')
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
  const p = await b.newPage({ viewport: { width: 320, height: 200 } })
  p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300)))
  await p.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false })))
  await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=High`, { waitUntil: 'domcontentloaded', timeout: 120000 })
  await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 200000 })
  const cells = await p.evaluate(async () => {
    await atx.game.ready
    return [...atx.game.city.cells.values()].filter((c) => c.buildings.length).map((c) => [c.x, c.z])
  })
  const found = new Map()
  for (const at of cells) {
    const some = await p.evaluate(([x, z]) => {
      atx.view(x, atx.sim.ground(x, z) + 30, z, 0, -0.5, 12)
      const some = []
      for (const c of atx.game.city.cells.values()) for (const g of [c.group, c.details]) {
        const l = g?.userData.glass?.list
        if (!l || g.userData.read) continue
        g.userData.read = true
        // As src/panes.ts notes them: a corner, along, up, the marks and the kind.
        for (let j = 0; j < l.length; j += 14) {
          const k = l.slice(j, j + 14), wide = Math.hypot(k[3], k[4], k[5]), tall = Math.hypot(k[6], k[7], k[8])
          if (Math.abs(k[4]) > 0.02 * wide || k[7] < 0.98 * tall || wide < 0.8) continue
          // Nothing above the ground floor.
          if (k[1] - atx.sim.ground(k[0] + k[3] / 2, k[2] + k[5] / 2) > 3) continue
          const shop = k[13] === 1, many = shop ? (wide > 3.2 ? Math.min(9, Math.max(2, Math.round((wide + 0.572) / 1.7))) : 1) : Math.max(1, Math.round(k[11] - k[9]))
          for (let i = 0; i < many; i++) {
            const t = (i + 0.5) / many
            some.push([k[0] + k[3] * t, k[2] + k[5] * t, k[3] / wide, k[5] / wide, wide / many, k[1], tall, shop && Math.floor((k[9] + 512) / 4) < 8 ? 1 : 0])
          }
        }
      }
      return some
    }, at)
    for (const a of some) found.set(a[0].toFixed(1) + ' ' + a[1].toFixed(1) + ' ' + a[5].toFixed(0), a.map((n) => +n.toFixed(3)))
  }
  await b.close()
  srv.close()
  return [...found.values()]
}

const world = joinZilker(mendGround(JSON.parse(await readFile('public/data/world.json', 'utf8'))), await unpackZilker(new Uint8Array(await readFile('public/data/zilker.bin')).buffer)),
  sim = await createSim(world, ['p']),
  panes = dist.endsWith('.json') ? JSON.parse(await readFile(dist, 'utf8')) : await drawn()
if (keep) await writeFile(keep, JSON.stringify(panes))
const all = []
for (const [x, z, ux, uz, w, y, tall, lit] of panes) {
  if (w < 1 || w > 4.2) continue
  // Out of the wall is the side with room for somebody.
  const n = [1, -1].map((s) => ({ x: -uz * s, z: ux * s })).find((n) => !sim.blocked(x + n.x, z + n.z, 0.3) && sim.blocked(x - n.x, z - n.z, 0.05))
  if (!n) continue
  const sill = y - sim.ground(x + n.x, z + n.z)
  // Low enough to hang out of, and high enough to stand in.
  if (sill > -0.15 && sill < 1.35 && sill + tall > 2) all.push({ x, z, w, n, sill, lit })
}
const lots = new Map(), lot = (x, z) => Math.floor(x / 8) + ' ' + Math.floor(z / 8)
for (const a of all) lots.set(lot(a.x, a.z), [...(lots.get(lot(a.x, a.z)) ?? []), a])
// The next pane that way, in the same sheet of glass or the one beside it.
const next = (a, s) => {
  const x = a.x - a.n.z * a.w * s, z = a.z + a.n.x * a.w * s
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const o of lots.get(lot(x + i * 8, z + j * 8)) ?? [])
    if (o !== a && Math.hypot(o.x - x, o.z - z) < 0.45 && o.n.x * a.n.x + o.n.z * a.n.z > 0.99 && Math.abs(o.sill - a.sill) < 0.4 && Math.abs(o.w - a.w) < 0.45) return o
}
const run = (a, s) => { let n = 0; for (let o = next(a, s); o && n < 4; o = next(o, s)) n++; return n }
for (const a of all) Object.assign(a, { left: run(a, -1), right: run(a, 1) })

const lit = lampStreets(world), lamps = []
for (const road of lit.roads)
  for (let i = 1; i < road.p.length; i++) {
    const [x, z] = road.p[i - 1], [X, Z] = road.p[i], l = Math.hypot(X - x, Z - z)
    // Where its light falls, as src/pools.ts has it.
    if (l) lampSites(lit, road, i, (a, b, side, reach) => lamps.push([x + ((X - x) * a + (Z - z) * (b - reach * side)) / l, z + ((Z - z) * a - (X - x) * (b - reach * side)) / l]))
  }
const none = new Set([bowl, inletId, dig, tracks, ...sim.parking.active.map((a) => a.id), ...sim.access.map((a) => a.id)])
const inside = (x, z, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > z !== p[j][1] > z && x < ((p[j][0] - p[i][0]) * (z - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c }
const fronts = {}, taken = new Map(), why = {}
const no = (s) => void (why[s] = (why[s] ?? 0) + 1)
// The middle of the widest first.
for (const a of all.sort((a, b) => Math.min(b.left, b.right) - Math.min(a.left, a.right) || b.left + b.right - a.left - a.right || b.w - a.w)) {
  if (a.w * (1 + a.left + a.right) < 1.4) { no('narrow'); continue }
  const k = lot(a.x, a.z), [i, j] = k.split(' ').map(Number)
  if ([-1, 0, 1].some((u) => [-1, 0, 1].some((v) => taken.get(i + u + ' ' + (j + v))?.some((o) => Math.hypot(o.x - a.x, o.z - a.z) < 7)))) { no('beside another'); continue }
  const at = { x: a.x + a.n.x * 1.4, z: a.z + a.n.z * 1.4 }
  if (sim.blocked(at.x, at.z, 0.6) || sim.wet(at.x, at.z)) { no('no room before it'); continue }
  const x = a.x - a.n.x * 1.2, z = a.z - a.n.z * 1.2, home = world.buildings.find((b) => inside(x, z, b.p))
  if (!home) { no('no house'); continue }
  if (home.landmark || home.h < 4 || none.has(home.id)) { no('made by hand'); continue }
  taken.set(k, [...(taken.get(k) ?? []), a])
  ;(fronts[home.id] ??= []).push([Math.round(a.x * 10), Math.round(a.z * 10), Math.round((Math.atan2(a.n.x, -a.n.z) * 180) / Math.PI), Math.round(a.w * 10), Math.round(a.sill * 10), a.left, a.right, (a.lit ? 2 : 0) + (lamps.some((l) => Math.hypot(l[0] - at.x, l[1] - at.z) < 8) ? 1 : 0)])
}
const ids = Object.keys(fronts).sort()
await writeFile(out, '{\n' + ids.map((id) => ` ${JSON.stringify(id)}:${JSON.stringify(fronts[id])}`).join(',\n') + '\n}\n')
console.log(panes.length, 'panes,', all.length, 'to hang out of,', ids.length, 'buildings with', ids.reduce((n, id) => n + fronts[id].length, 0), 'fronts; left out', JSON.stringify(why))
