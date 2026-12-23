import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import type { Point, World } from '../src/world'

// The lake lies flat at this height, as src/lake.ts draws it.
const level = 0.064
// The one islet the ten metre ground is wide enough to draw: the survey's
// wooded island above the dam, 70 m by 80, far outside play.
const island = [1952, 3047, 60]

type Corner = [number, number, number]
/** The part of a triangle that stands over the water. */
function over(t: Corner[]) {
  const out: Corner[] = []
  t.forEach((a, i) => {
    const b = t[(i + 1) % 3]
    if (a[1] > level) out.push(a)
    if (a[1] > level !== b[1] > level) {
      const k = (level - a[1]) / (b[1] - a[1])
      out.push([a[0] + (b[0] - a[0]) * k, level, a[2] + (b[2] - a[2]) * k])
    }
  })
  return out
}
function inLake(x: number, z: number, water: Point[][]) {
  let wet = false
  for (const p of water)
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [a, b] = p[i],
        [c, d] = p[j]
      if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) wet = !wet
    }
  return wet
}
/** Pieces of drawn ground that stand in the lake without reaching its shore. */
function adrift(triangles: Corner[][], water: Point[][]) {
  const parent: number[] = [],
    parts: Corner[][] = [],
    at = new Map<string, number>()
  const root = (i: number): number => (parent[i] === i ? i : (parent[i] = root(parent[i])))
  for (const t of triangles) {
    const part = over(t)
    if (!part.length) continue
    const me = parent.push(parent.length) - 1
    parts.push(part)
    for (const [x, y, z] of t) {
      if (y <= level) continue
      const key = x.toFixed(2) + ',' + z.toFixed(2),
        other = at.get(key)
      if (other === undefined) at.set(key, me)
      else parent[root(me)] = root(other)
    }
  }
  const ashore = new Set<number>()
  parts.forEach((part, i) => {
    const r = root(i)
    if (!ashore.has(r) && part.some(([x, , z]) => !inLake(x, z, water))) ashore.add(r)
  })
  return parts.flatMap((part, i) => (parent[i] === i && !ashore.has(i) ? [part[0].map((v) => Math.round(v * 100) / 100)] : []))
}

test('no ground is drawn standing in open water', async () => {
  mkdirSync('.cache', { recursive: true })
  const folder = mkdtempSync('.cache/lake-ground-')
  const load = T.TextureLoader.prototype.load
  const before = { matchMedia: globalThis.matchMedia, document: globalThis.document, fetch: globalThis.fetch }
  try {
    await build({
      stdin: {
        contents:
          "export { Downtown } from './src/downtown'; export { Simulation } from './src/sim'; export { joinZilker, unpackZilker } from './src/zilker'",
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
    const { Downtown, Simulation, joinZilker, unpackZilker } = (await import(pathToFileURL(folder + '/city.mjs').href)) as typeof import('../src/downtown') &
      typeof import('../src/sim') &
      typeof import('../src/zilker')
    const file = readFileSync('public/data/zilker.bin')
    const park = await unpackZilker(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer)
    const world = joinZilker(JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World, park)
    const sim = new Simulation(world, ['p1'], 'runner'),
      city = new Downtown(sim)
    // The lake and its banks; the rest of the city has no say in this.
    const near = ([[x, , z]]: Corner[]) => sim.shoreDistance(x, z, 30) < 30 || sim.water(x, z)
    // Nor may a bank run out over the water as a wall.
    const walls = (triangles: Corner[][]) =>
      triangles.flat().filter(([x, y, z]) => y > 1 && sim.water(x, z) && sim.shoreDistance(x, z, 6) >= 6)
    // Up close, and the wider net it changes to at a distance.
    for (const net of ['fine', 'coarse'] as const) {
      const triangles: Corner[][] = []
      for (const tile of city.land.children as T.Mesh[]) {
        const { position } = tile.geometry.attributes,
          index = (tile.userData[net] as T.BufferAttribute).array
        for (let i = 0; i < index.length; i += 3) {
          const t = [0, 1, 2].map((k): Corner => [position.getX(index[i + k]), position.getY(index[i + k]), position.getZ(index[i + k])])
          if (near(t)) triangles.push(t)
        }
      }
      assert.ok(triangles.length > 1e4)
      const found = adrift(triangles, world.water).filter(([x, , z]) => Math.hypot(x - island[0], z - island[1]) > island[2])
      assert.deepEqual(found, [], `${net} ground stands in the lake`)
      assert.deepEqual(walls(triangles), [], `${net} ground runs out over the lake`)
    }
    // The park's own sheet, post by post.
    const { x, z, step, cols, rows } = park.grid,
      triangles: Corner[][] = []
    const post = (c: number, r: number): Corner => [x + c * step, park.post(c, r), z + r * step]
    for (let r = 0; r < rows - 1; r++)
      for (let c = 0; c < cols - 1; c++)
        if (park.has(x + (c + 0.5) * step, z + (r + 0.5) * step) && near([post(c, r)]))
          triangles.push([post(c, r), post(c, r + 1), post(c + 1, r)], [post(c + 1, r), post(c, r + 1), post(c + 1, r + 1)])
    assert.deepEqual(adrift(triangles, world.water), [], "the park's ground stands in the lake")
    assert.deepEqual(walls(triangles), [], "the park's ground runs out over the lake")
  } finally {
    Object.assign(globalThis, before)
    T.TextureLoader.prototype.load = load
    rmSync(folder, { recursive: true, force: true })
  }
})
