import type { Batch, V } from './mesh'
import type { Building } from './world'

// Seaholm Residences, City footprint 125542. b.h supplies the overall height.
// The floor split, recesses, balcony rhythm and stepped roof screen are visual
// estimates from the 2022 Pfluger Bridge photograph credited in docs/viewpoints.md.
export function seaholm(b: Building, y: number, g: Batch): number {
  const base = 21.5,
    crown = 4.3,
    count = 24,
    pitch = (b.h - base - crown) / count
  // The City quadrilateral runs NW → SW → SE → NE. Use its two axes so
  // the inset structure and its apron follow the underlying podium exactly.
  const [nw, sw, se, ne] = b.p
  const x = (nw[0] + sw[0] + se[0] + ne[0]) * 0.25,
    z = (nw[1] + sw[1] + se[1] + ne[1]) * 0.25
  const angle = Math.atan2(ne[1] - nw[1], ne[0] - nw[0]),
    c = Math.cos(angle),
    s = Math.sin(angle)
  const width = Math.hypot(ne[0] - nw[0], ne[1] - nw[1]) / 2
  const depth = Math.hypot(sw[0] - nw[0], sw[1] - nw[1]) / 2
  const at = (u: number, h: number, v: number): V => [x + c * u - s * v, y + h, z + s * u + c * v]
  const block = (color: number, u: number, h: number, v: number, w: number, t: number, d: number) =>
    g.box(color, ...at(u, h, v), w, t, d, -angle)
  const ivory = 0xfaf8ef,
    stone = 0xd9d5c9,
    fascia = 0xb8cbd2,
    soffit = 0x7f939b
  const glass = 0x34505f,
    window = 0x425f70,
    shade = 0x203645,
    rail = 0x728e9a
  const halfX = width - 4.1,
    halfZ = depth - 4.1,
    top = b.h - crown

  // Recessed glass behind the projecting ledges. The upper two levels
  // narrow on all four elevations, below an offset screened roof plant.
  block(shade, 0, base + 11 * pitch, 0, 2 * halfX - 2, 22 * pitch, 2 * halfZ - 2)
  block(shade, 0, top - pitch, 0, 2 * halfX - 2.4, 2 * pitch, 2 * halfZ - 2.4)
  block(stone, 0, base - 0.13, 0, width * 2 + 0.42, 0.32, depth * 2 + 0.42)
  block(ivory, 0, top - 0.12, 0, 2 * halfX + 1.95, 0.35, 2 * halfZ + 1.95)
  block(stone, 0, top - 2 * pitch - 0.097, 0, 2 * halfX + 4.57, 0.27, 2 * halfZ + 4.57)

  for (const side of [-1, 1])
    for (const long of [true, false]) {
      const span = long ? halfZ : halfX,
        wall = long ? halfX : halfZ
      const face = (u: number, h: number, r: number): V =>
        long ? at(side * r, h, u) : at(u, h, side * r)
      const beam = (color: number, u: number, h: number, r: number, w: number, t: number, d: number) => {
        g.box(color, ...face(u, h, r), long ? d : w, t, long ? w : d, -angle)
      }
      // Use a single outward-facing quad per glazed panel, railing or fascia.
      const panel = (
        color: number,
        a: number,
        b: number,
        lo: number,
        hi: number,
        r: number,
        bottom = 0.72
      ) => {
        if ((long ? 1 : -1) * side > 0) [a, b] = [b, a]
        const pane = color === glass || color === window
        g.quad(
          face(a, lo, r),
          face(b, lo, r),
          face(b, hi, r),
          face(a, hi, r),
          color,
          1,
          pane ? count - 2 : 1,
          bottom
        )
        if (pane) {
          // Negative U tags the 22-floor glass strips for nighttime windows.
          // Each elevation has a disjoint range of stable integer offsets.
          const offset = (long ? 600 : 200) + 100 * side + Math.round(a * 3)
          for (let i = g.uv.length - 8; i < g.uv.length; i += 2) g.uv[i] += offset - 10000
        }
      }

      // Leave the street level available to the existing storefront pass.
      const boundary = long ? width : depth,
        length = long ? depth : width
      for (let i = 1; i < 6; i++) {
        const level = (base * i) / 6
        panel(shade, -length, length, level + 0.26, level + base / 6 - 0.21, boundary + 0.073)
        beam(stone, 0, level, boundary + 0.124, 2 * length + 0.27, 0.59, 0.35)
        panel(soffit, -length, length, level + 0.58, level + 0.91, boundary + 0.09)
      }
      const bays = long ? 12 : 6
      for (let j = 0; j <= bays; j++) {
        const u = (j / bays - 0.5) * (length * 2 - 0.72)
        beam(
          j % 3 === 0 ? ivory : stone,
          u,
          (base * 7) / 12,
          boundary + 0.189,
          j % 3 === 0 ? 0.86 : 0.39,
          (base * 5) / 6,
          0.37
        )
      }

      // Pale fins interrupt the balcony stacks asymmetrically on the long
      // face. A broad stone return encloses the west end of the south face.
      const openings = long
        ? [
            [-span + 0.77, -span * 0.65],
            [-span * 0.61, -span * 0.37],
            [-span * 0.265, span - 0.97],
          ]
        : [[-span + 6.48, span - 1.02]]
      const fins = long
        ? [
            [-span - 0.65, 2.92],
            [-span * 0.63, 1.07],
            [-span * 0.317, 3.13],
            [span + 0.67, 3.24],
          ]
        : [
            [-span + 2.98, 6.58],
            [span - 0.42, 1.2],
          ]
      for (const [u, w] of fins) {
        beam(ivory, u, base + 11 * pitch, wall + 1.14, w, 22 * pitch, 2.41)
        beam(
          stone,
          Math.abs(u) > span - 1 ? u - 1.2 * Math.sign(u) : u,
          top - pitch,
          wall + 0.24,
          w * 0.76,
          2 * pitch,
          2.63
        )
      }
      // Shared pane edges avoid depth conflicts at bridge distance. Fold
      // the mullions into the pane tint instead of drawing subpixel rods.
      const panes = long ? 23 : 11
      const u = (i: number) => span * ((2 * i) / panes - 1)
      for (let i = 0; i < panes; i++) {
        panel(i % 3 === 1 ? window : glass, u(i), u(i + 1), base, top - 2 * pitch, wall)
      }
      for (const [start, finish] of openings) {
        for (let level = 0; level < count; level++) {
          const h = base + level * pitch,
            step = level >= count - 2 ? 1.2 : 0
          const a = start + (start < -span + 1 ? step : 0),
            b = finish - (finish > span - 1.1 ? step : 0)
          const edge = wall + 2.17 - step
          // The undersides and thick slab edges read independently from below.
          g.quad(
            face(a, h, wall - step),
            face(b, h, wall - step),
            face(b, h, edge),
            face(a, h, edge),
            soffit
          )
          // A graded concrete edge and tinted parapet keep the recessed
          // center dark without separate bright wires against the glass.
          panel(fascia, a, b, h, h + 0.48, edge, 0.43)
          panel(level % 4 === 2 ? rail : 0x6d8997, a, b, h + 0.48, h + 1.22, edge - 0.16, 0.91)
        }
      }
    }

  block(soffit, -1, top + 0.43, 1, 26, 0.86, 58)
  block(stone, 1.4, top + 1.51, -3.2, 21, 2.07, 47)
  block(shade, 1.4, top + 3.15, -5.2, 17.8, 1.82, 36.9)
  block(ivory, 1.4, b.h - 0.12, -5.2, 18.35, 0.24, 37.46)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const h = top + 2.68 + i * 0.31
      block(soffit, 1.4 + side * 8.95, h, -5.2, 0.14, 0.108, 36.98)
      block(soffit, 1.4, h, -5.2 + side * 18.48, 17.94, 0.108, 0.14)
    }
    for (let j = -4; j <= 4; j++)
      block(stone, 1.4 + side * 9, top + 3.3, -5.2 + 4.46 * j, 0.25, 1.68, 0.18)
  }
  return base
}
