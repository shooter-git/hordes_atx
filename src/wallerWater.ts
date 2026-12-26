import type { WebGLProgramParametersWithUniforms } from 'three'
import type { Batch } from './mesh'
import { noise } from './towerKit'
import { creekLevel, inside, nearest, pastSill, pond, pondLevel, shores, weir } from './waterlooPlan'
import type { Point } from './world'

// The water of Waterloo Park: the pond, and Waller Creek from there up to the
// weir. It goes into the one mesh of all the creeks (src/creekWater.ts), so that
// it is a single water with the creek above. To each vertex belong the colour of
// the floor under it and, in u, one number: from 0 to -1 the old creek turns into
// clear still water that mirrors the sky, from -1 to -2 it breaks white.

/** Noise that runs smoothly from one whole number to the next. */
export const drift = (u: number, v: number, seed: number) => {
  const [i, j] = [Math.floor(u), Math.floor(v)],
    soft = (t: number) => t * t * (3 - 2 * t),
    [s, t] = [soft(u - i), soft(v - j)],
    at = (a: number, b: number) => noise(i + a + 900, j + b + 900, seed)
  return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t
}
const unit = (t: number) => Math.max(0, Math.min(1, t))
const ease = (t: number) => unit(t) ** 2 * (3 - 2 * unit(t))
export const mix = (a: number, b: number, t: number) => {
  const k = unit(t),
    q = (s: number) => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k) << s
  return q(16) | q(8) | q(0)
}
/** The boulders of the weir as the aerial shows them, and how far they stand out of the water. */
export const boulders: [Point[], number][] = [
  [[[431, -57.6], [432.2, -58.6], [433.3, -58.9], [433.4, -57.9], [432.2, -56.2], [431, -55.4]], 0.32],
  [[[435.9, -58.9], [437.1, -58.4], [438, -56.4], [439.2, -54.4], [438.9, -53], [437.9, -52.8], [437.2, -55], [436.2, -57.2]], 0.36],
  [[[434.1, -58.3], [435, -58.5], [435.5, -57.4], [434.6, -56.8]], 0.3],
  [[[433.9, -54], [434.6, -54.6], [435.3, -53.5], [434.7, -52.9], [433.9, -53]], 0.42],
  [[[431.1, -54.2], [432.3, -54.3], [432.6, -53.1], [431.3, -52.8]], 0.36],
  [[[432.5, -52.3], [433.7, -52.4], [433.6, -51.4], [432.8, -51.2]], 0.2],
  [[[431, -47.2], [432, -47.3], [432.8, -46.3], [431.9, -45.2], [431.2, -46]], 0.45],
]
/** A stone in the fast water: where, how wide, how high out of it. The single ones are ours. */
export type Stone = { x: number; z: number; r: number; up: number }
export const stones: Stone[] = []
for (const [count, from, to, seed] of [[64, -58.2, -50.4, 81], [54, -10.4, -0.6, 82]] as const)
  for (let i = 0; i < count; i++) {
    const z = from + (to - from) * noise(i, 1, seed),
      [w, e] = shores(z),
      // Many lie by the banks, where the water is thin.
      t = noise(i, 2, seed),
      x = w - 0.2 + (e - w + 0.4) * (i % 3 ? t : t < 0.5 ? 0.2 * t : 1 - 0.2 * (1 - t)),
      r = 0.12 + 0.46 * noise(i, 3, seed) ** 2.4
    if (boulders.some(([p]) => inside(x, z, p) || (x > e - 0.2 && nearest(x, z, [...p, p[0]]).far < r + 0.4)) || stones.some((s) => Math.hypot(s.x - x, s.z - z) < (s.r + r) * 0.9)) continue
    stones.push({ x, z, r, up: r * (0.15 + 0.6 * noise(i, 4, seed)) })
  }
// Both banks of the weir are lined with them, so that the water has an edge.
for (const k of [0, 1])
  for (let i = 0; i < 16; i++) {
    const z = -57.6 + i * 0.5 + 0.5 * noise(i, k, 94),
      r = 0.15 + 0.36 * noise(i, k, 95) ** 1.6,
      x = shores(z)[k] + (k ? 1 : -1) * (0.1 + 0.35 * noise(i, k, 96))
    // None half under a boulder.
    if (!boulders.some(([p]) => inside(x, z, p) || nearest(x, z, [...p, p[0]]).far < r + 0.3)) stones.push({ x, z, r, up: r * (0.3 + 0.5 * noise(i, k, 97)) })
  }
const rocks: Stone[] = [
  ...stones,
  ...boulders.map(([p]) => {
    const [x, z] = p.reduce(([a, b], q) => [a + q[0] / p.length, b + q[1] / p.length], [0, 0])
    return { x, z, r: p.reduce((a, q) => a + Math.hypot(q[0] - x, q[1] - z) / p.length, 0), up: 0.3 }
  }),
]

/** How white the water is at a place, from 0 to 1: where it falls, about the stones, and trailing off below them. */
export function rush(x: number, z: number) {
  const [w, e] = shores(z),
    // Tongues of clear water run between the broken ones, along the stream.
    tongue = drift(x / 0.85 + 0.12 * z, z / 3.4, 83),
    over = (from: number, full: number, less: number, to: number) => ease((z - from) / (full - from)) * ease((to - z) / (to - less))
  // The weir, and its foam that floats off into the pool.
  let white = over(-58, -56.4, -53.4, -50.6 + 4.5 * drift(x / 1.3, 2, 84)) * (0.1 + 0.88 * tongue)
  // The riffle: thinner, by patches.
  white = Math.max(white, over(-10.6, -8, -4.4, -1 + 2.6 * drift(x / 1.6, 5, 85)) * (0.75 * tongue + 0.5 * drift(x / 2.2, z / 2.1, 86) - 0.2))
  for (const s of rocks) {
    const [dx, dz] = [x - s.x, z - s.z]
    if (Math.abs(dx) > s.r + 1 || dz < -s.r - 0.6 || dz > 6 * s.r + 1.2) continue
    const quick = z < -20 ? 1 : 0.7,
      collar = unit(1 - (Math.hypot(dx, dz) - s.r) / 0.4),
      wake = dz > 0 ? unit(1 - Math.abs(dx) / (s.r * 0.95 + 0.12)) * ease(1 - (dz - s.r) / (4 * s.r + 0.9)) : 0
    white = Math.max(white, quick * (0.62 * collar * (0.5 + drift(x / 0.6, z / 0.6, 87)) + 0.75 * wake * (0.35 + 0.8 * tongue)))
  }
  // A thin skin over the sill, broken here and there.
  const past = pastSill(x, z)
  if (past > -0.8 && past < 2) {
    const edge = past - 1.1 * drift(x / 1.7, 3, 88)
    white = Math.max(white, (0.22 + 0.5 * drift(x / 0.9, 4, 92)) * ease(1 - Math.abs(edge) / (0.35 + 0.75 * drift(x / 1.9, 6, 93))) * unit(2.6 * drift(x / 1.2, 7, 89) - 0.45))
  }
  // Nothing breaks against the banks of the still reaches.
  return unit(white) * unit((Math.min(x - w, e - x) + 0.25) / 0.4)
}

const still = 0x26352f
/** What shows through the clear water of the creek at a place: green depth above the sill, pale concrete with algae below it, rubble by the bridge and the weir. */
export function bottom(x: number, z: number) {
  const [w, e] = shores(z),
    past = pastSill(x, z),
    // Streaks along the stream, softer than the grid.
    streak = (wide: number, long: number, seed: number) => {
      const [u, v] = [(x + 0.12 * z) / wide, z / long],
        [i, j] = [Math.floor(u), Math.floor(v)],
        at = (a: number, b: number) => noise(i + a + 900, j + b + 900, seed)
      return (at(0, 0) * (1 + i - u) + at(1, 0) * (u - i)) * (1 + j - v) + (at(0, 1) * (1 + i - u) + at(1, 1) * (u - i)) * (v - j)
    },
    near = (a: number, b: number, r: number) => 1 - Math.hypot(x - a, (z - b) * 0.55) / r
  if (z < -50) return mix(0x39431f, 0x4a4a36, streak(1.1, 2, 3))
  // Stones show at the edge of the earth banks and in the riffle.
  let c = mix(mix(0x35441b, 0x4f5a22, streak(2.4, 7, 5)), 0x77702f, 1.3 * near(440.4, 6, 5) * (0.5 + streak(1.6, 5, 6)))
  if (z < -1) c = mix(c, 0x5d5a40, 1 - Math.abs(z + 6) / 5)
  c = mix(c, 0x6d6748, 0.8 - Math.min(x - w, z < 17 ? e - x : 9) / 1.5)
  if (past < 0) return c
  let floor = mix(0x3b4236, 0x67675a, streak(1.2, 9, 1) * 1.5 - 0.3)
  floor = mix(floor, 0x2b332c, streak(0.9, 6, 2) * 1.8 - 0.8)
  floor = mix(floor, 0x47561f, 1.5 * near(431.6, 45, 4.2) + 0.7 * streak(1, 5, 4) - 0.4)
  floor = mix(floor, 0x2a4527, 1.6 * near(443.6, 45, 4) + 0.8 * streak(0.8, 5, 7) - 0.4)
  // Bare concrete below the rock, and fine threads of weed over all of it.
  floor = mix(floor, 0x8a7a5f, 1.4 * near(435.8, 38, 2.6) * (0.3 + streak(0.7, 4, 8)))
  floor = mix(floor, 0x1f261f, 1.7 * streak(0.55, 3.4, 9) - 0.95)
  floor = mix(floor, 0x7b7a62, 1.6 * streak(0.6, 2.6, 10) - 1.05)
  return mix(mix(c, floor, past / 0.9 - 0.7 * streak(1.5, 3, 11)), still, (z - 48) / 9)
}
/** The creek's own sheet above the weir: how far it has become the clear water of the park at a place, over the last 17 m, and the colour of its floor. */
export const nearing = (x: number, z: number) => (x > 415 && x < 455 && z < weir + 1 ? ease((z + 76) / 17) : 0)
/** Its surface as drawn: the level of the plan, uneven where it is fast. */
export function surface(x: number, z: number, white = rush(x, z)) {
  if (z > 40) return pondLevel
  const fast = Math.max(ease((z + 58.2) / 1.2) * ease((-51 - z) / 2), 0.6 * ease((z + 11) / 2) * ease((-1.5 - z) / 2)),
    // It goes over sooner here and later there.
    y = creekLevel(x, z + fast * 1.5 * (drift(x / 1.1, z / 3, 90) - 0.5))
  return y + fast * (0.1 * (drift(x / 0.55, z / 0.8, 91) - 0.5) + 0.035 * white)
}

/**
 * Draws the pond and the creek up to the weir. `crest`: the last row of the
 * creek's own sheet above, from its west bank to its east bank.
 */
export function wallerWater(g: Batch, crest: [Point, Point, number]) {
  const from = g.pos.length / 3
  g.cap(pond.flatMap((p): Point[] => (p[1] >= 57 ? [p] : p[0] > 447.7 ? [[446.9, 57]] : [])), pondLevel, still)
  for (let i = from; i < g.pos.length / 3; i++) {
    g.uv[i * 2] = -1
    g.uv[i * 2 + 1] = 0
  }
  const line = (row: number, n: number) => {
      // The rows by the sill lie aslant as it does.
      const slant = 0.32 * unit(1.6 * (1 - Math.abs(row - 31.2) / 14)),
        at = (x: number) => row - slant * (x - 431.1),
        edge = (k: 0 | 1): Point => {
          const x = shores(at(shores(row)[k]))[k],
            z = at(x),
            // Under the earth of a bank, and up to the face of a wall.
            by = k ? x + (z < -49 ? 0.3 : z < 16.8 ? 0.9 : 0.08) : x - (z < -49 ? 0.3 : z < 31 ? 0.9 : 0.08),
            // At the crest it ends between the rocks, on the sheet that comes down to it.
            t = ease((weir + 1.6 - row) / 1.6)
          return [by + (crest[k][0] - by) * t, z + (crest[k][1] - z) * t]
        },
        [w, e] = [edge(0), edge(1)]
      return Array.from({ length: n + 1 }, (_, i): Point => [w[0] + ((e[0] - w[0]) * i) / n, w[1] + ((e[1] - w[1]) * i) / n])
    },
    push = (l: Point[], row: number) => {
      const k = g.pos.length / 3,
        top = ease((weir + 1.2 - row) / 1.2)
      for (const [i, [x, z]] of l.entries()) {
        const white = rush(x, z),
          // Where it falls, its rim goes down into the bank.
          rim = i % (l.length - 1) ? 0 : 0.45 * ease((-48.5 - z) / 2) * (1 - top)
        g.vertex(x, surface(x, z, white) * (1 - top) + crest[2] * top - rim, z, bottom(x, z), -1 - white, 0)
      }
      return k
    }
  // From z to z, how long a step is and how many there are across. Where one
  // stretch meets the next they share a row, so that no seam shows.
  let last: number | undefined,
    m = 0
  for (const [a, b, step, n] of [
    [57, 35, 1.1, 16], [35, 27.8, 0.36, 40], [27.8, 0, 2.8, 10], [0, -11.6, 0.36, 34], [-11.6, -44.2, 3.3, 8], [-44.2, weir, 0.34, 24],
  ]) {
    const rows = Math.round((a - b) / step)
    for (let j = last === undefined ? 0 : 1; j <= rows; j++) {
      const row = a + ((b - a) * j) / rows,
        k = push(line(row, n), row)
      if (last !== undefined)
        for (let u = 0, v = 0; u < m || v < n; )
          if (v === n || (u < m && (u + 1) * n <= (v + 1) * m)) g.idx.push(last + u, last + ++u, k + v)
          else g.idx.push(last + u, k + v + 1, k + v++)
      last = k
      m = n
    }
  }
}

/**
 * What creekMaterial needs for it, in steps of its own after the creeks' own:
 * where u is not below 0 nothing changes. The names flow, gravel and wet are
 * creekMaterial's.
 */
export function clearWater(shader: Pick<WebGLProgramParametersWithUniforms, 'vertexShader' | 'fragmentShader'>) {
  // The material has no colours of its own, so three.js leaves the attribute undeclared.
  shader.vertexShader =
    'attribute vec3 color;varying vec3 reach;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nreach=color;')
  const before = (chunk: string, body: string) => {
    shader.fragmentShader = shader.fragmentShader.replace(`#include <${chunk}>`, `${body}\n#include <${chunk}>`)
  }
  before('common', 'varying vec3 reach;')
  before(
    'alphamap_fragment',
    `
    float clear=clamp(-streamPoint.w,0.,1.),rush=clamp(-streamPoint.w-1.,0.,1.),foam=0.;
    vec4 streak=vec4(0.),lace=streak;
    vec2 calm=vec2(0.);
    if(clear>0.){
      // Still water: two broad waves, turned against each other so that no
      // pattern of the one map shows. Its fine band would lie there as a weave.
      const mat2 one=mat2(.79,-.61,.61,.79),two=mat2(-.26,.97,-.97,-.26);
      vec2 swell=texture2D(streamWaves,one*flow/6.7-streamTime*vec2(.011,.017)).rg-.502;
      vec2 broad=texture2D(streamWaves,two*flow/11.3+streamTime*vec2(.013,-.006)).rg-.502;
      calm=.55*(swell*one+broad*two);
      vec3 body=reach*(1.+.16*(swell.x+broad.y));
      if(rush>0.){
        // Drawn out along the stream and carried down it, at two speeds.
        streak=texture2D(streamWaves,vec2(flow.x/1.9+.18*gravel.y,(flow.y-streamTime*1.5)/7.5))-.502;
        lace=texture2D(streamWaves,vec2(flow.x/.83+.3*streak.x,(flow.y-streamTime*.9)/2.2))-.502;
        vec4 froth=texture2D(streamWaves,vec2(flow.x/.37+.4*lace.x,(flow.y-streamTime*.7)/.61))-.502;
        float torn=.8*(streak.x+streak.w)+.8*(lace.y+lace.z)+.9*(froth.x+froth.w);
        foam=smoothstep(.36,.86,rush+.55*torn*smoothstep(0.,.25,rush));
        body=mix(body,vec3(.085,.115,.083)*(1.+.9*streak.w),.7*rush);
        body=mix(body,vec3(.6,.65,.63)*(1.+.8*froth.z+.5*lace.w),.94*foam);
      }
      diffuseColor.rgb=mix(diffuseColor.rgb,body,clear);
    }`
  )
  before('metalnessmap_fragment', 'roughnessFactor+=clear*(.12+.3*rush+.4*foam-.45*wet);')
  before(
    'clearcoat_normal_fragment_begin',
    `
    vec3 clearNormal=vec3(0.,1.,0.);
    if(clear>0.){
      // Still water is level, whatever its few triangles say.
      vec3 fall=inverseTransformDirection(normal,viewMatrix);
      vec2 broken=.03*calm+rush*(vec2(.6,.3)*(streak.xy+lace.zw)+.45*lace.xy);
      clearNormal=normalize(mix(vec3(0.,1.,0.),fall,min(1.,rush*2.))+vec3(broken.x,0.,broken.y));
      normal=normalize(mix(normal,mat3(viewMatrix)*clearNormal,clear));
    }`
  )
  before(
    'emissivemap_fragment',
    `
    if(clear>0.){
      // The sky in it, and the trees upside down: tall on the east bank, lower
      // beyond the bridge, and on the west bank only above the park's ramp.
      vec3 toEye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 ray=reflect(-toEye,clearNormal);
      ray.y=abs(ray.y);
      float side=ray.x/max(.02,length(ray.xz)),bearing=atan(ray.z,ray.x);
      float ragged=.07*sin(bearing*9.+streamPoint.x*.09)+.045*sin(bearing*23.-streamPoint.y*.13)+.02*sin(bearing*61.);
      float crowns=.17+ragged+.5*max(0.,side)+.36*max(0.,-side)*(1.-smoothstep(-8.,30.,streamPoint.y));
      vec3 seen=mix(clearSky(ray),hazeEdge*vec3(.1,.113,.06)*(.6+1.2*ray.y),1.-smoothstep(crowns-.05-.2*ray.y,crowns+.05+.25*ray.y,ray.y));
      float grazing=pow(1.-clamp(dot(toEye,clearNormal),0.,1.),5.);
      totalEmissiveRadiance+=clear*(1.-foam)*(1.-.75*rush)*mix(.055,1.,grazing)*seen;
    }`
  )
}
