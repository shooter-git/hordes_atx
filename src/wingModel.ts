import * as T from 'three'
import { Batch, type V } from './mesh'
import { glove } from './gloves'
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

function powerplant() {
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
  g.oval(ink, 0, 0.89, 0.077, 0.238, 0.49, 0.14)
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
    g.box(orange, s * 0.191, 0.95, -0.04, 0.052, 0.55, 0.04, 0, 0.16)
    for (const y of [0.81, 0.87, 1.06])
      g.box(ink, s * 0.191, y, -0.032 + (y - 0.95) * 0.16, 0.067, 0.021, 0.08)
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
  const frame = g.mesh()
  frame.add(prop)
  return frame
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
  for (const side of [-1, 1]) {
    for (const [t, c] of [
      [0.09, ivory],
      [0.36, ash],
      [0.71, aluminum],
      [1, orange],
    ]) {
      const foot: V = [side * 0.255, 0, -0.18 + t * 0.18],
        riser: V = [side * 0.325, 0.715, t === 1 ? -0.285 : -0.22 + t * 0.27]
      rod(lines, t === 1 ? orange : ink, foot, riser, t === 1 ? 0.006 : 0.011)
      for (let i = 0; i < 3; i++) {
        const root = foil((side * (i + 0.5)) / 3, t)
        const node: V = [side * 0.27 + root[0] * 0.48, 2.68, root[2] * 0.48]
        rod(lines, c, riser, node, 0.004, 3)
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
  if (!interior) {
    const g = new Batch()
    g.oval(0x384540, 0, 1, -0.086, 0.212, 0.345, 0.15)
    g.oval(ink, 0, 1.353, -0.047, 0.104, 0.156, 0.108)
    g.oval(gold, 0, 1.541, -0.027, 0.128, 0.147, 0.145)
    g.oval(0x203135, 0, 1.528, -0.117, 0.128, 0.091, 0.08)
    for (const s of [-1, 1]) {
      g.oval(carbon, s * 0.125, 1.511, -0.022, 0.032, 0.071, 0.052)
      rod(g, 0x384540, [s * 0.16, 1.24, -0.1], [s * 0.315, 0.98, -0.118], 0.079)
      rod(g, carbon, [s * 0.164, 1.261, -0.135], [s * 0.08, 0.749, -0.22], 0.036)
    }
    person.add(g.mesh())
  }
  for (const s of [-1, 1]) {
    const kit = new Batch()
    kit.cyl(carbon, 0, -0.056, 0, 0.016, 0.16)
    for (const y of [0.02, -0.131]) kit.cyl(gold, 0, y, 0, 0.018, 0.015)
    rod(kit, orange, [0, 0.015, 0], [0, 0.04, -0.044], 0.008)
    rod(kit, orange, [0, 0.04, -0.044], [0, -0.146, -0.055], 0.009)
    rod(kit, orange, [0, -0.146, -0.055], [0, -0.129, 0], 0.009)
    if (s === 1) {
      kit.box(ink, 0, 0.026, -0.011, 0.042, 0.041, 0.042)
      kit.cyl(orange, 0, 0.05, -0.011, 0.012, 0.009)
    }
    const grip = kit.mesh()
    grip.name = 'toggle' + s
    grip.add(glove(s))
    const lead = new Batch()
    lead.cyl(orange, 0, 0, 0, 0.0034, 1, 0, 0, 6)
    const cord = lead.mesh()
    cord.name = 'brake' + s
    person.add(grip, cord)
    const leg = new Batch()
    leg.oval(0x4a5247, 0, -0.192, 0, 0.091, 0.238, 0.092)
    leg.box(ash, s * 0.073, -0.21, 0, 0.046, 0.137, 0.124)
    leg.oval(0x323a35, 0, -0.395, -0.01, 0.083, 0.093, 0.086)
    leg.oval(0x4a5247, 0, -0.55, 0.025, 0.068, 0.202, 0.078)
    leg.oval(0x382e26, 0, -0.737, -0.018, 0.068, 0.084, 0.126)
    leg.box(carbon, 0, -0.792, -0.02, 0.125, 0.026, 0.232)
    for (let k = 0; k < 5; k++)
      leg.box(0x695946, 0, -0.73 + k * 0.01, -0.132 + k * 0.01, 0.081, 0.007, 0.011)
    const boot = leg.mesh()
    boot.name = 'boot' + s
    boot.position.set(s * 0.114, 0.822, -0.074)
    person.add(boot)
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
    frame.add(powerplant(), sail(), pilot(interior))
    model.add(frame)
    model.userData.footprint = [1.48, 0.82]
    patterns.set(interior, model)
  }
  return model.clone()
}

export function animateWing(model: T.Object3D, v: Vehicle, dt: number, aspect = 1.6) {
  const frame = model.children[0],
    w = v.wing!
  const discover = (name: string) => frame.getObjectByName(name)!
  const fan = discover('pusher'),
    deployment = discover('deployment'),
    lines = discover('risers')
  fan.rotation.z += dt * w.throttle * 235
  const fill = w.inflation
  // As the pilot runs, lines lift off the grass, the fabric spreads to
  // span and the sail rotates above the pilot onto its flying attitude.
  deployment.scale.set(0.44 + 0.56 * fill, 0.44 + 0.56 * fill, 0.083 + 0.917 * fill)
  deployment.rotation.set((1 - fill) * 1.55 + w.brake * 0.045, 0, -w.bank * 0.55, 'ZXY')
  deployment.position.y = 0.118 + 1.072 * fill
  deployment.position.z = 0.49 * (1 - fill)
  // Trim the fabric and suspension together, before the nonuniform
  // deployment scale. Every attachment stays on its original rib.
  lines.rotation.x = 0.04 * w.brake
  lines.scale.y = 0.9 + 0.1 * fill
  discover('harness').visible = !!v.driver
  if (!v.driver) return
  deployment.updateMatrix()
  lines.updateMatrix()
  for (const s of [-1, 1]) {
    const hand = discover('toggle' + s)
    const pull = Math.min(1, w.brake + Math.max(0, s * w.bank * 1.65))
    // Bring the toggles into peripheral vision on portrait displays.
    const narrow = Math.max(0, Math.min(1, (1.36 - aspect) / 0.91))
    hand.position.set(s * (0.292 - 0.144 * narrow), 1.417 - 0.173 * pull, -0.325 - 0.154 * narrow)
    hand.rotation.set(0.27 + pull * 0.3, -s * 0.41, -s * 0.12)
    // Sliding brake leads connect the actual toggle to its upper guide.
    const cord = discover('brake' + s)
    start.set(0, 0.04, -0.044).applyQuaternion(hand.quaternion).add(hand.position)
    end
      .set(s * 0.325, 0.715, -0.285)
      .applyMatrix4(lines.matrix)
      .applyMatrix4(deployment.matrix)
    cord.position.lerpVectors(start, end, 0.5)
    cord.scale.y = start.distanceTo(end)
    cord.quaternion.setFromUnitVectors(up, end.sub(start).normalize())
    const boot = discover('boot' + s)
    boot.rotation.x = w.landed
      ? s * Math.sin(w.phase) * Math.min(0.59, v.speed * 0.086)
      : 0.92 + 0.1 * s * w.bank
    boot.rotation.z = 0.11 * s
  }
}
