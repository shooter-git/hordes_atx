// The Brood, its crawlers and the Drowned as shipped: their bodies hold
// together through every move, at every stage and at both ends of the detail.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { makeBeast } from '../src/creatures/beast'
import { broodMoves } from '../src/creatures/broodMind'
import { broodlingMoves } from '../src/creatures/broodlingMind'
import { broodSpecies } from '../src/creatures/brood'
import { broodlingSpecies } from '../src/creatures/broodling'
import { drownedSpecies } from '../src/creatures/drowned'
import { drownedMoves } from '../src/creatures/drownedMind'
import { flesh, plainDetail } from '../src/creatures/flesh'
import type { Scene } from '../src/creatures/menagerie'
import { Mess } from '../src/creatures/mess'
import { readForms, type Model } from '../src/creatures/model'
import { Wake } from '../src/creatures/wake'
import { createSim, lobbyY, type Zombie } from '../src/sim'
import type { World } from '../src/world'

const field: World = {
  buildings: [{ id: 'hall', h: 50, p: [[-60, -12], [-40, -12], [-40, 12], [-60, 12]] }],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
const light = new ActorLight()
async function model(file: string): Promise<Model> {
  await MeshoptDecoder.ready
  const bytes = readFileSync(`public/models/creatures/${file}.bin`)
  const forms = readForms(new Uint8Array(bytes).buffer, MeshoptDecoder)
  const map = new T.Texture(), detail = { value: plainDetail() }
  return { forms, dress: (form) => flesh({ map, normalMap: map, detail }, light, forms.get(form)!.pores), undress: () => {} }
}
/** How far a posed body reaches, over a sample of its points. */
function reach(object: T.Object3D) {
  object.updateMatrixWorld(true)
  const box = new T.Box3(), v = new T.Vector3()
  object.traverseVisible((o) => {
    if (!(o instanceof T.SkinnedMesh)) return
    const p = o.geometry.attributes.position
    for (let i = 0; i < p.count; i += 23) box.expandByPoint(o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld))
  })
  return box
}

for (const [species, moves, kind, tris] of [
  [broodSpecies, broodMoves, 'brood', [60000, 24000, 8000]],
  [broodlingSpecies, broodlingMoves, 'crawler', [12000, 6000, 3000]],
  [drownedSpecies, drownedMoves, 'drowned', [60000, 22000, 8000]],
] as const)
  test(`${species.file}: every move at every stage`, async () => {
    const m3 = await model(species.file)
    for (const form of m3.forms.values()) form.levels.forEach((g, i) => assert.ok(g.index!.count / 3 <= tris[i], `level ${i}`))
    const sim = await createSim(field, ['one'])
    const s = sim.state, p = s.players.one, room = sim.access.find((a) => a.id === 'hall')!
    s.zombies = []
    s.vehicles = []
    const wet = kind === 'drowned', z = room.z - room.d * 0.32
    const at = wet ? { x: -1350, y: -1.3, z: 1325 } : { x: room.x, y: lobbyY(room, z), z }
    const m: Zombie = sim.spawn(at, wet ? '' : room.id, kind)
    if (kind === 'crawler') m.mother = 'x'
    m.yaw = Math.PI
    m.beast = makeBeast(m.id)
    Object.assign(p, wet ? { x: at.x, z: at.z + 2, y: -0.7 } : { x: at.x, z: at.z + 5, y: lobbyY(room, at.z + 5), inside: room.id })
    const view = species.make(m3, m)
    const scene: Scene = {
      sim, player: p, quality: 2, dt: 1 / 30, day: 1, eye: new T.Vector3(p.x, p.y + 1.6, p.z), mess: new Mess(), wake: new Wake(), lean: new Map(), gloom: { glow: 0.6 }, world: new T.Group(),
      floor: (q) => (wet ? -3 : lobbyY(room, q.z)), cue: () => {},
    }
    const problems: string[] = []
    for (const phase of [0, 1, 2])
      for (const [i, move] of moves.entries()) {
        const dies = move.name.startsWith('die')
        Object.assign(m, at, { hp: dies ? 0 : 200, dead: 0 })
        Object.assign(m.beast, { phase, move: i, t: 0, aim: 'one', to: { x: p.x, y: p.y, z: p.z }, gone: phase === 2 ? 5 : 0, wounds: Array(8).fill(phase / 3) })
        // The one that sinks is soon out of sight.
        const long = move.name === 'die-sink' ? 1 : Math.min(move.time || 2, 9)
        for (let t = 0; t < long; t += 1 / 30) {
          m.beast.t = t
          if (dies) m.dead = t
          view.update(m, scene)
        }
        const box = reach(view.object), size = box.getSize(new T.Vector3())
        // The Brood's sacs are all over its lobby.
        const far = kind === 'brood' ? Math.max(room.w, room.d) + 0.5 : 3.6
        if (!(size.length() > 0.2) || ![...box.min.toArray(), ...box.max.toArray()].every(Number.isFinite)) problems.push(`${move.name}/${phase}: lost ${size.toArray()}`)
        else if (Math.max(size.x, size.y, size.z) > far) problems.push(`${move.name}/${phase}: stretched to ${size.toArray().map((x) => x.toFixed(1))}`)
      }
    assert.deepEqual(problems, [])
    view.dispose()
  })
