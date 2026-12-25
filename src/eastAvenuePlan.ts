import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import data from './data/eastAvenue.json'
import { siteFrame, outward, solid } from './siteFrame'

// The blocks that face either frontage road of Interstate 35, once East
// Avenue. Roof fits use the same rows as the university blocks; `g` is the
// grade beside the walls (low, middle, high) and `n` marks a building newer
// than the 2017 flight. Nothing here may import the renderer.
export type StripRow = { y: number; g?: number[]; n?: number; t?: [number, Point[] | null][]; r?: number[][] }
export const strip = data.rows as unknown as Record<string, StripRow>
export const isStrip = (id: string) => Object.hasOwn(strip, id)
/** First-row buildings past the play boundary: drawn, never entered. */
export const beyond = data.outer as unknown as Building[]

/** The site frame of a rectangular footprint: long side along u. */
export function boxOf(p: Point[]) {
  let best = 0,
    turn = 0
  p.forEach(([x, z], i) => {
    const [X, Z] = p[(i + 1) % p.length],
      l = Math.hypot(X - x, Z - z)
    if (l > best) [best, turn] = [l, Math.atan2(Z - z, X - x)]
  })
  const f = siteFrame([0, 0], turn),
    q = p.map(([x, z]) => f.local(x, z)),
    us = q.map((a) => a[0]),
    vs = q.map((a) => a[1])
  const u0 = Math.min(...us),
    u1 = Math.max(...us),
    v0 = Math.min(...vs),
    v1 = Math.max(...vs)
  const mid = f.point((u0 + u1) / 2, (v0 + v1) / 2)
  return { f: siteFrame(mid, turn), l: (u1 - u0) / 2, w: (v1 - v0) / 2 }
}

// Open canopies over fuel pumps. The deck height comes from the flight; the
// clearance, columns and islands follow ordinary practice.
export const canopies = ['486605', '508206', '505801', '591998', '652720', '652563']
export const fascia = 0.95
export function pumpColumns(b: Building) {
  const { f, l, w } = boxOf(b.p),
    n = Math.max(2, Math.round((l * 2) / 7.6))
  const rows = w > 5 ? [-w * 0.45, w * 0.45] : [0]
  return Array.from({ length: n }, (_, i) => rows.map((v) => [((i + 0.5) / n - 0.5) * 2 * l, v] as Point))
    .flat()
    .map(([u, v]) => ({ u, v, p: f.point(u, v) }))
}
/** The shop of this station lies beyond the edge of the map. Its way in is a pay
 * booth under the canopy, on the side toward the street. */
export const boothId = '508206'
export function payBooth(b: Building) {
  const { f, w } = boxOf(b.p),
    side = f.point(0, w)[0] < f.point(0, -w)[0] ? 1 : -1,
    [near, far] = [side * (w - 0.2), side * (w - 2.3)]
  return { rect: f.rect(-1.45, Math.min(near, far), 1.45, Math.max(near, far)), door: f.point(0, near), out: f.point(0, near + side), h: 3.3 }
}
function canopy(b: Building): Plates {
  const row = strip[b.id],
    { f } = boxOf(b.p),
    top = row.t?.[0][0] ?? row.y + b.h
  return [
    [outward(b.p), top - fascia, top],
    ...pumpColumns(b).map(({ u, v }) => solid(f.rect(u - 0.55, v - 0.45, u + 0.55, v + 0.45), top - fascia)),
    ...(b.id === boothId ? [solid(payBooth(b).rect, row.y + payBooth(b).h)] : []),
  ]
}

// The indoor practice field: one barrel vault from kerb height to 18.6 m.
export const vault = { id: '504902', eave: 58.4, crown: 73.9 }
export const vaultRise = (s: number) => vault.eave + (vault.crown - vault.eave) * Math.sqrt(Math.max(0, 1 - s * s))
function dome(b: Building): Plates {
  const [x, z, l, w, a] = strip[b.id].r![0],
    f = siteFrame([x, z], a)
  return [
    [b.p, null, vault.eave],
    ...[0.94, 0.78, 0.5].map((s) => solid(f.rect(-l, -w * s, l, w * s), vaultRise(s * 1.02))),
  ]
}
/** Pavilions on open posts beside the practice fields and the tennis courts. */
export const pavilions = ['719494', '652998']
export function pavilionPosts(b: Building) {
  const { f, l, w } = boxOf(b.p),
    n = Math.round((l * 2) / 6)
  return Array.from({ length: n + 1 }, (_, i) => [-1, 1].map((s) => f.point((i / n - 0.5) * 2 * (l - 0.5), s * (w - 0.5)))).flat()
}
function pavilion(b: Building): Plates {
  const row = strip[b.id],
    eave = row.r?.[0][5] ?? row.y + b.h - 1.2
  const post = (p: Point): Plates[number] => solid([[p[0] - 0.22, p[1] - 0.22], [p[0] - 0.22, p[1] + 0.22], [p[0] + 0.22, p[1] + 0.22], [p[0] + 0.22, p[1] - 0.22]], eave)
  return [[outward(b.p), eave - 0.25, eave + 0.8], ...pavilionPosts(b).map(post)]
}

// Blocks finished after the flight. The City gives an outline and one height;
// the split into podium and wings follows photographs and is approximate.
// Rows are [u0, v0, u1, v1, top] in a frame turned with the frontage road.
const massing: Record<string, { at: Point; turn: number; base: number; parts: number[][] }> = {
  // Terraced podium to the freeway, a long tower and a lower south wing.
  '597125': { at: [820.6, 378.3], turn: 1.875, base: 32.6, parts: [[-44, 4, -13, 25, 78], [-13, 3, -4, 26, 80], [-4, 4, 27, 25, 78], [27, 2, 48, 26, 81], [27.2, -17, 46, 1.9, 64.5], [-40, -15, -13.2, 3.9, 70]] },
  // Five storeys of flats round two courts.
  '656209': { at: [759.3, 576.8], turn: 1.823, base: 34.5, parts: [[-60, 14, 60, 31, 55.5], [-60, -31, 60, -14, 57], [-62, -14, -47, 14, 57], [-8, -14, 8, 14, 55.5], [47, -14, 60, 14, 54]] },
  // Shops and a supermarket below, wings of flats above.
  '505597': { at: [592.8, 1179.6], turn: 0.368, base: 22.2, parts: [[-62, -29, 62, -11, 49.8], [-62, 12, 62, 29, 42.5], [-62, -11, -43, 12, 49.8], [42, -11, 62, 12, 42.5]] },
}
function massed(b: Building): Plates {
  const { at, turn, base, parts } = massing[b.id],
    f = siteFrame(at, turn)
  // A hair apart, so no wing counts as standing on its neighbour.
  return [[b.p, null, base], ...parts.map(([u, v, U, V, top]) => solid(f.rect(u + 0.04, v + 0.04, U - 0.04, V - 0.04), top))]
}

export const stripSites: Record<string, (b: Building, y: number) => Plates> = {
  [vault.id]: dome,
  ...Object.fromEntries(Object.keys(massing).map((id) => [id, massed])),
  ...Object.fromEntries(canopies.map((id) => [id, canopy])),
  ...Object.fromEntries(pavilions.map((id) => [id, pavilion])),
}
