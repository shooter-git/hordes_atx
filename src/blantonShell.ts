import * as T from 'three'
import { paint, random } from './mesh'
import { petal } from './blantonPlan'
import { finish } from './weathering'
import { skyGlsl, skyUniforms } from './skyLight'

// The canopies at the Blanton Museum are thin shells pierced with thousands of
// round holes. The holes of one panel of twelve are drawn once into a small
// picture, laid out by the way round the shell and the way up it, so a shell
// needs no more corners than a plain one. From far off, where a hole is less
// than a pixel, the shell takes on some of the sky behind it instead.
export const panels = 12
const across = 256,
  up = 640
/** The way up the shell from its collar at every corner of the profile. */
export const reach = (() => {
  const first = petal.profile.findIndex(([, y]) => y === petal.collar)
  let s = 0
  const out = petal.profile.map(() => 0)
  for (let i = first + 1; i < out.length; i++) {
    const [[r, y], [R, Y]] = [petal.profile[i - 1], petal.profile[i]]
    out[i] = s += Math.hypot(R - r, Y - y)
  }
  for (let i = first - 1; i >= 0; i--) out[i] = out[i + 1] - (petal.profile[i + 1][1] - petal.profile[i][1])
  return out
})()
const length = reach[reach.length - 1]
/** The radius at a way up the shell. */
function wide(s: number) {
  const i = Math.max(1, reach.findIndex((v) => v >= s)),
    k = (s - reach[i - 1]) / (reach[i] - reach[i - 1])
  return petal.profile[i - 1][0] + (petal.profile[i][0] - petal.profile[i - 1][0]) * k
}
/** The holes of one panel: across it from 0 to 1, up it in metres, and their radius. */
export function holes() {
  const rng = random(20230513),
    out: [number, number, number][] = []
  for (let s = 0.42; s < length - 0.09; ) {
    const t = s / length,
      gap = 0.29 - 0.135 * Math.min(1, t * 1.25),
      arc = (2 * Math.PI * wide(s)) / panels,
      n = Math.max(1, Math.floor((arc - 0.04) / gap))
    for (let k = 0; k < n; k++) {
      if (t < 0.22 && rng() > 0.35 + t * 3) continue
      const r = [0.016, 0.026, 0.026, 0.037][Math.floor(rng() * 4)] * (0.82 + 0.3 * t)
      out.push([(k + 0.5 + (rng() - 0.5) * 0.26) / n, s + (rng() - 0.5) * gap * 0.24, r])
    }
    s += gap * 0.92
  }
  return out
}
function picture() {
  const data = new Uint8Array(across * up)
  for (const [u, s, r] of holes()) {
    const w = (2 * Math.PI * wide(s)) / panels / across,
      h = length / up,
      [x, y] = [u * across, (s / length) * up]
    for (let j = Math.max(0, Math.floor(y - r / h - 1)); j <= Math.min(up - 1, y + r / h + 1); j++)
      for (let i = Math.floor(x - r / w - 1); i <= x + r / w + 1; i++) {
        const from = Math.hypot((i + 0.5 - x) * w, (j + 0.5 - y) * h),
          v = Math.max(0, Math.min(1, 0.5 + (r - from) / Math.max(w, h)))
        const k = j * across + ((i + across) % across)
        data[k] = Math.max(data[k], v * 255)
      }
  }
  const t = new T.DataTexture(data, across, up, T.RedFormat)
  t.wrapS = T.RepeatWrapping
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.generateMipmaps = true
  t.anisotropy = 4
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}
let shell: T.Material | undefined
/** One material for every canopy. Its texture is made when the first is drawn. */
export function pierced() {
  if (shell) return shell
  const m = finish(paint.clone()),
    map = { value: picture() }
  m.customProgramCacheKey = () => 'pierced-shell-v1'
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, skyUniforms, { holes: map })
    s.vertexShader = 'varying vec2 vShell; varying vec3 vPlace;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvShell=uv; vPlace=(modelMatrix*vec4(transformed,1.)).xyz;')
    s.fragmentShader =
      'uniform sampler2D holes; varying vec2 vShell; varying vec3 vPlace;\n' +
      skyGlsl +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
    float open=texture2D(holes,vec2(vShell.x,vShell.y/${length.toFixed(3)})).r;
    if(vShell.y<.1||vShell.y>${(length - 0.03).toFixed(3)})open=0.;
    if(open>.7)discard;
    // The joints between the panels, and the collar on the stem.
    vec2 fine=max(fwidth(vShell),vec2(1e-5));
    float joint=abs(fract(vShell.x+.5)-.5);
    float line=(1.-smoothstep(.0,1.5,joint/fine.x))*(1.-smoothstep(.02,.09,fine.x))*step(.0,vShell.y);
    line=max(line,(1.-smoothstep(.012,.02+fine.y,abs(vShell.y)))*.8);
    diffuseColor.rgb*=1.-.3*line;`
        )
        .replace(
          '#include <opaque_fragment>',
          `vec3 through=normalize(vPlace-cameraPosition);
    outgoingLight=mix(outgoingLight,mix(hazeEdge*.3,clearSky(through),smoothstep(-.02,.12,through.y)),smoothstep(.0,.7,open));
    #include <opaque_fragment>`
        )
  }
  return (shell = m)
}
