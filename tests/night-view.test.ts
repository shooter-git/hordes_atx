// The picture in the night vision goggles, and what a bare eye makes of the dark.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { nightLight, noLamp } from '../src/actorLight'
import { darkUniforms, moonlight, nightSky } from '../src/darkness'
import { shine } from '../src/eyeshine'
import { FriendLamps } from '../src/friendLamps'
import { gridPower } from '../src/gridPower'
import { carLamps, Headlamp, infrared, unlit, worn } from '../src/headlamp'
import { heatUniforms, patchHeat } from '../src/heatShade'
import { DarkEyes, Dazzle, dazzling, disc, filmed, gainOf, lids, Lids, lightAt, NightView, washOf } from '../src/nightView'
import { arms, weapons, type Player, type Sfx, type Simulation } from '../src/sim'
import { setSky, skyNow, skyUniforms, sunlight } from '../src/skyLight'
import { moods, type Mood } from '../src/skyMood'

const { clamp, lerp } = T.MathUtils

// The lights of the scene at an hour, as `light` in src/render.ts sets them.
function lights(hour: number, power: number, brightness = 1, mood: Mood = 'clear') {
  const dir = sunlight(hour % 24),
    air = moods[mood],
    day = clamp((dir.y + 0.18) * 5.6, 0, 1),
    hemi = new T.HemisphereLight(),
    sun = new T.DirectionalLight()
  gridPower.value = power
  setSky(dir, air)
  sun.color.copy(skyNow.beam)
  sun.intensity = day * 4 * air.beam + (1 - day) * lerp(moonlight.dead, moonlight.lit, power) * brightness * Math.max(0.35, air.beam)
  hemi.intensity = day * 2.51 * air.fill + (1 - day) * lerp(nightSky.dead, nightSky.lit, power) * brightness * (0.5 + 0.5 * air.fill)
  hemi.color.copy(skyNow.fill)
  hemi.groundColor.copy(skyNow.bounce)
  return { light: lightAt(hemi, sun), lit: power * (1 - day) }
}
const seen = (hour: number, power: number, brightness?: number, mood?: Mood) => {
  const { light, lit } = lights(hour, power, brightness, mood)
  return { light, gain: gainOf(light, lit), wash: washOf(light, lit, false) }
}

test('the goggles turn the light up most in the darkest night, and are washed out by day', () => {
  const blackout = seen(24, 0),
    storm = seen(24, 0, 1, 'storm'),
    street = seen(24, 1),
    noon = seen(12, 1)
  assert.ok(blackout.gain > 14 && blackout.gain < 20, String(blackout.gain))
  assert.ok(storm.gain > blackout.gain && storm.gain <= 24)
  assert.ok(street.gain < 0.4 * blackout.gain && street.gain > 3)
  assert.ok(noon.gain < 1.6 && noon.wash === 1)
  assert.equal(blackout.wash, 0)
  // Street lamps blind them, as the user was told.
  assert.ok(street.wash >= 0.29)
  // Of no use when a run begins, and of some half an hour later.
  assert.ok(seen(17.67, 1).wash > 0.9 && seen(18.25, 1).wash < 0.6)
  // Fog lights up before the lamp.
  assert.ok(washOf(blackout.light, 0, false, 0.05) > 0.3)
  gridPower.value = 1
})

test('the Brightness setting changes what the lamps of the scene give, and not what the goggles show', () => {
  for (const power of [0, 1]) {
    const [dim, plain, bright] = [0.75, 1, 1.4].map((b) => seen(24, power, b))
    for (const other of [dim, bright]) assert.ok(Math.abs((other.gain * other.light) / (plain.gain * plain.light) - 1) < 1e-6)
  }
  gridPower.value = 1
})

const flashing = Object.keys(weapons).filter((name) => {
  const p = { id: 'me', x: 0, y: 0, z: 0 } as Player
  return dazzling([{ type: 'shot', id: 'me', name, x: 0, y: 0, z: 0 }], p)
})

test('what has a flash of its own dazzles, and what is swung, thrown or strung does not', () => {
  for (const name of ['Pistol', 'Rifle', 'Shotgun', 'Double-barrel', 'Scoped rifle', 'Flare gun', 'Rocket launcher', 'Bazooka']) assert.ok(flashing.includes(name), name)
  for (const name of ['Crossbow', 'Compound bow', 'Nail gun', 'Machete', 'Cinder block', 'Molotov', 'Thermal imager']) assert.ok(!flashing.includes(name), name)
  const p = { id: 'me', x: 0, y: 0, z: 0 } as Player,
    e = (type: Sfx['type'], id: string, z: number, name = 'Pistol') => [{ type, id, name, x: 0, y: 0, z }]
  assert.ok(!dazzling(e('shot', 'friend', 3), p))
  assert.ok(dazzling(e('blast', 'friend', 24, 'Pipe bomb'), p) && !dazzling(e('blast', 'me', 26, 'Bazooka'), p))
})

test('no weapon held on makes the picture change more than once in a second', () => {
  // Those with a flash at their own rate, and whatever goes off close by at the rate it can be thrown or launched.
  const rates = [...flashing, 'Pipe bomb', 'Molotov', 'Fireworks', 'Propane tank'].map((name) => [name, arms(name)!.delay] as const)
  for (const [name, delay] of [...rates, ['M249', 0.08] as const])
    for (const calm of [1, 0.5]) {
      const dazzle = new Dazzle(),
        eyes = new DarkEyes(),
        dt = 1 / 60
      eyes.set(1)
      // How light the picture is, in the goggles and by eye, and how often it turned.
      const turns = { tube: [] as number[], eye: [] as number[] },
        was = { tube: { way: 0, end: 1 }, eye: { way: 0, end: 1 } }
      let since = 9
      for (let i = 0; i < 180; i++) {
        const bang = since >= delay
        since = bang ? dt : since + dt
        dazzle.update(bang, dt)
        eyes.update(true, dazzle.on, dt, calm < 1 ? 0.585 : 0.17)
        for (const [key, v] of [['tube', 1 - 0.42 * calm * dazzle.shock], ['eye', eyes.wide(1, 0) / 2.3]] as const) {
          const w = was[key]
          assert.ok(v <= 1 + 1e-9, name)
          // A tenth of the light one way, and then a tenth the other.
          if (w.way >= 0) {
            if (v > w.end) w.end = v
            else if (w.end - v >= 0.1) {
              Object.assign(w, { way: -1, end: v })
              turns[key].push(i)
            }
          } else if (v < w.end) w.end = v
          else if (v - w.end >= 0.1) {
            Object.assign(w, { way: 1, end: v })
            turns[key].push(i)
          }
        }
      }
      for (const [key, at] of Object.entries(turns)) {
        const most = Math.max(0, ...at.map((a) => at.filter((b) => b >= a && b < a + 60).length))
        assert.ok(at.length > 0, `${name} ${key} is felt`)
        assert.ok(most <= 3, `${name} ${key}: ${most} changes in a second`)
        if (delay < Dazzle.hold) assert.equal(at.length, 1, `${name} ${key} falls once and stays down`)
      }
    }
})

test('eyes get used to the dark over some seconds, in few steps, and lose it at once', () => {
  const eyes = new DarkEyes(),
    steps = new Set<number>(),
    go = (dark: boolean, seconds: number, dazzled = false) => {
      for (let t = 0; t < seconds; t += 1 / 60) {
        eyes.update(dark, dazzled, 1 / 60)
        steps.add(eyes.keen)
      }
    }
  go(true, 1)
  assert.ok(eyes.wide(1, 0) > 1.2 && eyes.wide(1, 0) < 1.9)
  go(true, 14)
  assert.ok(Math.abs(eyes.wide(1, 0) - 2.3) < 1e-9 && Math.abs(eyes.wide(1, 1) - 1.5) < 1e-9)
  // By day, and from high up where the night is lit more already, there is less to get used to.
  assert.equal(eyes.wide(0, 0), 1)
  assert.ok(eyes.wide(1, 0, 1.9) < 1.6 && eyes.wide(1, 1, 1.9) === 1)
  // A phone draws its kept street anew at each.
  assert.ok(steps.size <= 25, String(steps.size))
  go(true, 0.35, true)
  assert.ok(eyes.wide(1, 0) < 1.45)
  go(true, 14)
  // With the lamp lit, or in a room, where it always burns.
  go(false, 0.4)
  assert.ok(eyes.wide(1, 0) < 1.06)
  go(false, 0.4)
  assert.equal(eyes.keen, 0)
  // A shot before they are used to it does not help them.
  eyes.update(true, true, 2)
  assert.equal(eyes.keen, 0)
})

// A getter, which the type checker would take for the same all along.
const openness = (lid: Lids): number => lid.open
test('the goggles come down behind a hand and a moment of black, and turn round where they are', () => {
  const lid = new Lids(),
    go = (down: boolean, seconds: number) => {
      for (let t = 0; t < seconds - 1e-9; t += 0.01) lid.update(down, 0.01)
    }
  go(true, lids.hand - 0.02)
  assert.ok(!lid.shut)
  go(true, 0.04)
  assert.ok(lid.shut && openness(lid) === 0)
  go(true, lids.black + lids.up)
  assert.ok(lid.shut && openness(lid) === 1)
  go(false, lids.close + 0.01)
  assert.ok(lid.shut && openness(lid) === 0)
  go(false, lids.off)
  assert.ok(!lid.shut)
  go(true, 0.6)
  go(false, 0.04)
  const half = lid.open
  assert.ok(half > 0 && half < 1)
  // Pressed again halfway: no new black.
  let least = 1
  for (let i = 0; i < 20; i++) {
    lid.update(true, 0.01)
    least = Math.min(least, lid.open)
  }
  assert.ok(least >= half && openness(lid) === 1)
  // A long frame takes all of it at once.
  lid.update(false, 1)
  assert.ok(!lid.shut)
})

test('the haze worked out here is what three.js makes of the sky behind it', () => {
  // ACESFilmicToneMapping of a mid grey at an exposure of one, and white held under one.
  const grey = filmed(new T.Color(0.18, 0.18, 0.18), 1)
  assert.ok(Math.abs(grey.r - grey.b) < 0.01 && grey.g > 0.3 && grey.g < 0.6, String(grey.g))
  const full = filmed(new T.Color(9, 9, 9), 20)
  assert.ok(full.r <= 1 && full.g > 0.95)
  assert.ok(filmed(new T.Color(0, 0, 0), 20).g === 0)
})

// As much of a renderer as the passes ask for, and what was asked of it.
function stand(width: number, height: number) {
  const drawn: { target: T.WebGLRenderTarget | null; scene: T.Object3D; camera: T.Camera; clear: boolean; exposure: number; heat: number; haze: number[] }[] = []
  let target: T.WebGLRenderTarget | null = null,
    alpha = 0.25
  const color = new T.Color(0x123456),
    r = {
      autoClear: true,
      toneMappingExposure: 1.1,
      getDrawingBufferSize: (v: T.Vector2) => v.set(width, height),
      getClearColor: (c: T.Color) => c.copy(color),
      getClearAlpha: () => alpha,
      setClearColor: (c: T.ColorRepresentation, a: number) => {
        color.set(c)
        alpha = a
      },
      setRenderTarget: (t: T.WebGLRenderTarget | null) => (target = t),
      clear() {},
      render(scene: T.Object3D, camera: T.Camera) {
        drawn.push({ target, scene, camera, clear: r.autoClear, exposure: r.toneMappingExposure, heat: heatUniforms.heatOn.value[0], haze: [...skyUniforms.hazeSeen.value] })
      },
    }
  return { r: r as unknown as T.WebGLRenderer, drawn, left: () => [color.getHex(), alpha, r.autoClear, r.toneMappingExposure, heatUniforms.heatOn.value[0], skyUniforms.hazeSeen.value[3], target] }
}

test('the goggles draw the street once, square and brighter than it is, and leave everything as it was', () => {
  const eye = new T.PerspectiveCamera(70, 16 / 9, 0.045, 5900),
    scene = new T.Scene(),
    haze = new T.Color(0.03, 0.03, 0.05)
  for (const [direct, quality, width, height, side, rows] of [[true, 0, 1611, 745, 624, 624], [true, 0, 745, 1611, 728, 728], [false, 2, 1920, 1080, 904, 720], [true, 2, 1920, 1080, 904, 720]] as const) {
    const view = new NightView(),
      { r, drawn, left } = stand(width, height),
      was = left()
    view.lids.set(true)
    assert.ok(view.wear(true, false, 1 / 60))
    view.adjust(0.18, 0, false, 0, 1 / 60)
    const tube = view.aim(r, eye, quality, false)
    // As large as on the screen without them, and in the middle of it.
    assert.ok(Math.abs(Math.tan((tube.fov * Math.PI) / 360) / Math.tan((eye.fov * Math.PI) / 360) - side / height) < 1e-6)
    assert.ok(tube.aspect === 1 && Math.abs(view.lines - (height * rows) / side) < 1e-6)
    view.render(r, scene, { exposure: 1.1, bright: 1, haze, calm: 1, soft: 0.02, now: 5, dt: 1 / 60, direct })
    assert.equal(drawn.length, 5)
    const [street, quarter, , , last] = drawn
    assert.ok(street.scene === scene && street.camera === tube && !street.clear && street.heat === -1)
    assert.deepEqual([street.target!.width, street.target!.height], [rows, rows])
    assert.deepEqual([quarter.target!.width, last.target], [rows / 4, null])
    // Straight to the screen a material grades its own colours, before the film
    // curve, and the haze is graded for it. Otherwise it puts out light.
    const marked = street.target as unknown as { isXRRenderTarget: boolean }
    assert.equal(marked.isXRRenderTarget, direct)
    assert.equal(street.target!.texture.type, direct ? T.UnsignedByteType : T.HalfFloatType)
    assert.ok(Math.abs(street.exposure - (direct ? 1.1 * view.gain : 1.1)) < 1e-9)
    assert.equal(street.haze[3], +direct)
    if (direct) assert.ok(street.haze[2] > 0.5)
    assert.deepEqual(left(), was)
    assert.ok(view.on)
    view.release()
    assert.ok(!view.on)
  }
  assert.ok(disc.tall < 1)
})

test('a rehearsal has every pass of the goggles in it, a step each and into the kind of target it is used with', () => {
  for (const direct of [true, false]) {
    const view = new NightView(),
      { r, drawn, left } = stand(1920, 1080),
      kind = ({ target: t, scene }: (typeof drawn)[number]) => [((scene as T.Mesh).material as T.Material).uuid, t && [t.texture.type, t.texture.colorSpace, t.samples]].join()
    view.lids.set(true)
    view.wear(true, false, 1 / 60)
    view.adjust(0.18, 0, false, 0, 1 / 60)
    view.aim(r, new T.PerspectiveCamera(70, 16 / 9), 2, false)
    view.render(r, new T.Scene(), { exposure: 1.1, bright: 1, haze: new T.Color(), calm: 1, soft: 0.02, now: 5, dt: 1 / 60, direct })
    const used = drawn.splice(0).slice(1).map(kind)
    view.release()
    let steps = 0
    for (const _ of view.rehearse(r, direct)) {
      assert.equal(drawn.length, ++steps)
      // What comes between two steps draws to the screen (src/ats/warm.ts).
      assert.equal(left().at(-1), null)
    }
    assert.deepEqual(drawn.map(kind), used)
    view.release()
  }
})

test('what the goggles drew on is given back with them', () => {
  const view = new NightView(),
    { r, drawn } = stand(1920, 1080),
    gone = new Set<object>()
  view.lids.set(true)
  view.wear(true, false, 1 / 60)
  view.adjust(0.18, 0, false, 0, 1 / 60)
  view.aim(r, new T.PerspectiveCamera(70, 16 / 9), 2, false)
  view.render(r, new T.Scene(), { exposure: 1.1, bright: 1, haze: new T.Color(), calm: 1, soft: 0.02, now: 5, dt: 1 / 60, direct: false })
  const used = new Set(drawn.flatMap(({ target }) => target ?? []))
  assert.ok(used.size >= 4)
  for (const t of used) t.addEventListener('dispose', () => gone.add(t))
  view.release()
  assert.equal(gone.size, used.size)
})

test('a lamp or a flame right before them veils the goggles, and no more than all of it', () => {
  const veil = (close: number, lit = 0) => {
    const view = new NightView()
    view.lids.set(true)
    view.wear(true, false, 1 / 60)
    view.adjust(0.18, lit, false, 0, 1 / 60, close)
    return view.wash
  }
  assert.deepEqual([veil(0), veil(0.55)], [0, 0.55])
  assert.ok(veil(0.55, 1) > veil(0, 1) && veil(0.9, 1) <= 1)
})

test('a fire is turned up less in the goggles than what it lights', () => {
  const effects = readFileSync('src/effects.ts', 'utf8')
  assert.match(effects, /for \(const m of \[this\.puffs\.material, this\.scars\.material\]\) m\.uniforms\.burns\.value = gain \? Math\.min\(1, 4 \/ gain\) : 1/)
  assert.match(readFileSync('src/render.ts', 'utf8'), /this\.effects\.light\([^\n]*, this\.goggled \? this\.night\.gain : 0\)/)
  const [puffs, scars] = ['puffs', 'scars'].map((f) => readFileSync(`src/${f}.ts`, 'utf8'))
  // Flames and glows, and embers; not smoke, dust and blood.
  assert.match(puffs, /if\(vKind\.x>\.5\)c\*=burns;/)
  assert.match(scars, /vAdd>\.5\?c\*clear\*burns:/)
})

test('eyes used to the dark see what is near, and little more down the street than a lamp shows', () => {
  // Every shader that takes the haze takes this too, and the lake, which has its own.
  assert.match(readFileSync('src/skyLight.ts', 'utf8'), /darkEyes: skyUniforms\.darkEyes/)
  for (const file of ['skyLight.ts', 'lake.ts']) {
    const text = readFileSync('src/' + file, 'utf8'),
      [far, eyes] = ['=nightFar(', '=nightEyes('].map((s) => text.indexOf(s))
    // The street further off first, and the colours last.
    assert.ok(far > 0 && eyes > far, file)
  }
  const near = /nightFar\(vec3 c,float d\)\{\s*return c\/mix\(1\.,darkEyes\.y,smoothstep\((\d+)\.,(\d+)\.,d\)/.exec(readFileSync('src/skyLight.ts', 'utf8'))!
  const [from, to] = near.slice(1).map(Number)
  // All of it where an arm or a club reaches, and none past the reach of a lamp.
  assert.ok(from >= 10 && from <= 20 && to > from && to <= worn.reach, `${from} ${to} ${worn.reach}`)
})

test('what is held is out of focus in the goggles, and what lies on the ground is not', () => {
  patchHeat()
  const { dithering_fragment: code } = T.ShaderChunk
  assert.match(code, /#ifdef OPAQUE[\s\S]*#if defined\(HELD\)\|\|defined\(GRIPPED\)[\s\S]*heatOn\.x<0\.&&dot\(vViewPosition,vViewPosition\)<1\.5\)gl_FragColor\.a=0\./)
  // Pale skin close to the goggles' own lamp is as bright as a street lamp. It gets no disc.
  assert.match(code, /heatOn\.x<0\.&&heat>=0\.\)gl_FragColor\.a=\.9;/)
  // Nor road paint in the light of one.
  assert.match(code, /#if defined\(LAMBERT\)[^\n]*\nif\(heatOn\.x<0\.&&abs\(dot\(normal,viewMatrix\[1\]\.xyz\)\)>\.9\)gl_FragColor\.a=\.9;/)
  assert.ok(nightLight.includes(noLamp) && noLamp.includes('heatOn.x < 0.) heat = 0.;'))
  // A thermal camera is the only thing over nothing: a mere "is it on" would take goggles for one.
  for (const name of ['lake.ts', 'heatShade.ts', 'signArt.ts']) assert.doesNotMatch(readFileSync('src/' + name, 'utf8'), /!heatUniforms\.heatOn|heatOn\.x!=0/)
})

test('the eyes of one that has seen you show far down the street, and no others', () => {
  const at = (d: number, keen: boolean, tubes = false) => shine(d, 1, 1, 1, keen, tubes)
  assert.ok(at(70, true) > 0.05 && at(50, true) > 0.9)
  assert.equal(at(86, true), 0)
  assert.equal(at(31, false), 0)
  assert.equal(at(12, true), at(12, false))
  // Not with the lamp out, nor away from its beam.
  assert.equal(shine(50, 1, 1, 0, true), 0)
  assert.ok(shine(50, 1, 0.5, 1, true) < 0.2 * at(50, true))
  assert.ok(at(32, false, true) > 0.3 && at(44, false, true) === 0)
})

test('the lamp on the goggles is a sixth of the headlamp, and one put out leaves a car its own', () => {
  const lamp = new Headlamp(),
    camera = new T.PerspectiveCamera(),
    car = { x: 0, y: 0.6, z: -2, yaw: 0, dip: 0.05, power: 1 }
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 0.1)
  const own = lamp.intensity
  lamp.follow(camera, 1, 0.1, 1, undefined, infrared)
  assert.ok(Math.abs(lamp.intensity / own - 1 / 6) < 1e-9 && lamp.distance > worn.reach)
  lamp.follow(camera, 1, 0.1, 1, undefined, unlit)
  assert.equal(lamp.intensity, 0)
  for (let i = 0; i < 9; i++) lamp.follow(camera, 1, 0.1, 1, car, unlit)
  assert.equal(lamp.intensity, carLamps.power)
  // Out of the side window there is only your own.
  camera.rotation.y = 1.6
  camera.updateMatrixWorld()
  for (let i = 0; i < 9; i++) lamp.follow(camera, 1, 0.1, 1, car, unlit)
  assert.equal(lamp.intensity, 0)
})

test('a friend with the lamp out shows no light, and the lamp on goggles only to goggles', () => {
  const p = { id: 'me', x: 0, y: 0, z: 0, hp: 100, inside: '' } as Player,
    q = { id: 'you', x: 0, y: 0, z: -9, yaw: Math.PI, pitch: 0, hp: 100, inside: '' } as Player,
    sim = { state: { players: { me: p, you: q } }, visible: () => true } as unknown as Simulation,
    camera = new T.PerspectiveCamera(),
    head = (_: string, at: T.Vector3, turned: T.Quaternion) => {
      at.set(q.x, 1.5, q.z)
      turned.setFromAxisAngle(new T.Vector3(0, 1, 0), -q.yaw)
      return { front: new T.Vector3(0, 0.1, -0.13), rear: new T.Vector3(0, 0.1, 0.12) }
    },
    mate = () => darkUniforms.mateAt.value[3],
    look = (mine?: 'down', theirs?: 'down', out?: true) => {
      const lamps = new FriendLamps()
      Object.assign(p, { goggles: mine })
      Object.assign(q, { goggles: theirs, unlit: out })
      camera.position.set(0, 1.6, 0)
      camera.updateMatrixWorld()
      for (let i = 0; i < 40; i++) lamps.update(sim, p, camera, 1, 1 / 30, true, 0, 720, head)
      return [lamps.geometry.instanceCount, Math.round(mate())]
    }
  assert.deepEqual(look(), [1, worn.power])
  assert.deepEqual(look(undefined, undefined, true), [0, 0])
  assert.deepEqual(look(undefined, 'down'), [0, 0])
  assert.deepEqual(look('down', 'down'), [1, 0])
  // A white lamp dazzles them and leaves something to be seen.
  assert.deepEqual(look('down'), [1, Math.round(worn.power * 0.2)])
  // Straight in the face it veils them, the nearer the more; not past a wall,
  // nor turned aside, nor for a bare eye, nor from goggles.
  const blinds = (d: number, o: { mine?: 'down'; theirs?: 'down'; out?: true; yaw?: number; wall?: boolean; aside?: number } = {}) => {
    const lamps = new FriendLamps(),
      { mine = 'down', theirs, out, yaw = Math.PI, wall = false, aside = 0 } = o
    Object.assign(p, { goggles: 'mine' in o ? o.mine : mine })
    Object.assign(q, { goggles: theirs, unlit: out, yaw, z: -d })
    camera.rotation.y = aside
    camera.position.set(0, 1.6, 0)
    camera.updateMatrixWorld()
    lamps.update({ ...sim, visible: () => !wall } as unknown as Simulation, p, camera, 1, 1 / 30, true, 0, 720, head)
    return lamps.blinding
  }
  assert.ok(blinds(3) > 0.9 && blinds(12) > 0.2 && blinds(12) < 0.7 && blinds(25) === 0)
  for (const o of [{ mine: undefined }, { theirs: 'down' }, { out: true }, { yaw: 0 }, { wall: true }, { aside: 1 }] as const) assert.equal(blinds(3, o), 0, JSON.stringify(o))
  Object.assign(q, { z: -9 })
  camera.rotation.y = 0
  // From behind, the lamp on goggles has no small red one.
  q.yaw = 0
  assert.deepEqual(look('down', 'down'), [0, 0])
  assert.deepEqual(look('down')[0], 1)
})
