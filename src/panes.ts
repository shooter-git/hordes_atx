import * as T from 'three'
import { townGlass } from './facadeSkin'
import { gridPower } from './gridPower'
import { heatGlsl, heatUniforms } from './heatShade'
import { shopAtlas } from './shopAtlas'
import { skyGlsl, skyUniforms } from './skyLight'

// Windows of buildings that have been shot or blown out. The walls are drawn as
// they always were and know nothing of it: a patch lies over each opening that
// has lost its glass and shows the room behind, one draw call for all of them.
//
// The city has three kinds of window. Plain walls carry a grid in their pattern
// coordinates (src/facadeSkin.ts) and can be asked straight away. Towers of
// their own and shopfronts are quads with marked coordinates in batches a phone
// lets go of (src/memory.ts), so `glazing` notes them down while a block is
// built.

/** The most openings kept, by quality. Past that the oldest are glazed again. */
export const openings = [40, 80, 140, 200]
/** The most one blast takes, by quality. */
const blown = [8, 14, 22, 30]
// Beyond this an opening is a speck.
const seen = 260

// ---- What a block's batches hold ----
// Corner, along, up, then the grid over it: from u, v to u, v. A shop's pane has
// its marks in place of the grid's start and no more than one bay.
export const span = 14
const tower = 0,
  shop = 1

/** The rectangles of glass in a batch, `span` numbers each. */
export function glazing({ pos, uv, idx }: Record<'pos' | 'uv' | 'idx', { [i: number]: number }>, count: number): number[] {
  const out: number[] = []
  const at = (i: number, k: number) => pos[i * 3 + k]
  for (let j = 0; j + 5 < count; j += 3) {
    const u = uv[idx[j] * 2]
    // Two reserved ranges: src/windowGrid.ts and src/shopGlass.ts.
    const kind = u < -5000 ? tower : u < -100 && u >= -513 ? shop : -1
    if (kind < 0) continue
    if (kind === shop) {
      const id = Math.floor((u + 512) / 4)
      // Light fittings and the glow on the pavement.
      if (id === 8 || id === 9 || id > 13) continue
    }
    // Two triangles to a rectangle, one after the other.
    const six = [0, 1, 2, 3, 4, 5].map((k) => idx[j + k])
    const us = six.map((i) => uv[i * 2]),
      vs = six.map((i) => uv[i * 2 + 1])
    const u0 = Math.min(...us),
      u1 = Math.max(...us),
      v0 = Math.min(...vs),
      v1 = Math.max(...vs)
    const corner = (a: number, b: number) => six.find((_, k) => us[k] === a && vs[k] === b)
    const a = corner(u0, v0),
      b = corner(u1, v0),
      c = corner(u0, v1),
      d = corner(u1, v1)
    if (u1 - u0 < 1e-6 || v1 - v0 < 1e-6 || a === undefined || b === undefined || c === undefined || d === undefined) continue
    // The rest of an arch, or two triangles that aren't a pair.
    if ([0, 1, 2].some((k) => Math.abs(at(b, k) + at(c, k) - at(a, k) - at(d, k)) > 0.03)) continue
    j += 3
    const wide = Math.hypot(at(b, 0) - at(a, 0), at(b, 2) - at(a, 2)),
      tall = Math.abs(at(c, 1) - at(a, 1))
    // Rooflights, slivers and door lights: nothing to break.
    if (wide < 0.3 || tall < 0.4) continue
    const probe = kind === tower ? Math.floor(v0 / 128) * 128 : 0
    for (const i of [a]) out.push(at(i, 0), at(i, 1), at(i, 2))
    for (const i of [b, c]) out.push(at(i, 0) - at(a, 0), at(i, 1) - at(a, 1), at(i, 2) - at(a, 2))
    out.push(u0, v0 - probe, u1, v1 - probe, kind)
  }
  return out
}

// ---- One opening ----
export type Pane = {
  // Its middle, the way along it, up it, and out of the wall.
  at: T.Vector3; along: T.Vector3; up: T.Vector3; out: T.Vector3
  wide: number; tall: number
  // Where it is in the room behind, and that room's size, in metres.
  room: [x: number, y: number, wide: number, tall: number]
  // How far the frame stands back from the wall, how deep the room is, the
  // shop's picture (-1 for none) and its lamps.
  look: [reveal: number, deep: number, shop: number, lamps: number]
  // The room's number, and whether the head is round.
  dice: number; round: boolean
  tone: [number, number, number]
}
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const fract = (n: number) => n - Math.floor(n)
const dark: [number, number, number] = [0.05, 0.05, 0.05]

// Openings of the plain walls by family, as src/facadeSkin.ts cuts them: from
// the sides, from below and above, and how far back the frame stands. Low has
// its own, flatter.
const cut: Record<number, [number, number, number]> = { 1: [0.15, 0.24, 0.17], 4: [0.27, 0.17, 0.28], 6: [0.16, 0.17, 0.17], 7: [0.24, 0.12, 0.3], 9: [0.19, 0.15, 0.17], 11: [0.18, 0.12, 0.17], 12: [0.14, 0.15, 0.3] }
const flat: Record<number, [number, number]> = { 1: [0.105, 0.23], 4: [0.25, 0.14], 6: [0.09, 0.11], 7: [0.2, 0.09], 9: [0.165, 0.135], 10: [0.037, 0.18], 11: [0.16, 0.075], 12: [0.125, 0.138] }
export function opening(style: number, fine: boolean): { x0: number; y0: number; x1: number; y1: number; reveal: number } | undefined {
  // An open parking deck has no glass.
  if (style === 5) return
  const curtain = style === 2 || style === 3 || style === 10
  if (!fine) {
    const [x, y] = flat[style] ?? (curtain ? [0.022, 0.055] : style >= 13 ? [0.178, 0.165] : [0.18, 0.17])
    return { x0: x, x1: 1 - x, y0: y, y1: 1 - y, reveal: 0 }
  }
  // Glass to the floor stops at the panel that hides the slab.
  if (curtain) return { x0: 0.03, x1: 0.97, y0: 0.29, y1: 0.96, reveal: 0.05 }
  const [x, y, reveal] = cut[style] ?? (style >= 13 ? [0.2, 0.18, 0.17] : [0.22, 0.2, 0.17])
  return { x0: x, x1: 1 - x, y0: y * 1.25, y1: 1 - y * 0.62, reveal }
}

/** The window of a plain wall at the point a ray struck, or the nearest one to it if `loose`. */
export function wallPane(hit: T.Intersection, loose = false): Pane | undefined {
  const { geometry: g, material } = hit.object as T.Mesh,
    { face, uv } = hit
  // The hidden shells round the towers have no grid.
  if (!face || !uv || !g.getAttribute('parcel')) return
  const style = Math.floor(uv.y / 256)
  const o = opening(style, 'FINE_DETAIL' in ((material as T.Material).defines ?? {}))
  if (!o) return
  const v = uv.y - style * 256,
    col = Math.floor(uv.x),
    row = Math.floor(v)
  const x = uv.x - col,
    y = v - row
  if (!loose && (x < o.x0 || x > o.x1 || y < o.y0 || y > o.y1)) return
  // The wall's own grid, from the triangle that was struck.
  const p = g.getAttribute('position') as T.BufferAttribute,
    q = g.getAttribute('uv') as T.BufferAttribute,
    [a, b, c] = [face.a, face.b, face.c].map((i) => V().fromBufferAttribute(p, i)),
    [ua, ub, uc] = [face.a, face.b, face.c].map((i) => new T.Vector2().fromBufferAttribute(q, i))
  b.sub(a)
  c.sub(a)
  ub.sub(ua)
  uc.sub(ua)
  const k = ub.x * uc.y - uc.x * ub.y
  if (Math.abs(k) < 1e-9) return
  const right = b.clone().multiplyScalar(uc.y / k).addScaledVector(c, -ub.y / k),
    up = c.clone().multiplyScalar(ub.x / k).addScaledVector(b, -uc.x / k)
  const at = a
    .addScaledVector(right, col + (o.x0 + o.x1) / 2 - ua.x)
    .addScaledVector(up, row + (o.y0 + o.y1) / 2 + style * 256 - ua.y)
    .applyMatrix4(hit.object.matrixWorld)
  const bay = right.length(),
    storey = up.length(),
    wide = bay * (o.x1 - o.x0),
    tall = storey * (o.y1 - o.y0),
    curtain = style === 2 || style === 3 || style === 10,
    rgb = g.getAttribute('color')
  // Too big a grid to be windows: a blank wall.
  if (wide > 8 || tall > 8) return
  return {
    at, along: right.normalize(), up: up.normalize(), out: hit.face!.normal.clone().transformDirection(hit.object.matrixWorld),
    wide, tall,
    // Three bays of an office share a room.
    room: curtain ? [(((col % 3) + 3) % 3) * bay + o.x0 * bay, o.y0 * storey, 3 * bay, storey] : [0.17 * wide, 0.02 * tall, 1.35 * wide, 1.12 * tall],
    look: [o.reveal, curtain ? 6 : 3.6, -1, 0],
    dice: fract(Math.sin((curtain ? Math.floor(col / 3) : col) * 16.213 + row * 35.97 + at.x) * 4375.891),
    round: style === 7 || style === 9,
    tone: rgb ? [rgb.getX(face.c), rgb.getY(face.c), rgb.getZ(face.c)] : dark,
  }
}

// A shopfront drawn as one sheet has a mullion about every 1.7 m
// (src/storefront.ts), and the glass between two of them goes.
export const lights = (wide: number) => (wide > 3.2 ? Math.min(9, Math.max(2, Math.round((wide + 0.572) / 1.7))) : 1)

/**
 * The window nearest a point among noted rectangles of glass: on the line
 * through it if there is one, within `slack` metres of it otherwise.
 */
export function notedPane(list: ArrayLike<number>, point: T.Vector3, way: T.Vector3 | undefined, slack: number): Pane | undefined {
  let best = Infinity,
    found: (() => Pane) | undefined
  for (let j = 0; j < list.length; j += span) {
    const n = (k: number) => list[j + k]
    const dx = point.x - n(0),
      dy = point.y - n(1),
      dz = point.z - n(2)
    const wide = Math.hypot(n(3), n(4), n(5)),
      tall = Math.hypot(n(6), n(7), n(8))
    if (dx * dx + dy * dy + dz * dz > (wide + tall + 3) ** 2) continue
    const along = V(n(3), n(4), n(5)).divideScalar(wide),
      up = V(n(6), n(7), n(8)).divideScalar(tall),
      out = V().crossVectors(along, up)
    let from = V(dx, dy, dz),
      far = Math.abs(from.dot(out))
    if (way) {
      // To where the line passes through the glass.
      const slant = way.dot(out)
      if (Math.abs(slant) < 0.05) continue
      const t = -from.dot(out) / slant
      if (Math.abs(t) > slack) continue
      from = from.addScaledVector(way, t)
      // The first glass on the way in.
      far = t + slack
    }
    const x = from.dot(along) / wide,
      y = from.dot(up) / tall
    if (way && (x < 0 || x > 1 || y < 0 || y > 1)) continue
    if (!way) far = Math.hypot(far, Math.max(0, -x, x - 1) * wide, Math.max(0, -y, y - 1) * tall)
    if (far > (way ? 2 : 1) * slack || far >= best) continue
    best = far
    found = () => noted(list, j, x, y, wide, tall, along, up, out)
  }
  return found?.()
}
function noted(list: ArrayLike<number>, j: number, x: number, y: number, wide: number, tall: number, along: T.Vector3, up: T.Vector3, out: T.Vector3): Pane {
  const n = (k: number) => list[j + k],
    within = (k: number, most: number) => Math.min(most, Math.max(0, k))
  const corner = V(n(0), n(1), n(2)),
    [u0, v0, u1, v1] = [n(9), n(10), n(11), n(12)]
  if (n(13) === shop) {
    const many = lights(wide),
      i = within(Math.floor(x * many), many - 1),
      // The ends lie against the frame, half a mullion further out.
      post = (k: number) => (k === 0 ? 0 : k === many ? wide : (k / many - 0.5) * (wide + 0.572) + wide / 2),
      [a, b] = [post(i), post(i + 1)],
      id = Math.floor((u0 + 512) / 4),
      lamps = Math.floor(v0 * 0.005) / 28,
      hall = Math.max(wide, 3.6)
    return {
      at: corner.addScaledVector(along, (a + b) / 2).addScaledVector(up, tall / 2), along, up, out,
      wide: b - a, tall,
      room: id < 8 ? [(hall - wide) / 2 + a, 0.25, hall, Math.max(3, tall + 0.4)] : [0.2 + a, 0.2, wide + 0.5, tall + 0.4],
      look: [0.02, id < 8 ? 5 : 3.6, id < 8 ? id : -1, lamps],
      dice: fract(lamps * 7.31 + id * 0.377), round: false, tone: dark,
    }
  }
  const u = Math.floor(u0 + 1e-3 + within(x, 0.9999) * (u1 - u0)),
    v = Math.floor(v0 + 1e-3 + within(y, 0.9999) * (v1 - v0)),
    bay = wide / (u1 - u0),
    storey = tall / (v1 - v0),
    // As the frame round each bay is drawn (src/windowGrid.ts).
    side = 0.033,
    foot = 0.062
  // A band may start or end inside a bay.
  const a = Math.max(u + side, u0), b = Math.min(u + 1 - side, u1), c = Math.max(v + foot, v0), d = Math.min(v + 1 - foot, v1)
  return {
    at: corner.addScaledVector(along, ((a + b) / 2 - u0) * bay).addScaledVector(up, ((c + d) / 2 - v0) * storey), along, up, out,
    wide: Math.max(0, b - a) * bay, tall: Math.max(0, d - c) * storey,
    room: [(a - u) * bay, (c - v) * storey, bay, storey],
    look: [0.02, 4.5, -1, 0],
    dice: fract(Math.sin(u * 13.361 + v * 81.12) * 437.73), round: false, tone: dark,
  }
}

// ---- Drawing them ----
const vertex = `
attribute vec2 size;attribute vec4 room,look;attribute vec4 tone;attribute float dice;
varying vec2 vAt;varying vec3 vInto;varying float vFar;
flat varying vec2 vSize;flat varying vec4 vRoom,vLook,vTone;flat varying float vDice;
void main(){
  vec4 at=modelMatrix*instanceMatrix*vec4(position,1.);
  mat3 wall=mat3(instanceMatrix);
  vec3 ray=at.xyz-cameraPosition;
  vInto=vec3(dot(ray,wall[0])/size.x,dot(ray,wall[1])/size.y,dot(ray,wall[2]));
  vAt=uv*size;vSize=size;vRoom=room;vLook=look;vTone=tone;vDice=dice;
  vec4 mv=viewMatrix*at;
  vFar=length(mv.xyz);
  gl_Position=projectionMatrix*mv;
}`
// The rooms are the ones behind the glass of src/facadeSkin.ts, at any quality:
// there are never enough of these on screen to be worth a plainer one.
const fragment = `
#ifndef FINE_DETAIL
#define FINE_DETAIL
#endif
uniform vec3 ambient,haze;uniform float fog,dusk,gridPower;uniform sampler2D shopAtlas;
varying vec2 vAt;varying vec3 vInto;varying float vFar;
flat varying vec2 vSize;flat varying vec4 vRoom,vLook,vTone;flat varying float vDice;
${skyGlsl}
${townGlass}
${heatGlsl}
float past(vec2 p){
  vec2 q=min(p,vSize-p);
  float e=min(q.x,q.y),r=vSize.x*.5;
  if(vTone.w>.5&&p.y>vSize.y-r)e=min(e,r-length(p-vec2(r,vSize.y-r)));
  return e;
}
void main(){
  if(past(vAt)<0.)discard;
  vec3 into=normalize(vInto);
  into.z=min(into.z,-.06);
  vec2 deep=vAt-into.xy/into.z*vLook.x;
  float edge=past(deep);
  float day=clamp(hazeEdge.g*1.5,0.,1.);
  vec3 c;
  if(edge<0.){
    // The thickness of the wall.
    c=vTone.rgb*ambient*(deep.y>vSize.y?.2:deep.y<0.?.55:.36);
  }else if(edge<.03&&vLook.x>.03){
    c=vec3(.045,.043,.04)*ambient;
  }else{
    vec2 from=vRoom.xy+clamp(deep,vec2(0.),vSize);
    vec4 box=roomBehind(from,vRoom.zw,vLook.y,into,vDice);
    float lamp=max(0.,-box.a),away=box.a<0.?.3:box.a;
    vec3 bulbs,light;
    if(vLook.z>-.5){
      // The shop's own picture, on its far wall and halfway back.
      float id=vLook.z,lod=clamp(log2(vFar/9.),0.,4.);
      vec2 tile=vec2(mod(id,4.),floor(id/4.)),grid=vec2(.25,1./6.);
      vec2 back=clamp((from+into.xy*(vLook.y/-into.z))/vRoom.zw,.012,.988);
      vec2 mid=(from+into.xy*(1.5/-into.z))/vRoom.zw,kept=clamp(mid,.012,.988);
      vec3 wall=textureLod(shopAtlas,(tile+back)*grid,lod).rgb;
      vec4 front=textureLod(shopAtlas,(tile+vec2(0.,2.)+kept)*grid,lod);
      box.rgb=mix(box.rgb,wall*1.15,step(.995,box.a));
      bulbs=vec3(1.05,.88,.66)*mix(.06,1.,smoothstep(.18,.68,vLook.w))*gridPower;
      light=vec3(.3*day*(1.-.62*away))+bulbs*mix(.09,.62,dusk);
      c=box.rgb*light+lamp*bulbs*mix(.5,1.5,dusk);
      c=mix(c,front.rgb*(vec3(.4*day)+bulbs*mix(.09,.6,dusk)),front.a*step(abs(mid.x-.5),.488)*step(abs(mid.y-.5),.488));
    }else{
      bulbs=vec3(1.,.72,.42)*dusk*gridPower*step(.79,fract(vDice*713.3));
      c=box.rgb*(vec3(.012,.014,.019)+.21*day*(1.-.72*away)+(.52-.2*away)*bulbs)+lamp*2.2*bulbs;
    }
    // Daylight falls on the sill and the first of the floor.
    c*=.62+.5*exp(-3.*max(0.,edge));
  }
  c=mix(haze,c,exp(-fog*fog*vFar*vFar));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // The air of the room comes out to a thermal camera, warmer than the wall.
  if(heatOn.x>0.)gl_FragColor=heatOut(heatFar(heatOn.z+(edge<0.?.02:edge<.03?0.:.10),vFar));
}`

/** What a wall is asked for: rays against it, and the glass noted near a point. */
export type Glazed = {
  collision: readonly T.Mesh[]
  glassAt(x: number, y: number, z: number, reach: number): number[]
}

export class Openings extends T.InstancedMesh<T.PlaneGeometry, T.ShaderMaterial> {
  private held = new Map<string, Pane>()
  private quality = 2
  private stale = false
  private eye = V(1e9, 0, 0)
  private ray = new T.Raycaster()
  private own: Record<'size' | 'room' | 'look' | 'tone' | 'dice', T.InstancedBufferAttribute>
  constructor() {
    const most = openings[3],
      g = new T.PlaneGeometry(1, 1),
      own = {} as Record<string, T.InstancedBufferAttribute>
    for (const [name, n] of Object.entries({ size: 2, room: 4, look: 4, tone: 4, dice: 1 })) g.setAttribute(name, (own[name] = new T.InstancedBufferAttribute(new Float32Array(most * n), n)))
    super(
      g,
      new T.ShaderMaterial({
        vertexShader: vertex, fragmentShader: fragment, side: T.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -6,
        uniforms: {
          ...skyUniforms, ...heatUniforms, dusk: { value: 0 }, gridPower,
          shopAtlas: { value: null },
          ambient: { value: new T.Color(1, 1, 1) }, haze: { value: new T.Color(1, 1, 1) }, fog: { value: 0 },
        },
      }),
      most
    )
    this.own = own
    this.count = 0
    this.visible = this.frustumCulled = false
    // Ahead of the walls, which then needn't be painted where it is open.
    this.renderOrder = -1
    this.name = 'openings'
    this.ray.firstHitOnly = true
  }
  /** How many windows are out. */
  get live() {
    return this.held.size
  }
  setQuality(q: number) {
    this.quality = Math.max(0, Math.min(3, q))
    this.trim()
    this.stale = true
  }
  empty() {
    this.held.clear()
    this.stale = true
  }
  private trim() {
    while (this.held.size > openings[this.quality]) this.held.delete(this.held.keys().next().value!)
  }
  private keyOf({ at }: Pane) {
    return [at.x, at.y, at.z].map((n) => Math.round(n * 4)).join()
  }
  /** True if it had its glass until now. */
  private open(pane: Pane, towards: T.Vector3) {
    if (!(pane.wide > 0.25 && pane.tall > 0.25)) return false
    const key = this.keyOf(pane)
    if (this.held.has(key)) return false
    // Outward is the side it was struck from.
    if (pane.out.dot(V().subVectors(towards, pane.at)) < 0) pane.out.negate()
    this.held.set(key, pane)
    this.trim()
    this.stale = true
    return true
  }

  /**
   * A round from `from` stops at `point`, on `wall` if a ray found it. The
   * window it went through and whether that was whole, or nothing.
   */
  strike(from: T.Vector3, point: T.Vector3, wall: T.Intersection | undefined, city: Glazed): { pane: Pane; whole: boolean } | undefined {
    const way = V().subVectors(point, from).normalize()
    const near = city.glassAt(point.x, point.y, point.z, 3)
    let pane = notedPane(near, point, way, 1.6)
    if (!pane && wall) {
      pane = wallPane(wall)
      if (pane && this.fronted(near, pane)) pane = undefined
    }
    return pane && { pane, whole: this.open(pane, from) }
  }
  // Shopfronts stand before the wall's own ground floor, whose windows they hide.
  private fronted(near: number[], { at, out }: Pane) {
    for (let j = 0; j < near.length; j += span) {
      if (near[j + 13] !== shop) continue
      const off = (at.x - near[j]) * out.x + (at.z - near[j + 2]) * out.z
      if (Math.abs(off) < 0.5 && at.y > near[j + 1] - 0.6 && at.y < near[j + 1] + near[j + 7] + 0.9) return true
    }
    return false
  }

  /** A blast at `at` takes the windows it can see within `reach`, `most` of them. Those that went, nearest first. */
  blast(at: T.Vector3, reach: number, city: Glazed, most = blown[this.quality]): Pane[] {
    const near = city.glassAt(at.x, at.y, at.z, reach + 2),
      found = new Map<string, Pane>()
    const round = this.quality ? 28 : 18
    this.ray.far = reach
    for (const rise of this.quality ? [0.02, 0.32, 0.7] : [0.05, 0.45])
      for (let i = 0; i < round; i++) {
        const a = ((i + rise) / round) * 2 * Math.PI
        this.ray.set(at, V(Math.cos(a) * Math.cos(rise), Math.sin(rise), Math.sin(a) * Math.cos(rise)))
        const wall = this.ray.intersectObjects(city.collision as T.Mesh[], false)[0]
        if (!wall) continue
        let pane = notedPane(near, wall.point, undefined, 1.3)
        if (!pane) {
          pane = wallPane(wall, true)
          if (pane && this.fronted(near, pane)) pane = undefined
        }
        if (pane && pane.at.distanceTo(at) < reach) found.set(this.keyOf(pane), pane)
      }
    return [...found.values()]
      .sort((a, b) => a.at.distanceToSquared(at) - b.at.distanceToSquared(at))
      .filter((p) => !this.held.has(this.keyOf(p)))
      .slice(0, most)
      .filter((p) => this.open(p, at))
  }

  update(eye: T.Vector3, inside: boolean) {
    if (this.held.size && (this.stale || eye.distanceToSquared(this.eye) > 400)) this.lay(eye)
    if (!this.held.size) this.count = 0
    this.visible = this.count > 0 && !inside
  }
  private lay(eye: T.Vector3) {
    this.stale = false
    this.eye.copy(eye)
    this.material.uniforms.shopAtlas.value ??= shopAtlas()
    const m = new T.Matrix4(),
      { size, room, look, tone, dice } = this.own
    let n = 0
    for (const p of this.held.values()) {
      if (p.at.distanceToSquared(eye) > seen * seen) continue
      m.makeBasis(p.along.clone().multiplyScalar(p.wide), p.up.clone().multiplyScalar(p.tall), p.out)
      m.setPosition(p.at.x + p.out.x * 0.012, p.at.y, p.at.z + p.out.z * 0.012)
      this.setMatrixAt(n, m)
      size.setXY(n, p.wide, p.tall)
      room.setXYZW(n, ...p.room)
      look.setXYZW(n, ...p.look)
      tone.setXYZW(n, ...p.tone, +p.round)
      dice.setX(n++, p.dice)
    }
    this.count = n
    for (const a of [this.instanceMatrix, size, room, look, tone, dice]) a.needsUpdate = true
  }
}
