// What a shot strikes, once a phone or a host has let go of the city's vertices
// (src/memory.ts), and what a fault among the effects may cost.
import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { after, before, test } from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import type { Downtown } from '../src/downtown'
import { bazooka, rocketLauncher } from '../src/launchers'
import type { GameView } from '../src/render'
import type { Sfx, Simulation } from '../src/sim'

mkdirSync('.cache', { recursive: true })
const folder = mkdtempSync('.cache/struck-'),
  load = T.TextureLoader.prototype.load,
  own = { matchMedia: globalThis.matchMedia, document: globalThis.document, fetch: globalThis.fetch }
type Game = typeof import('../src/downtown') & typeof import('../src/sim') & typeof import('../src/memory') & typeof import('../src/effects') & typeof import('../src/civicGrade') & typeof import('../src/garagePlan')
let game: Game, sim: Simulation, city: Downtown

// The city as it stands for a phone at the plaza, where runs in All the Spaces begin.
before(async () => {
  const parts = ['downtown', 'sim', 'memory', 'effects', 'civicGrade', 'garagePlan']
  await build({
    stdin: { contents: parts.map((n) => `export * from './src/${n}'`).join('\n'), resolveDir: process.cwd() },
    bundle: true,
    format: 'esm',
    platform: 'node',
    packages: 'external',
    define: { 'import.meta.env.BASE_URL': "'/'" },
    outfile: folder + '/game.mjs',
  })
  T.TextureLoader.prototype.load = () => new T.Texture()
  const context = new Proxy({}, { get: () => () => ({}) })
  Object.assign(globalThis, {
    matchMedia: () => ({ matches: true }),
    document: { baseURI: 'file:///', fonts: { load: () => new Promise(() => {}) }, createElement: () => ({ getContext: () => context }) },
    fetch: () => new Promise(() => {}),
  })
  game = (await import(pathToFileURL(folder + '/game.mjs').href)) as Game
  sim = new game.Simulation(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['p1'], 'runner')
  city = new game.Downtown(sim)
  // Being sent to the graphics card is what lets a copy go.
  const renderer = {
    getContext: () => ({ getParameter: () => ({}) }),
    getRenderTarget: () => null,
    setRenderTarget() {},
    render: (scene: T.Object3D) =>
      scene.traverse((o) => {
        if (o instanceof T.Mesh) for (const a of Object.values(o.geometry.attributes)) if (a instanceof T.BufferAttribute) a.onUploadCallback()
      }),
  }
  game.lighten({ city, renderer, camera: new T.Camera() } as unknown as GameView)
  const [x, z] = game.countyPoint(-4.3, 5.6)
  Object.assign(sim.state.players.p1, { x, z, y: sim.ground(x, z) })
  city.stream(x, z, 0, true)
})
after(() => {
  Object.assign(globalThis, own)
  T.TextureLoader.prototype.load = load
  rmSync(folder, { recursive: true, force: true })
})

/** Rays from all round into a mesh. */
function* rays(o: T.Mesh, n: number) {
  const g = o.geometry
  if (!g.boundingBox && !g.boundingSphere) g.computeBoundingSphere()
  const box = g.boundingBox ?? g.boundingSphere!.getBoundingBox(new T.Box3()),
    size = box.getSize(new T.Vector3()),
    middle = box.getCenter(new T.Vector3())
  for (let i = 0; i < n; i++) {
    const a = i * 2.399963,
      at = middle.clone().add(new T.Vector3(((i % 5) - 2) / 6, ((i % 7) - 3) / 8, ((i % 3) - 1) / 4).multiply(size)),
      from = middle.clone().add(new T.Vector3(Math.cos(a), 0.2 + (i % 4) / 3, Math.sin(a)).multiplyScalar(size.length()))
    yield new T.Raycaster(from, at.sub(from).normalize())
  }
}
const garage = () => city.collision.find((o) => o.name === game.countyGarage)!
/** Runs what the effects put off to a turn of their own, and hears what they say went wrong. */
function hearing(run: () => void) {
  const { setTimeout } = globalThis,
    told: unknown[] = []
  globalThis.setTimeout = ((f: () => void) => {
    try {
      f()
    } catch (e) {
      told.push(e)
    }
  }) as unknown as typeof setTimeout
  try {
    run()
  } finally {
    globalThis.setTimeout = setTimeout
  }
  return told
}

test('a ray through anything of a lightened city finds what is there and never fails', () => {
  assert.ok(garage() && city.collision.length > 5)
  for (const o of city.collision) {
    let hits = 0
    for (const ray of rays(o, 40)) if (ray.intersectObject(o, false).length) hits++
    assert.ok(hits, o.name || 'a facade')
  }
  // Nothing else is shot at. Whoever does it yet loses no picture by it.
  let others = 0
  city.traverse((o) => {
    if (!(o instanceof T.Mesh) || o instanceof T.InstancedMesh || o.geometry instanceof T.InstancedBufferGeometry || city.collision.includes(o)) return
    others++
    for (const ray of rays(o, 2)) ray.intersectObject(o, false)
  })
  assert.ok(others > 200, `${others} other batches`)
})

test('a shot at the garage strikes where its walls are, and the garage keeps no more than its shape', () => {
  const o = garage(),
    { position, normal, uv, color } = o.geometry.attributes
  for (const a of [normal, uv, color]) assert.equal((a as T.BufferAttribute).array, null)
  // Every triangle one by one, against the ray through the whole.
  const xyz = position.array,
    index = (o.geometry.index as T.BufferAttribute).array.slice(),
    [a, b, c, p] = [0, 1, 2, 3].map(() => new T.Vector3())
  let struck = 0
  for (const ray of rays(o, 24)) {
    let nearest = Infinity
    for (let i = 0; i < index.length; i += 3) {
      ;[a, b, c].forEach((v, k) => v.fromArray(xyz, index[i + k] * 3))
      const side = (o.material as T.Material).side
      if (side === T.BackSide ? ray.ray.intersectTriangle(c, b, a, true, p) : ray.ray.intersectTriangle(a, b, c, side === T.FrontSide, p)) nearest = Math.min(nearest, p.distanceTo(ray.ray.origin))
    }
    const hit = ray.intersectObject(o, false)[0] as T.Intersection | undefined
    assert.equal(!!hit, nearest < Infinity)
    if (!hit) continue
    struck++
    assert.ok(Math.abs(hit.distance - nearest) < 1e-3 && hit.face)
  }
  assert.ok(struck > 10)
})

test('rounds and a blast at the garage leave their marks, and say nothing', () => {
  const effects = new game.Effects(),
    p = sim.state.players.p1,
    camera = new T.PerspectiveCamera(),
    box = garage().geometry.boundingBox!,
    [x, y, z] = box.getCenter(new T.Vector3()).toArray(),
    was = { ...p }
  // In the street beside it.
  Object.assign(p, { x: box.min.x - 8, z, y: sim.ground(box.min.x - 8, z) })
  camera.position.set(p.x, p.y + 1.6, p.z)
  const events: Sfx[] = []
  for (let i = 0; i < 12; i++) {
    const at = new T.Vector3(x, y + (i % 3) * 2, z + (i - 6) * 2),
      ray = new T.Raycaster(camera.position, at.sub(camera.position).normalize()),
      hit = ray.intersectObject(garage(), false)[0] as T.Intersection | undefined
    if (hit) events.push({ type: 'impact', id: 'shot' + i, name: 'Rifle', ...hit.point })
  }
  assert.ok(events.length > 5)
  events.push({ type: 'blast', id: 'bomb', name: 'Pipe bomb', x: box.min.x - 2, y: p.y, z })
  const told = hearing(() => effects.update(sim, p, camera, city, 1 / 60, events))
  Object.assign(p, was)
  assert.deepEqual(told, [])
  assert.ok(effects.load.scars > 5, `${effects.load.scars} marks`)
  assert.ok(events.some((e) => e.type === 'foley' && e.name === 'strike-concrete'))
})

test('a rocket fired with its back to the garage, and one that goes into it, leave their marks and say nothing', () => {
  for (const name of [rocketLauncher, bazooka]) {
    const effects = new game.Effects(),
      p = sim.state.players.p1,
      camera = new T.PerspectiveCamera(),
      o = garage(),
      was = { ...p }
    // Before one of its walls, looking straight away from it.
    const ray = new T.Raycaster(),
      box = o.geometry.boundingBox!,
      z = (box.min.z + box.max.z) / 2,
      x = box.min.x - 12,
      y = sim.ground(x, z)
    ray.set(new T.Vector3(x, y + 1.62, z), new T.Vector3(1, 0, 0))
    const wall = ray.intersectObject(o, false)[0]
    assert.ok(wall, 'there is a wall')
    const at = { x: wall.point.x - 3, y: sim.ground(wall.point.x - 3, z), z }
    Object.assign(p, at, { yaw: -Math.PI / 2, pitch: 0 })
    camera.position.set(p.x, p.y + 1.62, p.z)
    assert.ok(sim.rear(p).clear < 6, `open for ${sim.rear(p).clear} m behind`)
    const n = p.gear.push({ name, ammo: 1, reserve: 0 })
    p.slot = n - 1
    let told = hearing(() => {
      effects.update(sim, p, camera, city, 1 / 60, [{ type: 'shot', id: p.id, name, ...at }])
      for (let i = 0; i < 90; i++) effects.update(sim, p, camera, city, 1 / 60, [])
    })
    assert.deepEqual(told, [], name + ' fired')
    // Dust, chips and soot on the wall behind.
    const { scars } = effects.load
    assert.ok(scars > 0, 'nothing on the wall behind')
    // And another from across the street, seen on its way in.
    const from = wall.point.clone().add(new T.Vector3(-9, 0.4, 0)),
      shot = { id: 'r1', name, owner: 'p2', ...from, vx: 90, vy: 0, vz: 0, age: 0.2 }
    sim.state.shots.push(shot as unknown as (typeof sim.state.shots)[number])
    told = hearing(() => {
      for (let i = 0; i < 5; i++) {
        effects.update(sim, p, camera, city, 1 / 60, [])
        shot.x += 1.5
      }
      sim.state.shots.pop()
      effects.update(sim, p, camera, city, 1 / 60, [{ type: 'blast', id: 'p2', name, x: wall.point.x, y: wall.point.y, z: wall.point.z }])
      for (let i = 0; i < 90; i++) effects.update(sim, p, camera, city, 1 / 60, [])
    })
    assert.deepEqual(told, [], name + ' struck')
    assert.ok(effects.load.scars > scars + 2, `${effects.load.scars} marks, and ${scars} before`)
    p.gear.pop()
    Object.assign(p, was)
  }
})

test('a fault among the effects costs that effect alone, and is told once', () => {
  const effects = new game.Effects(),
    p = sim.state.players.p1,
    camera = new T.PerspectiveCamera()
  camera.position.set(p.x, p.y + 1.6, p.z)
  const wall = city.collision.find((o) => !o.name)!,
    broken = Object.assign(Object.create(city) as Downtown, { collision: [wall] })
  let n = 0
  const cast = wall.raycast
  wall.raycast = () => {
    throw new TypeError(`Cannot read properties of null (reading '${++n}')`)
  }
  try {
    const shot = (): Sfx[] => [
      { type: 'impact', id: 'a', name: 'Rifle', x: p.x + 5, y: p.y + 1, z: p.z },
      { type: 'impact', id: 'b', name: 'vehicle', x: p.x + 5, y: p.y + 1, z: p.z + 1 },
      { type: 'break', id: 'c', name: 'bench', x: p.x + 3, y: p.y, z: p.z },
      { type: 'blast', id: 'd', name: rocketLauncher, x: p.x + 5, y: p.y + 1, z: p.z },
    ]
    const told = hearing(() => {
      for (let i = 0; i < 20; i++) {
        const events = shot()
        effects.update(sim, p, camera, broken, 1 / 60, events)
        assert.equal(events[2].type, 'break')
      }
    })
    assert.ok(n >= 60, `both rounds and the rocket were tried in every picture, ${n}`)
    assert.equal(told.length, 2, 'and the fault told once for each of the two')
    assert.match(String(told[0]), /reading '1'/)
    assert.ok(effects.load.chips > 0, 'the bench still went to pieces')
  } finally {
    wall.raycast = cast
  }
})
