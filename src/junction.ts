import { avenue } from './avenuePlan'
import { paving as fittedRoad } from './pavedEdges'
import { crossStreet, surveyNode } from './northStreets'
import { cut } from './roadJoin'
import { lampSites } from './lampSites'
import tables from './data/signals.json'
import { inLane } from './clearance'
import type { Batch, V } from './mesh'
import { atOnce } from './slices'
import type { Point, Road, World } from './world'

// Only trim at real shared road nodes, never at a crossing inferred from
// bounding boxes. City linework is quantized to decimetres.
type Arm = { road: Road; u: number; v: number }
const nodes = new WeakMap<World, Map<string, Arm[]>>()
const key = (p: Point) => Math.round(p[0] * 10) + ',' + Math.round(p[1] * 10)

function index(world: World) {
  const map = new Map<string, Arm[]>()
  nodes.set(world, map)
  for (const r of world.roads) {
    if (r.foot || r.bridge != null || r.w < 6) continue
    for (let i = 1; i < r.p.length; i++) {
      const a = r.p[i - 1],
        b = r.p[i]
      const x = b[0] - a[0],
        z = b[1] - a[1],
        size = Math.hypot(x, z)
      if (size < 0.25) continue
      const arm = { road: r, u: x / size, v: z / size }
      for (const p of [a, b]) {
        const k = key(p)
        if (!map.has(k)) map.set(k, [])
        map.get(k)!.push(arm)
      }
    }
  }
  return map
}

export function paintBounds(w: World, road: Road, i: number) {
  const a = road.p[i - 1],
    b = road.p[i]
  const x = b[0] - a[0],
    z = b[1] - a[1],
    length = Math.hypot(x, z)
  if (length < 0.25 || road.bridge != null || road.foot || road.w < 6) return { from: 0, to: length }
  const map = nodes.get(w) ?? index(w)
  const offset = (p: Point) => {
    let gap = 0
    for (const { road: other, u, v } of map.get(key(p)) ?? []) {
      if (other === road) continue
      const sine = Math.abs(x * v - z * u) / length
      // At shallow forks neither line defines a true cross street.
      if (sine < 0.58) continue
      const cosine = Math.abs(x * u + z * v) / length
      const width = (other.w + road.w * cosine) * 0.5
      gap = Math.max(gap, width / sine + 0.42)
    }
    // Third's routing line crosses the southern bike refuges. Its north
    // curb is at avenue v=1102.2, 10.6 m north of the Congress node.
    if (road.name === 'CONGRESS AVE' && p === a && p[0] === -372.8 && p[1] === 1049.2)
      gap = Math.max(gap, 10.95)
    return gap
  }
  const shift = cut(road, i)
  // Join offsets vary affinely along each edge. Reserve the larger end
  // displacement so a bend cannot slide either stripe back into the junction.
  const guard = Math.max(Math.abs(shift(0, road.w / 2)), Math.abs(shift(length, road.w / 2)))
  const first = offset(a),
    last = offset(b)
  const from = Math.min(length, first ? first + guard : 0)
  return { from, to: Math.max(from, length - (last ? last + guard : 0)) }
}

const active = new Map(tables.map(([x, z, id]) => [key([x, z]), id]))

// The City table locates intersections. Individual poles are estimated.
// On these approaches a widened cross street or continuous walk covers the
// ordinary pedestal line. Measure the crossing and post independently from
// the junction cut, and measure the lateral setback from the fitted curb.
type Corner = [street: string, sign: number, crossing: number, pole?: [along: number, setback: number]]
const cornerFit = new Map<number, Corner>([
  [256, ['E 11TH ST', 1, 4.6, [3.1, 0.92]]],
  [317, ['TRINITY ST', -1, 0, [0.5, 3.25]]],
  [147, ['W CESAR CHAVEZ ST', -1, 2.65, [8.5, 0.88]]],
  [296, ['E 7TH ST', -1, 7.42, [6.6, 0.8]]],
  [272, ['GUADALUPE ST', 1, 7.1, [8.1, 2.15]]],
  [286, ['E 8TH ST', 1, 8.03]], // San Jacinto opens to avenue u226 here.
  [287, ['E 8TH ST', -1, 7.04, [7.06, 0.82]]],
  // The fitted north edge of Sixth flares across the west curb
  // of Guadalupe. Shift the crossing west, leaving the mast in place.
  [300, ['W 6TH ST', 1, 4.3, [4.5, 0.73]]],
  [251, ['W 11TH ST', 1, 3.65, [4.4, 3.2]]],
])

// The lamp and curb tests use a segment grid. Reuse that grid for
// pedestrian paths and trunks, independently of the driveable lanes.
const pavement = new WeakMap<World, World>()
export const registerPedestrians = (w: World, planted?: Point[], lamps?: Point[]) =>
  atOnce(registeringPedestrians(w, planted, lamps))
export function* registeringPedestrians(w: World, planted: Point[] = [], lamps?: Point[]): Generator<void, World> {
  const roads: Road[] = (w.sidewalks ?? []).map((r) => ({ ...r, foot: false }))
  for (const [x, z] of [...(w.trees ?? []), ...planted]) {
    // A 2 cm segment with rounded ends approximates a trunk keepout.
    roads.push({
      w: 1.4,
      p: [
        [x - 0.01, z],
        [x + 0.01, z],
      ],
    })
  }
  for (const [n, r] of w.roads.entries()) {
    if (n % 100 === 0) yield
    for (let i = 1; i < r.p.length; i++) {
      const [x, z] = r.p[i - 1],
        [a, b] = r.p[i]
      const length = Math.hypot(a - x, b - z)
      if (length < 0.25) continue
      const u = (a - x) / length,
        v = (b - z) / length
      lampSites(w, r, i, (along, side) => {
        const px = x + u * along + v * side,
          pz = z + v * along - u * side
        lamps?.push([px,pz])
        roads.push({
          w: 1,
          p: [
            [px - 0.01, pz],
            [px + 0.01, pz],
          ],
        })
      })
    }
  }
  const paths = { ...w, roads }
  pavement.set(w, paths)
  return paths
}

export function approaches(w: World, road: Road, i: number) {
  const { from, to } = paintBounds(w, road, i)
  const [x, z] = road.p[i - 1],
    [endX, endZ] = road.p[i]
  const length = Math.hypot(endX - x, endZ - z)
  const u = (endX - x) / length,
    v = (endZ - z) / length
  const half = road.w / 2
  // Restrict furniture to usable, level road approaches. A node inside
  // a clipped span has no room for a full pedestrian crossing.
  function stop(sign: number, p: Point, edge: number) {
    const signal = active.get(key(surveyNode(p)))
    if (
      to - from < 11 ||
      half < 3 ||
      signal === undefined ||
      road.bridge != null ||
      road.foot ||
      (sign === 1 ? from === 0 : to === length)
    )
      return
    // Register both arms and both zebras against the 200-block sheet.
    // The controller stays beside the walk, several metres behind the
    // stripe where the protected lane ends.
    if (road.name === 'CONGRESS AVE' && ((x === -404.4 && z === 1151.4)||(x===-440.1&&z===1255.5))) {
      const project = (a: number, b: number) => {
        const [X,Z]=avenue(a,b)
        return [(X-x)*u+(Z-z)*v,(X-x)*v-(Z-z)*u]
      }
      if(z===1255.5){
        const [post,side]=sign===1?project(-28.16,1315.64):project(-49.13,1232.92)
        const start=project(-38,sign===1?1317.95:1226.49)[0]
        const end=project(-38,sign===1?1314.94:1229.48)[0]
        return {post,side,start,end,sign}
      }
      const [post,side]=sign===1?project(-27.42,1208.44):project(-48.93,1123.4)
      const start=project(-38,sign===1?1213.87:1119.05)[0]
      const end=project(-38,sign===1?1210.89:1121.98)[0]
      return {post,side,start,end,sign}
    }
    // Painted crossings follow the mapped walks even where the
    // supporting mast stands well back on the corner.
    const fit = cornerFit.get(signal)
    const corner = fit && fit[0] === road.name && fit[1] === sign ? fit : undefined
    let shift = corner ? sign * corner[2] : 0
    if(sign===1){
      if(z===1255.5&&road.name==='E CESAR CHAVEZ ST')shift=5.98
      if(z===1255.5&&road.name==='W CESAR CHAVEZ ST')shift=2.54
      if(z===1213.3&&road.name==='COLORADO ST')shift=2.84
      if(z===1294.6&&road.name==='BRAZOS ST')shift=3.87
    }else if(z===1255.5&&road.name==='W CESAR CHAVEZ ST')shift=-2.03
    // Pick the end of the crossing farther from nearby streetlamps.
    const a = edge + sign * 0.38,
      b = edge + sign * 2.32
    const clearance = (t: number) => Math.abs(t - 12 - 32 * Math.round((t - 12) / 32))
    const paths = pavement.get(w) ?? registerPedestrians(w)
    const options=clearance(a)>clearance(b)?[a,b]:[b,a]
    if(crossStreet(road)) options.push(edge+sign*1.35,edge+sign*3.35,edge+sign*4.35)
    // On wide approaches the updated curb can meet a pedestrian route
    // across both default positions. Try the gaps on this same corner.
    if(crossStreet(road)>=16)for(const t of [0.86,1.86,2.84,3.86,4.89,5.4])options.push(edge+sign*t)
    // Both usual offsets land in the San Jacinto return or the
    // crossing walk. Keep signal 150 and seat the mast further inland.
    const jacinto = sign===-1 && road.name==='E CESAR CHAVEZ ST' && x===-309.2
    if(jacinto)options.push(edge-5.24)
    // The Eighth Street corners and West Seventh at Lavaca have tree
    // wells or walk returns immediately alongside the curb. When the
    // standard pedestal line is occupied, check further into the verge.
    const tight = (road.name==='GUADALUPE ST' && x===-441.5 && sign===1) ||
      (road.name==='E 8TH ST' && sign<0 && (x===-204.1 || x===-75.8)) ||
      (sign>0 && ((road.name==='W 7TH ST' && x===-466.9) || (road.name==='W 8TH ST' && x===-432.5)))
    if(tight)for(let t=.6;t<=7.5;t+=.25)options.push(edge+sign*t)
    function candidate(post: number, margin: number, checkCurb = false) {
      if (clearance(post) < 0.94) return
      const nominal = -sign * (half + margin)
      const side = fittedRoad(road)?.offset(post, nominal) ?? nominal
      const px = x + u * post + v * side,
        pz = z + v * post - u * side
      if (inLane(w, px, pz, checkCurb ? undefined : road) || inLane(paths, px, pz)) return
      return { post, side, start: edge + shift, end: edge + shift + sign * 2.7, sign }
    }
    const margin = jacinto ? 0.72 : crossStreet(road) >= 16 ? 0.43 : 0.22
    for (const setback of tight ? [0, 0.31, 0.62, 0.93, 1.24, 1.55, 1.86] : [0]) {
      for (const post of options) {
        const arm = candidate(post, margin + setback)
        if (arm) return arm
      }
    }
    const fallback = corner?.[3]
    if (fallback && fallback[0] < to - from)
      return candidate(edge + sign * fallback[0], fallback[1], true)
  }
  const start = stop(1, road.p[i - 1], from)
  const end = stop(-1, road.p[i], to)
  if(road.name==='CONGRESS AVE'&&x===-440.1&&z===1255.5&&start&&end)
    return {from:start.end+.94,to:end.end-.51,start,end}
  if (road.name === 'CONGRESS AVE' && x === -404.4 && z === 1151.4 && start && end)
    return {from:start.end+2.01,to:end.end-2.84,start,end}
  return {from:start?start.end+.8:from,to:end?end.end-.8:to,start,end}
}

export function mast(
  solid: Batch,
  lights: Batch,
  pt: (along: number, side: number, up?: number) => V,
  stop: NonNullable<ReturnType<typeof approaches>['start']>,
  angle: number,
  street?: string
) {
  const { post, side, sign } = stop
  const [x, y, z] = pt(post, side)
  const u = Math.sin(angle),
    v = Math.cos(angle)
  const at = (s: number, up: number, d = 0): V => [
    x + (s - side) * v + d * u,
    y + up,
    z - (s - side) * u + d * v,
  ]
  const paint = 0x515954
  const span = Math.abs(side)
  // The road reference sits above the low slab at curb ramps. Extend
  // the lower end through that slab without moving the signal heads.
  solid.cyl(paint, x, y + 3.16, z, 0.124, 6.52, 0, 0, 7)
  // Keep each head over its own approach on the broad Capitol axis.
  // Arm lengths are inferred. Pole and crosswalk coordinates stay fixed.
  const avenue = street === 'CONGRESS AVE' && span >= 8
  const length = avenue ? Math.min(0.8, 1 - 1.98 / span) : 1.18
  solid.box(paint, ...at(side * (1 - length / 2), 6.26), span * length, 0.145, 0.155, angle)
  solid.box(0x4a524e, ...at(side, 1.52), 0.37, 0.45, 0.32, angle)
  for (const b of avenue ? [side * 0.69, side * 0.31] : [side * 0.52, -side * 0.044]) {
    solid.box(0x353a36, ...at(b, 5.96), 1.39, 0.53, 0.276, angle)
    for (let k = 0; k < 3; k++) {
      const pos = b + sign * (1 - k) * 0.413
      const base = lights.pos.length / 3
      // Faces point back into the junction. Discs share a flat backplate.
      // A negative V marks a flashing lens in the existing lighting batch.
      const tint = k === 0 ? 0xff0905 : k === 1 ? 0x3a3424 : 0x1b342c
      for (let j = 0; j < 10; j++) {
        const t = (Math.PI * j) / 5
        lights.vertex(...at(pos + 0.151 * Math.cos(t), 5.96 + 0.151 * Math.sin(t), -sign * 0.159), tint, 0, k === 0 ? -1 : 0)
      }
      for (let j = 1; j < 9; j++) lights.idx.push(base, base + j, base + j + 1)
      // Exchange the twelve triangles of the solid visor for a cutaway
      // hood and a folded access panel. The facing direction is local to
      // each approach. These details are inferred, like the arm length.
      const rim = (i: number, outer: boolean) => {
        const t = (i * Math.PI) / 4
        const depth = outer ? 0.26 + 0.14 * Math.sin(t) : 0.137
        return at(pos + 0.185 * Math.cos(t), 5.96 + 0.19 * Math.sin(t), -sign * depth)
      }
      for (let i = 0; i < 4; i++) {
        solid.quad(rim(i, false), rim(i, true), rim(i + 1, true), rim(i + 1, false), 0x424947, 1, 1, 0.58)
      }
      const panel = (height: number, d: number, width: number, end: number) =>
        at(pos + width * end, height, sign * d)
      for (const end of [-1, 1]) {
        solid.quad(
          panel(5.763, 0.15, 0.187, end),
          panel(5.755, 0.201, 0, 0),
          panel(6.165, 0.201, 0, 0),
          panel(6.157, 0.15, 0.187, end),
          0x737974,
          1,
          1,
          0.6
        )
      }
    }
  }
}
