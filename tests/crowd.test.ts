import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { clips, frames, crowdSample, type Movement, type Plight } from '../src/crowd'
import { Contacts } from '../src/contact'
import { Horde, looks } from '../src/horde'
import { cullDecor, StreetVisibility } from '../src/streetVisibility'
import { Paving } from '../src/paving'
import type { Player, Simulation } from '../src/sim'

test('distant actors keep their own walk cycles, rest without marching and stop at the final fall key', () => {
  const motion = (speed: number, cycle: number, dead = 0, previous?: Movement) =>
    crowdSample(2 * Math.PI - 0.001, 0.23, speed, cycle, false, false, dead, 0, 0, 0.03, previous)
  const walks = [0, 1, 2].map((i) => motion(1, i))
  assert.equal(new Set(walks.map((w) => w.start)).size, 3)
  for (const w of walks) {
    assert.equal(w.from, w.start + frames - 1)
    assert.equal(w.to, w.start)
    assert.ok(w.weight > 0.98)
  }
  let step = motion(0, 1, 0, walks[1])
  assert.equal(step.from, walks[1].to)
  assert.equal(step.weight, 0)
  step = motion(0, 1, 0, step)
  assert.ok(step.weight > 0 && step.weight < 1)
  for (let i = 0; i < 6; i++) step = motion(0, 1, 0, step)
  assert.equal(step.start, clips.indexOf('idle') * frames)
  const end = motion(0, 1, 5)
  assert.equal(end.from, end.to)
  assert.equal(end.to, (clips.indexOf('fall') + 1) * frames - 1)
})

test('every animation clip is reachable, from the walks to the ways of falling', () => {
  const seen = new Set<string>()
  for (const [speed, run, crawl] of [
    [1, false, false],
    [0, false, false],
    [1, true, false],
    [1, false, true],
    [0, false, true],
  ] as const)
    for (const [dead, attack, climb] of [
      [0, 0, 0],
      [2, 0, 0],
      [0, 0.84, 0],
      [0, 0, 1.1],
    ]) {
      for (let cycle = 0; cycle < 6; cycle++) {
        for (const plight of [undefined, { fall: 1 }, { fall: 2 }, { feed: 0.2 }, { reel: 0.4 }] as (Plight | undefined)[]) {
          const sample = crowdSample(0.03, 0.13, speed, cycle, run, crawl, dead, attack, climb, 0.04, undefined, undefined, undefined, plight)
          seen.add(clips[sample.start / frames])
          for (const tick of [sample.from, sample.to]) {
            assert.ok(tick >= sample.start && tick < sample.start + frames && Number.isInteger(tick))
          }
        }
      }
    }
  assert.deepEqual(seen, new Set(clips))
})

test('a distant attack strikes at the moment its own blow falls, however slow that is', () => {
  const at = (into: number, blow: number) => {
    const m = crowdSample(0, 0, 0, 0, false, false, 0, 1.26 - into, 0, 0.04, undefined, undefined, { at: blow, end: 1.26 })
    return m.from + m.weight
  }
  assert.ok(Math.abs(at(0.54, 0.54) - at(0.76, 0.76)) < 1e-3)
  assert.ok(at(0.54, 0.76) < at(0.54, 0.54))
})

function pave(floor: Paving, y: number, width = 20) {
  const model = new T.PlaneGeometry(width, 30, 4, 6).rotateX(-Math.PI / 2).translate(0, y, 0)
  const original = model.index!.array.slice()
  floor.track(new T.Mesh(model))
  assert.ok(Math.abs(floor.height(1, 2, y - 0.1) - y) < 1e-5)
  assert.deepEqual(model.index!.array, original)
  return model
}

test('rendered paving follows slopes and the highest curb without lifting another level or retaining unloaded cells', () => {
  const surface = new Paving()
  const road = pave(surface, 0.073)
  const walk = pave(surface, 0.173, 4)
  const high = pave(surface, 6)
  const ramp = new T.PlaneGeometry(5, 18).rotateX(-Math.PI / 2 + 0.01).translate(7, 0.155, 0)
  surface.track(new T.Mesh(ramp))
  assert.ok(Math.abs(surface.height(0, 0, 0) - 0.173) < 1e-5)
  assert.ok(Math.abs(surface.height(7, 5, 0) - 0.105) < 1e-4)
  assert.equal(surface.height(30, 0, 0), 0)
  assert.equal(surface.height(1, 0, 4), 4)
  walk.dispose()
  assert.ok(Math.abs(surface.height(0, 0, 0) - 0.073) < 1e-5)
  road.dispose()
  assert.equal(surface.height(0, 0, 0), 0)
  high.dispose()
  ramp.dispose()
  assert.equal(surface.height(7, 5, 0), 0)
})

test('a crowd of 500 shares one indexed animated mesh with stable colors and no simulation displacement', () => {
  const street = new Paving()
  pave(street, 0.073)
  const p = { id: 'viewer', x: 0, y: 0, z: 85 } as Player
  const zombies = Array.from({ length: 500 }, (_, i) => ({
    id: String(i),
    speed: 1,
    x: (i % 20) - 10,
    y: 0,
    z: Math.floor(i / 20) - 12,
    yaw: 0,
    phase: i / 100,
    kind: 'shambler',
  }))
  const sim = { state: { players: { viewer: p }, zombies }, ground: () => 0 } as unknown as Simulation
  const horde = new Horde()
  horde.update(sim, p, 0, 0.05, undefined, 1, street)
  const meshes = horde.children.filter((o): o is T.InstancedMesh => o instanceof T.InstancedMesh)
  assert.equal(meshes.length, 1)
  const [mesh] = meshes
  assert.ok(mesh.geometry.index)
  assert.equal(mesh.count, 500)
  const { palette, region, skinWeight } = mesh.geometry.attributes
  // What a body has lost is packed above its look, and how warm it is behind the point.
  assert.equal(new Set(zombies.map((_, i) => Math.floor(palette.getW(i)) % 64)).size, looks)
  assert.equal(new Set(Array.from({ length: region.count }, (_, i) => region.getX(i))).size, 7)
  assert.ok(skinWeight.array.some((x) => x > 0 && x < 1))
  const instance = new T.Matrix4()
  mesh.getMatrixAt(0, instance)
  assert.ok(Math.abs(instance.elements[13] - 0.073) < 1e-5)
  assert.ok(zombies.every((z) => z.y === 0))
})

test('pavement contacts survive the first offscreen query and later camera turns', () => {
  const floor = new Paving()
  const mesh = floor.track(
    new T.Mesh(new T.PlaneGeometry(22, 240, 8, 120).rotateX(-Math.PI / 2).translate(0, 0.073, 0))
  )
  const view = new StreetVisibility()
  const camera = new T.PerspectiveCamera(68, 1, 0.045, 300)
  camera.position.y = 1.6
  for (const yaw of [0, Math.PI, 0]) {
    camera.rotation.y = yaw
    camera.updateMatrixWorld()
    view.begin(camera, [])
    cullDecor(mesh, view)
    assert.ok(mesh.geometry.drawRange.count < mesh.geometry.index!.count)
    for (let z = -116; z <= 116; z += 2) {
      assert.ok(Math.abs(floor.height(0, z, 0) - 0.073) < 1e-5)
    }
  }
})

test('close shoes and their contact shadows agree on a raised sidewalk and leave together at distance', () => {
  const street = new Paving()
  pave(street, 0.173)
  const p = { id: 'viewer', x: 0, y: 0, z: 4 } as Player
  const walker = { id: 'e4', kind: 'shambler', x: 0, z: 0, y: 0, phase: 0, speed: 0, yaw: 0 }
  const sim = {
    state: { players: { viewer: p }, zombies: [walker], vehicles: [], pickups: [] },
    ground: () => 0,
  } as unknown as Simulation
  const horde = new Horde()
  const shade = new Contacts()
  const matrix = new T.Matrix4()
  const draw = () => {
    horde.update(sim, p, 0, 1 / 60, undefined, 1, street)
    horde.updateMatrixWorld(true)
    shade.update(sim, p, new Map(), street, horde.soles)
    return horde.children.find(
      (item): item is T.SkinnedMesh => item.visible && item instanceof T.SkinnedMesh
    )
  }
  for (const distance of [4, 22, 6]) {
    p.z = distance
    const actor = draw()
    if (distance === 22) {
      assert.equal(actor, undefined)
      assert.equal(shade.count, 1)
      continue
    }
    assert.ok(actor)
    assert.equal(shade.count, 3)
    const point = new T.Vector3()
    let lowest = Infinity
    for (let j = 0; j < actor.geometry.attributes.position.count; j++) {
      actor.getVertexPosition(j, point).applyMatrix4(actor.matrixWorld)
      lowest = Math.min(lowest, point.y)
    }
    assert.ok(Math.abs(lowest - 0.173) < 0.006)
    for (const i of [1, 2]) {
      shade.getMatrixAt(i, matrix)
      assert.ok(Math.abs(matrix.elements[13] - lowest) < 0.02)
      assert.equal(shade.geometry.attributes.density.getX(i), 1)
    }
  }
  assert.equal(walker.y, 0)
})
