// Draws a map of the paving the game lays, seen from above, half a metre to a
// dot: every street, walk, drive, lot and plaza of every cell, without a
// browser. pipeline/ground_cover.py compares it with the City's survey.
//
//   node bench/paving-map.mjs [out]    writes out.bin and out.json, .cache/paving by default
//   node bench/paving-map.mjs .cache/kinds --kinds
//     Everything laid, the surveyed sheets too, by what it is to walk on:
//     1 hard, 2 grass or soil, 3 the loose granite of the trail. For
//     pipeline/footing.ts.
import { build } from 'esbuild'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const kinds = process.argv.includes('--kinds')
const out = resolve(process.argv[2] ?? '.cache/paving')
mkdirSync(dirname(out), { recursive: true })
const file = out + '.city.mjs'
await build({
  stdin: {
    contents:
      "export { Downtown } from './src/downtown'; export { createSim } from './src/sim';" +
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
  // The sheets made from this map are left out of it.
  plugins: kinds ? [] : [
    {
      name: 'without the ground cover',
      setup: (b) =>
        b.onLoad({ filter: /groundCover\.json$/ }, () => ({ contents: '{}', loader: 'json' })),
    },
  ],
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
const { Downtown, createSim, joinZilker, unpackZilker } = await import(pathToFileURL(file).href)
await (await import('@dimforge/rapier3d-compat')).init()
const park = readFileSync('public/data/zilker.bin')
const world = joinZilker(
  JSON.parse(readFileSync('public/data/world.json', 'utf8')),
  await unpackZilker(park.buffer.slice(park.byteOffset, park.byteOffset + park.length))
)
const sim = await createSim(world, ['p1'], 'runner', { start: 'plaza' })
const city = new Downtown(sim)

const box = { x: -3400, z: -1900, w: 4900, h: 5400, step: 0.5 }
const cols = box.w / box.step,
  rows = box.h / box.step
const map = new Uint8Array(cols * rows),
  high = kinds && new Float32Array(cols * rows).fill(-99)
let triangles = 0
// Lawns, verges and beds are told from paving by their colour: green, olive, or
// the brown of bare soil. The blue-green of a tennis court is none of them.
const shown = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
function kindOf(colour, ids) {
  const [r, g, b] = [0, 1, 2].map((j) => shown(ids.reduce((s, i) => s + colour.getComponent(i, j), 0) / 3))
  const green = g > r + 4 && g > b + 20 && b < r + 15,
    olive = g > r - 8 && b < 0.75 * g,
    soil = r > g + 10 && g > b + 10 && r < 130
  return green || olive || soil ? 2 : 1
}
function lay(root) {
  root.updateMatrixWorld?.()
  root.traverse((o) => {
    const p = o.isMesh && !o.isInstancedMesh && o.geometry?.attributes.position
    if (!p) return
    const index = o.geometry.index,
      uv = o.geometry.attributes.uv
    for (let i = 0; i < (index ? index.count : p.count); i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => (index ? index.getX(i + k) : i + k))
      const ax = p.getX(a) + o.position.x,
        az = p.getZ(a) + o.position.z,
        bx = p.getX(b) + o.position.x,
        bz = p.getZ(b) + o.position.z,
        cx = p.getX(c) + o.position.x,
        cz = p.getZ(c) + o.position.z
      const turn = (bx - ax) * (cz - az) - (bz - az) * (cx - ax)
      if (Math.abs(turn) < 0.002) continue
      // Verges are drawn with the walks and told apart by where they read the texture.
      // Asphalt reads it by its place on the map, which can be as far along.
      const asphalt = uv && Math.abs(uv.getY(a) - (p.getZ(a) + o.position.z) / 6) < 0.01
      if (!kinds && uv && !asphalt && uv.getY(a) >= 31 && uv.getY(b) >= 31 && uv.getY(c) >= 31) continue
      // Land cut finer has no colour of its own: it wears the picture of the City's paving.
      const colour = o.geometry.attributes.color
      if (kinds && !colour) continue
      // The hike and bike trail alone reads its grain by its place on the map.
      const trail = uv && Math.abs(uv.getX(a) - 22000 - p.getX(a)) < 0.01 && Math.abs(uv.getY(a) - p.getZ(a)) < 0.01
      const x = (ax + bx + cx) / 3,
        z = (az + bz + cz) / 3,
        y = (p.getY(a) + p.getY(b) + p.getY(c)) / 3 + o.position.y
      if (Math.abs(y - city.ground(x, z) - 0.1) > 0.3) continue
      triangles++
      const kind = kinds && (trail ? 3 : kindOf(colour, [a, b, c]))
      const at = (q, from) => (q - from) / box.step
      const X = [at(ax, box.x), at(bx, box.x), at(cx, box.x)],
        Z = [at(az, box.z), at(bz, box.z), at(cz, box.z)]
      for (
        let r = Math.max(0, Math.ceil(Math.min(...Z) - 0.5));
        r < Math.min(rows, Math.max(...Z) - 0.5);
        r++
      ) {
        let lo = Infinity,
          hi = -Infinity
        for (let k = 0; k < 3; k++) {
          const j = (k + 1) % 3,
            z0 = Z[k] - r - 0.5,
            z1 = Z[j] - r - 0.5
          if (z0 * z1 > 0 || z0 === z1) continue
          const q = X[k] + ((X[j] - X[k]) * z0) / (z0 - z1)
          lo = Math.min(lo, q)
          hi = Math.max(hi, q)
        }
        const from = Math.max(0, Math.ceil(lo - 0.5)),
          to = Math.min(cols, Math.ceil(hi - 0.5))
        if (!kinds) {
          if (to > from) map.fill(1, r * cols + from, r * cols + to)
          continue
        }
        // The highest sheet is the one that is seen. A walk laid along the trail
        // lies level with it to a finger's width: there the trail is kept whole.
        for (let i = r * cols + from; i < r * cols + to; i++)
          if (y >= high[i] - (kind === 3 ? 0.02 : map[i] === 3 ? -0.02 : 0.004)) {
            high[i] = y
            map[i] = kind
          }
      }
    }
  })
}
const drain = (steps) => {
  for (;;) {
    const s = steps.next()
    if (s.done) return s.value
  }
}
let n = 0
for (const c of city.cells.values()) {
  for (const made of [drain(city.build(c, true)), drain(city.detail(c))]) if (made) lay(made)
  c.group = undefined
  n++
}
// The Capitol grounds and gardens, and the bridges, stand apart from the cells.
for (const part of [city.gardens, city.spans]) {
  drain(part.approach(-1e4))
  lay(part)
}
writeFileSync(out + '.bin', map)
writeFileSync(out + '.json', JSON.stringify({ ...box, cols, rows }))
// The streets and walks as they are drawn, to tell them from paving laid by hand.
const line = (r) => [r.w, r.p]
writeFileSync(
  out + '.lines.json',
  JSON.stringify({
    streets: city.world.roads.filter((r) => !r.foot).map(line),
    walks: [...city.world.roads.filter((r) => r.foot), ...city.world.sidewalks].map(line),
  })
)
console.log(
  JSON.stringify({ cells: n, triangles, paved: map.reduce((s, v) => s + v, 0) * box.step ** 2 })
)
