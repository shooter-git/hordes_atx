// CPU-only oracle for streamed street geometry. Omit HTTP textures and
// outlying GLBs. Visibility is forced on and then reset in every district,
// independent of whether lake reflections would be enabled there.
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
const cam = new T.PerspectiveCamera(70, 960 / 540, 0.045, 5900)
city.outskirts.update = () => {}
const creek = city.children.at(-1).geometry
assert.ok(creek.index.count > 30000 && !city.collision.includes(city.children.at(-1)))
const creekSource = creek.index.array.slice()
const pos = creek.attributes.position
const rows = []
const temp = new T.Vector3(),
  sphere = new T.Sphere(),
  v = new T.Vector3()
function field(o) {
  return (
    o.children.length === 2 &&
    o.children[0].geometry?.attributes.base &&
    o.children[1].geometry?.attributes.branch
  )
}
function capture() {
  const pairs = []
  for (const c of city.cells.values())
    if (c.details)
      for (const o of c.details.children)
        if (field(o)) {
          const [wood, leaf] = o.children.map((m) => m.geometry)
          const streams = [
            wood.attributes.base,
            wood.attributes.tip,
            wood.attributes.color,
            leaf.attributes.branch,
            leaf.attributes.spread,
          ]
          const source = streams.map((attr) => attr.array.slice())
          pairs.push({ wood, leaf, streams, source })
        }
  return pairs
}
function validate(view, pairs) {
  let baseTrees = 0,
    trees = 0
  for (const { wood, leaf, streams, source } of pairs) {
    const [bases, tips, , branches, spreads] = source
    let k = 0
    assert.equal(wood.instanceCount * 3, leaf.instanceCount * 2)
    for (let i = 0; i < bases.length / 40; i++) {
      baseTrees++
      const kept =
        k * 10 < wood.instanceCount &&
        [0, 1, 2].every((j) => bases[40 * i + j] === streams[0].array[k * 40 + j])
      if (!kept) {
        for (let j = i * 15; j < (i + 1) * 15; j++) {
          const r = 0.5 * Math.hypot(spreads[j * 4], spreads[j * 4 + 1]) + 0.099
          assert.ok(!view.intersectsSphere(sphere.set(temp.fromArray(branches, j * 4), r)))
        }
        for (let j = i * 10; j < (i + 1) * 10; j++) {
          const a = temp.fromArray(bases, j * 4),
            b = v.fromArray(tips, j * 3),
            r = bases[j * 4 + 3]
          assert.ok(view.planes.some((pl) => pl.distanceToPoint(a) < -r && pl.distanceToPoint(b) < -r))
        }
      } else {
        for (const [s, stride] of [40, 30, 30, 60, 60].entries())
          for (let j = 0; j < stride; j++)
            assert.equal(source[s][i * stride + j], streams[s].array[k * stride + j])
        k++
      }
    }
    assert.equal(wood.instanceCount, k * 10)
    trees += k
  }
  const count = creek.drawRange.count
  const ix = creek.index.array
  let cursor = 0
  for (let i = 0; i < creekSource.length; i += 3) {
    if (
      cursor < count &&
      creekSource[i] === ix[cursor] &&
      creekSource[i + 1] === ix[cursor + 1] &&
      creekSource[i + 2] === ix[cursor + 2]
    ) {
      cursor += 3
    } else {
      assert.ok(
        view.planes.some((pl) =>
          [0, 1, 2].every(
            (j) => pl.distanceToPoint(temp.fromBufferAttribute(pos, creekSource[i + j])) < 0
          )
        )
      )
    }
  }
  assert.equal(cursor, count)
  return { trees, baseTrees, creek: count / 3, baseCreek: creekSource.length / 3 }
}
for (const quality of [0, 1]) {
  for (const s of sim.state.sectors) {
    city.stream(s.x, s.z, quality, true)
    const pairs = capture()
    const collisions = city.collision.map((m) => m.geometry.index.array.slice())
    for (const [yaw, fov, dy] of [
      [s.yaw, 70, 1.62],
      [s.yaw + Math.PI, 70, 1.62],
      [s.yaw - 0.05, 15, 1.62],
      [s.yaw, 70, 58],
    ]) {
      cam.position.set(s.x, s.y + dy, s.z)
      cam.rotation.set(dy > 10 ? -0.71 : 0, -yaw, 0, 'YXZ')
      cam.fov = fov
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      const fr = city.cull(cam, quality, false)
      const row = validate(fr, pairs)
      rows.push({ quality, name: s.name, x: s.x, z: s.z, yaw, fov, dy, ...row })
    }
    // A second camera (lake) must be able to use even the offscreen data.
    assert.equal(city.cull(cam, quality, true), undefined)
    for (const { wood, leaf, streams, source } of pairs) {
      assert.equal(wood.instanceCount, source[0].length / 4)
      assert.equal(leaf.instanceCount, source[3].length / 4)
      streams.forEach((v, i) => assert.deepEqual(v.array, source[i]))
    }
    assert.deepEqual(creek.index.array, creekSource)
    city.collision.forEach((m, i) => assert.deepEqual(m.geometry.index.array, collisions[i]))
    console.log(quality, s.name, rows.length, pairs.length)
  }
}
assert.equal(rows.length, 168)
const result = process.argv[2] ?? '.cache/district-culling.json'
writeFileSync(result, JSON.stringify(rows, null, 2))
console.log('Passed', rows.length, 'camera samples, 42 reflection restores and collision checks')
