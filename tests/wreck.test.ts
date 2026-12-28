import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { packZombies, unpackZombies } from '../src/ats/wire'
import { handOf, styleOf } from '../src/attacks'
import { gone, milky, stature, wreck } from '../src/wreck'
import { clips, frames, slump, stumps } from '../src/crowd'
import { Eyeshine, pairs, shine } from '../src/eyeshine'
import { Horde } from '../src/horde'
import { gesture, sculptedBones, wear } from '../src/infected'
import { build, type Kind, type Player, type Simulation, type Zombie } from '../src/sim'

const ids = Array.from({ length: 900 }, (_, i) => 'e' + (i + 1))
const legs = gone.leftShin | gone.rightShin | gone.leftLeg | gone.rightLeg

test('heights differ, and one shot down into a crawler keeps its own', () => {
  const tall = ids.map((id) => stature({ id, kind: 'shambler' }))
  assert.ok(Math.min(...tall) >= 0.94 && Math.max(...tall) <= 1.08)
  assert.ok(Math.max(...tall) - Math.min(...tall) > 0.13)
  for (const id of ids.slice(0, 60)) assert.equal(build({ id, kind: 'shambler' }).scale, build({ id, kind: 'crawler' }).scale)
  assert.equal(build({ id: 'e1', kind: 'heavy' }).scale, 1.27)
  // Without an id, as things that only ask for a kind's size do.
  assert.equal(build({ kind: 'shambler' }).scale, 1)
})

test('nobody crawls on two good legs, and no walker lacks the arm that hurts', () => {
  let short = 0
  for (const id of ids) {
    assert.ok(wreck({ id, kind: 'crawler' }, 0).lost & legs, id)
    assert.equal(wreck({ id, kind: 'heavy' }, 0).lost, 0)
    // Its legs shot away, it keeps the arms it had and grows none back.
    assert.equal(wreck({ id, kind: 'crawler' }, 0).lost & ~legs, wreck({ id, kind: 'shambler' }, 0).lost, id)
    for (const kind of ['shambler', 'runner'] as Kind[]) {
      const { lost } = wreck({ id, kind }, 1)
      if (!lost) continue
      if (kind === 'shambler') short++
      assert.ok(!(lost & legs))
      assert.ok(['claw', 'swipe', 'rake'].includes(styleOf({ id, kind })), id)
      assert.ok(!(lost & (handOf({ id }) > 0 ? gone.rightForearm | gone.rightHand : gone.leftForearm | gone.leftHand)), id)
    }
  }
  assert.ok(short > ids.length * 0.1 && short < ids.length * 0.25, String(short))
})

test("a friend's page draws the same body from what it is sent, also one eating", () => {
  const list = ids.slice(0, 40).map((id, i) => ({ id, kind: i % 3 ? 'shambler' : 'crawler', x: 1, y: 0, z: 2, yaw: 0, hp: 50, dead: 0, speed: 1, attack: 0, climb: 0, alert: 0, hit: 0, phase: 0, legs: 60, meal: i % 2 ? 'x' : undefined }) as unknown as Zombie)
  const sent = unpackZombies(packZombies(list))
  list.forEach((m, i) => assert.deepEqual(wreck(sent[i] as Zombie, 2), wreck(m, 2)))
})

// A body standing as `pose` in src/horde.ts leaves it, before its wreck.
function standing() {
  const bones = sculptedBones(0.205),
    mesh = new T.SkinnedMesh(new T.BufferGeometry(), new T.MeshBasicMaterial())
  mesh.add(bones[0])
  mesh.bind(new T.Skeleton(bones))
  mesh.userData = { shoulder: 0.205, dyes: [] }
  return mesh
}
function pose(mesh: T.SkinnedMesh, gait: number) {
  const b = mesh.skeleton.bones
  b[0].position.y = 0.881
  b[1].rotation.set(-0.24, 0, 0.07)
  b[2].rotation.set(0.2, 0, 0.18 - gait * 0.15)
  for (const i of [3, 7]) {
    b[i].rotation.set(0.34, 0, 0)
    b[i + 1].rotation.x = 0.43
  }
}

test('however the body hangs, its head stays where a shot at it counts', () => {
  const mesh = standing(),
    head = new T.Vector3()
  for (const kind of ['shambler', 'runner', 'heavy'] as Kind[])
    for (const id of ids)
      for (const gait of [0, 1, 2]) {
        pose(mesh, gait)
        wear(mesh, wreck({ id, kind }, gait), 1, 1, false)
        mesh.updateMatrixWorld(true)
        head.set(0, 0.14, -0.02).applyMatrix4(mesh.skeleton.bones[2].matrixWorld)
        assert.ok(head.y > 1.34, `${kind} ${id} ${gait} ${head.y}`)
        assert.ok(Math.hypot(head.x, head.z) < 0.35, `${kind} ${id} ${gait} ${head.x} ${head.z}`)
        // Over the feet, or a shot at a head hung to one side goes past it.
        assert.ok(Math.abs(head.x) < 0.17, `${kind} ${id} ${gait} ${head.x}`)
      }
})

test('a walk beyond the first three still has a posture', () => {
  for (const gait of [3, 4, 5]) assert.deepEqual(wreck({ id: 'e7', kind: 'shambler' }, gait), wreck({ id: 'e7', kind: 'shambler' }, gait - 3))
})

test('a walk that stoops or turns a foot out by itself keeps its own, and so does one on its knees', () => {
  const mesh = standing(),
    b = mesh.skeleton.bones
  let stooped = 0
  for (const id of ids) {
    const w = wreck({ id, kind: 'shambler' }, 4)
    // Bent as a lurching walk bends it (src/gaits.ts): no further. Upright, it stoops as ever.
    pose(mesh, 1)
    b[1].rotation.x = -0.7
    b[11].rotation.y = 0.17
    b[12].rotation.y = -0.665
    wear(mesh, w, 1, 1, false)
    if (w.bend < 0) assert.equal(b[1].rotation.x, -0.7, id)
    assert.equal(b[12].rotation.y, -0.665, id)
    // Turned a little by the walk, the two add up, but to no more than a wreck alone may.
    assert.ok(Math.abs(b[11].rotation.y) <= 0.75, id)
    assert.ok(Math.abs(b[11].rotation.y - 0.17 - w.toes[0] * 0.66) < 1e-9, id)
    pose(mesh, 1)
    b[11].rotation.y = b[12].rotation.y = 0
    wear(mesh, w, 1, 1, false)
    if (w.bend < -0.2) stooped++
    assert.ok(Math.abs(b[1].rotation.x - (-0.24 + w.bend)) < 1e-9, id)
    assert.ok(Math.abs(b[12].rotation.y + w.toes[1]) < 1e-9, id)
    // Kneeling to feed, the pose is not its walk's to change.
    pose(mesh, 1)
    const before = [1, 2, 3, 7, 11, 12].flatMap((i) => b[i].rotation.toArray())
    wear(mesh, w, 1, 0, false, false)
    assert.deepEqual([1, 2, 3, 7, 11, 12].flatMap((i) => b[i].rotation.toArray()), before, id)
  }
  assert.ok(stooped > ids.length * 0.3)
  // The distant ones hang their heads in the later walks as in the first three.
  for (const name of clips.filter((n) => ['walk', 'limp', 'drag', 'lurch'].includes(n))) {
    const far = Array.from({ length: 13 }, () => new T.Bone())
    slump(far, name)
    assert.ok(Math.abs(far[2].rotation.z) > 0.2, name)
  }
})

test('a crawler lies on the road, with no toes left to hold it up', () => {
  const horde = new Horde(),
    viewer = { id: 'v', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 } as Player,
    m = { id: 'e7', kind: 'crawler', x: 0, y: 0, z: -4, yaw: Math.PI, speed: 0.8, phase: 0, dead: 0 }
  const sim = { state: { zombies: [m], players: { v: viewer } }, ground: () => 0 } as unknown as Simulation,
    at = new T.Vector3()
  for (let step = 0; step < 24; step++) {
    m.z += 0.05
    horde.update(sim, viewer, 2, 1 / 20)
    const mesh = horde.children.find((o): o is T.SkinnedMesh => o instanceof T.SkinnedMesh && o.visible)!
    mesh.updateMatrixWorld(true)
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes
    const low = [Infinity, Infinity]
    for (let i = 0; i < position.count; i++) {
      const bone = skinIndex.getX(i)
      if (skinWeight.getX(i) < 0.9 || ![4, 5, 8, 9].includes(bone)) continue
      const k = bone % 4 ? 0 : 1
      low[k] = Math.min(low[k], mesh.getVertexPosition(i, at).applyMatrix4(mesh.matrixWorld).y)
    }
    const [thigh, hand] = low
    assert.ok(thigh > -0.05 && thigh < 0.045, `thigh ${thigh}`)
    assert.ok(hand > -0.05 && hand < 0.045, `hand ${hand}`)
  }
})

test('a body on loan from the pool carries nothing over from its last owner', () => {
  const used = standing(),
    fresh = standing()
  const state = (m: T.SkinnedMesh) => m.skeleton.bones.flatMap((b) => [...b.position.toArray(), ...b.scale.toArray(), ...b.quaternion.toArray()])
  const put = (m: T.SkinnedMesh, id: string, kind: Kind) => {
    pose(m, 1)
    gesture(m.skeleton.bones, 0.3, 1, 0.2, 0, false, kind === 'crawler')
    wear(m, wreck({ id, kind }, 1), 1, 1, kind === 'crawler')
  }
  for (const id of ids.slice(0, 80)) put(used, id, 'shambler')
  // Feet are the contact solver's, which this stands in for.
  for (const m of [used, fresh]) for (const i of [11, 12]) m.skeleton.bones[i].rotation.set(0, 0, 0)
  put(used, 'e7', 'crawler')
  put(fresh, 'e7', 'crawler')
  assert.deepEqual(state(used), state(fresh))
  // An attack takes the whole body over.
  const b = wreck({ id: ids.find((id) => wreck({ id, kind: 'shambler' }, 1).tilt < -0.4)!, kind: 'shambler' }, 1)
  pose(used, 1)
  const before = used.skeleton.bones[2].rotation.z
  wear(used, b, 1, 0, false)
  assert.equal(used.skeleton.bones[2].rotation.z, before)
})

test('eyes shine only in the dark, at you, from beyond arm’s length to thirty metres', () => {
  assert.equal(shine(10, 1, 1, 0), 0)
  assert.equal(shine(31, 1, 1, 1), 0)
  assert.equal(shine(2, 1, 1, 1), 0)
  assert.equal(shine(10, 0.3, 1, 1), 0)
  assert.ok(shine(10, 1, 1, 1) > 0.9)
  assert.ok(shine(10, 1, 0, 1) > 0 && shine(10, 1, 0, 1) < 0.2)
  // Seen before the body is, but fainter the further off.
  assert.ok(shine(24, 1, 1, 1) > 0.3 && shine(24, 1, 1, 1) < 0.6)
})

test('a dark street shows a pair for each body facing you, near or far, at the height of its head', () => {
  const horde = new Horde(),
    viewer = { id: 'v', x: 0, y: 0, z: 0, yaw: 0, pitch: 0 } as Player
  const zombies = Array.from({ length: 60 }, (_, i) => ({ id: ids[i], kind: i % 9 ? 'shambler' : 'crawler', x: (i % 7) - 3, y: 0, z: -6 - (i % 16), yaw: i === 5 ? 0 : Math.PI, speed: 1, phase: i, dead: i === 4 ? 1 : 0 }))
  const sim = { state: { zombies, players: { v: viewer } }, ground: () => 0 } as unknown as Simulation
  const eyes = horde.children.find((o): o is Eyeshine => o instanceof Eyeshine)!
  horde.menagerie.day = 1
  horde.update(sim, viewer, 2, 1 / 60)
  assert.equal(eyes.geometry.instanceCount, 0)
  // By day in a dark garage the headlamp is on, and they show.
  const company = { events: [], model: () => undefined, seat: () => undefined }
  horde.update(sim, viewer, 2, 1 / 60, undefined, 1, undefined, { ...company, lamp: 1 })
  assert.ok(eyes.geometry.instanceCount > 40)
  horde.update(sim, viewer, 2, 1 / 60, undefined, 1, undefined, { ...company, lamp: 0 })
  assert.equal(eyes.geometry.instanceCount, 0)
  horde.menagerie.day = 0
  horde.update(sim, viewer, 2, 1 / 60)
  const n = eyes.geometry.instanceCount
  assert.ok(n > 40 && n < 59, String(n))
  const at = eyes.geometry.attributes.middle
  for (let i = 0; i < n; i++) assert.ok(at.getY(i) > 0.15 && at.getY(i) < 1.9, String(at.getY(i)))
  assert.ok(Array.from({ length: n }, (_, i) => at.getY(i)).filter((y) => y > 1.3).length > n * 0.7)
  // One with a single milky eye shows one point brighter than the other.
  const one = Array.from({ length: n }, (_, i) => eyes.geometry.attributes.across.getW(i)).filter((w) => w < 1).length
  assert.ok(one > 0 && one < n * 0.5, String(one))
  assert.equal(new Set(ids.map((id) => milky(wreck({ id, kind: 'shambler' }, 0).seed))).size, 3)
  horde.update(sim, viewer, 0, 1 / 60)
  assert.ok(eyes.geometry.instanceCount <= pairs[0])
  // More than Low can show, the far ones first in the list: the nearest are shown.
  const many = Array.from({ length: 60 }, (_, i) => ({ ...zombies[1], id: ids[i], x: 0, z: -29 + i * 0.2 }))
  horde.update({ state: { zombies: many, players: { v: viewer } }, ground: () => 0 } as unknown as Simulation, viewer, 0, 1 / 60)
  assert.equal(eyes.geometry.instanceCount, pairs[0])
  assert.ok(Array.from({ length: pairs[0] }, (_, i) => at.getZ(i)).every((z) => z > -24), String(Array.from({ length: pairs[0] }, (_, i) => at.getZ(i).toFixed(1))))
  // Six ends for the distant crowd's losses, in range of its corners.
  const far = horde.children.find((o): o is T.InstancedMesh => o instanceof T.InstancedMesh)!
  assert.equal(stumps.length, 6)
  assert.ok(stumps.every((v) => v < far.geometry.attributes.position.count))
  // A glance for every frame of every clip, the falls and the later walks too.
  assert.equal(clips.length * frames, 480)
})
