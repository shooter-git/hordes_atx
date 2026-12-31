import * as T from 'three'
import { avenue, inAvenue } from './avenuePlan'
import { heatGlsl, heatUniforms } from './heatShade'
import { Batch, type V } from './mesh'
import {
  daybeds,
  deckPoints,
  fence,
  front,
  jacintoPool,
  lowDeck,
  poolRing,
  seats,
  topDeck,
  toWorld,
} from './hotelDeckPlan'
import deck from './data/hotelDeck.json'

const at = (u: number, v: number, h: number): V => {
  const [x, z] = avenue(u, v)
  return [x, h, z]
}
const wood = 0x815e43,
  pale = 0xe3dac6,
  canvas = 0xeae7d9
function shade(g: Batch, x: number, z: number, h: number) {
  const tip = at(x, z, h + 2.72)
  g.cyl(wood, ...at(x, z, h + 1.35), 0.032, 2.7, 0, 0, 6)
  const edge = (i: number, drop: number) =>
    at(x + 1.22 * Math.cos((i * Math.PI) / 4), z + 1.22 * Math.sin((i * Math.PI) / 4), h + 2.25 - drop)
  for (let j = 0; j < 8; j++) {
    const fill = j % 2 ? 0xccb795 : 0xdac8a6
    const k = g.pos.length / 3
    for (const p of [tip, edge(j + 1, 0), edge(j, 0)]) g.vertex(...p, fill)
    g.idx.push(k, k + 1, k + 2)
    g.quad(edge(j, 0), edge(j + 1, 0), edge(j + 1, 0.13), edge(j, 0.13), fill)
  }
}
function furniture(g: Batch, near: boolean) {
  for (const [i, [x, z, dir]] of seats.entries()) {
    const base = dir === 1 ? topDeck : lowDeck(x, z)
    if (i % 2 === 1) shade(g, x, z, base)
    for (const side of [-1, 1]) {
      const u = x + side * 0.57
      if (!near) {
        g.box(canvas, ...at(u, z, base + 0.2), 0.74, 0.37, 1.94, -0.306)
        continue
      }
      g.box(wood, ...at(u, z, base + 0.217), 0.765, 0.104, 1.92, -0.306)
      g.box(canvas, ...at(u, z + 0.356 * dir, base + 0.34), 0.73, 0.14, 1.25, -0.306)
      const angle = 0.34 + 0.11 * ((i + side + 2) % 4)
      g.box(
        canvas,
        ...at(u, z - 0.61 * dir, base + 0.34 + 0.34 * Math.sin(angle)),
        0.73,
        0.14,
        0.74,
        -0.306,
        dir * angle
      )
      if (near) {
        for (const a of [-0.68, 0.68])
          g.box(wood, ...at(u, z + a * dir, base + 0.09), 0.635, 0.26, 0.072, -0.306)
        g.box(0xc5d9d7, ...at(u, z + 0.46 * dir, base + 0.42), 0.62, 0.028, 0.289, -0.306)
      }
    }
  }
  for (const [x, z] of daybeds) {
    const base = lowDeck(x, z)
    g.box(wood, ...at(x, z, base + 0.15), 1.84, 0.4, 2.04, -0.306)
    g.box(canvas, ...at(x, z, base + 0.434), 1.79, 0.178, 2, -0.306)
    g.box(pale, ...at(x, z, base + 2.24), 2.12, 0.105, 2.32, -0.306)
    for (const i of [-1, 1]) {
      for (const j of [-1, 1])
        g.box(wood, ...at(x + i * 0.87, z + j * 0.95, base + 1.26), 0.057, 2.07, 0.057, -0.306)
      if (near) g.box(canvas, ...at(x, z + i * 0.693, base + 0.594), 1.23, 0.15, 0.34, -0.306, -i * 0.19)
    }
  }
}
export function hotelTerrace(g: Batch, near: boolean) {
  const { ring, water, y } = jacintoPool
  const rim = poolRing(0.53)
  // Keep a fallback beneath the animated water during scene assembly.
  g.cap(ring, water - 0.034, 0x237780)
  const slab = (p: number[][], color: number, high: boolean) => {
    const first = g.pos.length
    g.cap(toWorld(p), topDeck, color, !near && !high ? [rim] : [])
    if (!high)
      for (let i = first; i < g.pos.length; i += 3)
        g.pos[i + 1] = lowDeck(...inAvenue(g.pos[i], g.pos[i + 2]))
  }
  if (near) {
    const tones = [0xc6b899, 0xd0c1a6, 0xcdbfa3, 0xc8bb9f]
    for (const tiles of [deck.tiles, deck.highTiles])
      for (const [i, p] of tiles.entries())
        slab(p, tones[(i + Math.floor(i / 5)) % 4], tiles === deck.highTiles)
  } else {
    slab(deck.lower, 0xc9ba9f, false)
    slab(deck.upper, 0xcebd9f, true)
  }
  const vertex = (i: number, h: number, p = ring): V => [p[i][0], h, p[i][1]]
  for (let i = 0; i < ring.length; i++) {
    const j = (i + 1) % ring.length,
      h = y + 0.077
    g.quad(vertex(i, h), vertex(j, h), vertex(j, h, rim), vertex(i, h, rim), i % 3 ? pale : 0xd3c8ac)
    g.quad(vertex(i, h), vertex(i, water - 0.041), vertex(j, water - 0.041), vertex(j, h), 0x4c8792)
    g.quad(
      vertex(i, h, rim),
      vertex(j, h, rim),
      vertex(j, y - 0.08, rim),
      vertex(i, y - 0.08, rim),
      0xb9a784
    )
  }
  for (const [x, X] of [
    [265.98, 271],
    [286.6, 290.36],
  ])
    for (let i = 0; i < 5; i++) {
      const z = 1482.05 + (i + 0.5) * 0.326
      const h = topDeck - ((topDeck - lowDeck((x + X) / 2, 1483.68)) * (i + 1)) / 5
      g.box(pale, ...at((x + X) / 2, z, h - 0.181), X - x, 0.362, 0.327, -0.306)
    }
  function band(a: number, b: number, x: number, z: number, top: number, bottom: number, c: number) {
    g.quad(at(a, b, top), at(x, z, top), at(x, z, bottom), at(a, b, bottom), c)
  }
  for (let i = 1; i < front.length; i++) {
    const [a, b] = front[i - 1],
      [x, z] = front[i]
    band(a, b, x, z, topDeck, 8.72, 0xb9a381)
    band(a, b, x, z, topDeck + 0.016, topDeck - 0.075, pale)
  }
  for (let i = 0; i < deckPoints.length; i++) {
    const [x, z] = deckPoints[i],
      [X, Z] = deckPoints[(i + 1) % deckPoints.length]
    const h = (a: number, b: number) =>
      b <= 1482.05 ? topDeck : b >= 1483.68 ? lowDeck(a, b) : topDeck - (b - 1482.05) * 0.5
    g.quad(at(x, z, h(x, z)), at(X, Z, h(X, Z)), at(X, Z, 8.55), at(x, z, 8.55), 0xb9a78d)
  }
  for (let k = 1; k < fence.length; k++) {
    const [a, b] = fence[k - 1],
      [x, z] = fence[k],
      n = Math.ceil(Math.hypot(x - a, z - b) / 1.96)
    const post = (i: number, h: number) => {
      const u = a + ((x - a) * i) / n,
        v = b + ((z - b) * i) / n
      return at(u, v, lowDeck(u, v) + h)
    }
    for (let i = 0; i <= n; i++) {
      if (k === 1 || i) g.box(wood, ...post(i, 0.52), 0.087, 1.1, 0.087, -0.306)
      if (i)
        for (const h of near ? [0.19, 0.35, 0.51, 0.67, 0.83, 1.05] : [1.05]) {
          const rail = h > 1
          const w = rail ? 0.068 : 0.012
          g.quad(post(i - 1, h), post(i, h), post(i, h - w), post(i - 1, h - w), rail ? wood : 0x81837f)
        }
    }
  }
  furniture(g, near)
}

// Reuse the lake's mipmapped slope field, sun and clock. No extra scene pass.
export function hotelWater(lake: T.ShaderMaterial) {
  const g = new Batch()
  g.cap(jacintoPool.ring, jacintoPool.water, 0xffffff)
  const { waves, solar, clock, dusk, hazeEdge, skyDeck } = lake.uniforms
  const mat = new T.ShaderMaterial({
    uniforms: { waves, solar, clock, dusk, hazeEdge, skyDeck, ...heatUniforms },
    side: T.DoubleSide,
    vertexShader: `
 #include <logdepthbuf_pars_vertex>
 varying vec3 p;
 void main(){
 p=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 #include <logdepthbuf_vertex>
 }`,
    fragmentShader: `
 #include <logdepthbuf_pars_fragment>
 varying vec3 p;
 uniform sampler2D waves;
 uniform float clock,dusk;
 uniform vec3 solar,hazeEdge;
 uniform vec4 skyDeck;
 ${heatGlsl}
 void main(){
 #include <logdepthbuf_fragment>
 vec3 eye=normalize(cameraPosition-p);
 vec4 a=texture2D(waves,p.xz*.17+vec2(.022,.015)*clock)-.502;
 vec2 b=texture2D(waves,p.zx*.37+vec2(-.028,.04)*clock).rg-.502;
 vec2 ripple=a.xy*.13+b*.105+a.zw*.065;
 vec3 n=normalize(vec3(ripple.x,1.,ripple.y));
 vec3 r=reflect(-eye,n);
 float f=.035+.965*pow(1.-clamp(dot(eye,n),0.,1.),5.);
 vec3 sunlit=mix(vec3(.025,.37,.41),vec3(.003,.045,.068),dusk);
 vec3 sky=mix(vec3(.48,.68,.84),vec3(.018,.042,.092),dusk);
 sky=mix(sky,hazeEdge,skyDeck.w);
 float shimmer=pow(max(0.,1.-abs(a.y+b.y)),12.);
 vec3 floorLight=sunlit*(.96+.12*a.x+.29*shimmer);
 vec3 env=sky*(.26+.7*smoothstep(.035,.26,r.y));
 float shine=pow(max(dot(solar,r),0.),285.)*smoothstep(.0,.15,solar.y)*skyDeck.y;
 gl_FragColor=vec4(mix(floorLight,env,f)+vec3(1.,.92,.75)*shine*2.4,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 // It still holds the heat of its heater to a thermal camera.
 if(heatOn.x>0.)gl_FragColor=heatOut(heatOn.y+.09+.05*a.x);
 }`,
  })
  return g.mesh(mat)
}
