import { strict as assert } from 'node:assert'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { makeBeast } from '../src/creatures/beast'
import { bestiary } from '../src/creatures/bestiary'
import { flesh, plainDetail } from '../src/creatures/flesh'
import type { Scene } from '../src/creatures/menagerie'
import { Mess } from '../src/creatures/mess'
import { minds } from '../src/creatures/minds'
import { readForms, type Model } from '../src/creatures/model'
import { Wake } from '../src/creatures/wake'
import type { Player, Simulation, Zombie } from '../src/sim'

const light = new ActorLight()
async function model(name: string): Promise<Model> {
  await MeshoptDecoder.ready
  const b = readFileSync(new URL(`../public/models/creatures/${name}.bin`, import.meta.url))
  const forms = readForms(b.buffer.slice(b.byteOffset, b.byteOffset + b.length) as ArrayBuffer, MeshoptDecoder)
  return { forms, dress: () => flesh({ map: null, normalMap: null, detail: { value: plainDetail() } }, light), undress: () => {} }
}
const player = { id: 'one', x: 3, y: 0, z: -9, yaw: 0, pitch: 0, hp: 100 } as Player
function scene(world: T.Object3D): Scene {
  const sim = { state: { players: { one: player } }, solid: (_x: number, _y: number, z: number) => z < -0.34 } as unknown as Simulation
  return { sim, player, quality: 2, dt: 1 / 60, day: 1, wake: new Wake(), lean: new Map(), gloom: { glow: 0 }, eye: new T.Vector3(3, 1.6, -9), mess: new Mess(), world, floor: () => 0, cue: () => {} }
}
/** Where the finest mesh really is: skinned, in the world. */
function bounds(object: T.Object3D) {
  object.updateMatrixWorld(true)
  const box = new T.Box3(), v = new T.Vector3()
  object.traverse((o) => {
    const mesh = o as T.SkinnedMesh
    if (!mesh.isSkinnedMesh || !mesh.visible) return
    const n = mesh.geometry.getAttribute('position').count
    for (let i = 0; i < n; i += 7) box.expandByPoint(mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld))
  })
  return box
}
const beast = (kind: 'spire' | 'howler', move: string, more = {}): Zombie => {
  const b = Object.assign(makeBeast('m'), { aim: 'one', move: minds[kind]!.moves.findIndex((m) => m.name === move) }, more)
  return { id: 'm', kind, x: 0, y: 0, z: 0, yaw: 0, hp: 100, dead: 0, speed: 0, alert: 9, roof: '', beast: b } as unknown as Zombie
}

for (const kind of ['spire', 'howler'] as const)
  test(`the ${kind} makes every move on the ground without sinking, stretching or vanishing`, { skip: !existsSync(new URL(`../public/models/creatures/${kind}.bin`, import.meta.url)) }, async () => {
    const m = await model(kind)
    const tall = kind === 'spire' ? 3.8 : 2.95
    for (const move of minds[kind]!.moves) {
      const world = new T.Group(), s = scene(world)
      const it = beast(kind, move.name)
      const view = bestiary[kind]!.make(m, it)
      world.add(view.object)
      const time = move.time || 2
      if (move.name.startsWith('die')) it.hp = 0
      for (let t = 0; t <= time; t += 1 / 60) {
        it.beast!.t = it.dead = t
        view.update(it, s)
        if (Math.round(t * 60) % 20) continue
        const box = bounds(view.object), size = box.getSize(new T.Vector3())
        assert.ok(Number.isFinite(size.x + size.y + size.z) && size.length() > 0.8, `${move.name} ${t}`)
        assert.ok(size.y < tall && size.x < 5 && size.z < 6, `${move.name} at ${t.toFixed(2)}: ${size.toArray().map((n) => n.toFixed(2))}`)
        const least = move.name === 'peer' || move.name === 'ride' ? -1.2 : move.name.startsWith('die') ? -0.2 : -0.09
        assert.ok(box.min.y > least, `${move.name} at ${t.toFixed(2)} reaches ${box.min.y.toFixed(2)} under the street`)
      }
      view.dispose()
      assert.equal(view.object.parent, null)
    }
  })

test('a Spire on a wall lies along it, and falls to the street when it is shot off', { skip: !existsSync(new URL('../public/models/creatures/spire.bin', import.meta.url)) }, async () => {
  const world = new T.Group(), s = scene(world)
  const it = beast('spire', 'roost', { phase: 1 })
  it.y = 12
  const view = bestiary.spire!.make(await model('spire'), it)
  world.add(view.object)
  for (let i = 0; i < 90; i++) view.update(it, s)
  const box = bounds(view.object), size = box.getSize(new T.Vector3())
  assert.ok(box.min.z > -0.6 && box.max.z < 1.1, `against the face: ${box.min.z} ${box.max.z}`)
  assert.ok(size.y > 1.3 && box.min.y > 11 && box.max.y < 15.5, `hanging: ${box.min.y} ${box.max.y}`)
  // Its mark is on the wall, and one mesh holds them all.
  assert.equal(world.children.filter((c) => (c as T.InstancedMesh).isInstancedMesh).length, 1)
  Object.assign(it, { hp: 0, y: 0, z: 0.7 })
  Object.assign(it.beast!, { phase: 0, move: minds.spire!.moves.findIndex((m) => m.name === 'dieFolding'), to: { x: 0, y: 12, z: 0 } })
  const tops: number[] = []
  for (let t = 1 / 60; t < 3; t += 1 / 60) {
    it.dead = t
    view.update(it, s)
    if (Math.round(t * 60) % 30 === 0) tops.push(bounds(view.object).max.y)
  }
  assert.ok(tops[0] > 9 && tops[tops.length - 1] < 1.2, tops.map((n) => n.toFixed(1)).join())
  view.dispose()
})
