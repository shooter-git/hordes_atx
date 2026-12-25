import type { V } from './mesh'
import type { Point } from './world'
import type { Model } from './uptownModels'
import { wall } from './frontage'
import { lettering } from './rioLetters'
import { stadiumModels } from './stadium'
import { arena, outline, shrink } from './uptownSites'
import { edgeFace, flatRoof, ledge, openings, pane, post, skin, slope, tint, type Look, type Stage } from './uptownKit'

const buff = 0xaf9270,
  lime = 0xcfc4ac,
  seat = 0xb9bcbc,
  orange = 0xa06038,
  shade = 0x1b1e20

/** Moody Center: one oval roof tilted over a dark finned drum and a glass hall. */
function moody(s: Stage) {
  const { g, near } = s,
    ring = outline(s.b),
    drum = shrink(ring, arena.set)
  const xs = ring.map((p) => p[0]),
    west = Math.min(...xs),
    span = Math.max(...xs) - west
  // The high side looks west, over the entry plaza.
  const roof = ([x]: Point) => arena.low + (arena.high - arena.low) * Math.pow(1 - (x - west) / span, 1.35)
  for (let i = 0; i < drum.length; i++) {
    const f = edgeFace(g, drum, i),
      L = f.length
    if (L < 0.2) continue
    const [lo, hi] = slope(s, f),
      A = drum[i],
      B = drum[(i + 1) % drum.length],
      facing = (A[0] + B[0]) / 2 < west + span * 0.45
    const Y = Math.min(roof(A), roof(B)) - 0.6
    skin(f, 'concrete', 0x8e8a82, 0, L, lo - 0.6, hi + 0.3)
    const glass = facing ? hi + 9 : hi + 3.6
    if (facing) pane(f, 0x4a5c66, 0, L, hi + 0.3, Math.min(glass, Y), -0.3, Math.max(1, Math.round(L / 1.8)), 0, 4600)
    else skin(f, 'concrete', 0x6d6a65, 0, L, hi + 0.3, glass)
    f.g.quad(f.at(0, Math.min(glass, Y), 0), f.at(L, Math.min(glass, Y), 0), f.at(L, Y - 0.1, 0), f.at(0, Y - 0.1, 0), 0x43474a)
    if (near) {
      const n = Math.round(L / 0.85)
      for (let k = 0; k < n; k++) {
        const c = ((k + 0.5) * L) / n
        f.g.quad(f.at(c, glass, 0.02), f.at(c, glass, 0.42), f.at(c, Y - 0.1, 0.42), f.at(c, Y - 0.1, 0.02), k % 2 ? 0x565b5f : 0x4b5054)
      }
      if (facing)
        for (let c = 1.5; c < L; c += 7.2) post(f, 'plain', 0x3d4042, c - 0.25, c + 0.25, hi, glass, 0.3, -0.3)
      ledge(f, 0x3c4043, 0, L, glass - 0.25, glass + 0.25, 0.55)
      if (facing && L > 10) {
        s.light.quad(f.at(L * 0.2, glass - 0.4, 0.3), f.at(L * 0.8, glass - 0.4, 0.3), f.at(L * 0.8, glass - 0.4, 0.1), f.at(L * 0.2, glass - 0.4, 0.1), 0xffd9a0)
        for (let k = 0; k < 3; k++) f.plate(0x6e3c20, L * (0.3 + 0.2 * k), hi + 1.35, -0.2, 1.8, 2.5)
      }
    }
  }
  // Warm timber soffit, dark fascia and a pale membrane, as one leaning plate.
  const mid: Point = [ring.reduce((a, p) => a + p[0], 0) / ring.length, ring.reduce((a, p) => a + p[1], 0) / ring.length]
  const n = ring.length
  const rings = [1, 0.82, 0.64, 0.4]
  const at = (i: number, k: number, d: number): V => {
    const p: Point = [mid[0] + (ring[i % n][0] - mid[0]) * k, mid[1] + (ring[i % n][1] - mid[1]) * k]
    return [p[0], roof(p) + d, p[1]]
  }
  for (let i = 0; i < n; i++) {
    g.quad(at(i, 1, -0.7), at(i + 1, 1, -0.7), at(i + 1, 1, 0.55), at(i, 1, 0.55), 0x2a2d30)
    for (let r = 0; r + 1 < rings.length; r++) g.quad(at(i, rings[r], -0.7), at(i + 1, rings[r], -0.7), at(i + 1, rings[r + 1], -0.95), at(i, rings[r + 1], -0.95), (i + r) % 2 ? 0x94785c : 0xa08264)
    for (let r = 0; r + 1 < rings.length; r++) g.quad(at(i, rings[r], 0.55), at(i + 1, rings[r], 0.55), at(i + 1, rings[r + 1], 0.9), at(i, rings[r + 1], 0.9), 0xc7c5bf)
    const k = g.pos.length / 3
    for (const v of [at(i, 0.4, 0.9), at(i + 1, 0.4, 0.9), [mid[0], roof(mid) + 1.1, mid[1]] as V]) g.vertex(...v, 0xc7c5bf)
    g.idx.push(k, k + 1, k + 2)
  }
}

export const grounds: Record<string, Model> = {
  ...stadiumModels,
  [arena.id]: { exterior: moody },
}
