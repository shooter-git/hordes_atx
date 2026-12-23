import * as T from 'three'
import { Batch, lit, paint } from './mesh'
import { circle, fixtures, inRoost, landing, roost, square, stairhouse, units, way, type Fixture } from './roost'
import { skylineDeck } from './guadStackPlan'

// Everything on the Roost's roof, drawn in the parked Grackle's own frame:
// x to its right, -z ahead. No lamp here is a light in the scene. What shines
// is painted to, and after dark an additive wash lies on the deck round it.
const deck = 0x43494d,
  worn = 0x4d5457,
  white = 0xe7e6dc,
  yellow = 0xf0b92c,
  steel = 0x8b9297,
  dark = 0x24282b,
  hull = 0xcfd2cd,
  green = 0x3d5a45,
  orange = 0xe4602a
const cool = 0xa9fff0,
  warm = 0xffcf8a
const pi = Math.PI

export const wash = new T.MeshBasicMaterial({
  vertexColors: true,
  transparent: true,
  blending: T.AdditiveBlending,
  depthWrite: false,
  opacity: 0,
  fog: false,
})

function ring(g: Batch, color: number, r0: number, r1: number, y: number, n = 48, k0 = 1, k1 = 1) {
  const i = g.pos.length / 3
  for (let j = 0; j <= n; j++) {
    const a = (j / n) * pi * 2,
      s = Math.sin(a),
      c = Math.cos(a)
    g.vertex(s * r0, y, c * r0, color, 0, 0, k0)
    g.vertex(s * r1, y, c * r1, color, 0, 0, k1)
  }
  for (let j = 0; j < n; j++) {
    const a = i + j * 2
    g.triangle(a, a + 1, a + 2)
    g.triangle(a + 1, a + 3, a + 2)
  }
}
// A pool of light on the deck, from the middle out.
function pool(g: Batch, color: number, x: number, z: number, r: number, k: number, n = 14) {
  const i = g.pos.length / 3
  g.vertex(x, 0.07, z, color, 0, 0, k)
  for (const [at, share] of [[0.45, 0.42], [1, 0]])
    for (let j = 0; j < n; j++) {
      const a = (j / n) * pi * 2
      g.vertex(x + Math.sin(a) * r * at, 0.07, z + Math.cos(a) * r * at, color, 0, 0, k * share)
    }
  for (let j = 0; j < n; j++) {
    const a = i + 1 + j,
      b = i + 1 + ((j + 1) % n)
    g.triangle(i, a, b)
    g.triangle(a, a + n, b)
    g.triangle(b, a + n, b + n)
  }
}
// A grackle in profile, keel tail and all, as a stencil on the deck.
const bird: [number, number][] = [
  [1.95, 0.98], [1.3, 1.2], [1.05, 1.42], [0.7, 1.42], [0.38, 1.16], [0.02, 0.86], [-0.5, 0.56], [-1.05, 0.2], [-1.9, -0.42],
  [-2.75, -1.22], [-2.42, -1.34], [-1.55, -0.72], [-0.98, -0.52], [-0.42, -0.68], [0.12, -0.62], [0.58, -0.26], [0.86, 0.3], [1.06, 0.74], [1.3, 0.92],
]

type Lamps = { on: Batch; off: Batch }
function cabinet(g: Batch, o: Lamps, f: Fixture) {
  const x = f.v,
    z = -f.u
  g.box(steel, x, f.h / 2, z, f.w, f.h, f.l)
  g.box(dark, x, f.h + 0.03, z, f.w + 0.08, 0.06, f.l + 0.08)
  g.box(dark, x + f.w / 2 + 0.005, f.h * 0.66, z, 0.012, 0.42, f.l * 0.72)
  o.on.box(0x55f08a, x + f.w / 2 + 0.014, f.h * 0.82, z, 0.012, 0.07, f.l * 0.5)
  o.off.box(0xff3a28, x + f.w / 2 + 0.014, f.h * 0.82, z, 0.012, 0.07, f.l * 0.5)
  // The cable, coiled on its bracket and run out to the skids.
  for (let i = 0; i < 3; i++) g.add(coil, 0x141516, x + f.w / 2 + 0.05 + i * 0.03, 0.72, z, 1, 1, 1, 0, pi / 2)
  const run: [number, number][] = [[x + 0.3, z], [x + 1.7, z - 0.5], [x + 3.4, z - 1.5], [x + 4.9, z - 1.9], [x + 6.2, z - 1.7]]
  for (let i = 1; i < run.length; i++) {
    const [ax, az] = run[i - 1],
      [bx, bz] = run[i]
    g.box(0x141516, (ax + bx) / 2, 0.075, (az + bz) / 2, 0.05, 0.045, Math.hypot(bx - ax, bz - az) + 0.03, Math.atan2(bx - ax, bz - az))
  }
  g.box(orange, x + 6.25, 0.1, z - 1.7, 0.16, 0.1, 0.26)
}
const coil = new T.TorusGeometry(0.17, 0.022, 5, 14)
function cells(g: Batch, o: Lamps, f: Fixture) {
  const x = f.v,
    z = -f.u,
    face = x + f.w / 2
  g.box(hull, x, f.h / 2 + 0.05, z, f.w, f.h - 0.1, f.l)
  g.box(dark, x, 0.05, z, f.w - 0.1, 0.1, f.l - 0.1)
  for (let i = -1; i <= 1; i++) {
    const at = z + (i * f.l) / 3
    g.box(0x9ba09d, face + 0.004, f.h * 0.55, at, 0.012, f.h * 0.72, f.l / 3 - 0.06)
    for (let j = 0; j < 4; j++) g.box(dark, face + 0.012, 0.3 + j * 0.075, at, 0.01, 0.028, f.l / 3 - 0.18)
    // A bar of charge on each door.
    o.on.box(0x55f08a, face + 0.014, f.h * 0.78, at, 0.01, 0.05, (f.l / 3 - 0.2) * (i ? 1 : 0.7))
    o.off.box(0x7a2018, face + 0.014, f.h * 0.78, at, 0.01, 0.05, 0.08)
  }
  g.box(yellow, x, f.h + 0.004, z, f.w * 0.94, 0.01, 0.12)
}
function generator(g: Batch, o: Lamps, f: Fixture) {
  const x = f.v,
    z = -f.u
  g.box(dark, x, 0.11, z, f.w, 0.22, f.l)
  g.box(green, x, 0.22 + (f.h - 0.32) / 2, z, f.w - 0.1, f.h - 0.32, f.l - 0.1)
  g.box(0x4a6b53, x, f.h - 0.08, z, f.w, 0.07, f.l)
  for (const s of [-1, 1])
    for (let i = 0; i < 7; i++) g.box(0x1d2a21, x + (s * (f.w - 0.09)) / 2, 0.42 + i * 0.1, z + 0.5, 0.014, 0.045, 1.05)
  g.box(0x1d2a21, x, 0.8, z - (f.l - 0.09) / 2, f.w - 0.32, 0.72, 0.014)
  g.box(yellow, x + (f.w - 0.09) / 2, 0.88, z - 0.68, 0.014, 0.3, 0.52)
  g.cyl(steel, x - 0.24, f.h + 0.2, z + 0.75, 0.055, 0.56, 0, 0, 10)
  g.cyl(dark, x - 0.24, f.h + 0.5, z + 0.75, 0.07, 0.05, 0.4, 0, 10)
  o.on.box(0x55f08a, x + (f.w - 0.07) / 2, 1.12, z - 0.68, 0.014, 0.05, 0.09)
  // Two drums of fuel against its lee side.
  for (const i of [0, 1]) {
    g.cyl(0x8c3a2a, x - 0.05 + i * 0.05, 0.43, z + f.l / 2 + 0.34 + i * 0.6, 0.27, 0.84, 0, 0, 14)
    for (const y of [0.28, 0.58]) g.cyl(0x6f2c20, x - 0.05 + i * 0.05, y, z + f.l / 2 + 0.34 + i * 0.6, 0.283, 0.03, 0, 0, 14)
  }
}
// A mechanic's chest and bench, with what a field repair leaves about.
function bench(g: Batch, f: Fixture) {
  const x = f.v,
    z = -f.u,
    face = z - f.l / 2
  g.box(0x9c2f25, x - 0.5, f.h / 2, z, 1.1, f.h - 0.06, f.l)
  for (let i = 0; i < 5; i++) {
    g.box(0xb03c30, x - 0.5, 0.14 + i * 0.165, face - 0.006, 1.02, 0.145, 0.012)
    g.box(steel, x - 0.5, 0.18 + i * 0.165, face - 0.024, 0.7, 0.018, 0.026)
  }
  g.box(0x8b6a43, x, f.h - 0.02, z, f.w, 0.05, f.l + 0.06)
  for (const s of [-1, 1]) g.box(steel, x + 1.08, f.h / 2, z + s * 0.36, 0.05, f.h - 0.06, 0.05)
  g.box(steel, x + 0.62, 0.3, z, 0.95, 0.03, f.l - 0.1)
  // A spare motor and its two blades, a rag, and a case of tools.
  g.cyl(dark, x + 0.62, 0.42, z, 0.13, 0.2, 0, 0, 14)
  g.box(0x232527, x + 0.56, f.h + 0.03, z + 0.12, 0.94, 0.02, 0.09, 0.2)
  g.box(orange, x - 0.55, f.h + 0.1, z + 0.1, 0.5, 0.17, 0.3, 0.16)
  g.box(0x31506e, x - 0.02, f.h + 0.02, z - 0.16, 0.24, 0.025, 0.18, 0.7)
}
function stairs(g: Batch, l: Batch, glow: Batch) {
  // In the stair's frame, turned into the pad's: ahead is the way to the pad.
  const { l: deep, w: wide, h, back } = stairhouse
  const [u, v] = inRoost(landing.x, landing.z),
    turn = -(way - roost.yaw)
  const at = (ahead: number, right: number): [number, number] => {
    const a = way - roost.yaw
    return [v + ahead * Math.sin(a) + right * Math.cos(a), -(u + ahead * Math.cos(a) - right * Math.sin(a))]
  }
  const box = (o: Batch, c: number, ahead: number, right: number, y: number, long: number, tall: number, across: number) => {
    const [x, z] = at(ahead, right)
    o.box(c, x, y, z, across, tall, long, turn)
  }
  const front = -back + deep / 2
  box(g, 0xb4aea1, -back, 0, h / 2, deep, h, wide)
  box(g, 0x5b6064, -back, 0, h + 0.05, deep + 0.3, 0.12, wide + 0.3)
  box(g, 0x8d897e, front + 0.012, 0, 0.12, 0.03, 0.24, wide + 0.02)
  // A steel door in its frame, wired glass lit from the stair behind it.
  box(g, dark, front + 0.02, 0.35, 1.1, 0.05, 2.2, 1.16)
  box(g, 0x55666f, front + 0.045, 0.35, 1.07, 0.05, 2.08, 1.0)
  box(l, warm, front + 0.076, 0.35, 1.55, 0.012, 0.62, 0.34)
  box(g, dark, front + 0.084, 0.35, 1.55, 0.012, 0.64, 0.03)
  box(g, steel, front + 0.09, 0.74, 1.02, 0.05, 0.05, 0.16)
  box(g, 0x5b6064, front + 0.32, 0.35, 2.42, 0.66, 0.06, 1.6)
  box(l, warm, front + 0.34, 0.35, 2.375, 0.34, 0.03, 0.9)
  box(g, yellow, front + 0.02, -0.95, 1.5, 0.02, 0.5, 0.72)
  box(g, dark, front + 0.034, -0.95, 1.5, 0.01, 0.2, 0.5)
  for (let i = 0; i < 6; i++) box(g, 0x6d6a62, -back - 0.1 + i * 0.12, wide / 2 + 0.01, 1.9, 0.07, 0.6, 0.03)
  const [px, pz] = at(front + 1, 0.35)
  pool(glow, warm, px, pz, 3.4, 0.62)
  // The walk to the pad: a worn strip between lines, chevrons pointing the
  // way, and studs that shine after dark.
  const reach = Math.hypot(u, v) - circle - 0.15,
    begin = 0.7,
    mid = (begin + reach) / 2
  box(g, worn, mid, 0, 0.012, reach - begin, 0.024, 1.7)
  for (const s of [-1, 1]) box(g, yellow, mid, s * 0.8, 0.018, reach - begin, 0.028, 0.09)
  for (let d = begin + 1.6; d < reach - 1; d += 2.8)
    for (const s of [-1, 1]) {
      const [x, z] = at(d, s * 0.2)
      g.box(white, x, 0.02, z, 0.13, 0.028, 0.62, turn + s * 0.72)
    }
  for (let d = begin + 0.2; d < reach; d += 2.8)
    for (const s of [-1, 1]) {
      const [x, z] = at(d, s * 1.0)
      g.cyl(dark, x, 0.03, z, 0.075, 0.06, 0, 0, 8)
      l.cyl(cool, x, 0.064, z, 0.05, 0.014, 0, 0, 8)
      pool(glow, cool, x, z, 0.85, 0.42, 8)
    }
}
// The roof itself: pavers on their grid, a low kerb with a metal coping, and
// the building's cooling plant.
function deckwork(g: Batch) {
  const ring = skylineDeck[4][0].map(([x, z]): [number, number] => {
    const [u, v] = inRoost(x, z)
    return [v, -u]
  })
  const lean = roost.yaw - square,
    axes = [
      [Math.sin(-lean), -Math.cos(-lean)],
      [Math.cos(-lean), Math.sin(-lean)],
    ]
  const strip = (c: number, ax: number, az: number, bx: number, bz: number, y: number, w: number, h: number) =>
    g.box(c, (ax + bx) / 2, y, (az + bz) / 2, w, h, Math.hypot(bx - ax, bz - az), Math.atan2(bx - ax, bz - az))
  for (const [i, [dx, dz]] of axes.entries()) {
    const [nx, nz] = axes[1 - i],
      along = ring.map(([x, z]) => x * nx + z * nz)
    for (let k = Math.ceil(Math.min(...along) / 3) * 3; k < Math.max(...along); k += 3) {
      const cuts: number[] = []
      for (let a = ring.length - 1, b = 0; b < ring.length; a = b++) {
        const p = along[a] - k,
          q = along[b] - k
        if (p > 0 === q > 0) continue
        const t = p / (p - q)
        cuts.push((ring[a][0] + (ring[b][0] - ring[a][0]) * t) * dx + (ring[a][1] + (ring[b][1] - ring[a][1]) * t) * dz)
      }
      cuts.sort((a, b) => a - b)
      for (let j = 0; j + 1 < cuts.length; j += 2)
        strip(0x4e565b, nx * k + dx * cuts[j], nz * k + dz * cuts[j], nx * k + dx * cuts[j + 1], nz * k + dz * cuts[j + 1], 0.004, 0.045, 0.012)
    }
  }
  for (let a = ring.length - 1, b = 0; b < ring.length; a = b++) {
    strip(0x9c9c96, ...ring[a], ...ring[b], 0.2, 0.36, 0.4)
    strip(0x59636a, ...ring[a], ...ring[b], 0.42, 0.5, 0.05)
  }
  for (const [i, f] of units.entries()) {
    const [u, v] = inRoost(f.x, f.z),
      turn = lean
    const put = (c: number, a: number, r: number, y: number, l: number, h: number, w: number) =>
      g.box(c, v + a * axes[0][0] + r * axes[1][0], y, -u + a * axes[0][1] + r * axes[1][1], w, h, l, turn)
    put(dark, 0, 0, 0.1, f.l, 0.2, f.w - 0.2)
    put(0xb3b7b3, 0, 0, 0.2 + (f.h - 0.2) / 2, f.l, f.h - 0.2, f.w)
    for (const s of [-1, 1]) for (let j = 0; j < 5; j++) put(0x7c8483, 0, (s * (f.w + 0.012)) / 2, 0.45 + (j * (f.h - 0.7)) / 5, f.l - 0.4, 0.07, 0.012)
    const fans = i < 2 ? 3 : 1
    for (let j = 0; j < fans; j++) {
      const at = (j - (fans - 1) / 2) * 1.65,
        x = v + at * axes[0][0],
        z = -u + at * axes[0][1]
      g.cyl(0x6f7778, x, f.h + 0.13, z, 0.72, 0.26, 0, 0, 16)
      g.cyl(dark, x, f.h + 0.262, z, 0.64, 0.01, 0, 0, 16)
      for (const r of [0, pi / 2]) g.box(steel, x, f.h + 0.275, z, 1.3, 0.016, 0.05, turn + r)
    }
  }
}
// Five hoops of the sock, streaming out along +z from the masthead.
function sock() {
  const g = new Batch()
  for (let i = 0; i < 5; i++) {
    const r0 = 0.27 - i * 0.032,
      z = 0.16 + i * 0.36
    g.add(new T.CylinderGeometry(r0 - 0.032, r0, 0.36, 12, 1, true), i % 2 ? white : orange, 0, -0.03 * i * i, z + 0.18, 1, 1, 1, pi / 2 + 0.05 * i)
  }
  g.add(new T.TorusGeometry(0.27, 0.014, 4, 14), dark, 0, 0, 0.16)
  const o = g.mesh(paint)
  o.name = 'sock'
  return o
}

/** The pools of light come up with the dark, and the sock swings in the air. */
export function lightRoost(o: T.Object3D, dark: number, time: number) {
  wash.opacity = 0.6 * dark
  o.getObjectByName('pools')!.visible = dark > 0.02
  const s = o.getObjectByName('sock')!
  s.rotation.set(0.24 + 0.09 * Math.sin(time * 1.7) + 0.04 * Math.sin(time * 4.3), roost.yaw + 0.8 + 0.22 * Math.sin(time * 0.6), 0, 'YXZ')
}

let model: T.Group | undefined
export function roostModel(): T.Group {
  if (model) return model.clone()
  const g = new Batch(),
    l = new Batch(),
    glow = new Batch(),
    lamps: Lamps = { on: new Batch(), off: new Batch() }
  deckwork(g)
  // The circle: a dark, non-slip coat with rubbed patches where skids come down.
  ring(g, deck, 0, circle, 0.03, 48)
  ring(g, deck, circle, circle + 0.02, 0.03)
  for (const [x, z, r, a] of [[-0.62, 0.2, 0.16, 0.05], [0.62, 0.1, 0.17, -0.04], [-0.7, 0.9, 0.12, 0.3], [0.5, -1.2, 0.13, -0.2]]) g.box(worn, x, 0.034, z, r, 0.004, 2.3, a)
  ring(g, white, 6.12, 6.52, 0.036)
  ring(g, yellow, 3.55, 3.75, 0.036, 40)
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * pi * 2
    g.box(yellow, Math.sin(a) * 4.95, 0.038, -Math.cos(a) * 4.95, 0.22, 0.006, i ? 1.5 : 2.3, -a)
  }
  // An arrow head on the way out.
  for (const s of [-1, 1]) g.box(yellow, s * 0.36, 0.038, -5.62, 0.22, 0.006, 1.1, s * 0.75)
  g.cap(bird.map(([x, y]) => [x * 1.05 + 0.3, -y * 1.05]), 0.04, yellow)
  g.box(deck, 1.28, 0.044, -1.13, 0.13, 0.004, 0.13)
  for (const x of [0.12, 0.62]) g.box(yellow, x, 0.04, 1.0, 0.1, 0.004, 0.72, -0.16)
  // The strip of light round the edge, and a lamp every thirty degrees.
  ring(l, cool, 6.6, 6.68, 0.05, 48)
  for (let i = 0; i < 12; i++) {
    const a = ((i + 0.5) / 12) * pi * 2,
      x = Math.sin(a) * (circle + 0.2),
      z = Math.cos(a) * (circle + 0.2)
    g.cyl(dark, x, 0.05, z, 0.12, 0.1, 0, 0, 10)
    l.oval(i % 3 ? cool : 0x7dff9a, x, 0.11, z, 0.075, 0.05, 0.075)
    pool(glow, i % 3 ? cool : 0x7dff9a, x, z, 1.5, 0.5, 10)
  }
  ring(glow, cool, 4.4, 6.64, 0.065, 40, 0, 0.42)
  ring(glow, cool, 6.64, 8.6, 0.065, 40, 0.42, 0)
  const named = Object.fromEntries(fixtures.map((f) => [f.name, f]))
  cabinet(g, lamps, named.charger)
  cells(g, lamps, named.cells)
  generator(g, lamps, named.generator)
  bench(g, named.bench)
  const m = named.mast
  g.cyl(steel, m.v, m.h / 2, -m.u, 0.045, m.h, 0, 0, 10)
  g.box(dark, m.v, 0.04, -m.u, 0.42, 0.08, 0.42)
  l.oval(0xff4a34, m.v, m.h + 0.05, -m.u, 0.06, 0.08, 0.06)
  pool(glow, 0xff5a40, m.v, -m.u, 1.6, 0.3)
  stairs(g, l, glow)
  model = new T.Group()
  model.name = 'roost'
  const body = g.mesh(paint),
    shine = l.mesh(lit),
    pools = glow.mesh(wash)
  shine.castShadow = pools.castShadow = pools.receiveShadow = false
  pools.renderOrder = 2
  pools.name = 'pools'
  model.add(body, shine, pools)
  for (const [name, b] of Object.entries(lamps)) {
    const o = b.mesh(lit)
    o.name = name
    model.add(o)
  }
  const s = sock()
  s.position.set(m.v, m.h - 0.35, -m.u)
  model.add(s)
  return model.clone()
}
