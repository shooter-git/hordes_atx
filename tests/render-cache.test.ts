import test, { type TestContext } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { FarBuildings } from '../src/farBuildings'
import { Background } from '../src/background'
import { TerrainBands, coarseIndices } from '../src/terrainBands'

function camera(x: number, y: number, z: number) {
  const eye = new T.PerspectiveCamera(70, 16 / 9, 0.045, 5900)
  eye.position.set(x, y, z)
  eye.updateMatrixWorld()
  return eye
}

function tile(x: number, z: number) {
  return {
    x,
    z,
    levels: [0, 1].map((lod) => ({
      path: x + '_' + z + '_' + lod + '.glb',
      lod,
      triangles: lod ? 12 : 48,
      bytes: 100,
      count: 1,
    })),
  }
}

// Exercise the real request queue without opening a socket or using WebGL.
// The independent skyline geometry test decodes the actual GLB files.
function skyline(t: TestContext, tiles: ReturnType<typeof tile>[]) {
  const material = new T.MeshBasicMaterial()
  const far = new FarBuildings(material, new URL('file:///skyline/'))
  const stats = {
    active: 0,
    peak: 0,
    loads: 0,
    disposed: 0,
    failures: 0,
    manifests: 0,
    rejectIndex: false,
    now: 0,
  }
  t.mock.method(performance, 'now', () => stats.now)
  t.mock.method(globalThis, 'fetch', async () => {
    stats.manifests++
    return stats.rejectIndex ? new Response(null, { status: 503 }) : Response.json({ size: 720, tiles })
  })
  t.mock.method(GLTFLoader.prototype, 'loadAsync', async (url: string) => {
    stats.loads++
    stats.peak = Math.max(stats.peak, ++stats.active)
    await new Promise<void>((resolve) => setImmediate(resolve))
    stats.active--
    if (stats.failures > 0) {
      stats.failures--
      throw Error('temporary failure')
    }
    const scene = new T.Group()
    scene.name = new URL(url).pathname
    const geometry = new T.BoxGeometry()
    geometry.addEventListener('dispose', () => stats.disposed++)
    scene.add(new T.Mesh(geometry))
    return { scene }
  })
  return { far, stats, material }
}

test('skyline loads four at a time, keeps the working set and frees evicted geometries', async (t) => {
  const tiles = []
  for (let x = -4; x <= 4; x++) for (let z = -5; z <= -1; z++) tiles.push(tile(x, z))
  const { far, stats, material } = skyline(t, tiles)
  const eye = camera(360, 120, 0)
  const high = await far.settle(eye, 3)
  assert.equal(stats.peak, 4)
  assert.ok(high.visible > 16)
  assert.equal(high.pending + high.failed, 0)
  assert.equal(high.visible, high.wanted)
  assert.equal(high.triangles, high.visible * 48)
  assert.equal(stats.loads, high.wanted)
  const rev = far.revision
  await far.settle(eye, 3)
  assert.equal(far.revision, rev)
  assert.equal(stats.loads, high.wanted)
  const low = await far.settle(eye, 0)
  assert.ok(low.visible > 0 && low.visible <= 12 && low.resident <= 16)
  assert.ok(stats.disposed > 0)
  assert.equal(stats.loads - stats.disposed, low.resident)
  assert.equal(far.children.length, low.resident)
  far.traverse((o) => {
    if (o instanceof T.Mesh) assert.equal(o.material, material)
  })
  assert.equal(stats.manifests, 1)
})

test('failed skyline LOD keeps its fallback and retries after five seconds', async (t) => {
  const { far, stats } = skyline(t, [tile(0, -1)])
  const eye = camera(360, 20, 0)
  assert.equal((await far.settle(eye, 0)).triangles, 48)
  eye.position.z = 500
  eye.updateMatrixWorld()
  stats.failures = 1
  const stale = await far.settle(eye, 0)
  assert.equal(stale.failed, 1)
  assert.equal(stale.triangles, 48)
  stats.now = 4999
  far.update(eye, 0)
  assert.equal(far.stats().pending, 0)
  stats.now = 5001
  const retry = await far.settle(eye, 0)
  assert.equal(retry.failed, 0)
  assert.equal(retry.visible, 1)
  assert.equal(retry.triangles, 12)
  assert.equal(stats.loads, 3)
})

test('a missing skyline index recovers without repeatedly polling the server', async (t) => {
  const { far, stats } = skyline(t, [tile(0, -1)])
  const eye = camera(360, 20, 0)
  stats.rejectIndex = true
  assert.equal((await far.settle(eye, 0)).failed, 1)
  stats.rejectIndex = false
  stats.now = 4999
  for (let i = 0; i < 60; i++) far.update(eye, 0)
  assert.equal(stats.manifests, 1)
  stats.now = 5001
  assert.equal((await far.settle(eye, 0)).visible, 1)
  assert.equal(stats.manifests, 2)
})

test('stationary street captures retain camera lights, exclude actors and expire on scene changes', () => {
  const eye = camera(0, 2, 0),
    cache = new Background(),
    scene = new T.Scene()
  const city = new T.Group(),
    sky = new T.Group(),
    actor = new T.Group(),
    hidden = new T.Group()
  const lamp = new T.PointLight(),
    hands = new T.Group(),
    off = new T.Group()
  hidden.visible = off.visible = false
  eye.add(hands, lamp, off)
  scene.add(city, sky, actor, hidden, eye)
  let target: T.WebGLRenderTarget | null = null,
    width = 960
  const records: string[] = []
  const targets = new Set<T.WebGLRenderTarget>()
  const renderer = {
    autoClear: true,
    toneMappingExposure: 1.1,
    getDrawingBufferSize: (v: T.Vector2) => v.set(width, 540),
    setRenderTarget: (image: T.WebGLRenderTarget | null) => {
      target = image
      if (image) targets.add(image)
    },
    clear: () => {},
    render: (o: T.Object3D) => {
      if (o !== scene) {
        assert.equal(target, null)
        records.push('quad')
        return
      }
      const visible = new Set<T.Object3D>()
      scene.traverseVisible((child) => visible.add(child))
      assert.ok(!visible.has(hidden) && !visible.has(off))
      assert.ok(visible.has(lamp))
      assert.equal(visible.has(hands), !target)
      assert.equal(visible.has(actor), !target)
      assert.equal(visible.has(city), visible.has(sky))
      if (target) {
        assert.ok(target.depthTexture && visible.has(city))
        assert.equal(target.width, width)
        // Kept graded, by the very shaders that draw to the screen: haze is mixed
        // in after grading, and in fog an ungraded street would flash.
        assert.equal((target as { isXRRenderTarget?: boolean }).isXRRenderTarget, true)
        assert.equal(target.texture.colorSpace, T.SRGBColorSpace)
        records.push('street')
      } else records.push(visible.has(city) ? 'full' : 'actors')
    },
  }
  function draw(hour: number, revision = 1, quality = 0) {
    records.length = 0
    cache.composite(
      renderer as unknown as T.WebGLRenderer,
      scene,
      eye,
      city,
      sky,
      hour,
      revision,
      quality
    )
    assert.ok(
      city.visible &&
        sky.visible &&
        actor.visible &&
        eye.visible &&
        hands.visible &&
        lamp.visible &&
        renderer.autoClear
    )
    assert.equal(target, null)
    return records.join(' ')
  }
  assert.equal(draw(10), 'full')
  assert.equal(draw(10), 'street quad actors')
  assert.equal(draw(10.01), 'quad actors')
  renderer.toneMappingExposure = 0.95
  assert.equal(draw(10.01), 'full', 'the eye adapting makes a new picture')
  renderer.toneMappingExposure = 1.1
  assert.equal(draw(10), 'full')
  assert.equal(draw(10), 'street quad actors')
  // Cached sun depth can expire before the clock rolls over to a new minute.
  cache.invalidate()
  assert.equal(draw(10 + 59.9 / 3600), 'full')
  const next = 10 + 1 / 60
  assert.equal(draw(next), 'full')
  assert.equal(draw(next), 'street quad actors')
  assert.equal(draw(next, 2), 'full')
  assert.equal(draw(next, 2, 1), 'full')
  width = 840
  assert.equal(draw(next, 2, 1), 'full')
  assert.equal(draw(next, 2, 1), 'street quad actors')
  assert.equal(targets.size, 1)
  const [image] = targets
  let dropped = 0
  image.addEventListener('dispose', () => dropped++)
  const sun = new T.DirectionalLight()
  cache.selectTargets(true, sun.shadow)
  cache.selectTargets(true, sun.shadow)
  assert.equal(dropped, 1)
  cache.selectTargets(false, sun.shadow)
  assert.equal(draw(next, 2, 1), 'full')
  assert.equal(draw(next, 2, 1), 'street quad actors')
  eye.position.z += 0.1
  assert.equal(draw(next, 2, 1), 'full')
})

test('returning to direct rendering retires the shadow buffers once', () => {
  const cache = new Background(),
    shadow = new T.DirectionalLight().shadow
  let releases = 0
  shadow.map = new T.WebGLRenderTarget(2048, 2048, { depthTexture: new T.DepthTexture(2048, 2048) })
  shadow.mapPass = new T.WebGLRenderTarget(2048, 2048)
  for (const target of [shadow.map, shadow.mapPass]) target.addEventListener('dispose', () => releases++)
  cache.selectTargets(true, shadow)
  assert.equal(releases, 0)
  cache.selectTargets(false, shadow)
  cache.selectTargets(false, shadow)
  assert.equal(shadow.map, null)
  assert.equal(shadow.mapPass, null)
  assert.equal(releases, 2)
})

// The 501 × 576 DEM has a partial column (20 cells) and row (23 cells).
// Every coarse perimeter edge must have an exact fine-grid counterpart.
// Count the perimeter once and the interior edges twice, then check winding
// and total area independently so an overlapping fan cannot hide a hole.
test('coarse terrain joins every fine edge without cracks or inverted triangles', () => {
  for (const dx of [24, 20])
    for (const dz of [24, 23]) {
      const width = dx + 1
      const indices = coarseIndices(dx, dz)
      assert.equal(indices.length % 3, 0)
      assert.ok(indices.length < dx * dz * 6)
      let twiceArea = 0
      const edges = new Map<number, number>()
      const edge = (a: number, b: number) => Math.min(a, b) * 1024 + Math.max(a, b)
      for (let i = 0; i < indices.length; i += 3) {
        const [a, b, c] = indices.slice(i, i + 3)
        const x = (k: number) => k % width,
          z = (k: number) => Math.floor(k / width)
        const area = (z(b) - z(a)) * (x(c) - x(a)) - (x(b) - x(a)) * (z(c) - z(a))
        assert.ok(area > 0, 'degenerate or inverted terrain triangle')
        twiceArea += area
        for (const k of [a, b, c]) assert.ok(Number.isInteger(k) && k >= 0 && k < width * (dz + 1))
        for (const k of [edge(a, b), edge(b, c), edge(c, a)]) edges.set(k, (edges.get(k) ?? 0) + 1)
      }
      assert.equal(twiceArea, 2 * dx * dz)
      for (const base of [0, width * dz])
        for (let i = 0; i < dx; i++) {
          const k = edge(base + i, base + i + 1)
          assert.equal(edges.get(k), 1)
          edges.delete(k)
        }
      for (const base of [0, dx])
        for (let i = 0; i < dz; i++) {
          const k = edge(base + width * i, base + width * (i + 1))
          assert.equal(edges.get(k), 1)
          edges.delete(k)
        }
      for (const count of edges.values()) assert.equal(count, 2)
    }
})

test('terrain transitions pack only the visible coarse tiles and reuse unchanged indices', () => {
  const land = new T.Group(),
    earth = new T.MeshBasicMaterial()
  const coarse = coarseIndices(24, 24)
  for (const x of [120, 360, 600]) {
    const g = new T.PlaneGeometry(240, 240, 24, 24).rotateX(-Math.PI / 2).translate(x, 0, 120)
    g.computeBoundingSphere()
    const m = new T.Mesh(g, earth)
    m.userData.coarse = new T.Uint16BufferAttribute(coarse, 1)
    land.add(m)
  }
  const bands = new TerrainBands(land, earth)
  assert.equal(bands.children.length, 1)
  const mesh = bands.children[0] as T.Mesh
  const {
    index,
    drawRange,
    attributes: { position },
  } = mesh.geometry
  assert.ok(index)
  function frame(x: number, fine: boolean[], centers: number[]) {
    bands.update(x, 120, 150, 500)
    assert.deepEqual(
      land.children.map((tile) => tile.visible),
      fine
    )
    assert.equal(mesh.visible, centers.length > 0)
    assert.equal(drawRange.count, centers.length * coarse.length)
    for (let i = 0; i < centers.length; i++) {
      let min = Infinity,
        max = -Infinity
      for (let k = 0; k < coarse.length; k++) {
        const p = position.getX(index!.getX(i * coarse.length + k))
        min = Math.min(min, p)
        max = Math.max(max, p)
      }
      assert.deepEqual([min, max], [centers[i] - 120, centers[i] + 120])
    }
  }
  frame(120, [true, false, false], [360, 600])
  const version = index.version
  frame(121, [true, false, false], [360, 600])
  assert.equal(index.version, version)
  frame(360, [false, true, false], [120, 600])
  assert.ok(index.version > version)
  frame(600, [false, false, true], [120, 360])
  frame(1200, [false, false, false], [])
  frame(120, [true, false, false], [360, 600])
})
