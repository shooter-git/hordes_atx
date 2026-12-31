import * as T from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { ActorLight } from '../src/actorLight'
import { openArsenal } from '../src/arsenal'
import { patchHeat } from '../src/heatShade'
import { people, personOf } from '../src/people'
import { weapons, type Player, type Sfx } from '../src/sim'
import { readSurvivors, Survivor, useSurvivors } from '../src/survivors'

// The page behind bench/company.mjs: the other players in a plain studio.
export type Act = {
  // Which of the six, and what they hold.
  who?: number
  item?: string
  // Metres a second, and which way against the way they face, in degrees.
  speed?: number
  way?: number
  turning?: number
  pitch?: number
  aim?: boolean
  // Raise it then, and what they had out until 0.6 s.
  aimAt?: number
  before?: string
  // Shoot this often, in seconds; how far into a reload to stop, 0 to 1.
  fire?: number
  reload?: number
  jump?: number
  // Struck then, and killed then.
  hurt?: number
  dead?: number
  // Down with a friend about then, and up again then.
  down?: number
  up?: number
  // In free fall, or under a canopy.
  rig?: 'freefall' | 'canopy'
  // Seeing to a friend who is down: who, how far ahead and to the right, and the way they face, in degrees.
  help?: { who: number; ahead: number; right?: number; faces?: number }
  // Up a flight of steps.
  stairs?: boolean
  // Seconds to run before the picture.
  t?: number
  // The camera: degrees round from behind, its height, distance, and what it looks at.
  round?: number
  high?: number
  far?: number
  at?: number
  fov?: number
  night?: boolean
  small?: boolean
}
const idFor = (who: number) => {
  for (let i = 0; ; i++) if (personOf('p' + i).index === who) return 'p' + i
}
const steps = 9,
  rise = 0.17,
  tread = 0.32
const flight = (_x: number, z: number) => Math.max(0, Math.min(steps, Math.floor((-z - 2) / tread))) * rise
const flat = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
type Stage = { p: Player; s: Survivor; act: Act; time: number; shot: number; tx: number; tz: number; friend?: { p: Player; s: Survivor } }
const stairs = new T.Group()
let renderer: T.WebGLRenderer, scene: T.Scene, sun: T.DirectionalLight, sky: T.HemisphereLight
const load = async () => {
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  document.body.append(renderer.domElement)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.setScissorTest(true)
  scene = new T.Scene()
  scene.background = new T.Color(0x8d979c)
  sky = new T.HemisphereLight(0xc9dcec, 0x77705f, 1.5)
  sun = new T.DirectionalLight(0xffeccf, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 })
  sun.shadow.bias = -0.0004
  sun.shadow.normalBias = 0.02
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: 0x8a8880 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  const lines = new T.GridHelper(400, 800, 0x5a5a55, 0x74736d)
  lines.position.y = 0.002
  for (let i = 1; i <= steps; i++) {
    const box = new T.Mesh(new T.BoxGeometry(2.4, rise, i === steps ? 12 : tread), new T.MeshStandardMaterial({ color: i % 2 ? 0x9a958a : 0x8f8a80 }))
    box.position.set(0, (i - 0.5) * rise, -2 - (i + 0.5) * tread - (i === steps ? 6 - tread / 2 : 0))
    box.castShadow = box.receiveShadow = true
    stairs.add(box)
  }
  scene.add(stairs, sky, sun, sun.target, ground, lines)
  patchHeat()
  await MeshoptDecoder.ready
  const bytes = async (f: string) => (await fetch(f)).arrayBuffer()
  for (const name of ['arsenal', 'gear']) openArsenal(await bytes(name + '.bin'), MeshoptDecoder, name)
  const ktx = new KTX2Loader().setTranscoderPath('basis/').detectSupport(renderer)
  const color = await ktx.loadAsync('survivors-color.ktx2'),
    skins = await ktx.loadAsync('survivors-skin.ktx2'),
    normal = await ktx.loadAsync('survivors-normal.ktx2')
  for (const t of [color, skins]) {
    t.colorSpace = T.SRGBColorSpace
    t.anisotropy = 8
  }
  useSurvivors(readSurvivors(await bytes('survivors.bin'), MeshoptDecoder), new ActorLight(), color, skins, normal)
}
const ready = load()
function begin(act: Act): Stage {
  const id = idFor(act.who ?? 0) ?? 'p0',
    name = act.before ?? act.item ?? 'Rifle'
  const p = { id, x: 0, y: 0, z: 0, yaw: 0, pitch: act.pitch ?? 0, hp: 100, role: 'scout', gear: [{ name, ammo: 5, reserve: 50 }], slot: 0, aim: !!act.aim, reload: 0, cooldown: 0, speed: 0, vy: 0, vehicle: '', inside: '', roof: '' } as unknown as Player
  const g: Stage = { p, s: new Survivor(p), act, time: 0, shot: 0.5, tx: 0, tz: 0 }
  if (act.help) {
    const q = { ...p, id: idFor(act.help.who), x: act.help.right ?? 0, z: -act.help.ahead, yaw: ((act.help.faces ?? 0) * Math.PI) / 180, hp: 0, down: 40, aim: false } as Player
    g.friend = { p: q, s: new Survivor(q) }
  }
  return g
}
function step(g: Stage, dt: number) {
  const { p, act } = g,
    floor = act.stairs ? flight : () => 0,
    a = p.yaw + ((act.way ?? 0) * Math.PI) / 180,
    v = act.speed ?? 0
  const before = g.time
  g.time += dt
  // As they come over the network: ten times a second, then eased.
  if (Math.floor(before * 10) !== Math.floor(g.time * 10)) {
    g.tx += Math.sin(a) * v * 0.1
    g.tz -= Math.cos(a) * v * 0.1
  }
  const k = 1 - Math.exp(-dt * 12)
  p.x += (g.tx - p.x) * k
  p.z += (g.tz - p.z) * k
  p.speed = v
  if (act.aimAt !== undefined) p.aim = g.time > act.aimAt
  if (act.before && g.time > 0.6) p.gear[0].name = act.item ?? 'Rifle'
  p.yaw += (act.turning ?? 0) * dt
  if (act.hurt && g.time > act.hurt) p.hp = 78
  if (act.dead && g.time > act.dead) p.hp = 0
  if (act.down && g.time > act.down) Object.assign(p, act.up && g.time > act.up ? { hp: 40, down: undefined } : { hp: 0, down: 40 })
  if (act.rig) p.rig = { phase: act.rig } as Player['rig']
  const events: Sfx[] = []
  if (act.fire && g.time > g.shot) {
    g.shot += act.fire
    events.push({ type: 'shot', id: p.id, name: p.gear[0].name, x: p.x, y: p.y, z: p.z } as Sfx)
  }
  const w = weapons[p.gear[0].name]
  p.reload = act.reload !== undefined ? Math.max(0.001, w.reload * (1 - Math.min(act.reload, Math.max(0, g.time - 0.6) / w.reload))) : 0
  const level = floor(p.x, p.z)
  if (act.jump !== undefined) {
    const t = g.time - act.jump
    p.vy = t > 0 && t < 0.73 ? 5.1 - 14 * t : 0
    p.y = level + (p.vy ? Math.max(0, 5.1 * t - 7 * t * t) : 0)
  } else p.y = level
  g.friend?.s.update(g.friend.p, { dt, events: [], away: 3, small: false, level, floor })
  if (g.friend) p.helping = g.friend.p.id
  const friend = g.friend && { at: g.friend.s.heart, down: true, yaw: g.friend.p.yaw }
  g.s.update(p, { dt, events, away: act.small ? 40 : 3, small: !!act.small, level, floor, friend })
}
function shoot(g: Stage, camera: T.PerspectiveCamera) {
  const { act, p, s } = g,
    r = ((act.round ?? 35) * Math.PI) / 180 - p.yaw,
    far = act.far ?? 3
  const at = flat(s.position.x, s.position.y + (act.at ?? 0.95), s.position.z)
  camera.position.set(at.x + Math.sin(r) * far, s.position.y + (act.high ?? 1.4), at.z + Math.cos(r) * far)
  camera.lookAt(at)
  sun.position.copy(at).add(flat(Math.sign(camera.position.x - at.x + 0.3) * 3, 7, -4))
  sun.target.position.copy(at)
  sun.intensity = act.night ? 0.15 : 3
  sky.intensity = act.night ? 0.25 : 1.5
  stairs.visible = !!act.stairs
  const all = g.friend ? [s, g.friend.s] : [s]
  scene.add(...all)
  renderer.render(scene, camera)
  scene.remove(...all)
}
async function sheet(acts: Act[], columns: number, w: number, h: number) {
  await ready
  const rows = Math.ceil(acts.length / columns)
  renderer.setSize(columns * w, rows * h)
  const report: string[] = []
  acts.forEach((act, i) => {
    const g = begin(act)
    for (let t = 0; t < (act.t ?? 1.5); t += 1 / 60) step(g, 1 / 60)
    const x = (i % columns) * w,
      y = (rows - 1 - Math.floor(i / columns)) * h
    renderer.setViewport(x, y, w, h)
    renderer.setScissor(x, y, w, h)
    shoot(g, new T.PerspectiveCamera(act.fov ?? 40, w / h, 0.05, 200))
    report.push(`${act.item ?? 'Rifle'} gap ${g.s.joints.gap.map((v) => (v * 1000).toFixed(1))} mm, ${renderer.info.render.triangles} triangles, ${renderer.info.render.calls} calls`)
  })
  return report.join('\n')
}
// One act over time, a strip of moments.
async function strip(act: Act, moments: number[], w: number, h: number, columns = moments.length) {
  await ready
  const rows = Math.ceil(moments.length / columns)
  renderer.setSize(columns * w, rows * h)
  const g = begin(act)
  moments.forEach((until, i) => {
    while (g.time < until) step(g, 1 / 60)
    const x = (i % columns) * w,
      y = (rows - 1 - Math.floor(i / columns)) * h
    renderer.setViewport(x, y, w, h)
    renderer.setScissor(x, y, w, h)
    shoot(g, new T.PerspectiveCamera(act.fov ?? 40, w / h, 0.05, 200))
  })
}
Object.assign(window, { sheet, strip, everyone: people.length })
