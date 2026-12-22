// What the city's geometry costs a phone, by owner, without a browser:
//   node bench/city-memory.mjs [--start=plaza|congress] [--root=<checkout>] [--same=<checkout>]
// Builds the city as a phone does (src/memory.ts) against a stand-in for the
// graphics card that keeps what three.js would send it, then walks and turns
// the camera. --same compares every draw and every ground ray with another
// checkout's: every corner but its normal, and every height, must be the same.
import { build } from 'esbuild'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { setFlagsFromString, writeHeapSnapshot } from 'node:v8'
import { runInNewContext } from 'node:vm'

setFlagsFromString('--expose-gc')
const collect = runInNewContext('gc')

const flag = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const start = flag('start') ?? 'plaza'

// Sends, drops and updates buffers exactly when three.js does.
class Card {
  buffers = new Map()
  geometries = new Set()
  peak = 0
  bytes = 0
  sent = 0
  constructor(T) {
    this.T = T
  }
  update(a) {
    if (a.isInterleavedBufferAttribute) a = a.data
    const held = this.buffers.get(a)
    if (!held) {
      const array = a.array
      const copy = array.slice()
      this.buffers.set(a, { copy, version: a.version, hash: '' })
      this.bytes += copy.byteLength
      this.sent += copy.byteLength
      this.peak = Math.max(this.peak, this.bytes)
      a.onUploadCallback?.()
    } else if (held.version < a.version) {
      if (held.copy.byteLength !== a.array.byteLength) throw Error('a buffer changed size')
      const array = a.array
      if (!a.updateRanges.length) held.copy.set(array)
      for (const { start, count } of a.updateRanges) {
        held.copy.set(array.subarray(start, start + count), start)
        this.sent += count * array.BYTES_PER_ELEMENT
      }
      a.clearUpdateRanges()
      a.onUploadCallback?.()
      held.version = a.version
      held.hash = ''
    }
  }
  hash(a) {
    if (a.isInterleavedBufferAttribute) a = a.data
    const held = this.buffers.get(a)
    return (held.hash ||= createHash('sha1').update(new Uint8Array(held.copy.buffer)).digest('base64'))
  }
  send(o) {
    const g = o.geometry
    if (!this.geometries.has(g)) {
      this.geometries.add(g)
      const gone = () => {
        g.removeEventListener('dispose', gone)
        this.geometries.delete(g)
        for (const a of [g.index, ...Object.values(g.attributes)]) {
          const key = a?.isInterleavedBufferAttribute ? a.data : a
          const held = this.buffers.get(key)
          if (held) this.bytes -= held.copy.byteLength
          this.buffers.delete(key)
        }
      }
      g.addEventListener('dispose', gone)
    }
    for (const a of Object.values(g.attributes)) this.update(a)
    if (o.instanceMatrix) this.update(o.instanceMatrix)
    if (o.instanceColor) this.update(o.instanceColor)
    if (g.index) this.update(g.index)
  }
  // Everything visible is sent; `draws` collects what each draw would read.
  render(root, draws, frustum) {
    const see = (o, path) => {
      if (!o.visible) return
      if (o.isMesh && (!frustum || !o.frustumCulled || frustum.intersectsObject(o))) {
        this.send(o)
        const g = o.geometry
        const { start, count } = g.drawRange
        if (draws && count > 0) {
          const hash = createHash('sha1').update(start + ' ' + count)
          if (o.instanceMatrix) hash.update(this.hash(o.instanceMatrix) + o.count)
          // What each corner is, not how the vertices are numbered: a build may
          // hold equal ones once. Normals may be kept in fewer bits, which
          // bench/city-build.mjs compares.
          const index = g.index && this.buffers.get(g.index).copy
          const end = Math.min(index ? index.length : g.attributes.position.count, start + count)
          for (const name of Object.keys(g.attributes).sort()) {
            const a = g.attributes[name]
            if (name === 'normal') continue
            if (!index || a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute) {
              hash.update(name + this.hash(a))
              if (index) hash.update(Uint32Array.from(index.subarray(start, end)))
              continue
            }
            const { copy } = this.buffers.get(a),
              n = a.itemSize,
              corners = new copy.constructor((end - start) * n)
            for (let i = start, to = 0; i < end; i++) for (let j = 0; j < n; j++) corners[to++] = copy[index[i] * n + j]
            hash.update(name).update(new Uint8Array(corners.buffer))
          }
          draws.push(path + ' ' + hash.digest('base64'))
        }
      }
      o.children.forEach((child, i) => see(child, path + '.' + i))
    }
    see(root, '')
  }
}

// Every typed array the city can still reach, by the path that leads there.
function reachable(root, name) {
  const seen = new Set(),
    owners = {}
  const list = [[root, 'city']]
  while (list.length) {
    const [o, path] = list.pop()
    if (!o || (typeof o !== 'object' && typeof o !== 'function') || seen.has(o)) continue
    seen.add(o)
    if (ArrayBuffer.isView(o)) {
      if (seen.has(o.buffer)) continue
      seen.add(o.buffer)
      owners[path] = (owners[path] ?? 0) + o.buffer.byteLength
      continue
    }
    if (o instanceof Map) for (const [k, v] of o) list.push([k, path + '/key'], [v, path + '/*'])
    else if (o instanceof Set) for (const v of o) list.push([v, path + '/*'])
    else if (Array.isArray(o)) {
      if (typeof o[0] === 'number') owners[path + '[]'] = (owners[path + '[]'] ?? 0) + o.length * 8
      else for (const v of o) list.push([v, path + (o.length > 3 ? '/*' : '')])
    } else {
      const at = name(o)
      for (const [key, d] of Object.entries(Object.getOwnPropertyDescriptors(o)))
        if ('value' in d && key !== 'parent' && key !== '_listeners') list.push([d.value, (at ?? path) + '/' + key])
    }
  }
  return owners
}

async function run(root) {
  mkdirSync('.cache', { recursive: true })
  const folder = mkdtempSync('.cache/city-memory-')
  await build({
    stdin: {
      contents: `export { Downtown, asphalt, concrete, earth, facade } from './src/downtown'
        export { createSim, starts } from './src/sim'
        export { countyPoint } from './src/civicGrade'
        export { lighten } from './src/memory'
        export { settle } from './src/settle'
        export * as T from 'three'`,
      resolveDir: resolve(root),
    },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'bundle',
    external: ['@dimforge/rapier3d-compat', 'three/webgpu'],
    define: { 'import.meta.env.BASE_URL': "'/'" },
    outfile: folder + '/city.mjs',
    logLevel: 'error',
  })
  const context = new Proxy({}, { get: () => () => ({ addColorStop() {} }) })
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: true }),
    document: {
      baseURI: 'file:///',
      fonts: { load: () => new Promise(() => {}) },
      createElement: () => ({ getContext: () => context }),
      createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }),
    },
    fetch: () => new Promise(() => {}),
  })
  const { Downtown, createSim, starts, countyPoint, lighten, T, asphalt, concrete, earth, facade, settle } = await import(
    pathToFileURL(folder + '/city.mjs').href
  )
  rmSync(folder, { recursive: true, force: true })
  starts.push({ id: 'plaza', name: 'Plaza', at: countyPoint(-4.3, 5.6), yaw: 1.876, perk: '', gear: [], vehicle: '', advantage: '' })
  const world = JSON.parse(readFileSync(join(root, 'public/data/world.json'), 'utf8'))
  const sim = await createSim(world, ['p1'], 'runner', { start })
  collect()
  const before = process.memoryUsage().arrayBuffers
  const city = new Downtown(sim)
  const { x, z } = sim.state.players.p1
  const card = new Card(T)
  const camera = new T.PerspectiveCamera(65, 0.6, 0.1, 5000)
  const renderer = {
    getContext: () => ({ getParameter: () => ({}), bindBuffer() {}, bufferSubData() {} }),
    getRenderTarget: () => null,
    setRenderTarget() {},
    render: (scene) => card.render(scene),
  }
  const draws = [],
    heights = []
  const { fresh } = lighten({ city, renderer, camera })
  city.stream(x, z, 0, true)
  fresh()
  const prop = new T.Group()
  const matrix = new T.Matrix4(),
    frustum = new T.Frustum()
  city.updateMatrixWorld(true)
  const look = (u, v, yaw, lift = 1.7) => {
    camera.position.set(u, city.ground(u, v) + lift, v)
    camera.rotation.set(0, yaw, 0)
    camera.updateMatrixWorld()
    city.cull(camera, 0, false)
    draws.push('frame')
    card.render(city, draws, frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)))
  }
  const probe = (u, v) => {
    const grounds = []
    const add = (group) => {
      for (const o of group?.children ?? []) {
        if (!o.isMesh || ![asphalt, concrete, earth].includes(o.material)) continue
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox()
        const { min, max } = o.geometry.boundingBox
        if (u >= min.x && u <= max.x && v >= min.z && v <= max.z) grounds.push(o)
      }
    }
    for (const c of city.cells.values()) for (const group of [c.group, c.details]) add(group)
    add(city.land)
    const ground = city.ground(u, v)
    settle(prop, { x: u, y: ground, z: v }, u, grounds, 0.82, 1.4)
    heights.push([prop.position.y, ...prop.quaternion].join(), city.paving.height(u, v, ground))
  }
  const walk = (u, v) => {
    // Facing every way first shows all of the ground, so rays agree however
    // a build treats what is out of sight.
    for (let k = 0; k < 8; k++) look(u, v, (k * Math.PI) / 4)
    city.cull(camera, 0, true)
    for (let i = -4; i <= 4; i++) for (let j = -4; j <= 4; j++) probe(u + i * 11.3, v + j * 11.3)
  }
  walk(x, z)
  const names = new Map([[asphalt, 'asphalt'], [concrete, 'concrete'], [earth, 'earth'], [facade, 'facade']])
  const name = (o) => {
    if (city.land.children.includes(o)) return 'land'
    if (o.isMesh) return o.parent === city.bands ? 'bands' : (names.get(o.material) ?? 'other')
    return o === sim ? 'sim' : undefined
  }
  const owners = reachable(city, name)
  // All array buffers but the stand-in card's own, private copies included.
  const count = async () => {
    for (let i = 0; i < 4; i++) {
      collect()
      await new Promise((done) => setTimeout(done, 50)) // freed on another thread
    }
    return { graphics: card.bytes, arrays: process.memoryUsage().arrayBuffers - before - card.bytes }
  }
  const first = await count()
  if (process.argv.includes('--snapshot')) writeHeapSnapshot('.cache/city.heapsnapshot')
  // Then a way across town, the last stretch at driving speed.
  for (let i = 1; i <= 8; i++) {
    const u = x - i * 130,
      v = z - i * 90
    city.stream(u, v, 0, i % 2 === 0)
    fresh()
    city.updateMatrixWorld(true)
    walk(u, v)
  }
  const last = await count()
  return { first, last, owners, peak: card.peak, sent: card.sent, draws, heights }
}

const mb = (n) => (n / 1e6).toFixed(1).padStart(7)
function report(title, r) {
  console.log(title)
  for (const k of ['first', 'last'])
    console.log(` ${k.padEnd(6)}graphics ${mb(r[k].graphics)} MB   arrays ${mb(r[k].arrays)} MB   together ${mb(r[k].graphics + r[k].arrays)} MB`)
  console.log(` graphics peak ${mb(r.peak)} MB, ${mb(r.sent)} MB sent in all`)
}
const mine = await run(flag('root') ?? process.cwd())
report('this checkout', mine)
for (const [path, bytes] of Object.entries(mine.owners).sort((a, b) => b[1] - a[1]))
  if (bytes > 2e5) console.log(`  ${mb(bytes)} MB  ${path}`)
if (flag('same')) {
  const other = await run(flag('same'))
  report('the other', other)
  const differ = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0) + Math.abs(a.length - b.length)
  const frames = differ(mine.draws, other.draws),
    rays = differ(mine.heights, other.heights)
  console.log(`${mine.draws.length} draws, ${frames} different; ${mine.heights.length} heights, ${rays} different`)
  if (frames || rays) process.exitCode = 1
}
process.exit()
