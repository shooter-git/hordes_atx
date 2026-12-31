// What the Brood has made of the building: tissue over the floor and up the
// walls, a web strung under the ceiling, roots to every sac, and the growth
// round the street door that tells you which lobby is taken. Grown to fit each
// room from its own measurements, one mesh and one draw for the lot, and lit
// by what travels along it from the core. See docs/brood.md.
import * as T from 'three'
import { nightLight, noLamp, type ActorLight } from '../actorLight'
import { lobbyY, type Access } from '../sim'
import { heart, nest, type Sac } from './broodMind'
import { hearth, hearthLight, hearthVertex } from './flesh'
import { skinDetail } from './model'

export type LairUniforms = {
  /** Its own clock, seconds. */
  beat: { value: number }
  /** How strong the light in it is. */
  glow: { value: number }
  /** 0 alive, 1 long dead: sunken, dry and dark. */
  wilt: { value: number }
  /** 0 calm, 1 heaving: a birth, a cry, a new stage. */
  heave: { value: number }
  /** Where on the floor a blow is about to land: from (x, z), and the way it reaches from there (nothing for a ring), in the room's metres. */
  mark: { value: T.Vector4 }
  /** How wide that is either side, how bright, and how far it has come, 0 to 1. */
  threat: { value: T.Vector3 }
}

const vertex = `
uniform vec4 hearth;
varying vec3 vHearth;
attribute vec3 grown;
uniform float beat, wilt, heave;
varying vec3 vGrown;
varying vec3 vPlace;
varying vec2 vMetre;
`
// grown: how thick it is here, how far along from the core (metres), and what it is: flesh 0, net 1, cord 2, sac 3.
const swell = `
#include <begin_vertex>
vGrown = grown;
vPlace = position;
// Laid over floor, mound, wall and ceiling alike, with no seam and little stretch.
vMetre = vec2(position.x - .55 * position.y * tanh(position.x * .4), position.z - .81 * position.y);
// Cords and sacs carry their own, wound round them.
if (grown.z > 1.5) vMetre = grown.z > 2.5 ? uv : vec2(uv.x * 1.5 + uv.y * .45, uv.y * .62);
float wave = sin(beat * 1.35 - grown.y * .75);
transformed += normal * (.012 + .045 * grown.x) * wave * (1. + 1.6 * heave) * (1. - wilt);
transformed -= normal * .05 * grown.x * wilt;
if (grown.z > .5 && grown.z < 1.5) transformed.y += (.03 * wave + .05 * heave * sin(beat * 9. + grown.y * 2.)) * (1. - wilt) - .55 * wilt * sin(3.14159 * clamp(1. - grown.x, 0., 1.)) * .6;
`
const head = `
uniform vec4 hearth;
varying vec3 vHearth;
uniform sampler2D skin;
uniform float beat, glow, wilt;
uniform vec4 mark;
uniform vec3 threat;
const float raw = 0.;
varying vec3 vPlace;
varying vec3 vGrown;
varying vec2 vMetre;
uniform sampler2D actorLamps;
uniform float actorNight;
// No sine: a compiler may round one two ways at a cell's two sides, and the cells show.
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float cell(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// Two lattices at odds, so neither one's squares show.
float grain(vec2 p) { return clamp(.5 + .72 * (cell(p) + cell(mat2(.79, .61, -.61, .79) * p * 1.17 + 17.3) - 1.), 0., 1.); }
float ridge(vec2 p) { return 1. - abs(2. * grain(p) - 1.); }
float cord, fine, along;
vec4 tile;
`
const colour = `
#include <color_fragment>
vec2 m = vMetre + .16 * vec2(grain(vMetre * 2.1), grain(vMetre * 2.1 + 9.));
cord = pow(ridge(m * 1.15), 3.);
fine = pow(ridge(m * 3.1 + 5.), 4.);
tile = texture2D(skin, vMetre * .55);
float net = step(.5, vGrown.z) * step(vGrown.z, 1.5), sac = step(2.5, vGrown.z);
float body = vGrown.x * 1.25 + (.42 * cord + .22 * fine + .3 * (texture2D(skin, vMetre * .19).a - .5)) * smoothstep(0., .22, vGrown.x) - .3 * wilt;
// Flesh thins to fingers at its edge; the net is cords, closing up over the mass.
float keep = mix(body - .34, max(cord - .52 + .62 * vGrown.x, fine - .60 + .55 * vGrown.x) - .12 * wilt, net);
if (vGrown.z > 1.5) keep = .3;
// Between its cords near the mass, a skin gone nearly black.
float film = net * smoothstep(.02, -.03, keep);
if (keep + net * (.03 + .75 * vGrown.x) < 0.) discard;
float lip = (1. - smoothstep(0., .14, keep)) * (1. - film);
float patchy = grain(vMetre * .55 + 3.) * .65 + grain(vMetre * 1.7) * .35;
// Skin, bruise and raw, as the mass itself is.
vec3 meat = mix(vec3(.150, .062, .056), vec3(.265, .128, .106), smoothstep(.2, .85, tile.b));
meat = mix(meat, vec3(.050, .020, .036), smoothstep(.45, .72, patchy) * .8);
meat = mix(meat, mix(vec3(.035, .007, .008), vec3(.120, .028, .022), tile.b), smoothstep(.40, .28, patchy) * .85);
meat = mix(meat, vec3(.235, .118, .098), cord * .5 + .2 * fine);
meat = mix(meat, vec3(.130, .064, .054), net * .7);
meat *= 1. - .8 * film;
meat = mix(meat, vec3(.170, .058, .040) * (.6 + .6 * tile.b) * (1. - .6 * cord), sac * .85);
meat *= mix(1., .55, lip);
diffuseColor.rgb = mix(meat, vec3(dot(meat, vec3(.35, .5, .15))) * vec3(.95, .88, .78), wilt * .7);
along = pow(.5 + .5 * sin(vGrown.y * 1.05 - beat * 1.7), 9.);
`
const light = `
// The core's light, handed along the cords in slow pulses, and soaking through near it.
float close = exp(-vGrown.y * .34);
vec3 ember = vec3(1., .47, .13);
// Only down the middle of each cord, as a lamp through a finger.
float vein = pow(ridge(m * 1.15), 13.) + .45 * pow(ridge(m * 3.1 + 5.), 15.);
outgoingLight += ember * glow * vein * (along * .95 + .05) * (.30 + .55 * close) * (1. - .6 * net) * (1. - wilt);
// The cords light up where it is about to strike, running out from it.
if (threat.y > 0. && vPlace.y < 2.2) {
  vec2 off = vPlace.xz - mark.xy;
  float span = dot(mark.zw, mark.zw);
  float ring = span > 0. ? threat.x : threat.x * max(.05, threat.z);
  if (span > 0.) off -= mark.zw * clamp(dot(off, mark.zw) / span, 0., threat.z);
  // It follows the cords, so its edge is as ragged as they are; what is lit is what will be hit.
  float rim = (length(off) - ring) / .45 + .9 * (grain(vMetre * 1.9 + 4.) - .5);
  float within = 1. - smoothstep(-.7, .5, rim);
  float lines = pow(ridge(m * 1.15), 4.) + .6 * pow(ridge(m * 3.1 + 5.), 4.);
  outgoingLight += vec3(1., .42, .10) * threat.y * within * (.035 + 1.25 * lines) * (.55 + .6 * tile.b) * (1. - wilt);
}
vec3 rayOut = normalize(vViewPosition);
// To a thermal camera (src/heatShade.ts) it is a body too, coldest at its fingers' ends.
#ifdef HEAT
if (heatOn.x > 0.) heat = heatBody(clamp(glow, 0., 1.) * (.12 + .62 * close + .30 * vein + .40 * sac + .12 * along) * (.75 + .35 * tile.b) * (1. - wilt));
#endif
// Far off the cords are finer than a pixel: the same light, spread over the flesh.
float afar = smoothstep(16., 60., length(vViewPosition));
outgoingLight += ember * glow * afar * (.10 + .20 * along) * (1. - net) * (1. - sac) * smoothstep(.0, .5, vGrown.x) * (1. - wilt);
// A sac has a lamp behind it, and something in the way that turns over.
float turning = grain(vMetre * 2.1 + vec2(.21 * beat, .5 * sin(beat * .31)));
float shadowed = smoothstep(.38, .60, turning) * (1. - .6 * afar);
float full = pow(max(dot(rayOut, normal), 0.), 1.6);
outgoingLight += ember * vec3(1., .74, .6) * glow * sac * (.05 + .95 * full) * (1. - .93 * shadowed) * (1. - .75 * cord) * (.55 + .6 * tile.b) * (.62 + .22 * sin(beat * 1.35 - vGrown.y)) * (1. - wilt);
float rimmed = pow(1. - abs(dot(rayOut, normal)), 3.);
outgoingLight += rimmed * .14 * (reflectedLight.indirectDiffuse + ember * glow * .10) * (1. - .7 * wilt);
`

export function tissue(actors: ActorLight) {
  const u: LairUniforms = { beat: { value: 0 }, glow: { value: 1 }, wilt: { value: 0 }, heave: { value: 0 }, mark: { value: new T.Vector4() }, threat: { value: new T.Vector3() } }
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.34, metalness: 0 })
  mat.customProgramCacheKey = () => 'brood-tissue-v12'
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u, { skin: skinDetail(), hearth })
    actors.lend(s.uniforms)
    s.vertexShader = vertex + s.vertexShader.replace('#include <begin_vertex>', swell).replace('#include <project_vertex>', '#include <project_vertex>' + hearthVertex)
    s.fragmentShader =
      head +
      s.fragmentShader
        .replace('#include <color_fragment>', colour)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(.20 + .34 * tile.a + .35 * wilt, .1, 1.);')
        .replace('#include <normal_fragment_maps>', `vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), r1 = cross(sy, normal), r2 = cross(normal, sx);
float det = dot(sx, r1), rise = (.055 * cord + .022 * fine) * (1. - smoothstep(14., 34., length(vViewPosition)));
normal = normalize(abs(det) * normal - sign(det) * (dFdx(rise) * r1 + dFdy(rise) * r2));
normal = normalize(normal + tbnLess(tile.rg * 2. - 1.) * .65);`)
        .replace('void main() {', 'vec3 tbnLess(vec2 n) { vec3 a = normalize(cross(vec3(0., 1., .01), vec3(.3, .1, 1.))); return a * n.x + cross(a, vec3(0., 0., 1.)) * n.y; }\nvoid main() {')
        .replace('#include <opaque_fragment>', light + hearthLight + nightLight.replace(noLamp, ''))
  }
  return { material: mat, uniforms: u }
}

type Fold = (u: number, v: number) => { p: T.Vector3; thick: number; along: number; uv: readonly [number, number] }
/** Sheets and cords gathered into one geometry. */
export class Growth {
  private readonly pos: number[] = []
  private readonly uv: number[] = []
  private readonly grown: number[] = []
  private readonly idx: number[] = []
  sheet(nu: number, nv: number, fold: Fold, net = 0, closed = false) {
    const base = this.pos.length / 3
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const q = fold(i / nu, j / nv)
        this.pos.push(q.p.x, q.p.y, q.p.z)
        this.uv.push(...q.uv)
        this.grown.push(q.thick, q.along, net)
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = base + j * (nu + 1) + i,
          b = a + 1,
          c = a + nu + 1,
          d = c + 1
        // Nothing where all four corners are bare.
        if ([a, b, c, d].every((k) => this.grown[k * 3] <= 0)) continue
        this.idx.push(a, c, b, b, c, d)
      }
    void closed
  }
  /** A cord through some points, thick at both ends. */
  cord(points: T.Vector3[], r0: number, r1: number, along: number, seed: number, segments = 10) {
    const curve = new T.CatmullRomCurve3(points),
      n = 8,
      base = this.pos.length / 3
    const frames = curve.computeFrenetFrames(segments, false)
    const long = curve.getLength()
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        c = curve.getPoint(t),
        waist = 0.55 + 0.45 * (2 * t - 1) ** 2,
        r = (r0 + (r1 - r0) * t) * waist * (1 + 0.28 * Math.sin(seed * 3.1 + i * 2.3))
      for (let j = 0; j <= n; j++) {
        const a = (j / n) * Math.PI * 2
        const o = c.clone().addScaledVector(frames.normals[i], Math.cos(a) * r).addScaledVector(frames.binormals[i], Math.sin(a) * r)
        this.pos.push(o.x, o.y, o.z)
        this.uv.push((j / n) * r * 6 + seed, t * long)
        this.grown.push(0.75, along + t * long, 2)
      }
    }
    for (let i = 0; i < segments; i++)
      for (let j = 0; j < n; j++) {
        const a = base + i * (n + 1) + j,
          b = a + 1,
          c = a + n + 1,
          d = c + 1
        this.idx.push(a, c, b, b, c, d)
      }
  }
  /** A full sac hanging from a point, with its light inside. */
  sac(at: T.Vector3, r: number, along: number, seed: number) {
    const w = 14,
      h = 10
    this.sheet(w, h, (u, v) => {
      const a = u * Math.PI * 2,
        b = v * Math.PI,
        lump = 1 + 0.09 * Math.sin(a * 2 + seed) * Math.sin(b * 2) + 0.06 * Math.sin(a * 3 - seed)
      // Drawn out at the neck, heavy at the foot.
      const wide = Math.sin(b) * (0.62 + 0.5 * v) * lump
      return { p: new T.Vector3(at.x + Math.sin(a) * wide * r, at.y - r * (1 - Math.cos(b)) * 1.25, at.z + Math.cos(a) * wide * r), thick: 1, along, uv: [Math.abs(u * 2 - 1) * 2 * r + seed, v * 3 * r] }
    }, 3)
  }
  /** Pressed flat against the walls of a room this wide and deep. */
  build(w = Infinity, d = Infinity) {
    for (let i = 0; i < this.pos.length; i += 3) {
      this.pos[i] = T.MathUtils.clamp(this.pos[i], -w / 2 + 0.01, w / 2 - 0.01)
      this.pos[i + 2] = T.MathUtils.clamp(this.pos[i + 2], -d / 2 + 0.01, d / 2 - 0.01)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setAttribute('grown', new T.Float32BufferAttribute(this.grown, 3))
    g.setIndex(this.idx)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    return g
  }
}

const noise = (seed: number) => {
  const h = (x: number, y: number) => {
    const s = Math.sin(x * 127.1 + y * 311.7 + seed * 17.3) * 43758.5453
    return s - Math.floor(s)
  }
  return (x: number, y: number) => {
    const i = Math.floor(x),
      j = Math.floor(y),
      f = x - i,
      g = y - j,
      u = f * f * (3 - 2 * f),
      v = g * g * (3 - 2 * g)
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v
  }
}
const step = T.MathUtils.smoothstep

/** The inside, in world space about the room's own origin. */
export function lobbyGrowth(r: Access, sacs: Sac[], seed: number) {
  const g = new Growth(),
    n = noise(seed % 97),
    c = heart(r),
    hw = r.w / 2 - 0.06,
    front = r.z + r.d / 2,
    back = r.z - r.d / 2 + 0.05,
    base = lobbyY(r, c.z)
  const at = (x: number, y: number, z: number) => new T.Vector3(x - r.x, y - r.y, z - r.z)
  // The stairs are draped, not followed: a slope just over their edges.
  const ramp = (z: number) => {
    const t = T.MathUtils.clamp((r.z - r.d * 0.1 - z) / (r.d * 0.4 - 1), 0, 1)
    return r.y + 1.8 * t + 0.035
  }
  const top = r.y + nest.ceiling
  // One skin from under the mass outward: over the floor, up the wall where it
  // meets one, and back in under the ceiling where that stops it.
  g.sheet(64, 30, (u, v) => {
    const a = u * Math.PI * 2,
      dx = Math.sin(a),
      dz = Math.cos(a) // toward the street door at 0
    const lobes = 0.55 + 0.9 * n(Math.cos(a) * 2.3 + 5, Math.sin(a) * 2.3 + 5) + 0.35 * n(Math.cos(a) * 6 + 2, Math.sin(a) * 6 + 2)
    const sideways = Math.abs(dx)
    let long = (3.6 + 5.6 * sideways ** 1.5 + (dz < 0 ? 3 : 0.6)) * lobes
    if (dz > 0.8) long = Math.min(long, r.d * 0.5)
    const s = 1.0 + v * long
    let x = c.x + dx * s,
      z = c.z + dz * s,
      y = Math.max(ramp(Math.max(z, back)), 0)
    // Heaped against the mass, whose own foot is level.
    y = y + (base + 0.26 - y) * (1 - step(s, 1.5, 3.5)) + 0.16 * (1 - v) * n(x * 1.4, z * 1.4)
    let thick = (1 - v) ** 0.8
    const over = Math.abs(x - r.x) - hw,
      under = back - z
    if (over > 0) {
      x = r.x + Math.sign(x - r.x) * (hw - 0.05 * thick)
      y += over * 1.15
    } else if (under > 0) {
      z = back + 0.05 * thick
      y += under * 1.6
      // Round the roof door, not across it.
      const gap = Math.abs(x - r.x)
      if (gap < 2 && y < r.y + 1.8 + 3.5) thick *= step(gap, 1.45, 2)
    }
    if (y > top) {
      const more = y - top
      y = top
      if (over > 0) x -= Math.sign(x - r.x) * more
      else z += more
    }
    if (z > front - 1.2) thick = 0
    // The way in and up stays thin underfoot.
    return { p: at(x, y, z), thick, along: s, uv: [a * 2.4 + dx * s * 0.35, s] }
  })
  // The web, wall to wall, sagging, thickest over the mass.
  const near = c.z - 1.6,
    reach = Math.min(front - 1.6, r.z + r.d * 0.36)
  g.sheet(20, 22, (u, v) => {
    const x = r.x + (u * 2 - 1) * hw,
      z = near + v * (reach - near),
      d = Math.hypot(x - c.x, z - c.z)
    const sag = 0.42 * Math.sin(u * Math.PI) * (0.5 + n(x * 0.6, z * 0.6)),
      edge = step(v, 1, 0.72)
    return { p: at(x, top - sag, z), thick: Math.max(0.02, 1 - d / 9) * (0.25 + 0.75 * edge) + 0.18 * Math.abs(u * 2 - 1) ** 3, along: 3 + d, uv: [x, z] }
  }, 1)
  // Cords from the crown to the web, the walls and down onto the stairs.
  const crown = (k: number) => at(c.x + 0.4 * Math.sin(k), base + 2.9 + 0.5 * n(k, 1), c.z + 0.35 * Math.cos(k))
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + 0.3 * n(i, 3),
      far = 2.6 + 3.8 * n(i, 7)
    const x = T.MathUtils.clamp(c.x + Math.sin(a) * far * 1.25, r.x - hw, r.x + hw),
      z = Math.max(back, c.z + Math.cos(a) * far)
    const end = at(x, top - 0.1, z),
      from = crown(a)
    const mid = from.clone().lerp(end, 0.55)
    mid.y -= 0.5 + 0.5 * n(i, 11)
    g.cord([from, mid, end], 0.13 + 0.08 * n(i, 5), 0.07, 2, i)
  }
  for (let i = 0; i < 9; i++) {
    // Fallen from the web: loose ends hanging over the floor of the hall.
    const x = r.x + (n(i, 21) * 2 - 1) * hw * 0.8,
      z = near + (0.25 + 0.7 * n(i, 23)) * (reach - near)
    if (Math.abs(x - r.x) < 0.8) continue
    const long = 0.7 + 1.5 * n(i, 29)
    g.cord([at(x, top - 0.2, z), at(x + 0.12, top - 0.2 - long * 0.5, z + 0.1), at(x - 0.05, top - 0.2 - long, z)], 0.05, 0.022, 5, i + 40, 6)
  }
  for (const [i, s] of sacs.entries()) {
    const q = at(s.x, s.y, s.z)
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i
      const end =
        s.on === 'web'
          ? at(s.x + Math.cos(a) * 0.8, top - 0.12, s.z + Math.sin(a) * 0.8)
          : at(s.x + s.side * 0.3, s.y + Math.cos(a) * (0.7 + 0.8 * n(i, k)), s.z + Math.sin(a) * (0.8 + 0.9 * n(k, i)))
      const from = q.clone().add(new T.Vector3(0, s.r * 0.95, 0))
      g.cord([from, from.clone().lerp(end, 0.5).add(new T.Vector3(-s.side * 0.12, 0.08, 0)), end], 0.055, 0.075, 4 + 0.5 * i, i * 5 + k, 6)
    }
  }
  // Round the street door, inside: hanging from the head of it, clear of the way out.
  g.sheet(18, 8, (u, v) => {
    const x = (u * 2 - 1) * 3.1,
      drop = (0.7 + 1.7 * Math.abs(u * 2 - 1) ** 1.6) * (0.6 + 0.8 * n(u * 9, 4))
    return { p: at(r.x + x, r.y + 4.4 - v * (1.35 + drop), front - 0.22 - 0.1 * n(u * 6, v * 5)), thick: (1 - v) * 0.8, along: 9 + v * 2, uv: [x, v * 3] }
  })
  return g.build(r.w, r.d)
}

/**
 * The outside: over the street door and back onto the wall behind it, with a
 * lip across the pavement. In the door's own frame: out toward +z.
 */
export function doorGrowth(seed: number) {
  const g = new Growth(),
    n = noise((seed % 89) + 3)
  g.sheet(30, 26, (u, v) => {
    const x = (u * 2 - 1) * 3.6,
      y = v * 6.4 - 0.05
    const kiosk = (1 - step(Math.abs(x), 1.25, 1.75)) * (1 - step(y, 3.25, 3.75))
    const canopy = (1 - step(Math.abs(x), 1.75, 2.1)) * step(y, 2.85, 3.2) * (1 - step(y, 3.75, 4.2))
    const z = -1.13 + 1.45 * kiosk * (1 - canopy) + 2.2 * canopy + 0.16 * n(x * 1.6, y * 1.6)
    const d = Math.hypot(x * 0.95, (y - 2.2) * 0.8)
    let thick = 1 - d / (2.5 + 1.5 * n(x * 0.8 + 3, y * 0.8))
    // Ragged out before the sheet ends.
    thick *= (1 - step(Math.abs(x), 2.5, 3.5)) * (1 - step(y, 5, 6.2))
    // The doors themselves are split down the middle, with light between.
    thick -= (1 - step(Math.abs(x + 0.12 * Math.sin(y * 3)), 0.05, 0.42)) * (1 - step(y, 2.4, 3.1)) * 0.8
    return { p: new T.Vector3(x, y, z), thick, along: 2 + d, uv: [x, y] }
  })
  g.sheet(24, 8, (u, v) => {
    const a = (u - 0.5) * Math.PI,
      long = 0.9 + 1.9 * n(u * 7, 2)
    const s = 0.15 + v * long
    return { p: new T.Vector3(Math.sin(a) * (1.1 + s), 0.05 + 0.14 * (1 - v), 0.2 + Math.cos(a) * s), thick: (1 - v) * 0.9, along: 3 + s, uv: [Math.sin(a) * (1.1 + s), s] }
  })
  for (let i = 0; i < 9; i++) {
    const x = -2.6 + 0.65 * i,
      h = 4 + 3.4 * n(i, 3)
    g.cord([new T.Vector3(x * 0.55, 3.1, 0.3 - 0.9 * Math.abs(x) * 0.4), new T.Vector3(x * 0.9, 3.9, -0.7), new T.Vector3(x * 1.3 + 0.4 * n(i, 5), h, -1.25)], 0.10, 0.04, 3, i + 9, 8)
  }
  // Sacs over the door, the light in them the first thing seen of it from down the street.
  for (const [i, [x, y, z, r]] of [[-1.35, 4.35, 0.75, 0.44], [-0.45, 4.7, 1.0, 0.6], [0.62, 4.45, 0.92, 0.5], [1.5, 4.8, 0.45, 0.38], [-2.2, 4.0, -0.75, 0.42], [2.3, 5.2, -0.8, 0.5], [0.1, 6.3, -0.95, 0.46]].entries()) {
    const at = new T.Vector3(x + 0.2 * (n(i, 41) - 0.5), y, z)
    g.sac(at, r * (0.85 + 0.35 * n(i, 43)), 2 + 0.8 * i, i * 1.7)
    g.cord([at.clone().setY(at.y - r * 0.15), at.clone().add(new T.Vector3(0.1, 0.35, -0.35)), new T.Vector3(x * 0.8, y + 0.9, -1.25)], 0.09, 0.06, 2 + 0.8 * i, i + 30, 6)
  }
  return g.build()
}
