import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { SkinnedMesh, Vector3 } from 'three'
import { Horde } from '../src/horde'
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
