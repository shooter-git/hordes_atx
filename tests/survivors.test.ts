import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { Vector3 } from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { closeArsenal, openArsenal } from '../src/arsenal'
import { ankle } from '../src/gait'
import { Horde } from '../src/horde'
import { people, personOf } from '../src/people'
import { createSim, weapons, type Player, type Sfx } from '../src/sim'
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
  const p = { id: act.id ?? 'someone', x: 0, y: floor(0, 0), z: 0, yaw: 0.4, pitch: 0, hp: 100, role: 'runner', gear: [{ name, ammo: 5, reserve: 40 }], slot: 0, aim: false, reload: 0, cooldown: 0, speed: 0, vy: 0, vehicle: '', inside: '', roof: '' } as unknown as Player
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

test('every person is whole, weighted and light enough', () => {
  for (const who of people.keys()) {
    const id = Array.from({ length: 200 }, (_, i) => 'x' + i).find((x) => personOf(x).index === who)!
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
    assert.ok(low > -0.01 && low < 0.02 && high > 1.7 && high < 1.83, `${low} ${high}`)
    assert.ok(g.drawRange.count / 3 < 12500, String(g.drawRange.count / 3))
  }
})

const sole = new Vector3()
/** Where the ball and the heel of a foot touch, in the street. */
const touch = (s: Survivor, i: number, z: number) => s.body.skeleton.bones[11 + i].localToWorld(sole.set(0, -ankle, z)).clone()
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
          const now = { ball: touch(s, i, -0.115), heel: touch(s, i, 0.06) },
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
      const now = touch(s, i, -0.115)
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

test('knees and elbows never bend backwards or through', () => {
  for (const act of [{}, { speed: () => 4.6 }, { speed: () => 9.1 }, { speed: () => 4.6, way: 180 }, { speed: () => 2.3, way: 90, aim: () => true }, { speed: () => 2.3, way: 270, aim: () => true }, { item: 'Machete', speed: () => 7.2 }, { item: 'Fire axe', fire: 0.9 }, { item: 'Molotov', fire: 1.2 }, { pitch: (t: number) => Math.sin(t * 2) * 1.2, aim: () => true }, { reload: 0.5 }] as Act[])
    play(act, (s) => {
      const { bones } = s.body.skeleton
      for (const i of [0, 1]) {
        const knee = bones[6 + 4 * i].quaternion,
          elbow = bones[4 + 4 * i].quaternion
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
          const e = chest.worldToLocal(s.localToWorld(at.elbow[i].clone()))
          if (e.y > 0 && e.y < 0.36) assert.ok((e.x / 0.15) ** 2 + (e.z / 0.105) ** 2 > 1, `${JSON.stringify(act)} elbow ${i} in the chest at ${e.toArray().map((x) => x.toFixed(3))}`)
        }
      })
      assert.ok(worst < 0.006, `${JSON.stringify(act)} ${reload}: a hand is ${(worst * 1000).toFixed(1)} mm from its wrist`)
    }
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
