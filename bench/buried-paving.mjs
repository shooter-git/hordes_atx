import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const out = resolve('.cache/buried')
mkdirSync(dirname(out), { recursive: true })
const file = out + '.city.mjs'
await build({
  stdin: {
    contents:
      "export { Downtown } from './src/downtown'; export { inBed } from './src/creekBeds'; export { createSim } from './src/sim';" +
      "export { joinZilker, unpackZilker } from './src/zilker'",
    resolveDir: '.',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  packages: 'bundle',
  external: ['@dimforge/rapier3d-compat'],
  define: { 'import.meta.env.BASE_URL': "'/'" },
  outfile: file,
  logLevel: 'error',
})
const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
Object.assign(globalThis, {
  matchMedia: () => ({ matches: false }),
  document: {
    baseURI: 'file:///',
    fonts: { load: () => new Promise(() => {}) },
    createElement: () => ({ getContext: () => context }),
    createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
  },
  fetch: () => new Promise(() => {}),
})
const { Downtown, createSim, inBed, joinZilker, unpackZilker } = await import(pathToFileURL(file).href)
await (await import('@dimforge/rapier3d-compat')).init()
const park = readFileSync('public/data/zilker.bin')
const world = joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  await unpackZilker(park.buffer.slice(park.byteOffset, park.byteOffset + park.length))
)
const sim = await createSim(world, ['p1'], 'runner', { start: 'plaza' })
const city = new Downtown(sim)


// Paving that ends up under the drawn land, where the creeks' beds are dug.
//   node bench/buried-paving.mjs [--no-paths]
if (process.argv.includes('--no-paths')) city.road = () => {}
const land = new Map()
for (const m of city.land.children) {
  const p = m.geometry.attributes.position, index = m.userData.fine
  for (let i = 0; i < index.count; i += 3) {
    const t = [0, 1, 2].map((k) => index.getX(i + k)).map((v) => [p.getX(v), p.getY(v), p.getZ(v)])
    const x = (t[0][0] + t[1][0] + t[2][0]) / 3, z = (t[0][2] + t[1][2] + t[2][2]) / 3
    if (!inBed(x, z)) continue
    const k = Math.floor(x / 10) + ',' + Math.floor(z / 10)
    if (!land.has(k)) land.set(k, [])
    land.get(k).push(t)
  }
}
const at = (t, x, z) => {
  const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = t, d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz)
  if (Math.abs(d) < 1e-9) return
  const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d
  if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) return
  return ay * u + by * v + cy * (1 - u - v)
}
const drawn = (x, z) => {
  for (const t of land.get(Math.floor(x / 10) + ',' + Math.floor(z / 10)) ?? []) { const y = at(t, x, z); if (y !== undefined) return y }
}
const drain = (g) => { for (;;) { const s = g.next(); if (s.done) return s.value } }
const bad = new Map(), tally = new Map(), depth = [], samples = []
let area = 0, all = 0
const wait = (process.argv.find((a) => a.startsWith('--at=')) ?? '').slice(5).split(',').map(Number)
for (const c of city.cells.values()) {
  let near = false
  for (let i = -12; i < 12 && !near; i++) for (let j = -12; j < 12 && !near; j++) near = inBed(c.x + i * 10 + 5, c.z + j * 10 + 5)
  if (!near) continue
  for (const [stage, made] of [['build', drain(city.build(c, true))], ['detail', drain(city.detail(c))]]) made?.traverse((o) => {
    const p = o.isMesh && !o.isInstancedMesh && o.geometry?.attributes.position
    if (!p) return
    const index = o.geometry.index
    for (let i = 0; i < (index ? index.count : p.count); i += 3) {
      const t = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k)).map((v) => [p.getX(v), p.getY(v), p.getZ(v)])
      const x = (t[0][0] + t[1][0] + t[2][0]) / 3, z = (t[0][2] + t[1][2] + t[2][2]) / 3, y = (t[0][1] + t[1][1] + t[2][1]) / 3
      if (!inBed(x, z)) continue
      const size = Math.abs((t[1][0] - t[0][0]) * (t[2][2] - t[0][2]) - (t[1][2] - t[0][2]) * (t[2][0] - t[0][0])) / 2
      if (size < 0.05) continue
      // Only what lies on the ground at its corners.
      if (!t.every(([a, b, d]) => Math.abs(b - city.ground(a, d) - 0.06) < 0.12)) continue
      const g = drawn(x, z)
      all += size
      if (wait.length === 2 && Math.hypot(x - wait[0], z - wait[1]) < 8) console.log(stage, o.material.name || o.material.color?.getHexString?.(), 'size', size.toFixed(1), 'y', y.toFixed(2), 'land', g?.toFixed(2), t.map((q) => q.map((v) => +v.toFixed(1)).join(' ')).join(' | '))
      if (g === undefined || y > g + 0.005) continue
      area += size
      const c = city.ground(x, z)
      const why = g > c - 0.02 ? 'land over ground' : 'paving under ground'
      tally.set(why, (tally.get(why) ?? 0) + size)
      const deep = Math.min(9, Math.floor((g - y) / 0.05)); depth[deep] = (depth[deep] ?? 0) + size
      if (samples.length < 4000) samples.push([why, x, z, y, g, c, size, t])
      const k = stage + ' ' + Math.round(x / 20) * 20 + ',' + Math.round(z / 20) * 20
      bad.set(k, (bad.get(k) ?? 0) + size)
    }
  })
  c.group = undefined
}
console.log('lying on dug ground', Math.round(all), 'm2, under it', Math.round(area))
for (const [k, v] of [...bad].sort((a, b) => b[1] - a[1]).slice(0, 25)) console.log(k, Math.round(v))
console.log(tally, 'by 5 cm', depth.map(Math.round))
for (let i = 0; i < 24; i++) { const [w, x, z, y, g, c, size, t] = samples[Math.floor((i / 24) * samples.length)]; console.log(w, x.toFixed(1), z.toFixed(1), 'paving', y.toFixed(2), 'land', g.toFixed(2), 'ground', c.toFixed(2), 'size', size.toFixed(1), 'corners', t.map(([a, b, d]) => (b - city.ground(a, d)).toFixed(2)).join(' ')) }
process.exit(0)
