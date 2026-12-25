import type { V } from './mesh'
import { siteFrame } from './siteFrame'
import { siteProps } from './siteProps'
import { boothId, boxOf, canopies, fascia, payBooth, pavilionPosts, pavilions, pumpColumns, strip, vault, vaultRise } from './eastAvenuePlan'
import { edgeFace, facing, ledge, pane, pitchedRoof, skin, slope, tint, type Look, type Stage } from './uptownKit'
import { wallTop } from './uptownPlan'
import { patch } from './eastAvenueGround'

// Buildings beside the freeway that are not walls with windows: open pump
// canopies, field pavilions, the practice vault and the two gallery motels.
type Model = { exterior: (s: Stage) => void; displays?: (s: Stage) => void }

/** Fascia bands per station: wall colour, stripe and trim. All invented. */
const colours: [number, number, number][] = [
  [0x1f5f73, 0xe9e3d2, 0xc98c2e],
  [0xe3ddcc, 0xa93a2c, 0xd9a23a],
  [0xdadfdd, 0x2f4c86, 0xc76b2b],
  [0xdadfdd, 0x2f4c86, 0xc76b2b],
  [0x2d6b53, 0xeae5d5, 0xd8b04a],
  [0x2d6b53, 0xeae5d5, 0xd8b04a],
]
const canopy = (index: number) => (s: Stage) => {
  const { b, g, near, light } = s,
    [paint, stripe, trim] = colours[index],
    { f, l, w } = boxOf(b.p),
    ring = facing(b.p),
    row = strip[b.id],
    top = row.t?.[0][0] ?? row.y + b.h,
    low = top - fascia
  for (let i = 0; i < ring.length; i++) {
    const e = edgeFace(g, ring, i)
    skin(e, 'plain', paint, 0, e.length, low, top)
    for (const [y, Y, c] of [[low + 0.12, low + 0.34, stripe], [low + 0.4, low + 0.5, trim]])
      g.quad(e.at(0, y, 0.02), e.at(e.length, y, 0.02), e.at(e.length, Y, 0.02), e.at(0, Y, 0.02), c)
  }
  g.cap(ring, top, 0xb8b8b0)
  const under = ring.map(([x, z]): V => [x, low, z])
  if (under.length === 4) g.quad(under[3], under[2], under[1], under[0], 0xe6e4da)
  // The City's paving has a hole where the canopy hides the slab.
  patch(g, s.ground, f.rect(-l - 0.8, -w - 0.8, l + 0.8, w + 0.8), (i, j) => [0xa8a59b, 0xa09d93, 0xaeaba0][(i * 2 + j) % 3], 0.075, near ? 3.5 : 7)
  const prop = siteProps(f, g, s.ground, near, light)
  for (const { u, v } of pumpColumns(b)) {
    const y = prop.height(u, v)
    prop.box(0xd8d5c9, u, (y + low) / 2, v, 0.42, low - y + 0.3, 0.42)
    prop.box(paint, u, y + 1.15, v, 0.46, 0.5, 0.46)
    // A raised island with a pump on each side of the column.
    prop.block(0xc9c4b6, f.rect(u - 1.9, v - 0.55, u + 1.9, v + 0.55), y - 0.3, y + 0.17)
    for (const k of [-1.25, 1.25]) {
      prop.box(0xe7e5dc, u + k, y + 1.05, v, 0.72, 1.76, 0.5)
      prop.box(paint, u + k, y + 2.02, v, 0.78, 0.22, 0.56)
      if (!near) continue
      for (const d of [-1, 1]) {
        prop.box(0x23313a, u + k, y + 1.5, v + d * 0.255, 0.46, 0.3, 0.02)
        prop.box(stripe, u + k, y + 1.1, v + d * 0.255, 0.56, 0.16, 0.02)
        prop.box(0x1b1d1e, u + k + 0.4, y + 1.1, v + d * 0.16, 0.08, 0.5, 0.1)
      }
    }
    if (near) for (const k of [-1.75, 1.75]) prop.box(0xd9a72e, u + k, y + 0.62, v, 0.13, 0.95, 0.13)
  }
  if (b.id === boothId) {
    const { rect, h } = payBooth(b),
      y = Math.min(...rect.map(([x, z]) => s.ground(x, z)))
    prop.block(0xd8d5c9, rect, y - 0.3, y + h)
    prop.block(paint, rect, y + h, y + h + 0.14)
  }
  const n = Math.max(2, Math.round(l / 2.6))
  for (let i = 0; i < n; i++)
    for (const v of w > 4 ? [-w * 0.72, 0, w * 0.72] : [0]) {
      const u = ((i + 0.5) / n - 0.5) * 2 * l,
        at = (a: number, d: number): V => {
          const [x, z] = f.point(u + a, v + d)
          return [x, low - 0.02, z]
        }
      light.quad(at(-0.3, 0.3), at(0.3, 0.3), at(0.3, -0.3), at(-0.3, -0.3), 0xf2f3e6)
      light.quad(at(-0.3, -0.3), at(0.3, -0.3), at(0.3, 0.3), at(-0.3, 0.3), 0xf2f3e6)
    }
}

function practice(s: Stage) {
  const { b, g, near } = s,
    [x, z, l, w, a] = strip[b.id].r![0],
    f = siteFrame([x, z], a),
    n = near ? 20 : 10
  const ring = facing(b.p),
    brick = 0xb39a7c
  for (let i = 0; i < ring.length; i++) {
    const e = edgeFace(g, ring, i),
      [lo, hi] = slope(s, e)
    skin(e, 'brick', brick, 0, e.length, lo - 0.5, Math.max(hi, vault.eave))
    if (e.length > 20 && near)
      for (let t = 4; t < e.length - 4; t += 6) {
        pane(e, 0x46565d, t, t + 3.6, hi + 1.2, vault.eave - 0.4, 0.04, 3, 0, 4000 + t)
        ledge(e, 0xd2c7af, t - 0.1, t + 3.7, hi + 1.06, hi + 1.2, 0.1)
      }
  }
  g.cap(ring, vault.eave, 0x9a958b)
  const at = (u: number, k: number): V => {
    const t = -1 + (2 * k) / n,
      [X, Z] = f.point(u, w * t)
    return [X, vaultRise(t) + 0.15, Z]
  }
  const bays = near ? 14 : 4
  for (let k = 0; k < n; k++)
    for (let j = 0; j < bays; j++) {
      const u = -l + (2 * l * j) / bays,
        U = u + (2 * l) / bays
      g.quad(at(u, k + 1), at(U, k + 1), at(U, k), at(u, k), [0xe9e7dd, 0xdfddd3][j % 2])
      if (near && k % 2 === 0 && k > 1 && k < n - 2) {
        const up = (p: V): V => [p[0], p[1] + 0.06, p[2]]
        g.quad(up(at(u + 0.6, k + 1)), up(at(u + 1.7, k + 1)), up(at(u + 1.7, k)), up(at(u + 0.6, k)), 0xc4d2d2)
      }
    }
  // Steel-framed gable ends under the vault.
  for (const u of [-l, l])
    for (let k = 0; k < n; k++) {
      const p = at(u, k),
        q = at(u, k + 1),
        lo: V = [p[0], vault.eave, p[2]],
        hi: V = [q[0], vault.eave, q[2]]
      if (u < 0) g.quad(lo, hi, q, p, 0xcfc8b8)
      else g.quad(hi, lo, p, q, 0xcfc8b8)
    }
}

const metal: Look = { clad: 'plain', paint: 0xb8b2a4, trim: 0x7d3f28, roof: 0x9fa6a4, overhang: 0.5 }
function pavilion(s: Stage) {
  const { b, g } = s,
    row = strip[b.id],
    { f, l, w } = boxOf(b.p),
    y = row.r?.[0][5] ?? row.y + b.h - 1.2
  const wing = row.r?.[0] ?? [...f.point(0, 0), l, w, f.angle, y, y + 1.1, 3]
  pitchedRoof(s, [...wing.slice(0, 7), 3], metal)
  for (const [x, z] of pavilionPosts(b)) {
    const lo = s.ground(x, z)
    g.box(0x8b5a42, x, lo + 0.55, z, 0.5, 1.4, 0.5, -f.angle)
    g.box(0xd2c7af, x, (lo + y) / 2 + 0.6, z, 0.24, y - lo - 1.1, 0.24, -f.angle)
  }
  for (const v of [-1, 1]) {
    const [X, Z] = f.point(0, v * (w - 0.5))
    g.box(0x7d3f28, X, y - 0.1, Z, l * 2, 0.34, 0.2, -f.angle)
  }
}

/** Two floors of rooms behind open galleries, each with its door and window. */
const motel = (look: Look, door: number) => (s: Stage) => {
  const { b, g, near, light } = s,
    row = strip[b.id],
    ring = facing(b.p),
    top = wallTop(row)
  for (let i = 0; i < ring.length; i++) {
    const e = edgeFace(g, ring, i),
      L = e.length,
      [lo, hi] = slope(s, e)
    if (L < 0.2) continue
    skin(e, look.clad, look.paint, 0, L, lo - 0.6, top)
    if (L < 13) continue
    const base = hi + 0.06,
      floor = Math.max(2.5, (top - base) / 2),
      units = Math.round(L / 3.9),
      bay = L / units
    for (let k = 0; k < 2; k++) {
      const y = base + k * floor
      for (let j = 0; j < units; j++) {
        const t = j * bay,
          flip = j % 2 ? bay - 1.15 : 0.2,
          pan = j % 2 ? 0.35 : 1.45
        e.plate(door, t + flip + 0.48, y + 1.03, 0.03, 0.94, 2.06)
        pane(e, 0x3c4a50, t + pan, t + pan + 2, y + 0.95, y + 2.05, 0.03, 2, k, 4100 + j * 7 + i)
        if (!near) continue
        e.plate(look.trim, t + pan + 1, y + 2.1, 0.04, 2.16, 0.1)
        e.plate(0x8f8d84, t + pan + 1, y + 0.62, 0.06, 1.05, 0.42)
        e.plate(0xc9b27a, t + flip + (j % 2 ? 0.14 : 0.82), y + 1, 0.05, 0.05, 0.05)
        if (j % 2 === 0) light.quad(e.at(t + bay - 0.1, y + 2.1, 0.12), e.at(t + bay + 0.1, y + 2.1, 0.12), e.at(t + bay + 0.1, y + 2.32, 0.12), e.at(t + bay - 0.1, y + 2.32, 0.12), 0xffd79a)
      }
    }
    // The gallery deck, its posts and its rail.
    const y = base + floor,
      d = 1.5
    ledge(e, look.trim, 0, L, y - 0.2, y - 0.02, d)
    if (base - lo > 0.35) {
      ledge(e, 0xb5ada0, 0, L, lo - 0.4, base - 0.04, d)
    }
    const posts = Math.max(1, Math.round(units / 2))
    for (let j = 0; j <= posts; j++) {
      const t = Math.min(L - 0.08, Math.max(0.08, (j * L) / posts))
      e.box(look.trim, t, (lo + top) / 2, d - 0.08, 0.13, top - lo, 0.13)
    }
    const rail = tint(look.trim, 0.8)
    for (const h of near ? [0.12, 0.98] : [0.98]) g.quad(e.at(0, y + h, d - 0.05), e.at(L, y + h, d - 0.05), e.at(L, y + h + 0.07, d - 0.05), e.at(0, y + h + 0.07, d - 0.05), rail)
    if (near)
      for (let t = 0.2; t < L; t += 0.3)
        g.quad(e.at(t - 0.02, y + 0.12, d - 0.05), e.at(t + 0.02, y + 0.12, d - 0.05), e.at(t + 0.02, y + 1, d - 0.05), e.at(t - 0.02, y + 1, d - 0.05), rail)
    ledge(e, look.trim, 0, L, top - 0.16, top + 0.02, d + 0.2)
    // An outside stair at one end.
    const n = near ? 14 : 4,
      run = 4.2
    if (L > 20)
      for (let k = 0; k < n; k++) {
        const t = 0.4 + (run * k) / n
        e.box(0xa9a498, t + run / n / 2, base + ((k + 0.5) * floor) / n - 0.1, d + 0.6, run / n + 0.03, 0.16, 1.1)
      }
  }
  g.cap(ring, top - 0.05, tint(look.roof ?? 0x6d655c, 0.9))
  for (const w of row.r!) if (w[6] > top + 0.3) pitchedRoof(s, w[5] < top ? [...w.slice(0, 5), top, ...w.slice(6)] : w, look)
}

const stand: Look = { clad: 'brick', paint: 0xb89a72, trim: 0x59605e }
/** The ballpark: brick arcade to the street, raked seats and a steel roof to the field. */
function grandstand(s: Stage) {
  const { b, g, near } = s,
    ring = facing(b.p),
    deck = 60.5,
    roof = 66.8
  // Edges that see the diamond stay open above the concourse.
  const [hx, hz] = [1310, -556]
  for (let i = 0; i < ring.length; i++) {
    const e = edgeFace(g, ring, i),
      L = e.length
    if (L < 0.2) continue
    const [mx, , mz] = e.at(L / 2, 0, 0),
      [nx, , nz] = e.at(L / 2, 0, 1),
      open = (hx - mx) * (nx - mx) + (hz - mz) * (nz - mz) > 0 && Math.hypot(hx - mx, hz - mz) < 62,
      [lo] = slope(s, e)
    if (open) {
      skin(e, 'concrete', 0xa9a59b, 0, L, lo - 0.6, lo + 1.2)
      const rows = near ? 14 : 5
      for (let k = 0; k < rows; k++) {
        const y = lo + 1.2 + ((deck - lo - 1.2) * k) / rows,
          Y = lo + 1.2 + ((deck - lo - 1.2) * (k + 1)) / rows,
          d = (-k * 12) / rows,
          D = (-(k + 1) * 12) / rows
        g.quad(e.at(0, Y, d), e.at(L, Y, d), e.at(L, Y, D), e.at(0, Y, D), 0xa39f95)
        g.quad(e.at(0, y, d), e.at(L, y, d), e.at(L, Y, d), e.at(0, Y, d), k % 2 ? 0x3e4a45 : 0x45524c)
      }
      ledge(e, 0x59605e, 0, L, roof - 1.1, roof - 0.55, 1.5)
      for (let t = 4; t < L; t += 8) e.box(0x6b7371, t, (deck + roof) / 2, -9, 0.3, roof - deck, 0.3)
      continue
    }
    skin(e, stand.clad, stand.paint, 0, L, lo - 0.6, roof - 1.6)
    ledge(e, stand.trim, 0, L, deck - 0.4, deck, 0.14)
    ledge(e, stand.trim, 0, L, roof - 1.9, roof - 1.55, 0.2)
    const n = Math.floor(L / 5.2)
    for (let k = 0; k < n; k++) {
      const t = ((k + 0.5) * L) / n
      pane(e, 0x2f3b3e, t - 1.5, t + 1.5, lo + 0.5, lo + 4.4, 0.04, 2, 0, 4300 + k + i * 9)
      // Dark glass and grey panels above the tan arcade.
      pane(e, 0x3a4a50, t - L / n / 2 + 0.25, t + L / n / 2 - 0.25, deck + 0.7, roof - 2.1, 0.05, 4, 1, 4340 + k + i * 9)
      if (near) {
        ledge(e, stand.trim, t - 1.7, t + 1.7, lo + 4.4, lo + 4.75, 0.12)
        e.plate(stand.trim, t - 1.62, lo + 2.45, 0.05, 0.2, 3.9)
        e.plate(stand.trim, t + 1.62, lo + 2.45, 0.05, 0.2, 3.9)
      }
    }
  }
  g.cap(ring, roof, 0x4c5a55)
  g.cap(ring, deck - 0.05, 0xa39f95)
}

const plaster: Look = { clad: 'plain', paint: 0xd8c9a8, trim: 0xefe8d6, roof: 0x7b4b38, overhang: 1.7 }
export const avenueModels: Record<string, Model> = {
  ...Object.fromEntries(canopies.map((id, i) => [id, { exterior: canopy(i) }])),
  ...Object.fromEntries(pavilions.map((id) => [id, { exterior: pavilion }])),
  [vault.id]: { exterior: practice },
  '507419': { exterior: grandstand },
  '611797': { exterior: motel(plaster, 0x7a3b2c) },
  '527841': { exterior: motel({ ...plaster, paint: 0xb58a6c, trim: 0xe6dfcd, roof: 0x8a4f42 }, 0xb5532e) },
}
