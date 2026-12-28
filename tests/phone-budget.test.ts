import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'

// The part of docs/development.md's phone budget that new streets and
// buildings eat into, in megabytes of vertices and indices at the start.
const cityBudget = 100

type City = import('../src/downtown').Downtown
// The city as a phone builds it, with nothing drawn.
async function phone(look: (city: City, sim: import('../src/sim').Simulation) => void) {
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
    look(new Downtown(sim), sim)
  } finally {
    Object.assign(globalThis, before)
    T.TextureLoader.prototype.load = load
    rmSync(folder, { recursive: true, force: true })
  }
}

test('the city around the start stays inside the phone budget', () =>
  phone((city, sim) => {
    const { x, z } = sim.state.players.p1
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
  }))

test('the paint on the rebuilt streets takes the light of the lamps', () =>
  phone((city) => {
    const pt = new T.Vector3()
    for (const [id, street] of [['484770', 'Ninth at Nueces'], ['734780', 'Pease'], ['552344', 'Rio Grande']]) {
      const cell = [...city.cells.values()].find((c) => c.buildings.some((b) => b.id === id))!,
        work = city.detail(cell)
      let step = work.next()
      while (!step.done) step = work.next()
      // The last of it is all that is neither paving, sign nor deck.
      const g = (step.value.children.at(-1) as T.Mesh).geometry as T.BufferGeometry,
        { position, normal, uv } = g.attributes
      let [paint, unlit] = [0, 0]
      for (let i = 0; i < position.count; i++) {
        pt.fromBufferAttribute(position, i)
        const over = pt.y - city.ground(pt.x, pt.z)
        if (normal.getY(i) < 0.95 || over < 0.02 || over > 0.07 || uv.getX(i) <= -100 || uv.getX(i) >= 700) continue
        paint++
        if (uv.getY(i) < 3096) unlit++
      }
      assert.ok(paint > 60 && unlit < paint / 50, `${street}: ${unlit} of ${paint} corners take no light`)
    }
  }))
