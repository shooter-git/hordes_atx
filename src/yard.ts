import { MeshStandardMaterial, DoubleSide } from 'three'
import { Batch, type V } from './mesh'
import { wall } from './frontage'
import { countyPoint as p, recreation } from './civicGrade'

const [west, north, east, south, top, floor] = recreation
const span = east - west,
  depth = south - north,
  center = (east + west) / 2
const frame = 0xd8cfb9,
  edge = 0x887f70,
  steel = 0xb9b5a6

// Independent transparent draw. Filter the two wire families analytically
// toward their mean coverage when multiple diamonds land on one pixel.
const wire = new MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.78,
  metalness: 0.35,
  side: DoubleSide,
  transparent: true,
  depthWrite: false,
  forceSinglePass: true,
})
wire.customProgramCacheKey = () => 'yard-wire-v2'
wire.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec2 vWire;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
    #include <begin_vertex>
    vWire=vec2(uv.x+uv.y,uv.x-uv.y)/.094;
  `
    )
  shader.fragmentShader =
    'varying vec2 vWire;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 pitch=clamp(fwidth(vWire),vec2(.0001),vec2(1.));
    vec2 a=vWire+.037-.5*pitch, b=a+pitch;
    vec2 coverage=((floor(b)-floor(a))*.074+min(fract(b),.074)-min(fract(a),.074))/pitch;
    coverage=clamp(coverage,0.,1.);
    diffuseColor.a=1.-(1.-coverage.x)*(1.-coverage.y);
    sheer=diffuseColor.a;
  `
    )
}
function sides(g: Batch) {
  return [
    wall(g, p(west, north), p(west, south), floor),
    wall(g, p(west, south), p(east, south), floor),
    wall(g, p(east, south), p(east, north), floor),
    wall(g, p(east, north), p(west, north), floor),
  ]
}
export function wirePanels() {
  const g = new Batch()
  const at = (u: number, v: number): V => {
    const [x, z] = p(u, v)
    return [x, top, z]
  }
  g.quad(at(west, north), at(west, south), at(east, south), at(east, north), 0x9b9b93, depth, span)
  for (const f of sides(g)) {
    const { length: l, at } = f,
      h = top - floor
    g.quad(at(0, 0, 0), at(l, 0, 0), at(l, h, 0), at(0, h, 0), 0x84847e, l, h)
  }
  return g
}
export function yardMesh() {
  const m = wirePanels().mesh(wire)
  m.castShadow = false
  return m
}
export function recreationFrame(g: Batch, near: boolean) {
  const { box } = wall(g, p(west, south), p(east, south), 0)
  box(0xb4ae9e, span / 2, floor - 0.095, -depth / 2, span, 0.19, depth)
  const slab = wall(g, p(west, south), p(east, south), floor + 0.002)
  g.quad(slab.at(0, 0, 0), slab.at(span, 0, 0), slab.at(span, 0, -depth), slab.at(0, 0, -depth), 0xb6b2a4)
  const u = 12000
  g.uv.splice(-8, 8, u, 0, u + span, 0, u + span, depth, u, depth)
  // A few dull expansion joints on the slab. Sport and line paint are unconfirmed.
  if (near) {
    for (let i = 1; i < 8; i++) box(0x867f71, (i * span) / 8, floor, -depth / 2, 0.018, 0.009, depth)
    for (let i = 1; i < 5; i++) box(0x867f71, span / 2, floor, (-i * depth) / 5, span, 0.009, 0.018)
  }
  const h = top - floor
  for (const [i, f] of sides(g).entries()) {
    const n = i % 2 ? 8 : 5,
      l = f.length,
      bay = l / n
    f.box(steel, f.m, h / 2, 0, l, 0.082, 0.103)
    for (const y of [0.12, h - 0.09]) f.box(frame, f.m, y, 0, l, 0.18, 0.15)
    for (let j = 0; j < n; j++) {
      const t = j * bay
      f.box(frame, t, h / 2, 0, 0.136, h, 0.14)
      if (!near) continue
      f.box(edge, t, 0.12, 0, 0.21, 0.24, 0.21)
      f.plate(steel, t, h / 2, 0.074, 0.042, h - 0.29)
      if (j === 0 || j === 1 || j === n - 1 || j === n - 2) {
        const up = j === 1 || j === n - 1
        f.box(
          steel,
          t + 0.5 * bay,
          h / 2,
          -0.03,
          Math.hypot(bay, h - 0.22),
          0.066,
          0.069,
          0,
          (up ? 1 : -1) * Math.atan2(h - 0.22, bay)
        )
      }
    }
  }
  // Sixteen transverse spans. Alternate braces form an open-web truss.
  const truss = wall(g, p(center, north), p(center, south), 0)
  for (let j = 1; j < 16; j++) {
    const d = ((j - 8) * span) / 16
    truss.box(frame, depth / 2, top - 0.066, d, depth, 0.116, 0.093)
    if (!near) continue
    truss.box(steel, depth / 2, top - 0.55, d, depth, 0.075, 0.076)
    const run = depth / 16
    for (let k = 0; k < 16; k++) {
      const a = k * run,
        b = a + run,
        y = top - (k % 2 ? 0.55 : 0.066),
        Y = top - (k % 2 ? 0.066 : 0.55)
      g.quad(
        truss.at(a, y - 0.033, d),
        truss.at(b, Y - 0.033, d),
        truss.at(b, Y + 0.033, d),
        truss.at(a, y + 0.033, d),
        steel
      )
    }
  }
  for (let i = 1; i < 5; i++) box(edge, span / 2, top - 0.154, (-depth * i) / 5, span, 0.07, 0.081)
}
