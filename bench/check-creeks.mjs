// Compare the actual triangles of both terrain resolutions and the paving
// batches against all creek faces. Omit texture and distant model loads.
import * as T from 'three'
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

mkdirSync('.cache', { recursive: true })
const directory = mkdtempSync('.cache/stream-test-')
const entry = directory + '/bundle.mjs'
let city, Batch
try {
  await build({
    stdin: {
      contents:
        "export {Batch} from './src/mesh';export {Downtown} from './src/downtown';export {Simulation} from './src/sim'",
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
  const { Downtown, Simulation, Batch: GeometryBatch } = await import(pathToFileURL(entry).href)
  const sim = new Simulation(
    JSON.parse(readFileSync('public/data/world.json', 'utf8')),
    ['local'],
    'runner'
  )
  city = new Downtown(sim)
  Batch = GeometryBatch
} finally {
  try {
    unlinkSync(entry)
  } finally {
    rmdirSync(directory)
  }
}
// Intersection of two projected triangles is convex. Its vertices contain
// both extrema of any affine height difference on the common patch.
function area(a, b, c) {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x)
}
function intersect(subject, ground) {
  let poly = subject
  const sign = Math.sign(area(...ground))
  for (let j = 0; j < 3 && poly.length; j++) {
    const a = ground[j],
      b = ground[(j + 1) % 3]
    const out = []
    let p = poly.at(-1),
      u = sign * area(a, b, p)
    for (const q of poly) {
      const v = sign * area(a, b, q)
      if (u * v < 0) out.push(p.clone().lerp(q, u / (u - v)))
      if (v >= 0) out.push(q)
      p = q
      u = v
    }
    poly = out
  }
  return poly
}
function measure(poly) {
  let sum = 0
  for (let j = 2; j < poly.length; j++) sum += Math.abs(area(poly[0], poly[j - 1], poly[j])) * 0.5
  return sum
}
function bucket(triangle, cb) {
  const x = triangle.map((p) => p.x),
    z = triangle.map((p) => p.z)
  for (let r = Math.floor(Math.min(...x) / 10); r <= Math.floor(Math.max(...x) / 10); r++)
    for (let c = Math.floor(Math.min(...z) / 10); c <= Math.floor(Math.max(...z) / 10); c++)
      cb(r * 10000 + c)
}
const grid = new Map()
let total = 0,
  count = 0
function faces(position, indices, visit) {
  for (let i = 0; i < indices.length; i += 3) {
    const point = (k) => new T.Vector3().fromArray(position, indices[i + k] * 3)
    visit([point(0), point(1), point(2)])
  }
}
const stream = city.children.at(-1).geometry
faces(stream.attributes.position.array, stream.index.array, (t) => {
  const area = measure(t)
  assert.ok(area > 1e-8)
  total += area
  count++
  bucket(t, (key) => {
    if (!grid.has(key)) grid.set(key, [])
    grid.get(key).push(t)
  })
})
const result = {}
function check(section, t) {
  const [a, b, c] = t
  const denominator = area(a, b, c)
  if (Math.abs(denominator) < 1e-9) return
  const near = new Set()
  bucket(t, (key) => {
    for (const face of grid.get(key) ?? []) near.add(face)
  })
  if (!near.size) return
  const out = (result[section] ??= { area: 0, min: Infinity, max: -Infinity })
  for (const face of near) {
    const poly = intersect(face, t)
    const overlap = measure(poly)
    if (overlap < 1e-10) continue
    out.area += overlap
    for (const p of poly) {
      const y = (a.y * area(b, c, p) + b.y * area(c, a, p) + c.y * area(a, b, p)) / denominator
      const delta = section === 'fine' || section === 'coarse' ? p.y - y : y - p.y
      out.min = Math.min(delta, out.min)
      out.max = Math.max(delta, out.max)
    }
  }
}
for (const m of city.land.children) {
  const pos = m.geometry.attributes.position.array
  for (const label of ['fine', 'coarse']) faces(pos, m.userData[label].array, (t) => check(label, t))
}
function crossing(road) {
  const surface = new Batch(),
    details = new Batch()
  // Trails in the road table put the deck, supports and handrails into
  // the same batch. Suppress the solid boxes and cylinders deliberately
  // sunk into the bed. Keep every paving strip and triangle at a bend.
  surface.cyl = surface.box = () => {}
  city.road(road, surface, road.foot ? surface : details, details, !road.foot)
  const section = road.bridge != null ? 'deck' : road.foot ? 'walk' : 'road'
  faces(Float32Array.from(surface.pos), surface.idx, (t) => check(section, t))
}
for (const road of city.world.roads) crossing(road)
for (const road of city.world.sidewalks) crossing({ ...road, foot: true })
assert.ok(count > 10000 && total > 29000)
console.log(JSON.stringify({ count, total, result }))
for (const name of ['fine', 'coarse']) {
  const entry = result[name]
  assert.ok(Math.abs(entry.area - total) < 0.001)
  assert.ok(entry.min > 0.0249 && entry.max < 0.0251)
}
for (const name of ['road', 'walk', 'deck'])
  assert.ok(result[name].area > 0 && result[name].min >= 0.01, name)
