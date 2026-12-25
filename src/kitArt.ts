import * as T from 'three'
import { sample } from './balloonGear'
import { Batch, lit } from './mesh'
import { modelledKit, noseOf } from './fleetModel'
import { hulls, kits, type Kit, type Vehicle } from './sim'
import { kitBody } from './upgrades'

// Upgrade kits as found on the street, and as fitted to each vehicle. Model
// space as fleet.ts: metres, +y up, the nose toward -z.
const shell = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: 0.3, roughness: 0.55 })
const pi = Math.PI
const steel = 0x8f969b, dark = 0x202224, black = 0x111213, red = 0xc4261d, yellow = 0xe0b12a, orange = 0xe36a1f
const white = 0xe9e7e1, olive = 0x4a4f33, rubber = 0x1a1a1a, chrome = 0xc9cdd0

// The lid colour says which vehicle a kit fits, so a case is told at a glance.
const lid: Record<string, number> = {
  Grackle: 0x2f3a2c, Paramotor: 0x2b6f8a, 'Fire truck': 0xa32a20, 'Police cruiser': 0x23324f, 'City bus': 0x3f6e3a,
  Pickup: 0x8a5a2b, Sedan: 0x5d5f63, 'Golf cart': 0x6a7a2f, 'E-scooter': 0x3a3a46, Bike: 0x2d5f5a, Pedicab: 0x7b3f6b,
  Kayak: 0xc77a22, 'Pontoon boat': 0x2a4f7a, 'Hot air balloon': 0x8e2a52,
}

// A hard case on the ground with the kit's own part strapped to its lid.
export function kitCase(kit: Kit): T.Group {
  const g = new Batch(),
    l = new Batch(),
    c = lid[kits[kit].vehicle] ?? olive
  g.box(c, 0, 0.11, 0, 0.66, 0.22, 0.46)
  g.box(0x1b1d1a, 0, 0.225, 0, 0.68, 0.012, 0.48)
  for (const x of [-0.2, 0.2]) g.box(black, x, 0.23, 0, 0.04, 0.012, 0.49)
  g.box(steel, 0, 0.13, 0.235, 0.12, 0.04, 0.02)
  part(g, l, kit)
  const o = new T.Group()
  o.add(g.mesh(shell))
  if (l.pos.length) o.add(l.mesh(lit))
  o.userData.footprint = [0.68, 0.48]
  return o
}

// The part shown on a case lid, about a hand's size.
function part(g: Batch, l: Batch, kit: Kit) {
  const y = 0.24
  switch (kit) {
    case 'winch': g.cyl(dark, 0, y + 0.09, 0, 0.09, 0.3, 0, pi / 2); g.cyl(steel, 0, y + 0.09, 0, 0.1, 0.03, 0, pi / 2); break
    case 'cell': case 'battery': g.box(0x2b2e31, 0, y + 0.07, 0, 0.42, 0.14, 0.26); g.box(orange, 0.14, y + 0.15, 0, 0.06, 0.02, 0.06); break
    case 'thermal': g.oval(0x30363a, 0, y + 0.1, 0, 0.2, 0.2, 0.2); g.cyl(black, 0, y + 0.1, -0.1, 0.05, 0.04, pi / 2); break
    case 'speaker': case 'lights': for (const x of [-0.12, 0.12]) g.cyl(white, x, y + 0.08, 0, 0.07, 0.16, pi / 2, 0, 10)
      if (kit === 'lights') { l.box(0xff2020, -0.18, y + 0.04, 0.12, 0.14, 0.05, 0.06); l.box(0x2050ff, 0.18, y + 0.04, 0.12, 0.14, 0.05, 0.06) }
      break
    case 'wing': g.box(0xe84a2a, 0, y + 0.05, 0, 0.5, 0.1, 0.3); break
    case 'flares': case 'spikes': for (let i = 0; i < 5; i++) g.cyl(red, -0.2 + i * 0.1, y + 0.03, 0, 0.025, 0.3, pi / 2, 0, 8); break
    case 'can': case 'generator': g.box(kit === 'can' ? red : yellow, 0, y + 0.13, 0, 0.3, 0.26, 0.18); g.box(dark, 0, y + 0.28, 0, 0.12, 0.03, 0.04); break
    case 'hose': g.cyl(red, 0, y + 0.06, 0, 0.17, 0.12, 0, 0, 16); g.cyl(chrome, 0.2, y + 0.06, 0, 0.03, 0.2, 0, pi / 2); break
    case 'ladder': for (const x of [-0.08, 0.08]) g.box(steel, x, y + 0.02, 0, 0.02, 0.03, 0.44); for (let i = 0; i < 5; i++) g.box(steel, 0, y + 0.02, -0.18 + i * 0.09, 0.16, 0.02, 0.015); break
    case 'foam': g.cyl(white, 0, y + 0.15, 0, 0.1, 0.3); break
    case 'bumper': case 'plow': g.box(kit === 'plow' ? yellow : black, 0, y + 0.06, 0, 0.56, 0.1, 0.06, 0, kit === 'plow' ? 0.4 : 0); break
    case 'armor': for (let i = 0; i < 3; i++) g.box(0x51585c, -0.18 + i * 0.18, y + 0.02 + i * 0.01, 0, 0.16, 0.02, 0.36); break
    case 'lamp': g.cyl(dark, 0, y + 0.1, 0, 0.1, 0.12, pi / 2); l.cyl(0xfff3d0, 0, y + 0.1, -0.065, 0.085, 0.01, pi / 2); break
    case 'fob': g.box(black, 0, y + 0.02, 0, 0.06, 0.02, 0.1); l.box(0xff3030, 0, y + 0.035, -0.02, 0.02, 0.005, 0.02); break
    case 'runflat': g.cyl(rubber, 0, y + 0.06, 0, 0.18, 0.12, 0, pi / 2, 16); g.cyl(chrome, 0, y + 0.06, 0, 0.1, 0.13, 0, pi / 2); break
    case 'silencer': g.box(0x3b4b55, 0, y + 0.06, 0, 0.3, 0.12, 0.2); break
    case 'trailer': g.box(olive, 0, y + 0.07, 0, 0.36, 0.1, 0.24); for (const x of [-0.2, 0.2]) g.cyl(rubber, x, y + 0.06, 0, 0.06, 0.04, 0, pi / 2); break
    case 'rack': for (const x of [-0.1, 0.1]) g.box(dark, x, y + 0.02, 0, 0.02, 0.02, 0.36); g.box(dark, 0, y + 0.02, 0.17, 0.2, 0.02, 0.02); break
    case 'seat': g.box(0x6b2d4a, 0, y + 0.05, 0, 0.42, 0.08, 0.26); break
    case 'tackle': g.cyl(0x6b4a2a, 0, y + 0.02, 0, 0.012, 0.6, pi / 2); g.cyl(steel, 0.05, y + 0.05, 0.15, 0.04, 0.03, 0, pi / 2); break
    case 'drybag': g.cyl(yellow, 0, y + 0.1, 0, 0.1, 0.38, 0, pi / 2); break
    case 'bowgun': g.box(0x1c1d1e, 0, y + 0.05, 0, 0.08, 0.08, 0.5); g.box(olive, 0, y + 0.06, 0.08, 0.1, 0.1, 0.12); break
    case 'grill': g.oval(black, 0, y + 0.11, 0, 0.32, 0.22, 0.32); for (const x of [-0.1, 0.1]) g.cyl(steel, x, y + 0.02, 0, 0.01, 0.1); break
    default: if (!sample(kit, g, y)) g.box(olive, 0, y + 0.05, 0, 0.3, 0.1, 0.2)
  }
}

// A battery boombox in a painted case, grilles in both faces, a carry handle.
let boombox: T.Group | undefined
export function speakerModel(): T.Group {
  if (!boombox) {
    const g = new Batch()
    g.box(0x1b1c1e, 0, 0.13, 0, 0.56, 0.26, 0.2)
    for (const x of [-1, 1]) g.box(0xc43a2a, x * 0.27, 0.13, 0, 0.03, 0.27, 0.21)
    g.box(0x2a8a52, 0, 0.27, 0, 0.5, 0.02, 0.18)
    for (const z of [-1, 1])
      for (const x of [-1, 1]) {
        g.cyl(0x8d8f92, x * 0.14, 0.13, z * 0.101, 0.085, 0.006, pi / 2, 0, 18)
        g.cyl(0x2a2b2d, x * 0.14, 0.13, z * 0.104, 0.035, 0.006, pi / 2, 0, 12)
      }
    for (const x of [-0.18, 0.18]) g.box(steel, x, 0.32, 0, 0.02, 0.08, 0.02)
    g.box(steel, 0, 0.36, 0, 0.38, 0.02, 0.02)
    g.box(0xe8c33a, 0, 0.2, -0.101, 0.1, 0.03, 0.004)
    boombox = new T.Group()
    boombox.add(g.mesh(shell))
    boombox.userData.footprint = [0.56, 0.2]
  }
  return boombox.clone()
}

// Fitted equipment, built once per kit and vehicle type.
const built = new Map<string, T.Group>()
function fittedPart(kit: Kit, name: string): T.Group | undefined {
  const key = kit + '|' + name
  const better = kits[kit].vehicle === kitBody(name) ? modelledKit(kit, name) : undefined
  if (better) return better
  const cached = built.get(key)
  if (cached) return cached.clone()
  const [w, front, rear, h] = hulls[name] ?? [1, 2, 2, 1.5]
  const g = new Batch(),
    l = new Batch(),
    o = new T.Group()
  switch (kit) {
    case 'winch': g.cyl(dark, 0, 0.12, 0.05, 0.08, 0.36, 0, pi / 2); g.box(steel, 0, 0.18, 0.05, 0.44, 0.04, 0.12); break
    case 'cell': g.box(0x2b2e31, 0, 0.42, 0.62, 0.46, 0.2, 0.22); g.box(orange, 0.16, 0.53, 0.62, 0.06, 0.02, 0.06); break
    case 'thermal': g.oval(0x30363a, 0, 0.1, -1.22, 0.18, 0.18, 0.18); g.cyl(black, 0, 0.08, -1.31, 0.045, 0.03, pi / 2); break
    case 'speaker': for (const x of [-0.16, 0.16]) g.cyl(white, x, 1.18, 0.35, 0.08, 0.2, pi / 2, 0, 10); g.box(dark, 0, 1.1, 0.35, 0.44, 0.04, 0.08); break
    case 'flares': for (let i = 0; i < 4; i++) g.cyl(red, 0.62, 0.9 + i * 0.07, 0.1, 0.025, 0.24, pi / 2, 0, 8); break
    case 'can': g.box(red, -0.6, 0.85, 0.2, 0.12, 0.3, 0.22); break
    case 'hose': g.cyl(red, 0, h + 0.12, -1.2, 0.14, 0.24, 0, 0, 14); g.cyl(chrome, 0, h + 0.3, -1.55, 0.05, 0.8, pi / 2 - 0.25, 0, 10); break
    case 'ladder': {
      // Stowed along the roof from the rear turntable.
      g.cyl(steel, 0, h + 0.1, rear - 1.4, 0.45, 0.2, 0, 0, 16)
      for (const x of [-0.42, 0.42]) g.box(steel, x, h + 0.38, -0.6, 0.06, 0.18, rear + front - 2.6)
      for (let z = -front + 1.2; z < rear - 1.6; z += 0.5) g.box(steel, 0, h + 0.33, z, 0.84, 0.03, 0.04)
      break
    }
    case 'foam': g.cyl(white, w - 0.25, h - 0.6, 1.2, 0.32, 1.6, pi / 2); break
    case 'bumper': g.box(black, 0, 0.55, -front - 0.12, 2 * w - 0.1, 0.32, 0.1); for (const x of [-0.5, 0.5]) g.box(black, x, 0.7, -front - 0.1, 0.08, 0.6, 0.08); break
    case 'lights': {
      g.box(black, 0, h + 0.06, -0.15, 1.2, 0.08, 0.26)
      const bar = new Batch(),
        blue = new Batch()
      bar.box(0xff1a1a, -0.32, h + 0.13, -0.15, 0.5, 0.07, 0.22)
      blue.box(0x1a4dff, 0.32, h + 0.13, -0.15, 0.5, 0.07, 0.22)
      const r = bar.mesh(lit), b = blue.mesh(lit)
      r.name = 'bar-red'; b.name = 'bar-blue'
      o.add(r, b)
      break
    }
    case 'spikes': g.box(orange, 0, 0.95, rear - 0.5, 0.7, 0.12, 0.3); break
    case 'armor': for (const s of [-1, 1]) for (let z = -front + 1; z < rear - 0.6; z += 1.24) g.box(0x51585c, s * (w + 0.03), 2.15, z, 0.04, 0.9, 1.1); g.box(0x51585c, 0, 2.1, -front - 0.03, 2 * w - 0.2, 0.9, 0.04); break
    case 'plow': g.box(yellow, 0, 0.55, -front - 0.55, 2 * w + 0.5, 0.9, 0.1, 0, 0.35); for (const x of [-0.7, 0.7]) g.box(dark, x, 0.45, -front - 0.25, 0.1, 0.1, 0.6); break
    case 'lamp': g.cyl(dark, 0.4, h + 0.12, -0.3, 0.13, 0.2, pi / 2); l.cyl(0xfff3d0, 0.4, h + 0.12, -0.41, 0.11, 0.01, pi / 2); break
    case 'generator': g.box(yellow, 0, 1.05, 1.7, 0.7, 0.55, 0.5); g.box(dark, 0, 1.35, 1.7, 0.3, 0.06, 0.2); break
    case 'trailer': {
      const z = rear + 1.35
      g.box(olive, 0, 0.45, z, 1.0, 0.3, 1.3)
      g.box(dark, 0, 0.35, rear + 0.35, 0.08, 0.06, 0.8)
      for (const x of [-0.58, 0.58]) g.cyl(rubber, x, 0.24, z, 0.24, 0.14, 0, pi / 2, 14)
      const crate = new Batch()
      crate.box(0x4b5a2f, 0, 0.82, z, 0.62, 0.42, 0.44)
      crate.box(yellow, 0, 1.04, z, 0.64, 0.02, 0.05)
      const m = crate.mesh(shell)
      m.name = 'cargo'
      o.add(m)
      break
    }
    case 'battery': g.box(0x2b2e31, 0, 0.2, 0.05, 0.16, 0.08, 0.36); break
    case 'rack': {
      for (const x of [-0.12, 0.12]) g.box(dark, x, 0.82, rear - 0.25, 0.02, 0.02, 0.42)
      g.box(dark, 0, 0.82, rear - 0.05, 0.26, 0.02, 0.02)
      const load = new Batch()
      load.box(olive, 0, 0.96, rear - 0.25, 0.5, 0.24, 0.36)
      const m = load.mesh(shell)
      m.name = 'load'
      o.add(m)
      break
    }
    case 'seat': g.box(0x6b2d4a, 0, 0.62, 0.85, 0.9, 0.12, 0.42); g.box(0x6b2d4a, 0, 0.92, 1.05, 0.9, 0.5, 0.08); break
    case 'tackle': g.cyl(0x6b4a2a, 0.25, 0.9, 0.6, 0.012, 2.2, -0.55); break
    case 'drybag': g.cyl(yellow, 0, 0.3, 1.1, 0.13, 0.5, 0, pi / 2); break
    case 'bowgun': {
      g.cyl(steel, 0, 1.0, -front + 0.25, 0.04, 0.6)
      g.box(0x1c1d1e, 0, 1.38, -front + 0.05, 0.09, 0.11, 0.95)
      g.box(olive, 0.08, 1.33, -front + 0.3, 0.12, 0.14, 0.18)
      break
    }
    case 'grill': g.oval(black, -0.6, 1.0, rear - 0.8, 0.4, 0.28, 0.4); for (const x of [-0.75, -0.45]) g.cyl(steel, x, 0.75, rear - 0.8, 0.012, 0.45); break
    case 'jingle': {
      // A pastel horn speaker on the roof rack behind the light bar.
      g.box(steel, 0, h + 0.04, 0.5, 0.5, 0.05, 0.3)
      g.cyl(0xf4b6c8, 0, h + 0.2, 0.5, 0.12, 0.24, pi / 2, 0, 14)
      g.cyl(0xfff4e0, 0, h + 0.2, 0.36, 0.16, 0.02, pi / 2, 0, 14)
      break
    }
    case 'fortress': {
      // A railed deck along the roof, posts every 1.3 m, rope ladders down both flanks.
      const top = h + 0.03,
        rail = top + 0.95
      g.box(0x6b5a3e, 0, top, -0.2, 2 * w - 0.1, 0.06, front + rear - 0.8)
      for (const x of [-1, 1]) {
        g.box(steel, x * (w - 0.08), rail, -0.2, 0.05, 0.05, front + rear - 0.8)
        g.box(steel, x * (w - 0.08), top + 0.5, -0.2, 0.03, 0.03, front + rear - 0.8)
        for (let z = -front + 0.6; z <= rear - 0.9; z += 1.3) g.box(steel, x * (w - 0.08), top + 0.48, z, 0.05, 0.95, 0.05)
        for (const z of [-1.5, 2.3]) {
          for (const d of [-0.22, 0.22]) g.cyl(0xb8a070, x * (w + 0.04), top / 2, z + d, 0.015, top, 0, 0, 6)
          for (let y = 0.4; y < top; y += 0.35) g.box(0x7a5a33, x * (w + 0.04), y, z, 0.04, 0.04, 0.5)
        }
      }
      for (const z of [-front + 0.2, rear - 0.6]) g.box(steel, 0, rail, z, 2 * w - 0.1, 0.05, 0.05)
      break
    }
    case 'ejector': g.box(yellow, 0.35, 0.95, 0.2, 0.05, 0.12, 0.05); g.box(black, 0.35, 1.02, 0.2, 0.05, 0.02, 0.05); break
    case 'duster': {
      // A spray boom under the cage with a fuel tank behind the seat.
      g.box(steel, 0, 0.32, 0.15, 3.2, 0.04, 0.04)
      for (let x = -1.5; x <= 1.5; x += 0.5) g.cyl(dark, x, 0.27, 0.15, 0.02, 0.08)
      g.cyl(0xd9d3c1, 0, 0.75, 0.55, 0.2, 0.45, pi / 2)
      break
    }
    default: return
  }
  if (g.pos.length) o.add(g.mesh(shell))
  if (l.pos.length) o.add(l.mesh(lit))
  built.set(key, o)
  return o.clone()
}

// Show what each vehicle has fitted; light bars flash, the trailer shows its
// crate, the rack its load and the aerial ladder reaches its roof.
export function dressKits(o: T.Object3D, v: Vehicle, t: number) {
  const list = (o.userData.fitted ??= {}) as Record<string, T.Object3D>
  const have = v.air?.kits ?? v.kits
  for (const k of Object.keys(kits) as Kit[]) {
    if (k === 'flame' || k === 'pod') continue
    const on = !!have?.[k]
    let part = list[k]
    if (on && !part) {
      const made = fittedPart(k, v.name)
      if (!made) continue
      o.add(made)
      part = list[k] = made
    }
    if (part) part.visible = on
  }
  // What is bolted to the nose goes back with it.
  for (const part of [list.bumper, list.plow]) {
    const nose = part?.visible ? noseOf(o, v.name) : undefined
    if (!nose || part.userData.nose === nose.version) continue
    part.userData.nose = nose.version
    part.position.set(nose.at[0], nose.at[1], nose.at[2])
    part.rotation.y = nose.yaw
  }
  const bar = list.lights
  if (bar?.visible) {
    const phase = v.lights ? Math.floor(t * 4) % 2 : -1
    const r = bar.getObjectByName('bar-red'), b = bar.getObjectByName('bar-blue')
    if (r) r.visible = phase !== 1
    if (b) b.visible = phase !== 0
  }
  const cargo = list.trailer?.getObjectByName('cargo')
  if (cargo) cargo.visible = !!v.cargo
  const load = list.rack?.getObjectByName('load')
  if (load) load.visible = !!v.rack
  raise(o, v)
}

// The raised ladder: from the rear turntable up to the roof it rests on.
const rung = new T.BoxGeometry(1, 1, 1)
const ladderPaint = new T.MeshStandardMaterial({ color: steel, metalness: 0.6, roughness: 0.4 })
function raise(o: T.Object3D, v: Vehicle) {
  let fly = o.userData.raised as T.Group | undefined
  if (!v.ladder) {
    if (fly) fly.visible = false
    return
  }
  if (!fly) {
    fly = new T.Group()
    for (const x of [-0.42, 0.42]) {
      const rail = new T.Mesh(rung, ladderPaint)
      rail.position.x = x
      rail.scale.set(0.07, 0.16, 1)
      rail.position.z = 0.5
      fly.add(rail)
    }
    for (let i = 0; i < 24; i++) {
      const step = new T.Mesh(rung, ladderPaint)
      step.name = 'rung'
      step.scale.set(0.84, 0.03, 0.04)
      step.position.z = (i + 0.5) / 24
      fly.add(step)
    }
    o.add(fly)
    o.userData.raised = fly
  }
  fly.visible = true
  const [, , rear, h] = hulls[v.name]
  o.updateMatrixWorld(true)
  const foot = new T.Vector3(0, h + 0.3, rear - 1.4)
  const tip = o.worldToLocal(new T.Vector3(v.ladder.x, v.ladder.y + 0.9, v.ladder.z))
  const len = foot.distanceTo(tip)
  fly.position.copy(foot)
  fly.lookAt(o.localToWorld(tip.clone()))
  fly.scale.set(1, 1, len)
  fly.children.forEach((c) => {
    if (c.name !== 'rung') c.scale.z = 1
    else c.scale.z = 0.04 / Math.max(1, len)
  })
}

// The winch line from the belly down to the load.
const lineGeometry = new T.CylinderGeometry(0.012, 0.012, 1, 6).translate(0, -0.5, 0)
const lineMaterial = new T.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.8 })
export function winchLine(o: T.Object3D, v: Vehicle, load: T.Vector3 | undefined) {
  let line = o.userData.line as T.Mesh | undefined
  if (!load) {
    if (line) line.visible = false
    return
  }
  if (!line) {
    line = new T.Mesh(lineGeometry, lineMaterial)
    o.add(line)
    o.userData.line = line
  }
  o.updateMatrixWorld(true)
  const top = new T.Vector3(0, 0.1, 0.05)
  const end = o.worldToLocal(load.clone().setY(load.y + (v.air?.sling?.crate ? 0.5 : 1.6)))
  line.visible = true
  line.position.copy(top)
  const d = end.clone().sub(top)
  line.scale.set(1, d.length(), 1)
  line.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), d.normalize())
}
