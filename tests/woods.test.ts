import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import { inLane } from '../src/clearance'
import { FarTrees, type Row } from '../src/farTrees'
import { country, countryside, felled, standing } from '../src/woods'
import type { World } from '../src/world'

test('the list of found crowns opens to trees of a likely size', () => {
  assert.ok(standing.length > 3000 && country.length > 12_000, `${standing.length}, ${country.length}`)
  for (const [x, z, h, r] of [...standing, ...country]) {
    assert.ok(x > -2500 && x < 2500 && z > -1800 && z < 3300, `${x}, ${z}`)
    assert.ok(h >= 3 && h <= 28 && r > 0.9 && r < 7.2, `${h} m high, ${r} m wide`)
  }
})

test('the trees in the distance share a few draws and make way for the street in full', () => {
  let near = false
  const rows: Row[] = [
      [10, 10, 9, 3, 1],
      [30, 40, 7, 2, 1],
    ],
    trees = new FarTrees(
      [
        // One measured, and one of which only the place is known.
        { x: 20, z: 20, rows: [[100, 100, 8, 3, 0], [90, 60]] },
        { x: 120, z: 120, rows, near: () => near },
        ...countryside(),
      ],
      () => 3
    ),
    shown = () => {
      let sprays = 0,
        trunks = 0
      for (const o of trees.group.children as T.Mesh<T.InstancedBufferGeometry>[]) {
        const g = o.geometry,
          a = g.attributes.spread ?? g.attributes.base
        for (let i = 0; i < g.instanceCount; i++) {
          if (g.attributes.spread) sprays += +(a.getX(i) !== 0)
          else trunks += +(a.getW(i) > 0)
        }
      }
      return [sprays, trunks]
    }
  trees.update(0, 0, 1e5, 1e5, true)
  const all = country.length + 4
  assert.deepEqual(shown(), [3 * all, all])
  assert.ok(trees.group.children.length < 90, `${trees.group.children.length} draws`)
  near = true
  trees.update(0, 0, 1e5, 1e5)
  assert.deepEqual(shown(), [3 * all - 6, all - 2])
  // Nothing comes back while the square is out of reach, and all of it after.
  near = false
  trees.update(9e4, 0, 900, 600)
  assert.ok(trees.group.children.every((m) => !m.visible))
  trees.update(0, 0, 1e5, 1e5)
  assert.deepEqual(shown(), [3 * all, all])
})

test('found trees stand clear of lanes, water, walls and doors, and gone ones are left out', async () => {
  mkdirSync('.cache', { recursive: true })
  const folder = mkdtempSync('.cache/woods-')
  const load = T.TextureLoader.prototype.load
  const before = {
    matchMedia: globalThis.matchMedia,
    document: globalThis.document,
    fetch: globalThis.fetch,
  }
  try {
    await build({
      stdin: {
        contents:
          "export { Downtown } from './src/downtown'; export { Simulation } from './src/sim';" +
          "export { joinZilker, unpackZilker } from './src/zilker'",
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
      matchMedia: () => ({ matches: false }),
      document: {
        baseURI: 'file:///',
        fonts: { load: () => new Promise(() => {}) },
        createElement: () => ({ getContext: () => context }),
      },
      fetch: () => new Promise(() => {}),
    })
    const { Downtown, Simulation, joinZilker, unpackZilker } = (await import(
      pathToFileURL(folder + '/city.mjs').href
    )) as typeof import('../src/downtown') & typeof import('../src/sim') & typeof import('../src/zilker')
    const file = readFileSync('public/data/zilker.bin')
    const park = await unpackZilker(
      file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer
    )
    const world = joinZilker(JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World, park)
    const sim = new Simulation(world, ['p1'], 'runner'),
      city = new Downtown(sim)
    const trees = [...city.cells.values()].flatMap((c) => c.trees),
      found = trees.filter((t) => t.length === 5 && t[4] === 1)
    assert.ok(found.length > 2990, `${found.length} of ${standing.length} found a place`)
    for (const [x, z] of found) {
      assert.ok(!sim.water(x, z), `in the water at ${x}, ${z}`)
      assert.ok(!inLane(city.world, x, z), `in a lane at ${x}, ${z}`)
      assert.ok(
        sim.access.every((a) => Math.hypot(a.door.x - x, a.door.z - z) > 3.4),
        `before a door at ${x}, ${z}`
      )
    }
    for (const [x, z] of trees) assert.ok(!felled(x, z), `${x}, ${z} has gone`)
    // No two trunks in one another.
    const cells = new Map<string, number[][]>()
    for (const t of trees) {
      const k = Math.floor(t[0] / 4) + ',' + Math.floor(t[1] / 4)
      cells.set(k, [...(cells.get(k) ?? []), t])
    }
    for (const [x, z] of found)
      for (const a of [-1, 0, 1])
        for (const b of [-1, 0, 1])
          for (const [u, v] of cells.get(Math.floor(x / 4) + a + ',' + (Math.floor(z / 4) + b)) ?? [])
            assert.ok((u === x && v === z) || Math.hypot(u - x, v - z) > 2.2, `two trunks at ${x}, ${z}`)
  } finally {
    Object.assign(globalThis, before)
    T.TextureLoader.prototype.load = load
    rmSync(folder, { recursive: true, force: true })
  }
})
