import { animateLeg, pilotLeg, lap } from './pilotLeg'
import * as T from 'three'
import { fill, modelled, twofold } from './filling'
import { Batch, type V } from './mesh'
import { glove, upperLength, upperSleeve } from './gloves'
import type { Vehicle } from './sim'

export const wingEye = 1.54
const ink = 0x162332,
  carbon = 0x242728,
  ash = 0x46515b,
  aluminum = 0xb4bfbd,
  orange = 0xff5623,
  gold = 0xffbd39,
  ivory = 0xfff5da
const tau = Math.PI * 2

// Triangular line stock keeps the brake cascades and cage net inexpensive.
function rod(g: Batch, c: number, a: V, b: V, r: number, n = 5) {
  const [x, y, z] = a
  const dx = b[0] - x,
    dy = b[1] - y,
    dz = b[2] - z
  g.cyl(
    c,
    x + dx / 2,
    y + dy / 2,
    z + dz / 2,
    r,
    Math.hypot(dx, dy, dz),
    Math.atan2(dz, dy),
    -Math.atan2(dx, Math.hypot(dy, dz)),
    n
  )
}

const hookX = 0.212,
  hookY = 1.29,
  hookZ = 0.085
const tapes = [0.09, 0.36, 0.71, 1]
const guideZ = (t: number) => (t === 1 ? -0.285 : -0.22 + t * 0.27)

// Keep the eight riser tapes in one draw. The lower ends stay on the
// harness while the upper ends follow the moving suspension junctions.
function webbing() {
  const g = new Batch()
  g.box(0x41423e, 0, 0, 0, 0.015, 1, 0.0035)
  for (const s of [-1, 1]) {
    g.box(0x887860, s * 0.0056, 0, 0, 0.001, 1, 0.004)
    g.box(0x242827, 0, s * 0.466, 0, 0.017, 0.068, 0.006)
    g.box(0xc66032, 0, s * 0.443, 0, 0.0174, 0.009, 0.0064)
  }
  const part = g.mesh()
  const mesh = new T.InstancedMesh(part.geometry, part.material, 8)
  mesh.name = 'webbing'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return mesh
}

// The motor, its cage and the harness: the model from pipeline/arsenal, or the
// plainer one below until it is here. The propeller turns by itself.
function powerplant(interior: boolean) {
  const pack = new T.Group()
  pack.name = 'pack'
  return fill(pack, () => {
    const made = interior ? modelled('Paramotor') : twofold('Paramotor', 28),
      prop = made && modelled('Paramotor prop')
    if (!made || !prop) return pack.add(...(plain[+interior] ??= standIn(interior)).map((m) => m.clone()))
    // The pilot's own view is from in front of the backrest.
    if (interior) made.getObjectByName('back')!.position.z = 0.09
    prop.name = 'pusher'
    prop.position.set(0, 0.86, 0.478)
    pack.add(made, prop)
  })
}
const plain: T.Mesh[][] = []
function standIn(interior: boolean) {
  const g = new Batch()
  const rim = (a: number, r: number, z: number): V => [Math.sin(a) * r, 0.86 + Math.cos(a) * r, z]
  // Twin segmented safety hoops, welded spreaders and a radial net.
  for (let i = 0; i < 64; i++) {
    const a = (i * tau) / 64,
      b = a + tau / 64
    for (const z of [0.36, 0.58])
      rod(
        g,
        i % 16 < 2 ? carbon : i > 45 || i < 19 ? orange : aluminum,
        rim(a, 0.717, z),
        rim(b, 0.717, z),
        0.014,
        7
      )
    if (i % 4 === 0) rod(g, ash, rim(a, 0.717, 0.36), rim(a, 0.717, 0.58), 0.009)
    if (i % 8 === 0) rod(g, carbon, rim(a, 0.22, 0.32), rim(a, 0.715, 0.36), 0.013)
    rod(g, carbon, rim(a, 0.195, 0.365), rim(a + 0.05, 0.708, 0.365), 0.0028, 3)
    for (const r of [0.345, 0.493, 0.62]) rod(g, ash, rim(a, r, 0.364), rim(b, r, 0.364), 0.0024, 3)
  }
  // Curved harness, seat pad, frame, webbing and translucent-looking tank.
  g.oval(ink, 0, 0.89, interior ? 0.168 : 0.077, 0.238, 0.49, 0.14)
  g.box(carbon, 0, 0.55, -0.037, 0.392, 0.094, 0.347)
  g.oval(ash, 0, 0.623, -0.08, 0.22, 0.064, 0.2)
  g.oval(0xc9baa0, 0, 0.297, 0.248, 0.226, 0.176, 0.123)
  g.oval(0xae7337, 0, 0.241, 0.248, 0.222, 0.126, 0.125)
  g.cyl(orange, 0.166, 0.427, 0.232, 0.038, 0.038)
  for (const s of [-1, 1]) {
    rod(g, ash, [s * 0.195, 0.047, 0.14], [s * 0.195, 1.28, 0.112], 0.017)
    rod(g, aluminum, [s * 0.195, 0.047, 0.14], [s * 0.195, 0.047, 0.432], 0.017)
    rod(g, ash, [s * 0.195, 0.047, 0.432], [s * 0.195, 0.61, 0.146], 0.014)
    g.box(ink, s * 0.195, 0.027, 0.268, 0.054, 0.05, 0.37)
    rod(g, carbon, [s * 0.19, 0.65, -0.174], [s * 0.234, 1.12, -0.056], 0.021)
    // Webbing from the seat to the gate, with a pair of reinforced hems.
    const x = s * hookX
    for (const [edge, color, width] of [
      [0, 0x323839, 0.043],
      [-0.016, 0xa95932, 0.002],
      [0.016, 0x927756, 0.002],
    ]) {
      g.box(color, x + edge, 0.915, 0.065 - (edge ? 0.004 : 0), width, 0.65, 0.006, 0.06)
    }
    rod(g, ash, [s * 0.195, 1.205, 0.112], [x, 1.205, hookZ], 0.014)
    g.box(carbon, x, 1.205, hookZ, 0.049, 0.058, 0.014)
    for (let i = -2; i <= 2; i++)
      g.box(0xa18961, x, 1.202 + i * 0.006, hookZ - 0.007, 0.037, 0.001, 0.001)
    // Rounded gate with a barrel lock and a pivot.
    const pin = (j: number): V => {
      const a = (tau * j) / 20
      return [
        x + s * Math.sin(a) * (0.025 + Math.cos(a) * 0.004),
        hookY - 0.031 + 0.031 * Math.cos(a),
        hookZ,
      ]
    }
    for (let i = 0; i < 20; i++)
      rod(g, i > 12 && i < 17 ? aluminum : 0x858589, pin(i), pin(i + 1), 0.005, 8)
    rod(g, 0xb65c27, pin(14), pin(16), 0.008, 10)
    for (const i of [14, 16]) g.oval(carbon, ...pin(i), 0.008, 0.003, 0.008)
    g.box(carbon, s * 0.103, 0.306, 0.153, 0.034, 0.315, 0.018)
    rod(g, aluminum, [s * 0.185, 0.55, 0.145], [s * 0.214, 0.864, -0.178], 0.012)
  }
  // Crankcase, cooling fins, recoil, carburettor, tuned expansion pipe.
  g.cyl(ash, 0, 0.84, 0.304, 0.147, 0.189, Math.PI / 2, 0, 20)
  for (let i = 0; i < 9; i++)
    g.box(
      i % 2 ? carbon : aluminum,
      -0.046 - 0.011 * i,
      0.922 + i * 0.019,
      0.27,
      0.211,
      0.013,
      0.176,
      0,
      0,
      0.48
    )
  g.box(orange, -0.14, 1.094, 0.27, 0.18, 0.061, 0.158, 0, 0, 0.48)
  g.cyl(carbon, 0.135, 0.913, 0.26, 0.064, 0.21, 0, -0.99)
  g.oval(ink, 0.228, 1.04, 0.26, 0.091, 0.165, 0.076)
  g.cyl(0x7f5536, -0.255, 0.747, 0.278, 0.054, 0.507, 0, 0.09)
  for (const y of [0.539, 0.972])
    g.cyl(aluminum, -0.255 + (0.747 - y) * 0.09, y, 0.278, 0.057, 0.025, 0, 0.09)
  rod(g, ash, [-0.127, 1.07, 0.265], [-0.278, 0.98, 0.276], 0.031)
  rod(g, ash, [-0.23, 0.5, 0.278], [-0.287, 0.449, 0.37], 0.022)
  for (const s of [-1, 1]) rod(g, ash, [s * 0.128, 0.868, 0.24], [s * 0.189, 0.55, 0.179], 0.019)
  const blade = new Batch()
  blade.cyl(aluminum, 0, 0, 0, 0.073, 0.124, Math.PI / 2)
  for (let i = 0; i < 6; i++)
    blade.cyl(
      ink,
      0.05 * Math.sin((i * tau) / 6),
      0.05 * Math.cos((i * tau) / 6),
      0.064,
      0.008,
      0.01,
      Math.PI / 2
    )
  for (const s of [-1, 1]) {
    const point = (r: number, e: number): V => [
      s * (0.076 * r * r + e * (0.029 + 0.029 * Math.sin(5 * r))),
      r * s,
      e * (0.024 - 0.017 * r),
    ]
    for (let i = 0; i < 19; i++) {
      const r = 0.055 + 0.031 * i
      blade.quad(
        point(r, -1),
        point(r, 1),
        point(r + 0.031, 1),
        point(r + 0.031, -1),
        i > 16 ? gold : carbon
      )
    }
  }
  const prop = blade.mesh()
  prop.name = 'pusher'
  prop.position.set(0, 0.86, 0.478)
  return [g.mesh(), prop]
}

// The underside is the pilot's view. Loft each cell between arched ribs,
// pinching the fabric at every seam and opening a mouth along the nose.
function foil(u: number, t: number, top = false): V {
  const s = Math.sin(u * 1.26) / Math.sin(1.26)
  const chord = 2.79 * Math.sqrt(1 - 0.9 * s * s)
  const rib = Math.abs(Math.sin(Math.PI * u * 24))
  const depth =
    (top ? 0.1 : -0.025) * chord * (0.39 + 0.61 * Math.sin(Math.PI * Math.sqrt(t))) * (1 - t ** 4)
  return [
    s * 4.81,
    6.76 - 1.78 * s * s + 0.11 * Math.sin(Math.PI * t) + depth * (0.8 + 0.2 * rib),
    0.66 * s * s + chord * (t - 0.46),
  ]
}
const familyColors = [ivory, ash, aluminum, orange]
// The first three branches of each cascade start above the frame.
// Only their upper ends travel with the deflating wing.
const splits = [-1, 1].flatMap((side) =>
  tapes.flatMap((t) =>
    [0, 1, 2].map((i) => {
      const root = foil((side * (i + 0.5)) / 3, t)
      return new T.Vector3(side * 0.27 + root[0] * 0.48, 2.68, root[2] * 0.48)
    })
  )
)
function leaders() {
  const g = new Batch()
  g.cyl(0xffffff, 0, 0, 0, 0.004, 1, 0, 0, 3)
  const part = g.mesh()
  const mesh = new T.InstancedMesh(part.geometry, part.material, splits.length)
  mesh.name = 'leaders'
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  for (let i = 0; i < mesh.count; i++)
    mesh.setColorAt(i, new T.Color(familyColors[Math.floor(i / 3) % 4]))
  return mesh
}

function sail() {
  const g = new Batch(),
    lines = new Batch()
  // Cut each panel along the diagonal seams rather than assigning a
  // colour per whole cell. Adjacent strips share the same rib stations.
  const section = (u: number) => {
    const cut = (s: number) => Math.min(0.97, Math.max(0.033, (Math.abs(u) - s) / 0.56))
    return [
      0,
      0.033,
      0.09,
      0.19,
      0.36,
      0.55,
      0.71,
      0.83,
      0.91,
      0.97,
      1,
      ...[0.53, 0.4, 0.3, 0.21].map(cut),
    ].sort((a, b) => a - b)
  }
  for (let j = -48; j < 48; j++) {
    const u = j / 48,
      b = (j + 1) / 48
    const left = section(u),
      right = section(b)
    for (const top of [true, false]) {
      for (let k = 1; k < left.length; k++) {
        const t = left[k - 1],
          e = left[k],
          p = right[k - 1],
          q = right[k]
        if (t === e && p === q) continue
        const chord = (t + e + p + q) / 4,
          s = Math.abs((u + b) / 2)
        const stripe = s - 0.56 * chord
        const c =
          chord < 0.033
            ? orange
            : s > 0.89 || chord > 0.97
              ? ink
              : stripe > 0.53
                ? orange
                : stripe > 0.4
                  ? ivory
                  : stripe > 0.3
                    ? ink
                    : stripe > 0.21
                      ? orange
                      : gold
        const a = foil(u, t, top),
          d = foil(b, p, top),
          l = foil(u, e, top),
          r = foil(b, q, top)
        const shade = (j % 2 ? 0.94 : 1) * (top ? 1 : 0.92)
        if (top) g.quad(a, l, r, d, c, 1, 1, shade)
        else g.quad(d, r, l, a, c, 1, 1, shade)
      }
    }
    g.quad(foil(u, 0), foil(u, 0, true), foil(b, 0, true), foil(b, 0), ink)
    if (j % 2 === 0) {
      const p = foil(u, 0),
        q = foil(u, 0, true)
      rod(lines, orange, p, q, 0.008)
    }
  }
  // Each cascade fans twice before meeting the lower skin. Three line
  // families carry the wing and the fourth controls the trailing edge.
  let split = 0
  for (const side of [-1, 1]) {
    for (const [index, t] of tapes.entries()) {
      const c = familyColors[index]
      for (let i = 0; i < 3; i++) {
        const node: V = splits[split++].toArray()
        for (let k = 0; k < 4; k++)
          rod(lines, c, node, foil((side * (i * 4 + k + 0.5)) / 12, t), 0.003, 3)
      }
    }
  }
  const fabric = g.mesh(
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: T.DoubleSide })
  )
  fabric.name = 'cells'
  const bundle = new T.Group()
  bundle.name = 'risers'
  const rigging = lines.mesh()
  rigging.name = 'suspension'
  bundle.add(fabric, rigging)
  const deployment = new T.Group()
  deployment.name = 'deployment'
  deployment.position.set(0, 1.19, 0)
  deployment.add(bundle)
  return deployment
}

function pilot(interior: boolean) {
  const person = new T.Group()
  person.name = 'harness'
  if (interior) person.add(lap())
  if (!interior) {
    const g = new Batch()
    g.oval(0x384540, 0, 1, -0.086, 0.212, 0.345, 0.15)
    g.oval(ink, 0, 1.353, -0.047, 0.104, 0.156, 0.108)
    g.oval(gold, 0, 1.541, -0.027, 0.128, 0.147, 0.145)
    g.oval(0x203135, 0, 1.528, -0.117, 0.128, 0.091, 0.08)
    for (const s of [-1, 1]) {
      g.oval(carbon, s * 0.125, 1.511, -0.022, 0.032, 0.071, 0.052)
      rod(g, carbon, [s * 0.164, 1.261, -0.135], [s * 0.08, 0.749, -0.22], 0.036)
    }
    const body = g.mesh()
    body.name = 'torso'
    person.add(body)
  }
  for (const s of [-1, 1]) {
    const kit = new Batch()
    // The fingers close around a slightly inclined grip. The return loop
    // passes outside the knuckles and meets the sliding lead at the top.
    const top: V = [s * 0.002, 0.024, -0.01953]
    const bottom: V = [s * 0.002, -0.136, -0.00935]
    rod(kit, carbon, top, bottom, 0.0205, 16)
    for (const [x, y, z] of [top, bottom])
      kit.cyl(gold, x, y, z, 0.022, 0.012, -0.064, 0, 16)
    rod(kit, orange, top, [0, 0.04, -0.044], 0.008, 8)
    rod(kit, orange, [0, 0.04, -0.044], [0, 0.006, -0.071], 0.009, 8)
    rod(kit, orange, [0, 0.006, -0.071], [0, -0.134, -0.071], 0.009, 8)
    rod(kit, orange, [0, -0.134, -0.071], bottom, 0.009, 8)
    if (s === 1) {
      kit.box(ink, 0, 0.029, -0.018, 0.042, 0.032, 0.042)
      kit.cyl(orange, 0, 0.05, -0.018, 0.012, 0.009)
    }
    const grip = kit.mesh()
    grip.name = 'toggle' + s
    grip.add(glove(s, undefined, undefined, 0.227))
    person.add(upperSleeve(s))
    const lead = new Batch()
    lead.cyl(orange, 0, 0, 0, 0.0034, 1, 0, 0, 6)
    const cord = lead.mesh()
    cord.name = 'brake' + s
    person.add(grip, cord)
    person.add(pilotLeg(s, interior))
  }
  person.visible = interior
  return person
}

const up = new T.Vector3(0, 1, 0),
  start = new T.Vector3(),
  end = new T.Vector3()
const patterns = new Map<boolean, T.Group>()
export function wingModel(interior: boolean) {
  let model = patterns.get(interior)
  if (!model) {
    model = new T.Group()
    model.name = interior ? 'cockpit Paramotor' : 'Paramotor'
    const frame = new T.Group()
    frame.name = 'rig'
    if (interior) frame.position.y = -wingEye
    frame.add(sail(), pilot(interior), webbing(), leaders())
    model.add(frame)
    model.userData.footprint = [1.48, 0.82]
    patterns.set(interior, model)
  }
  // The motor may still be on its way: each copy waits for its own.
  const made = model.clone()
  made.children[0].add(powerplant(interior))
  return made
}

const guide = new T.Vector3(),
  parked = new T.Vector3()
const span = new T.Object3D()
function connect(mesh: T.Object3D) {
  mesh.position.lerpVectors(start, end, 0.5)
  mesh.scale.y = start.distanceTo(end)
  mesh.quaternion.setFromUnitVectors(up, end.sub(start).normalize())
}
const turned = new T.Quaternion()
const wristAxis = new T.Vector3(0.173, -0.199, 0.311).normalize()

export function animateWing(model: T.Object3D, v: Vehicle, dt: number, aspect = 1.6, pitch = 0) {
  const frame = model.children[0],
    w = v.wing!
  const discover = (name: string) => frame.getObjectByName(name)!
  const inside = model.name.startsWith('cockpit')
  // Somebody's own body sits in the harness (src/survivors.ts): keep the wing's
  // plain pilot, who stands in until those are here, out of it.
  const manned = !inside && !!model.userData.manned
  if (!inside) discover('torso').visible = !manned
  const fan = discover('pusher'),
    deployment = discover('deployment'),
    lines = discover('risers')
  fan.rotation.z += dt * w.throttle * 235
  const fill = w.inflation
  // As the pilot runs, lines lift off the grass, the fabric spreads to
  // span and the sail rotates above the pilot onto its flying attitude.
  deployment.scale.set(0.44 + 0.56 * fill, 0.44 + 0.56 * fill, 0.083 + 0.917 * fill)
  deployment.rotation.set((1 - fill) * 1.55 + w.brake * 0.045, 0, -w.bank * 0.55, 'ZXY')
  // The pilot swinging after a shot: the frame goes with the body, and the
  // sail, seven metres up, hardly moves.
  const sway = w.sway,
    roll = sway?.roll ?? 0,
    nod = sway?.nod ?? 0
  frame.rotation.set(nod * 0.7, 0, 0)
  deployment.rotation.x -= nod
  deployment.rotation.z -= roll
  deployment.position.y = 0.118 + 1.072 * fill
  deployment.position.z = 0.49 * (1 - fill)
  // Trim the fabric and suspension together, before the nonuniform
  // deployment scale. Every attachment stays on its original rib.
  lines.rotation.x = 0.04 * w.brake
  lines.scale.y = 0.9 + 0.1 * fill
  discover('harness').visible = !!v.driver
  // Lean forward over the lap when looking down. Offset the whole rig
  // together so the backrest stays behind the eye and the lines stay taut.
  frame.position.z = 0.15 * T.MathUtils.smoothstep(-pitch, 0.8, 1.4)
  deployment.updateMatrix()
  lines.updateMatrix()
  const straps = discover('webbing') as T.InstancedMesh
  const branches = discover('leaders') as T.InstancedMesh
  // The guides travel over the cage as the canopy rises. Simply attaching
  // them to the folded wing would drag the lines through the pusher.
  const taut = T.MathUtils.smoothstep(fill, 0.68, 1)
  let slot = 0,
    branch = 0
  for (const s of [-1, 1]) {
    for (const [i, t] of tapes.entries()) {
      end
        .set(s * 0.325, 0.715, guideZ(t))
        .applyMatrix4(lines.matrix)
        .applyMatrix4(deployment.matrix)
      guide.set(s * (0.4 + (i - 1.5) * 0.012), 1.85, 0.6).lerp(end, taut)
      start.set(s * (hookX + (i - 1.5) * 0.006), hookY, hookZ)
      end.copy(guide)
      connect(span)
      span.updateMatrix()
      straps.setMatrixAt(slot++, span.matrix)
      for (let j = 0; j < 3; j++) {
        start.copy(guide)
        end.copy(splits[branch]).applyMatrix4(lines.matrix).applyMatrix4(deployment.matrix)
        connect(span)
        span.updateMatrix()
        branches.setMatrixAt(branch++, span.matrix)
      }
    }
    if (!v.driver) continue
    const hand = discover('toggle' + s)
    const pull = Math.min(1, w.brake + Math.max(0, s * w.bank * 1.65))
    // Bring the toggles into peripheral vision on portrait displays.
    const narrow = Math.max(0, Math.min(1, (1.36 - aspect) / 0.91))
    hand.position.set(
      s * (0.292 - 0.165 * narrow),
      1.417 - 0.173 * pull,
      -0.448 - 0.032 * narrow + 0.022 * pull
    )
    // To shoot, each hand lifts its toggle to the keeper on the riser, the right
    // one first, lets go and drops to the holster. The toggles hang there while
    // the pilot flies by leaning.
    const out = (w.out ?? 0) - (s < 0 ? 0.09 : 0),
      kept = T.MathUtils.smoothstep(out, 0, 0.24),
      gone = T.MathUtils.smoothstep(out, 0.25, 0.46)
    hand.position.lerp(parked.set(s * (0.272 - 0.1 * narrow), 1.8 + 0.16 * narrow, -0.4), kept)
    hand.rotation.set(0.28 - 0.13 * pull, s * (-0.29 + 0.44 * narrow), s * (-0.06 + 0.28 * narrow))
    const fist = hand.children[0]
    fist.visible = !manned && (!inside || gone < 1)
    discover('hip' + s).visible = !manned
    discover('upper' + s).visible = fist.visible
    // Down to the thigh, or, seen from outside, together before the chest.
    fist.position
      .set(s * (inside ? 0.25 : 0.05) - hand.position.x, (inside ? 0.93 : 1.24) - hand.position.y, (inside ? -0.17 : -0.45) - hand.position.z)
      .multiplyScalar(gone)
      .applyQuaternion(turned.copy(hand.quaternion).invert())
    // The elbow follows the end of the tailored sleeve, keeping the upper arm
    // connected to the shoulder in portrait, through a bank and on full flare.
    start.set(0.03, -0.069, 0.042).addScaledVector(wristAxis, 0.31)
    start.x *= s
    start.add(fist.position).applyQuaternion(hand.quaternion).add(hand.position)
    end.set(s * 0.205, 1.172, 0.008)
    const upper = discover('upper' + s)
    connect(upper)
    upper.scale.y /= upperLength
    // Sliding brake leads connect the actual toggle to its upper guide.
    const cord = discover('brake' + s)
    start.set(0, 0.04, -0.044).applyQuaternion(hand.quaternion).add(hand.position)
    end.copy(guide)
    connect(cord)
    animateLeg(discover('hip' + s), s, w.landed, w.phase, v.speed, w.bank, dt)
  }
  for (const mesh of [straps, branches]) {
    mesh.instanceMatrix.needsUpdate = true
    mesh.boundingSphere = null
  }
}
