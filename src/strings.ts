import * as T from 'three'
import { Batch } from './mesh'

const ivory = 0xebd6a0,
  rose = 0x412217,
  ebony = 0x231917,
  copper = 0xbe823e,
  steel = 0xb8b6a4
const face = 0.049
const hole = 0.336

// A continuous outline, with the upper bout nearest the neck. Sample the
// curves by arc length so the waist and the broad end get the same density.
function outline() {
  const p = new T.Path()
  p.moveTo(0, 0.134)
  p.bezierCurveTo(0.089, 0.134, 0.136, 0.17, 0.136, 0.239)
  p.bezierCurveTo(0.136, 0.28, 0.107, 0.295, 0.109, 0.348)
  p.bezierCurveTo(0.111, 0.394, 0.18, 0.404, 0.18, 0.499)
  p.bezierCurveTo(0.18, 0.582, 0.097, 0.617, 0, 0.617)
  const right = p.getSpacedPoints(64)
  return [
    ...right,
    ...right
      .slice(1, -1)
      .reverse()
      .map((v) => new T.Vector2(-v.x, v.y)),
  ]
}

export function acoustic(g: Batch) {
  const edge = outline()
  const center = new T.Vector2(0, hole)
  const circle = (r: number) => edge.map((p) => p.clone().sub(center).setLength(r).add(center))
  function strip(a: T.Vector2[], z: number, b: T.Vector2[], end: number, ca: number, cb = ca) {
    const start = g.pos.length / 3
    for (let i = 0; i < a.length; i++) {
      g.vertex(a[i].x, a[i].y, z, ca)
      g.vertex(b[i].x, b[i].y, end, cb)
      const x = start + i * 2,
        y = start + ((i + 1) % a.length) * 2
      g.idx.push(x, y, x + 1, y, y + 1, x + 1)
    }
  }
  const inset = (s: number) => edge.map((p) => p.clone().lerp(center, s))
  const rolled = inset(0.013),
    lip = inset(0.028)
  strip(rolled, -0.051, edge, -0.048, ivory)
  strip(edge, -0.048, edge, -0.044, ebony)
  strip(edge, -0.044, edge, 0.041, 0x512817, 0x853e1d)
  strip(edge, 0.041, edge, 0.046, ivory)
  strip(edge, 0.046, rolled, face, ivory)
  strip(rolled, face, lip, face, ebony)
  // Sunburst is part of the vertex paint, including the transition
  // to pale spruce around the rosette. The opening has real thickness.
  const blush = inset(0.19),
    honey = inset(0.41)
  strip(lip, face, blush, face, 0x491710, 0xbd5121)
  strip(blush, face, honey, face, 0xbd5121, 0xf7af4b)
  strip(honey, face, circle(0.065), face, 0xf7af4b, 0xffca74)
  let radius = 0.065
  for (const [next, colour] of [
    [0.063, rose],
    [0.061, ivory],
    [0.058, ebony],
    [0.056, copper],
    [0.055, ivory],
    [0.052, rose],
    [0.048, 0xf3be74],
  ]) {
    strip(circle(radius), face, circle(next), face, colour)
    radius = next
  }
  strip(circle(radius), face, circle(radius), 0.043, rose)
  const back = g.pos.length / 3
  for (const p of rolled) g.vertex(p.x, p.y, -0.051, rose)
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(rolled, []))
    g.idx.push(back + a, back + c, back + b)
  // Orient the inner lining toward the sound cavity. All slanted views
  // through the rosette must meet either the inside ribs or the back.
  const lining = g.pos.length / 3
  for (const p of lip) g.vertex(p.x, p.y, -0.045, 0x20100a)
  for (const [a, b, c] of T.ShapeUtils.triangulateShape(lip, []))
    g.idx.push(lining + a, lining + b, lining + c)
  strip(lip, 0.043, lip, -0.045, 0x1e0e08, 0x110906)
  strip(circle(0.048), 0.043, lip, 0.043, 0x241109)
  // Fingerboard, individually spaced frets, pearl position marks and binding.
  g.add(new T.CylinderGeometry(1, 1, 1, 20), 0x733d22, 0, 0.006, 0.003, 0.026, 0.492, 0.026)
  g.box(ebony, 0, 0.003, 0.031, 0.054, 0.494, 0.012)
  for (const side of [-1, 1]) g.box(ivory, side * 0.027, 0.003, 0.031, 0.0016, 0.494, 0.01)
  const nut = -0.24,
    scale = 0.696
  const fret = (i: number) => nut + scale * (1 - 2 ** (-i / 12))
  for (let j = 1; j <= 20; j++) {
    g.box(steel, 0, fret(j), 0.038, 0.054, 0.0016, 0.002)
    if ([3, 5, 7, 9, 12, 15, 17, 19].includes(j)) {
      for (const x of j === 12 ? [-0.011, 0.011] : [0])
        g.cyl(ivory, x, (fret(j - 1) + fret(j)) * 0.5, 0.037, 0.0036, 0.001, Math.PI / 2)
    }
  }
  g.box(ivory, 0, nut, 0.037, 0.055, 0.005, 0.013)
  g.box(rose, 0, -0.299, 0.014, 0.067, 0.114, 0.029)
  g.box(ebony, 0, -0.3, 0.03, 0.063, 0.106, 0.004)
  g.box(rose, 0, 0.465, 0.054, 0.145, 0.033, 0.012)
  g.box(ivory, 0, 0.456, 0.062, 0.071, 0.004, 0.005)
  for (let j = 0; j < 6; j++) {
    const x = (j - 2.5) * 0.0085,
      side = Math.sign(x)
    const y = -0.264 - (j % 3) * 0.031
    g.cyl(steel, side * 0.022, y, 0.035, 0.005, 0.013, Math.PI / 2)
    g.cyl(steel, side * 0.038, y, 0.017, 0.0025, 0.021, 0, Math.PI / 2)
    g.oval(ivory, side * 0.049, y, 0.017, 0.006, 0.01, 0.005)
    g.cyl(ivory, x, 0.472, 0.061, 0.003, 0.005, Math.PI / 2)
    const line = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number) => {
      const delta = new T.Vector3(x1 - x0, y1 - y0, z1 - z0)
      const r = new T.Euler().setFromQuaternion(
        new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), delta.clone().normalize()),
        'YXZ'
      )
      g.add(
        new T.CylinderGeometry(1, 1, 1, 6, 1, true),
        j < 3 ? 0xe7b060 : steel,
        (x0 + x1) * 0.5,
        (y0 + y1) * 0.5,
        (z0 + z1) * 0.5,
        0.00072,
        delta.length(),
        0.00072,
        r.x,
        r.y,
        r.z
      )
    }
    line(side * 0.022, y, 0.039, x, nut, 0.044)
    line(x, nut, 0.044, x, 0.456, 0.065)
    line(x, 0.456, 0.065, x, 0.472, 0.063)
  }
}
