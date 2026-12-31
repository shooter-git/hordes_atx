import { strict as assert } from 'node:assert'
import { build } from 'esbuild'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import test from 'node:test'
import { pathToFileURL } from 'node:url'
import * as T from 'three'
import type { Downtown } from '../src/downtown'
import { bazooka, rocketLauncher } from '../src/launchers'
import { caps } from '../src/puffs'
import type { Player, Sfx, Simulation } from '../src/sim'
import { SpentTubes } from '../src/spentTubes'

// The walls' pictures are asked for by address as soon as it is loaded.
mkdirSync('.cache', { recursive: true })
const folder = mkdtempSync('.cache/rocket-effects-')
await build({ entryPoints: ['src/effects.ts'], bundle: true, format: 'esm', platform: 'node', packages: 'external', define: { 'import.meta.env.BASE_URL': "'/'" }, outfile: folder + '/effects.mjs' })
T.TextureLoader.prototype.load = () => new T.Texture()
const { Effects } = (await import(pathToFileURL(folder + '/effects.mjs').href)) as typeof import('../src/effects')
rmSync(folder, { recursive: true })

// An empty street, 4 m up, with somebody else on it who fires along -z.
function street(quality: number) {
  const effects = new Effects(), camera = new T.PerspectiveCamera()
  const me = { id: 'me', x: 12, y: 4, z: -8, yaw: 0, pitch: 0, inside: '', vehicle: '', gear: [{ name: 'Pistol', ammo: 1, reserve: 0 }], slot: 0, hp: 100 } as unknown as Player
  const friend = { ...me, id: 'friend', x: 0, z: 0, gear: [{ name: rocketLauncher, ammo: 0, reserve: 0 }] } as Player
  const state = { tick: 0, players: { me, friend }, shots: [] as object[], zombies: [], vehicles: [], fires: [], lures: [], pickups: [], flesh: [] }
  const flat = { y: 4 }
  const sim = { state, active: [], eyes: (q: Player) => ({ x: q.x, y: q.y + 1.62, z: q.z }), rear: () => ({ clear: 7, wall: Infinity }), support: () => flat, ground: () => 4, visible: () => true, shore: undefined } as unknown as Simulation
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 4, 0))
  ground.updateMatrixWorld()
  const city = { collision: [ground], paving: { height: (_x: number, _z: number, y: number) => y } } as unknown as Downtown
  ;(effects as unknown as { openings: { blast: () => []; update: () => void } }).openings.blast = () => []
  effects.light(new T.HemisphereLight(), new T.DirectionalLight(), 0, null, 0, quality, 720)
  camera.position.set(me.x, me.y + 1.6, me.z)
  const step = (dt: number, events: Sfx[] = []) => {
    effects.update(sim, me, camera, city, dt, events)
    return events
  }
  const fly = (from: number, to: number, dt: number) => {
    for (let z = from; z > to; z -= 100 * dt) {
      state.shots = [{ id: 'r', owner: 'friend', name: rocketLauncher, x: 0, y: 5.6, z, vx: 0, vy: 0, vz: -100, travel: 0, age: 1, inside: '', hits: [], cone: 0 }]
      step(dt)
    }
    state.shots = []
  }
  return { effects, step, fly, friend }
}
const lights = (o: T.Object3D) => {
  let n = 0
  o.traverse((c) => void (n += +(c as T.Light).isLight || 0))
  return n
}

test('a rocket stays within what a phone may be given, and adds no light', () => {
  for (const [quality, most] of [[0, 125], [2, 330]] as const)
    for (const name of [rocketLauncher, bazooka]) {
      const { effects, step, fly, friend } = street(quality), before = lights(effects)
      let top = 0
      const see = () => (top = Math.max(top, effects.load.puffs))
      step(1 / 60)
      step(1 / 60, [{ type: 'shot', id: 'friend', name, x: friend.x, y: friend.y, z: friend.z }])
      see()
      assert.ok(top > 20 && effects.burst.intensity > 40, 'it is seen')
      fly(0, -40, 1 / 60)
      see()
      step(1 / 60, [{ type: 'blast', id: 'friend', name, x: 0, y: 4, z: -40 }])
      see()
      assert.ok(effects.burst.intensity > 500 && effects.load.scars > 0)
      assert.ok(top < Math.min(most, caps[quality]), quality + ': ' + top)
      assert.equal(lights(effects), before)
      for (let i = 0; i < 60 * 9; i++) step(1 / 60)
      assert.equal(effects.load.puffs, 0, 'gone after a while')
    }
})

test('a slow phone sees the same trail as a fast one', () => {
  const smoke = [1 / 60, 1 / 15].map((dt) => {
    const { effects, step, fly } = street(2)
    step(dt)
    fly(0, -90, dt)
    // The sparks are thrown by the frame, and gone long before the smoke.
    for (let t = 0; t < 0.75; t += dt) step(dt)
    return effects.load.puffs
  })
  assert.ok(smoke[0] > 20 && Math.abs(smoke[0] - smoke[1]) < 0.3 * smoke[0], smoke.join(' and '))
})

test('a spent tube strikes the ground, comes to rest flat and goes in the end', () => {
  for (const pitch of [-1.2, -0.4, 0, 0.9]) {
    const hard: number[] = [], tubes = new SpentTubes((_, h) => void hard.push(h))
    tubes.toss(rocketLauncher, new T.Vector3(3, 5, 2), new T.Quaternion().setFromEuler(new T.Euler(pitch, 0.7, 0.3)), new T.Vector3(-1.7, -2, -0.9), 4)
    const [body] = tubes.children, along = new T.Vector3()
    for (let t = 0; t < 4; t += 1 / 60) {
      tubes.update(1 / 60)
      along.set(0, 0, 1).applyQuaternion(body.quaternion)
      assert.ok(body.position.y - Math.abs(along.y) * 0.455 > 4, 'neither end in the ground')
    }
    assert.ok(Math.abs(along.y) < 1e-3 && Math.abs(body.position.y - 4.055) < 1e-3)
    assert.ok(hard.length && hard.length <= 4 && hard[0] > 3)
    for (let t = 0; t < 40; t += 0.1) tubes.update(0.1)
    assert.equal(tubes.live, 0)
  }
})

test('A rehearsal has one of everything a first shot throws about, drawn the way the real one is', () => {
  const effects = new Effects(),
    kinds = effects.children.filter((o): o is T.Mesh => o instanceof T.Mesh),
    shape = (o: T.Mesh) => [(o.material as T.Material).uuid, o.geometry.uuid, !!(o as T.InstancedMesh).isInstancedMesh, !!(o as T.InstancedMesh).instanceColor].join()
  // Out of sight until they are needed, the pools themselves are passed over.
  assert.ok(kinds.length >= 6)
  assert.deepEqual(effects.sample().map(shape).sort(), kinds.map(shape).sort())
  assert.ok(effects.sample().every((o) => o.visible))
})
