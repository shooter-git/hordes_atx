import type { Building, Point } from './world'
import type { Batch, V } from './mesh'
import type { Face } from './frontage'
import {
  face,
  windows,
  stone,
  pier,
  shelf,
  sillLevel,
  mechanical,
  type Pass,
  type Ground,
  type Plates,
} from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import {
  cols,
  rows,
  landing,
  join,
  garageSurface,
  localOffice,
  officeRoof,
  upperRoof,
  lavacaOfficePlates,
} from './lavacaOfficePlan'

const limestone = 0xb09770,
  concrete = 0xa59e92,
  cream = 0xd7d0bf,
  trim = 0xe6dfd0,
  glass = 0x354958,
  shadow = 0x212629,
  frame = 0x928e84,
  steel = 0x525961,
  ink = 0x222f49,
  yellow = 0xe4ab46

// Opaque shadow in the folds of the garage and utility grilles. Leave
// the actual drive apertures free all the way through the facade.
function grille(f: Face, t: number, w: number, h: number, H: number, near: boolean) {
  f.plate(shadow, t, (h + H) * 0.5, 0.047, w, H - h)
  for (let i = 1; i < 4; i++) f.plate(steel, t + ((i - 2) * w) / 4, (h + H) * 0.5, 0.068, 0.048, H - h)
  if (near) for (let y = h + 0.052; y < H; y += 0.163) f.plate(0x88857f, t, y, 0.088, w, 0.037)
}
function glazing(
  o: Pass,
  f: Face,
  t: number,
  w: number,
  bottom: number,
  h: number,
  n: number,
  phase: number
) {
  windows(f, glass, t, w, bottom, bottom + h, 0.071, n, 1, phase)
  if (!o.near) return
  f.plate(frame, t, bottom + h * 0.756, 0.103, w, 0.041)
  for (let i = 1; i < n; i++) f.plate(frame, t + w * (i / n - 0.5), bottom + h * 0.5, 0.105, 0.042, h)
  f.plate(0x676764, t, bottom - 0.045, 0.121, w + 0.14, 0.091)
}
function bay(
  o: Pass,
  f: Face,
  t: number,
  w: number,
  y: number,
  height: number,
  storey: number,
  n: number
) {
  f.plate(0x68635a, t, y + height * 0.5, 0.041, w + 0.13, height + 0.095)
  if (storey < 2) grille(f, t, w, y, y + height, o.near)
  else glazing(o, f, t, w, y, height, n, storey * 11 + Math.floor(t))
  if (o.near) {
    for (const s of [-1, 1]) f.plate(0xacaa9f, t + (s * w) / 2, y + height * 0.5, 0.124, 0.045, height)
    f.plate(0x857f70, t, y + height + 0.049, 0.164, w + 0.13, 0.065)
  }
}
// Seven bays along the lower section of Lavaca and four across the
// raised southern end. The north elevation has eight equal window groups.
function wallGrid(o: Pass, f: Face, start: number, w: number, n: number, high: boolean, base = 43.92) {
  const top = high ? 72.1 : 63.59
  const height = top - base,
    m = start + w / 2
  f.plate(cream, m, (base + top) / 2, 0.016, w, height)
  const pitch = w / n
  for (let i = 0; i < n; i++) {
    const t = start + (i + 0.5) * pitch
    for (const [k, y] of [44.63, 47.26, 50.19, 54.47, 58.74, 63.05, 67.36].entries()) {
      if (y < base || y + 1.4 > top) continue
      bay(o, f, t, pitch * 0.702, y, k < 2 ? 1.47 : 2.33, k, 3)
    }
    if (i > 0) {
      const x = t - pitch * 0.5
      f.plate(0xaca697, x, base + height / 2, 0.027, 0.048, height)
      if (o.near) f.plate(trim, x + 0.063, base + height / 2, 0.035, 0.058, height)
    }
  }
  for (const y of [46.89, 49.82, 54.1, 58.39, 62.68, 67.0, 71.23]) {
    if (y < base || y > top) continue
    f.plate(0xbcb7a9, m, y, 0.024, w, 0.034)
  }
  f.plate(0xb3ae9e, m, top - 0.173, 0.029, w, 0.142)
}
function luminaire(o: Pass, f: Face, t: number, y: number) {
  f.box(steel, t, y, 0.194, 0.176, 0.77, 0.135)
  if (o.near) {
    for (const h of [y - 0.27, y + 0.27]) f.plate(trim, t, h, 0.272, 0.162, 0.065, o.light ?? o.g)
  }
}
function entrance(o: Pass, f: Face, t: number, w: number, y: number) {
  const door = Math.min(2.32, w * 0.62)
  for (const side of [-1, 1]) {
    f.plate(frame, t + side * door * 0.5, y + 1.142, 0.146, 0.062, 2.284)
    if (o.near) f.box(trim, t + side * 0.087, y + 1.01, 0.178, 0.036, 0.56, 0.066)
  }
  f.plate(frame, t, y + 1.145, 0.146, 0.059, 2.29)
  f.plate(trim, t, y + 2.283, 0.149, door, 0.086)
  f.plate(frame, t, y + 0.135, 0.159, door, 0.17)
}
// Shop panels follow the falling sidewalk. Stone and shadow lines
// step with the head of each group, independently of the glass floors.
function storefront(
  o: Pass,
  f: Face,
  l: number,
  r: number,
  door: boolean,
  louver: boolean,
  corner = false
) {
  const m = (l + r) / 2,
    w = r - l
  const sill = sillLevel(f, m, w - 0.71, o.ground)
  const cap = 43.92,
    opening = w - (corner ? 0.72 : 1.65)
  stoneBay(f, l, r)
  const transom = corner ? cap - 0.67 : sill + 3.12
  glazing(
    o,
    f,
    m,
    opening,
    sill,
    transom - sill,
    Math.max(2, Math.round(opening / 1.19)),
    Math.round(m * 4)
  )
  if (door) entrance(o, f, m, opening, sill)
  if (!corner) {
    if (louver) grille(f, m, opening, cap - 2.62, cap - 0.88, o.near)
    else glazing(o, f, m, opening, cap - 2.62, 1.74, 5, Math.round(m * 5))
  }
  if (corner) f.plate(frame, m, sill + 3.09, 0.116, opening, 0.074)
  if (o.near) {
    for (const s of [-1, 1])
      pier(f, 0xb89d77, m + s * (opening / 2 + 0.069), 0.124, sill - 0.26, transom + 0.035, 0.167)
    luminaire(o, f, r - 0.25, sill + 2.58)
  }
}
function stoneBay(f: Face, l: number, r: number) {
  const m = (l + r) / 2,
    w = r - l
  f.plate(limestone, m, 38.96, 0.025, w, 9.92)
  const u = 3000 + l / 1.205,
    v = 34 / 0.57
  f.g.uv.splice(-8, 8, u, v, u + w / 1.205, v, u + w / 1.205, v + 9.92 / 0.57, u, v + 9.92 / 0.57)
  shelf(f, 0xd1bf9d, m, w, 43.74, 0.192, 0.186)
}
function portal(o: Pass, f: Face, t: number, w: number, h: number, publicBay: boolean) {
  const y = h + 3.06,
    l = t - w * 0.5,
    r = t + w * 0.5
  const color = publicBay ? concrete : limestone
  for (const x of [l - 0.183, r + 0.183]) {
    f.box(color, x, h + 1.1, -0.17, 0.36, 4.35, 0.79)
    f.box(steel, x, h + 0.42, 0.239, 0.252, 0.84, 0.07)
    if (o.near) f.plate(yellow, x, h + 0.715, 0.285, 0.251, 0.092)
  }
  f.box(color, t, y + 0.145, -0.246, w + 0.34, 0.29, 0.862)
  f.plate(0x787568, t, y + 0.017, 0.193, w, 0.042)
  if (o.near)
    for (const x of [t - w * 0.235, t + w * 0.235]) {
      f.box(steel, x, y - 0.042, -0.21, 1.2, 0.063, 0.215)
      f.plate(0xffedc4, x, y - 0.05, -0.09, 1.074, 0.055, o.light ?? o.g)
    }
  if (!publicBay) return
  // The 307 W 12th operator photograph shows the booth and blue/yellow
  // payment board on the right, against a concrete toe wall.
  const x = r + 1.41
  f.box(concrete, x, h + 0.438, 0.139, 2.23, 1.02, 0.342)
  f.plate(0x789299, x, h + 1.643, 0.211, 2.12, 1.39)
  f.box(steel, x, h + 2.386, 0.193, 2.34, 0.126, 0.34)
  for (const dx of [-1.057, 0, 1.057]) f.plate(frame, x + dx, h + 1.639, 0.235, 0.049, 1.36)
  f.box(ink, r + 0.758, h + 0.643, 0.357, 0.78, 1.12, 0.073)
  f.plate(yellow, r + 0.758, h + 0.644, 0.399, 0.692, 0.73)
  if (o.near) {
    f.plate(0xebe9df, x + 0.44, h + 1.914, 0.251, 0.632, 0.524)
    for (const dy of [-0.09, 0.08, 0.16]) f.plate(0x99362b, x + 0.44, h + 1.914 + dy, 0.261, 0.529, 0.042)
    lettering(f, 'PAY', r + 0.758, h + 0.802, 0.405, 0.152, ink)
    lettering(f, 'HERE', r + 0.758, h + 0.532, 0.405, 0.115, ink)
    f.plate(0xede7da, x + 0.51, h + 0.545, 0.326, 0.84, 0.38)
    f.plate(0x93352b, x + 0.51, h + 0.64, 0.337, 0.699, 0.058)
  }
}
function office(o: Pass, plan: Plates) {
  const { g, near } = o
  const [, [p], [top]] = plan
  const north = face(g, p, 3),
    east = face(g, p, 2),
    south = face(g, p, 1),
    west = face(g, p, 0)
  g.cap(p, officeRoof, 0xa5a094)
  g.cap(top, upperRoof, 0x999b95)
  wallGrid(o, north, 0, north.length, 8, false)
  const w = north.length
  storefront(o, north, 0, 4.4, true, false, true)
  for (let i = 0; i < 4; i++)
    storefront(o, north, 4.4 + ((w - 4.4) * i) / 4, 4.4 + ((w - 4.4) * (i + 1)) / 4, i < 3, i > 0)
  // Recessed service wall immediately left of the Granger drive.
  north.plate(0x736856, w - 3.77, 38.89, 0.128, 5.89, 4.06)
  if (near) {
    north.box(0x77817b, w - 2, 38.41, 0.182, 0.841, 1.62, 0.16)
    for (const t of [w - 5.71, w - 5.19]) north.box(0x883327, t, 38.9, 0.19, 0.212, 0.412, 0.126)
  }
  const corner = 18
  wallGrid(o, east, 0, corner, 4, true)
  wallGrid(o, east, corner, east.length - corner, 7, false)
  pier(east, 0xcabfa9, corner, 0.34, 44, 63.61, 0.219)
  const gate = 10.386,
    span = 6.13
  portal(o, east, gate, span, 35.67, false)
  storefront(o, east, 0, gate - span * 0.5, false, true)
  const end = gate + span * 0.5
  east.plate(limestone, gate, 41.33, 0.028, span, 5.2)
  grille(east, gate, 4.87, 41.39, 43.02, near)
  for (let j = 0; j < 4; j++) {
    const l = end + (j * (east.length - 4.4 - end)) / 4,
      r = l + (east.length - 4.4 - end) / 4
    storefront(o, east, l, r, j === 0 || j === 3, j === 0)
  }
  storefront(o, east, east.length - 4.4, east.length, true, false, true)
  for (const f of [south, west]) {
    const gap = f === west ? 57.39 : 43.92
    wallGrid(o, f, 0, f.length, Math.max(1, Math.round(f.length / 4.55)), f === south, gap)
    if (f === west) stone(f, 0xa8997e, 34, gap)
    else
      for (let i = 0; i < 5; i++) {
        const pitch = f.length / 5
        stoneBay(f, i * pitch, (i + 1) * pitch)
        grille(f, (i + 0.5) * pitch, pitch - 1.26, 37.32, 40.35, near)
        grille(f, (i + 0.5) * pitch, pitch - 1.26, 41.3, 43.05, near)
      }
  }
  for (const j of [0, 3, 4]) {
    const f = face(g, top, j)
    wallGrid(o, f, 0, f.length, Math.max(1, Math.round(f.length / 4.52)), true, officeRoof)
  }
}

function parkingWalls(o: Pass, outline: Point[]) {
  const { g, near } = o
  // A joint is shared by BOTH adjacent faces. Intersect their offset
  // lines so that projecting trim and the recessed back meet as well.
  const joints = outline.map(([x, z], j) => {
    const normal = (i: number) => {
      const [a, b] = outline[i],
        [A, B] = outline[(i + 1) % outline.length]
      const n = Math.hypot(A - a, B - b)
      return [(b - B) / n, (A - a) / n]
    }
    const [u, v] = normal((j + outline.length - 1) % outline.length)
    const [U, V] = normal(j)
    const d = 1 + u * U + v * V
    return (h: number, depth: number): V => [x + (depth * (u + U)) / d, h, z + (depth * (v + V)) / d]
  })
  for (const j of [0, 1, 2, 3, 5]) {
    const f = face(g, outline, j),
      w = f.length,
      north = j === 5
    // Class 6 returns along Guadalupe stay level at both ends. Split
    // every layer at the same two stations, including horizontal reveals.
    const rampStart = 15.5,
      rampEnd = 25
    function spans(l: number, r: number, draw: (a: number, b: number) => void) {
      if (j === 0) {
        for (const t of [rampStart, rampEnd]) {
          if (l < t && t < r) {
            draw(l, t)
            l = t
          }
        }
      }
      draw(l, r)
    }
    const at = (t: number, h: number, d: number): V => {
      const fraction = Math.max(0, Math.min(1, (t - rampStart) / (rampEnd - rampStart)))
      const y = h - (north ? 0 : j === 0 ? 0.67 * fraction : 0.67)
      if (t === 0 && j !== 5) return joints[j](y, d)
      if (t === w && j !== 3) return joints[(j + 1) % outline.length](y, d)
      return f.at(t, y, d)
    }
    function strip(l: number, r: number, y: number, Y: number, d: number, color: number, batch = g) {
      spans(l, r, (a, b) => batch.quad(at(a, y, d), at(b, y, d), at(b, Y, d), at(a, Y, d), color))
    }
    // The front lining is set back 72 mm but the two side walls
    // reach the street plane. Keep both behind the 15 cm reveal.
    const back = 0.031
    const gate = join - 42.394,
      span = 6.17
    // Streetward bottom bay, then six higher ledges with narrow recessed
    // bands. The 2017 north face returns repeat on a 2.73 m pitch.
    for (let i = 0; i < 8; i++) {
      const top = 39.37 + i * 2.72
      const start = i ? top - 1.46 : 34
      const web = (l: number, r: number) => {
        if (r - l < 0.01) return
        const d = 0.181
        strip(l, r, start, top, d, concrete)
        spans(l, r, (a, b) => {
          g.quad(at(a, top, back), at(a, top, d), at(b, top, d), at(b, top, back), concrete)
          g.quad(at(b, start, back), at(b, start, d), at(a, start, d), at(a, start, back), 0x6c6258)
        })
        if (l > 0 || j === 5)
          g.quad(at(l, start, back), at(l, start, d), at(l, top, d), at(l, top, back), concrete)
        if (r < w || j === 3)
          g.quad(at(r, start, d), at(r, start, back), at(r, top, back), at(r, top, d), concrete)
        strip(l, r, top - 1, top - 0.957, 0.187, 0x82776b)
        strip(l, r, top - 0.098, top - 0.047, 0.185, 0xc8bbab)
        if (near)
          for (let x = l + 6.1; x < r - 0.25; x += 6.1)
            strip(x - 0.012, x + 0.012, start, top, 0.184, 0x766f66)
      }
      const gap = (l: number, r: number) => {
        const width = r - l
        if (width < 0.1) return
        strip(l, r, top, top + 1.26, back, 0x24292a)
        strip(l, r, top + 0.008, top + 0.384, back + 0.011, 0x4c4a43)
        if (near) {
          const n = Math.ceil(width / 1.91)
          for (let k = 0; k < n; k++) {
            const x = l + ((k + 0.5) * width) / n
            strip(x - 0.064, x + 0.064, top + 1, top + 1.26, back + 0.045, 0x625e56)
            if (k % 7 === 3)
              strip(x - 0.295, x + 0.295, top + 1.038, top + 1.084, back + 0.054, 0xf9d69a, o.light ?? g)
          }
        }
      }
      if (!i && north) {
        web(0, gate - span / 2)
        web(gate + span / 2, w)
        gap(0, gate - span / 2)
        gap(gate + span / 2, w)
      } else {
        web(0, w)
        if (i < 7) gap(0, w)
      }
    }
    if (north) portal(o, f, gate, span, 38.15, true)
    if (j === 2 || j === 1 || j === 3) {
      const n = Math.ceil(w / 6.7)
      for (let k = 0; k <= n; k++) pier(f, 0x948d80, 0.26 + ((w - 0.52) * k) / n, 0.51, 35, 57.72, 0.21)
    }
  }
}
function deck(o: Pass, p: Point[]) {
  const { g, b, near } = o
  const { point } = localOffice(b)
  const lift = (x: number, z: number, y: number): V => {
    const [X, Z] = point(x, z)
    return [X, y, Z]
  }
  const at = (x: number, z: number, north: boolean, dy = 0) => lift(x, z, garageSurface(x, z, north) + dy)
  // Drainage planes on the exposed top storey. Carry the parking
  // paint over the slope instead of floating it above the ramp.
  for (let i = 1; i < cols.length; i++) {
    const l = cols[i - 1],
      r = cols[i]
    for (let j = 1; j < rows.length; j++) {
      const u = rows[j - 1],
        v = rows[j],
        north = v <= landing
      g.quad(at(l, u, north), at(l, v, north), at(r, v, north), at(r, u, north), 0x8b8882)
    }
    g.quad(
      at(l, landing, true),
      at(r, landing, true),
      at(r, landing, false),
      at(l, landing, false),
      concrete
    )
  }
  const lip = (u: number, v: number, north: boolean) => {
    // Interpolate on the same diagonal as Batch.quad. The analytical
    // cross-fall would otherwise lose portions of the stripes inside the slab.
    const i = cols.findIndex((x) => x >= u),
      j = rows.findIndex((z) => z >= v)
    const a = cols[i - 1],
      b = cols[i],
      c = rows[j - 1],
      d = rows[j]
    const x = (u - a) / (b - a),
      z = (v - c) / (d - c)
    const y =
      (1 - Math.max(x, z)) * garageSurface(a, c, north) +
      Math.min(x, z) * garageSurface(b, d, north) +
      Math.abs(x - z) * (x > z ? garageSurface(b, c, north) : garageSurface(a, d, north))
    return lift(u, v, y + 0.024)
  }
  for (let i = 0; i < 15; i++) {
    const x = 5 + i * 2.74
    for (const [z, Z] of [
      [0.29, 5.24],
      [14.55, 19.34],
      [20.24, 25.09],
      [31.93, 36.96],
    ]) {
      const n = Z < landing
      const i = cols.findIndex((t) => t >= x)
      const slope = (x - cols[i - 1]) / (cols[i] - cols[i - 1])
      const cuts = [z, Z, ...rows.filter((h) => h > z && h < Z)]
      for (let k = 1; k < rows.length; k++) {
        const h = rows[k - 1] + (rows[k] - rows[k - 1]) * slope
        if (h > z + 0.003 && h < Z - 0.003 && Math.abs(h - rows[k]) > 0.003) cuts.push(h)
      }
      cuts.sort((a, b) => a - b)
      for (let k = 1; k < cuts.length; k++) {
        const a = cuts[k - 1],
          b = cuts[k]
        g.quad(lip(x, a, n), lip(x, b, n), lip(x + 0.094, b, n), lip(x + 0.094, a, n), 0xd6d2bc)
      }
    }
  }
  const apron = [p[2], p[3], p[4], point(join, 37.43)]
  g.cap(apron, 56.69, 0x8c8982)
  // The upper deck has a central safety barrier and two
  // light standards reflected in the higher returns above the split.
  const divider = face(g, [point(0.1, landing), point(join, landing)], 0)
  for (let i = 1; i < cols.length; i++) {
    const a = Math.max(cols[i - 1], 0.1),
      b = cols[i]
    const t = (x: number) => at(x, landing, true, 1.054)
    g.quad(at(a, landing, true), t(a), t(b), at(b, landing, true), 0xbeb8ac)
    if (near) {
      const z = landing + 0.135
      g.quad(t(a), at(a, z, true, 1.054), at(b, z, true, 1.054), t(b), 0xd4cabb)
      g.quad(at(a, z, false), at(a, z, true, 1.054), at(b, z, true, 1.054), at(b, z, false), concrete)
    }
  }
  for (const x of [20.3, 28.1]) {
    const base = garageSurface(x, landing, true)
    divider.box(steel, x, (base + 61.66) / 2, -0.32, 0.093, 61.66 - base, 0.093)
    divider.box(steel, x, 61.59, -0.32, 0.42, 0.146, 0.68)
    if (o.light) divider.plate(0xffe8c5, x, 61.52, 0.035, 0.373, 0.059, o.light)
  }
}
function rooftop(o: Pass, q: Plates) {
  const { g, near } = o
  for (const plate of q.slice(3, 11)) {
    const [p, y, h] = plate
    mechanical(o, plate, h > 74 || h < 61 ? concrete : steel)
    if (y === officeRoof && near) {
      const edge = face(g, p, 0)
      const n = Math.max(1, Math.floor(edge.length / 2))
      for (let i = 0; i < n; i++) {
        const [x, , z] = edge.at(((i + 0.5) * edge.length) / n, h, -0.97)
        g.cyl(0x515553, x, h + 0.049, z, 0.71, 0.101, 0, 0, 12)
        g.cyl(0x282f32, x, h + 0.107, z, 0.591, 0.024, 0, 0, 12)
        g.cyl(0xacaca7, x, h + 0.132, z, 0.174, 0.04, 0, 0, 8)
      }
    }
  }
  for (const [p, y, h] of [...q.slice(11, 13), ...q.slice(-8)]) {
    g.cap(p, h, trim)
    for (let j = 0; j < p.length; j++) {
      const f = face(g, p, j)
      f.plate(cream, f.m, (h + y!) / 2, 0, f.length, h - y!)
    }
  }
}
export function lavacaOffice(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const q = lavacaOfficePlates(b)
  if (!q.length) return
  const start = g.uv.length,
    o = { b, g, near, ground, light }
  office(o, q)
  parkingWalls(o, q[0][0])
  deck(o, q[0][0])
  rooftop(o, q)
  probeWindows(g, start, probe)
}
