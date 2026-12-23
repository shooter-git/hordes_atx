// Pictures of Zilker Park in the built game, to judge it by and to compare:
//   node bench/zilker.mjs <dist> <output directory> <Low|Medium|High|Ultra> [view...]
// ATX_GPU=1 draws on the graphics card. ATX_HOUR=20 sees every view at that hour. ATX_PHONE=1 is a phone's screen and touch.
import { chromium, devices } from 'playwright'
import { createServer } from 'node:http'
import { mkdir, readFile } from 'node:fs/promises'
import { extname, join } from 'node:path'
const [dist, out, quality = 'High', ...wanted] = process.argv.slice(2)
await mkdir(out, { recursive: true })
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' }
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
const E = Math.PI / 2
// name: x, eye above the ground or water, z, yaw (east is a quarter turn), pitch, hour, field of view
export const views = {
  'strips-air': [-1380, 14, 1150, -0.35, -0.45, 10, 62],
  'strips-far': [-1330, 60, 1230, -0.4, -0.35, 10, 62],
  'strips-lamar': [-1610, 3, 965, 0.75, 0, 10, 62],
  'strips-lamar-east': [-1535, 3, 965, -0.75, 0, 10, 62],
  'strips-first': [-815, 3, 1250, E - 0.25, 0, 10, 62],
  'lawn-day': [-2860, 1.7, 850, E + 0.04, 0.03, 10.5, 60],
  'lawn-dusk': [-2860, 1.7, 850, E + 0.04, 0.03, 17.6, 60],
  'lawn-night': [-2860, 1.7, 850, E + 0.04, 0.03, 20, 60],
  'skyline-day': [-2870, 1.7, 780, E + 0.03, 0.04, 14, 26],
  'skyline-dusk': [-2870, 1.7, 780, E + 0.03, 0.04, 17.75, 26],
  'skyline-night': [-2870, 1.7, 780, E + 0.03, 0.04, 21, 26],
  balloon: [-2843, 1.7, 806, E + 0.02, 0.02, 9, 55],
  rock: [-2672, 1.7, 812, -0.75, 0.02, 11, 62],
  'rock-top': [-2712, 5, 771, E - 0.3, -0.12, 15.5, 62],
  tower: [-2935, 1.7, 868, -E - 0.85, 0.32, 13, 62],
  'tower-dusk': [-2890, 1.7, 880, -E - 0.38, 0.23, 17.9, 62],
  'tower-night': [-2890, 1.7, 880, -E - 0.38, 0.23, 20, 62],
  'tower-inside': [-2997, 1.7, 929, 0.4, 1.1, 20, 80],
  'tower-far': [-2330, 1.7, 800, -E + 0.2, 0.05, 19.5, 40],
  neff: [-2090, 1.7, 826, E - 0.1, 0.01, 9.5, 65],
  'neff-water': [-1990, 1.2, 830, -E + 0.02, 0.03, 15, 62],
  creek: [-2150, 1.2, 905, -E - 0.5, 0.05, 11, 65],
  'creek-bridge': [-2375, 1.2, 1030, -E - 0.55, 0.08, 11.5, 70],
  'barton-road': [-2230, 1.7, 1233, -0.86, 0, 9.5, 65],
  'barton-road-night': [-2230, 1.7, 1233, -0.86, 0, 20, 65],
  shops: [-2075, 1.7, 1330, -0.2, 0.02, 10, 65],
  'shops-air': [-2080, 45, 1420, -0.3, -0.35, 11, 65],
  'barton-road-west': [-2560, 1.7, 1010, -1.2, 0.02, 14, 65],
  'bridge-top': [-2400, 1.7, 1100, -0.95, 0, 16, 65],
  'seam-road': [-1790, 1.7, 1478, -0.95, 0, 11, 65],
  'seam-shore': [-1640, 1.7, 975, -1.4, 0, 11, 65],
  'seam-air': [-1560, 60, 1250, -E, -0.32, 12, 65],
  'air-east': [-1900, 150, 1250, -E + 0.35, -0.32, 11, 65],
  'air-west': [-3420, 130, 1000, E - 0.1, -0.2, 16.4, 60],
  'air-dusk': [-3420, 130, 1000, E - 0.1, -0.12, 17.7, 60],
  'air-down': [-2650, 700, 820, 0, -1.45, 12, 70],
  'air-bridge': [-2360, 22, 1140, -0.95, -0.25, 10, 65],
  // The water's edge up close, in the park and then along the first map's shore.
  'bank-creek': [-2378.3, 1.7, 1027.9, -2.09, -0.3, 11, 65],
  'bank-creek-water': [-2379.9, 1.2, 1039.4, -0.10, -0.03, 11, 65],
  'bank-mouth': [-2258.8, 1.7, 944.3, -2.27, -0.3, 11, 65],
  'bank-mouth-water': [-2258.4, 1.2, 955.9, -0.28, -0.03, 11, 65],
  'bank-point': [-2038.1, 1.7, 881.9, 0.95, -0.3, 11, 65],
  'bank-point-water': [-2037.6, 1.2, 870.3, 2.94, -0.03, 11, 65],
  'bank-east': [-1813.0, 1.7, 969.8, 2.09, -0.3, 11, 65],
  'bank-east-water': [-1802.2, 1.2, 965.3, 4.08, -0.03, 11, 65],
  'bank-lawn': [-2575.2, 1.7, 585.9, 1.84, -0.3, 11, 65],
  'bank-lawn-water': [-2565.9, 1.2, 578.9, 3.83, -0.03, 11, 65],
  'shore-lamar': [-1393.5, 1.7, 1168.7, 1.11, -0.3, 11, 65],
  'shore-lamar-water': [-1391.2, 1.2, 1157.2, 3.10, -0.03, 11, 65],
  'shore-garden': [-872.9, 1.7, 1166.9, -1.22, -0.3, 11, 65],
  'shore-garden-water': [-882.8, 1.2, 1173.1, 0.77, -0.03, 11, 65],
  'shore-first': [-292.0, 1.7, 1497.8, -0.79, -0.3, 11, 65],
  'shore-first-water': [-303.5, 1.2, 1499.3, 1.20, -0.03, 11, 65],
  'shore-rainey': [88.7, 1.7, 2307.3, -0.42, -0.3, 11, 65],
  'shore-rainey-water': [77.4, 1.2, 2304.5, 1.57, -0.03, 11, 65],
  'shore-lake': [-1515.3, 1.7, 944.9, -1.33, -0.3, 11, 65],
  'shore-lake-water': [-1524.4, 1.2, 952.2, 0.66, -0.03, 11, 65],
  // Lots, verges and walks between the streets, from a balloon and from the street,
  // round the whole edge of the map.
  'lot-lamar': [-1800, 35, 1420, 2.6, -0.75, 10, 70],
  'lot-lamar-street': [-1800, 1.7, 1420, 2.6, -0.12, 10, 65],
  'lot-springs': [-1855, 35, 1725, 1.2, -0.75, 10, 70],
  'lot-springs-street': [-1855, 1.7, 1725, 1.2, -0.12, 10, 65],
  'lot-triangle': [-1735, 35, 1440, -0.4, -0.75, 10, 70],
  'lot-triangle-street': [-1735, 1.7, 1440, -0.4, -0.12, 10, 65],
  'lot-riverside': [-1560, 35, 1290, 1.9, -0.75, 10, 70],
  'lot-riverside-street': [-1560, 1.7, 1290, 1.9, -0.12, 10, 65],
  'lot-dougherty': [-1560, 35, 1500, -2.0, -0.75, 10, 70],
  'lot-dougherty-street': [-1560, 1.7, 1500, -2.0, -0.12, 10, 65],
  'lot-barton': [-1300, 35, 1665, 0, -0.75, 10, 70],
  'lot-barton-street': [-1300, 1.7, 1665, 0, -0.12, 10, 65],
  'lot-first': [-1050, 35, 1615, 0, -0.75, 10, 70],
  'lot-first-street': [-1050, 1.7, 1615, 0, -0.12, 10, 65],
  'lot-soco': [-680, 35, 2020, 0.5, -0.75, 10, 70],
  'lot-soco-street': [-680, 1.7, 2020, 0.5, -0.12, 10, 65],
  'lot-south': [-975, 35, 2555, 0, -0.75, 10, 70],
  'lot-south-street': [-975, 1.7, 2555, 0, -0.12, 10, 65],
  'lot-west': [-1150, 35, 360, 0, -0.75, 10, 70],
  'lot-west-street': [-1150, 1.7, 360, 0, -0.12, 10, 65],
  'lot-westcampus': [-1130, 35, -620, 1.4, -0.75, 10, 70],
  'lot-westcampus-street': [-1130, 1.7, -620, 1.4, -0.12, 10, 65],
  'lot-north': [-800, 35, -1300, 2.5, -0.75, 10, 70],
  'lot-north-street': [-800, 1.7, -1300, 2.5, -0.12, 10, 65],
  'lot-northeast': [1020, 35, -840, 0, -0.75, 10, 70],
  'lot-northeast-street': [1020, 1.7, -840, 0, -0.12, 10, 65],
  'lot-east': [760, 35, 420, -1.7, -0.75, 10, 70],
  'lot-east-street': [760, 1.7, 420, -1.7, -0.12, 10, 65],
  'lot-southeast': [390, 35, 2535, 0, -0.75, 10, 70],
  'lot-southeast-street': [390, 1.7, 2535, 0, -0.12, 10, 65],
  // Where a street, a trail or a walk goes on from the first map into the park: from
  // above, and along it from a standing eye 14 m short of the join.
  'join-toomey': [-1740, 42, 1288, -1.07, -1.5, 11, 65],
  'join-toomey-street': [-1728, 1.7, 1295, -1.07, -0.12, 11, 65],
  'join-butler': [-1771, 42, 1376, -1.1, -1.5, 11, 65],
  'join-butler-street': [-1759, 1.7, 1382, -1.1, -0.12, 11, 65],
  'join-josephine': [-1790, 42, 1412, 2.65, -1.5, 11, 65],
  'join-josephine-street': [-1797, 1.7, 1400, 2.65, -0.12, 11, 65],
  'join-springs': [-1822, 42, 1516, -1.15, -1.5, 11, 65],
  'join-springs-street': [-1809, 1.7, 1522, -1.15, -0.12, 11, 65],
  'join-lamar': [-1829, 42, 1720, 2.95, -1.5, 11, 65],
  'join-lamar-street': [-1832, 1.7, 1706, 2.95, -0.12, 11, 65],
  'join-hillmont': [-1910, 42, 1655, -2.2, -1.5, 11, 65],
  'join-hillmont-street': [-1899, 1.7, 1647, -2.2, -0.12, 11, 65],
  'join-trail': [-1661, 42, 1062, -1.1, -1.5, 11, 65],
  'join-trail-street': [-1649, 1.7, 1068, -1.1, -0.12, 11, 65],
  'join-walk': [-1681, 42, 1122, -1.1, -1.5, 11, 65],
  'join-walk-street': [-1669, 1.7, 1128, -1.1, -0.12, 11, 65],
  'join-lamar-air': [-1800, 45, 1610, 3.3, -0.42, 11, 65],
  'join-lamar-south': [-1822, 14, 1690, 3.35, -0.2, 11, 65],
  'join-homes-air': [-1890, 70, 1530, 3.6, -0.5, 11, 65],
  'join-stubs-air': [-1700, 60, 1400, -1.75, -0.6, 11, 65],
  // The far ends of other streets, beyond the edge of play.
  'end-lamar-north': [-1145, 40, -1659, 0.1, -0.45, 11, 65],
  'end-first': [-1058, 40, 1934, 3.3, -0.45, 11, 65],
  'end-congress': [-1042, 40, 3121, 3.4, -0.45, 11, 65],
  'end-seventh': [717, 40, 991, 1.3, -0.45, 11, 65],
  'end-chavez': [-1671, 40, 816, -1.0, -0.45, 11, 65],
  'end-fifteenth': [-1153, 40, -588, -1.4, -0.45, 11, 65],
  'end-dawson': [-1550, 40, 1767, 3.4, -0.45, 11, 65],
  mopac: [-2900, 1.7, 260, -0.55, 0.03, 15, 65],
  'lake-west': [-2560, 1.2, 420, -0.95, 0.03, 10, 65],
  'from-downtown': [-1180, 12, 1100, -E, 0, 10, 40],
}
const phone = process.env.ATX_PHONE
const b = await chromium.launch({
  executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined,
  args: process.env.ATX_GPU ? ['--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist'] : ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'],
})
const context = await b.newContext(phone ? { ...devices['iPhone 14 landscape'], defaultBrowserType: undefined } : { viewport: { width: 1600, height: 900 } })
const p = await context.newPage()
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)))
p.on('console', (m) => {
  if (m.type() === 'error' || /shader|program/i.test(m.text())) console.log('CON', m.text().slice(0, 1500))
})
await p.addInitScript(() => localStorage.setItem('atx-prefs', JSON.stringify({ adaptive: false, volume: false })))
await p.goto(`http://127.0.0.1:${srv.address().port}/?debug=1&quality=${quality}`, { waitUntil: 'domcontentloaded', timeout: 120000 })
await p.waitForFunction(() => window.atx?.sim, null, { polling: 250, timeout: 240000 })
await p.addStyleTag({ content: 'body>*:not(#world):not(#game):not(canvas){visibility:hidden}' })
await p.evaluate(async () => {
  await atx.game.ready
})
for (const [name, v] of Object.entries(views)) {
  if (wanted.length && !wanted.some((w) => name.startsWith(w))) continue
  if (process.env.ATX_HOUR) v[5] = +process.env.ATX_HOUR
  const r = await p.evaluate(async ([x, up, z, yaw, pitch, hour, fov]) => {
    const y = Math.max(0.06, atx.sim.ground(x, z)) + up
    const t = performance.now()
    atx.view(x, y, z, yaw, pitch, hour, fov)
    const built = Math.round(performance.now() - t)
    await atx.skyline().catch(() => {})
    atx.view(x, y, z, yaw, pitch, hour, fov)
    return { y: +y.toFixed(1), built, ...atx.stats() }
  }, v)
  await p.locator('#world').screenshot({ path: `${out}/${name}.png` })
  console.log(name, JSON.stringify(r))
}
await b.close()
srv.close()
