import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { arsenal } from '../src/arsenal'
import { advance } from '../src/ballistics'
import { CameraFocus } from '../src/focus'
import { Hands } from '../src/gear'
import { feels } from '../src/recoil'
import { createSim, weapons, type Player } from '../src/sim'
import type { World } from '../src/world'
import { openModels } from './armoury'

await openModels()
const iron = ['Pistol', 'Revolver', 'Rifle', 'Shotgun', 'Lever-action', 'Double-barrel', 'Flare gun']
const guns = [...iron, 'Scoped rifle']
const tubes = ['Rocket launcher', 'Bazooka']

// The gun in the hands of somebody standing still with it raised, seen by the
// game's camera (src/render.ts hangs the hands in the camera like this).
function raised(name: string, aspect: number, seconds = 1.5) {
  const hands = new Hands(), focus = new CameraFocus(), eye = new T.PerspectiveCamera(70, aspect, 0.045, 5900), grip = new T.Group()
  const p = { id: 'p', gear: [{ name, ammo: 6, reserve: 9 }], slot: 0, hp: 100, speed: 0, yaw: 0, reload: 0, aim: false } as unknown as Player
  eye.add(grip.add(hands))
  const step = (n: number) => {
    for (let i = 0; i < n; i++) {
      focus.update(p, 1 / 60)
      hands.update(p, 1 / 60, [])
    }
    eye.fov = focus.fov
    eye.updateProjectionMatrix()
    grip.scale.set(focus.close, focus.close, 1)
    eye.updateMatrixWorld(true)
  }
  step(60)
  p.aim = true
  step(seconds * 60)
  return { hands, eye, focus, step, p }
}
const held = (hands: Hands) => {
  const seen: T.Mesh[] = []
  hands.traverseVisible((o) => void (o instanceof T.Mesh && !/glove|round/.test(o.name) && o.geometry.attributes.make && seen.push(o)))
  return seen
}

test('raised to the eye, front and rear sight stand on the middle of the screen, on any screen', () => {
  for (const name of [...iron, ...tubes])
    for (const aspect of [16 / 9, 21 / 9, 9 / 19.5, 4 / 3]) {
      const { hands } = raised(name, aspect), { sight, bead } = arsenal(name)!.pivots
      for (const [which, { at }] of Object.entries({ sight, bead })) {
        const v = new T.Vector3(...at).applyMatrix4(hands.matrixWorld)
        // The angle off the line of sight: a milliradian is 5 cm at 50 m. The
        // hands are never quite still, which the rear sight shows most.
        const off = Math.hypot(v.x, v.y) / -v.z
        assert.ok(off < (which === 'bead' ? 0.0035 : 0.006), `${name} ${which} ${aspect.toFixed(2)}: ${off.toFixed(5)}`)
      }
    }
})

test('a tube beside the head is never cut open, on any screen', () => {
  const a = new T.Vector3(), b = new T.Vector3()
  for (const name of tubes)
    for (const aspect of [16 / 9, 21 / 9, 9 / 19.5])
      for (const seconds of [0, 0.12, 0.25, 1.5]) {
        const { hands, eye } = raised(name, aspect, seconds)
        const high = eye.near * Math.tan((eye.fov * Math.PI) / 360) * 1.05, wide = high * aspect
        for (const mesh of held(hands)) {
          const at = mesh.geometry.attributes.position, index = mesh.geometry.index!.array
          for (let i = 0; i < index.length; i++) {
            // Where an edge passes the nearest the eye can see.
            const next = i % 3 === 2 ? index[i - 2] : index[i + 1]
            a.fromBufferAttribute(at, index[i]).applyMatrix4(mesh.matrixWorld)
            b.fromBufferAttribute(at, next).applyMatrix4(mesh.matrixWorld)
            if (a.z > -eye.near === b.z > -eye.near) continue
            a.lerp(b, (-eye.near - a.z) / (b.z - a.z))
            assert.ok(Math.abs(a.x) > wide || Math.abs(a.y) > high, `${name} ${mesh.name} ${aspect.toFixed(2)} after ${seconds} s: open at ${a.x.toFixed(3)}, ${a.y.toFixed(3)}`)
          }
        }
      }
})

test('the eye looks down the barrel: rib and bead in view, target above, no stock in the way', () => {
  // Beside the lever-action's slim rear sight; straight down the ribs.
  for (const [name, aside] of [['Shotgun', 0], ['Double-barrel', 0], ['Lever-action', 0.012]] as const) {
    const { hands } = raised(name, 16 / 9), { bead } = arsenal(name)!.pivots
    // Rays that fall a few degrees below the front sight meet the gun ever further out.
    const reach = [5, 3.5, 2.6, 1.6, 0.9].map((down) => {
      const ray = new T.Raycaster(new T.Vector3(), new T.Vector3(aside, -Math.tan((down * Math.PI) / 180), -1).normalize())
      return ray.intersectObjects(held(hands), false)[0]?.distance ?? Infinity
    })
    for (let i = 1; i < reach.length; i++) assert.ok(reach[i] > reach[i - 1] - 0.02, `${name} ${reach.map((r) => r.toFixed(3))}`)
    assert.ok(reach[4] > 0.4, `${name}: the barrel is hidden, ${reach.map((r) => r.toFixed(3))}`)
    assert.ok(reach[0] < 0.36 && -bead.at[2] > 0.5, name)
  }
})

test('the bullet lands where the front sight points, at 10 and at 50 metres', async () => {
  const field: World = {
    buildings: [],
    terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
    water: [],
    roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
  }
  for (const name of guns) {
    const { hands, focus } = raised(name, 16 / 9), { bead, sight } = arsenal(name)!.pivots
    const front = new T.Vector3(...(bead ?? sight).at).applyMatrix4(hands.matrixWorld)
    for (const distance of [10, 50]) {
      const sim = await createSim(field, ['one']), s = sim.state, p = s.players.one
      Object.assign(s, { zombies: [], vehicles: [], gas: [], pickups: [], caches: [], infiltration: false })
      Object.assign(p, { x: 0, y: 4, z: 100, yaw: 0, pitch: 0.06, slot: 0, cooldown: 0, reload: 0, aim: true, speed: 0 })
      p.gear = [{ name, ammo: 6, reserve: 9 }]
      sim.step({ one: { fire: true, aim: true, yaw: 0, pitch: 0.06 } })
      const w = weapons[name], shot = s.shots[0]
      assert.ok(shot, name)
      // On along its path to the distance, by the game's own steps.
      let at = { x: shot.x, y: shot.y, z: shot.z }, v = { x: shot.vx, y: shot.vy, z: shot.vz }, time = 1 / 60, last = { x: 0, y: 4 + 1.62, z: 100 }
      for (; 100 - at.z < distance; time += 1 / 60) {
        last = at
        const next = advance(at, v, w.drag, 1 / 60)
        at = next.end
        v = next.v
      }
      const k = (distance - 100 + last.z) / (last.z - at.z), hit = { x: last.x + (at.x - last.x) * k, y: last.y + (at.y - last.y) * k }
      // Where the line through the front sight passes, and how far a falling
      // thing drops on the way. A scope's cross stands on the line itself.
      const off = focus.concealed ? { x: 0, y: 0 } : { x: front.x / -front.z, y: front.y / -front.z }
      const mark = { x: off.x * distance, y: 4 + 1.62 + (Math.tan(0.06) + off.y) * distance }
      const drop = 4.95 * time * time * 1.25
      const wide = Math.abs(hit.x - mark.x), low = mark.y - hit.y
      const slack = distance * (feels[name].aimed + 0.0035) + 0.01
      assert.ok(wide < slack, `${name} at ${distance} m: ${wide.toFixed(3)} m to the side`)
      assert.ok(low > -slack && low < drop + slack, `${name} at ${distance} m: ${low.toFixed(3)} m low`)
    }
  }
})

test('reloading from the sights turns the gun over smoothly, with its stock back', async () => {
  const { cheek } = await import('../src/arsenalShade')
  for (const name of ['Lever-action', 'Shotgun', 'Double-barrel']) {
    const { hands, step, p } = raised(name, 16 / 9)
    const side = () => new T.Vector3(1, 0, 0).transformDirection(hands.matrixWorld)
    let was = side(), turned = 0
    const time = weapons[name].reload
    for (let i = 1; i <= 30; i++) {
      p.reload = Math.max(0.01, time - i / 60)
      step(1)
      const now = side()
      assert.ok(now.angleTo(was) < 0.17, `${name} turns ${now.angleTo(was).toFixed(2)} in a step`)
      turned += now.angleTo(was)
      was = now
      if (turned > 0.7) assert.ok(cheek.value.x > 0.25, `${name} lies over with its stock cut at ${cheek.value.x.toFixed(2)}`)
    }
  }
})

test('bringing a gun up and down never jumps, and the stock is whole again at the hip', async () => {
  const { cheek } = await import('../src/arsenalShade')
  for (const name of iron) {
    const { hands, step, p } = raised(name, 16 / 9)
    const { sight } = arsenal(name)!.pivots
    const where = () => new T.Vector3(...sight.at).applyMatrix4(hands.matrixWorld)
    for (const aim of [false, true, false]) {
      p.aim = aim
      let was = where(), stock = cheek.value.x
      for (let i = 0; i < 40; i++) {
        step(1)
        const now = where()
        assert.ok(now.distanceTo(was) < 0.075, name + ' ' + now.distanceTo(was))
        if (stock < 9) assert.ok(Math.abs(cheek.value.x - stock) < 0.08, name)
        was = now
        stock = cheek.value.x
      }
    }
    // Longer than any butt.
    assert.ok(cheek.value.x > 0.4, name)
  }
})
