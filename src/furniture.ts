import lavacaTrees from './data/lavacaTrees.json'
import furniture from './data/furniture.json'
import { avenue } from './avenuePlan'
import type { Batch, V } from './mesh'
import type { Point, World } from './world'

export type Fixture = { kind: 'bench' | 'bin' | 'lamp' | 'rack' | 'stop'; row: number[] }

// Keep the static fixtures in the same streaming cells and daytime/night
// batches as the mapped streets. Ground each support separately on slopes.
export function placeFurniture<
  T extends { fixtures: Fixture[]; trees: (Point | [number, number, number, number, number])[] },
>(w: World, cell: (p: Point) => T) {
  if (!w.buildings.some((b) => b.id === '505265')) return
  for (const kind of ['bench', 'bin', 'lamp', 'rack'] as const)
    for (const row of furniture[kind]) cell([row[0], row[1]]).fixtures.push({ kind, row })
  // OSM node 12421303000, north side of Eighth. The stop faces traffic.
  const p = avenue(-3.77, 559.05)
  cell(p).fixtures.push({ kind: 'stop', row: [...p, 0.313] })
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
    if (material >= 2) {
      const stone = material === 2 ? 0xc4b599 : 0x999994
      for (const end of [-1, 1]) foot(stone, end * width * 0.32, 0.35, 0.21, 0.42)
      box(stone, 0, 0.397, 0, width, 0.144, 0.54)
      if (back) box(stone, 0, 0.665, 0.205, width, 0.41, 0.137, -0.1)
      return
    }
    const finish = material === 1 ? 0xa56c42 : trim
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
  } else if (kind === 'stop') {
    // Uncovered platform with an original bus pictogram and route strips.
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
