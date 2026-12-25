import * as T from 'three'
import { armoury, thinned } from './arsenalShade'
import { fill, modelled, twofold } from './filling'
import { Batch, lit, type V } from './mesh'

// The Grackle, a fictional single-seat personal eVTOL in the proportions of
// current production aircraft of this class: a black aluminium space frame
// with twin roll-hoop arcs, white pointed nose and tail fairings with LED
// strips, a black carbon seat tub and white seat cushions, carbon arms to four
// stacked motor pairs (eight two-blade props) and tubular skids. 2.7 x 1.6 x
// 1.12 m overall. No maker's name or emblem appears on it. An M249 is
// hard-mounted under the nose, boresighted 3 degrees down, with its 200-round
// box. Model space: metres, +y up, nose -z. What is drawn comes from
// pipeline/arsenal/aircraft.py; the plainer shapes here stand in until it does.
const frame = 0x16181a, carbon = 0x232527, white = 0xe9ebea, cushion = 0xf1f1ee
const motor = 0x1d1f21, metal = 0x8d9296, strap = 0x101112
const gunBlack = 0x1c1d1e, olive = 0x4a4f33, brass = 0xa8803a
const pi = Math.PI
const shell = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, metalness: 0.42, roughness: 0.38 })
const blurMaterial = new T.MeshBasicMaterial({
  color: 0x2a2c2e,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  side: T.DoubleSide,
})
const rod = new T.CylinderGeometry(1, 1, 1, 10),
  fineRod = new T.CylinderGeometry(1, 1, 1, 16)
// Satin dark grey cage tube: dark enough to read as the black frame, light
// enough to show a highlight from the seat.
const cage = 0x3a3f45
const up = new T.Vector3(0, 1, 0)

// Motor hubs, upper and lower prop planes and prop radius; flightSpec in sim.ts
// uses the same corners for skid contact and rotor strikes.
export const hubs: [number, number][] = [[-0.62, -0.86], [0.62, -0.86], [-0.62, 0.86], [0.62, 0.86]]
const armY = 0.62, upperY = 0.775, lowerY = 0.455, radius = 0.52
// Eye in the seat, relative to the airframe origin at skid level.
export const pilotEye: [ahead: number, eye: number] = [-0.22, 0.99]
// Fixed gun mount under the nose; the barrel tips out at z -1.76.
export const gunPivot = new T.Vector3(0, 0.25, -0.98)

function tube(g: Batch, c: number, a: V, b: V, r = 0.022, geometry = rod) {
  const dir = new T.Vector3(...b).sub(new T.Vector3(...a))
  const len = dir.length()
  const mid = dir.clone().multiplyScalar(0.5).add(new T.Vector3(...a))
  const q = new T.Quaternion().setFromUnitVectors(up, dir.normalize())
  const { x, y, z } = new T.Euler().setFromQuaternion(q, 'YXZ')
  g.add(geometry, c, mid.x, mid.y, mid.z, r, len, r, x, y, z)
}
// A tube bent smoothly through control points, with ball joints hidden in
// the bends so the cage reads as one continuous bent tube from the seat.
function hoop(g: Batch, c: number, points: V[], r: number, n = 28) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)), false, 'centripetal')
  const along = curve.getSpacedPoints(n).map((p): V => [p.x, p.y, p.z])
  for (let i = 1; i < along.length; i++) tube(g, c, along[i - 1], along[i], r, fineRod)
  for (const p of along.slice(1, -1)) g.oval(c, p[0], p[1], p[2], r, r, r)
}
// A tube bent through a list of points.
function bent(g: Batch, c: number, points: V[], r = 0.022) {
  for (let i = 1; i < points.length; i++) tube(g, c, points[i - 1], points[i], r)
  for (const p of points.slice(1, -1)) g.oval(c, p[0], p[1], p[2], r, r, r)
}

// A fairing lofted through cross sections. Each section is [z, top, bottom,
// half width]; the top is crowned and the flanks tuck under.
type Section = [z: number, top: number, bottom: number, half: number]
function loft(g: Batch, sections: Section[], upper: number, lower: number, split = 0.5) {
  const ring = ([z, top, bottom, half]: Section): V[] => {
    const out: V[] = []
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * pi
      const x = -Math.cos(a) * half
      const crown = Math.sin(a)
      out.push([x, bottom + (top - bottom) * (split + (1 - split) * crown ** 0.6), z])
    }
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * pi
      out.push([Math.cos(a) * half * 0.86, bottom + (top - bottom) * split * (1 - Math.sin(a)) ** 1.4, z])
    }
    return out
  }
  const first = ring(sections[0])
  // Close the open end with a bulkhead fanned from its centre.
  const [z0, top0, bottom0] = sections[0]
  const hub: V = [0, (top0 + bottom0) / 2, z0]
  for (let i = 0; i < first.length; i++) g.quad(hub, first[i], first[(i + 1) % first.length], hub, lower)
  let last = first
  for (const s of sections.slice(1)) {
    const next = ring(s)
    for (let i = 0; i < last.length; i++) {
      const j = (i + 1) % last.length
      // Upper band white, the lower belly carbon.
      g.quad(last[i], next[i], next[j], last[j], i < 13 ? upper : lower)
    }
    last = next
  }
  return last
}

function airframe(g: Batch, l: Batch) {
  // Skids: two rails with upturned ends and four pads.
  for (const s of [-1, 1]) {
    bent(g, frame, [[s * 0.3, 0.11, -0.98], [s * 0.3, 0.035, -0.8], [s * 0.3, 0.035, 0.86], [s * 0.3, 0.11, 1.02]], 0.019)
    for (const z of [-0.62, 0.7]) g.box(0x0c0d0e, s * 0.3, 0.012, z, 0.07, 0.024, 0.16)
    // Lower frame triangles up to the seat rail and the arm roots.
    tube(g, frame, [s * 0.3, 0.035, -0.55], [s * 0.26, 0.44, -0.3])
    tube(g, frame, [s * 0.3, 0.035, 0.1], [s * 0.26, 0.44, -0.3])
    tube(g, frame, [s * 0.3, 0.035, 0.1], [s * 0.25, 0.62, 0.55])
    tube(g, frame, [s * 0.3, 0.035, 0.75], [s * 0.25, 0.62, 0.55])
    tube(g, frame, [s * 0.26, 0.44, -0.3], [s * 0.25, 0.62, 0.55], 0.02)
    tube(g, frame, [s * 0.26, 0.44, -0.3], [s * 0.24, 0.6, -0.62], 0.02)
  }
  for (const z of [-0.8, 0.1, 0.86]) tube(g, frame, [-0.3, 0.035, z], [0.3, 0.035, z], 0.016)
  // Swappable battery packs between the skids, under the seat.
  for (const z of [-0.36, 0.32]) {
    g.box(0x111213, 0, 0.17, z, 0.42, 0.2, 0.5)
    g.box(0x2f3133, 0, 0.275, z, 0.38, 0.012, 0.44)
    l.box(0x52e08a, 0.16, 0.24, z + 0.252, 0.03, 0.012, 0.004)
  }
  // Seat tub: reclined carbon shell with white cushions and harness.
  const tub: V[] = [[-0.27, 0.3, -0.22], [0.27, 0.3, -0.22], [0.27, 0.3, 0.5], [-0.27, 0.3, 0.5]]
  g.quad(tub[0], tub[1], tub[2], tub[3], carbon)
  for (const s of [-1, 1]) {
    g.quad([s * 0.27, 0.3, -0.22], [s * 0.27, 0.62, -0.22], [s * 0.29, 0.98, 0.64], [s * 0.27, 0.3, 0.5], carbon)
  }
  g.quad([-0.27, 0.3, 0.5], [0.27, 0.3, 0.5], [0.29, 0.98, 0.66], [-0.29, 0.98, 0.66], carbon)
  g.box(cushion, 0, 0.4, 0.14, 0.42, 0.08, 0.46, 0, -0.08)
  g.box(cushion, 0, 0.66, 0.5, 0.42, 0.42, 0.07, 0, -0.42)
  g.box(cushion, 0, 0.93, 0.62, 0.2, 0.15, 0.06, 0, -0.42)
  for (const s of [-1, 1]) {
    g.box(strap, s * 0.09, 0.72, 0.46, 0.05, 0.42, 0.012, 0, -0.42)
    g.box(strap, s * 0.11, 0.46, -0.02, 0.045, 0.012, 0.3)
  }
  // Pilot controls: altitude lever on the left, four-axis stick on the right.
  tube(g, frame, [-0.31, 0.45, -0.05], [-0.31, 0.62, -0.12], 0.012)
  g.box(carbon, -0.31, 0.64, -0.13, 0.04, 0.05, 0.08)
  tube(g, frame, [0.31, 0.45, -0.05], [0.31, 0.6, -0.08], 0.012)
  g.cyl(carbon, 0.31, 0.65, -0.085, 0.022, 0.1)
  g.box(0x9b2018, 0.31, 0.705, -0.1, 0.018, 0.012, 0.018)
  // Footwell floor ahead of the seat.
  g.box(carbon, 0, 0.27, -0.62, 0.4, 0.02, 0.75, 0, 0.09)

  // Nose: white crowned fairing tapering to a point, carbon chin below it.
  const nose = loft(
    g,
    [
      [-0.2, 0.74, 0.25, 0.33],
      [-0.45, 0.72, 0.24, 0.32],
      [-0.75, 0.64, 0.24, 0.27],
      [-1.0, 0.54, 0.26, 0.18],
      [-1.14, 0.47, 0.3, 0.09],
      [-1.2, 0.43, 0.34, 0.02],
    ],
    white,
    carbon,
    0.55
  )
  g.cap(nose.map(([x, , z]) => [x, z * 1.0001]), nose[0][1], white)
  // The vents across the nose.
  for (const s of [-1, 1]) {
    g.quad([s * 0.06, 0.66, -0.78], [s * 0.18, 0.62, -0.74], [s * 0.15, 0.58, -0.88], [s * 0.07, 0.6, -0.9], 0x0e0f10)
  }
  // LED strips: white along the nose edges, red down the chin.
  for (const s of [-1, 1]) {
    tube(l, 0xf6fbff, [s * 0.3, 0.49, -0.35], [s * 0.06, 0.42, -1.15], 0.007)
  }
  tube(l, 0xff2a1e, [0, 0.42, -1.18], [0, 0.27, -1.02], 0.008)

  // Tail: white fairing behind the seat back, carbon below.
  const tail = loft(
    g,
    [
      [0.55, 0.84, 0.36, 0.33],
      [0.78, 0.8, 0.38, 0.3],
      [1.0, 0.68, 0.42, 0.2],
      [1.17, 0.56, 0.47, 0.06],
    ],
    white,
    carbon,
    0.5
  )
  g.cap(tail.map(([x, , z]) => [x, z]), tail[0][1], white)
  for (const s of [-1, 1]) tube(l, 0xff2a1e, [s * 0.24, 0.6, 0.9], [s * 0.05, 0.52, 1.15], 0.007)

  // White side panels over the frame between nose and tail.
  for (const s of [-1, 1]) {
    g.quad([s * 0.33, 0.72, -0.2], [s * 0.33, 0.72, 0.55], [s * 0.33, 0.4, 0.55], [s * 0.33, 0.4, -0.2], carbon)
    g.quad([s * 0.335, 0.74, -0.2], [s * 0.335, 0.8, 0.55], [s * 0.335, 0.66, 0.55], [s * 0.335, 0.64, -0.2], white)
  }

  // Roll cage: two hoops rise from the frame behind the seat, pass over the
  // helmet and come down in front of the pilot to meet the nose near the
  // centreline, about 0.2 m apart, as in the production photographs.
  for (const s of [-1, 1]) {
    hoop(
      g,
      cage,
      [
        [s * 0.25, 0.6, 0.64],
        [s * 0.24, 0.98, 0.6],
        [s * 0.225, 1.17, 0.45],
        [s * 0.2, 1.2, 0.2],
        [s * 0.16, 1.08, -0.16],
        [s * 0.115, 0.85, -0.46],
        [s * 0.095, 0.67, -0.64],
      ],
      0.019
    )
  }
  // Cross tubes behind and above the helmet and a diagonal brace.
  tube(g, cage, [-0.24, 0.98, 0.6], [0.24, 0.98, 0.6], 0.018, fineRod)
  tube(g, cage, [-0.2, 1.2, 0.2], [0.2, 1.2, 0.2], 0.016, fineRod)
  tube(g, cage, [-0.225, 1.17, 0.45], [0.2, 1.2, 0.2], 0.012, fineRod)
  g.cyl(cage, 0.225, 1.2, 0.47, 0.026, 0.08)

  // Arms: carbon tubes from the body to each motor pair.
  for (const [x, z] of hubs) {
    const root: V = [Math.sign(x) * 0.27, armY, z < 0 ? -0.45 : 0.6]
    tube(g, carbon, root, [x, armY, z], 0.045)
    g.oval(white, root[0], root[1], root[2], 0.07, 0.08, 0.1)
    // Motor bracket and the two motors, one above and one below the arm.
    g.box(metal, x, armY, z, 0.1, 0.07, 0.1)
    for (const [y, h] of [[0.7, 0.085], [0.53, 0.085]]) {
      g.cyl(motor, x, y, z, 0.072, h, 0, 0, 16)
      g.cyl(0x3a3d40, x, y, z, 0.075, 0.012, 0, 0, 16)
    }
    l.box(z < 0 ? (x < 0 ? 0xff2a1e : 0x2aff5a) : 0xf6fbff, x + Math.sign(x) * 0.09, armY, z, 0.02, 0.02, 0.02)
  }
}

// Two-blade carbon propeller with a slight twist, in its hub frame.
function propeller() {
  const g = new Batch()
  const blade = (s: number) => {
    for (let i = 0; i < 8; i++) {
      const r0 = 0.06 + (i / 8) * (radius - 0.06), r1 = 0.06 + ((i + 1) / 8) * (radius - 0.06)
      const chord = (r: number) => 0.075 - 0.04 * (r / radius)
      const pitch = (r: number) => 0.28 - 0.18 * (r / radius)
      const edge = (r: number, side: number): V => {
        const c = chord(r) / 2, p = pitch(r)
        return [s * r, side * c * Math.sin(p), side * c * Math.cos(p) * s]
      }
      g.quad(edge(r0, -1), edge(r1, -1), edge(r1, 1), edge(r0, 1), 0x141516)
    }
  }
  blade(1)
  blade(-1)
  g.cyl(0x2b2d2f, 0, 0, 0, 0.045, 0.03, 0, 0, 12)
  return g.mesh(shell)
}

// M249 in a fixed-gun configuration: no stock, feed cover up top, carry
// handle, heat shield, gas tube, folded bipod and the 200-round box on the left.
export function machineGun(): T.Group {
  const o = new T.Group()
  return fill(o, () => {
    const g = new Batch()
    const made = modelled('M249')
    if (!made) drawGun(g)
    o.add(made ?? g.mesh(shell))
  })
}
function drawGun(g: Batch) {
  // Receiver, rear grip and buffer.
  g.box(gunBlack, 0, 0, 0.02, 0.07, 0.11, 0.38)
  g.box(gunBlack, 0, 0.065, 0.0, 0.074, 0.03, 0.3)
  g.box(gunBlack, 0, -0.08, 0.13, 0.034, 0.11, 0.05, 0, 0.3)
  g.cyl(gunBlack, 0, 0.0, 0.24, 0.024, 0.08, pi / 2)
  // Carry handle.
  tube(g, gunBlack, [0, 0.08, -0.17], [0, 0.135, -0.12], 0.008)
  tube(g, gunBlack, [0, 0.135, -0.12], [0, 0.135, -0.02], 0.008)
  tube(g, gunBlack, [0, 0.135, -0.02], [0, 0.08, 0.0], 0.008)
  // Heat shield, barrel, flash hider, front sight and gas tube.
  g.box(gunBlack, 0, 0.022, -0.27, 0.05, 0.05, 0.2)
  g.cyl(0x252628, 0, 0.012, -0.5, 0.012, 0.5, pi / 2, 0, 10)
  g.cyl(gunBlack, 0, 0.012, -0.77, 0.017, 0.07, pi / 2, 0, 10)
  g.box(gunBlack, 0, 0.045, -0.66, 0.01, 0.05, 0.012)
  g.cyl(gunBlack, 0, -0.022, -0.46, 0.009, 0.42, pi / 2, 0, 8)
  // Folded bipod.
  for (const s of [-1, 1]) tube(g, gunBlack, [s * 0.012, -0.03, -0.62], [s * 0.016, -0.04, -0.36], 0.006)
  // 200-round box on the left with the belt rising into the feed tray.
  g.box(olive, -0.1, -0.03, -0.04, 0.09, 0.14, 0.16)
  g.box(0x3d422a, -0.1, 0.045, -0.04, 0.094, 0.012, 0.164)
  for (let i = 0; i < 6; i++) {
    const t = i / 5
    g.cyl(brass, -0.06 + t * 0.04, 0.06 + t * 0.005, -0.08 + t * 0.0, 0.0045, 0.05, pi / 2, 0, 6)
  }
  // Hard-mount yoke that clamps the receiver.
  for (const s of [-1, 1]) g.box(metal, s * 0.05, 0.02, -0.05, 0.012, 0.08, 0.06)
}

/** One incendiary grenade off the rack: a 6.4 cm grey can with a purple band. */
export function thermiteGrenade() {
  return part('Thermite grenade')
}
// A piece that is only there once its model is.
function part(name: string) {
  const g = new T.Group()
  return fill(g, () => {
    const made = modelled(name)
    if (made) g.add(made)
  })
}
// A release rack under the tail: two rails and six grenades hanging spoon-up.
function thermiteRack() {
  const rack = new T.Group()
  rack.name = 'rack'
  rack.add(part('Thermite rack'))
  for (let i = 0; i < 6; i++) {
    const can = thermiteGrenade()
    can.name = 'grenade'
    can.position.set(i % 2 ? 0.2 : -0.2, 0.222, 0.67 + Math.floor(i / 2) * 0.13)
    rack.add(can)
  }
  return rack
}
// The searchlight's lens glows when it is on.
function searchlight() {
  const group = new T.Group()
  group.add(part('Searchlight'))
  const lens = new T.Mesh(
    new T.CircleGeometry(0.082, 24),
    new T.MeshBasicMaterial({ color: 0xfff6e0, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })
  )
  lens.name = 'lens'
  lens.position.z = -0.104
  lens.rotation.y = pi
  lens.visible = false
  group.add(lens)
  return group
}

// The plain airframe, made once.
let plain: T.Mesh[] | undefined
function standIn() {
  if (!plain) {
    const g = new Batch(),
      l = new Batch()
    airframe(g, l)
    plain = [g.mesh(shell), l.mesh(lit)]
    plain[1].castShadow = false
  }
  return plain.map((m) => m.clone())
}
let blade: T.Mesh | undefined
const disc = new T.CircleGeometry(radius, 32).rotateX(-pi / 2)
export function grackleModel(): T.Group {
  const o = new T.Group()
  o.name = 'Grackle'
  return fill(o, () => {
    // One node for the airframe, whichever it is.
    const body = new T.Group()
    const made = twofold('Grackle', 26)
    body.add(...(made ? [made] : standIn()))
    o.add(body)
    for (const [i, [x, z]] of hubs.entries()) {
      for (const [j, y] of [upperY, lowerY].entries()) {
        const rotor = new T.Group()
        rotor.name = 'rotor'
        // Coaxial pairs counter-rotate; diagonal pairs mirror each other.
        rotor.userData.dir = (i % 2 === (i < 2 ? 0 : 1) ? 1 : -1) * (j ? -1 : 1)
        rotor.position.set(x, y, z)
        rotor.rotation.y = (i * 1.3 + j * 0.7) % pi
        rotor.add(modelled('Grackle prop', 'low') ?? (blade ??= propeller()).clone())
        const blur = new T.Mesh(disc, blurMaterial)
        blur.name = 'blur'
        blur.renderOrder = 2
        blur.visible = false
        rotor.add(blur)
        o.add(rotor)
      }
    }
    const mount = new T.Group()
    mount.name = 'gun'
    mount.position.copy(gunPivot)
    mount.rotation.x = -3 * (pi / 180)
    mount.add(machineGun())
    // Upgrades ride the same mount and point with the gun. They show once fitted.
    const flame = part('Flamethrower')
    flame.name = 'flame-kit'
    flame.position.set(0.15, -0.02, 0)
    const lamp = searchlight()
    lamp.name = 'pod-lamp'
    lamp.position.set(-0.3, 0.01, -0.12)
    mount.add(flame, lamp)
    const horn = part('Siren')
    horn.name = 'pod-siren'
    horn.position.set(0, 0.2, 0.72)
    flame.visible = lamp.visible = horn.visible = false
    o.add(mount, horn, thermiteRack())
  })
}

// The pilot's own airframe, drawn through materials of its own so it can thin
// out when the pilot looks down past the nose at the street below.
export function cockpitFrame(): T.Group {
  const frame = new T.Group()
  return fill(frame, () => {
    const own = new Map<T.Material, T.Material>()
    frame.add(...grackleModel().children)
    frame.traverse((o) => {
      if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) || o.material.transparent || o.parent?.name === 'rotor') return
      if (!own.has(o.material)) own.set(o.material, thinned(o.material))
      o.material = own.get(o.material)!
    })
    frame.userData.own = [...own.values()]
  })
}
/** A speck in the finish that thins out, for its shader to be made early. */
export const speck = () => new T.Mesh(new T.CircleGeometry(0.001, 3), thinned(armoury))
export function lookThrough(frame: T.Group, pitch: number) {
  const opacity = T.MathUtils.clamp(1 - (-pitch - 0.22) * 1.9, 0.18, 1)
  for (const m of (frame.userData.own ?? []) as T.Material[]) m.opacity = opacity
}
// Spin the props with motor power (0 parked to 1 full), fading the blades
// into a disc.
export function animateGrackle(o: T.Group, power: number, dt: number) {
  const rate = power * 90
  blurMaterial.opacity = Math.min(0.34, power * 0.5)
  for (const c of o.children) {
    if (c.name === 'rotor') {
      c.rotation.y += c.userData.dir * rate * dt
      const blade = c.children[0],
        blur = c.children[1]
      blade.visible = power < 0.55
      blur.visible = power > 0.05
    }
  }
}

/** Air-dropped belts: a ribbed container under a collapsed canopy, with an
 * orange marker panel and a strobe for pilots. */
export function supplyCrate(): T.Group {
  const o = new T.Group()
  o.name = 'supply'
  // Contact shading reads the resting footprint of every pickup.
  o.userData.footprint = [0.94, 0.6]
  return fill(o, () => {
    const made = twofold('Supply crate', 30)
    if (made) return o.add(made)
    const g = new Batch(),
      l = new Batch()
    g.box(0x5d6642, 0, 0.24, 0, 0.9, 0.48, 0.56)
    l.oval(0xffffff, 0.32, 0.52, -0.16, 0.03, 0.03, 0.03)
    const strobe = l.mesh(lit)
    strobe.name = 'strobe'
    o.add(g.mesh(shell), strobe)
  })
}

/** A painted landing square with a charger post beside it. The post's lamp is
 * green with power and red without. */
export function chargePad(): T.Group {
  const o = new T.Group()
  o.name = 'charger'
  return fill(o, () => {
    const made = twofold('Charging pad', 34, false)
    if (made) return o.add(made)
    const g = new Batch(),
      on = new Batch(),
      off = new Batch()
    g.box(0x6d7072, 0, 0.02, 0, 5.2, 0.04, 5.2)
    g.box(0xe4e6e5, 3.3, 0.76, 0, 0.45, 1.52, 0.35)
    on.box(0x55f08a, 3.07, 1.2, 0, 0.02, 0.14, 0.14)
    off.box(0xff3a28, 3.07, 1.2, 0, 0.02, 0.14, 0.14)
    const lamps = [on.mesh(lit), off.mesh(lit)]
    lamps[0].name = 'on'
    lamps[1].name = 'off'
    o.add(g.mesh(shell), ...lamps)
  })
}
/** Turns a named lamp on or off, in the near copy and the far one. */
export function show(o: T.Object3D, name: string, on: boolean) {
  o.traverse((m) => {
    if (m.name === name) m.visible = on
  })
}
