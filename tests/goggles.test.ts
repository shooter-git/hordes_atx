import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test, { after } from 'node:test'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { arsenal, closeArsenal } from '../src/arsenal'
import { Sound } from '../src/audio'
import { browTime } from '../src/brow'
import bank from '../src/data/sfx.json'
import { Hands } from '../src/hands'
import { gogglesCase } from '../src/kitArt'
import { goggles } from '../src/lamp'
import type { Nerves } from '../src/nerves'
import { people, personOf } from '../src/people'
import type { Player, Sfx, Simulation, Zombie } from '../src/sim'
import { readSurvivors, Survivor, useSurvivors, type Scene } from '../src/survivors'
import { openGear, openModels } from './armoury'

await openModels()
await openGear()
after(closeArsenal)
const file = readFileSync('public/models/survivors/survivors.bin')
const parts = readSurvivors(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer, MeshoptDecoder)
useSurvivors(parts, new ActorLight())

const idOf = (who: number) => {
  for (let i = 0; ; i++) if (personOf('p' + i).index === who) return 'p' + i
}
const frame = 1 / 60
const someone = (o: object = {}) =>
  ({ id: 'someone', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, role: 'runner', gear: [{ name: 'Rifle', ammo: 5, reserve: 40 }], slot: 0, aim: false, reload: 0, cooldown: 0, speed: 0, vy: 0, vehicle: '', inside: '', roof: '', ...o }) as unknown as Player
type Worn = T.Mesh & { down?: number }
const visorOf = (s: Survivor) => s.getObjectByName('goggles') as Worn
function see(s: Survivor, p: Player, seconds: number, o: Partial<Scene> = {}) {
  for (let i = 0; i < Math.round(seconds / frame); i++) s.update(p, { dt: frame, events: [], away: 3, small: false, level: 0, floor: () => 0, ...o } as Scene)
  s.updateMatrixWorld(true)
  return visorOf(s)
}
const corners = (m: T.Mesh, to: T.Matrix4) => {
  const p = m.geometry.getAttribute('position')
  return Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(to))
}

// ---- The model ---------------------------------------------------------------
test('the case stands open on the ground inside its footprint, without the pair that is worn', () => {
  const o = gogglesCase(), box = new T.Box3().setFromObject(o), [w, d] = o.userData.footprint
  assert.ok(Math.abs(box.min.y) < 0.004 && box.max.y > 0.18 && box.max.y < 0.3, 'top ' + box.max.y)
  assert.ok(box.max.x - box.min.x < w + 0.01 && box.max.z - box.min.z < d + 0.03, JSON.stringify(box))
  let seen = 0
  o.traverse((m) => {
    assert.notEqual(m.name, 'tubes')
    if (m.name === 'case') seen++
  })
  assert.equal(seen, 2, 'near and far')
})

test('the cups sit a millimetre or more before every face, and nothing else touches it', () => {
  for (const [who] of people.entries()) {
    const s = new Survivor(someone({ id: idOf(who), role: '', goggles: 'down' }))
    for (const small of [false, true]) {
      const visor = see(s, someone({ id: idOf(who), role: '', goggles: 'down' }), frame, { small }),
        g = s.body.geometry, at = g.getAttribute('position'), kind = g.getAttribute('kind'), index = g.index!,
        joint = new T.Vector3(...parts.people[who].bones[2])
      visor.updateMatrix()
      const worn = corners(visor, visor.matrix),
        face: T.Triangle[] = []
      for (let i = 0; i < index.count; i += 3) {
        const c = [0, 1, 2].map((k) => index.getX(i + k))
        // Skin and eyes, not the peak of a cap or the lamp over it.
        if (c.some((k) => Math.abs(kind.getX(k) - 1) > 0.1)) continue
        const t = c.map((k) => new T.Vector3().fromBufferAttribute(at, k).sub(joint)) as [T.Vector3, T.Vector3, T.Vector3]
        if (t.every((v) => v.z < 0 && v.y > -0.03)) face.push(new T.Triangle(...t))
      }
      assert.ok(face.length > 60, `${who}: ${face.length} of the face`)
      let least = 1
      const ray = new T.Ray(new T.Vector3(), new T.Vector3(0, 0, 1)), hit = new T.Vector3()
      for (const v of worn)
        for (const { a, b, c } of face) {
          if (v.x < Math.min(a.x, b.x, c.x) || v.x > Math.max(a.x, b.x, c.x) || v.y < Math.min(a.y, b.y, c.y) || v.y > Math.max(a.y, b.y, c.y)) continue
          ray.origin.set(v.x, v.y, -0.5)
          if (ray.intersectTriangle(a, b, c, false, hit)) least = Math.min(least, hit.z - v.z)
        }
      assert.ok(least > 0.001 && least < 0.02, `${who} ${small ? 'plain' : 'near'}: ${(least * 1000).toFixed(1)} mm`)
    }
  }
})

// ---- On a friend's head --------------------------------------------------------
test('friends wear theirs up or down, turned on the hinge in a fifth of a second', () => {
  const p = someone({ goggles: 'down' }), s = new Survivor(p)
  // As they were when they came into view.
  assert.equal(see(s, p, frame).down, 1)
  const low = visorOf(s).quaternion.clone()
  assert.ok(visorOf(s).visible && low.angleTo(new T.Quaternion()) < 1e-6)
  p.goggles = 'up'
  const half = see(s, p, 0.1).down!
  assert.ok(half > 0.3 && half < 0.7, 'half way ' + half)
  const up = see(s, p, 0.12)
  assert.equal(up.down, 0)
  assert.ok(Math.abs(up.quaternion.angleTo(low) - 2.1) < 0.01)
  p.goggles = undefined
  assert.equal(see(s, p, frame).visible, false)
  // Seen again another time, there is nothing to turn.
  p.goggles = 'down'
  assert.equal(see(new Survivor(p), p, frame).down, 1)
})

test('they are one mesh, the plain one from afar, and none in a seat or beyond 45 m', () => {
  const p = someone({ goggles: 'up' }), s = new Survivor(p)
  const near = see(s, p, frame)
  // Compared like this: a mesh that is not the one would take minutes to print.
  const tubes = (level: 'full' | 'low') => arsenal(goggles, level)!.parts.get('tubes')
  assert.ok(near.geometry === tubes('full'), 'near')
  assert.equal(near.children.length, 0)
  assert.deepEqual([...arsenal(goggles, 'low')!.parts.keys()].sort(), ['case', 'tubes'])
  assert.ok(see(s, p, frame, { away: 20 }).geometry === tubes('low'), 'far')
  assert.ok(see(s, p, frame, { small: true }).geometry === tubes('low'), 'small screen')
  assert.equal(see(s, p, frame, { away: 46 }).visible, false)
  assert.equal(see(s, p, frame).visible, true)
  const craft = { id: 'v', name: 'Sedan', x: 0, y: 0, z: 0, yaw: 0, speed: 0, driver: 'someone', hp: 100 }
  assert.equal(see(s, someone({ goggles: 'up', vehicle: 'v' }), frame, { craft, seat: [0, 1.46, -0.4] } as unknown as Partial<Scene>).visible, false)
})

test('turned up, they leave the headlamp free to shine', () => {
  for (const [who] of people.entries()) {
    const p = someone({ id: idOf(who), role: '', goggles: 'up' }), s = new Survivor(p), visor = see(s, p, frame)
    visor.updateMatrix()
    const ray = new T.Raycaster(), { front } = s.brow, mesh = new T.Mesh(visor.geometry, new T.MeshBasicMaterial({ side: T.DoubleSide }))
    mesh.applyMatrix4(visor.matrix)
    mesh.updateMatrixWorld()
    ray.set(front.clone().add(new T.Vector3(0, 0, 0.002)), new T.Vector3(0, 0, -1))
    assert.equal(ray.intersectObject(mesh).length, 0, 'person ' + who)
  }
})

test('with them down nobody puts a sight through the lenses, level or aiming up', () => {
  for (const name of ['Rifle', 'Scoped rifle', 'Shotgun', 'Lever-action'])
    for (const pitch of [0, 0.9])
      for (const [who] of people.entries()) {
        const p = someone({ id: idOf(who), aim: true, pitch, goggles: 'down', gear: [{ name, ammo: 5, reserve: 40 }] }), s = new Survivor(p), visor = see(s, p, 1.2)
        const back = visor.matrixWorld.clone().invert()
        let least = 1
        s.arms.traverseVisible((m) => {
          if (!(m instanceof T.Mesh) || !m.geometry.attributes.coat) return
          for (const v of corners(m, m.matrixWorld.clone().premultiply(back)))
            if (v.z < 0 && v.z > -0.125) least = Math.min(least, Math.hypot(Math.abs(v.x) - 0.032, v.y) - 0.024)
        })
        assert.ok(least > 0.004 && least < 1, `${name}, person ${who}, pitch ${pitch}: ${(least * 1000).toFixed(0)} mm`)
      }
})

// ---- One's own hand --------------------------------------------------------------
// The left hand of someone who turns their goggles after a second, sampled each frame from then on.
function turning(o: { item?: string; afar?: boolean; motion?: number; to?: 'up' | 'down'; also?: (p: Player, t: number, events: Sfx[]) => void; still?: boolean } = {}) {
  const hands = new Hands(o.afar), name = o.item ?? 'Rifle',
    to = o.to ?? 'down', from = to === 'down' ? 'up' : 'down',
    p = someone({ gear: [{ name, ammo: 5, reserve: 40 }], goggles: from })
  if (o.motion !== undefined) hands.handling.body = { motion: o.motion } as Nerves
  const out: { t: number; free: number; at: T.Vector3 }[] = []
  for (let i = 0; i < 60; i++) hands.update(p, frame, [])
  if (!o.still) p.goggles = to
  for (let i = 0; i < 60; i++) {
    const t = i * frame, events: Sfx[] = []
    o.also?.(p, t, events)
    hands.update(p, frame, events)
    const h = hands.handling, { left, leftFree } = h.work
    out.push({ t, free: leftFree, at: new T.Vector3(left.x, left.y, left.z).applyQuaternion(h.quaternion).add(h.position) })
  }
  return out
}
const most = (a: { free: number }[]) => Math.max(...a.map((s) => s.free))

test('the free hand goes up to the goggles and is home again in half a second', () => {
  for (const item of ['Rifle', 'Pistol', 'Shotgun'])
    for (const to of ['up', 'down'] as const) {
      const run = turning({ item, to }), there = run.find((s) => s.t > 0.2)!
      assert.ok(there.free === 1 && there.at.distanceTo(new T.Vector3(-0.06, 0.12, -0.22)) < 0.002, item + ' ' + there.at.toArray())
      for (const s of run) if (s.t > 0.55) assert.equal(s.free, 0, item + ' at ' + s.t)
      // It never jumps.
      for (const [i, s] of run.entries()) assert.ok(Math.abs(s.free - (run[i - 1]?.free ?? 0)) < 0.2, item + ' at ' + s.t)
    }
})

test('no hand with both of them full, on a friend, for whoever wants less motion, or when nothing turned', () => {
  for (const item of ['Fire axe', 'Machete', 'Pipe bomb', 'Chainsaw']) assert.equal(most(turning({ item })), 0, item)
  assert.equal(most(turning({ afar: true })), 0)
  assert.equal(most(turning({ motion: 0.4 })), 0)
  assert.equal(most(turning({ motion: 1 })), 1)
  assert.equal(most(turning({ still: true })), 0)
})

test('a reload, a shot or a shove has the hand back at once', () => {
  const acts: Record<string, (p: Player, t: number, events: Sfx[]) => void> = {
    reload: (p, t) => void (p.reload = t > 0.2 ? Math.max(0, 1.8 - (t - 0.2)) : 0),
    shot: (p, t, events) => void (Math.abs(t - 0.2) < frame / 2 && events.push({ type: 'shot', id: p.id, name: p.gear[0].name, x: 0, y: 0, z: 0 } as Sfx)),
    shove: (p, t, events) => void (Math.abs(t - 0.2) < frame / 2 && events.push({ type: 'shove', id: p.id, name: 'miss', x: 0, y: 0, z: 0 } as Sfx)),
  }
  for (const [what, also] of Object.entries(acts))
    for (const item of ['Rifle', 'Pistol']) {
      const run = turning({ item, also }), without = turning({ item, also, still: true })
      assert.ok(run.find((s) => s.t > 0.15)!.free > 0.9, what)
      for (const [i, s] of run.entries()) if (s.t > 0.2 + browTime.drop + 2 * frame) assert.ok(Math.abs(s.free - without[i].free) < 1e-6 && (!s.free || s.at.distanceTo(without[i].at) < 1e-6), `${what} ${item} at ${s.t.toFixed(2)}`)
    }
})

// ---- What is heard ---------------------------------------------------------------
type Played = { key: string; t: number; gain: number; rate: number }
function listener() {
  const sound = new Sound() as unknown as Record<string, unknown> & { event: (sim: Simulation, p: Player, e: Sfx, mine: boolean) => void }
  const clock = { currentTime: 10 }, played: Played[] = []
  Object.assign(sound, {
    context: clock,
    synthesize: () => {},
    place: () => ({ tone: {}, group: { pending: 1, speaker: { connect: () => {} } } }),
    play: (key: string, _: object, t: number, gain = 1, rate = 1) => played.push({ key, t: t - clock.currentTime, gain, rate }),
  })
  const me = someone({ id: 'me' })
  const zombies = ['shambler', 'runner', 'heavy'].map((kind, i) => ({ id: 'z' + i, kind }) as unknown as Zombie)
  const sim = { state: { players: { me, friend: { ...me, id: 'friend' } }, zombies }, visible: () => true } as unknown as Simulation
  return (e: Partial<Sfx> & { type: Sfx['type']; name: string }, d = 0, at = 10) => {
    clock.currentTime = at
    played.length = 0
    const event = { id: 'me', x: d, y: 0, z: 0, ...e } as Sfx
    sound.event(sim, me, event, event.id === 'me')
    return played.map((a) => ({ ...a }))
  }
}

test('goggles and the lamp make their own small clicks, never those of a magazine', () => {
  const hear = listener()
  for (const id of ['me', 'friend']) {
    for (const name of ['Goggles down', 'Goggles up', 'Lamp on', 'Lamp out']) {
      const keys = hear({ type: 'reload', name, id }).map((a) => a.key)
      assert.deepEqual(keys, name === 'Goggles up' ? ['bolt'] : name === 'Goggles down' ? (id === 'me' ? ['bolt', 'bolt', 'tube'] : ['bolt', 'bolt']) : ['ui-click'], id + ' ' + name)
      for (const k of keys) assert.ok(k in bank || k === 'tube')
    }
  }
  const [, , rise] = hear({ type: 'reload', name: 'Goggles down' })
  assert.ok(rise.gain <= 0.04)
  const [on, out] = ['Lamp on', 'Lamp out'].map((name) => hear({ type: 'reload', name })[0].rate)
  assert.ok(on > out)
})

test('the note of the tubes climbs once and is gone', () => {
  const sound = new Sound() as unknown as { context: object; clips: Map<string, { data: Float32Array }[]>; synthesize: () => void }
  sound.context = { sampleRate: 24000, createBuffer: (_: number, n: number) => ({ data: new Float32Array(n), getChannelData(this: { data: Float32Array }) { return this.data } }) }
  sound.synthesize()
  const { data } = sound.clips.get('tube')![0], tenth = 2400
  const pitch = (from: number) => {
    let n = 0
    for (let i = from + 1; i < from + tenth; i++) if (data[i] >= 0 !== data[i - 1] >= 0) n++
    return (n * 24000) / tenth / 2
  }
  assert.ok(Math.abs(data.length / 24000 - 0.9) < 0.01)
  assert.ok(pitch(0) > 1700 && pitch(0) < 2400 && pitch(data.length - tenth) > 4300 && pitch(data.length - tenth) < 4600, pitch(0) + ' ' + pitch(data.length - tenth))
  assert.ok(Math.abs(data[0]) < 0.01 && Math.abs(data.at(-1)!) < 0.01 && data.every((v) => Math.abs(v) <= 1))
})

test('one who saw the lamp calls from beyond 60 m only, and at most once in four seconds', () => {
  const hear = listener(), saw = (d: number, at: number, id = 'z0') => hear({ type: 'saw', id, name: 'me' }, d, at).length
  assert.equal(saw(50, 10), 0)
  assert.ok(saw(70, 10) > 1)
  assert.equal(saw(70, 11, 'z1'), 0)
  assert.equal(saw(90, 13.9, 'z2'), 0)
  assert.ok(saw(70, 14.1, 'z1') > 1)
  // Nobody there any more.
  assert.equal(saw(70, 30, 'gone'), 0)
  assert.ok(saw(70, 30.1, 'z2') > 0)
})
