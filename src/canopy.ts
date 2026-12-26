import { dropAfterUpload } from './device'
import * as T from 'three'
import { random } from './mesh'
import { waterlooCleared } from './waterlooPlan'
import { rowCleared } from './raineyRowPlan'
import { raineyCleared } from './raineyTowersPlan'
import { siteCleared } from './worksPlan'
import square from './data/square.json'
import type { Point } from './world'

// x, z, height estimate, spread, OSM node (zero for a local canopy peak).
export const crowns = square.crowns as [number, number, number, number, number][]
export const keepCityTree = ([x, z]: Point) =>
  !raineyCleared([x, z]) && !rowCleared([x, z]) && !waterlooCleared([x, z]) && !siteCleared(x, z) &&
  // Two City canopy centres fall inside the newer surveyed walls.
  !(x === -509.2 && z === 69.5) && !(x === -476.9 && z === 60.9) &&
  // This crown point sits in the middle of City driveway 546456.
  !(x === -519.9 && z === 31) &&
  // Three trees from the creek banks would stand up through the street decks.
  !(x === -1088.7 && z === 449.8) && !(x === -1041.2 && z === 940.3) && !(x === -1086.1 && z === 672.3) &&
  (Math.abs(x) > 260 || Math.abs(z) > 280 || !square.remove.some(([a, b]) => a === x && b === z))

// Pack three crown height bands and ambient occlusion into a single map.
// A tilted winter sun displaces each layer by a different distance.
const edge = 768,
  extent = 576
export function crownMask() {
  const pixels = new Uint8Array(edge * edge * 4)
  const rng = random(9112)
  for (const [x, z, h, w] of crowns) {
    const channel = h < 9 ? 0 : h < 14 ? 1 : 2
    const a = ((x + 320) * edge) / extent,
      b = ((z + 288) * edge) / extent
    const radius = (w * edge) / extent
    const dab = (u: number, v: number, size: number, strength: number, k: number) => {
      for (let j = Math.max(0, Math.floor(v - size)); j < Math.min(edge, v + size); j++) {
        for (let i = Math.max(0, Math.floor(u - size)); i < Math.min(edge, u + size); i++) {
          const r = ((i + 0.5 - u) ** 2 + (j + 0.5 - v) ** 2) / (size * size)
          if (r > 1) continue
          const offset = 4 * (j * edge + i) + k
          pixels[offset] = Math.max(pixels[offset], strength * Math.min(1, (1 - r) * 1.9))
        }
      }
    }
    dab(a, b, radius * 1.69, 153, 3)
    dab(a, b, radius * 0.56, 249, 3)
    dab(a, b, radius * 0.85, 161, channel)
    for (let i = 0; i < 21; i++) {
      const angle = i * 2.4,
        distance = radius * Math.sqrt(rng()) * 1.17
      dab(
        a + Math.sin(angle) * distance,
        b + Math.cos(angle) * distance,
        radius * (0.22 + 0.44 * rng()),
        146 + 108 * rng(),
        channel
      )
    }
  }
  const map = new T.DataTexture(pixels, edge, edge)
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return dropAfterUpload(map)
}
export const squareSun = { value: new T.Vector3(0, 1, 0) }
let atlas: T.DataTexture | undefined
export function canopyLight(s: T.WebGLProgramParametersWithUniforms) {
  s.uniforms.canopy = { value: (atlas ??= crownMask()) }
  s.uniforms.squareSun = squareSun
  s.vertexShader =
    'varying vec2 gardenSite;\n' +
    s.vertexShader.replace(
      '#include <begin_vertex>',
      `
 #include <begin_vertex>
 gardenSite=position.xz;
 `
    )
  s.fragmentShader =
    'varying vec2 gardenSite; uniform vec3 squareSun; uniform sampler2D canopy;\n' +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
 vec2 courtUv=(gardenSite+vec2(320.,288.))/576.;
 if(all(greaterThan(courtUv,vec2(0.))) && all(lessThan(courtUv,vec2(1.)))){
    vec2 slope=squareSun.xz/(576.*max(.26,squareSun.y));
    float coverSmall=texture2D(canopy,courtUv+slope*4.5).r;
    float coverMid=texture2D(canopy,courtUv+slope*7.5).g;
    float coverLarge=texture2D(canopy,courtUv+slope*11.5).b;
    float blocked=max(coverSmall,max(coverMid,coverLarge));
    float ambient=texture2D(canopy,courtUv).a;
    float shade=blocked*smoothstep(.0,.21,squareSun.y);
    outgoingLight*=mix(vec3(1.),vec3(.46,.54,.63),shade)*(1.-.27*ambient);
 }
 #include <opaque_fragment>
 `
    )
}
