import type { Building, Point } from './world'
import type { Plates } from './lavacaDetails'
import data from './data/uptown.json'
import courtData from './data/courts.json'
import { inset, special } from './uptownSites'
import { steps, type Slope } from './skirts'
import { strip } from './eastAvenuePlan'
import { nowRows, type NowRow } from './nowPlan'

// Measured roofs north of 15th Street, from the 2017 flight: nested flat
// levels (t) or pitched wings (r), with the grade at the middle (y).
type Row = NowRow
export const survey = data as unknown as Record<string, Row>
// Light courts and notches in the flat levels (pipeline/courts.py): by level
// (t) or for the whole building (own), with the floors they go down to (f),
// and halls whose wings were measured again (r).
type Ringed = [number, (Point[] | 0)?, ...Point[][]]
export type Court = { t?: Ringed[]; own?: Ringed[]; r?: number[][]; f?: [number, Point[]][] }
export const courts = courtData as unknown as Record<string, Court>
// The blocks along the freeway and those measured since share the form of
// these rows and the kit.
export const fits: Record<string, Row> = { ...survey, ...strip, ...nowRows }
for (const [id, { r }] of Object.entries(courts)) if (r && fits[id]) fits[id] = { ...fits[id], r }
export const isUptown = (id: string) => Object.hasOwn(survey, id)

/** Top of the main wall under a pitched roof, and the wings above it. */
export function wallTop(row: Row) {
  const wings = row.r!
  const size = Math.max(...wings.map((w) => w[2] * w[3]))
  return Math.max(row.y + 2.3, Math.min(...wings.filter((w) => w[2] * w[3] > size * 0.3).map((w) => w[5])))
}
const ring = ([x, z, l, w, a]: number[]): Point[] => {
  const c = Math.cos(a),
    s = Math.sin(a)
  return [
    [-l, -w],
    [-l, w],
    [l, w],
    [l, -w],
  ].map(([u, v]) => [x + u * c - v * s, z + u * s + v * c])
}

// Pitched roofs that a public stair reaches carry a small flat terrace on the
// main ridge, so the landing is level.
const terraces = new Set(['120121', '122294', '463093', '463180', '463418', '463452', '463774', '464587', '464938', '465718', '501737', '551602', '575894', '587941', '656127', '1329532'])
export const deckTop = (row: Row) => Math.max(...row.r!.map((w) => w[6])) + 0.35

/** An outline with holes, the level of the row it belongs to, and whether it is the floor of a court. */
export type Cut = { outer: Point[]; holes: Point[][]; level?: number; floor?: boolean; slope?: boolean }
const cuts = new WeakMap<Point[], Cut>()
export const cutOf = (p: Point[]) => cuts.get(p)
/** One ring for the even-odd test every volume uses: the way to a hole and back cancels itself out. */
function ringed(outer: Point[], holes: Point[][], more: Partial<Cut>): Point[] {
  const p = holes.length ? [...outer, ...holes.flatMap((h) => [outer[0], ...h, h[0]])] : [...outer]
  cuts.set(p, { outer, holes, ...more })
  return p
}
function levels(b: Building, row: Row): Plates {
  const own = courts[b.id],
    flat = row.t ?? [[row.y + b.h, null] as [number, null]]
  if (!own) return flat.map(([h, p]) => [p ?? b.p, null, h])
  const plates: Plates = own.own
    ? own.own.map(([h, p, ...holes]) => [ringed(p || b.p, holes, {}), null, h])
    : flat.flatMap(([h, p], level): Plates => {
        const parts = own.t?.filter(([n]) => n === level) ?? []
        if (!parts.length) return [[ringed(p ?? b.p, [], { level }), null, h]]
        return parts.filter((q) => q.length > 1).map(([, q, ...holes]) => [ringed(q || (p ?? b.p), holes, { level }), null, h])
      })
  return [...plates, ...(own.f ?? []).map(([h, p]): Plates[number] => [ringed(p, [], { floor: true }), null, h])]
}
/** The slopes on the flat levels of a row, each with its flat middle. */
export const slopesOf = (b: Building, row: Row): (Slope & { l: number; c?: number; roof?: number; paint?: number })[] =>
  (row.s ?? []).map((q) => {
    const [y, p] = row.t![q.l],
      o = q.o ?? p ?? b.p
    return { ...q, o, i: q.by === undefined ? q.i : inset(o, q.by), y }
  })
const cache = new Map<string, Plates>()
export function uptownPlates(b: Building): Plates {
  let plates = cache.get(b.id)
  if (plates) return plates
  const row = fits[b.id],
    own = special(b, row.y)
  if (own) plates = own
  else if (row.r) {
    const top = wallTop(row)
    const court = courts[b.id]?.t?.[0]
    plates = [[court ? ringed(b.p, court.slice(2) as Point[][], {}) : b.p, null, top]]
    for (const [h, p] of courts[b.id]?.f ?? []) plates.push([ringed(p, [], { floor: true }), null, h])
    for (const w of row.r) if (w[6] - top > 0.6) plates.push([ring(w), top, Math.max(w[5], top) + (w[6] - Math.max(w[5], top)) * 0.45])
    for (const [h, p] of row.u ?? []) plates.push([p, null, h])
  } else {
    plates = levels(b, row)
    for (const q of slopesOf(b, row)) {
      const more = steps(q, null)
      if (q.c !== undefined && q.c > q.y + 0.1) more.push([[...q.i], null, q.c])
      for (const [p] of more) cuts.set(p, { outer: p, holes: [], slope: true })
      plates.push(...more)
    }
  }
  if (terraces.has(b.id) && row.r && !own) plates.push([terrace(row), null, deckTop(row)])
  cache.set(b.id, plates)
  return plates
}

export function terrace(row: Row): Point[] {
  const [x, z, l, w, a] = [...row.r!].sort((p, q) => q[6] - p[6])[0]
  return ring([x, z, Math.min(3.1, l), Math.max(2.9, Math.min(3.1, w)), a])
}
const stairs = new Set(['119940', '123302', '124503', '156244', '219325', '462975', '463679', '464270', '466129', '486277', '502366', '503045', '504518', '529639', '529861', '590259', '466589', '508206'])
export const hasStair = (id: string) => stairs.has(id) || terraces.has(id)
export const hasTerrace = (id: string) => terraces.has(id)
export const within = (x: number, z: number, p: Point[]) => {
  let hit = false
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [a, b] = p[i],
      [c, d] = p[j]
    if (b > z !== d > z && x < ((c - a) * (z - b)) / (d - b) + a) hit = !hit
  }
  return hit
}
const reach = (x: number, z: number, p: Point[]) =>
  Math.min(
    ...p.map(([a, b], i) => {
      const [c, d] = p[(i + 1) % p.length],
        l = (c - a) ** 2 + (d - b) ** 2,
        t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)) : 0
      return Math.hypot(x - a - t * (c - a), z - b - t * (d - b))
    })
  )
/** The open roof a stair leads to: its plate and the point farthest from any edge. */
export function uptownDeck(b: Building, oldY: number) {
  const volumes = uptownPlates(b),
    own = terraces.has(b.id) && fits[b.id].r ? [volumes[volumes.length - 1]] : volumes
  const xs = b.p.map((q) => q[0]),
    zs = b.p.map((q) => q[1]),
    x0 = Math.min(...xs),
    z0 = Math.min(...zs),
    w = Math.max(...xs) - x0,
    d = Math.max(...zs) - z0
  const point: Point = [x0 + w / 2, z0 + d / 2]
  let best = -Infinity,
    plate = own[0],
    site = point
  const n = own !== volumes ? 60 : 30
  for (let i = 1; i < n; i++)
    for (let j = 1; j < n; j++) {
      const x = x0 + (w * i) / n,
        z = z0 + (d * j) / n
      const here = own.filter(([p]) => within(x, z, p))
      if (!here.length) continue
      const roof = here.reduce((p, q) => (q[2] > p[2] ? q : p))
      const room = Math.min(...volumes.filter((v) => v === roof || v[2] > roof[2]).map(([p]) => reach(x, z, p)), 2.6)
      if (room < 1.2) continue
      // Stay close to the middle, where older saves stand.
      const score = room - 0.2 * Math.hypot(x - point[0], z - point[1])
      if (score > best) [best, plate, site] = [score, roof, [x, z]]
    }
  return { volumes, plate, y: plate[2], point: site, oldY }
}
