import type { Batch } from './mesh'
import type { Building, Point } from './world'
import type { Face } from './frontage'
import type { Ground } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import frontage from './data/frontage.json'
import { cutOf, deckTop, fits, hasStair, hasTerrace, slopesOf, terrace, uptownPlates, wallTop, within } from './uptownPlan'
import { curb, slopes } from './skirts'
import { styleOf, type Style } from './uptownLooks'
import {
  area, deck, edgeFace, entry, facing, flatRoof, footing, ledge, longest, openings, pane, pitchedRoof, shops, skin,
  slope, tint, wingRing, type Look, type Stage,
} from './uptownKit'
import { models } from './uptownModels'
import { isGone } from './nowPlan'
import { facingRoad } from './eastAvenueLooks'
import { isClay, roofTone } from './roofTones'

const streets = frontage as unknown as Record<string, [number, number][]>
export function stageFor(g: Batch, b: Building, ground: Ground, near: boolean, light: Batch): Stage {
  const y = fits[b.id].y
  return { g, b, ground, near, light, seed: (+b.id.replace(/\D/g, '') || 7) % 9973, close: y + 15 }
}
/** Street edges of the outline, in the winding used for drawing. */
export function fronts(b: Building) {
  const n = b.p.length,
    flip = area(b.p) > 0
  const own = facingRoad[b.id]
  if (own && !streets[b.id]?.length) {
    const p = facing(b.p)
    return p.flatMap(([x, z], i) => {
      const [X, Z] = p[(i + 1) % n],
        l = Math.hypot(X - x, Z - z)
      return l > 4.5 && ((-(Z - z) * own[0] + (X - x) * own[1]) / l) > 0.72 ? [i] : []
    })
  }
  return (streets[b.id] ?? []).map(([i]) => (flip ? (2 * n - 2 - i) % n : i))
}

export function uptownExterior(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0, light: Batch = g) {
  if (isGone(b.id)) return
  const s = stageFor(g, b, ground, near, light),
    start = g.uv.length
  const model = models[b.id]
  if (model) model.exterior(s)
  else generic(s, styleOf(b))
  if (near) probeWindows(g, start, probe)
}
export function uptownDisplays(b: Building, g: Batch, ground: Ground) {
  if (isGone(b.id)) return
  const s = stageFor(g, b, ground, true, g)
  const model = models[b.id]
  if (model) return model.displays?.(s)
  const { look } = styleOf(b)
  if (look.street !== 'shops') return
  const ring = facing(b.p),
    top = fits[b.id].r ? wallTop(fits[b.id]) : uptownPlates(b)[0][2]
  for (const i of fronts(b)) {
    const f = edgeFace(g, ring, i)
    if (f.length > 4.5) shops(s, f, streetHead(s, f, look, top), s.seed + i * 13, true)
  }
}
const inside = ([x, z]: Point, p: Point[]) => within(x, z, p)
/** Height of the shopfront head, shared by the facade and its displays. */
function streetHead(s: Stage, f: Face, look: Look, top: number) {
  const [, hi] = slope(s, f)
  return Math.min(hi + (look.foot ? Math.min(look.foot.h, 5.2) : 4.3), top - 0.9)
}
/** One full-height wall from the pavement to the eave or parapet. */
export function rise(s: Stage, f: Face, style: Style, base: number | null, top: number, key: number, street: boolean, band = 0.55) {
  const part = base === null && style.split,
    y = part ? fits[s.b.id].y + part[0] : 0
  if (part && top - y > 4) {
    panel(s, f, part[1], null, y, key, street, 0)
    panel(s, f, style, y, top, key, false, band)
  } else panel(s, f, style, base, top, key, street, band)
  const { look } = style
  if (!look.fins || !s.near || f.length < 2) return
  // Blades start above the ground floor, and thin out where nobody can count them.
  const from = (base ?? slope(s, f)[1]) + (base === null ? look.foot?.h ?? 0 : 0),
    n = Math.round(f.length / look.fins)
  for (let i = 0; i <= n; i++) {
    const c = Math.min(f.length - 0.05, Math.max(0.05, (i * f.length) / n))
    f.g.quad(f.at(c, from, 0.02), f.at(c, from, 0.3), f.at(c, top, 0.3), f.at(c, top, 0.02), tint(look.paint, 0.86))
    f.g.quad(f.at(c, from, 0.3), f.at(c, from, 0.02), f.at(c, top, 0.02), f.at(c, top, 0.3), tint(look.paint, 1.05))
  }
}
function panel(s: Stage, f: Face, style: Style, base: number | null, top: number, key: number, street: boolean, band: number) {
  const { look, kind } = style,
    L = f.length
  if (L < 0.05 || top - (base ?? -99) < 0.05) return
  const [lo, hi] = base === null ? slope(s, f) : [base, base]
  let y = base === null ? Math.min(hi, top - 1) : base
  if (base === null) skin(f, look.foot?.clad ?? look.clad, look.foot?.paint ?? look.paint, 0, L, lo - 0.6, y)
  if (L < 1.4) return void skin(f, look.clad, look.paint, 0, L, y, top)
  if (kind === 'shed' || look.street === 'blank' && kind !== 'walkup') {
    skin(f, look.clad, look.paint, 0, L, y, top)
    if (s.near && base === null && L > 3) {
      f.plate(0x565a58, L / 2, y + 1.05, 0.04, Math.min(1.5, L * 0.5), 2.1)
      ledge(f, look.trim, 0, L, top - 0.22, top, 0.08)
    }
    return
  }
  if (kind === 'garage') {
    if (street && look.street === 'shops' && L > 5) {
      const Y = streetHead(s, f, look, top)
      shops(s, f, Y, key)
      y = Y
    }
    // The top slab is the surveyed roof; only the parapet stands above it.
    const roof = top - (look.parapet ?? 0.7)
    deck(s, f, y, roof, look, key)
    skin(f, look.clad, look.paint, 0, L, roof, top)
    return
  }
  const foot = look.foot
  if (base === null && street && look.street === 'shops' && L > 4.5 && top - hi > 3.4) {
    const Y = streetHead(s, f, look, top)
    skin(f, foot?.clad ?? look.clad, foot?.paint ?? look.paint, 0, L, y, Y, -0.02)
    shops(s, f, Y, key)
    ledge(f, look.trim, 0, L, Y, Y + 0.32, 0.16)
    y = Y + 0.32
  } else if (base === null && foot && top - y > foot.h + 2.5) {
    const Y = y + foot.h
    openings(s, f, { ...look, clad: foot.clad, paint: foot.paint, floor: Math.max(4, foot.h), sill: 0.2, h: 0.6, balcony: 0, bands: false }, y, Y, key)
    if (s.near) ledge(f, look.trim, 0, L, Y - 0.1, Y + 0.22, 0.12)
    y = Y
  }
  // Rows hang from the roof line, so floors stay level where the street falls.
  const storey = look.floor ?? 3.6,
    head = top - band,
    rows = Math.max(1, Math.floor((head - y) / storey + 0.3)),
    from = Math.max(y, head - rows * storey * Math.max(1, (head - y) / (rows * storey) > 1.35 ? 1 : (head - y) / (rows * storey)))
  if (from > y) skin(f, look.clad, look.paint, 0, L, y, from)
  openings(s, f, { ...look, floor: (head - from) / rows }, from, head, key)
  skin(f, look.clad, tint(look.paint, 1), 0, L, head, top)
  if (s.near && band > 0.5) ledge(f, look.trim, 0, L, top - 0.3, top, 0.14)
}

/** A look under the roof the aerial photograph shows at one level of a row. */
const roofed = (id: string, look: Look, level: number): Look => {
  const own = fits[id]?.c?.[level],
    roof = own ?? roofTone(id, level)
  return roof === undefined ? look : { ...look, roof, tile: own === undefined && isClay(id, level) && !!look.tile }
}
export function generic(s: Stage, style: Style, skip?: (i: number) => boolean) {
  const { b, near } = s,
    row = fits[b.id],
    ring = facing(b.p),
    { look } = style
  const street = new Set(fronts(b))
  const front = [...street].sort((i, j) => edgeFace(s.g, ring, j).length - edgeFace(s.g, ring, i).length)[0] ?? longest(ring)
  const walls = (p: Point[], base: number | null, top: number, band?: number, own = style, hidden?: (i: number) => boolean) => {
    for (let i = 0; i < p.length; i++) {
      if (base === null && skip?.(i) || hidden?.(i)) continue
      rise(s, edgeFace(s.g, p, i), own, base, top, (s.seed + i * 37) % 4000, base === null && !skip && street.has(i), band)
    }
  }
  // A light court has walls of its own, from its floor or the next level down.
  const courtWalls = (holes: Point[][] = [], top: number, lip: number, own = style) => {
    const plates = uptownPlates(b)
    for (const [k, hole] of holes.entries()) {
      const p = [...facing(hole)].reverse()
      for (let i = 0; i < p.length; i++) {
        const f = edgeFace(s.g, p, i)
        const under = [0.3, -0.3].map((d) => {
          const [x, , z] = f.at(f.length / 2, 0, d)
          return Math.max(top - 40, ...plates.filter(([q, , h]) => h < top - 0.1 && inside([x, z], q)).map((q) => q[2]))
        })
        rise(s, f, own, Math.max(...under), top + lip, (s.seed + k * 211 + i * 41) % 4000, false, lip + 0.25)
      }
    }
  }
  const courtFloor = (p: Point[], y: number) => s.g.cap(facing(p), y, 0x8f887d)
  const door = (top: number) => {
    if (!near || skip || style.kind === 'shed' || style.kind === 'garage' || (look.street === 'shops' && street.size)) return
    const f = edgeFace(s.g, ring, front)
    if (f.length < 3.2) return
    const t = f.length / 2,
      y = footing(s, f, t, 0.6) + 0.12
    if (style.kind === 'house' || style.kind === 'walkup') stoop(s, f, t, y, look, Math.min(top - y, 2.9), style.kind === 'house')
    else entry(s, f, t, y, Math.min(4.6, f.length * 0.35), Math.min(3.1, top - y - 0.4))
  }
  if (row.r) {
    const top = wallTop(row)
    walls(ring, null, top, 0.35)
    const holes = cutOf(uptownPlates(b)[0][0])?.holes
    s.g.cap(ring, top - 0.05, roofTone(b.id, 0) ?? tint(look.roof ?? 0x6d655c, 0.9), holes)
    courtWalls(holes, top, 0)
    for (const [p, , y] of uptownPlates(b)) if (cutOf(p)?.floor) courtFloor(p, y)
    const towers = row.u?.length ?? 0
    for (const [i, w] of row.r.entries()) {
      const [, , , , , eave] = w
      if (w[6] < top + 0.3) continue
      if (eave > top + 0.5) for (let i = 0, p = facing(wingRing(w)); i < 4; i++) rise(s, edgeFace(s.g, p, i), style, top, eave, (s.seed + i * 53) % 4000, false, 0.35)
      pitchedRoof(s, eave < top ? [...w.slice(0, 5), top, ...w.slice(6)] : w, roofed(b.id, look, 1 + towers + i))
    }
    // Flat towers that stand in the wings rise from the lowest eave around them.
    for (const [i, [h, p]] of (row.u ?? []).entries()) {
      const q = facing(p),
        own = style.tier?.(h) ?? style,
        lip = own.look.parapet ?? 0.7
      walls(q, top, h + lip, lip + 0.25, own)
      flatRoof(s, q, h, roofed(b.id, own.look, i + 1))
    }
    if (style.kind === 'house' && near) chimney(s, row.r[0])
    if (style.kind === 'church') spire(s, row.r)
    if (hasTerrace(b.id)) {
      const p = facing(terrace(row)),
        Y = deckTop(row)
      for (let i = 0; i < 4; i++) {
        const f = edgeFace(s.g, p, i)
        skin(f, 'plain', look.trim, 0, f.length, Y - 3, Y)
      }
      s.g.cap(p, Y, 0x8f8a80)
    }
    door(top)
    return
  }
  const plates = uptownPlates(b),
    leaning = slopesOf(b, row)
  plates.forEach(([p, , top], i) => {
    const cut = cutOf(p),
      level = cut ? cut.level ?? 0 : i,
      holes = cut?.holes
    if (cut?.slope) return
    if (cut?.floor) return courtFloor(p, top)
    const q = i && cut?.outer !== b.p ? facing(cut?.outer ?? p) : ring
    let base: number | null = null
    if (i) {
      base = plates[0][2]
      for (let j = 1; j < i; j++) if (leaning.length && plates[j][2] > top) continue
      else if (inside(q[0], plates[j][0]) || inside(q[Math.floor(q.length / 2)], plates[j][0])) base = Math.max(base, plates[j][2])
    }
    // Small raised blocks are plant screens and stair heads. Taller slim
    // wings are part of the building, except the stair towers of garages.
    const size = Math.abs(area(q)) / 2
    // Nothing shows along an edge that another level covers.
    const hidden = (j: number) => {
      const f = edgeFace(s.g, q, j)
      return i > 0 && f.length > 0.3 && [0.08, 0.5, 0.92].every((t) => {
        const [x, , z] = f.at(t * f.length, 0, 0.25)
        return plates.some(([o, , h], k) => k && k !== i && h > top - 0.15 && inside([x, z], o))
      })
    }
    const over = leaning.filter((e) => e.l === i)
    if (over.length) {
      walls(q, base, top, 0.35, style.tier?.(top) ?? style, hidden)
      const tone = over[0].paint ?? roofTone(b.id) ?? look.roof ?? 0x5d5651
      s.g.cap(q, top - 0.06, tint(tone, 0.8))
      for (const e of over) {
        slopes(s.g, e, (k) => tint(tone, [1, 0.9, 0.96, 0.92][k % 4]), e.paint === undefined && isClay(b.id))
        if (e.c === undefined) continue
        if (e.Y - e.c > 0.1) curb(s.g, e.i, e.c, e.Y, 0x77726c, true)
        flatRoof(s, facing(e.i), e.c, { ...look, roof: e.roof, tile: false, parapet: 0.12 }, true, () => true)
      }
      return
    }
    if (i && (top - base! < 2.6 || (size < 90 && (top - base! < 10 || style.kind === 'garage')))) {
      for (let j = 0; j < q.length; j++) if (!hidden(j)) skin(edgeFace(s.g, q, j), look.clad === 'plain' ? 'plain' : look.clad, tint(look.paint, 0.94), 0, edgeFace(s.g, q, j).length, base!, top + 0.12)
      courtWalls(holes, top, 0.12)
      flatRoof(s, q, top, { ...roofed(b.id, look, level), parapet: 0.12 }, false, hidden, holes)
      return
    }
    const own = style.tier?.(top) ?? style,
      lip = own.look.parapet ?? 0.7
    walls(q, base, top + lip, own.kind === 'garage' ? 0 : lip + 0.25, own, hidden)
    courtWalls(holes, top, lip, own)
    flatRoof(s, q, top, roofed(b.id, own.look, level), own.kind !== 'garage' && !hasStair(b.id), hidden, holes)
  })
  door(plates[0][2])
}
/** A small roofed porch or door hood on two posts. */
function stoop(s: Stage, f: Face, t: number, y: number, look: Look, h: number, porch: boolean) {
  const half = porch ? Math.min(f.length * 0.42, 3.4) : 1.1,
    out = porch ? 1.9 : 1.1,
    { g, at } = f
  f.plate(look.trim, t, y + 1.12, 0.04, 1.35, 2.3)
  f.plate(porch ? 0x5a3f33 : 0x3f4a4d, t, y + 1.05, 0.055, 1.02, 2.1)
  pane(f, 0x33434a, t - 0.28, t + 0.28, y + 1.35, y + 1.9, 0.07, 1, 0, 4602)
  const top = y + Math.min(h, 2.75)
  g.quad(at(t - half - 0.2, top, out + 0.2), at(t + half + 0.2, top, out + 0.2), at(t + half + 0.2, top + 0.55, 0), at(t - half - 0.2, top + 0.55, 0), look.roof ?? 0x5e5853)
  g.quad(at(t - half - 0.2, top - 0.02, 0), at(t + half + 0.2, top - 0.02, 0), at(t + half + 0.2, top - 0.02, out + 0.2), at(t - half - 0.2, top - 0.02, out + 0.2), look.trim)
  f.plate(look.trim, t, top - 0.1, out + 0.2, half * 2 + 0.4, 0.22)
  if (porch) {
    f.box(0x9a948a, t, y - 0.22, out / 2, half * 2, 0.3, out)
    for (const p of [-1, -0.34, 0.34, 1]) f.box(look.trim, t + p * (half - 0.1), (y + top) / 2 - 0.1, out - 0.1, 0.13, top - y, 0.13)
  }
  s.light.quad(at(t - 0.12, top - 0.05, out * 0.5 + 0.12), at(t + 0.12, top - 0.05, out * 0.5 + 0.12), at(t + 0.12, top - 0.05, out * 0.5 - 0.12), at(t - 0.12, top - 0.05, out * 0.5 - 0.12), 0xffd9a0)
}
function chimney(s: Stage, [x, z, l, w, a, eave, ridge]: number[]) {
  if (ridge - eave < 0.8 || s.seed % 3 === 0) return
  const u = l * 0.45 * (s.seed % 2 ? 1 : -1),
    v = w * 0.2
  s.g.box(0x8d5b47, x + u * Math.cos(a) - v * Math.sin(a), ridge - 0.4, z + u * Math.sin(a) + v * Math.cos(a), 0.75, 2.2, 0.6, -a)
}
/** A slim steeple on the street end of the tallest nave. */
function spire(s: Stage, wings: number[][]) {
  const [x, z, l, w, a, , ridge] = [...wings].sort((p, q) => q[2] * q[3] - p[2] * p[3])[0]
  if (w < 4) return
  const X = x + (l - 2.2) * Math.cos(a),
    Z = z + (l - 2.2) * Math.sin(a)
  s.g.box(0xe4d9c2, X, ridge + 0.6, Z, 2.6, 3.4, 2.6, -a)
  const c = Math.SQRT1_2 * 2.2,
    p = [0, 1, 2, 3].map((k) => [X + c * Math.cos(-a + k * Math.PI / 2 + Math.PI / 4), Z + c * Math.sin(-a + k * Math.PI / 2 + Math.PI / 4)])
  for (let i = 0; i < 4; i++) {
    const [A, B] = [p[(i + 1) % 4], p[i]],
      k = s.g.pos.length / 3
    for (const v of [[A[0], ridge + 2.3, A[1]], [B[0], ridge + 2.3, B[1]], [X, ridge + 8.5, Z]]) s.g.vertex(v[0], v[1], v[2], 0x59483d)
    s.g.idx.push(k, k + 1, k + 2)
  }
}
