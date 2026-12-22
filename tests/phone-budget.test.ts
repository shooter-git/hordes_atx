import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'

// The part of docs/development.md's phone budget that new streets and
// buildings eat into, in megabytes of vertices and indices at the start.
const cityBudget = 100

test('the city around the start stays inside the phone budget', async () => {
  mkdirSync('.cache', { recursive: true })
  const folder = mkdtempSync('.cache/phone-budget-')
  const load = T.TextureLoader.prototype.load
  const before = { matchMedia: globalThis.matchMedia, document: globalThis.document, fetch: globalThis.fetch }
  try {
    await build({
      stdin: {
        contents: "export { Downtown } from './src/downtown'; export { Simulation } from './src/sim'",
        resolveDir: process.cwd(),
      },
      bundle: true,
      format: 'esm',
      platform: 'node',
      packages: 'external',
      define: { 'import.meta.env.BASE_URL': "'/'" },
      outfile: folder + '/city.mjs',
    })
    T.TextureLoader.prototype.load = () => new T.Texture()
    const context = new Proxy({}, { get: () => () => ({}) })
    Object.assign(globalThis, {
      // A phone: its first pointer is a finger.
      matchMedia: () => ({ matches: true }),
      document: {
        baseURI: 'file:///',
        fonts: { load: () => new Promise(() => {}) },
        createElement: () => ({ getContext: () => context }),
      },
      // The survey maps, which this doesn't count, never arrive.
      fetch: () => new Promise(() => {}),
    })
    const { Downtown, Simulation } = (await import(
      pathToFileURL(folder + '/city.mjs').href
    )) as typeof import('../src/downtown') & typeof import('../src/sim')
    const sim = new Simulation(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['p1'], 'runner')
    const city = new Downtown(sim),
      { x, z } = sim.state.players.p1
    city.stream(x, z, 0, true)
    const seen = new Set<ArrayBufferLike>()
    let bytes = 0
    for (const cell of city.cells.values())
      for (const group of [cell.group, cell.details])
        group?.traverse((o) => {
          const g = (o as T.Mesh).geometry as T.BufferGeometry | undefined
          if (!g) return
          for (const a of [g.index, ...Object.values(g.attributes)]) {
            const array = (a as T.BufferAttribute | null)?.array
            if (!array || seen.has(array.buffer)) continue
            seen.add(array.buffer)
            bytes += array.byteLength
          }
        })
    const mb = bytes / 1e6
    assert.ok(mb > 20, `only ${mb.toFixed(1)} MB was built`)
    assert.ok(mb <= cityBudget, `${mb.toFixed(1)} MB of streets and buildings; a phone is allowed ${cityBudget} MB`)
  } finally {
    Object.assign(globalThis, before)
    T.TextureLoader.prototype.load = load
    rmSync(folder, { recursive: true, force: true })
  }
})
