import * as T from 'three'
import { createSim, type Simulation } from '../src/sim'
import { Horde } from '../src/horde'
import type { World } from '../src/world'

// The page behind bench/moves.mjs: the real simulation and the real crowd on a
// flat field with a 5 m shed, staged and filmed from any side.
export type Scene = {
  label: string
  /** Run once: sim, s, p, spawn(kind, ahead, side, more) are there. The player stands at 0,200 looking up the field. */
  setup: string
  /** Run before every tick, with n, the tick. */
  tick?: string
  /** From the player's eyes, or from a point looking at another. */
  from: 'eye' | [number, number, number]
  at?: [number, number, number]
  fov?: number
  quality?: number
  night?: boolean
  /** Without the times and the label. */
  plain?: boolean
  /** The ticks to show. */
  ticks: number[]
}
const field: World = {
  buildings: [
    { id: 'shed', h: 5, p: [[20, 180], [40, 180], [40, 200], [20, 200]] },
    { id: 'hall', h: 50, p: [[-600, -10], [-580, -10], [-580, 10], [-600, 10]] },
  ],
  terrain: { x: -2200, z: -2200, step: 5000, cols: 2, rows: 2, heights: [4, 4, 4, 4] },
  water: [[[-1700, 1250], [-1000, 1250], [-1000, 1400], [-1700, 1400]]],
  roads: [{ name: 'Congress', p: [[0, 1250], [0, -550]], w: 20 }],
}
let R: T.WebGLRenderer, scene: T.Scene, sun: T.DirectionalLight, sky: T.HemisphereLight
const boot = () => {
  R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  R.toneMapping = T.ACESFilmicToneMapping
  R.shadowMap.enabled = true
  scene = new T.Scene()
  sun = new T.DirectionalLight(0xffeccf, 3)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 })
  sun.shadow.normalBias = 0.02
  sky = new T.HemisphereLight(0xc9dcec, 0x77705f, 1.5)
  const g = new T.Mesh(new T.PlaneGeometry(800, 800), new T.MeshStandardMaterial({ color: 0x8a8880 }))
  g.rotation.x = -Math.PI / 2
  g.position.y = 4
  g.receiveShadow = true
  const grid = new T.GridHelper(800, 800, 0x5a5a55, 0x74736d)
  grid.position.y = 4.002
  const shed = new T.Mesh(new T.BoxGeometry(20, 5, 20), new T.MeshStandardMaterial({ color: 0x9c8f7a }))
  shed.position.set(30, 6.5, 190)
  shed.receiveShadow = true
  scene.add(sky, sun, sun.target, g, grid, shed)
}
boot()
const aim = (cam: T.PerspectiveCamera, p: { x: number; y: number; z: number; yaw: number; pitch: number }) => {
  cam.position.set(p.x, p.y + 1.62, p.z)
  cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
  cam.updateMatrixWorld()
  return new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
}
async function film(o: Scene, w: number, h: number, columns: number) {
  const sim = await createSim(field, ['one'], 'clearer')
  const s = sim.state,
    p = s.players.one
  Object.assign(s, { zombies: [], vehicles: [], pickups: [], caches: [], gas: [], infiltration: false, hours: 10 })
  Object.assign(p, { x: 0, y: 4, z: 200, yaw: 0, pitch: 0, vehicle: '', inside: '', roof: '' })
  const spawn = (kind: string, ahead: number, side = 0, more = {}) =>
    Object.assign(sim.spawn({ x: p.x + side, y: 4, z: p.z - ahead }, '', kind as never), { yaw: Math.PI, look: undefined }, more)
  // One whose own number (seeds in src/attacks.ts) passes: the walk and the temper go by it.
  const own = (id: string) => {
    let h = 2166136261
    for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    return ((h ^ (h >>> 13)) >>> 0) / 4294967296
  }
  const pick = (test: (own: number) => boolean, kind: string, ahead: number, side = 0, more = {}) => {
    while (!test(own('e' + s.serial))) s.serial++
    return spawn(kind, ahead, side, more)
  }
  const hit = (m: object, name: string, part = 'torso', d = 30, from: object = p, force = 1) =>
    (sim as unknown as { damage(...a: unknown[]): void }).damage(m, p, d, part, name, from, force)
  const run = (code: string, n: number) => new Function('sim', 's', 'p', 'spawn', 'hit', 'n', 'S', 'pick', code)(sim, s, p, spawn, hit, n, stash, pick)
  const stash = {}
  run(o.setup, 0)
  sim.step({ one: {} })
  const horde = new Horde()
  await horde.dress(R, false)
  scene.add(horde)
  const night = !!o.night
  sun.intensity = night ? 0.12 : 3
  sky.intensity = night ? 0.2 : 1.5
  scene.background = new T.Color(night ? 0x10141a : 0x9aa5ab)
  const cam = new T.PerspectiveCamera(o.fov ?? (o.from === 'eye' ? 68 : 34), w / h, 0.05, 400)
  const page = document.createElement('canvas')
  page.width = columns * w
  page.height = Math.ceil(o.ticks.length / columns) * h
  const c = page.getContext('2d')!
  R.setSize(w, h, false)
  let n = 0
  for (const [i, t] of o.ticks.entries()) {
    while (n < t) {
      if (o.tick) run(o.tick, n)
      if (p.hp > 0) p.hp = 100
      sim.step({ one: {} })
      horde.update(sim as Simulation, p, o.quality ?? 3, 1 / 60, o.from === 'eye' ? aim(cam, p) : undefined)
      n++
    }
    if (o.from === 'eye') {
      cam.position.set(p.x, p.y + 1.62, p.z)
      cam.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
    } else {
      cam.position.set(o.from[0], o.from[1] + 4, o.from[2] + 200)
      cam.lookAt(o.at![0], o.at![1] + 4, o.at![2] + 200)
    }
    const l = o.at ?? [0, 0, -5]
    sun.position.set(l[0] - 6, 18, l[2] + 208)
    sun.target.position.set(l[0], 4, l[2] + 200)
    R.render(scene, cam)
    const x = (i % columns) * w,
      y = Math.floor(i / columns) * h
    c.drawImage(R.domElement, x, y)
    if (o.plain) continue
    c.font = '600 15px sans-serif'
    c.fillStyle = '#000a'
    c.fillRect(x, y, i ? 62 : w, 22)
    c.fillStyle = '#fff'
    c.fillText((t / 60).toFixed(2) + ' s' + (i ? '' : '   ' + o.label), x + 7, y + 16)
  }
  scene.remove(horde)
  return page.toDataURL('image/jpeg', 0.9)
}
Object.assign(window, { film })
