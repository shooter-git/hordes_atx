import * as T from 'three'
import type { Bag } from './balloon'
import { hung, parked, rail, railAt, tube } from './balloonKits'
import { basket } from './basket'
import { drawGun, machineGun } from './grackle'
import { Batch, type V } from './mesh'
import type { Vehicle } from './sim'
import { gear, type Kit } from './upgrades'

// What the balloon's kits hang on it, in its own model space and its own
// material, so a fitted balloon needs no shader that a bare one does not.
const steel = 0xa9b0b3,
  dark = 0x2a2d30,
  black = 0x17191b,
  leather = 0x5b2f1b,
  rope = 0xd9c9a2,
  brass = 0xc9973a,
  red = 0xc23a24
const { w, d, rim } = basket
export function rod(g: Batch, c: number, a: V, b: V, r: number, n = 6) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1],
    dz = b[2] - a[2]
  g.cyl(c, a[0] + dx / 2, a[1] + dy / 2, a[2] + dz / 2, r, Math.hypot(dx, dy, dz), Math.atan2(dz, dy), -Math.atan2(dx, Math.hypot(dy, dz)), n)
}

// A barbecue bottle: a squat tank on a foot ring, its valve inside a collar,
// and a striker taped to the side. Its middle is at the origin.
function bottle(g: Batch, x = 0, y = 0, z = 0) {
  g.cyl(0xd5d8d4, x, y - 0.02, z, 0.145, 0.24, 0, 0, 18)
  g.oval(0xd5d8d4, x, y + 0.1, z, 0.145, 0.085, 0.145)
  g.oval(0xc4c7c3, x, y - 0.14, z, 0.145, 0.075, 0.145)
  g.cyl(dark, x, y - 0.215, z, 0.1, 0.05, 0, 0, 14)
  // A band of warning red with a cream line on either side of it.
  g.cyl(red, x, y - 0.02, z, 0.1475, 0.1, 0, 0, 18)
  for (const s of [-1, 1]) g.cyl(0xf4e4bd, x, y - 0.02 + s * 0.058, z, 0.1478, 0.014, 0, 0, 18)
  g.cyl(brass, x, y + 0.2, z, 0.022, 0.07, 0, 0, 8)
  g.cyl(red, x, y + 0.245, z, 0.034, 0.018, 0, 0, 8)
  for (const a of [0.5, 2.1, 3.6, 5.2]) g.box(0xb9bdb9, x + Math.sin(a) * 0.085, y + 0.2, z + Math.cos(a) * 0.085, 0.07, 0.1, 0.012, a)
  g.add(collar, 0xb9bdb9, x, y + 0.25, z, 1, 1, 1, Math.PI / 2)
  g.cyl(0x8a6a45, x + 0.1, y + 0.02, z + 0.115, 0.02, 0.2, 0, 0, 7)
  g.cyl(0xffb347, x + 0.1, y + 0.13, z + 0.115, 0.008, 0.03, 0, 0, 5)
}
const collar = new T.TorusGeometry(0.086, 0.011, 5, 16)

const paints = [0xd8362c, 0xf2b01e, 0x2f8f57, 0x2f6fc0, 0x8a3fa0]
// A rocket for the battery: a paper case with a cone on it, nose along +z.
function sky(g: Batch, paint: number, at: V = [0, 0, 0], rx = 0, ry = 0) {
  const out = new T.Vector3(0, 0, 1).applyEuler(new T.Euler(rx, ry, 0, 'YXZ'))
  const put = (t: number): V => [at[0] + out.x * t, at[1] + out.y * t, at[2] + out.z * t]
  rod(g, paint, put(-0.16), put(0.05), 0.042, 12)
  rod(g, 0xf4e4bd, put(-0.01), put(0.02), 0.0435, 12)
  g.add(cone, 0xf6d9a0, ...put(0.115), 1, 1, 1, rx, ry)
}
const cone = new T.ConeGeometry(0.052, 0.13, 12).rotateX(Math.PI / 2)

const pieces: Partial<Record<Kit, (g: Batch) => void>> = {
  rimgun(g) {
    // One bent steel rail on stays from the rim, its joints in sleeves.
    const bent = (thick: number, from = 0, round = Math.PI * 2, n = 96) => {
      const ring = new T.TorusGeometry(1, thick, 10, n, round).rotateX(Math.PI / 2).rotateY(from),
        at = ring.attributes.position
      for (let i = 0; i < at.count; i++) {
        const x = at.getX(i),
          z = at.getZ(i),
          k = 1 + (railAt(Math.atan2(x, -z)) - 1) / Math.hypot(x, z)
        at.setXYZ(i, x * k, at.getY(i) + rail.y, z * k)
      }
      return ring
    }
    g.add(bent(0.021), steel, 0, 0, 0)
    for (let i = 0; i < 4; i++) g.add(bent(0.028, 0.7 + (i * Math.PI) / 2, 0.17, 5), dark, 0, 0, 0)
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1], [-1, 0], [1, 0]] as const) {
      const a = Math.atan2(x * w, z * d),
        r = railAt(a),
        out: V = [Math.sin(a) * r, rail.y, Math.cos(a) * r]
      const on: V = [x * (w + 0.05), rim, z * (d + 0.05)]
      rod(g, steel, on, out, 0.015)
      rod(g, steel, [on[0], rim - 0.34, on[2]], [out[0] * 0.98, out[1] - 0.01, out[2] * 0.98], 0.012)
      g.box(leather, on[0], rim - 0.17, on[2], x ? 0.03 : 0.09, 0.4, z ? 0.03 : 0.09)
    }
  },
  bombs(g) {
    for (const s of [-1, 1]) {
      const x = s * (w + 0.2),
        in_ = s * (w + 0.05)
      // A hanger bar and a stop bar, with a hook to each bottle.
      for (const [y, r] of [[0.83, 0.018], [0.3, 0.013]]) {
        rod(g, dark, [x - (y > 0.5 ? 0 : s * 0.17), y, -0.72], [x - (y > 0.5 ? 0 : s * 0.17), y, 0.72], r, 7)
      }
      for (const z of [-0.68, 0, 0.68]) {
        rod(g, dark, [in_, 0.98, z], [x, 0.83, z], 0.013)
        rod(g, dark, [in_, 0.83, z], [x, 0.83, z], 0.013)
        g.box(leather, in_, 0.66, z, 0.02, 0.78, 0.07)
      }
      for (let i = 0; i < 4; i++) {
        const z = 0.51 - i * 0.34
        rod(g, steel, [x, 0.84, z], [x, 0.75, z], 0.009, 5)
        g.box(red, x, 0.855, z, 0.05, 0.03, 0.05)
      }
      // The release cable runs up over the rim to a pull on each side.
      rod(g, black, [x, 0.86, 0.6], [s * (w + 0.06), rim + 0.05, 0.42], 0.006, 4)
      g.box(red, s * (w - 0.02), rim + 0.07, 0.42, 0.09, 0.035, 0.035)
    }
  },
  // One side of it: the other is the same, turned about.
  fireworks(g) {
    const wall = d + 0.05
    g.box(0x3a2a55, 0, 0.72, d + 0.13, 1.08, 0.1, 0.11)
    g.box(0xf2b01e, 0, 0.775, d + 0.13, 1.09, 0.012, 0.12)
    for (const x of [-0.5, 0.5]) {
      rod(g, dark, [x, 0.72, wall], [x, 0.99, d + 0.27], 0.013)
      g.box(leather, x, 0.84, wall, 0.07, 0.42, 0.02)
    }
    rod(g, dark, [-0.52, 0.93, d + 0.25], [0.52, 0.93, d + 0.25], 0.012)
    for (let n = 0; n < 5; n++) {
      // Paper mortar tubes, each banded in its own colour.
      const [x, y, z] = tube(n, 1),
        low: V = [x, y - 0.32, z - 0.15]
      const on = (t: number): V => [x, low[1] + (y - low[1]) * t, low[2] + (z - low[2]) * t]
      rod(g, 0x6d4a2c, on(0), on(1), 0.062, 14)
      rod(g, 0x17110c, on(0.985), on(1.004), 0.052, 14)
      rod(g, paints[n], on(0.62), on(0.9), 0.0645, 14)
      rod(g, 0xf4e4bd, on(0.9), on(0.95), 0.065, 14)
      rod(g, paints[n], on(0.04), on(0.1), 0.0645, 14)
    }
    // The fuse box, with its key and lamp.
    g.box(black, 0.66, 1.0, wall + 0.03, 0.16, 0.11, 0.05)
    g.cyl(red, 0.62, 1.0, wall + 0.058, 0.014, 0.01, Math.PI / 2, 0, 8)
    rod(g, black, [0.62, 0.95, wall + 0.05], [0.5, 0.75, d + 0.14], 0.006, 4)
  },
  fans(g) {
    // Arms out from the burner's frame, and their cable down one of them.
    for (const s of [-1, 1]) {
      for (const z of [-0.3, 0.3]) rod(g, steel, [s * 0.42, 2.28, z], [s * post, 2.34, 0], 0.016, 7)
      rod(g, steel, [s * 0.42, 2.06, 0], [s * post, 2.32, 0], 0.012)
      g.cyl(dark, s * post, 2.36, 0, 0.035, 0.12, 0, 0, 12)
      rod(g, black, [s * 0.4, 2.25, 0.3], [s * post, 2.31, 0.03], 0.007, 4)
      // A little two-stroke over the frame drives each through a shaft.
      g.box(red, s * 0.52, 2.37, 0, 0.16, 0.13, 0.13)
      g.cyl(dark, s * 0.52, 2.47, 0, 0.045, 0.09, 0, 0, 10)
      for (let i = 0; i < 4; i++) g.cyl(steel, s * 0.52, 2.44 + i * 0.022, 0, 0.056, 0.008, 0, 0, 10)
      rod(g, steel, [s * 0.6, 2.37, 0], [s * post, 2.37, 0], 0.011)
    }
  },
  anchor(g) {
    // A drum of line on brackets at the front corner, with a crank.
    const [x, y, z] = drum
    for (const s of [-1, 1]) {
      g.box(dark, x + s * 0.13, y, z + 0.045, 0.014, 0.2, 0.17)
      g.cyl(steel, x + s * 0.112, y, z, 0.092, 0.012, 0, Math.PI / 2, 18)
    }
    g.cyl(rope, x, y, z, 0.072, 0.21, 0, Math.PI / 2, 18)
    for (let i = 0; i < 7; i++) g.add(turn_, i % 2 ? 0xc7b68c : rope, x - 0.09 + i * 0.03, y, z, 1, 1, 1, 0, Math.PI / 2)
    rod(g, steel, [x + 0.13, y, z], [x + 0.2, y, z], 0.01)
    rod(g, steel, [x + 0.2, y, z], [x + 0.2, y + 0.11, z - 0.03], 0.01)
    rod(g, leather, [x + 0.2, y + 0.11, z - 0.03], [x + 0.28, y + 0.11, z - 0.03], 0.015, 8)
    g.box(leather, x, y + 0.02, z + 0.125, 0.32, 0.24, 0.02)
  },
}
const turn_ = new T.TorusGeometry(0.076, 0.016, 5, 18)
// Out from the middle to each fan's post, and its height.
const post = 1.16
const drum: V = [0.66, 0.58, -(d + 0.18)]

// Four blades in a shroud, blowing along -z.
const reach = 0.34
function fan(g: Batch) {
  for (const z of [-0.055, 0.055]) g.add(hoop, 0x3d4346, 0, 0, z, 1, 1, 1)
  const n = 28
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    g.box(0xb7bdbf, Math.sin(a) * (reach + 0.012), Math.cos(a) * (reach + 0.012), 0, 0.082, 0.008, 0.11, 0, 0, -a)
  }
  for (const z of [-0.07, 0.07]) for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) rod(g, 0x3d4346, [Math.sin(a) * reach, Math.cos(a) * reach, z], [-Math.sin(a) * reach, -Math.cos(a) * reach, z], 0.005, 4)
  g.cyl(dark, 0, 0, 0.01, 0.055, 0.12, Math.PI / 2, 0, 14)
  g.cyl(dark, 0, -reach - 0.03, 0, 0.024, 0.07, 0, 0, 10)
}
const hoop = new T.TorusGeometry(reach + 0.012, 0.011, 6, 28)
function blades(g: Batch) {
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2
    g.box(0xe8b33a, Math.sin(a) * reach * 0.52, Math.cos(a) * reach * 0.52, 0, 0.075, reach * 0.84, 0.012, 0, 0, -a)
    g.box(red, Math.sin(a) * reach * 0.88, Math.cos(a) * reach * 0.88, 0, 0.076, reach * 0.11, 0.0125, 0, 0, -a)
  }
  g.cyl(red, 0, 0, -0.03, 0.04, 0.05, Math.PI / 2, 0, 12)
}
// A folding grapnel: four flukes under a shank.
function grapnel(g: Batch) {
  g.cyl(steel, 0, 0.2, 0, 0.02, 0.4, 0, 0, 8)
  g.add(collar, steel, 0, 0.42, 0, 0.5, 0.5, 0.5)
  for (let i = 0; i < 4; i++) {
    const s = Math.sin((i * Math.PI) / 2 + Math.PI / 4),
      c = Math.cos((i * Math.PI) / 2 + Math.PI / 4)
    rod(g, steel, [0, 0.03, 0], [s * 0.15, 0.0, c * 0.15], 0.014)
    rod(g, steel, [s * 0.15, 0.0, c * 0.15], [s * 0.21, 0.13, c * 0.21], 0.013)
  }
}
// A trolley that rolls on the rail, with a post and a yoke for the gun.
function trolley(g: Batch) {
  g.box(dark, 0, 0.02, 0, 0.17, 0.07, 0.1)
  for (const x of [-0.055, 0.055]) for (const y of [-0.035, 0.035]) g.cyl(steel, x, y * 0.9, 0, 0.018, 0.12, Math.PI / 2, 0, 10)
  g.cyl(steel, 0, 0.085, 0, 0.022, 0.09, 0, 0, 10)
}

/** One loose bomb or rocket, for the ones in the air. */
export function loose(kind: 'bomb' | 'rocket', material: T.Material, n = 0) {
  const g = new Batch()
  if (kind === 'bomb') return new T.Mesh(shell(material), material)
  sky(g, paints[n % 5])
  return g.mesh(material)
}
// Every bottle, hung or falling, is one shape.
let made: T.BufferGeometry | undefined
function shell(material: T.Material) {
  if (made) return made
  const g = new Batch()
  bottle(g)
  return (made = g.mesh(material).geometry)
}
// What make draws, moved, turned and made smaller.
function shrunk(g: Batch, k: number, x: number, y: number, z: number, make: () => void, rx = 0, ry = 0) {
  const from = g.pos.length,
    m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, 0, 'YXZ')).scale(new T.Vector3(k, k, k)).setPosition(x, y, z),
    p = new T.Vector3()
  make()
  for (let i = from; i < g.pos.length; i += 3) {
    p.fromArray(g.pos, i).applyMatrix4(m)
    p.toArray(g.pos, i)
  }
}
/** The part of a kit shown on its case. y: the top of the lid. */
export function sample(kit: Kit, g: Batch, y: number) {
  switch (kit) {
    case 'rimgun':
      // The gun without its trolley, across the lid, and a length of rail.
      shrunk(g, 0.8, 0.16, y + 0.07, 0.02, () => drawGun(g), 0, -Math.PI / 2 + 0.2)
      rod(g, steel, [-0.29, y + 0.025, 0.16], [0.29, y + 0.025, 0.16], 0.021, 8)
      break
    case 'bombs':
      for (const x of [-0.17, 0.17]) shrunk(g, 0.85, x, y + 0.205, 0, () => bottle(g))
      break
    case 'fireworks':
      for (let n = 0; n < 5; n++) sky(g, paints[n], [-0.22 + n * 0.11, y + 0.05, 0.05], 0, Math.PI)
      for (let n = 0; n < 4; n++) sky(g, paints[(n + 3) % 5], [-0.165 + n * 0.11, y + 0.135, 0.05], 0, Math.PI)
      break
    case 'fans':
      shrunk(g, 0.62, 0, y + 0.06, 0, () => {
        fan(g)
        blades(g)
      }, Math.PI / 2)
      break
    case 'anchor':
      g.cyl(rope, -0.12, y + 0.05, 0, 0.14, 0.09, 0, 0, 18)
      for (let i = 0; i < 3; i++) g.add(loop, i % 2 ? 0xc7b68c : rope, -0.12, y + 0.02 + i * 0.03, 0, 1, 1, 1, Math.PI / 2)
      shrunk(g, 0.8, 0.2, y + 0.13, 0.13, () => grapnel(g), -Math.PI / 2 - 0.33)
      break
    case 'tough':
      // A bolt of the cloth with its webbing, rolled.
      g.cyl(0xdc3f34, 0, y + 0.1, 0, 0.1, 0.5, 0, Math.PI / 2, 18)
      for (const x of [-0.18, -0.06, 0.06, 0.18]) g.cyl(0xf0e6cc, x, y + 0.1, 0, 0.1025, 0.03, 0, Math.PI / 2, 18)
      for (const x of [-0.252, 0.252]) g.cyl(0x8a2a24, x, y + 0.1, 0, 0.07, 0.01, 0, Math.PI / 2, 14)
      g.box(0xf0e6cc, 0, y + 0.012, 0.13, 0.46, 0.016, 0.1)
      break
    default:
      return false
  }
  return true
}
const loop = new T.TorusGeometry(0.135, 0.02, 5, 22)

const near = 260
/** Adds every kit's parts to the model, unseen until they are fitted. */
export function rig(model: T.Group, cloth: T.Material) {
  const mesh = (name: string, make: (g: Batch) => void, into: T.Object3D = model) => {
    const g = new Batch()
    make(g)
    const m = g.mesh(cloth)
    m.name = name
    m.castShadow = m.receiveShadow = true
    into.add(m)
    return m
  }
  const group = (name: string) => {
    const o = new T.Group()
    o.name = name
    model.add(o)
    return o
  }
  for (const [kit, make] of Object.entries(pieces)) mesh('kit-' + kit, make)
  const rack = group('hung')
  for (let i = 0; i < gear.bombs.count; i++) {
    const m = new T.Mesh(shell(cloth), cloth)
    m.position.set(...hung(i))
    m.castShadow = m.receiveShadow = true
    rack.add(m)
  }
  const ready = mesh('ready', (g) => {
    for (let n = 0; n < 5; n++) sky(g, paints[(n + 2) % 5], tube(n, 1), -1.13)
  })
  // The battery's other side is the same again, turned about.
  for (const m of [ready, model.getObjectByName('kit-fireworks') as T.Mesh]) {
    const back = m.clone()
    back.name = ''
    back.rotation.y = Math.PI
    m.add(back)
  }
  const gun = group('gun')
  mesh('trolley', trolley, gun)
  const barrel = machineGun()
  barrel.name = 'barrel'
  barrel.position.y = 0.15
  gun.add(barrel)
  for (const s of [-1, 1]) {
    const o = group('fan' + s)
    o.position.set(s * post, 2.36 + reach + 0.09, 0)
    if (s > 0) o.add(...model.getObjectByName('fan-1')!.clone().children)
    else {
      mesh('shroud', fan, o)
      mesh('blades', blades, o)
    }
  }
  mesh('line', (g) => g.cyl(rope, 0, 0.5, 0, 0.011, 1, 0, 0, 6))
  mesh('hook', grapnel)
}

const spun = { at: 0 }
const mark = new T.Vector3()
/** Shows what is fitted, and how each part stands this frame. */
export function pose(o: T.Object3D, v: Vehicle, b: Bag, away: number, dt: number) {
  const part = (name: string) => o.getObjectByName(name)!,
    has = v.kits ?? {},
    seen = away < 420
  for (const kit of Object.keys(pieces) as Kit[]) part('kit-' + kit).visible = seen && !!has[kit]
  const rack = part('hung')
  rack.visible = seen && !!has.bombs
  rack.children.forEach((o, i) => (o.visible = i < (v.bombs ?? 0)))
  part('ready').visible = seen && !!has.fireworks && !!(v.shells || v.salvo)
  const gun = part('gun')
  gun.visible = seen && !!has.rimgun
  if (gun.visible) {
    const aim = b.aim ?? parked(v),
      t = aim.yaw - v.yaw,
      r = railAt(t)
    gun.position.set(Math.sin(t) * r, rail.y, -Math.cos(t) * r)
    gun.rotation.set(0, -t, 0)
    part('barrel').rotation.x = aim.pitch
  }
  spun.at = (spun.at + dt * 55 * (b.fans?.spin ?? 0)) % (Math.PI * 2)
  for (const s of [-1, 1]) {
    const f = part('fan' + s)
    f.visible = seen && !!has.fans
    if (!f.visible) continue
    f.rotation.y = -((b.fans?.to ?? v.yaw) - v.yaw)
    f.getObjectByName('blades')!.rotation.z = spun.at * s
  }
  // The line hangs straight from the drum to the hook, however much is out.
  const a = b.anchor,
    line = part('line'),
    hook = part('hook')
  line.visible = hook.visible = !!a && away < near * 1.6
  if (!a) {
    if (has.anchor && seen && away < near) {
      hook.visible = true
      hook.position.set(drum[0], drum[1] - 0.44, drum[2] - 0.075)
      hook.rotation.set(0, 0, 0)
    }
    return
  }
  const s = Math.sin(v.yaw),
    c = Math.cos(v.yaw),
    dx = a.x - v.x,
    dz = a.z - v.z
  mark.set(dx * c + dz * s, a.y - v.y, -(dx * s - dz * c)).sub(at)
  const far = mark.length() || 1,
    out = Math.min(far, Math.max(0.3, a.line))
  mark.multiplyScalar(1 / far)
  line.position.copy(at)
  line.quaternion.setFromUnitVectors(up, mark)
  // From far off it is drawn stouter, or it would break up into dashes.
  const stout = Math.min(4, Math.max(1, away / 14))
  line.scale.set(stout, Math.max(0.01, out - 0.42), stout)
  hook.position.copy(at).addScaledVector(mark, out - 0.02)
  hook.quaternion.setFromUnitVectors(down, mark)
}
const at = new T.Vector3(drum[0], drum[1] - 0.06, drum[2] - 0.075),
  up = new T.Vector3(0, 1, 0),
  down = new T.Vector3(0, -1, 0)
