import * as T from 'three'
import { basket } from './basket'
import { loose, pose, rig, rod } from './balloonGear'
import { machineGun } from './grackle'
import { Batch, type V } from './mesh'
import { wash } from './roostModel'
import type { Vehicle } from './sim'

// The balloon, drawn from the ground under its basket up; -z is its front.
// One material does the cloth, the wicker and the plain parts, so it costs
// one shader. Its artwork is made in that shader: a sunset that climbs from
// gold at the mouth to a starred night at the crown, with bats going up
// through it. The burner is no light in the scene: the cloth and the wicker
// take its glow from a number.
const gores = 24,
  tau = Math.PI * 2
const uniforms = { glow: { value: 0 }, day: { value: 1 }, limp: { value: 0 }, tough: { value: 0 }, time: { value: 0 } }
const linear = (hex: number) => {
  const c = new T.Color(hex)
  return 'vec3(' + [c.r, c.g, c.b].map((v) => v.toFixed(4)).join(',') + ')'
}
const cloth = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: 0.62 })
cloth.name = 'balloon'
cloth.onBeforeCompile = (s) => {
  Object.assign(s.uniforms, uniforms)
  s.vertexShader = s.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float limp;\nuniform float time;\nvarying vec2 vArt;\nvarying float vHigh;')
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vArt = uv;
      vHigh = position.y;
      if (uv.x > 90.) {
        // The cloth breathes a little; torn, it hangs slack in folds.
        float free = smoothstep(.02, .3, uv.y) * smoothstep(1.02, .7, uv.y);
        float fold = sin(uv.y * 21. + time * 2.1 + uv.x * 1.3) * sin(uv.x * 2.1 - time * 1.3);
        transformed.xz *= 1. + free * (fold * (.006 + .05 * limp) - .13 * limp);
        transformed.y -= limp * 1.5 * smoothstep(.45, 1., uv.y);
      }`
    )
  s.fragmentShader = s.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
      uniform float glow;
      uniform float day;
      uniform float tough;
      varying vec2 vArt;
      varying float vHigh;
      float over(float edge, float x) { float w = max(fwidth(x), 1e-4); return clamp((x - edge) / w + .5, 0., 1.); }
      // A bat with its wings spread, about two wide: inside is above zero.
      float bat(vec2 p) {
        float x = abs(p.x);
        float top = .30 - .22 * x + .16 * exp(-pow((x - .62) * 6., 2.)) - .13 * exp(-pow(x * 7., 2.));
        float low = -.26 + .34 * x + .13 * abs(sin(x * 9.4)) - .1 * exp(-pow(x * 8., 2.));
        float wing = min(min(top - p.y, p.y - low), (1. - x) * .6);
        float body = .11 - length(p * vec2(1., .42) - vec2(0., .02));
        float ear = min(.42 - p.y - abs(x - .07) * 4.5, p.y - .1);
        return max(max(wing, body), ear);
      }
      vec3 artwork(vec2 a) {
        float gore = a.x, h = a.y;
        float tooth = abs(fract(gore * .5) * 2. - 1.);
        float z = h + (tooth - .5) * .055;
        vec3 c = ${linear(0xf6b024)};
        c = mix(c, ${linear(0xf0782a)}, over(.17, z));
        c = mix(c, ${linear(0xdc3f34)}, over(.29, z));
        c = mix(c, ${linear(0xffe3b0)}, over(.395, z));
        c = mix(c, ${linear(0xa62c5c)}, over(.61, z));
        c = mix(c, ${linear(0x5a2a78)}, over(.71, z));
        c = mix(c, ${linear(0x1f2350)}, over(.81, z));
        // Thin cream lines on either side of the pale band, and at the mouth.
        c = mix(c, ${linear(0xfff1cf)}, over(-.0065, -abs(z - .345)) * .9);
        c = mix(c, ${linear(0xfff1cf)}, over(-.005, -abs(z - .66)) * .9);
        // Bats climb across the pale band, three gores to each.
        float wide = gore / 3., k = floor(wide);
        float climb = (mod(k, 2.) - .5) * .07;
        vec2 at = vec2((fract(wide) - .5) * 2.3, (h - .503 - climb) * 17.);
        float lean = (mod(k, 3.) - 1.) * .2;
        at = mat2(cos(lean), sin(lean), -sin(lean), cos(lean)) * at;
        float wings = over(0., bat(at));
        c = mix(c, ${linear(0x2a1b42)}, wings);
        // Stars toward the crown, one to a cell and none too even.
        vec2 cell = vec2(gore, h * 34.), id = floor(cell);
        float r = fract(sin(dot(id, vec2(12.7, 78.2))) * 4375.5);
        vec2 q = (fract(cell) - .5 - (vec2(r, fract(r * 7.3)) - .5) * .5) * vec2(mix(1.9, .5, h), .62);
        c = mix(c, ${linear(0xffefc4)}, step(.84, h) * step(h, .97) * step(.62, r) * over(-.13 - .05 * r, -length(q)));
        // Tapes: one up every seam, and a few round it.
        float seam = min(fract(gore), 1. - fract(gore));
        float tape = 1. - over(.022, seam);
        float round_ = 1. - over(.02, abs(fract(h * 11. + .5) - .5));
        c *= 1. - .42 * tape - .2 * round_;
        // Strengthened: broad pale webbing up the seams and round it, stitched
        // down both edges, and twice as close where it meets things.
        float up_ = min(seam, 9.), ring = abs(fract(h * 22. + .5) - .5) * step(.3, h) * step(h, .8) + step(h, .3) + step(.8, h);
        ring = min(ring, abs(fract(h * 11. + .5) - .5) * .5);
        float web = max(1. - over(.036, up_), 1. - over(.04, ring));
        float stitch = max(1. - over(.007, abs(up_ - .028)), 1. - over(.007, abs(ring - .032)));
        c = mix(c, mix(${linear(0xe9dfc6)}, ${linear(0x8f8468)}, stitch), web * tough * (1. - wings) * .88);
        return c;
      }`
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float wicker = step(5., vArt.x) * step(vArt.x, 90.), fabric = step(90., vArt.x);
      if (fabric > .5) diffuseColor.rgb = vArt.y < 0. ? vColor.rgb : artwork(vec2(vArt.x - 100., vArt.y));
      else if (wicker > .5) {
        // Willow over and under round upright stakes.
        vec2 w = vec2(vArt.x - 20., vArt.y) / vec2(.052, .0135);
        float row = floor(w.y), at = fract(w.y) * 2. - 1.;
        float seen = 1. - smoothstep(.35, 1.1, max(fwidth(w.x), fwidth(w.y)));
        // Each withy is round, dips behind every second stake, and is split
        // along its length into finer grain, no two of quite one colour.
        float along = w.x + row, bow = cos(3.14159 * along);
        float round_ = sqrt(max(0., 1. - at * at)), dip = smoothstep(-.95, -.1, bow);
        float tint = fract(sin((row + floor((along + 1.) * .5) * 17.) * 51.7) * 91.3);
        float grain = .93 + .07 * sin(at * 23. + sin(along * 5. + row) * 2.);
        float shine = pow(max(0., 1. - abs(at - .35) * 1.4), 3.) * max(0., bow);
        vec3 withy = diffuseColor.rgb * mix(vec3(.8, .74, .66), vec3(1.16, 1.12, 1.02), tint) * grain * (.2 + .85 * round_) + shine * .1;
        vec3 stake = diffuseColor.rgb * vec3(.42, .36, .3);
        diffuseColor.rgb = mix(diffuseColor.rgb * .74, mix(stake * (.5 + .5 * round_), withy, dip), seen);
      }`
    )
    .replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      vec3 flameTint = vec3(1., .66, .33);
      if (fabric > .5) {
        // Daylight through one skin, or through both when seen from within;
        // and the burner, strongest in the lower half and faint at the crown.
        float within_ = gl_FrontFacing ? 0. : 1.;
        float lower = exp(-pow((max(vArt.y, 0.) - .2) / .34, 2.)) + .16;
        totalEmissiveRadiance += diffuseColor.rgb * (day * mix(.13, .42, within_) + flameTint * glow * lower * mix(1.5, 2.1, within_));
      } else totalEmissiveRadiance += diffuseColor.rgb * flameTint * glow * .5 * smoothstep(.0, 2.4, vHigh);`
    )
}

// Half the envelope's outline: radius and height, mouth to crown.
const outline = new T.CatmullRomCurve3(
  [[1.5, 4.3], [2.35, 5.7], [3.75, 7.9], [5.3, 10.3], [6.65, 12.8], [7.35, 15.2], [7.3, 17.3], [6.4, 19.35], [4.7, 20.9], [2.9, 21.65], [1.7, 21.85]].map(([r, y]) => new T.Vector3(r, y, 0))
)
function envelope(g: Batch) {
  const across = gores * 3,
    rows = 22
  const strip = (at: (t: number) => [number, number, number], n: number, color: number, bulge: number) => {
    const i = g.pos.length / 3
    for (let j = 0; j <= n; j++) {
      const [r, y, v] = at(j / n)
      for (let k = 0; k <= across; k++) {
        const a = (k / across) * tau,
          fat = r * (1 + (k % 3 ? bulge : 0))
        g.vertex(Math.sin(a) * fat, y, Math.cos(a) * fat, color, 100 + k / 3, v)
      }
    }
    for (let j = 0; j < n; j++)
      for (let k = 0; k < across; k++) {
        const a = i + j * (across + 1) + k,
          b = a + across + 1
        g.triangle(a, a + 1, b)
        g.triangle(a + 1, b + 1, b)
      }
  }
  strip((t) => {
    const p = outline.getPointAt(t)
    return [p.x, p.y, t * 0.985]
  }, rows, 0xffffff, 0.021)
  // The skirt, of a cloth that does not burn.
  strip((t) => [1.12 + 0.38 * t, 3.15 + 1.15 * t, -1], 2, 0x7c2230, 0)
}
// The valve in the crown: a plug of cloth held up by the heat, drawn down to open.
function valve(g: Batch) {
  const i = g.pos.length / 3
  g.vertex(0, 22.02, 0, 0xffffff, 100.5, 0.8)
  for (let k = 0; k <= gores; k++) {
    const a = (k / gores) * tau
    g.vertex(Math.sin(a) * 1.95, 21.74, Math.cos(a) * 1.95, 0xffffff, 100 + k, 0.93)
  }
  for (let k = 0; k < gores; k++) g.triangle(i, i + 1 + k, i + 2 + k)
}

const willow = 0xb98848,
  leather = 0x5b2f1b,
  suede = 0x7a4a2a,
  steel = 0xb9c0c2,
  black = 0x1d1f21
function wall(g: Batch, a: [number, number], b: [number, number], y0: number, y1: number) {
  const i = g.pos.length / 3,
    long = Math.hypot(b[0] - a[0], b[1] - a[1])
  // Darker toward the floor, where no light reaches.
  g.vertex(a[0], y0, a[1], willow, 20, y0, 0.62)
  g.vertex(b[0], y0, b[1], willow, 20 + long, y0, 0.62)
  g.vertex(b[0], y1, b[1], willow, 20 + long, y1)
  g.vertex(a[0], y1, a[1], willow, 20, y1)
  g.triangle(i, i + 1, i + 2)
  g.triangle(i, i + 2, i + 3)
}
function carriage(g: Batch) {
  const { w, d, floor, rim } = basket,
    thick = 0.045
  const ring = (e: number): [number, number][] => [[-w - e, -d - e], [w + e, -d - e], [w + e, d + e], [-w - e, d + e]]
  const out = ring(thick),
    inside = ring(0)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    wall(g, out[j], out[i], 0.1, rim)
    wall(g, inside[i], inside[j], floor, rim)
    // A rolled suede rim, a leather foot, and hide at the corners.
    const [ax, az] = ring(thick / 2)[i],
      [bx, bz] = ring(thick / 2)[j]
    rod(g, suede, [ax, rim, az], [bx, rim, bz], 0.052, 8)
    g.oval(suede, ax, rim, az, 0.056, 0.056, 0.056)
    rod(g, leather, [ax, 0.12, az], [bx, 0.12, bz], 0.045, 6)
    rod(g, leather, [ax, 0.1, az], [ax, rim - 0.02, az], 0.04, 6)
    // Uprights in their padded sleeves, up to the burner.
    const top: V = [Math.sign(ax) * 0.4, 2.28, Math.sign(az) * 0.32]
    const low: V = [ax * 0.965, rim, az * 0.965]
    const up = (t: number): V => [low[0] + (top[0] - low[0]) * t, low[1] + (top[1] - low[1]) * t, low[2] + (top[2] - low[2]) * t]
    rod(g, black, low, top, 0.02, 8)
    rod(g, suede, up(0.02), up(0.6), 0.034, 10)
    for (const t of [0.05, 0.31, 0.57]) rod(g, leather, up(t), up(t + 0.03), 0.037, 10)
    // Steel ropes from the frame out to the mouth, two to a corner.
    for (const turn of [-0.24, 0.24]) {
      const a = Math.atan2(top[0], top[2]) + turn
      rod(g, 0x6d7274, top, [Math.sin(a) * 1.5, 4.32, Math.cos(a) * 1.5], 0.008, 3)
    }
  }
  g.box(0x8a6a45, 0, floor - 0.02, 0, 2 * w, 0.04, 2 * d)
  for (const x of [-0.6, 0.6]) g.box(0x6b4a2c, x, 0.05, 0, 0.09, 0.1, 2 * d + 0.12)
  // Steps woven into the sides, a rail of rope inside, a handle at each end.
  for (const s of [-1, 1]) {
    for (const [x, y] of [[-0.42, 0.42], [0.42, 0.78]]) {
      g.box(black, x * s, y, s * (d + thick + 0.004), 0.24, 0.13, 0.012)
      g.box(leather, x * s, y - 0.085, s * (d + thick + 0.006), 0.28, 0.035, 0.03)
    }
    rod(g, 0xd9c9a2, [-w + 0.2, 0.98, s * (d - 0.035)], [w - 0.2, 0.98, s * (d - 0.035)], 0.012, 5)
    rod(g, leather, [s * (w + thick + 0.05), 0.92, -0.16], [s * (w + thick + 0.05), 0.92, 0.16], 0.018, 5)
    for (const z of [-0.16, 0.16]) rod(g, leather, [s * (w + thick), 0.92, z], [s * (w + thick + 0.05), 0.92, z], 0.016, 4)
  }
  // Propane in the corners, strapped, with a hose up to each burner.
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      const at: [number, number] = [x * (w - 0.17), z * (d - 0.17)]
      g.cyl(0xc9ced0, at[0], floor + 0.33, at[1], 0.145, 0.62, 0, 0, 14)
      g.oval(0xc9ced0, at[0], floor + 0.64, at[1], 0.143, 0.075, 0.143)
      g.cyl(0x8c9193, at[0], floor + 0.71, at[1], 0.075, 0.09, 0, 0, 9)
      g.cyl(0xc23a24, at[0], floor + 0.775, at[1], 0.05, 0.03, 0, 0, 8)
      for (const y of [0.2, 0.47]) g.cyl(leather, at[0], floor + y, at[1], 0.149, 0.035, 0, 0, 14)
      const hose: V[] = [[at[0], floor + 0.76, at[1]], [x * (w - 0.06), 1.3, z * (d - 0.06)], [x * 0.55, 1.95, z * 0.46], [x * 0.16, 2.24, z * 0.1]]
      for (let i = 1; i < hose.length; i++) rod(g, black, hose[i - 1], hose[i], 0.011, 4)
    }
  // The burner's frame, its two cans with their coils, and the blast handles.
  for (const s of [-1, 1]) {
    rod(g, steel, [-0.42, 2.28, s * 0.32], [0.42, 2.28, s * 0.32], 0.02, 7)
    rod(g, steel, [s * 0.42, 2.28, -0.32], [s * 0.42, 2.28, 0.32], 0.02, 7)
    g.cyl(0x4b4f52, s * 0.17, 2.3, 0, 0.085, 0.08, 0, 0, 12)
    for (let i = 0; i < 4; i++) g.add(coil, 0xb08a5e, s * 0.17, 2.38 + i * 0.05, 0, 1, 1, 1, Math.PI / 2)
    g.cyl(0x9aa0a3, s * 0.17, 2.33, 0, 0.05, 0.12, 0, 0, 8)
    rod(g, steel, [s * 0.17, 2.24, 0], [s * 0.17, 2.17, -0.11], 0.012, 5)
    rod(g, 0xc23a24, [s * 0.12, 2.16, -0.12], [s * 0.22, 2.16, -0.12], 0.016, 6)
  }
  rod(g, steel, [-0.42, 2.28, 0], [0.42, 2.28, 0], 0.018, 6)
  // Height, climb and heat on one small case, and the red line to the valve.
  g.box(black, -0.62, 1.42, -d - 0.02, 0.27, 0.12, 0.05)
  g.box(steel, -0.62, 1.42, -d + 0.0055, 0.275, 0.125, 0.004)
  g.box(black, -0.62, 1.42, -d + 0.008, 0.262, 0.112, 0.004)
  for (const x of [-0.7, -0.54]) g.box(leather, x, 1.29, -d - 0.02, 0.035, 0.16, 0.02)
  for (let i = 0; i < 3; i++) {
    g.cyl(0xe9e4d2, -0.705 + i * 0.085, 1.42, -d + 0.008, 0.034, 0.006, Math.PI / 2, 0, 12)
    g.box(0xc23a24, -0.705 + i * 0.085 + 0.006, 1.43, -d + 0.012, 0.004, 0.026, 0.002, 0, 0, i * 0.9 - 0.7)
  }
  rod(g, 0xc23a24, [0.44, 1.5, 0.36], [0.3, 4.4, 0.3], 0.004, 4)
  rod(g, 0xc23a24, [0.3, 4.4, 0.3], [0.05, 21.7, 0.05], 0.004, 3)
}
const coil = new T.TorusGeometry(0.115, 0.014, 5, 16)

// Two tongues of flame. Bright at the root and nothing at the tip.
function flames(g: Batch) {
  const n = 14
  const cone = (x: number, r: number, h: number, root: number, tip: number, k: number) => {
    const i = g.pos.length / 3
    const rows: [number, number, number, number][] = [[0.5, 0, root, k], [1, 0.22, tip, k * 0.8], [0.72, 0.6, tip, k * 0.34], [0, 1, tip, 0]]
    for (const [w, y, c, b] of rows)
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * tau
        g.vertex(x * (1 - y * 0.4) + Math.sin(a) * r * w, y * h, Math.cos(a) * r * w, c, 0, 0, b)
      }
    for (let q = 0; q < rows.length - 1; q++)
      for (let j = 0; j < n; j++) {
        const a = i + q * (n + 1) + j
        g.triangle(a, a + 1, a + n + 1)
        g.triangle(a + 1, a + n + 2, a + n + 1)
      }
  }
  for (const s of [-1, 1]) {
    // Nested, so that no one of them shows an edge.
    for (const [r, h, k] of [[0.34, 3.6, 0.2], [0.27, 3.2, 0.26], [0.2, 2.7, 0.34], [0.13, 2.1, 0.5], [0.07, 1.4, 0.7]]) cone(s * 0.17, r, h, 0x5a86ff, k > 0.4 ? 0xffb03c : 0xff6a12, k)
  }
}
// Its light on the grass, from the middle out, laid over the ground as it is.
const around = 20
function drape(m: T.Mesh, x: number, z: number, high: (x: number, z: number) => number) {
  const at = m.geometry.attributes.position as T.BufferAttribute,
    r = m.scale.x,
    y = high(x, z)
  for (let i = 0; i < at.count; i++) at.setY(i, high(x + at.getX(i) * r, z + at.getZ(i) * r) - y)
  at.needsUpdate = true
}
function pool(g: Batch) {
  const n = around
  g.vertex(0, 0, 0, 0xffa040, 0, 0, 0.5)
  for (const [r, k] of [[0.3, 0.33], [0.62, 0.11], [1, 0]])
    for (let j = 0; j < n; j++) g.vertex(Math.sin((j / n) * tau) * r, 0, Math.cos((j / n) * tau) * r, 0xffa040, 0, 0, k)
  for (let j = 0; j < n; j++) {
    const a = 1 + j,
      b = 1 + ((j + 1) % n)
    g.triangle(0, a, b)
    for (const q of [0, n]) {
      g.triangle(a + q, a + q + n, b + q)
      g.triangle(b + q, a + q + n, b + q + n)
    }
  }
}
/** Where its lines are pegged, metres right and behind. */
export const pegs: [number, number][] = [0.6, 2.7, 4.8].map((a) => [Math.sin(a) * 6.2, Math.cos(a) * 6.2])
function lines(g: Batch) {
  for (const [x, z] of pegs) {
    const a = Math.atan2(x, z),
      from: V = [Math.sin(a) * 0.45, 2.27, Math.cos(a) * 0.36]
    let last = from
    for (let i = 1; i <= 5; i++) {
      const t = i / 5
      const next: V = [from[0] + (x - from[0]) * t, 2.27 * (1 - t) + 0.12 * t - 0.5 * t * (1 - t), from[2] + (z - from[2]) * t]
      rod(g, 0xe0d3b4, last, next, 0.013, 4)
      last = next
    }
    rod(g, 0xd9502a, [x * 0.985, -0.5, z * 0.985], [x * 1.03, 0.3, z * 1.03], 0.03, 6)
    g.cyl(0x8c9193, x * 1.03, 0.3, z * 1.03, 0.045, 0.03, 0, 0, 8)
  }
}

const fire = wash.clone()
const heat = wash.clone()
let model: T.Group | undefined
export function balloonModel(): T.Group {
  if (model) return armed(model.clone())
  model = new T.Group()
  model.name = 'balloon'
  const add = (name: string, make: (g: Batch) => void, material: T.Material, y = 0) => {
    const g = new Batch()
    make(g)
    const m = g.mesh(material)
    m.name = name
    m.position.y = y
    m.castShadow = m.receiveShadow = material === cloth
    model!.add(m)
    return m
  }
  add('envelope', envelope, cloth)
  add('valve', valve, cloth)
  add('basket', carriage, cloth)
  add('lines', lines, cloth)
  rig(model, cloth)
  add('flame', flames, fire, 2.55).renderOrder = 3
  add('pool', pool, heat).renderOrder = 2
  return armed(model.clone())
}
function armed(o: T.Group) {
  o.getObjectByName('barrel')!.add(machineGun())
  return o
}
/** A bomb or a rocket in the air. */
export const missile = (kind: 'bomb' | 'rocket', n: number) => loose(kind, cloth, n)
/** Its driver's view: they stand in the balloon itself. */
export const balloonCockpit = () => new T.Group()

const mine = { flicker: 1, lean: { x: 0, z: 0 } }
/** Poses it for a frame. */
export function animateBalloon(o: T.Object3D, v: Vehicle, away: number, dark: number, time: number, dt: number, ground: (x: number, z: number) => number) {
  const b = v.bag!
  o.position.set(v.x, v.y, v.z)
  o.rotation.set(0, -v.yaw, 0)
  const part = (name: string) => o.getObjectByName(name)!
  mine.flicker = 0.86 + 0.1 * Math.sin(time * 41) + 0.08 * Math.sin(time * 67 + 1)
  uniforms.glow.value = b.flame * mine.flicker * (0.16 + 0.84 * dark)
  uniforms.day.value = 1 - dark
  uniforms.limp.value = b.leak
  uniforms.tough.value = v.kits?.tough ? 1 : 0
  pose(o, v, b, away, dt)
  uniforms.time.value = time % 1000
  // The envelope trails a change of wind and rocks slowly over the basket.
  const soon = 1 - Math.exp(-dt * 0.8),
    s = Math.sin(v.yaw),
    c = Math.cos(v.yaw)
  const push = b.landed ? 0.012 : 0.004
  mine.lean.x += (push * (b.vz * c - b.vx * s) - mine.lean.x) * soon
  mine.lean.z += (push * (-b.vx * c - b.vz * s) - mine.lean.z) * soon
  const sway = b.landed ? 0.016 : 0.007
  for (const name of ['envelope', 'valve']) part(name).rotation.set(mine.lean.x + sway * Math.sin(time * 0.62), 0, mine.lean.z + sway * Math.sin(time * 0.47 + 2))
  part('valve').position.y = -1.25 * b.vent - 1.5 * b.leak
  part('basket').visible = away < 700
  part('lines').visible = b.landed && !v.driver && !v.riders?.length && away < 260
  const flame = part('flame')
  flame.visible = b.flame > 0.02
  flame.scale.set(0.8 + 0.2 * b.flame, b.flame * mine.flicker, 0.8 + 0.2 * b.flame)
  fire.opacity = Math.min(1, b.flame * 1.4)
  const pool = part('pool'),
    floor = ground(v.x, v.z),
    high = v.y - floor
  pool.visible = b.flame > 0.02 && dark > 0.05 && high < 30
  pool.position.y = floor - v.y + 0.12
  pool.rotation.y = v.yaw
  if (pool.visible) {
    pool.scale.set(9 + high * 0.6, 1, 9 + high * 0.6)
    drape(pool as T.Mesh, v.x, v.z, ground)
  }
  heat.opacity = (b.flame * mine.flicker * dark * 0.8) / (1 + (high / 12) ** 2)
}
