import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { Box3, type Material, Mesh, Object3D, Quaternion, Ray, Triangle, Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { closeArsenal, openArsenal } from '../src/arsenal'
import { Gait } from '../src/gait'
import { model } from '../src/gear'
import { Horde } from '../src/horde'
import { people, personOf } from '../src/people'
import { createSim, thrown, weapons, type Player, type Sfx } from '../src/sim'
import type { World } from '../src/world'
import { readSurvivors, Survivor, useSurvivors, type Scene } from '../src/survivors'

const open = (path: string) => {
  const f = readFileSync(path)
  return f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer
}
let parts: ReturnType<typeof readSurvivors>
before(async () => {
  await MeshoptDecoder.ready
  parts = readSurvivors(open('public/models/survivors/survivors.bin'), MeshoptDecoder)
  openArsenal(open('public/models/arsenal/arsenal.bin'), MeshoptDecoder)
  useSurvivors(parts, new ActorLight())
})

type Act = {
  item?: string
  // Metres a second, degrees from the way they face, radians a second.
  speed?: (t: number) => number
  way?: number
  turning?: number
  pitch?: (t: number) => number
  aim?: (t: number) => boolean
  fire?: number
  // A reload begins here, in seconds.
  reload?: number
  // Rounds in it, and what they had out for the first 0.6 s.
  ammo?: number
  before?: string
  // A jump begins here, in seconds.
  jump?: number
  floor?: (x: number, z: number) => number
  time?: number
  id?: string
}
// Someone whose snapshots come ten times a second and are eased between, as
// src/ats/together.ts does it.
function play(act: Act, look: (s: Survivor, t: number, p: Player, dt: number) => void) {
  const name = act.item ?? 'Rifle',
    floor = act.floor ?? (() => 0),
    dt = 1 / 60
  const p = { id: act.id ?? 'someone', x: 0, y: floor(0, 0), z: 0, yaw: 0.4, pitch: 0, hp: 100, role: 'runner', gear: [{ name: act.before ?? name, ammo: act.ammo ?? 5, reserve: 40 }], slot: 0, aim: false, reload: 0, cooldown: 0, speed: 0, vy: 0, vehicle: '', inside: '', roof: '' } as unknown as Player
  const s = new Survivor(p)
  const aim = { x: 0, z: 0 },
    real = { x: 0, z: 0 }
  let shot = act.fire ?? Infinity
  for (let i = 1; i <= (act.time ?? 4) * 60; i++) {
    const t = i * dt,
      v = act.speed?.(t) ?? 0,
      a = p.yaw + ((act.way ?? 0) * Math.PI) / 180
    real.x += Math.sin(a) * v * dt
    real.z -= Math.cos(a) * v * dt
    if (i % 6 === 0) {
      Object.assign(aim, real)
      p.reload = act.reload !== undefined && t > act.reload ? Math.max(0, act.reload + weapons[name].reload - t) : 0
      p.pitch = act.pitch?.(t) ?? 0
      p.aim = act.aim?.(t) ?? false
      p.speed = v
    }
    const k = 1 - Math.exp(-dt * 12)
    p.x += (aim.x - p.x) * k
    p.z += (aim.z - p.z) * k
    p.y = floor(p.x, p.z)
    if (act.jump) {
      const a = t - act.jump,
        up = a > 0 && a < 0.73
      p.vy = up ? 5.1 - 14 * a : 0
      p.y = floor(p.x, p.z) + (up ? Math.max(0, 5.1 * a - 7 * a * a) : 0)
    }
    p.yaw += (act.turning ?? 0) * dt
    if (act.before && t > 0.6) p.gear[0].name = name
    const events: Sfx[] = []
    if (t > shot) {
      shot += act.fire!
      events.push({ type: 'shot', id: p.id, name, x: p.x, y: p.y, z: p.z } as Sfx)
    }
    s.update(p, { dt, events, away: 3, small: false, level: floor(p.x, p.z), floor } as Scene)
    s.updateMatrixWorld(true)
    look(s, t, p, dt)
  }
  return s
}

test('an id is always the same person, and a team is not one face', () => {
  const ids = Array.from({ length: 60 }, (_, i) => 'player-' + i)
  const first = ids.map((id) => JSON.stringify(personOf(id)))
  assert.deepEqual(ids.map((id) => JSON.stringify(personOf(id))), first)
  assert.equal(new Set(ids.map((id) => personOf(id).index)).size, people.length)
  assert.ok(new Set(first).size > 30)
  // Pinned: a change here changes who everybody already is.
  assert.deepEqual(['a', 'b', 'c', 'p1', 'p2'].map((id) => personOf(id).index), [0, 0, 5, 0, 0])
})

test('alone, nobody else is fetched', async () => {
  const sim = await createSim(JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World, ['me'], 'runner'),
    horde = new Horde()
  let asked = 0
  ;(horde as unknown as { recruit: () => void }).recruit = () => void asked++
  const p = sim.state.players.me
  for (let i = 0; i < 5; i++) horde.update(sim, p, 2, 1 / 60)
  assert.equal(asked, 0)
  sim.state.players.other = { ...structuredClone(p), id: 'other', x: p.x + 3 }
  horde.update(sim, p, 2, 1 / 60)
  assert.equal(asked, 1)
})

const idOf = (who: number) => Array.from({ length: 200 }, (_, i) => 'x' + i).find((x) => personOf(x).index === who)!

test('every head is closed: from inside it, there is something to see all round, near and far', () => {
  for (const who of people.keys())
    for (const away of [3, 40]) {
      const s = new Survivor({ id: idOf(who), x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, gear: [{ name: 'Rifle', ammo: 5 }], slot: 0 } as unknown as Player)
      s.update({ id: idOf(who), x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, gear: [{ name: 'Rifle', ammo: 5 }], slot: 0 } as unknown as Player, { dt: 1 / 60, events: [], away, small: false, level: 0, floor: () => 0 } as Scene)
      const g = s.body.geometry,
        at = g.attributes.position,
        eye = s.rig.at[20].clone().add(s.rig.at[21]).multiplyScalar(0.5).add(new Vector3(0, 0.025, 0.075)),
        corners = Array.from({ length: at.count }, (_, i) => new Vector3().fromBufferAttribute(at, i)),
        near = Array.from({ length: g.drawRange.count / 3 }, (_, i) => [0, 1, 2].map((k) => corners[g.index!.getX(i * 3 + k)])).filter((t) => t[0].distanceTo(eye) < 0.4)
      for (let turn = 0; turn < 24; turn++)
        for (const up of [-0.3, 0, 0.4, 0.9, 1.4]) {
          const a = (turn / 24) * Math.PI * 2,
            ray = new Ray(eye, new Vector3(Math.sin(a) * Math.cos(up), Math.sin(up), Math.cos(a) * Math.cos(up)))
          assert.ok(near.some((t) => ray.intersectTriangle(t[0], t[1], t[2], false, corner)), `person ${who} at ${away} m: a hole at ${((a * 180) / Math.PI).toFixed(0)}, ${up}`)
        }
    }
})

test('every person is whole, weighted and light enough', () => {
  for (const who of people.keys()) {
    const id = idOf(who)
    const s = play({ time: 0.1, id }, () => {}),
      g = s.body.geometry,
      { position, skinWeight, normal } = g.attributes
    const n = new Vector3()
    let low = 9,
      high = -9
    for (let i = 0; i < position.count; i++) {
      low = Math.min(low, position.getY(i))
      high = Math.max(high, position.getY(i))
      assert.ok(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 0.06)
      assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) + skinWeight.getW(i) - 1) < 0.02)
    }
    assert.ok(low > -0.01 && low < 0.02 && high > 1.6 && high < 1.92, `${low} ${high}`)
    assert.ok(g.drawRange.count / 3 < 12500, String(g.drawRange.count / 3))
  }
})

const sole = new Vector3(),
  turned = new Quaternion()
/** Where the ball and the heel of a foot touch, in the street. */
const touch = (s: Survivor, i: number, z: number) => s.body.skeleton.bones[11 + i].localToWorld(sole.set(0, -s.rig.build.ankle, z).applyQuaternion(turned.copy(s.rig.rests.foot[i]).invert())).clone()
const slid = (a: Vector3, b: Vector3) => Math.hypot(a.x - b.x, a.z - b.z)
const speeds = [1, 2.3, 2.85, 4.6, 7.2, 9.1]
for (const v of speeds)
  test(`at ${v} m/s a foot that is down stays where it is, whichever way they go`, () => {
    for (const way of [0, 45, 90, 135, 180, 225, 270, 315]) {
      const last: ({ ball: Vector3; heel: Vector3 } | undefined)[] = [undefined, undefined]
      let worst = 0,
        planted = 0,
        frames = 0
      play({ speed: () => v, way, aim: () => v === 2.3 }, (s, t) => {
        frames++
        s.gait.feet.forEach((f, i) => {
          const now = { ball: touch(s, i, -s.rig.build.ball), heel: touch(s, i, s.rig.build.heel) },
            was = last[i]
          last[i] = f.t >= 1 ? now : undefined
          if (f.t < 1 || !was || t < 1) return
          planted++
          // It rolls from the heel over the ball: one of the two is still.
          worst = Math.max(worst, Math.min(slid(now.ball, was.ball), slid(now.heel, was.heel)))
          assert.ok(Math.min(now.ball.y, now.heel.y) > -0.012 && Math.min(now.ball.y, now.heel.y) < 0.012, `${way}: sole at ${now.ball.y} ${now.heel.y}`)
        })
      })
      assert.ok(worst < 0.004, `${way}: slips ${worst * 1000} mm in a frame`)
      assert.ok(planted > frames * (v > 4 ? 0.12 : 0.3), 'down ' + planted / frames)
    }
  })

test('stopping, starting and turning on the spot are done in steps', () => {
  let lifted = 0
  let last: (Vector3 | undefined)[] = []
  const check = (s: Survivor, t: number) => {
    if (t < 0.02) last = []
    s.gait.feet.forEach((f, i) => {
      const now = touch(s, i, -s.rig.build.ball)
      if (f.t >= 1 && last[i] && f.tilt >= 0) assert.ok(slid(now, last[i]!) < 0.004, `slips ${slid(now, last[i]!)}`)
      if (f.t < 1 && last[i]) lifted++
      last[i] = f.t >= 1 ? now : undefined
    })
  }
  play({ speed: (t) => (t < 2 ? 4.6 : 0) }, check)
  play({ turning: 1.5, time: 5 }, check)
  assert.ok(lifted > 8, String(lifted))
  // At rest both are down, and under the hips.
  const still = play({ speed: (t) => (t < 1.5 ? 7.2 : 0), time: 4 }, () => {})
  for (const f of still.gait.feet) assert.ok(f.t >= 1 && Math.hypot(f.x - still.position.x, f.z - still.position.z) < 0.24)
})

test('turning on the spot, the feet take turns, few steps, and land ahead of the turn', () => {
  for (const rate of [0.7, 1.5, 3, -1.5, -3, 6]) {
    const taken: number[] = [],
      down = [true, true],
      g = new Gait()
    let late = 0
    for (let k = 1; k <= 300; k++) {
      const yaw = (rate * k) / 60
      g.update({ x: 0, y: 0, z: 0, yaw, dt: 1 / 60, floor: () => 0 })
      g.feet.forEach((f, i) => {
        if (f.t < 1 && down[i]) taken.push(i)
        // Set down where the body is about to face, not where it was. The toes
        // point a little out.
        if (f.t >= 1 && !down[i] && Math.sin(f.yaw - (i ? 0.13 : -0.13) - yaw) * Math.sign(rate) < 0.05) late++
        down[i] = f.t >= 1
      })
    }
    const rounds = Math.abs(rate * 5) / (Math.PI * 2)
    assert.equal(taken[0], rate > 0 ? 1 : 0, 'the foot on the side of the turn opens it')
    for (let i = 1; i < taken.length; i++) assert.notEqual(taken[i], taken[i - 1], `${rate}: the same foot twice`)
    assert.ok(taken.length <= 5 + rounds * 9, `${rate}: ${taken.length} steps in ${rounds.toFixed(1)} rounds`)
    assert.equal(late, 0, `${rate}: ${late} steps came down behind the turn`)
  }
  // Glancing about moves the body, not the feet.
  let lifted = 0
  const p = { yaw: 0 }
  const g = new Gait()
  for (let i = 0; i < 300; i++) {
    p.yaw = 0.32 * Math.sin(i / 25)
    g.update({ x: 0, y: 0, z: 0, yaw: p.yaw, dt: 1 / 60, floor: () => 0 })
    if (g.feet.some((f) => f.t < 1)) lifted++
  }
  assert.equal(lifted, 0)
})

test('knees and elbows never bend backwards or through', () => {
  for (const act of [{}, { speed: () => 4.6 }, { speed: () => 9.1 }, { speed: () => 4.6, way: 180 }, { speed: () => 2.3, way: 90, aim: () => true }, { speed: () => 2.3, way: 270, aim: () => true }, { item: 'Machete', speed: () => 7.2 }, { item: 'Fire axe', fire: 0.9 }, { item: 'Molotov', fire: 1.2 }, { pitch: (t: number) => Math.sin(t * 2) * 1.2, aim: () => true }, { reload: 0.5 }] as Act[])
    play(act, (s) => {
      const { bones } = s.body.skeleton
      for (const i of [0, 1]) {
        // Against how each limb was modelled, about its own hinge.
        const { rests } = s.rig,
          knee = rests.thigh[i].clone().multiply(bones[6 + 4 * i].quaternion).multiply(turned.copy(rests.shin[i]).invert()),
          elbow = rests.upper[i].clone().multiply(bones[4 + 4 * i].quaternion).multiply(turned.copy(rests.fore[i]).invert())
        const angle = (q: { x: number; w: number }) => 2 * Math.atan(q.x / q.w)
        // A little is the bend the arm was modelled with.
        assert.ok(angle(knee) < 0.01 && angle(knee) > -2.5, `knee ${angle(knee)} ${JSON.stringify(act)}`)
        assert.ok(angle(elbow) > -0.12 && angle(elbow) < 2.65, `elbow ${angle(elbow)} ${JSON.stringify(act)}`)
        // The knee points the way the foot does, within a quarter turn.
        const j = s.joints,
          middle = j.hip[i].clone().add(j.ankle[i]).multiplyScalar(0.5),
          yaw = s.gait.feet[i].yaw + s.rotation.y
        assert.ok((j.knee[i].x - middle.x) * Math.sin(yaw) - (j.knee[i].z - middle.z) * Math.cos(yaw) > -0.02)
      }
    })
})

for (const item of Object.keys(weapons))
  test(item + ': both hands stay on it, on arms that reach', () => {
    const reload = weapons[item].reload
    for (const act of [
      { time: 1 },
      { speed: () => 4.6, time: 2 },
      { speed: () => 9.1, time: 2 },
      { aim: (t: number) => t > 0.3 && t < 1.6, time: 2.4 },
      { aim: () => true, pitch: (t: number) => Math.sin(t * 3), time: 2.2 },
      { fire: 0.8, aim: (t: number) => t > 1.5, time: 3.2 },
      { reload: 0.4, time: reload + 0.8 },
      { reload: 0.4, speed: () => 4.6, time: reload + 0.8 },
    ] as Act[]) {
      let worst = 0
      play({ ...act, item }, (s, t) => {
        worst = Math.max(worst, ...s.joints.gap)
        for (const i of [0, 1]) {
          const at = s.joints,
            chest = s.body.skeleton.bones[1]
          if (t < 0.2) continue
          // Elbows stay out of the ribs.
          const e = chest.worldToLocal(s.localToWorld(at.elbow[i].clone())).add(s.rig.at[1])
          e.y -= 0.94 * s.rig.size
          if (e.y > 0 && e.y < 0.36) assert.ok((e.x / 0.15) ** 2 + (e.z / 0.105) ** 2 > 1, `${JSON.stringify(act)} elbow ${i} in the chest at ${e.toArray().map((x) => x.toFixed(3))}`)
        }
      })
      assert.ok(worst < 0.006, `${JSON.stringify(act)} ${reload}: a hand is ${(worst * 1000).toFixed(1)} mm from its wrist`)
    }
  })

// What is really drawn of the thing in their hands, in its own space: every mesh
// that neither it, its parents nor its material hides.
const corner = new Vector3()
function drawn(from: Object3D, but: string[] = []) {
  const box = new Box3(),
    points: Vector3[] = []
  const walk = (o: Object3D) => {
    if (!o.visible || o.name === 'flash' || o.name === 'round' || but.includes(o.name)) return
    if (o instanceof Mesh && (o.material as Material).visible) {
      const at = o.geometry.attributes.position,
        index = o.geometry.index?.array ?? Array.from({ length: at.count }, (_, i) => i)
      const all = Array.from({ length: at.count }, (_, i) => from.worldToLocal(o.localToWorld(corner.fromBufferAttribute(at, i))).clone())
      for (const i of index) points.push(all[i])
    }
    for (const c of o.children) walk(c)
  }
  from.updateMatrixWorld(true)
  walk(from)
  return { box: box.setFromPoints(points), points }
}
/** How far a glove is from the faces drawn, at its nearest finger. */
const face = new Triangle(),
  near = new Vector3()
function reach(fist: Mesh, from: Object3D, points: Vector3[]) {
  const at = fist.geometry.attributes.position
  let best = 9
  for (let i = 0; i < at.count; i += 3) {
    const q = from.worldToLocal(fist.localToWorld(corner.fromBufferAttribute(at, i)))
    for (let k = 0; k < points.length; k += 3) {
      face.set(points[k], points[k + 1], points[k + 2])
      best = Math.min(best, face.closestPointToPoint(q, near).distanceTo(q))
      if (best < 0.004) return best
    }
  }
  return best
}
const longest = (b: Box3) => {
  const s = b.getSize(new Vector3()).toArray()
  return s.indexOf(Math.max(...s))
}
// Every state, sampled from its first frame to its last.
const states = (item: string): Record<string, Act> => {
  const w = weapons[item],
    moves: Record<string, Act> = {
      carry: { time: 1 },
      walk: { speed: () => 2.3, time: 1.4 },
      sprint: { speed: () => 7.2, time: 1.8 },
      aim: { aim: (t) => t > 0.2 && t < 1.2, time: 1.8 },
      'hip fire': { fire: 0.7, time: 0.7 + Math.max(1.6, w.delay * 1.4) },
      'aimed fire': { aim: () => true, fire: 0.9, time: 0.9 + Math.max(1.6, w.delay * 1.4) },
      // Out of the bag, in place of something else.
      swap: { before: item === 'Pistol' ? 'Rifle' : 'Pistol', time: 1.6 },
    }
  if (w.reload) {
    moves.reload = { reload: 0.3, time: w.reload + 1 }
    moves['empty reload'] = { reload: 0.3, ammo: 0, time: w.reload + 1 }
  }
  return moves
}
for (const item of Object.keys(weapons))
  test(item + ': the whole of it is drawn, in their hands, whatever they do with it', () => {
    const real = drawn(model(item, 'low')).box,
      axis = longest(real),
      size = (b: Box3) => b.getSize(new Vector3()).getComponent(axis)
    // A break-action folds and a bow bends: those are shorter for a moment.
    const bends = item === 'Double-barrel' || item === 'Flare gun' || item === 'Compound bow' || item === 'Crossbow'
    const s = new Survivor({ id: 'x', x: 0, y: 0, z: 0, yaw: 0, pitch: 0, hp: 100, role: 'runner', gear: [{ name: item, ammo: 5, reserve: 40 }], slot: 0 } as unknown as Player)
    // One piece or several, it stands in the same light.
    assert.ok((s.arms.getObjectByName('weapon') as Mesh).receiveShadow)
    let flashes = 0,
      frame = 0
    for (const [state, act] of Object.entries(states(item))) {
      let busy = -1
      play({ ...act, item }, (s, t, p) => {
        const h = s.arms.handling,
          name = p.gear[0].name,
          where = `${state} at ${t.toFixed(2)}`
        if (name !== item) return
        if (!h.held) {
          // Only a throw empties the hand.
          assert.ok(thrown(weapons[item]) && h.since < weapons[item].delay + 0.1, where + ': nothing in the hand')
          return
        }
        // What a reload carries about is not the length of the weapon.
        const { box, points } = drawn(s.arms, h.work.leftFree || h.work.rightFree ? ['mag', 'load', 'loader'] : []),
          long = points.length ? size(box) : 0
        assert.ok(long > size(real) * (bends ? 0.82 : 0.97) && long < size(real) * (bends ? 1.25 : state.includes('reload') || state.includes('fire') ? 1.2 : 1.03), `${where}: ${long.toFixed(3)} m of ${size(real).toFixed(3)} drawn`)
        // The hands that hold it touch it.
        for (const side of frame++ % 9 ? [] : [-1, 1]) {
          const i = side < 0 ? 0 : 1,
            free = side < 0 ? h.work.leftFree : h.work.rightFree
          // The left takes a moment to find its place: on another weapon, after
          // a reload, or coming up to a flare gun that is being aimed.
          if (side < 0 && (free > 0 || (item === 'Flare gun' && h.aim < 1))) busy = t
          if (side < 0 && ((act.before && t < 0.95) || t < busy + 0.3)) continue
          if (s.hold[i] < 1 || free > 0 || !s.arms.hand(side).visible) continue
          assert.ok(s.fists[i].visible)
          const gap = reach(s.fists[i], s.arms, points)
          assert.ok(gap < 0.012, `${where}: hand ${i} is ${(gap * 1000).toFixed(0)} mm from it`)
        }
        // The light of a shot stands at the end of the barrel that is drawn.
        const flash = s.arms.getObjectByName('flash')!
        if (!flash.visible) return
        flashes++
        assert.ok(Math.abs(flash.position.z - box.min.z) < 0.045, `${where}: flash at ${flash.position.z}, barrel to ${box.min.z}`)
        const muzzle = s.leaves(new Vector3())
        assert.ok(muzzle!.distanceTo(flash.getWorldPosition(new Vector3())) < 1e-6)
      })
    }
    if (['shot', 'scope', 'spread'].includes(weapons[item].kind) && !['Crossbow', 'Compound bow', 'Nail gun'].includes(item)) assert.ok(flashes > 2, 'flashes ' + flashes)
  })

test('at the low ready the right elbow hangs beside the ribs', () => {
  for (const item of ['Rifle', 'Shotgun', 'SMG'].filter((k) => weapons[k]))
    for (const v of [0, 2.3, 4.6])
      play({ item, speed: () => v, time: 2 }, (s, t) => {
        if (t < 1) return
        const chest = s.body.skeleton.bones[1],
          at = (p: Vector3) => chest.worldToLocal(s.localToWorld(p.clone()))
        const arm = at(s.joints.elbow[1]).sub(at(s.joints.shoulder[1])).normalize(),
          drop = (Math.acos(-arm.y) * 180) / Math.PI,
          out = (Math.atan2(arm.x, -arm.y) * 180) / Math.PI
        // Moving, the weapon is carried further ahead, and the arm with it.
        assert.ok(drop < (v ? 56 : 46) && out > 10 && out < 33, `${item} at ${v} m/s: ${drop.toFixed(0)} degrees off the ribs, ${out.toFixed(0)} sideways`)
      })
})

test('no pose jumps to the next', () => {
  for (const act of [
    { speed: (t: number) => (t < 1 ? 0 : t < 2.5 ? 7.2 : t < 3.5 ? 4.6 : 0), aim: (t: number) => t > 4, time: 6 },
    { item: 'Pistol', speed: (t: number) => (t < 2 ? 4.6 : 2.3), aim: (t: number) => t > 1 && t < 3, reload: 3.5, time: 6 },
    { item: 'Machete', speed: (t: number) => (t < 2 ? 7.2 : 0), time: 4 },
  ] as Act[]) {
    const was = [new Vector3(), new Vector3()]
    let started = false
    play(act, (s, t) => {
      for (const i of [0, 1]) {
        const now = s.joints.elbow[i]
        if (started && t > 0.4) assert.ok(now.distanceTo(was[i]) < 0.05, `${JSON.stringify(act)} elbow ${i} moves ${now.distanceTo(was[i])} at ${t}`)
        was[i].copy(now)
      }
      started = true
    })
  }
  closeArsenal()
})

test('a jump carries the hips up and sets them down softly', () => {
  for (const v of [0, 4.6, 7.2]) {
    let was = 0
    play({ speed: () => v, jump: 1.5, time: 3 }, (s, t, p) => {
      const hips = s.position.y + s.gait.height
      if (t > 1) {
        assert.ok(Math.abs(hips - was) < 0.13, `${v}: hips move ${hips - was} at ${t}`)
        assert.ok(s.gait.height > 0.6 && hips > p.y + 0.6, `${v}: hips at ${s.gait.height} at ${t}`)
      }
      was = hips
    })
  }
})

test('stairs: each foot stands on its own tread', () => {
  const floor = (_x: number, z: number) => Math.min(1.8, Math.max(0, Math.floor((-z - 1) / 0.34) * 0.18))
  play({ speed: () => 2.3, floor, time: 4 }, (s) => {
    for (const f of s.gait.feet) if (f.t >= 1) assert.ok(Math.abs(f.y - floor(f.x, f.z)) < 1e-6)
    assert.ok(s.gait.height > 0.6, String(s.gait.height))
  })
})

test('someone whose vehicle is not there is drawn on foot', () => {
  for (const ride of [{ vehicle: 'gone' }, { seat: 'gone', berth: 1 }]) {
    const p = { id: 'x', x: 3, y: 0, z: 2, yaw: 0.4, pitch: 0, hp: 100, role: 'runner', gear: [{ name: 'Rifle', ammo: 5, reserve: 40 }], slot: 0 } as unknown as Player
    const feet = (more: object) => {
      const s = new Survivor(p)
      for (let i = 0; i < 30; i++) s.update({ ...p, ...more }, { dt: 1 / 60, events: [], away: 3, small: false, level: 0, floor: () => 0 } as Scene)
      return [...s.position.toArray(), ...s.gait.feet.map((f) => f.y)]
    }
    const lost = feet(ride)
    assert.ok(lost.every(Number.isFinite))
    assert.deepEqual(lost, feet({}))
  }
})
