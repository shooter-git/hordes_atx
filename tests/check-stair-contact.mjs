// Full-vertex review across two interior floor profiles. The faster
// horde-contact unit test covers a smaller set of poses inside the unit suite.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, SkinnedMesh } from 'three'
import { createSim, lobbyY } from '../src/sim.ts'
import { Horde } from '../src/horde.ts'
const world = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const sim = await createSim(world, ['watch'])
const observer = sim.state.players.watch
const horde = new Horde()
const v = new Vector3()
let n = 0,
  clipping = 0,
  floating = 0
function check(extra) {
  const directions = extra ? [0, 37, 61, 90, 118, 180, 213, 249, 270] : [0, 90, 180, 270]
  const fractions = extra
    ? [0.03, 0.21, 0.301, 0.489, 0.51, 0.69, 0.91, 0.96]
    : [0.03, 0.21, 0.51, 0.69, 0.96]
  for (const name of ['ut', 'garage']) {
    const room = sim.access.find((a) => a.name === name)
    assert.ok(room)
    Object.assign(observer, { x: room.x, y: room.y, z: room.z + 3, inside: room.id })
    const actor = sim.spawn({ x: room.x, y: room.y, z: room.z }, room.id)
    sim.state.zombies = [actor]
    for (const [kind, dead] of [
      ['crawler', 0],
      ['crawler', 2.6],
      ['shambler', 2.6],
      ['heavy', 2.6],
      ['runner', 2.6],
      ['shambler', 0],
      ...(extra
        ? [
            ['heavy', 0],
            ['runner', 0],
          ]
        : []),
    ]) {
      for (const fraction of fractions)
        for (const angle of directions) {
          const yaw = (angle * Math.PI) / 180
          const z = room.z - room.d * 0.1 - (room.d * 0.4 - 1) * fraction
          Object.assign(actor, {
            z,
            y: lobbyY(room, z),
            id: 'probe' + n++,
            kind,
            yaw,
            phase: fraction * 4,
            hp: dead ? 0 : 100,
            dead,
            speed: dead ? 0 : 1,
          })
          horde.update(sim, observer, 1, 1 / 60)
          horde.updateMatrixWorld(true)
          const mesh = horde.children.find((o) => o.visible && o instanceof SkinnedMesh)
          assert.ok(mesh)
          let min = Infinity
          for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
            mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld)
            min = Math.min(min, v.y - lobbyY(room, v.z))
          }
          assert.ok(Math.abs(min) <= 0.05, JSON.stringify({ name, kind, dead, fraction, yaw, min }))
          clipping = Math.max(clipping, -min)
          floating = Math.max(floating, min)
        }
    }
  }
}
check(false)
check(true)
console.log({ sampledPoses: n, maximumPenetrationM: clipping, maximumGapM: floating })
