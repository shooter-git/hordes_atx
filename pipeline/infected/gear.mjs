// What the four forces carry: a body camera, a radio, its microphone and the cord
// between them, where each force is seen to wear them (docs/infected.md). The
// city's officer has them on his vest, the other three on shirt and belt.
//
// All of it is built in code after photographs of the real things and laid on the
// finished bodies, so it needs no new bake and no texture: each material is a part
// of its own, which src/infected.ts gives a colour. A thing that several wear is
// built once, on the first of them, and only moved for the rest. Each hangs wholly
// from the one bone that what is under it hangs from, so it cannot stretch. Only a
// cord that goes from a chest to a belt has two.
//
// Metres. A thing is modelled as it is seen from the front: x to the viewer's
// right (his left), y up, z off the cloth.
import * as T from 'three'
import { MeshBVH } from 'three-mesh-bvh'

// Each thing's materials: every pair is a part of the bodies that wear any of it.
const made = {
  camera: ['shell', 'rubber', 'glass', 'pale', 'pouch'],
  slab: ['case', 'rubber', 'glass', 'screen', 'lamp'],
  microphone: ['case', 'rubber', 'pouch', 'screen', 'alarm'],
  radio: ['case', 'rubber', 'screen', 'alarm'],
  pouch: ['pouch', 'rubber'],
  holder: ['leather', 'rubber', 'case'],
  cord: ['cord', 'wire', 'rubber'],
}
export const materials = Object.entries(made).flatMap(([thing, list]) => list.map((m) => thing + '-' + m))
const HIPS = 0,
  SPINE = 1
// The cord's coil, an open spring: how far apart its turns are, how thick it is
// and how thick the wire that makes it.
const PITCH = 0.0112,
  COIL = 0.008,
  WIRE = 0.0028
/** Turns of the cord to the whole of a texture coordinate (src/actorLight.ts). */
export const TURNS = 128

const V = (x, y, z) => new T.Vector3(x, y, z)
const arc = (n, from, to, f) => Array.from({ length: n + 1 }, (_, i) => f(from + ((to - from) * i) / n))
/** An upright box's outline with its corners cut, anticlockwise from the front. */
const cut = (w, h, c, d = c) => [[w - c, -h], [w, -h + d], [w, h - d], [w - c, h], [c - w, h], [-w, h - d], [-w, d - h], [c - w, -h]]
const round = (n, r, turn = 0) => arc(n - 1, 0, (2 * Math.PI * (n - 1)) / n, (a) => [r * Math.cos(a + turn), r * Math.sin(a + turn)])
/** Pulls an outline in by `d`: near enough for the small bevels here. */
const inset = (o, d) => {
  const w = Math.max(...o.map((p) => Math.abs(p[0]))),
    h = Math.max(...o.map((p) => Math.abs(p[1])))
  return o.map(([x, y]) => [x * (1 - d / w), y * (1 - d / h)])
}

class Shop {
  corners = []
  thing = ''
  // Whose cord it is: they have nothing in common.
  cord = 'cord'
  at = new T.Matrix4()
  constructor(fine) {
    this.fine = fine
  }
  place(m, thing = this.thing) {
    this.at.copy(m)
    this.thing = thing
    return this
  }
  /** Three corners, anticlockwise from outside: [place, wear], or for a cord [place, around, turns]. */
  face(part, ...three) {
    this.corners.push(...three.map(([p, u = 0, v = 0]) => ({ p: p.clone().applyMatrix4(this.at), u, v, part, thing: this.thing })))
  }
  quad(part, a, b, c, d) {
    this.face(part, a, b, c)
    this.face(part, a, c, d)
  }
  /**
   * Skins a stack of outlines, each [outline, z, worn], from the cloth
   * outward, and closes the last. `lay` turns an outline's point into a place.
   */
  stack(part, rings, { closed = true, lay = (x, y, z) => V(x, y, z), cap = part } = {}) {
    const rows = rings.map(([o, z, worn = 0]) => o.map(([x, y]) => [lay(x, y, z), worn]))
    rows.slice(1).forEach((b, i) => {
      const a = rows[i]
      a.forEach((_, j) => {
        const k = (j + 1) % a.length
        this.quad(part, a[j], a[k], b[k], b[j])
      })
    })
    if (!closed) return
    const last = rows.at(-1)
    for (let j = 1; j < last.length - 1; j++) this.face(cap, last[0], last[j], last[j + 1])
  }
  /** The same, standing up: outlines in x and z, stacked along y. */
  tower(part, rings, x, y, z, more = {}) {
    this.stack(part, rings, { ...more, lay: (a, b, c) => V(x + a, y + c, z - b) })
  }
  box(part, x, y, z, w, h, d, worn = 0.5, bevel = 0.0012) {
    const o = [[w, -h], [w, h], [-w, h], [-w, -h]],
      move = (l) => l.map(([a, b]) => [a + x, b + y])
    this.stack(part, [[move(o), z], [move(o), z + d - bevel, worn], [move(inset(o, bevel)), z + d, worn]])
  }
}

// ---- The camera: 9.7 by 6.6 by 3.1 cm, upright, its corners cut ----
function camera(s, m) {
  s.place(m, 'camera')
  const W = 0.033,
    H = 0.0485,
    { fine } = s
  // The dark plate of its mount shows a little past its sides.
  s.stack('rubber', [[cut(0.0395, 0.036, 0.009), -0.004], [cut(0.0395, 0.036, 0.009), 0.0065, 0.2], [cut(0.037, 0.0335, 0.009), 0.0085, 0.2]])
  const body = cut(W, H, 0.0105, 0.0095),
    front = 0.0415
  s.stack('shell', [
    [inset(body, 0.004), 0.008],
    [body, 0.0125, 0.25],
    [body, 0.0335, 0.35],
    [inset(body, 0.0028), 0.0375, 1],
    [inset(body, 0.0062), 0.0384, 0.3],
    [inset(body, 0.0125), front],
  ])
  // The middle of its top edge stands up, with a pale window that catches light.
  s.box('shell', 0, H - 0.001, 0.0135, 0.014, 0.0032, 0.021, 0.8)
  if (fine) s.quad('pale', [V(0.0115, H + 0.00235, 0.031)], [V(0.0115, H + 0.00235, 0.018)], [V(-0.0115, H + 0.00235, 0.018)], [V(-0.0115, H + 0.00235, 0.031)])
  // The lens: a raised ring, and dark glass set a little way in.
  const eye = (r, n) => round(n, r, Math.PI / n).map(([x, y]) => [x, y + 0.0285]),
    n = fine ? 12 : 7
  s.stack('rubber', [[eye(0.0115, n), front - 0.003], [eye(0.0103, n), front + 0.0024, 0.8], [eye(0.0086, n), front + 0.003, 0.8], [eye(0.0072, n), front + 0.0004]], { closed: false })
  s.stack('glass', fine ? [[eye(0.0072, n), front + 0.0004], [eye(0.0045, n), front + 0.0018], [eye(0.0018, n), front + 0.0023]] : [[eye(0.0074, n), front + 0.0004], [eye(0.003, n), front + 0.002]])
  // The big button, in a groove of its own.
  const knob = (r, k) => round(k, r, Math.PI / k).map(([x, y]) => [x, y - 0.0115]),
    k = fine ? 18 : 9
  s.stack('pouch', [[knob(0.0224, k), front - 0.0025], [knob(0.0222, k), front + 0.0005]])
  s.stack('rubber', [
    [knob(0.0206, k), front],
    [knob(0.02, k), front + 0.0027, 0.7],
    [knob(0.0186, k), front + 0.0034, 0.7],
    ...(fine ? [[knob(0.0138, k), front + 0.0027], [knob(0.0128, k), front + 0.0032, 0.2]] : []),
  ], { cap: 'shell' })
  // Its three lamps, dark for weeks: pale strips on the rim.
  for (const turn of [90, 210, 330]) {
    const steps = fine ? 2 : 1,
      at = (d, r) => [V(r * Math.cos((d * Math.PI) / 180), r * Math.sin((d * Math.PI) / 180) - 0.0115, front + 0.0037)]
    for (let i = 0; i < steps; i++) {
      const [a, b] = [turn - 14 + (28 * i) / steps, turn - 14 + (28 * (i + 1)) / steps]
      s.quad('pale', at(a, 0.0168), at(a, 0.0184), at(b, 0.0184), at(b, 0.0168))
    }
  }
  if (!fine) return
  for (const y of [-0.037, 0, 0.037])
    for (const side of [-1, 1]) {
      const x = side * (y ? 0.0258 : 0.0276)
      s.stack('rubber', [[round(6, 0.0024).map(([a, b]) => [a + x, b + y]), 0.0385], [round(6, 0.0021).map(([a, b]) => [a + x, b + y]), 0.0398, 0.9]])
    }
  for (const x of [-0.019, 0.019]) s.stack('glass', [[round(5, 0.0011).map(([a, b]) => [a + x, b + 0.0365]), 0.0405], [round(5, 0.001).map(([a, b]) => [a + x, b + 0.0365]), 0.0412]])
  // Buttons down his right side, a rubber flap and a ribbed grip down his left.
  for (const [y, h] of [[0.0265, 0.006], [0.008, 0.0095], [-0.02, 0.0105]]) s.stack('rubber', [[[[h, 0.0045], [-h, 0.0045], [-h, -0.0045], [h, -0.0045]], 0], [[[h - 0.001, 0.0035], [1e-3 - h, 0.0035], [1e-3 - h, -0.0035], [h - 0.001, -0.0035]], 0.0019, 0.8]], { lay: (a, b, c) => V(-W - c, y + a, 0.023 - b) })
  s.stack('rubber', [[[[0.0145, -0.006], [0.0145, 0.006], [-0.0145, 0.006], [-0.0145, -0.006]], 0], [[[0.0135, -0.005], [0.0135, 0.005], [-0.0135, 0.005], [-0.0135, -0.005]], 0.0013, 0.6]], { lay: (a, b, c) => V(W + c, 0.021 + a, 0.022 + b) })
  for (let i = 0; i < 5; i++) s.quad('rubber', [V(W + 0.0012, -0.004 - i * 0.006, 0.028), 0.6], [V(W + 0.0012, -0.004 - i * 0.006, 0.016), 0.6], [V(W - 0.0002, -0.001 - i * 0.006, 0.016)], [V(W - 0.0002, -0.001 - i * 0.006, 0.028)])
}

// ---- The state's camera: 9.9 by 6.2 by 2.8 cm, a slab with round edges ----
/** An upright outline with round corners, `n` steps to each, anticlockwise. */
const soft = (w, h, r, n) => [[1, -1], [1, 1], [-1, 1], [-1, -1]].flatMap(([a, b], k) => arc(n, ((k - 1) * Math.PI) / 2, (k * Math.PI) / 2, (t) => [a * (w - r) + r * Math.cos(t), b * (h - r) + r * Math.sin(t)]))
function slab(s, m) {
  s.place(m, 'slab')
  const W = 0.0308,
    H = 0.0495,
    { fine } = s,
    n = fine ? 4 : 2,
    front = 0.0352
  // The flat plate it is held by, a centimetre wider on each side.
  const plate = soft(0.0405, 0.0335, 0.005, fine ? 2 : 1)
  s.stack('rubber', [[plate, -0.004], [plate, 0.0052, 0.3], [inset(plate, 0.0016), 0.0068, 0.3]])
  const body = soft(W, H, 0.0085, n)
  s.stack('case', [
    [inset(body, 0.0035), 0.0062],
    [body, 0.0098, 0.3],
    [body, 0.0262, 0.35],
    [inset(body, 0.0016), 0.0306, 0.8],
    [inset(body, 0.0048), 0.0341, 0.8],
    [inset(body, 0.0085), front, 0.15],
  ])
  // A thin bar of a lamp along the top of its face, long dark.
  s.box('lamp', 0, 0.0412, front - 0.0012, 0.0125, 0.0013, 0.0019, 0.2, 0.0006)
  // The lens in a wide shallow ring.
  const eye = (r, k) => round(k, r, Math.PI / k).map(([x, y]) => [x, y + 0.0262]),
    k = fine ? 14 : 8
  s.stack('rubber', [[eye(0.0128, k), front - 0.0015], [eye(0.0119, k), front + 0.0018, 0.8], [eye(0.0098, k), front + 0.0022, 0.6], [eye(0.0072, k), front + 0.0002]], { closed: false })
  s.stack('glass', fine ? [[eye(0.0074, k), front + 0.0002], [eye(0.0047, k), front + 0.0014], [eye(0.0018, k), front + 0.0018]] : [[eye(0.0074, k), front + 0.0002], [eye(0.0028, k), front + 0.0016]])
  // The one big button, upright, rough to the thumb: it stands in a frame.
  const key = (w, h, r) => soft(w, h, r, fine ? 3 : 1).map(([x, y]) => [x, y - 0.0188])
  s.stack('case', [[key(0.0178, 0.0208, 0.0062), front - 0.0008], [key(0.0172, 0.0202, 0.006), front + 0.0011, 0.7], [key(0.0156, 0.0186, 0.0055), front + 0.0011, 0.4], [key(0.0152, 0.0182, 0.0052), front - 0.0006]], { closed: false })
  s.stack('rubber', [[key(0.015, 0.018, 0.005), front - 0.0008], [key(0.0147, 0.0177, 0.005), front + 0.0016, 0.6], [key(0.0136, 0.0166, 0.0045), front + 0.0023, 0.25]])
  if (!fine) return
  for (let i = 0; i < 8; i++) {
    const y = -0.0188 + (i - 3.5) * 0.0038,
      w = i % 7 ? 0.0118 : 0.0098,
      z = front + 0.0022
    s.quad('rubber', [V(-w, y - 0.0013, z)], [V(w, y - 0.0013, z)], [V(w, y, z + 0.0009), 0.8], [V(-w, y, z + 0.0009), 0.8])
    s.quad('rubber', [V(-w, y, z + 0.0009), 0.8], [V(w, y, z + 0.0009), 0.8], [V(w, y + 0.0013, z)], [V(-w, y + 0.0013, z)])
  }
  // Two small ears either side of the lens, ribs down both sides, and a display on top.
  for (const x of [-0.0205, 0.0205]) s.stack('glass', [[round(5, 0.0013).map(([a, b]) => [a + x, b + 0.0262]), front - 0.0004], [round(5, 0.0012).map(([a, b]) => [a + x, b + 0.0262]), front + 0.0002]])
  for (const side of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const y = 0.017 - i * 0.0052,
        at = (d, z, x) => V(side * (W + x), y + d, z),
        rib = [[at(-0.0016, 0.0118, -0.0003)], [at(-0.0016, 0.0242, -0.0003)], [at(0, 0.0236, 0.0011), 0.8], [at(0, 0.0124, 0.0011), 0.8], [at(0.0016, 0.0242, -0.0003)], [at(0.0016, 0.0118, -0.0003)]],
        turned = (a, b, c, d) => (side > 0 ? s.quad('rubber', b, a, d, c) : s.quad('rubber', a, b, c, d))
      turned(rib[0], rib[1], rib[2], rib[3])
      turned(rib[3], rib[2], rib[4], rib[5])
    }
  s.quad('screen', [V(0.0115, H + 0.0003, 0.0238)], [V(0.0115, H + 0.0003, 0.0132)], [V(-0.0115, H + 0.0003, 0.0132)], [V(-0.0115, H + 0.0003, 0.0238)])
}

// ---- The microphone: 10.6 by 6.8 by 3.1 cm, worn with its cord end up ----
const MIC = 0.053
function microphone(s, m) {
  s.place(m, 'microphone')
  const { fine } = s
  // Square where the display is, round and narrower where the cord comes out.
  const half = [[0.03, -MIC], [0.034, -MIC + 0.005], [0.034, 0.008], [0.0325, 0.022], [0.028, 0.035], [0.0205, 0.0455], [0.0105, 0.0525]],
    side = fine ? half : half.filter((_, i) => i !== 3 && i !== 5),
    o = [...side, ...side.map(([x, y]) => [-x, y]).reverse()],
    front = 0.0285
  s.stack('case', [
    [inset(o, 0.004), 0.001],
    [o, 0.006, 0.3],
    [o, 0.021, 0.4],
    [inset(o, 0.003), 0.0262, 1],
    [inset(o, 0.0065), front, 0.15],
  ])
  // The clip on its back, which has hold of the vest's edge.
  const plate = cut(0.0145, 0.034, 0.004).map(([x, y]) => [x - 0.006, y])
  s.stack('rubber', [[inset(plate, 0.001), -0.0185], [plate, -0.0165, 0.5], [plate, -0.0115, 0.5], [inset(plate, 0.001), -0.01]])
  s.box('rubber', -0.006, 0.026, -0.012, 0.0105, 0.008, 0.0145, 0.2)
  // The grille: round-backed bars over a dark hollow, shorter toward the round
  // end. Their sides are gentle enough to be shaded as one, or they glitter.
  const bars = fine ? 7 : 4,
    wide = (y) => (y < 0.018 ? 0.0245 : 0.0245 - 0.0105 * ((y - 0.018) / 0.022) ** 1.5)
  const low = -0.004,
    high = 0.0405
  s.quad('pouch', [V(wide(low), low, front + 0.0002)], [V(wide(high), high, front + 0.0002)], [V(-wide(high), high, front + 0.0002)], [V(-wide(low), low, front + 0.0002)])
  for (let i = 0; i < bars; i++) {
    const step = (high - low) / bars,
      y = low + step * (i + 0.5),
      t = step * 0.16,
      w = wide(y) + 0.001,
      z = front + 0.0013
    if (!fine) {
      s.quad('case', [V(-w, y - 0.0032, z), 0.4], [V(w, y - 0.0032, z), 0.4], [V(w, y + 0.0032, z), 0.4], [V(-w, y + 0.0032, z), 0.4])
      continue
    }
    s.quad('case', [V(-w, y - t, z), 0.75], [V(w, y - t, z), 0.75], [V(w, y + t, z), 0.75], [V(-w, y + t, z), 0.75])
    s.quad('case', [V(-w, y - t - 0.0017, front)], [V(w, y - t - 0.0017, front)], [V(w, y - t, z), 0.75], [V(-w, y - t, z), 0.75])
    s.quad('case', [V(-w, y + t, z), 0.75], [V(w, y + t, z), 0.75], [V(w, y + t + 0.0017, front)], [V(-w, y + t + 0.0017, front)])
  }
  // The little display in its frame, and a plain round boss where a maker's mark goes.
  const pane = (w, h, x = 0) => [[w + x, -0.0285 - h], [w + x, -0.0285 + h], [x - w, -0.0285 + h], [x - w, -0.0285 - h]]
  s.stack('rubber', [[pane(0.0185, 0.0098), front - 0.001], [pane(0.0178, 0.0092), front + 0.0012, 0.7], [pane(0.0148, 0.0066), front + 0.0012, 0.4], [pane(0.0142, 0.006), front + 0.0004]], { cap: 'screen' })
  if (fine) s.stack('rubber', [[round(10, 0.0036).map(([x, y]) => [x + 0.0125, y - 0.0135]), front], [round(10, 0.0032).map(([x, y]) => [x + 0.0125, y - 0.0135]), front + 0.0008, 0.8]])
  // On the square end the orange emergency button and a ribbed knob, on one side the bar to talk.
  const foot = (x, z) => ({ lay: (a, b, c) => V(x + a, -MIC - c, z + b) }),
    n = fine ? 10 : 6
  s.stack('alarm', [[round(n, 0.0052), -0.001], [round(n, 0.005), 0.0034, 0.3], [round(n, 0.0036), 0.0046, 0.3]], foot(0.0125, 0.0155))
  s.stack('rubber', [[round(n, 0.0068), -0.001], [round(n, 0.0062), 0.0072, 0.9], [round(n, 0.005), 0.0082, 0.6]], foot(-0.013, 0.0145))
  s.stack('rubber', [[[[0.021, 0.0058], [-0.021, 0.0058], [-0.021, -0.0058], [0.021, -0.0058]], 0], [[[0.0195, 0.0045], [-0.0195, 0.0045], [-0.0195, -0.0045], [0.0195, -0.0045]], 0.0028, 0.8]], { lay: (a, b, c) => V(-0.034 - c, a - 0.016, 0.0145 - b) })
}

// ---- The radio, 7.6 by 4 cm at its head, upright in an open pouch ----
const block = (w, d, c = 0.007) => cut(w, d, c),
  deep = 0.0215, // from what it hangs on to its middle
  top = 0.052 // of its case, above the pouch's middle
/** The city's: thick cloth, its rim turned over, bulging where the case fills it. */
function pouch(s, m) {
  s.place(m, 'pouch')
  s.tower('pouch', [
    [block(0.03, 0.0165), -0.0515],
    [block(0.0365, 0.0205), -0.0475, 0.5],
    [block(0.0385, 0.0225), -0.02, 0.2],
    [block(0.0375, 0.0218), -0.003, 0.2],
    [block(0.0395, 0.0236), -0.002, 0.5],
    [block(0.0395, 0.0236), 0.0055, 0.8],
    [block(0.0365, 0.0206), 0.0068, 0.6],
    [block(0.0345, 0.0186), 0.003],
  ], 0, 0, deep, { closed: false })
  // Its floor, seen when he lies on his back.
  s.quad('pouch', [V(-0.03, -0.0515, deep - 0.0165)], [V(0.03, -0.0515, deep - 0.0165)], [V(0.03, -0.0515, deep + 0.0165)], [V(-0.03, -0.0515, deep + 0.0165)])
  if (!s.fine) return
  // A strap over the front, and its stitched tab.
  s.box('pouch', 0.0, -0.026, deep + 0.0215, 0.0115, 0.0255, 0.0026, 0.7)
  s.box('rubber', 0.0, -0.006, deep + 0.0235, 0.0085, 0.0055, 0.0034, 0.8)
  for (const x of [-0.0215, 0.0215]) for (const y of [-0.036, -0.022]) s.box('pouch', x, y, deep + 0.0205, 0.0085, 0.0042, 0.003, 0.5)
}
function radio(s, m) {
  s.place(m, 'radio')
  const { fine } = s
  // The case widens to its head.
  s.tower('case', [
    [block(0.0325, 0.0168, 0.005), -0.004],
    [block(0.0335, 0.0172, 0.005), top - 0.03, 0.4],
    [block(0.0375, 0.0195, 0.006), top - 0.022, 0.7],
    [block(0.038, 0.02, 0.006), top - 0.004, 0.6],
    [block(0.0358, 0.0178, 0.006), top, 1],
  ], 0, 0, deep)
  if (fine) {
    // Bars over its speaker, and a small display on its top.
    for (let i = 0; i < 4; i++) {
      const y = top - 0.0082 - i * 0.0042,
        [z, l] = [deep + 0.0193, 0.02]
      s.quad('case', [V(-l, y - 0.0018, z)], [V(l, y - 0.0018, z)], [V(l, y - 0.0006, z + 0.001), 0.7], [V(-l, y - 0.0006, z + 0.001), 0.7])
      s.quad('case', [V(-l, y - 0.0006, z + 0.001), 0.7], [V(l, y - 0.0006, z + 0.001), 0.7], [V(l, y + 0.0006, z + 0.001), 0.7], [V(-l, y + 0.0006, z + 0.001), 0.7])
      s.quad('case', [V(-l, y + 0.0006, z + 0.001), 0.7], [V(l, y + 0.0006, z + 0.001), 0.7], [V(l, y + 0.0018, z)], [V(-l, y + 0.0018, z)])
    }
    const y = top + 0.0006
    s.quad('screen', [V(0.007, y, deep + 0.0135)], [V(0.007, y, deep + 0.0035)], [V(-0.013, y, deep + 0.0035)], [V(-0.013, y, deep + 0.0135)])
  }
  // Two knobs, the orange button, and the whip, bent by weeks of walking into things.
  const n = fine ? 10 : 6
  s.tower('rubber', [[round(n, 0.0088), top - 0.001], [round(n, 0.0084), top + 0.0105, 0.9], [round(n, 0.0064), top + 0.0122, 0.7]], 0.0235, 0, deep - 0.004)
  s.tower('rubber', [[round(n, 0.007), top - 0.001], [round(n, 0.0066), top + 0.0085, 0.9], [round(n, 0.0052), top + 0.0098, 0.7]], 0.004, 0, deep - 0.006)
  s.tower('alarm', [[round(n, 0.0045), top - 0.001], [round(n, 0.0042), top + 0.0034, 0.3]], 0.014, 0, deep + 0.0085)
  const sides = fine ? 7 : 5,
    whip = [[0.0076, -0.001], [0.0072, 0.013], [0.0048, 0.016], [0.0042, 0.05], [0.0038, 0.09], [0.0035, 0.122], [0.0042, 0.1235], [0.0036, 0.132]]
  s.stack('rubber', (fine ? whip : [whip[0], whip[1], whip[3], whip[5], whip[7]]).map(([r, y]) => [round(sides, r), y, 0.35]), {
    lay: (a, b, c) => V(-0.0225 + a + 0.9 * Math.max(0, c) ** 2, top + c, deep - 0.003 - b + 0.35 * Math.max(0, c - 0.02) ** 2),
  })
  // Where the cord is screwed on: the back corner on his arm's side.
  s.box('rubber', 0.0365, top - 0.0165, deep - 0.0125, 0.0035, 0.011, 0.013, 0.7)
}

/** The others': stiff black leather on the belt, its front cut lower than its back. */
function holder(s, m) {
  s.place(m, 'holder')
  // How much lower the rim is, from the back of an outline to its front.
  const rim = (y) => -0.0045 - 0.0135 * T.MathUtils.smoothstep(-y, -0.012, 0.018)
  const o = (w, d) => (s.fine ? soft(w, d, 0.0085, 3) : cut(w, d, 0.007))
  s.stack('leather', [
    [o(0.03, 0.0165), -0.0635],
    [o(0.0355, 0.0208), -0.0595, 0.7],
    [o(0.037, 0.0218), -0.03, 0.15],
    [o(0.0372, 0.0219), 0.0045, 0.3],
    [o(0.0382, 0.0229), 0.0058, 0.5],
    [o(0.0382, 0.0229), 0.012, 0.9],
    [o(0.0362, 0.0209), 0.0132, 0.7],
    [o(0.0345, 0.0192), 0.009],
    [o(0.0326, 0.0168), 0.005],
  ], { closed: false, lay: (x, y, z) => V(x, z > 0 ? z + rim(y) : z, deep - y) })
  // The radio goes on down in it.
  s.tower('case', [[block(0.0325, 0.0168, 0.005), -0.032], [block(0.0325, 0.0168, 0.005), -0.0035]], 0, 0, deep, { closed: false })
  s.quad('leather', [V(-0.03, -0.0635, deep - 0.0165)], [V(0.03, -0.0635, deep - 0.0165)], [V(0.03, -0.0635, deep + 0.0165)], [V(-0.03, -0.0635, deep + 0.0165)])
  // The long bar to talk, on the side toward his front.
  if (s.fine) s.stack('rubber', [[[[0.0135, -0.0052], [0.0135, 0.0052], [-0.0135, 0.0052], [-0.0135, -0.0052]], 0], [[[0.012, -0.004], [0.012, 0.004], [-0.012, 0.004], [-0.012, -0.004]], 0.0026, 0.8]], { lay: (a, b, c) => V(-0.0368 - c, 0.0215 + a, deep - b) })
}

// ---- The cord ----
/** A straight ribbed sleeve from a to b, where the coil starts: `plain` behind a hip. */
function sleeve(s, a, b, plain = !s.fine) {
  s.place(new T.Matrix4(), s.cord)
  const along = b.clone().sub(a),
    long = along.length(),
    q = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), along.divideScalar(long)),
    n = plain ? 5 : 8,
    ribs = plain ? 1 : 4
  const rings = [[round(n, 0.0066), 0]]
  for (let i = 0; i < ribs; i++) {
    const r = 0.0064 - (0.0022 * i) / ribs
    rings.push([round(n, r), (long * (i + 0.1)) / ribs, 0.5], [round(n, r), (long * (i + 0.65)) / ribs, 0.5])
    if (!plain) rings.push([round(n, r - 0.0012), (long * (i + 0.72)) / ribs], [round(n, r - 0.0012), (long * (i + 0.98)) / ribs])
  }
  rings.push([round(n, 0.0046), long])
  s.stack('rubber', rings, { lay: (x, y, z) => V(x, y, z).applyQuaternion(q).add(a) })
}
/** A curve's own length from `a` to `b`, as a curve. */
class Stretch extends T.Curve {
  constructor(whole, a, b) {
    super()
    Object.assign(this, { whole, a, b })
  }
  getPoint(t, to) {
    return this.whole.getPointAt(this.a + (this.b - this.a) * t, to)
  }
}
/**
 * The wire itself, along a curve: smooth where `out` is 0, and else in turns
 * that far out from the middle. One tube throughout, so nothing in it can part.
 */
function wire(s, curve, { sides, step, out = () => 0, phase = 0 }) {
  s.place(new T.Matrix4(), s.cord)
  const long = curve.getLength(),
    n = Math.max(2, Math.ceil(long / step)),
    samples = Math.max(8, Math.ceil(long / 0.002)),
    frames = curve.computeFrenetFrames(samples)
  const list = arc(n, 0, 1, (u) => {
    const k = Math.min(samples - 1, Math.floor(u * samples)),
      side = (v) => v[k].clone().lerp(v[k + 1], u * samples - k),
      a = phase + (2 * Math.PI * u * long) / PITCH,
      far = out(u * long),
      o = side(frames.normals).multiplyScalar(Math.cos(far ? a : 0)).addScaledVector(side(frames.binormals), Math.sin(far ? a : 0))
    return { p: curve.getPointAt(u).addScaledVector(o, far), o }
  })
  const rows = list.map(({ p, o }, i) => {
    const along = list[Math.min(n, i + 1)].p.clone().sub(list[Math.max(0, i - 1)].p).normalize(),
      x = o.clone().addScaledVector(along, -o.dot(along)).normalize(),
      y = along.clone().cross(x)
    // Of three sides one looks outward, for a blunt edge to every turn.
    return round(sides, WIRE, Math.PI / sides).map(([a, b]) => [p.clone().addScaledVector(x, a).addScaledVector(y, b)])
  })
  rows.slice(1).forEach((b, i) => b.forEach((_, j) => s.quad('wire', rows[i][j], rows[i][(j + 1) % sides], b[(j + 1) % sides], b[j])))
}
/** A spring of that wire, its first and last turn drawn in to the middle, where the cord goes on or ends. */
function spring(s, curve) {
  const long = curve.getLength(),
    ease = 1.4 * PITCH,
    far = COIL - WIRE / 2
  // Not a whole number of steps to a turn, or its corners would line up.
  wire(s, curve, { sides: 3, step: PITCH / 7.3, out: (x) => far * T.MathUtils.smoothstep(Math.min(x, long - x), 0, ease) })
}
/**
 * The coil as one closed tube, its turns drawn by the shader: on phones, and
 * where nobody looks closely. Each ring is sheared so that it climbs a whole turn
 * on its way round. `plain`: how many turns there are from ring to ring, by
 * default as many as its bends allow. Its ends close round the wire. A spring is
 * half air, so what stands in for it is slimmer.
 */
function coil(s, curve, plain) {
  s.place(new T.Matrix4(), s.cord)
  curve.arcLengthDivisions = 600
  const turns = Math.floor(curve.getLength() / PITCH),
    sides = s.fine || plain ? 5 : 4
  const samples = 400,
    frames = curve.computeFrenetFrames(samples)
  const at = (turn, a, r) => {
    const u = T.MathUtils.clamp(turn / turns, 0, 1),
      k = Math.min(samples - 1, Math.floor(u * samples)),
      f = u * samples - k,
      n = frames.normals[k].clone().lerp(frames.normals[k + 1], f),
      b = frames.binormals[k].clone().lerp(frames.binormals[k + 1], f)
    return curve.getPointAt(u).addScaledVector(n, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a))
  }
  const tangent = (turn) => frames.tangents[Math.min(samples, Math.round((turn / turns) * samples))]
  const straight = (t) => (tangent(t).angleTo(tangent(t + 3)) < 0.35 ? 3 : tangent(t).angleTo(tangent(t + 2)) < 0.45 ? 2 : 1)
  const rows = [0]
  for (let t = 0.5; t < turns - 1; t += plain ?? straight(t)) rows.push(t)
  rows.push(turns - 1)
  const rings = rows.map((t, i) =>
    Array.from({ length: sides + 1 }, (_, j) => {
      const turn = t + j / sides
      return [at(turn, (2 * Math.PI * j) / sides, i && i < rows.length - 1 ? 0.0066 : 0.002), j / sides, turn / TURNS]
    })
  )
  rings.slice(1).forEach((b, i) => {
    for (let j = 0; j < sides; j++) s.quad('cord', rings[i][j], rings[i][j + 1], b[j + 1], b[j])
  })
}
/**
 * A whole cord: smooth to `wound` of the way, then in turns. `hidden` are the
 * stretches, from and to, where even up close nobody sees more than a dark line.
 * Neighbours go two turns into each other.
 */
function cord(s, path, wound, hidden = []) {
  const long = path.getLength(),
    lap = (2 * PITCH) / long,
    part = (a, b) => new Stretch(path, Math.max(0, a), Math.min(1, b))
  if (wound) wire(s, part(0, wound + lap), { sides: s.fine ? 6 : 3, step: s.fine ? 0.011 : 0.036 })
  if (!s.fine) return coil(s, part(wound, 1))
  let from = wound
  for (const [a, b] of [...hidden, [1, 1]]) {
    if (a > from) spring(s, part(from, a === 1 ? 1 : a + lap))
    if (b > a) coil(s, part(a, b === 1 ? 1 : b + lap), 2)
    from = b
  }
}

// ---- On the body ----
/** Where a thing lies: facing `out`, turned by `lean` about that, his skeleton's axes. */
function facing(origin, out, lean) {
  const z = out.clone().normalize(),
    x = V(0, 1, 0).cross(z).normalize(),
    y = z.clone().cross(x),
    m = new T.Matrix4().makeBasis(x, y, z)
  return m.multiply(new T.Matrix4().makeRotationZ(lean)).setPosition(origin)
}
function surface(body, wanted, keep = () => true) {
  const list = []
  for (let i = 0; i < body.idx.length; i += 3) {
    const v = [body.idx[i], body.idx[i + 1], body.idx[i + 2]]
    if (wanted.includes(body.parts[body.part[v[0]]]) && v.every((k) => keep(body.pos[k * 3], body.pos[k * 3 + 1], body.pos[k * 3 + 2]))) list.push(...v)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(body.pos, 3))
  g.setIndex(list)
  return new MeshBVH(g)
}
/** Slides a placed thing along its own depth until its back clears what is under `spots` by `gap`. */
function settle(m, spots, bvhs, gap) {
  const out = V(0, 0, 1).transformDirection(m),
    ray = new T.Ray()
  let high = -Infinity
  for (const [x, y] of spots) {
    const p = V(x, y, 0).applyMatrix4(m)
    ray.set(p.clone().addScaledVector(out, 0.25), out.clone().negate())
    for (const b of bvhs) {
      const h = b.raycastFirst(ray, T.DoubleSide)
      if (h && h.distance < 0.4) high = Math.max(high, 0.25 - h.distance)
    }
  }
  const o = new T.Vector3().setFromMatrixPosition(m).addScaledVector(out, high + gap)
  return m.setPosition(o)
}
/**
 * Lays a path on what is under it: each point keeps its way along the body and
 * is let down until it touches, or hangs a little slack between two that do.
 */
function lay(points, bvhs, r, away = (p) => p.clone().sub(V(-0.05, Math.min(p.y, 1.36), 0.02)).normalize(), sag = 0) {
  const list = points.map((p) => p.clone()),
    ray = new T.Ray()
  const out = list.map(away)
  // The height of the cloth over each, a little to all sides of it too.
  const floor = list.map((p, i) => {
    let high = -1
    const o = out[i],
      a = V(0, 0, 1).cross(o).normalize(),
      b = o.clone().cross(a)
    for (const [u, v] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ray.set(p.clone().addScaledVector(o, 0.1).addScaledVector(a, u * 0.004).addScaledVector(b, v * 0.004), o.clone().negate())
      for (const m of bvhs) high = Math.max(high, 0.1 - (m.raycastFirst(ray, T.DoubleSide)?.distance ?? 9))
    }
    return high + r
  })
  // It is too stiff to bend sharply over the highest of them.
  const stiff = floor.map((_, i) => Math.max(...floor.map((f, j) => { const d = list[i].distanceTo(list[j]); return d < 0.025 ? f - 0.025 + Math.sqrt(0.025 ** 2 - d * d) : -1 })))
  const up = stiff.map((f, i) => (sag && (i === 0 || i === list.length - 1) ? Math.max(0, f) : 0))
  for (let k = 0; k < 600; k++)
    for (let i = 1; i < list.length - 1; i++) {
      const mid = list[i - 1].clone().add(list[i + 1]).multiplyScalar(0.5)
      const to = Math.max(stiff[i], up[i] + mid.sub(list[i]).dot(out[i]) - sag - 0.003 * Math.max(0, out[i].y))
      list[i].addScaledVector(out[i], to - up[i])
      up[i] = to
    }
  return list
}
const grid = (w, h, n = 5) => Array.from({ length: n * n }, (_, i) => [w * (((i % n) / (n - 1)) * 2 - 1), h * ((Math.floor(i / n) / (n - 1)) * 2 - 1)])

/** Welds the corners, rounding only what is gently bent, and says how much sky each sees. What it makes is told apart by thing. */
function finish(shop, bvhs) {
  const { corners } = shop,
    key = (p) => p.toArray().map((x) => Math.round(x * 2e5)).join(),
    faces = [],
    near = new Map()
  for (let i = 0; i < corners.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => corners[i + k].p),
      n = b.clone().sub(a).cross(c.clone().sub(a)),
      area = n.length()
    if (area < 1e-10) continue
    faces.push({ i, n: n.divideScalar(area), area })
    for (const p of [a, b, c]) {
      const k = key(p)
      if (!near.has(k)) near.set(k, [])
      near.get(k).push(faces.at(-1))
    }
  }
  const crease = Math.cos((40 * Math.PI) / 180)
  const seen = new Map(),
    things = {}
  // The stuff itself hides the sky too.
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(faces.flatMap(({ i }) => [0, 1, 2].flatMap((k) => corners[i + k].p.toArray())), 3))
  g.setIndex(faces.flatMap((_, k) => [k * 3, k * 3 + 1, k * 3 + 2]))
  const all = [...bvhs, new MeshBVH(g)],
    ray = new T.Ray()
  const open = (p, n) => {
    const side = Math.abs(n.y) < 0.9 ? V(0, 1, 0) : V(1, 0, 0),
      t = side.clone().cross(n).normalize(),
      b = n.clone().cross(t)
    let free = 0
    for (let k = 0; k < 64; k++) {
      const u = (k + 0.5) / 64,
        a = k * 2.399963,
        r = Math.sqrt(u),
        d = n.clone().multiplyScalar(Math.sqrt(1 - u)).addScaledVector(t, r * Math.cos(a)).addScaledVector(b, r * Math.sin(a))
      ray.set(p.clone().addScaledVector(n, 0.0009), d)
      const hit = Math.min(...all.map((v) => v.raycastFirst(ray, T.DoubleSide)?.distance ?? 1))
      free += T.MathUtils.smoothstep(hit, 0, 0.07)
    }
    return free / 64
  }
  for (const f of faces)
    for (let k = 0; k < 3; k++) {
      const c = corners[f.i + k],
        n = new T.Vector3()
      for (const o of near.get(key(c.p))) if (o.n.dot(f.n) > (c.part === 'cord' || c.part === 'wire' ? -1 : crease)) n.addScaledVector(o.n, o.area)
      n.normalize()
      const id = [key(c.p), n.toArray().map((x) => Math.round(x * 90)).join(), c.thing, c.part, c.u.toFixed(4), c.v.toFixed(5)].join('|'),
        out = (things[c.thing] ??= { pos: [], nor: [], uv: [], part: [], idx: [] })
      let at = seen.get(id)
      if (at === undefined) {
        at = out.pos.length / 3
        seen.set(id, at)
        out.pos.push(...c.p.toArray())
        out.nor.push(...n.toArray())
        // A cord's are round it and along it. The rest say how worn an edge is, and how open.
        out.uv.push(c.u, c.part === 'cord' ? c.v : open(c.p, n))
        out.part.push(materials.indexOf(c.thing.replace(/-.*/, '') + '-' + c.part))
      }
      out.idx.push(at)
    }
  return things
}

/** How a body's own number turns a thing about where it hangs: the point and the angle it starts from, the axis and how far. */
const turning = (at, axis, from, to) => [...at.toArray(), from, ...axis.toArray(), to - from]
const place = (m, x, y, z) => V(x, y, z).applyMatrix4(m)
const lead = (a, b, d) => b.clone().add(b.clone().sub(a).normalize().multiplyScalar(d))
const smooth = (l) => new T.CatmullRomCurve3(l, false, 'centripetal')
// On the radio's side toward his back, where its cord is screwed on.
const PLUG = [0.0385, 0.0355, 0.0125],
  TAIL = [0.0505, 0.0405, 0.003]

/** The city's: all of it on his vest. */
function city(body, s) {
  const vest = surface(body, ['armour']),
    // Not the sleeves, which come and go with the arms.
    shirt = surface(body, ['top', 'collar', 'skin', 'head'], (x, y) => Math.abs(x) < 0.17 && y > 1 && y < 1.56)
  const lens = settle(facing(V(-0.019, 1.211, -0.1), V(0, 0, -1), 0), grid(0.036, 0.034), [vest], 0.0008)
  camera(s, lens)
  // Half on the vest's edge, which its clip has hold of, and half on the slope of
  // the shoulder, its top tipped away from his neck: his jaw comes down there.
  const mic = settle(facing(V(-0.118, 1.4, -0.08), V(-0.5, 0.66, -1), -0.28), grid(0.03, 0.045), [vest, shirt], 0.004)
  microphone(s, mic)
  const set = settle(facing(V(-0.12, 1.0905, -0.1), V(-0.52, 0, -1), 0), [[-0.03, -0.03], [-0.03, 0.01], [0, -0.03], [0, 0.01], [0.02, -0.03], [0.02, 0.01]], [vest], 0.0005)
  pouch(s, set)
  radio(s, set)

  // From the microphone in one small loop onto the shirt, over the point of the
  // shoulder where no jaw reaches it, down the vest's edge behind the arm, round
  // under it, and forward to the radio.
  const end = place(mic, 0, MIC - 0.002, 0.013),
    neck = place(mic, -0.001, MIC + 0.024, 0.0105),
    plug = place(set, ...PLUG),
    tail = place(set, ...TAIL)
  sleeve(s, end, neck)
  sleeve(s, plug, tail)
  const over = smooth([
    V(-0.148, 1.485, -0.012),
    V(-0.157, 1.482, 0.014),
    V(-0.16, 1.472, 0.04),
    V(-0.156, 1.44, 0.068),
    V(-0.146, 1.4, 0.092),
    V(-0.135, 1.36, 0.112),
    V(-0.131, 1.325, 0.12),
    V(-0.137, 1.285, 0.116),
    V(-0.151, 1.24, 0.098),
    V(-0.158, 1.205, 0.06),
    V(-0.158, 1.184, 0.01),
    V(-0.16, 1.176, -0.04),
  ])
  const path = smooth([end.clone().lerp(neck, 0.7), neck, lead(end, neck, 0.0085), ...lay(over.getSpacedPoints(44), [vest, shirt], COIL), lead(plug, tail, 0.014), tail, plug.clone().lerp(tail, 0.6)])
  path.arcLengthDivisions = 1200
  cord(s, path, 0, [[0.6, 0.82]])
  return {
    under: [vest, shirt],
    path,
    wears: [
      // These two turn as he is seen from the front.
      { thing: 'camera', at: lens, bone: SPINE, turn: turning(V(-0.019, 1.211, 0), V(0, 0, 1), -0.22, 0.22) },
      { thing: 'microphone', at: mic, bone: SPINE, turn: turning(V(-0.094, 1.484, 0), V(0, 0, 1), 0.02, -0.07) },
      { thing: 'pouch', at: set, bone: SPINE },
      { thing: 'radio', at: set, bone: SPINE },
      { thing: 'cord', bone: SPINE },
    ],
  }
}

// ---- On a shirt and a belt ----
/** What is under it all: everything but the arms, as they come and go. */
function trunk(body) {
  const arms = [3, 4, 7, 8, 14, 15, 16, 17],
    list = []
  const held = (k) => [0, 1, 2, 3].reduce((sum, a) => sum + (arms.includes(body.joint[k * 4 + a]) ? body.weight[k * 4 + a] : 0), 0)
  for (let i = 0; i < body.idx.length; i += 3) {
    const v = [body.idx[i], body.idx[i + 1], body.idx[i + 2]]
    if (v.every((k) => held(k) < 90 && body.pos[k * 3 + 1] > 0.7 && body.pos[k * 3 + 1] < 1.56)) list.push(...v)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(body.pos, 3))
  g.setIndex(list)
  return new MeshBVH(g)
}
/**
 * Lays a thing on cloth: near `spot`, looking about `out`, its own up toward
 * `up`. The cloth under its `spots` says how it leans.
 */
function rest(under, spot, out, up, spots, gap) {
  const z = out.clone().normalize(),
    m = new T.Matrix4(),
    ray = new T.Ray()
  for (let k = 0; k < 4; k++) {
    const y = up.clone().addScaledVector(z, -up.dot(z)).normalize(),
      x = y.clone().cross(z)
    m.makeBasis(x, y, z).setPosition(spot)
    if (k === 3) break
    const seen = []
    for (const [u, v] of spots) {
      ray.set(place(m, u, v, 0.12), z.clone().negate())
      const h = under.raycastFirst(ray, T.DoubleSide)
      if (h && h.distance < 0.24) seen.push([u, v, 0.12 - h.distance])
    }
    // The plane that lies nearest to them all.
    const mean = [0, 1, 2].map((a) => seen.reduce((sum, p) => sum + p[a], 0) / seen.length)
    let uu = 0, uv = 0, vv = 0, uh = 0, vh = 0
    for (const p of seen) {
      const [a, b, h] = p.map((t, i) => t - mean[i])
      uu += a * a; uv += a * b; vv += b * b; uh += a * h; vh += b * h
    }
    const det = uu * vv - uv * uv
    z.addScaledVector(x, -(uh * vv - vh * uv) / det).addScaledVector(y, -(vh * uu - uh * uv) / det).normalize()
  }
  return settle(m, spots, [under], gap)
}
// The belt all three wear, as pipeline/infected/dress.py has it: where its ring
// is at an angle from the front to his left. Its top edge is at 0.969.
const ring = (degrees, y, out = 0) => {
  const a = (degrees * Math.PI) / 180
  return V(-(0.176 + out) * Math.sin(a), y, 0.006 - (0.134 + out) * Math.cos(a))
}
const square = (degrees) => ring(degrees, 0, 1).sub(ring(degrees, 0)).setY(0).normalize()
/** The radio in its holder at the left hip, toward the back. */
function hip(s) {
  // Leaning a little out from him, so that its whip clears his back.
  const out = square(127),
    set = facing(ring(127, 0.9555, 0.0078), out.clone().setY(-0.12), -0.035)
  holder(s, set)
  radio(s, set)
  return [{ thing: 'holder', at: set, bone: HIPS }, { thing: 'radio', at: set, bone: HIPS }]
}
/** From b to c in one easy bend, having come from a and going on to d. */
const bend = (a, b, c, d) => {
  const far = 0.4 * b.distanceTo(c)
  return new T.CubicBezierCurve3(b, lead(a, b, far), c.clone().add(c.clone().sub(d).normalize().multiplyScalar(far)), c).getSpacedPoints(Math.max(2, Math.round(far / 0.004)))
}
/** A cord from a microphone to that radio: laid on what is under it by way of `points`, each with the way out from him there. */
function run(s, under, mic, set, points, wound, hidden) {
  const end = place(mic, 0, MIC - 0.002, 0.013),
    neck = place(mic, -0.001, MIC + 0.024, 0.0105),
    plug = place(set, ...PLUG),
    tail = place(set, ...TAIL)
  sleeve(s, end, neck)
  sleeve(s, plug, tail, true)
  const way = smooth(points.map((p) => p[0])),
    count = Math.round(way.getLength() / 0.01),
    outs = smooth(points.map((p) => p[1]))
  // The bend from the microphone's sleeve down to the cloth, kept out of it.
  const clear = (list, out) => {
    const o = out.clone().normalize(),
      ray = new T.Ray()
    const need = list.map((p) => {
      ray.set(p.clone().addScaledVector(o, 0.05), o.clone().negate())
      return Math.max(0, 0.05 + COIL + 0.0012 - (under.raycastFirst(ray, T.DoubleSide)?.distance ?? 9))
    })
    return list.map((p, i) => p.clone().addScaledVector(o, Math.min(i / 3, 1) * Math.max(need[i - 1] ?? 0, need[i], need[i + 1] ?? 0)))
  }
  // The same share of the way along both.
  const share = (u) => way.getUtoTmapping(u)
  const laid = lay(way.getSpacedPoints(count), [under], COIL + 0.0012, (_, i) => outs.getPoint(share(i / count)).normalize(), 0.00012)
  const path = smooth([end.clone().lerp(neck, 0.7), ...clear(bend(end, neck, laid[0], laid[1]), points[0][1]), ...laid.slice(1, -1), ...bend(laid.at(-2), laid.at(-1), tail, plug), plug.clone().lerp(tail, 0.6)])
  path.arcLengthDivisions = 1200
  cord(s, path, wound, hidden)
  return path
}
// Along the belt's top edge from an angle, over the pouch, behind the radio and
// round to the side of it that the plug is on.
const ledge = (from) => [
  ...[72, 86, 100, 114, 127, 139].filter((a) => a >= from).map((a) => [ring(a, a < 80 ? 0.982 : 0.976), square(a)]),
  [ring(149, 0.977, 0.001), square(149)],
  [ring(156, 0.98, 0.004), square(156)],
]
/** The county's: the microphone upright on the buttons, the camera under it. */
function county(body, s) {
  const under = trunk(body)
  const mic = rest(under, V(0.007, 1.363, -0.1), V(0, 0.2, -1), V(-0.25, -1, 0), grid(0.028, 0.045), 0)
  const lens = rest(under, V(0.05, 1.225, -0.11), V(0.1, 0, -1), V(-0.03, 1, 0), grid(0.034, 0.034), -0.004)
  camera(s, lens)
  microphone(s, mic)
  const belt = hip(s)
  // Smooth down the buttons, clear of the wound; turns from above the belt, and
  // along its top edge round to the hip.
  const front = V(0, 0, -1)
  const path = run(s, under, mic, belt[0].at, [
    [V(-0.022, 1.2, -0.115), front],
    [V(-0.0145, 1.15, -0.11), front],
    [V(-0.0135, 1.1, -0.105), front],
    [V(-0.021, 1.05, -0.108), front],
    [V(-0.034, 1.012, -0.118), front],
    ...[22, 34, 48, 62].map((a, i) => [ring(a, 0.988 - i * 0.003), square(a)]),
    ...ledge(75),
  ], 0.3)
  return {
    under: [under],
    path,
    wears: [
      { thing: 'camera', at: lens, bone: SPINE, turn: turning(place(lens, 0, 0, 0), V(0, 0, 1).transformDirection(lens), -0.09, 0.09) },
      { thing: 'microphone', at: mic, bone: SPINE, turn: turning(place(mic, 0, MIC, 0.0125), V(0, 0, 1).transformDirection(mic), -0.05, 0.05) },
      ...belt,
      { thing: 'cord-county', path },
    ],
  }
}
/** The state's: the camera on the left pocket under the badge, the microphone across the right shoulder. */
function state(body, s, under, belt) {
  const lens = rest(under, V(-0.079, 1.259, -0.11), V(-0.1, 0, -1), V(0, 1, 0), grid(0.036, 0.034), -0.003)
  slab(s, lens)
  const mic = rest(under, V(0.163, 1.463, 0.004), V(0.35, 1, -0.3), V(-0.68, 0.28, 0.63), grid(0.024, 0.03), -0.011)
  microphone(s, mic)
  const back = V(0, 0, 1)
  const path = run(s, under, mic, belt[0].at, [
    [V(0.117, 1.47, 0.08), V(0, 0.7, 1)],
    [V(0.107, 1.42, 0.1), back],
    [V(0.094, 1.34, 0.115), back],
    [V(0.082, 1.24, 0.115), back],
    [V(0.062, 1.14, 0.115), back],
    [V(0.036, 1.06, 0.12), back],
    [ring(178, 1.005), back],
    [ring(166, 0.982, 0.003), square(166)],
    [ring(157, 0.984, 0.012), square(157)],
  ], 0)
  return {
    path,
    wears: [
      { thing: 'slab', at: lens, bone: SPINE, turn: turning(place(lens, 0, 0, 0), V(0, 0, 1).transformDirection(lens), -0.1, 0.1) },
      { thing: 'microphone', at: mic, bone: SPINE, turn: turning(place(mic, 0, MIC, 0.0125), V(0, 0, 1).transformDirection(mic), -0.05, 0.05), shy: [7, 0.65] },
      { thing: 'cord-state', path },
    ],
  }
}
/** The campus's: the microphone upright on the left shoulder, the camera on the belt right of the buckle. */
function campus(body, s, under, belt) {
  const lens = facing(ring(-23, 0.9385, 0.009), square(-23), 0)
  camera(s, lens)
  const mic = rest(under, V(-0.13, 1.424, -0.045), V(-0.25, 0.55, -1), V(0.1, -1, 0), grid(0.028, 0.045), 0)
  microphone(s, mic)
  const front = V(-0.3, 0, -1)
  const path = run(s, under, mic, belt[0].at, [
    [V(-0.11, 1.295, -0.122), front],
    [V(-0.108, 1.25, -0.105), front],
    [V(-0.11, 1.18, -0.085), front],
    [V(-0.116, 1.09, -0.072), front],
    [V(-0.125, 1.03, -0.075), V(-0.6, 0.3, -1)],
    [ring(56, 0.993), square(56)],
    ...ledge(70),
  ], 0.34)
  return {
    path,
    wears: [
      { thing: 'camera', at: lens, bone: HIPS, turn: turning(place(lens, 0, 0, 0), V(0, 0, 1).transformDirection(lens), -0.05, 0.05) },
      { thing: 'microphone', at: mic, bone: SPINE, turn: turning(place(mic, 0, MIC, 0.0125), V(0, 0, 1).transformDirection(mic), -0.05, 0.05), shy: [3, 0.7] },
      { thing: 'cord-campus', path },
    ],
  }
}

/**
 * Dresses the finished bodies at one level: `fine` for the full ones, or for the
 * phones'. Gives each thing once, and for each body what it wears and how that is
 * moved there from where it was built. The campus police are in the trooper's
 * body: what only one of the two wears says whose it is.
 */
export function outfit(bodies, fine) {
  const things = {},
    home = {},
    wears = {},
    // Where everything lies on a body, for whoever measures it.
    paths = {},
    places = {}
  const keep = (name, under, shops) => {
    wears[name] = []
    places[name] = []
    for (const [by, s, list] of shops) {
      const fresh = (s.done ??= finish(s, under))
      for (const { at, path, ...w } of list) {
        places[name].push({ ...w, by, at })
        if (!things[w.thing]) {
          things[w.thing] = fresh[w.thing]
          home[w.thing] = at
          if (path) things[w.thing].hung = hung(fresh[w.thing].pos, path, under[0], bodies[name])
        } else w.move = at.clone().multiply(home[w.thing].clone().invert()).elements.filter((_, i) => i % 4 < 3)
        wears[name].push(by ? { ...w, by } : w)
      }
    }
  }
  const shop = (cord = 'cord') => Object.assign(new Shop(fine), { cord })
  for (const [name, dress, cord] of [['officer', city], ['deputy', county, 'cord-county']]) {
    const s = shop(cord),
      o = dress(bodies[name], s)
    paths[dress.name] = o.path
    keep(name, o.under, [[undefined, s, o.wears]])
  }
  const under = trunk(bodies.trooper)
  const own = [state, campus].map((dress) => {
    const s = shop('cord-' + dress.name),
      belt = hip(s),
      o = dress(bodies.trooper, s, under, belt)
    paths[dress.name] = o.path
    return [dress.name, s, o.wears, belt]
  })
  keep('trooper', [under], [[undefined, own[0][1], own[0][3]], ...own])
  return { things, wears, paths, places }
}
/**
 * What each corner of a cord goes with, of 255: the chest, the hips and an arm.
 * What lies on the belt goes with the belt and the shirt between them is shared,
 * so the coil opens there as he bends; by an armpit it goes with the cloth under
 * it, or that would close over it.
 */
function hung(pos, path, under, body) {
  const N = 120,
    line = path.getSpacedPoints(N),
    { index } = under.geometry
  const share = (arm) => line.map((p, i) => {
    const f = under.closestPointToPoint(p).faceIndex * 3
    const all = [0, 1, 2].flatMap((k) => [0, 1, 2, 3].map((a) => index.getX(f + k) * 4 + a)).filter((a) => body.joint[a] === arm)
    // None at the microphone, which goes with the chest alone.
    return p.y < 1.1 ? 0 : (all.reduce((sum, a) => sum + body.weight[a], 0) / 765) * Math.min(1, i / 12)
  })
  let [arm, held] = [3, 7].map((a) => [a, share(a)]).sort((x, y) => Math.max(...y[1]) - Math.max(...x[1]))[0]
  for (let k = 0; k < 4; k++) held = held.map((_, i) => [-2, -1, 0, 1, 2].reduce((sum, d) => sum + held[T.MathUtils.clamp(i + d, 0, N)] / 5, 0))
  const p = V(0, 0, 0),
    weight = []
  for (let i = 0; i < pos.length; i += 3) {
    p.fromArray(pos, i)
    const near = line.reduce((a, b, k) => (b.distanceToSquared(p) < line[a].distanceToSquared(p) ? k : a), 0),
      a = Math.round(255 * held[near]),
      chest = Math.round((255 - a) * T.MathUtils.clamp((p.y - 0.978) / 0.092, 0, 1))
    weight.push(chest, 255 - a - chest, a, 0)
  }
  return { arm, weight }
}

/** A thing as pack.mjs takes one. All of the city's cord is on his vest. */
export function packed({ pos, nor, uv, part, hung }) {
  const n = pos.length / 3
  return {
    count: n,
    pos: new Float32Array(pos),
    nor: new Float32Array(nor),
    // Sheets start at the top, which pack.mjs turns over; these are no sheet's.
    uv: new Float32Array(uv.map((x, i) => (i % 2 ? 1 - x : x))),
    joint: new Uint8Array(n * 4).map((_, i) => [SPINE, HIPS, hung?.arm ?? HIPS, HIPS][i % 4]),
    weight: new Uint8Array(hung?.weight ?? Array.from({ length: n * 4 }, (_, i) => (i % 4 ? 0 : 255))),
    part: new Uint8Array(part),
  }
}
