import * as T from 'three'
import { Batch, type V } from './mesh'

// All profiles here use millimetres. In the ankle frame +Y is up and
// the toe points down -Z. The outside edge is mirrored for each foot.
const tau = 2 * Math.PI
const rubber = 0x302e2c,
  hide = 0x905a39,
  welt = 0xb18a60,
  cord = 0xc79f65
const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.84, metalness: 0 })
// Grain at the scale of the boot and the weave. Fade the fine detail
// as soon as the projected pixel footprint exceeds a couple of threads.
material.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 garment;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\ngarment=position*1000.;'
    )
  shader.fragmentShader =
    'varying vec3 garment;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec3 g=fract(floor(garment*.84)*vec3(.1031,.1030,.0973));
 g+=dot(g,g.yzx+33.33);
 float grain=fract((g.x+g.y)*g.z)-.5;
 float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
 float weave=sin(garment.y*2.+garment.z*.7)*sin(garment.x*2.3);
 float level=clamp(dot(outgoingLight,vec3(1.,2.3,1.))+.15,.15,1.);
 float wrap=dot(normal,normalize(vec3(-.31,.57,.76)))*.5+.5;
 outgoingLight*=1.+(.31*grain+.063*weave)*(1.-smoothstep(1.,5.,length(fwidth(garment))));
 outgoingLight+=level*(.052*edge+.042*wrap*wrap)*vec3(.86,.91,1.);
 #include <opaque_fragment>`
    )
}

function point(g: Batch, [x, y, z]: V, c: number, k = 1) {
  g.vertex(x * 0.001, y * 0.001, z * 0.001, c, 0, 0, k)
}
function join(g: Batch, start: number, n: number, open = false) {
  for (let i = 0; i < n - Number(open); i++) {
    const a = start + i,
      b = start + ((i + 1) % n)
    g.idx.push(a, b, a + n, b, b + n, a + n)
  }
}
// Along a curved lace the normal frame stays perpendicular to the cord.
function tube(g: Batch, path: V[], r: number, c: number, n = 6) {
  const normal = new T.Vector3(0, 1, 0)
  for (const [i, q] of path.entries()) {
    const f = new T.Vector3(...(path[i + 1] ?? q)).sub(new T.Vector3(...(path[i - 1] ?? q))).normalize()
    if (Math.abs(normal.dot(f)) > 0.97) normal.set(0, 0, 1)
    const across = new T.Vector3().crossVectors(f, normal).normalize()
    normal.crossVectors(across, f)
    const base = g.pos.length / 3
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n
      const v = new T.Vector3(...q)
        .addScaledVector(normal, r * Math.cos(t))
        .addScaledVector(across, r * Math.sin(t))
      point(g, v.toArray(), c)
    }
    if (i) join(g, base - n, n)
  }
}

// Heel through metatarsals to toe. Forward station, half breadth,
// crown height, sole height, lateral centre. Allow extra medial toe room.
const last = [
  [-87, 5, 49, -68, 0],
  [-84, 23, 56, -75, 0],
  [-75, 40, 62, -80, 0],
  [-59, 48, 67, -82, 0],
  [-37, 51, 71, -82, 0],
  [-8, 52, 75, -82, 0],
  [15, 52, 76, -79, 1],
  [36, 52, 67, -76, 2],
  [50, 52, 51, -75, 3],
  [64, 53, 37, -76, 3],
  [78, 54, 25, -80, 4],
  [92, 56, 14, -82, 4],
  [106, 58, 5, -82, 4],
  [120, 60, -2, -82, 3],
  [131, 61, -5, -82, 2],
  [143, 61, -8, -81, 1],
  [152, 60, -9, -80, 0],
  [161, 58, -10, -78, -1],
  [174, 54, -11, -76, -3],
  [187, 48, -14, -73, -6],
  [198, 39, -18, -69, -8],
  [206, 27, -24, -66, -10],
  [210, 15, -30, -63, -10],
  [212, 3, -39, -60, -10],
]
function boot(g: Batch, side: number, close: boolean) {
  const n = close ? 24 : 12
  const surface = (i: number, t: number, lift = 0): V => {
    const [d, w, h, b, x] = last[i]
    const base = b + 36
    const bulge = i >= 7 && i <= 14 ? Math.max(0, 1 - Math.abs(t) * 1.8) : 0
    return [
      side * x + (w - 3 + lift) * Math.sin(t),
      base + (h - base) * Math.pow(Math.max(0, Math.cos(t)), 0.72) + lift + 5 * bulge,
      -d,
    ]
  }
  const start = g.pos.length / 3
  // Return the sole profile on the underside of each cross section.
  const trim = [
    [1.01, 33, 0x302b26],
    [1.023, 30, welt],
    [1.025, 26, 0x927451],
    [1.04, 23, rubber],
    [1.042, 12, 0x242323],
    [0.97, 6, 0x292928],
    [0.84, 3, 0x201f20],
  ]
  const stride = n + 1 + trim.length * 2
  for (let i = 0; i < last.length; i++) {
    const [d, w, , b, x] = last[i]
    const toe = d >= 161
    const back = d < -58
    for (let j = 0; j <= n; j++) {
      const t = (j / n - 0.5) * Math.PI,
        dist = Math.abs(t)
      const rand = toe || back || dist > 1.28
      const tongue = d >= 15 && d <= 120 && dist < 0.51
      const panel = d < 106 && dist > 0.52 && dist < 0.97
      const c = rand ? rubber : tongue ? 0x392c24 : panel ? 0x69412c : hide
      const k =
        (0.52 + 0.48 * Math.cos(t)) * (i === 16 ? 1.21 : 1) * (i === 14 ? 0.79 : 1) * (tongue ? 0.53 : 1)
      point(g, surface(i, t), c, k)
    }
    for (const s of [1, -1])
      for (let j = 0; j < trim.length; j++) {
        const [scale, dy, c] = trim[s === 1 ? j : trim.length - 1 - j]
        point(g, [side * x + s * w * scale, b + dy, -d], c)
      }
    if (i) join(g, start + (i - 1) * stride, stride)
  }
  for (const i of [0, last.length - 1]) {
    const a = start + i * stride
    for (let j = 1; j < stride - 1; j++)
      if (!i) g.idx.push(a, a + j + 1, a + j)
      else g.idx.push(a, a + j, a + j + 1)
  }
  if (close) {
    for (const [d, w, , b, x] of last.slice(2, -1)) {
      if (d > 25 && d < 72) continue
      for (const s of [-1, 1])
        g.box(
          0x272625,
          (side * x + w * s * 0.44) * 0.001,
          (b + 5.5) * 0.001,
          -d * 0.001,
          w * 0.00093,
          0.008,
          0.009,
          0.23 * s
        )
    }
    // Raised toe seam and two lines of binding along the leather quarters.
    for (const i of [15, 16])
      tube(
        g,
        Array.from({ length: 17 }, (_, j) => surface(i, (j - 8) * 0.16, 1.1)),
        1.35,
        i === 16 ? 0x40332b : 0xd19d66,
        5
      )
    for (const s of [-1, 1])
      for (const t of [0.64, 1.17])
        tube(
          g,
          Array.from({ length: 12 }, (_, j) => surface(3 + j, s * t, 1.3)),
          1.32,
          t === 0.64 ? 0xc69464 : 0x633924,
          5
        )
  }
  const lace = (i: number, s: number, h: number) => surface(i, 0.55 * s, h)
  for (let i = 7; i <= 13; i++) {
    if (close)
      for (const s of [-1, 1]) {
        const [x, y, z] = lace(i, s, 2)
        g.oval(0x35281e, x * 0.001, y * 0.001, z * 0.001, 0.007, 0.004, 0.007)
        g.oval(0xb49a72, x * 0.001, y * 0.001 + 0.002, z * 0.001, 0.0057, 0.0034, 0.0057)
      }
    for (const s of [-1, 1]) {
      if (i === 13 && s < 0) continue
      const path: V[] = []
      const count = close ? 8 : 4
      for (let j = 0; j <= count; j++) {
        const f = j / count,
          t = s * (1 - 2 * f),
          k = i === 13 ? i : i + 1
        const h = 5 + (s === 1 ? 5.4 : 0) * Math.sin(f * Math.PI)
        const a = lace(i, t, h),
          b = lace(k, t, h)
        path.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f])
      }
      tube(g, path, 2.35, s === 1 ? cord : 0xab7348, close ? 7 : 4)
    }
  }
}

// Successive cloth sections follow the thigh and calf. Offset the
// creases around the circumference so folds break diagonally at the knee.
function fabric(g: Batch, side: number, calf: boolean, close: boolean) {
  const n = close ? 24 : 12
  const rows = calf
    ? [
        [-71, 12, 10],
        [-61, 42, 42],
        [-36, 65, 62],
        [-13, 72, 72],
        [8, 76, 79],
        [29, 73, 72],
        [43, 68, 67],
        [56, 72, 72],
        [74, 69, 70],
        [110, 73, 76],
        [149, 71, 74],
        [189, 65, 68],
        [212, 65, 65],
        [226, 61, 61],
        [239, 65, 67],
        [251, 61, 59],
        [261, 66, 65],
        [269, 64, 62],
        [282, 57, 59],
        [287, 59, 59],
        [294, 59, 59],
        [297, 44, 42],
      ]
    : [
        [-52, 60, 60],
        [-21, 93, 97],
        [27, 103, 104],
        [89, 102, 97],
        [143, 99, 96],
        [191, 95, 91],
        [220, 90, 89],
        [238, 93, 91],
        [257, 85, 82],
        [272, 89, 88],
        [297, 80, 79],
        [320, 82, 81],
        [339, 77, 76],
        [363, 75, 74],
        [384, 69, 71],
        [407, 55, 60],
        [420, 35, 39],
        [424, 9, 11],
      ]
  const edge: V[] = [],
    front: V[][] = []
  const first = g.pos.length / 3
  for (const [i, [d, w, h]] of rows.entries()) {
    const start = g.pos.length / 3
    front.push([])
    for (let j = 0; j < n; j++) {
      const t = (j * tau) / n,
        sn = Math.sin(t),
        cs = Math.cos(t)
      const crumple = calf ? (d > 203 && d < 282) || (d > 25 && d < 81) : d > 120 && d < 312
      const wave = Math.sin(t * 3 + side * i * 0.7) + 0.54 * Math.cos(t * 5 + 0.28 * i)
      const drape = (crumple ? 4.2 : 1.45) * wave
      const centre = calf ? Math.max(0, 1 - Math.abs(d - 142) / 128) * 11 : 0
      const seam = cs * side > 0.99
      const q: V = [
        (w + drape) * cs,
        -d + (crumple ? sn * 8 + wave * 3.1 : 1.22 * wave),
        centre + (h + drape) * sn,
      ]
      const cuff = calf && d >= 282
      const shade =
        (crumple ? 0.9 + wave * 0.115 : 1) * (0.74 + 0.26 * Math.abs(sn)) * (calf && d > 283 ? 0.6 : 1)
      const reinforcement = sn < -0.48 && (calf ? d < 78 : d >= 297)
      const k = calf || d > 159 ? 1 : d < 35 ? 0.43 : d < 96 ? 0.72 : 0.94
      point(g, q, cuff ? 0x42483d : seam ? 0x42473d : reinforcement ? 0x424c42 : 0x596252, shade * k)
      if (sn < -0.47) front[i].push([q[0] * 1.01, q[1], q[2] * 1.013])
      if (close && seam) edge.push(q)
    }
    if (i) join(g, start - n, n)
  }
  if (close) tube(g, edge, 1.65, 0x818270, 5)
  for (let j = 1; j < n - 1; j++) {
    const end = first + (rows.length - 1) * n
    g.idx.push(first, first + j + 1, first + j, end, end + j, end + j + 1)
  }
  if (close) {
    for (const i of calf ? [8, 9] : [9, 10, 11])
      tube(g, front[i], i === 10 ? 2 : 1.4, i === 10 ? 0x32362b : 0x687059, 5)
  }
  if (!calf) {
    // The curved webbing follows the upper leg through the launch cycle.
    for (const [i, d] of [38, 41, 44, 75, 78, 81].entries()) {
      const k = g.pos.length / 3
      for (let j = 0; j < n; j++) {
        const t = (j * tau) / n
        point(
          g,
          [110 * Math.cos(t), -d + 12 * side * Math.cos(t), 111 * Math.sin(t)],
          i === 1 || i === 4 ? 0x676b62 : 0x272d2e
        )
      }
      if (i) join(g, k - n, n)
    }
    const x = 0.022 * side
    g.box(0x15181a, x, -0.057, -0.108, 0.063, 0.058, 0.012, 0, -side * 0.21)
    g.box(0x686b65, x, -0.057, -0.115, 0.058, 0.052, 0.007, 0, -side * 0.21)
    g.box(0x22272b, x, -0.057, -0.12, 0.034, 0.044, 0.007, 0, -side * 0.21)
    g.box(0xbd592b, x, -0.057, -0.124, 0.026, 0.016, 0.005, 0, -side * 0.21)
  }
}

export function lap() {
  const g = new Batch()
  // Jacket hem and the waist strap bridging the two leg loops.
  for (const [i, [y, w, h, c]] of [
    [750, 150, 100, 0x343d38],
    [820, 180, 125, 0x404942],
    [849, 182, 125, 0x33382e],
    [874, 180, 123, 0x34443f],
    [887, 176, 123, 0x232c2c],
    [893, 177, 124, 0x676961],
    [940, 175, 125, 0x262e2d],
    [944, 174, 126, 0x565a53],
    [952, 177, 122, 0x28302f],
    [980, 185, 128, 0x475451],
    [1000, 186, 120, 0x34423f],
    [1012, 186, 118, 0x283331],
    [1023, 185, 120, 0x313e40],
    [1031, 184, 124, 0x3e4948],
    [1057, 181, 115, 0x384545],
    [1083, 177, 118, 0x3e4546],
    [1125, 172, 115, 0x30383a],
    [1150, 161, 105, 0x24282a],
    [1178, 154, 83, 0x242729],
    [1196, 129, 55, 0x252a2c],
    [1206, 101, 28, 0x303536],
    [1208, 72, 6, 0x20272a],
  ].entries()) {
    const k = g.pos.length / 3
    for (let j = 0; j < 28; j++) {
      const t = (j * tau) / 28
      const a = Math.sin(t)
      const front = Math.max(0, -Math.cos(t))
      const fold = y > 952 ? Math.sin(i * 1.6 + a * 6) * 3 : 0
      point(g, [w * a, y + fold * 1.6, 10 + h * Math.cos(t) + fold], c, 0.6 + 0.38 * front)
    }
    if (i) join(g, k - 28, 28)
  }
  const end = g.pos.length / 3 - 28
  for (let j = 1; j < 27; j++) g.idx.push(end, end + j, end + j + 1)
  // The padded shoulder fills the curved seam behind the hinged sleeve.
  for (const side of [-1, 1])
    g.oval(0x384540, side * 0.145, 1.155, -0.022, 0.074, 0.064, 0.085)
  // Zipper tape follows the jacket between the shoulder straps.
  const path: V[] = [
    [0, 956, -116],
    [0, 980, -123],
    [0, 1014, -115],
    [0, 1032, -119],
    [0, 1059, -111],
    [0, 1083, -114],
    [0, 1125, -111],
    [0, 1149, -101],
    [0, 1179, -79],
    [0, 1198, -51],
    [0, 1208, -23],
    [0, 1210, 7],
  ]
  for (const side of [-1, 1]) {
    tube(
      g,
      path.map(([, y, z]) => [side * 5, y, z]),
      5,
      0x222827,
      6
    )
    for (const [i, [, y, z]] of path.entries()) {
      const k = g.pos.length / 3
      const x = side * (52 + (y - 950) * 0.19)
      for (const [j, offset] of [-24, -21, -18, 18, 21, 24].entries()) {
        point(
          g,
          [x + offset, y + 10, z + 2 + Math.abs(x + offset) * 0.11],
          j === 1 || j === 4 ? 0x86877b : 0x2b3130
        )
      }
      if (i) for (let j = k - 6; j < k - 1; j++) g.idx.push(j, j + 6, j + 1, j + 1, j + 6, j + 7)
    }
    g.box(0x141718, side * 0.071, 1.049, -0.108, 0.056, 0.046, 0.015, 0, -side * 0.21, -side * 0.19)
    g.box(0x62655e, side * 0.071, 1.05, -0.114, 0.05, 0.035, 0.012, 0, -side * 0.21, -side * 0.19)
    g.box(0x2b2c29, side * 0.071, 1.051, -0.121, 0.044, 0.025, 0.008, 0, -side * 0.21, -side * 0.19)
  }
  tube(g, path, 2.6, 0x8e8672, 6)
  // The pull lies flat on the tape when the pilot is seated.
  g.box(0x171b20, 0, 1.164, -0.095, 0.016, 0.025, 0.008, 0.64)
  g.box(0x989381, 0, 1.167, -0.099, 0.012, 0.016, 0.006, 0.64)
  tube(
    g,
    [
      [0, 1167, -103],
      [4, 1164, -108],
      [8, 1154, -113],
      [11, 1144, -114],
      [13, 1136, -115],
    ],
    2.6,
    0xbb6330
  )
  for (const side of [-1, 1]) {
    const x = side * 0.088
    g.box(0x1c2121, x, 1.155, -0.091, 0.061, 0.04, 0.014, 0.47, 0, -0.14 * side)
    g.box(0x70726a, x, 1.158, -0.097, 0.057, 0.032, 0.009, 0.47, 0, -0.14 * side)
    g.box(0x232924, x, 1.162, -0.103, 0.042, 0.028, 0.006, 0.47, 0, -0.14 * side)
    g.box(0xb05429, x, 1.164, -0.106, 0.036, 0.006, 0.004, 0.47, 0, -0.14 * side)
  }
  g.box(0x202323, 0, 0.918, -0.122, 0.088, 0.061, 0.02)
  g.box(0x545c5a, 0, 0.918, -0.134, 0.064, 0.053, 0.009)
  g.box(0x1c2221, 0, 0.918, -0.14, 0.047, 0.04, 0.007)
  g.box(0xc14d24, 0, 0.918, -0.145, 0.034, 0.022, 0.007)
  // Lean back from the leg straps, keeping the eye forward of the chest.
  const mesh = g.mesh(material)
  mesh.name = 'jacket'
  mesh.rotation.x = 0.155
  mesh.position.set(0, 0.005, -0.143)
  return mesh
}
export function pilotLeg(side: number, close: boolean) {
  const upper = new Batch(),
    lower = new Batch(),
    shoe = new Batch()
  fabric(upper, side, false, close)
  fabric(lower, side, true, close)
  boot(shoe, side, close)
  const hip = upper.mesh(material),
    knee = lower.mesh(material),
    ankle = shoe.mesh(material)
  hip.name = 'hip' + side
  hip.position.set(side * 0.101, 0.822, -0.074)
  knee.name = 'knee' + side
  knee.position.y = -0.385
  ankle.name = 'boot' + side
  ankle.position.y = -0.355
  hip.add(knee)
  knee.add(ankle)
  return hip
}

export function animateLeg(
  hip: T.Object3D,
  side: number,
  landed: boolean,
  phase: number,
  speed: number,
  bank: number,
  dt?: number
) {
  const knee = hip.children[0],
    ankle = knee.children[0]
  const stride = Math.min(1, Math.abs(speed) / 5)
  const sway = Math.sin(phase + side * 0.94)
  const step = side * Math.sin(phase)
  // The harness takes the pilot's weight over several frames. Keep this
  // cosmetic transition local to the cloned rig, including after a reload.
  const target = landed ? 0 : 1
  const previous = hip.userData.seated ?? target
  const seated = dt === undefined ? target : T.MathUtils.damp(previous, target, 7, dt)
  hip.userData.seated = seated
  const mix = (ground: number, flight: number) => T.MathUtils.lerp(ground, flight, seated)
  const flex = mix(
    stride * (0.19 + 0.85 * Math.max(0, -side * Math.cos(phase))),
    0.32 + 0.07 * side * bank - 0.018 * sway
  )
  const thigh = mix(stride * (0.27 + 0.59 * step), 1.045 + 0.06 * side * bank + 0.014 * sway)
  hip.rotation.set(thigh, 0, side * mix(0.043, 0.103), 'ZXY')
  knee.rotation.set(-flex, 0, side * 0.014 * seated)
  const toe = mix(-0.48 * flex + 0.2 * stride * step, 0.27 + 0.018 * sway + 0.1 * side * bank)
  ankle.rotation.set(toe - thigh + flex, -side * mix(0.06, 0.105), side * mix(0, 0.045))
}
