import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { type Mesh, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { openArsenal } from '../src/arsenal'
import { assemble, decodeFleet, install, panesOf, sources, without } from '../src/fleetModel'
import { berths, lap, seated } from '../src/seating'
import type { Player, Vehicle } from '../src/sim'
import { readSurvivors, Survivor, useSurvivors, type Scene } from '../src/survivors'
import { windowOf } from '../src/windows'

const open = (path: string) => {
  const f = readFileSync(path)
  return f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer
}
await MeshoptDecoder.ready
useSurvivors(readSurvivors(open('public/models/survivors/survivors.bin'), MeshoptDecoder), new ActorLight())
openArsenal(open('public/models/arsenal/arsenal.bin'), MeshoptDecoder)
const file = (entry: string) => {
  const [name, part] = entry.split('!')
  return without(decodeFleet(open(`public/models/fleet/${name}.bin`), MeshoptDecoder), part)
}
for (const [name, list] of Object.entries(sources)) install(name, assemble(list.map(file)))
const closed = Object.keys(sources).filter((name) => berths({ name } as Vehicle).some((b) => !b.open))

/** Someone settled in a seat, facing so many degrees to the side their window is on. */
function sit(name: string, berth: number, item: string, degrees: number, aim: boolean) {
  const side = Math.sign(berths({ name } as Vehicle)[berth].at[2])
  const v = { id: 'v', name, x: 0, y: 0, z: 0, yaw: 0, hp: 100, driver: 'd', speed: 0, riders: ['p'] } as unknown as Vehicle
  const p = { id: 'p1', x: 0, y: 0, z: 0, yaw: (side * degrees * Math.PI) / 180, pitch: 0, hp: 100, role: 'runner', gear: [{ name: item, ammo: 5, reserve: 5 }], slot: 0, aim, reload: 0, cooldown: 0, seat: 'v', berth, inside: '', speed: 0 } as unknown as Player
  Object.assign(p, seated(v, p))
  const s = new Survivor(p)
  for (let i = 0; i < 36; i++) s.update(p, { dt: 1 / 25, events: [], away: 3, small: false, level: 0, floor: () => 0, craft: v, seat: lap(v, p) } as unknown as Scene)
  s.updateMatrixWorld(true)
  return { s, side }
}

for (const [half, names] of [closed.filter((_, i) => i % 2), closed.filter((_, i) => !(i % 2))].entries())
  test(`out of a car's window go arms and weapons, and never through its door (${half + 1})`, () => {
    for (const name of names)
      for (const [berth, b] of berths({ name } as Vehicle).entries()) {
        if (b.open) continue
        const panes = panesOf(name)!,
          own = panes[windowOf(panes, b.at[0], b.at[2])],
          skin = Math.max(Math.abs(own.lo[0]), Math.abs(own.hi[0])),
          sill = own.lo[1]
        for (const item of ['Rifle', 'Pistol', 'Crossbow', 'Compound bow', 'Cinder block', 'Fire axe'])
          for (const [degrees, aim] of [[90, true], [90, false], [130, true], [40, false]] as const) {
            const { s, side } = sit(name, berth, item, degrees, aim),
              what = `${name} seat ${berth}, ${item} at ${degrees}${aim ? ', aimed' : ''}`
            // How far below the window the line from one to the other goes through the door.
            const below = (a: Vector3, c: Vector3) => {
              const from = a.x * side - skin,
                to = c.x * side - skin
              return from * to > 0 ? -1 : sill - (a.y + ((c.y - a.y) * from) / (from - to || 1e-9))
            }
            const at = (q: Vector3) => s.localToWorld(q.clone())
            for (const i of [0, 1]) {
              const [shoulder, elbow, wrist] = [at(s.joints.shoulder[i]), at(s.joints.elbow[i]), at(s.joints.wrist[i])]
              assert.ok(below(shoulder, elbow) < 0.01 && below(elbow, wrist) < 0.01, `${what}: arm ${i} through the door`)
              assert.ok(s.joints.gap[i] < 0.012, `${what}: hand ${i} is off it by ${s.joints.gap[i]}`)
            }
            const mesh = s.arms.getObjectByName('weapon') as Mesh,
              place = mesh.geometry.attributes.position,
              index = mesh.geometry.index!.array,
              points = Array.from({ length: place.count }, (_, i) => new Vector3().fromBufferAttribute(place, i).applyMatrix4(mesh.matrixWorld))
            let worst = -1
            for (let t = 0; t < index.length; t += 3) for (const k of [0, 1, 2]) worst = Math.max(worst, below(points[index[t + k]], points[index[t + ((k + 1) % 3)]]))
            assert.ok(worst < 0.02, `${what}: ${(worst * 100).toFixed(1)} cm through the door`)
            s.dispose()
          }
      }
  })
