import { socoSites } from './southStreet'
import {middleSites} from './middleWalk'
import { civicCanopy } from './guadalupeEastPlan'
import { sideSites,sideCanopy } from './sideWalk'
import { lavacaCanopy } from './lavacaEastPlan'
import { gatewayCanopy, gatewaySites } from "./gatewayWalk"
import { secondSites, secondCanopy } from './secondWalk'
import { thirdSites } from './thirdWalk'
import { fourthSites } from './fourthWalk'
import { fifthSites, coloradoTree } from './fifthWalk'
import lavacaTrees from './data/lavacaTrees.json'
import bikeRacks from './data/bikeRacks.json'
import furniture from './data/furniture.json'
import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import type { Point, World } from './world'

export type Fixture = { kind: 'bench' | 'bin' | 'lamp' | 'rack' | 'stop' | 'shelter'; row: number[] }
const cityRacks = new Set<number[]>(bikeRacks)
/** Placed clear of every street tree, so that no tree need give way to it. */
export const besideTrees = ({ row }: Fixture) => cityRacks.has(row)
// Stable key shared by the street batches and the simulation's damage record.
export const fixtureId = ({ kind, row }: Fixture) => `${kind}@${row[0].toFixed(2)},${row[1].toFixed(2)}`

// Keep the static fixtures in the same streaming cells and daytime/night
// batches as the mapped streets. Ground each support separately on slopes.
export function placeFurniture<
  T extends { fixtures: Fixture[]; trees: (Point | [number, number, number, number, number])[] },
>(w: World, cell: (p: Point) => T) {
  if (!w.buildings.some((b) => b.id === '505265')) return
  for (const kind of ['bench', 'bin', 'lamp', 'rack'] as const)
    for (const row of furniture[kind]) cell([row[0], row[1]]).fixtures.push({ kind, row })
  // The City's own racks, on the walks where it lists them.
  for (const row of cityRacks) cell([row[0], row[1]]).fixtures.push({ kind: 'rack', row })
  // Capital Metro, 2026-08-15. Approximate shelter centers behind the
  // curb. The Eighth stop pin is on the edge of the historic street polygon.
  const add = (kind: Fixture['kind'], u: number, v: number, angle: number, ...detail: number[]) => {
    const p = avenue(u, v)
    cell(p).fixtures.push({ kind, row: [...p, angle, ...detail] })
  }
  // Mapped stands on Sixth and Congress. Keep their feet in the strip
  // between the walking line and the surveyed curb, outside the alley.
  add('rack', -47.3, 764.5, 0.306 + Math.PI / 2)
  for (const u of [-79.86, -78.54]) add('rack', u, 775.78, 0.306)
  for (const [kind, u, v, a, ...detail] of [...fifthSites, ...fourthSites, ...thirdSites, ...secondSites, ...gatewaySites,...sideSites,...middleSites,...socoSites])
    add(kind, u, v, a, ...detail)
  for (const t of [...secondCanopy,...civicCanopy,...lavacaCanopy,...gatewayCanopy,...sideCanopy]) cell([t[0], t[1]]).trees.push(t)
  cell(coloradoTree).trees.push([...coloradoTree, 5.55, 1.91, 0])
  const south = 0.313,
    north = 0.326 - Math.PI
  add('stop', -11.44, 559.42, south)
  add('shelter', -9.47, 559.27, south, 1.42, 1, 1)
  add('stop', -142.46, 682.09, north)
  add('shelter', -144.36, 682.27, north, 1.8, 0)
  add('shelter', -147.73, 682.2, north, 1.8, 1)
  for (const [x, z, h, r] of lavacaTrees) cell([x, z]).trees.push([x, z, h, r, 0])
  for (const [x, z] of furniture.tree) cell([x, z]).trees.push([x, z])
}

export function fixture(
  { kind, row }: Fixture,
  g: Batch,
  light: Batch,
  ground: (x: number, z: number) => number
) {
  const [x, z, a = 0, material, back, seats] = row
  const y = ground(x, z) + 0.1,
    c = Math.cos(a),
    s = Math.sin(a)
  const iron = 0x263b39,
    trim = 0x3e5653
  function box(
    color: number,
    u: number,
    h: number,
    v: number,
    width: number,
    height: number,
    depth: number,
    tilt = 0
  ) {
    g.box(color, x + c * u - s * v, y + h, z + s * u + c * v, width, height, depth, -a, tilt)
  }
  function foot(color: number, u: number, top: number, w: number, d: number) {
    const X = x + c * u,
      Z = z + s * u,
      bottom = ground(X, Z) - 0.49
    g.box(color, X, (y + top + bottom) / 2, Z, w, y + top - bottom, d, -a)
  }
  function pole(color: number, h: number, r: number, height: number, n = 8) {
    g.cyl(color, x, y + h, z, r, height, 0, 0, n)
  }
  if (kind === 'bench') {
    const width = Math.min(2.12, 0.62 * seats + 0.13)
    if (material === 2 || material === 3) {
      const stone = material === 2 ? 0xc4b599 : 0x999994
      for (const end of [-1, 1]) foot(stone, end * width * 0.32, 0.35, 0.21, 0.42)
      box(stone, 0, 0.397, 0, width, 0.144, 0.54)
      if (back) box(stone, 0, 0.665, 0.205, width, 0.41, 0.137, -0.1)
      return
    }
    const finish = material === 4 ? 0xb6a994 : material === 1 ? 0xa56c42 : trim
    for (const end of [-1, 1]) {
      const u = end * (width / 2 - 0.102)
      foot(iron, u, 0.427, 0.085, 0.18)
      box(iron, u, 0.394, 0, 0.067, 0.074, 0.51)
      if (back) {
        box(iron, u, 0.642, 0.23, 0.057, 0.54, 0.068, 0.13)
        box(iron, u, 0.567, -0.148, 0.045, 0.218, 0.055)
        box(iron, u, 0.675, 0.015, 0.056, 0.048, 0.41)
      }
    }
    for (let j = 0; j < 6; j++) {
      box(finish, 0, 0.45, j * 0.079 - 0.198, width, 0.046, 0.069)
      if (back && j < 5) box(finish, 0, 0.54 + j * 0.079, 0.171 + j * 0.01, width, 0.067, 0.04, 0.13)
    }
  } else if (kind === 'shelter') {
    // Local +v faces traffic. A shallow segmented barrel roof, painted fascia
    // and open bands approximate the aluminum shell and perforated screens.
    const depth = row[3],
      bench = row[4]
    const frame = 0x929fa7,
      silver = 0xc3cacc,
      edge = 0x5e6d77,
      mesh = 0x87939a
    const length = row[6] ?? 3.2,
      half = length / 2,
      post = half - 0.13
    const front = depth / 2,
      rear = -front + 0.12
    function point(u: number, h: number, v: number): V {
      return [x + c * u - s * v, y + h, z + s * u + c * v]
    }
    if (row[5]) {
      // Join the Eighth Street footway to the narrow raised curb. Follow
      // the crossfall independently of the horizontal roof and seat.
      function slab(u: number, v: number, low = false): V {
        const [X, , Z] = point(u, 0, v)
        return [X, ground(X, Z) + (low ? -0.14 : 0.114 + 0.014 * v), Z]
      }
      for (let i = 0; i < 3; i++) {
        const l = -2.72 + i * 1.51,
          r = l + 1.51
        const t = -0.85,
          b = 0.62
        const fill = i === 1 ? 0xc2b9aa : 0xc9beaf
        g.quad(slab(l, t), slab(l, b), slab(r, b), slab(r, t), fill)
        for (const d of [t, b])
          g.quad(slab(l, d), slab(r, d), slab(r, d, true), slab(l, d, true), 0x958f85)
        for (const k of i === 0 ? [l] : i === 2 ? [r] : [])
          g.quad(slab(k, t), slab(k, b), slab(k, b, true), slab(k, t, true), 0x958f85)
      }
    }
    function support(u: number, v: number, top: number, size: number) {
      const [X, , Z] = point(u, 0, v)
      const lo = ground(X, Z) - 0.51
      g.box(frame, X, (lo + y + top) / 2, Z, size, y + top - lo, size, -a)
    }
    const cap = (v: number) => 2.53 - 0.14 * (v / front) ** 2
    const roof = (u: number, v: number, h = 0) => point(u, cap(v) + h, v)
    for (let j = 0; j < 6; j++) {
      const p = -front + (j * depth) / 6,
        q = p + depth / 6
      g.quad(roof(-half, p), roof(-half, q), roof(half, q), roof(half, p), silver)
      g.quad(
        roof(-half, p, -0.067),
        roof(half, p, -0.067),
        roof(half, q, -0.067),
        roof(-half, q, -0.067),
        frame
      )
      for (const t of [-half, half])
        g.quad(roof(t, p), roof(t, q), roof(t, q, -0.067), roof(t, p, -0.067), edge)
    }
    box(0x245792, 0, 2.235, front - 0.041, length, 0.31, 0.082)
    box(silver, 0, 2.1, front - 0.028, length, 0.033, 0.058)
    box(frame, 0, 2.35, -front + 0.033, length, 0.08, 0.066)
    box(edge, 0, 2.26, rear, length - 0.2, 0.06, 0.058)
    box(edge, 0, 0.3, rear, length - 0.2, 0.05, 0.058)
    for (const u of [-post, 0, post]) support(u, rear, cap(rear) - 0.05, 0.073)
    // A short return on one side keeps the other end open for boarding.
    const side = -post,
      tip = front - 0.092
    support(side, tip, 2.38, 0.073)
    for (const h of [0.3, 2.26]) box(frame, side, h, (rear + tip) / 2, 0.061, 0.06, tip - rear)
    for (let i = 0; i < 26; i++) {
      const h = 0.334 + i * 0.073
      g.quad(
        point(-post, h, rear),
        point(post, h, rear),
        point(post, h + 0.037, rear),
        point(-post, h + 0.037, rear),
        mesh
      )
      g.quad(
        point(side, h, rear),
        point(side, h, tip),
        point(side, h + 0.037, tip),
        point(side, h + 0.037, rear),
        mesh
      )
    }
    if (bench) {
      const d = rear + 0.37
      for (const end of [-0.54, 0.54]) {
        support(end, d, 0.418, 0.087)
        box(edge, end, 0.405, d, 0.068, 0.064, 0.462)
      }
      for (let j = 0; j < 5; j++) box(frame, 0, 0.451, d + (j - 2) * 0.09, 1.71, 0.047, 0.08)
      for (const t of [-0.802, 0, 0.802]) {
        for (const e of [-0.157, 0.157]) box(edge, t, 0.535, d + e, 0.039, 0.173, 0.044)
        box(edge, t, 0.635, d, 0.041, 0.04, 0.351)
      }
    }
  } else if (kind === 'stop') {
    // Original bus pictogram and route strips.
    // Offset the face toward the street so the pole stays behind the panel.
    const paper = 0xf3f1e7,
      blue = 0x1f526b
    pole(0x82918e, 1.197, 0.046, 3.55)
    pole(trim, 0.041, 0.076, 0.334)
    box(0xdce3db, 0, 2.583, 0.072, 0.447, 0.856, 0.043)
    const panel = (tone: number, u: number, h: number, d: number, w: number, r: number) => {
      const pt = (offset: number, H: number): V => [
        x + c * (u + offset) - s * d,
        y + h + H,
        z + s * (u + offset) + c * d,
      ]
      g.quad(pt(-w / 2, -r / 2), pt(w / 2, -r / 2), pt(w / 2, r / 2), pt(-w / 2, r / 2), tone)
    }
    panel(blue, 0, 2.771, 0.098, 0.414, 0.444)
    panel(paper, 0, 2.795, 0.105, 0.251, 0.242)
    panel(blue, 0, 2.811, 0.112, 0.196, 0.111)
    for (const sign of [-1, 1]) {
      panel(paper, sign * 0.081, 2.654, 0.105, 0.043, 0.041)
      panel(blue, sign * 0.081, 2.715, 0.112, 0.029, 0.021)
    }
    for (let i = 0; i < 4; i++) {
      panel(i === 0 ? 0xc78946 : blue, -0.157, 2.475 - i * 0.078, 0.105, 0.043, 0.043)
      panel(blue, 0.036, 2.475 - i * 0.078, 0.105, 0.268, 0.022)
    }
  } else if (kind === 'rack') {
    for (const k of [-1, 1]) {
      foot(0x707b7e, 0.34 * k, 0.722, 0.054, 0.054)
      box(0x9eadaf, 0.31 * k, 0.742, 0, 0.11, 0.061, 0.054)
    }
    box(0x89989a, 0, 0.781, 0, 0.556, 0.05, 0.054)
  } else if (kind === 'bin') {
    pole(iron, 0.1, 0.254, 1.42, 10)
    for (const h of [0.09, 0.733, 0.84]) pole(trim, h, 0.293, 0.067, 10)
    pole(0x101719, 0.871, 0.233, 0.02, 10)
    for (let j = 0; j < 10; j++) {
      const b = (j * Math.PI) / 5
      g.box(trim, x + 0.252 * Math.cos(b), y + 0.41, z + 0.252 * Math.sin(b), 0.031, 0.61, 0.064, -b)
    }
  } else {
    pole(iron, 1.637, 0.068, 4.54)
    pole(iron, 0.09, 0.129, 1.25)
    for (const [height, radius] of [
      [0.72, 0.159],
      [3.685, 0.11],
      [3.865, 0.194],
      [4.251, 0.271],
    ])
      pole(trim, height, radius, 0.074)
    light.cyl(0xffe0aa, x, y + 4.058, z, 0.183, 0.334, 0, 0, 8)
    pole(iron, 4.316, 0.154, 0.071)
  }
}
