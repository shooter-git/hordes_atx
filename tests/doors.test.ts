import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { Group, type Mesh, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { openArsenal } from '../src/arsenal'
import type { Dent } from '../src/dents'
import { seats } from '../src/fleet'
import { assemble, decodeFleet, install, panesOf, sources, without } from '../src/fleetModel'
import { berths, lap, seated } from '../src/seating'
import { hulls, type Player, type Vehicle } from '../src/sim'
import { finish } from '../src/fleetShade'
import { SoftBody } from '../src/softBody'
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

/** Someone settled in a seat, facing so many degrees to the side their window is
 * on; with no seat they drive. */
function sit(name: string, berth: number | undefined, item: string, degrees: number, aim: boolean, metal?: SoftBody) {
  const drives = berth === undefined
  const v = { id: 'v', name, x: 0, y: 0, z: 0, yaw: 0, hp: 100, driver: drives ? 'p1' : 'd', speed: 0, riders: drives ? [] : ['p1'] } as unknown as Vehicle
  const side = Math.sign((drives ? seats[name][2] : berths(v)[berth].at[2]) ?? 0)
  const p = { id: 'p1', x: 0, y: 0, z: 0, yaw: (side * degrees * Math.PI) / 180, pitch: 0, hp: 100, role: 'runner', gear: [{ name: item, ammo: 5, reserve: 5 }], slot: 0, aim, reload: 0, cooldown: 0, inside: '', speed: 0, ...(drives ? { vehicle: 'v' } : { seat: 'v', berth }) } as unknown as Player
  if (!drives) Object.assign(p, seated(v, p))
  const model = new Group()
  model.userData.fleet = { bent: metal && { body: metal } }
  const s = new Survivor(p)
  for (let i = 0; i < 36; i++) s.update(p, { dt: 1 / 25, events: [], away: 3, small: false, level: 0, floor: () => 0, craft: v, model, seat: drives ? seats[name] : lap(v, p) } as unknown as Scene)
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

// Hit from the side as hard as can be, and by what a small lorry does at 40 mph.
const blows: [string, Dent[3], Dent[4]][] = [
  ['a wall', 990, 'wall'],
  ['a car', 80, 'wall'],
  ['a post', 400, 'post'],
  ['a blast', 700, 'blast'],
]
for (const [what, harm, by] of blows)
  test(`nor through a door that ${what} has pushed in, nor does it reach them`, () => {
    for (const name of closed)
      for (const [berth, b] of [[undefined, { at: seats[name], open: false }], ...berths({ name } as Vehicle).entries()] as const) {
        // Nobody sits by the door in the middle.
        if (b.open || !b.at[2]) continue
        const panes = panesOf(name)!,
          own = panes[windowOf(panes, b.at[0], b.at[2])],
          side = Math.sign(own.lo[0]),
          skin = Math.max(Math.abs(own.lo[0]), Math.abs(own.hi[0])),
          metal = new SoftBody(name, hulls[name])
        metal.take([[Math.round(side * hulls[name][0] * 10), Math.round(-b.at[0] * 10), 6, harm, by, side > 0 ? 27 : 9]], true)
        metal.catchUp()
        const pushed = -metal.moved(side * skin, own.lo[1], -b.at[0])[0] * side
        assert.ok(pushed > 0.02 && pushed < 0.4, `${name}: the door goes in ${pushed}`)
        for (const [item, degrees, aim] of berth === undefined ? ([['Pistol', 0, false]] as const) : ([['Rifle', 90, true], ['Fire axe', 40, false]] as const)) {
          const { s } = sit(name, berth, item, degrees, aim, metal),
            who = `${name} ${berth === undefined ? 'driver' : 'seat ' + berth}, ${item}`,
            at = (q: Vector3) => s.localToWorld(q.clone()),
            out = (q: Vector3) => q.x * side - skin - metal.moved(side * skin, own.lo[1], q.z)[0] * side
          for (const i of [0, 1]) {
            const [shoulder, elbow, wrist] = [at(s.joints.shoulder[i]), at(s.joints.elbow[i]), at(s.joints.wrist[i])]
            assert.ok(Math.max(out(shoulder), out(at(s.joints.hip[i]))) < -0.12, `${who}: the door is ${-out(shoulder)} from them`)
            assert.ok(s.joints.gap[i] < 0.012, `${who}: hand ${i} is off it by ${s.joints.gap[i]}`)
            for (const [a, c] of [[shoulder, elbow], [elbow, wrist]]) {
              const from = out(a),
                k = from / (from - out(c) || 1e-9)
              if (k <= 0 || k >= 1) continue
              const p = a.clone().lerp(c, k)
              assert.ok(p.y > own.lo[1] + metal.moved(side * skin, own.lo[1], p.z)[1] - 0.01, `${who}: arm ${i} through the door`)
            }
          }
          s.dispose()
        }
      }
  })

test('the dark inside of a door bends with it and does not come through', () => {
  for (const name of closed) {
    const g = assemble(sources[name].map(file)).parked[0],
      { position, surf } = g.attributes,
      { start, count } = g.drawRange,
      corners = [new Vector3(), new Vector3(), new Vector3()]
    let seen = 0
    for (let t = start; t < start + count; t += 3) {
      corners.forEach((q, k) => q.fromBufferAttribute(position, g.index!.getX(t + k)))
      if (surf.getX(g.index!.getX(t)) !== finish('panel')) continue
      seen++
      for (const k of [0, 1, 2]) assert.ok(corners[k].distanceTo(corners[(k + 1) % 3]) < 0.31, `${name}: a stiff piece ${corners.map((q) => q.toArray().map((n) => n.toFixed(2))).join(' | ')}`)
    }
    assert.ok(seen > 20, `${name}: its doors have an inside`)
  }
})
