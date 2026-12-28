// The dark: how the grid fails, the headlamp, dim rooms and the smoke over the town.
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createSim } from '../src/sim'
import type { World } from '../src/world'
import type { Portal } from '@allthespaces/portal'
import { Together } from '../src/ats/together'
import { failing, gridCut, gridPower, outageHour, powerAt, setGridTime } from '../src/gridPower'
import { usualHour } from '../src/opening'
import { armoury } from '../src/arsenalShade'
import { finish } from '../src/gloves'
import { lamplight, setSky, skyNow, sunlight } from '../src/skyLight'
import { SteadyLights } from '../src/steadyLights'
import { carLamps, Headlamp, worn } from '../src/headlamp'
import { FriendLamps, reaches, type Head } from '../src/friendLamps'
import { beamUniforms, darkUniforms, decks, lampOn, patchLights, shadeDecks } from '../src/darkness'
import { lampsAt } from '../src/fleetModel'
import { condition, lightRoom, roomUniforms } from '../src/roomLight'
import { clearOfCapitol, girth, leaning, plumes } from '../src/plumes'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const capitol = [-48, 45] as const,
  start = [-163, 466] as const,
  shore = [-420, 1250] as const
// An evening for the grid to fail in, for a run that names its own hour.
const evening = 21 + 1 / 6

test('the grid goes block by block from the lake, and the Capitol last', () => {
  const at = (seconds: number) => setGridTime(evening + seconds / 1800, 0, 1800, evening)
  at(-1)
  assert.equal(gridPower.value, 1)
  assert.equal(gridCut.value[0], -1)
  const dark = ([x, z]: readonly [number, number]) => {
    for (let t = 2.6; t < 20; t += 0.05) {
      at(t)
      if (!powerAt(x, z)) return t
    }
    return Infinity
  }
  const [lake, street, dome] = [dark(shore), dark(start), dark(capitol)]
  assert.ok(lake + 1.5 < street && street + 1.5 < dome, [lake, street, dome].join())
  assert.ok(dome < failing.over)
  at(failing.over + 0.1)
  assert.equal(gridPower.value, 0)
  assert.equal(gridCut.value[0], -1)
  assert.equal(powerAt(...capitol), 0)
  // No more than three flashes in any second, for people whom flashes harm.
  for (const [x, z] of [shore, start, capitol]) {
    const falls: number[] = []
    let last = 1
    for (let t = 0; t < 14; t += 1 / 60) {
      at(t)
      const now = powerAt(x, z)
      if (now < last - 0.1) falls.push(t)
      last = now
    }
    for (const t of falls) assert.ok(falls.filter((a) => a >= t && a < t + 1).length <= 3, `flashes from ${t}`)
  }
  setGridTime(10, 0)
})

test('the grid fails on the second morning, unless the run names another hour, which its save keeps', async () => {
  const sim = await createSim(world, ['a']),
    works = (one: typeof sim) => one.powered(one.chargers.find((c) => c.grid)!)
  assert.equal(sim.state.outage, undefined)
  for (const [one, hour] of [[sim, outageHour], [await createSim(world, ['a']), evening]] as const) {
    if (hour === evening) one.state.outage = evening
    one.state.hours = hour - 1.5 / 60 / one.state.secondsPerHour
    const again = await createSim(world, ['a'])
    again.load(one.save())
    for (const run of [one, again]) {
      run.step()
      assert.equal(works(run), true)
      run.step()
      assert.equal(works(run), false)
    }
  }
})

test('friends have the same outage at the same moment, wherever they are', async () => {
  type Hear = (body: unknown, from: string) => void
  const ears = new Map<string, Map<string, Hear>>()
  const portal = (id: string) => {
    ears.set(id, new Map())
    return {
      me: { id },
      session: {
        players: [{ id: 'owner' }, { id: 'guest' }],
        get: () => null,
        set: async () => {},
        onChange: () => {},
        onPlayers: () => {},
        on: (type: string, f: Hear) => ears.get(id)!.set(type, f),
        send: (type: string, body: unknown, to: string) => ears.get(to)?.get(type)?.(JSON.parse(JSON.stringify(body)), id),
      },
    } as unknown as Portal
  }
  const page = globalThis as { document?: unknown }
  page.document = { documentElement: { classList: { toggle() {} } } }
  try {
    const mine = new Together(portal('owner'), () => 'runner'),
      theirs = new Together(portal('guest'), () => 'runner'),
      sim = await createSim(world, ['owner'], 'runner'),
      copy = await createSim(world, ['guest'], 'runner')
    sim.state.outage = evening
    sim.state.hours = evening - 0.4 / sim.state.secondsPerHour
    mine.own(sim)
    theirs.run = mine.run
    theirs.follow(copy, mine.run!)
    let gone = 0
    for (let i = 0; i < 40; i++) {
      const events = []
      for (let k = 0; k < 3; k++) events.push(...sim.step())
      mine.frame(sim, 'owner', events, 0.05)
      theirs.frame(copy, 'guest', [], 0.05)
      const [here, there] = [sim, copy].map((s) => s.state.hours >= evening)
      if (here !== there) gone++
    }
    assert.equal(copy.state.outage, evening)
    assert.ok(copy.state.hours > evening && gone <= 2, `${gone} looks apart`)
  } finally {
    delete page.document
  }
})

test('a spotlight is stood in for by a spotlight, aimed the same way', () => {
  const lamp = new Headlamp(),
    lights = new SteadyLights(lamp),
    camera = new T.PerspectiveCamera()
  camera.position.set(4, 2, 9)
  camera.rotation.y = 0.6
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 1 / 60)
  lights.update()
  const [stand] = lights.children as T.SpotLight[]
  assert.ok(stand.isSpotLight)
  assert.deepEqual([stand.intensity, stand.angle, stand.penumbra, stand.distance, stand.decay], [worn.power, worn.angle, worn.soft, worn.reach, -1])
  const way = stand.target.position.clone().sub(stand.position).normalize()
  assert.ok(way.distanceTo(camera.getWorldDirection(new T.Vector3())) < 1e-6)
  assert.ok(lights.children.includes(stand.target))
  lamp.visible = false
  lights.update()
  assert.equal(stand.intensity, 0)
})

test('the beam trails a turn of the head and then lies exactly still', () => {
  const lamp = new Headlamp(),
    camera = new T.PerspectiveCamera(),
    way = new T.Vector3()
  const off = () => lamp.target.position.clone().sub(lamp.position).angleTo(camera.getWorldDirection(way))
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 1 / 60)
  camera.rotation.y = 0.3
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 1 / 60)
  assert.ok(off() > 0.15, 'behind the head at first')
  for (let i = 0; i < 40; i++) lamp.follow(camera, 1, 1 / 60)
  assert.ok(off() < 1e-3)
  const key = lamp.key
  lamp.follow(camera, 1, 1 / 60)
  assert.equal(lamp.key, key)
  lamp.follow(camera, 0.5, 1 / 60)
  assert.notEqual(lamp.key, key, 'a kept picture of the street does not outlive a change of the lamp')
  // Nightfall does not have the street drawn anew all the time.
  const kept = new Set<string>()
  for (let need = 0; need <= 1; need += 1e-3) {
    lamp.follow(camera, need, 1 / 60)
    kept.add(lamp.key)
  }
  assert.ok(kept.size < 60, `${kept.size} pictures`)
  // Down a scope it is narrower and goes further.
  lamp.follow(camera, 1, 1 / 60, 4)
  assert.ok(lamp.angle < worn.angle * 0.6 && lamp.distance > worn.reach * 1.5)
})

test('smoke and blood are lit by the same lamp, as the eye has it', () => {
  const lamp = new Headlamp(),
    camera = new T.PerspectiveCamera(),
    { beamAt, beamWay, beamHue } = beamUniforms
  camera.position.set(-300, 12, 700)
  camera.rotation.set(-0.3, 2.1, 0, 'YXZ')
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 1 / 60)
  assert.ok(new T.Vector3(...beamWay.value).distanceTo(new T.Vector3(0, 0, -1)) < 1e-4)
  assert.ok(Math.hypot(...beamAt.value.slice(0, 3)) < 0.3)
  assert.ok(beamHue.value[0] > beamHue.value[2] && beamHue.value[2] > 0)
  lamp.follow(camera, 0, 1 / 60)
  assert.equal(beamHue.value[0], 0)
})

// The falloff of a lamp as the shaders have it, worked out here.
function lampHere() {
  patchLights()
  const pars = T.ShaderChunk.lights_pars_begin,
    body = (name: string) => pars.match(new RegExp(`float ${name}\\([^)]*\\)\\{(.*)\\}`))![1].replace(/float /g, 'let ').replace(/\b(min|pow)\(/g, 'Math.$1(')
  const smoothstep = (a: number, b: number, x: number) => T.MathUtils.smoothstep(x, a, b),
    { clamp } = T.MathUtils
  return {
    pars,
    near: new Function('smoothstep', 'far', body('lampNear')).bind(null, smoothstep) as (far: number) => number,
    nearCar: new Function('smoothstep', 'far', body('lampCar')).bind(null, smoothstep) as (far: number) => number,
    low: new Function('smoothstep', 'far', body('lampLow')).bind(null, smoothstep) as (far: number) => number,
    fall: new Function('clamp', 'far', 'reach', body('lampFall')).bind(null, clamp) as (far: number, reach: number) => number,
    shape: new Function('clamp', 'c', 'edge', body('lampShape')).bind(null, clamp) as (c: number, edge: number) => number,
  }
}

test('the headlamp leaves a face its features, however close it comes', () => {
  const { pars, near, nearCar, fall, shape } = lampHere()
  const light = (far: number, lamp = worn) => lamp.power * (lamp === carLamps ? nearCar : near)(far) * fall(far, lamp.reach)
  // Pale skin was pictured from 1.7 to 8 metres. Under about 3 its eyes, mouth and
  // sores can be read; at 5 it is a white patch, worst where few lines draw it.
  // A car's lamps are stronger, and whoever is in them is farther off.
  for (let far = 0.3; far < worn.reach; far += 0.1) assert.ok(light(far) < 3.2, `${light(far)} at ${far}`)
  for (let far = 0.3; far < carLamps.reach; far += 0.1) assert.ok(light(far, carLamps) < 4.2, `${light(far, carLamps)} at ${far}`)
  // Nobody grows much paler or darker over the last steps to you: a real lamp would
  // burn out whoever is near, and an eye that is used to it sees them as they were.
  for (const far of [1, 1.7, 2.4, 4, 6, 8]) assert.ok(light(far) > 2.2 && light(far) < 1.35 * light(1.7), `${light(far)} at ${far}`)
  // Further off they sink back into the dark, and their eyes are seen first. The
  // street there is still lit, until the lamp's reach ends.
  assert.ok(light(16) < 0.62 * light(6) && light(16) > 0.5 * light(6))
  assert.ok(light(20) > 1.1 && light(30) > 0.45 && light(worn.reach) < 0.01)
  // A hot middle and a long soft fall, with no step anywhere: on a wall there is
  // no rim to be seen, and the last of it goes over into what spills round you.
  let last = 1
  for (let off = 0.01; off < 0.9; off += 0.01) {
    const now = shape(Math.cos(off), Math.cos(worn.angle))
    assert.ok(now <= last && last - now < 0.025, `${last - now} at ${off}`)
    last = now
  }
  assert.equal(last, 0)
  // What a hanging face gets back is reckoned from the same light.
  assert.match(T.ShaderChunk.lights_fragment_begin, /wornLight\+=directLight\.color;\s*directLight\.direction/)
  assert.match(pars, /#define WORN_LIGHT/)
})

test('from the seat of a car a face is as light close before the hood as further off', () => {
  const { pars, nearCar, low, fall, shape } = lampHere(),
    lift = +(pars.match(/light\.direction=normalize\(lVector\+([.\d]+)\*lift\*up\)/)?.[1] ?? 0),
    [, up, front] = lampsAt.Sedan.head!,
    edge = Math.cos(carLamps.angle)
  // Someone in the way, by how far they are from the middle of the car. The
  // lamps are down by the bumper, and the face stands a metre over them.
  const light = (d: number) => {
    const ahead = d + front - 0.4,
      over = 1.62 - up,
      far = Math.hypot(ahead, over),
      left = over * (1 - low(far)),
      on = (ahead * Math.cos(0.05) - left * Math.sin(0.05)) / Math.hypot(ahead, left)
    // From below less of it falls on a face, and so close by it is not let come from there.
    return carLamps.power * shape(on, edge) * nearCar(far) * fall(far, carLamps.reach) * (0.15 + (0.85 * ahead) / Math.hypot(ahead, over * (1 - lift * low(far))))
  }
  for (let d = 3; d <= 9; d += 0.25) assert.ok(light(d) > 0.8 * light(9) && light(d) < 1.5 * light(9), `${light(d)} at ${d}, ${light(9)} at 9`)
  // The lighting knows a car's lamp from your own.
  const lamp = new Headlamp(),
    camera = new T.PerspectiveCamera()
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 1 / 60, 1, { x: 0, y: up, z: front, yaw: 0, dip: 0.05, power: 1 })
  assert.equal(lamp.decay, -2)
  lamp.follow(camera, 1, 1 / 60)
  assert.equal(lamp.decay, -1)
})

test('a lamp that is off is not worked out on every pixel', () => {
  patchLights()
  const lights = T.ShaderChunk.lights_fragment_begin,
    lamps = lights.slice(0, lights.indexOf('NUM_SUN_LIGHTS > 0 ) && defined( RE_Direct )'))
  assert.equal(lamps.match(/if \( directLight\.visible \) RE_Direct\(/g)?.length, 2, 'the flashes and fires, and the headlamp')
  assert.equal(lamps.match(/^\s*RE_Direct\( directLight/gm)?.length, 1, "and a friend's, which looks for itself")
  assert.match(T.ShaderChunk.lights_pars_begin, /if\(spotLight\.color==vec3\(0\.\)\)\{[^}]*light\.visible=false;/)
  // On Low three's own sums for a spot light are not even there.
  assert.match(T.ShaderChunk.lights_pars_begin, /#ifdef NO_MATE\s+light\.color=vec3\(0\.\);\s+light\.visible=false;\s+#else\s+float spotAttenuation[\s\S]*?light\.visible = false;\s+\}\s+#endif/)
})

test('blood is held up out of the beam, not in it', () => {
  const lamp = new Headlamp(),
    camera = new T.PerspectiveCamera()
  camera.position.set(5, 2, 9)
  camera.updateMatrixWorld()
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert()
  lamp.follow(camera, 1, 1 / 60)
  const on = (x: number, z: number) => lampOn(new T.Vector3(5 + x, 2, 9 + z), camera)
  assert.ok(on(0, -4) > 0.95)
  assert.ok(on(0, -30) < on(0, -20))
  for (const [x, z] of [[4, -1], [0, 4], [0, -60]]) assert.equal(on(x, z), 0)
  lamp.follow(camera, 0, 1 / 60)
  assert.equal(on(0, -4), 0, 'the lamp is off')
})

test('friends wear lamps you can see, and the nearest lights the street at High alone', async () => {
  const sim = await createSim(world, ['a']),
    lamps = new FriendLamps(),
    camera = new T.PerspectiveCamera(),
    // Not drawn as themselves yet, and then with the lamp on the brow.
    none = () => undefined,
    drawn = (_: string, at: T.Vector3, turned: T.Quaternion) => {
      at.set(b.x, b.y + 1.5, b.z)
      turned.setFromAxisAngle(new T.Vector3(0, 1, 0), -b.yaw)
      return { front: new T.Vector3(0, 0.1, -0.13), rear: new T.Vector3(0, 0.1, 0.12) }
    },
    { mateAt, mateWay } = darkUniforms
  const b = sim.join('b', 'runner')!,
    p = sim.state.players.a
  Object.assign(b, { x: p.x + 3, y: p.y, z: p.z - 8, yaw: 0, pitch: 0, inside: p.inside })
  camera.position.set(p.x, p.y + 1.62, p.z)
  camera.updateMatrixWorld()
  const go = (dark: number, beams: boolean, head: Head = drawn) => {
    for (let i = 0; i < 40; i++) lamps.update(sim, p, camera, dark, 1 / 30, beams, 0.001, 720, head)
    return [lamps.geometry.instanceCount, mateAt.value[3]]
  }
  assert.deepEqual(go(0, true), [0, 0], 'not by day')
  assert.deepEqual(go(1, false), [1, 0], 'at Low a point of light and no more')
  assert.equal(lamps.geometry.getAttribute('glare').getX(0), -1, 'red from behind')
  const [count, light] = go(1, true)
  assert.ok(count === 1 && light > 0.9 * worn.power)
  // The plain body that stands in until theirs is here has no lamp on it: the
  // street is lit all the same, and no point of light hangs beside its head.
  const [dots, beam] = go(1, true, none)
  assert.ok(dots === 0 && beam > 0.9 * worn.power, `${dots} ${beam}`)
  assert.ok(mateWay.value[2] < -0.99 && mateWay.value[3] > 5)
  b.yaw = Math.PI
  go(1, true)
  assert.ok(lamps.geometry.getAttribute('glare').getX(0) > 0.5 && mateWay.value[2] > 0.99)
  b.hp = 0
  assert.deepEqual(go(1, true), [0, 0], 'out when they go down')
  // It stops at a wall, or a friend in the next street would light yours.
  const wall = { visible: (a: { z: number }, c: { z: number }) => !(a.z > -9 && c.z < -9) }
  assert.equal(reaches(wall, new T.Vector3(), new T.Vector3(0, 0, -1), 46), 14)
})

test('what spills beside the beam keeps the bark of a tree next to you and leaves your own hands dim', () => {
  patchLights()
  const [, held, other] = T.ShaderChunk.lights_pars_begin.match(/#ifdef HELD\s+spill\*=([^;]+);\s+#else\s+spill\*=([^;]+);/)!,
    much = (code: string, far: number, ahead: number, car = 0) => {
      const { smoothstep, lerp } = T.MathUtils,
        close = lerp(0.3 + 0.7 * smoothstep(far, 0.5, 1.5), 1, car)
      return new Function('mix', 'smoothstep', 'close', 'geometryPosition', 'eye', 'car', 'return ' + code)(lerp, (a: number, b: number, x: number) => smoothstep(x, a, b), close, { z: -ahead * far }, far, car) as number
    }
  // Half a metre off, out to the side: a trunk, and a glove in the corner of the eye.
  assert.ok(much(other, 0.5, 0.2) > 1.2, String(much(other, 0.5, 0.2)))
  assert.ok(much(held, 0.5, 0.2) < 0.15 && much(held, 0.5, 0.9) < 0.35, `${much(held, 0.5, 0.2)} ${much(held, 0.5, 0.9)}`)
  // Gloves and guns say that they are held.
  const glove = new T.MeshStandardMaterial()
  finish(glove, true)
  for (const m of [armoury, glove]) assert.ok('HELD' in m.defines!)
})

test('a run begins at dusk with the windows lit, which come on in the last gold of the day', () => {
  const at = (hour: number) => {
    setGridTime(hour, 0)
    const { y } = sunlight(hour)
    setSky(sunlight(hour))
    const bright = (c: T.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b,
      { edge, fill, beam } = skyNow
    return { lit: lamplight(y), dark: 1 - Math.max(0, Math.min(1, (y + 0.18) * 5.6)), warm: edge.r / edge.b, beam: beam.r / beam.b, fill: bright(fill) }
  }
  const [noon, gold, begin, night] = [12, 17, usualHour, 18.5].map(at)
  assert.ok(noon.lit === 0 && at(10).lit === 0, 'not by day')
  assert.ok(gold.lit > 0.3 && gold.dark < 0.01, `${gold.lit} lit at ${gold.dark} dark`)
  // A run opens on lit windows while there is still daylight to see by.
  assert.ok(begin.lit > 0.85 && begin.dark > 0.1 && begin.dark < 0.35, `${begin.lit} lit at ${begin.dark} dark`)
  assert.ok(night.lit === 1 && night.dark === 1)
  // Warm along the horizon and on the walls the sun still reaches, but faces keep their light.
  assert.ok(gold.warm > 1.5 && noon.warm < 0.9 && gold.beam > 2.5, `${gold.warm} ${noon.warm} ${gold.beam}`)
  assert.ok(begin.warm > 1.1 && begin.beam > 2.5, `${begin.warm} ${begin.beam}`)
  for (const { fill } of [gold, begin]) assert.ok(Math.abs(fill - noon.fill) < 0.07, `${fill} for ${noon.fill}`)
  // The lamps are never behind the dark, morning or evening.
  for (let hour = 0; hour < 24; hour += 0.1) assert.ok(at(hour).lit >= at(hour).dark - 1e-6, `at ${hour}`)
})

test('a car lights the road ahead of it, and your own lamp what you see to the side', () => {
  const lamp = new Headlamp(),
    camera = new T.PerspectiveCamera(),
    car = { x: 10, y: 0.9, z: -3, yaw: 0, dip: 0.05, power: 1 }
  camera.updateMatrixWorld()
  lamp.follow(camera, 1, 1 / 60, 1, car)
  assert.deepEqual(lamp.position.toArray(), [10, 0.9, -3])
  camera.rotation.y = 1.4
  camera.updateMatrixWorld()
  for (let i = 0; i < 60; i++) lamp.follow(camera, 1, 1 / 60, 1, car)
  assert.ok(lamp.position.length() < 0.5)
})

test('a parking deck is dark well inside and not on its open edge or outdoors', () => {
  patchLights()
  assert.ok(T.ShaderChunk.lights_fragment_begin.includes('torchlight'))
  for (const d of decks.filter((d) => Math.min(d.w, d.l) > 12)) {
    assert.equal(shadeDecks(d.x, d.top - 1.5, d.z), 1)
    assert.equal(shadeDecks(d.x, d.top + 1.7, d.z), 0)
  }
  assert.equal(shadeDecks(start[0], 20, start[1]), 0)
  // On a walk past them none goes dark or light all at once.
  const { deckAt, deckSize } = darkUniforms
  let last = new Map<string, number>()
  for (let i = 0; i <= 1200; i++) {
    const now = new Map<string, number>()
    shadeDecks(-300 - i * 0.5, 15, 420 + i * 0.5)
    for (const k of [0, 4]) if (deckSize.value[k + 3]) now.set(deckAt.value.slice(k, k + 2).join(), deckSize.value[k + 3])
    for (const id of new Set(i ? [...now.keys(), ...last.keys()] : [])) assert.ok(Math.abs((now.get(id) ?? 0) - (last.get(id) ?? 0)) < 0.15, `at ${i}`)
    last = now
  }
})

test('a lobby is dim by day, darker at night and darkest without the grid', () => {
  // A lobby whose lamps all work.
  const id = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'].find((a) => [0, 500, 1000].every((t) => condition(a, t) === 1))!,
    at = { x: start[0], z: start[1] }
  const level = (hour: number) => {
    setGridTime(hour, 0)
    const { sky, lamp } = lightRoom(id, at, 0, hour % 24 > 7 && hour % 24 < 17 ? 1 : 0, 1)
    return { sky, lamp, bulbs: roomUniforms.roomLamp.value[0], sign: roomUniforms.roomRest.value[0], from: [...roomUniforms.roomDay.value], pane: [...roomUniforms.roomPane.value], street: [...roomUniforms.roomStreet.value] }
  }
  const [day, night, dark] = [12, 22, 46].map(level)
  assert.ok(day.sky > night.sky && night.sky > 2 * dark.sky)
  assert.ok(day.bulbs > night.bulbs && dark.bulbs === 0)
  assert.ok(day.sign === 0 && dark.sign === 1, 'the door signs go to their batteries')
  // What stands in the windows: the sky by day, and by night a dark blue over
  // the warm light of the street, which goes with the grid.
  assert.deepEqual([day.pane, Math.max(...day.street), Math.max(...dark.street)], [day.from, 0, 0])
  assert.ok(night.pane[2] > 1.4 * night.pane[0] && night.pane[2] < 0.12 && night.street[0] > 2 * night.street[2])
  assert.ok(dark.lamp === 1 && night.lamp < 0.5)
  setGridTime(10, 0)
})

test('no smoke is ever in front of the Capitol', () => {
  let shown = 0
  for (let x = -1500; x <= 900; x += 150)
    for (let z = -1100; z <= 1700; z += 140)
      for (const hours of [11, 18, 22, 31, 47]) {
        const eye = { x, z },
          lean = leaning(hours),
          middle = Math.atan2(capitol[0] - x, z - capitol[1])
        for (const p of plumes) {
          const share = clearOfCapitol(eye, p, lean)
          assert.ok(share >= 0 && share <= 1)
          if (!share) continue
          shown++
          // Any height of it, either edge: off the dome, 30 m to each side.
          for (let up = 0; up <= 1; up += 0.05) {
            const k = up ** 1.55 * lean.reach * p.size,
              dx = p.x + lean.x * k - x,
              dz = p.z + lean.z * k - z,
              away = Math.atan2(dx, -dz) - middle,
              gap = Math.abs(Math.atan2(Math.sin(away), Math.cos(away))) - Math.atan2(girth(up) * p.size, Math.hypot(dx, dz))
            assert.ok(gap > 0.02, `${x},${z} at ${hours}: ${gap}`)
          }
        }
      }
  assert.ok(shown > 1000)
})
