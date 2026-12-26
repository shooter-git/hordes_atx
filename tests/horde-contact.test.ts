import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { MeshStandardMaterial, SkinnedMesh, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { Horde } from '../src/horde'
import { bodyOf, furnish, readBodies } from '../src/infected'
import { campus, deputy, officer, trooper } from '../src/posts'
import { createSim, lobbyY } from '../src/sim'

// Test rendered skin, including hands and soles extending beyond a joint.
// The same pool is reused while switching between crawlers and upright actors.
test('near infected stay on stair treads and the garage ramp before and after falling', async () => {
  const sim = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['viewer'])
  const viewer = sim.state.players.viewer
  const horde = new Horde()
  const point = new Vector3()
  for (const name of ['ut', 'garage']) {
    const room = sim.access.find((a) => a.name === name)!
    Object.assign(viewer, { x: room.x, y: room.y, z: room.z + 3, inside: room.id })
    for (const kind of ['crawler', 'shambler', 'heavy'] as const) {
      for (const yaw of [0, Math.PI / 2, Math.PI]) {
        const z = room.z - room.d * 0.1 - (room.d * 0.4 - 1) * 0.51
        sim.state.zombies = []
        const actor = sim.spawn({ x: room.x, y: lobbyY(room, z), z }, room.id)
        Object.assign(actor, { kind, phase: 2, yaw })
        for (const dead of [0, 2.6]) {
          Object.assign(actor, { dead, hp: dead ? 0 : 90, speed: dead ? 0 : 1 })
          horde.update(sim, viewer, 1, 1 / 60)
          horde.updateMatrixWorld(true)
          const mesh = horde.children.find((o) => o.visible && o instanceof SkinnedMesh) as SkinnedMesh
          let lowest = Infinity
          for (let j = 0; j < mesh.geometry.attributes.position.count; j++) {
            mesh.getVertexPosition(j, point).applyMatrix4(mesh.matrixWorld)
            lowest = Math.min(lowest, point.y - lobbyY(room, point.z))
          }
          assert.ok(Math.abs(lowest) < 0.06, [name, kind, yaw, dead, lowest].join(' '))
        }
      }
    }
  }
})

// Runs last: from here on this file's crowd wears the sculpted bodies.
test('an officer shot dead indoors lies on the floor, not on his radio', async () => {
  await MeshoptDecoder.ready
  const file = readFileSync('public/models/infected/infected.bin')
  const all = readBodies(file.buffer.slice(file.byteOffset, file.byteOffset + file.length), false, MeshoptDecoder)
  furnish([...all].map(([name, b]) => [name, { ...b, material: new MeshStandardMaterial() }]))
  const sim = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')), ['viewer'])
  const viewer = sim.state.players.viewer,
    horde = new Horde(),
    point = new Vector3(),
    room = sim.access.find((a) => a.name === 'ut')!
  Object.assign(viewer, { x: room.x, y: room.y, z: room.z + 3, inside: room.id })
  let onGear = 0
  for (const look of [officer, deputy, trooper, campus]) {
    const { bare } = all.get(bodyOf(look))!
    for (const [k, way] of [[0, 3.4], [0, -2.6], [1.2, 0.5], [-1.2, -0.5]].entries()) {
      const z = room.z + 1
      sim.state.zombies = []
      const actor = sim.spawn({ x: room.x, y: lobbyY(room, z), z }, room.id)
      Object.assign(actor, { id: 'floor' + look + k, kind: 'shambler', look, yaw: k * 1.3, dead: 0, hp: 90, speed: 0 })
      // Only he is about: those before him lie where they fell.
      Object.assign(sim, { awake: sim.state.zombies })
      horde.update(sim, viewer, 3, 1 / 60)
      // The end of his fall, frame by frame, until he lies still.
      for (let dead = 2.4; dead < 2.7; dead += 1 / 60) {
        Object.assign(actor, { hp: 0, dead, fell: { x: way[0], z: way[1], up: 0, part: 'torso' } })
        horde.update(sim, viewer, 3, 1 / 60)
      }
      horde.updateMatrixWorld(true)
      const [mesh, ...more] = horde.children.filter((o) => o.visible && o instanceof SkinnedMesh) as SkinnedMesh[]
      assert.ok(mesh.userData.sculpted && !more.length)
      let body = Infinity,
        gear = Infinity // the lowest of each over the floor
      for (let j = 0; j < mesh.geometry.attributes.position.count; j++) {
        mesh.getVertexPosition(j, point).applyMatrix4(mesh.matrixWorld)
        const high = point.y - lobbyY(room, point.z)
        if (j < bare) body = Math.min(body, high)
        else gear = Math.min(gear, high)
      }
      assert.ok(Math.abs(body - 0.003) < 0.004, [look, k, body].join(' '))
      if (gear < 0) onGear++
    }
  }
  assert.ok(onGear > 0, 'none fell on his gear, so this shows nothing')
})
