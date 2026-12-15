// Run with node --expose-gc bench/scene-memory.mjs. Node scene only.
// Excludes GPU allocations, decoded assets, UI and outlying GLBs.
import * as T from 'three'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

mkdirSync('.cache', { recursive: true })
const directory = mkdtempSync('.cache/stream-test-')
const entry = directory + '/bundle.mjs'
let city, sim
try {
  await build({
    stdin: {
      contents: "export {Downtown} from './src/downtown';export {Simulation} from './src/sim'",
      resolveDir: process.cwd(),
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    define: { 'import.meta.env.BASE_URL': "'/'" },
    outfile: entry,
  })
  T.TextureLoader.prototype.load = () => new T.Texture()
  globalThis.document = {
    baseURI: 'file:///',
    createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }),
  }
  const { Downtown, Simulation } = await import(pathToFileURL(entry).href)
  sim = new Simulation(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['local'], 'runner')
  city = new Downtown(sim)
} finally {
  try {
    unlinkSync(entry)
  } finally {
    rmdirSync(directory)
  }
}
function buffers() {
  const seen = new Set()
  let bytes = 0
  city.traverse((o) => {
    const g = o.geometry
    if (!g) return
    for (const a of [...Object.values(g.attributes), g.index, o.userData.coarse]) {
      const b = a?.array?.buffer
      if (!b || seen.has(b)) continue
      seen.add(b)
      bytes += b.byteLength
    }
  })
  return bytes
}
assert.ok(global.gc, 'Run node with --expose-gc')
const p = sim.state.players.local
const records = []
for (const [x, z, q] of [
  [p.x, p.z, 0],
  [p.x, p.z, 1],
  [p.x, p.z, 0],
  [-526, 1460, 0],
  [-48, 45, 0],
  [-830, -767, 0],
  [p.x, p.z, 0],
]) {
  const start = performance.now()
  city.stream(x, z, q, true)
  const ms = Math.round(performance.now() - start)
  const geometry = buffers()
  global.gc()
  const { heapUsed, arrayBuffers } = process.memoryUsage()
  records.push({ x, z, q, ms, geometry, heapUsed, arrayBuffers })
}
console.table(records)
