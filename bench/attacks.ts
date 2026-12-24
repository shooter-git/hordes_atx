import * as T from 'three'
import { Horde } from '../src/horde'
import type { Kind, Player, Simulation, Zombie } from '../src/sim'

// The page behind bench/attacks.mjs: the infected attacking in a plain studio,
// drawn by the game's own crowd code.
export type Act = {
  kind?: Kind
  // Who it is: which attack they make, how they carry themselves.
  id?: string
  look?: number
  // Where from: the eyes of whoever they attack, the front, or the side.
  from?: 'eye' | 'front' | 'side' | 'far'
  // Shot this many seconds into the attack.
  shot?: number
  // Tearing at a body, not at someone.
  meal?: boolean
  label?: string
  // Seconds into the attack when the blow lands, to mark it.
  lands?: number
  night?: boolean
}
type Stage = { act: Act; horde: Horde; sim: Simulation; z: Zombie; p: Player; time: number; camera: T.PerspectiveCamera }
const walk = 0.6,
  rest = 0.35
export const period = (kind?: Kind) => (kind === 'runner' ? 0.86 : 1.26)
let renderer: T.WebGLRenderer, scene: T.Scene, sun: T.DirectionalLight, sky: T.HemisphereLight
const load = async () => {
  renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.02
  renderer.shadowMap.enabled = true
  renderer.setScissorTest(true)
  scene = new T.Scene()
  scene.background = new T.Color(0x8d979c)
  sky = new T.HemisphereLight(0xc9dcec, 0x77705f, 1.5)
  sun = new T.DirectionalLight(0xffeccf, 3)
  sun.position.set(-3, 7, -5)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 20 })
  sun.shadow.normalBias = 0.02
  const ground = new T.Mesh(new T.PlaneGeometry(400, 400), new T.MeshStandardMaterial({ color: 0x8a8880 }))
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  const lines = new T.GridHelper(400, 800, 0x5a5a55, 0x74736d)
  lines.position.y = 0.002
  scene.add(sky, sun, sun.target, ground, lines)
}
const ready = load()
async function begin(act: Act, w: number, h: number): Promise<Stage> {
  const pace = act.kind === 'runner' ? 4.7 : 1.1
  const z = { id: act.id ?? 'a', x: 0, y: 0, z: walk * pace, yaw: 0, kind: act.kind ?? 'shambler', hp: 90, hit: 0, dead: 0, phase: 1, climb: 0, alert: 5, tx: 0, tz: 0, attack: 0, speed: pace, inside: '', roof: '', look: act.look } as unknown as Zombie
  if (act.meal) z.meal = 'x'
  const p = { id: 'p', x: 0, y: 0, z: -1.45, yaw: Math.PI, inside: '', roof: '' } as unknown as Player
  const sim = { state: { zombies: [z], players: { p }, vehicles: [], access: [] }, active: [z], access: [], ground: () => 0, support: () => ({ y: 0 }) } as unknown as Simulation
  const horde = new Horde()
  await horde.dress(renderer, false)
  const camera = new T.PerspectiveCamera(act.from === 'eye' ? 68 : 38, w / h, 0.045, 200)
  const low = act.kind === 'crawler'
  if (act.from === 'side') {
    camera.position.set(act.kind === 'heavy' ? 5 : 3.9, 1.3, -0.4)
    camera.lookAt(0, low ? 0.6 : 0.98, -0.4)
  } else if (act.from === 'front') {
    camera.position.set(0.9, 1.45, -4)
    camera.lookAt(0, low ? 0.6 : 0.98, 0)
  } else if (act.from === 'far') {
    camera.position.set(1.6, 1.6, -5)
    camera.lookAt(0, 0.95, 0)
    // Too far for a body of its own, as far as the game knows.
    p.z = -100
  } else {
    camera.position.set(0, 1.58, -1.45)
    camera.lookAt(0, low ? 0.55 : 1.36, 0)
  }
  return { act, horde, sim, z, p, time: 0, camera }
}
function step(g: Stage, dt: number) {
  const { z, act } = g
  g.time += dt
  const P = period(z.kind),
    t = g.time - walk
  z.speed = t < 0 ? (z.kind === 'runner' ? 4.7 : 1.1) : 0
  z.z = Math.max(0, z.z - z.speed * dt)
  const into = t < 0 ? -1 : t % (P + rest)
  z.attack = into >= 0 && into < P ? P - into : 0
  if (act.shot !== undefined && into > act.shot) {
    z.attack = 0
    z.hit = Math.max(0, 0.22 - (into - act.shot))
    z.reaction = 'torso'
  }
  g.horde.update(g.sim, g.p, 2, dt)
  return into
}
function draw(g: Stage, x: number, y: number, w: number, h: number) {
  renderer.setViewport(x, y, w, h)
  renderer.setScissor(x, y, w, h)
  sun.intensity = g.act.night ? 0.15 : 3
  sky.intensity = g.act.night ? 0.25 : 1.5
  scene.add(g.horde)
  renderer.render(scene, g.camera)
  scene.remove(g.horde)
}
let stages: Stage[] = [],
  page: HTMLCanvasElement
/** Sets the acts up, `columns` to a row. */
async function open(acts: Act[], columns: number, w: number, h: number) {
  await ready
  for (const g of stages) g.horde.clear()
  stages = []
  for (const act of acts) stages.push(await begin(act, w, h))
  const rows = Math.ceil(acts.length / columns)
  renderer.setSize(columns * w, rows * h)
  page = document.createElement('canvas')
  page.width = columns * w
  page.height = rows * h
}
const mark = (c: CanvasRenderingContext2D, act: Act, into: number, x: number, y: number, w: number, h: number, name = act.label ?? '') => {
  c.font = '600 15px sans-serif'
  c.fillStyle = '#000a'
  c.fillRect(x, y, w, 24)
  c.fillStyle = '#fff'
  c.fillText(name, x + 8, y + 17)
  const lands = act.lands
  if (into < 0 || lands === undefined || act.shot !== undefined) return
  if (into >= lands && into < lands + 0.1) {
    c.fillStyle = '#e02a1a'
    c.fillRect(x, y + h - 10, w, 10)
    c.fillText('HIT', x + w - 40, y + 17)
  }
}
/** The next frame of the film, as a JPEG. */
function frame(columns: number, w: number, h: number, dt: number) {
  const c = page.getContext('2d')!,
    rows = page.height / h
  const into = stages.map((g, i) => {
    let t = 0
    for (let k = 0; k < Math.round(dt * 60); k++) t = step(g, 1 / 60)
    draw(g, (i % columns) * w, (rows - 1 - Math.floor(i / columns)) * h, w, h)
    return t
  })
  c.drawImage(renderer.domElement, 0, 0)
  stages.forEach((g, i) => mark(c, g.act, into[i], (i % columns) * w, Math.floor(i / columns) * h, w, h))
  return page.toDataURL('image/jpeg', 0.9)
}
/** Each act as a row of moments, in seconds since its attack began. */
function strip(moments: number[], w: number, h: number) {
  renderer.setSize(moments.length * w, stages.length * h)
  page.width = moments.length * w
  page.height = stages.length * h
  const c = page.getContext('2d')!
  const seen: number[][] = []
  stages.forEach((g, r) => {
    seen.push([])
    moments.forEach((m, i) => {
      let into = -1
      while (g.time < walk + m) into = step(g, 1 / 60)
      draw(g, i * w, (stages.length - 1 - r) * h, w, h)
      seen[r][i] = into
    })
  })
  c.drawImage(renderer.domElement, 0, 0)
  stages.forEach((g, r) => moments.forEach((m, i) => mark(c, g.act, seen[r][i], i * w, r * h, w, h, (i ? '' : (g.act.label ?? '') + '  ') + m.toFixed(2) + ' s')))
  return page.toDataURL('image/jpeg', 0.92)
}
Object.assign(window, { open_: open, frame, strip })
