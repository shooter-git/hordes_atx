import type { Batch, V } from './mesh'
import { avenue as a } from './avenuePlan'
import { wall, type Face } from './frontage'
import { at, face, windows, shelf, stone, type Ground, type Pass } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import type { Building } from './world'
import {
  manor,
  lodge,
  coach,
  isSampsonHouse,
  first,
  second,
  walls,
  roofs,
  chimney,
  piers,
  ring,
  archPoint,
  arches,
  steps,
  stepPoint,
  stepDistance,
  stepLevel,
  balconies,
  decks,
  southColumns,
  eastColumns,
  lodgeColumns,
  type Rect,
  type Roof,
  type Step,
  type Arch,
} from './sampsonHousePlan'

const cream = 0xe0cfae,
  pale = 0xf0e6ce,
  ochre = 0xc8b38c,
  trim = 0xebeae1,
  ash = 0xb8aa91,
  concrete = 0xada599,
  slate = 0x474641,
  graphite = 0x3b3a35,
  shadow = 0x766959,
  oil = 0x322f2a,
  iron = 0x363432,
  brass = 0xba9456,
  cedar = 0x86513b,
  oak = 0x654133,
  doorwood = 0x59382e,
  brick = 0x9b533d,
  pi = Math.PI
function tri(g: Batch, A: V, B: V, C: V, c: number) {
  const i = g.pos.length / 3
  for (const q of [A, B, C]) g.vertex(...q, c)
  g.idx.push(i, i + 1, i + 2)
}
function box(g: Batch, c: number, u: number, v: number, y: number, w: number, d: number, h: number) {
  g.box(c, ...at(u, v, y), w, h, d, -0.306)
}
function beam(g: Batch, c: number, A: V, B: V, r: number, n = 5) {
  const x = B[0] - A[0],
    y = B[1] - A[1],
    z = B[2] - A[2]
  g.cyl(
    c,
    (A[0] + B[0]) / 2,
    (A[1] + B[1]) / 2,
    (A[2] + B[2]) / 2,
    r,
    Math.hypot(x, y, z),
    Math.atan2(z, y),
    -Math.atan2(x, Math.hypot(y, z)),
    n
  )
}
function roof(o: Pass, [edge, crest, base, top]: Roof) {
  const { b, g, near } = o
  const color = b.id === coach ? 0x936957 : b.id === lodge ? 0x555554 : 0x424344
  const bottom = ring(edge).map(([x, z]): V => [x, base, z])
  const high = ring(crest).map(([x, z]): V => [x, top, z])
  const lower = bottom.map(([x, y, z]): V => [x, y - 0.23, z])
  g.quad(lower[0], lower[3], lower[2], lower[1], ash)
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4,
      A = bottom[i],
      B = bottom[j],
      C = high[j],
      D = high[i]
    const end = [edge[0] === crest[0], edge[3] === crest[3], edge[2] === crest[2], edge[1] === crest[1]][
      i
    ]
    const length = Math.hypot(A[0] - B[0], A[2] - B[2]),
      ridge = Math.hypot(C[0] - D[0], C[2] - D[2])
    const f = wall(g, [A[0], A[2]], [B[0], B[2]], 0)
    tri(g, A, B, C, end ? cream : color)
    if (ridge > 0.001) tri(g, A, C, D, end ? cream : color)
    f.plate(pale, f.m, base - 0.115, 0, length, 0.231)
    f.plate(graphite, f.m, base - 0.035, 0.023, length + 0.014, 0.073)
    if (end && ridge < 0.001) {
      const peak = Math.hypot(D[0] - A[0], D[2] - A[2])
      for (const x of [0, length]) {
        const d = Math.hypot(x - peak, top - base)
        f.box(
          slate,
          (x + peak) / 2,
          (base + top) / 2,
          0.034,
          d + 0.057,
          0.109,
          0.109,
          0,
          Math.atan((base - top) / (x - peak))
        )
      }
      if (b.id === coach) {
        f.plate(shadow, f.m, base + 0.496, 0.04, 0.964, 0.931)
        f.plate(0x4c5350, f.m, base + 0.493, 0.057, 0.843, 0.834)
        if (near)
          for (let k = 0; k < 7; k++) f.plate(ash, f.m, base + 0.812 - k * 0.104, 0.062, 0.811, 0.043)
      }
    }
    if (!near || end) continue
    // Constant-pitch standing seams run normal to the eave, stopping at
    // the valley or ridge, rather than converging at the hips.
    const inward = (p: V) =>
      ((p[0] - A[0]) * (B[2] - A[2])) / length - ((p[2] - A[2]) * (B[0] - A[0])) / length
    const left = Math.hypot(D[0] - A[0], D[2] - A[2]),
      depth = inward(D)
    if (depth < 0.081) continue
    const t0 = Math.sqrt(Math.max(0, left * left - depth * depth))
    const t1 = t0 + ridge
    for (let t = 0.234; t < length - 0.105; t += 0.472) {
      const k = t < t0 ? t / t0 : t > t1 ? (length - t) / (length - t1) : 1
      const Y = base + (top - base) * k + 0.012
      g.quad(
        f.at(t, base + 0.012, 0),
        f.at(t + 0.02, base + 0.012, 0),
        f.at(t + 0.02, Y, -k * depth),
        f.at(t, Y, -k * depth),
        0x74736c
      )
    }
  }
}
// Segmental stone hood and radial keystone from the survey elevations.
// Keep a low arch over each sash and a shallower one over the French doors.
function archTop(
  o: Pass,
  f: Face,
  x: number,
  y: number,
  w: number,
  h: number,
  fill: number,
  fan = false
) {
  const g = o.g,
    n = o.near ? 12 : 6
  function rim(i: number, r: number, d: number) {
    const t = pi * (i / n - 0.5)
    return f.at(x + (w / 2 + r) * Math.sin(t), y + (h + r) * Math.cos(t), d)
  }
  for (let i = 0; i < n; i++) {
    tri(g, f.at(x, y, 0.066), rim(i, 0, 0.066), rim(i + 1, 0, 0.066), fill)
    g.quad(rim(i, 0, 0.112), rim(i + 1, 0, 0.112), rim(i + 1, 0.157, 0.112), rim(i, 0.157, 0.112), pale)
    if (o.near) {
      g.quad(rim(i, 0, 0.05), rim(i, 0, 0.112), rim(i + 1, 0, 0.112), rim(i + 1, 0, 0.05), shadow)
      g.quad(
        rim(i, 0.157, 0.112),
        rim(i + 1, 0.157, 0.112),
        rim(i + 1, 0.157, 0),
        rim(i, 0.157, 0),
        ochre
      )
      if (fan && i % 2 === 0)
        g.quad(
          f.at(x - 0.012, y, 0.09),
          f.at(x + 0.012, y, 0.09),
          rim(i + 0.035, 0, 0.09),
          rim(i, 0, 0.09),
          trim
        )
    }
  }
  g.quad(
    f.at(x - 0.084, y + h - 0.011, 0.129),
    f.at(x + 0.084, y + h - 0.011, 0.129),
    f.at(x + 0.145, y + h + 0.213, 0.129),
    f.at(x - 0.145, y + h + 0.213, 0.129),
    ochre
  )
  if (o.near)
    for (const side of [-1, 1]) {
      f.box(pale, x + side * (w / 2 + 0.081), y - 0.167, 0.064, 0.157, 0.379, 0.125)
      f.box(ash, x + side * (w / 2 + 0.081), y - 0.357, 0.077, 0.19, 0.052, 0.161)
    }
}
function sash(o: Pass, f: Face, x: number, y: number, w = 1.03, h = 2.15, shutter = false) {
  const mid = y + h / 2
  f.plate(shadow, x, mid, 0.025, w + 0.149, h + 0.129)
  f.plate(iron, x, mid, 0.033, w + 0.057, h + 0.077)
  f.plate(trim, x, mid, 0.049, w, h)
  windows(f, 0x3a4c50, x, w - 0.132, y + 0.063, y + h - 0.05, 0.063, 1, 1, Math.floor(x * 431))
  f.plate(trim, x, mid + 0.094, 0.079, w - 0.084, 0.068)
  if (o.near) {
    f.plate(ash, x, mid + 0.121, 0.093, w - 0.091, 0.028)
    shelf(f, pale, x, w + 0.227, y - 0.089, 0.092, 0.168, shadow)
    for (const d of [-1, 1]) f.plate(ochre, x + d * (w * 0.5 + 0.05), mid, 0.072, 0.042, h)
  }
  if (shutter)
    for (const sign of [-1, 1]) {
      const t = x + sign * (w * 0.5 + 0.273)
      f.plate(0x6c7061, t, mid, 0.084, 0.388, h)
      if (o.near) for (let i = 0.074; i < h; i += 0.112) f.plate(0x46493f, t, y + i, 0.089, 0.343, 0.033)
    }
  archTop(o, f, x, y + h, w, 0.196, slate)
}
function door(
  o: Pass,
  f: Face,
  x: number,
  y: number,
  kind: 'west' | 'south' | 'french' | 'upper' | 'service'
) {
  const west = kind === 'west',
    french = kind === 'french' || kind === 'upper'
  const h = west ? 2.41 : kind === 'upper' ? 2.668 : 2.145
  const w = west ? 1.51 : french ? 1.256 : 1.047
  const gap = kind === 'upper' ? 0.064 : kind === 'service' ? 0.169 : 0.384
  f.plate(shadow, x, y + (h + gap) / 2, 0.024, w + 0.24, h + gap + 0.07)
  f.plate(french ? trim : oil, x, y + (h + gap) / 2, 0.046, w + 0.119, h + gap + 0.018)
  f.plate(0x3d4443, x, y + h + gap * 0.5, 0.066, w, gap)
  archTop(o, f, x, y + h + gap, w, french ? 0.308 : 0.188, 0x3d4443, french || kind === 'south')
  if (west) lettering(f, '1003', x, y + h + 0.182, 0.095, 0.187, trim)
  for (const s of west || french ? [-1, 1] : [0]) {
    const u = x + s * w * 0.25,
      b = s ? w / 2 : w
    const c = french ? trim : doorwood
    f.plate(c, u, y + h * 0.5, 0.076, b - 0.026, h - 0.049)
    const low = french ? 0.251 : 0.846
    windows(f, 0x2f3c41, u, b - 0.163, y + low, y + h - 0.135, 0.081, 1, 1, 15 + Math.floor(u * 134))
    if (!o.near) continue
    if (french)
      for (let j = 1; j <= 3; j++)
        f.plate(trim, u, y + low + ((h - low - 0.134) * j) / 4, 0.093, b - 0.127, 0.041)
    else {
      f.plate(oil, u, y + 0.445, 0.093, b - 0.143, 0.516)
      f.plate(oak, u, y + 0.445, 0.099, b - 0.187, 0.454)
      f.plate(doorwood, u, y + 0.445, 0.11, b - 0.242, 0.383)
    }
    const t = u - (s || 1) * (b / 2 - 0.085)
    f.plate(brass, t, y + 0.871, 0.117, 0.059, 0.157)
    o.g.oval(brass, ...f.at(t, y + 0.934, 0.141), 0.071, 0.069, 0.073, 0, 0, 0, true)
  }
  if (o.near && kind !== 'upper') {
    const t = x + w / 2 + 0.269
    f.box(iron, t, y + 1.78, 0.084, 0.138, 0.293, 0.166)
    f.plate(0xcab68d, t, y + 1.779, 0.18, 0.106, 0.206)
    if (o.light) f.plate(0xffdfa2, t, y + 1.779, 0.186, 0.096, 0.196, o.light)
  }
}

function houseOpenings(o: Pass, f: Face, k: number, i: number) {
  const pair = (x: number, h = 2.145, w = 1.044) => {
    for (const y of [first, second]) sash(o, f, x, y + 0.519, w, h)
  }
  const glass = (x: number) => {
    door(o, f, x, first, 'french')
    door(o, f, x, second, 'upper')
  }
  if (k === 0) {
    if (i === 0) {
      door(o, f, 2.54, first, 'west')
      pair(6.35)
    }
    if (i === 1) {
      const x = 7.073
      door(o, f, x, first, 'south')
      sash(o, f, x, second + 0.484)
      for (const station of [9.49, 11.808, 14.023]) glass(station)
    }
    if (i === 2) for (const station of [1.104, 3.867]) glass(station)
    if (i === 3) {
      for (const y of [first, second]) {
        sash(o, f, 9.875, y + 0.57, 0.876, 1.835)
        sash(o, f, 11.104, y + 0.775, 0.732, 1.475, true)
      }
    }
  }
  if (k === 1) {
    if (i === 0) pair(0.996)
    if (i === 1) {
      pair(1.963)
      pair(3.951)
    }
    if (i === 2) pair(1.766, 1.932, 0.863)
  }
  if (k === 2 && i === 2) for (const y of [first, second]) sash(o, f, 1.574, y + 1.085, 0.926, 1.412)
  if (k === 3 && i === 0) sash(o, f, 1.486, first + 0.536, 0.956, 1.956)
  if (k === 4) {
    if (i === 0) {
      sash(o, f, 1.73, first + 0.56, 1.019, 2.183)
      sash(o, f, 1.73, second + 0.84, 0.91, 1.575)
    }
    if (i === 3) {
      sash(o, f, 1.471, first + 0.922, 0.922, 1.583, true)
      sash(o, f, 1.471, second + 0.943, 0.922, 1.466, true)
    }
  }
  if (k === 5) {
    if (i === 0) for (const y of [first, second]) sash(o, f, 1.178, y + 0.427, 0.83, 1.543)
    if (i === 2) {
      door(o, f, 1.26, 26.51, 'service')
      sash(o, f, 3.931, 26.968, 1.04, 1.614, true)
      for (const x of [1.274, 3.931]) sash(o, f, x, 30.629, 1.02, 1.868, x < 2)
    }
    if (i === 3) sash(o, f, 2.911, 30.625, 1.035, 1.637)
  }
  if (k === 6) {
    if (i === 0) sash(o, f, f.m, second + 0.509, 1.041, 2.034)
    if (i === 1 || i === 3) sash(o, f, f.m, second + 0.491, 1.082, 2.113)
  }
}
function limestone(o: Pass, r: Rect, base: number | null, top: number, k: number) {
  const { b, g, near } = o
  const p = ring(r)
  const floor = b.id === manor ? first : b.id === lodge ? 25.75 : 23.27
  const color = b.id === coach ? 0xc8b28e : b.id === lodge ? 0xe3ded1 : cream
  const low = base ?? floor - 3.33
  g.cap(p, top, ash)
  if (base !== null) g.cap(p.slice().reverse(), base, shadow)
  for (let i = 0; i < 4; i++) {
    const f = face(g, p, i)
    stone(f, color, low, top)
    if (base === null) {
      f.plate(ash, f.m, floor - 0.941, 0.009, f.length, 1.741)
      f.plate(pale, f.m, floor - 0.166, 0.031, f.length, 0.187)
      if (near) shelf(f, pale, f.m, f.length, floor - 0.148, 0.091, 0.092, ash)
    }
    // Projected alternating quoins at the exposed angles.
    if (near && k !== -1) {
      for (const side of [-1, 1]) {
        for (let y = base ?? floor, n = 0; y < top - 0.44; y += 0.325, n++) {
          const w = n % 2 ? 0.299 : 0.431
          f.plate(n % 2 ? pale : 0xead9b9, f.m + side * (f.m - w * 0.5), y + 0.146, 0.026, w, 0.305)
        }
      }
    }
    if (k === -1) continue
    const main = b.id === manor && (k === 0 || k === 1 || k === 6)
    f.plate(pale, f.m, top - 0.209, 0.024, f.length, 0.283)
    f.plate(ash, f.m, top - 0.334, 0.043, f.length, 0.056)
    if (near && main) {
      shelf(f, pale, f.m, f.length + 0.039, top - 0.437, 0.079, 0.116, shadow)
      for (let x = 0.342; x < f.length - 0.141; x += 0.879) {
        f.box(ochre, x, top - 0.247, 0.166, 0.113, 0.328, 0.374)
        f.box(pale, x, top - 0.298, 0.196, 0.136, 0.046, 0.427)
      }
    }
    if (b.id === manor) houseOpenings(o, f, k, i)
    else if (b.id === lodge) cottage(o, f, k, i)
    else carriage(o, f, k, i)
  }
}
function cottage(o: Pass, f: Face, k: number, i: number) {
  if (!k) {
    if (i === 1) {
      door(o, f, 3.92, 25.75, 'service')
      for (const x of [1.541, 6.095]) sash(o, f, x, 26.37, 0.932, 1.582, true)
    }
    if (i === 0) for (const t of [1.324, 3.643]) sash(o, f, t, 26.36, 0.807, 1.59)
    if (i === 3) for (const t of [1.399, 4.113, 6.753]) sash(o, f, t, 26.353, 0.93, 1.555)
    return
  }
  if (i === 1 && k === 1) {
    f.plate(trim, f.m, 25.237, 0.061, 1.105, 1.828)
    f.plate(ash, f.m, 25.423, 0.082, 0.931, 1.596)
    sash(o, f, f.m, 26.627, 0.701, 0.744)
  }
  if (i === 2 && k === 2) sash(o, f, f.m, 25.77, 0.972, 1.341)
}
function carriage(o: Pass, f: Face, k: number, i: number) {
  if (k) {
    if (i === 0 || i === 3) sash(o, f, f.m, 24.43, 0.798, 0.989)
    return
  }
  if (i === 1 || i === 0) {
    const xs = i === 1 ? [f.m] : [1.513, 4.926, 8.352]
    for (const x of xs) {
      const w = i === 1 ? 3.167 : 1.358
      const sill = i === 1 ? 23.178 : 23.54
      const top = i === 1 ? 25.86 : 25.501
      f.plate(oil, x, (sill + top) / 2, 0.041, w + 0.122, top - sill)
      f.plate(cedar, x, (sill + top) / 2, 0.062, w, top - sill)
      archTop(o, f, x, top, w, 0.387, cedar)
      if (o.near) {
        for (let j = -w / 2 + 0.165; j < w / 2; j += 0.176)
          f.plate(oak, x + j, (sill + top) / 2, 0.078, 0.023, top - sill)
        for (const side of [-1, 1]) {
          f.box(iron, x + side * 0.095, sill + 1.13, 0.107, 0.037, 0.201, 0.112)
          for (const y of [sill + 0.36, top - 0.223])
            f.plate(iron, x + side * w * 0.383, y, 0.104, w * 0.271, 0.058)
        }
      }
      if (!i) sash(o, f, x, 26.41, 0.645, 0.69)
    }
  }
  if (i === 2) for (let t = 2; t < f.length; t += 3.274) sash(o, f, t, 25.75, 0.79, 0.982)
}
// Three open arches. The curved intrados joins its faces across the full
// wall thickness. Each wedge is distinct from its mortar bed.
function carriageArch(o: Pass, p: Arch) {
  const { g, near } = o
  const f = wall(g, archPoint(p, 0, 0), archPoint(p, 1, 0), 0)
  const r = p.span * 0.5,
    n = near ? 29 : 15
  function q(i: number, depth: number, dr = 0, lintel = false) {
    const t = (i / n - 0.5) * pi
    return f.at((r + dr) * Math.sin(t), lintel ? 29.77 : p.spring + (r + dr) * Math.cos(t), -depth)
  }
  for (let i = 0; i < n; i++) {
    for (const d of [0, p.depth])
      g.quad(q(i, d), q(i + 1, d), q(i + 1, d, 0, true), q(i, d, 0, true), d ? ash : cream)
    g.quad(q(i, 0), q(i, p.depth), q(i + 1, p.depth), q(i + 1, 0), shadow)
  }
  const count = 15
  for (let j = 0; j < count; j++) {
    const a = ((j + 0.029) * n) / count,
      b = ((j + 0.971) * n) / count
    const dr = j === 7 ? 0.344 : 0.229
    g.quad(q(a, -0.043), q(b, -0.043), q(b, -0.043, dr), q(a, -0.043, dr), j % 2 ? 0xe6d9c2 : pale)
    if (near) g.quad(q(a, -0.047), q(a, 0.004), q(b, 0.004), q(b, -0.047), ash)
  }
}
function carriageWay(o: Pass) {
  for (const r of piers) limestone(o, r, null, 29.77, -1)
  for (const arch of arches) carriageArch(o, arch)
}

// Block paving stops at surveyed roof outlines. The walls and piers are
// inset, leaving narrow strips of exposed soil above the terrain cut.
// Follow the grade grid at integer stations and tuck the margins under
// the adjoining paving. Keep the open drive just proud of the soil.
function margins({ b, g, ground }: Pass) {
  function cover(w: number, n: number, e: number, s: number, drive = false) {
    const pitch = drive ? 1 : 2
    const next = (x: number, end: number) => Math.min(end, pitch * (Math.floor(x / pitch) + 1))
    function corner(u: number, v: number): V {
      // The eastern part of the block can be sampled with walk support.
      // Sample just outside the cottage skirt and clear the step jambs.
      const cottage = b.id === lodge
      const U = cottage && u >= -663.33 ? u + 0.03 : u
      const V = cottage && v >= 296.67 ? v + 0.03 : v
      const h = ground(...a(U, V))
      return at(u, v, h + (drive ? 0.031 : 0.002))
    }
    for (let u = w; u < e; u = next(u, e))
      for (let v = n; v < s; v = next(v, s)) {
        const U = next(u, e),
          V = next(v, s)
        g.quad(corner(u, v), corner(u, V), corner(U, V), corner(U, v), drive ? concrete : 0x86734f)
      }
  }
  if (b.id === manor) {
    cover(-698, 306.89, -692, 314.24, true)
    cover(-692, 306.78, -684.8, 307.76)
    cover(-685.55, 303.86, -681.78, 306.78)
    cover(-683.36, 301.26, -675.78, 303.86)
    cover(-676.08, 303.86, -674.47, 307.56)
    cover(-676.08, 307.56, -672, 308.12)
    cover(-672.86, 308.12, -671.92, 320.69)
    cover(-686.59, 319.91, -672.86, 320.69)
    cover(-692.87, 319.4, -686.59, 320.75)
    cover(-692.87, 314.24, -692.24, 319.4)
  } else if (b.id === lodge) {
    // Split the front strip at the stair so its grade samples cannot
    // pick up the higher porch or tread support.
    cover(-671.61, 288.94, -660.12, 289.64)
    cover(-671.61, 289.64, -670.85, 294.85)
    cover(-661.34, 289.64, -660.12, 294.46)
    cover(-663.33, 294.3, -661.34, 295.47)
    cover(-670.9, 296.67, -668.32, 296.82)
    cover(-666.46, 296.67, -663.2, 296.82)
  } else {
    cover(-661.45, 308.26, -656.08, 308.61)
    cover(-661.45, 308.61, -660.97, 322.65)
    cover(-656.49, 308.61, -656.08, 322.65)
    cover(-660.97, 322.32, -656.49, 322.65)
  }
}
// The two-storey gallery has round shafts, a layered base and a flared
// leafy capital. Shallow facets carry the fluting at street distances.
function column(o: Pass, u: number, v: number, y: number, Y: number) {
  const { g, near } = o
  box(g, trim, u, v, y + 0.099, 0.452, 0.452, 0.198)
  box(g, pale, u, v, Y - 0.085, 0.452, 0.452, 0.17)
  const n = near ? 20 : 8
  const contour = (radius: number, h: number, i: number): V => {
    const t = (i * pi * 2) / n,
      r = radius * (near && i % 2 ? 0.917 : 1)
    return at(u + Math.cos(t) * r, v + Math.sin(t) * r, h)
  }
  for (let i = 0; i < n; i++) {
    g.quad(
      contour(0.176, y + 0.19, i),
      contour(0.141, Y - 0.302, i),
      contour(0.141, Y - 0.302, i + 1),
      contour(0.176, y + 0.19, i + 1),
      i % 2 ? trim : pale
    )
    g.quad(
      contour(0.151, Y - 0.383, i),
      contour(0.243, Y - 0.137, i),
      contour(0.243, Y - 0.137, i + 1),
      contour(0.151, Y - 0.383, i + 1),
      near && i % 2 ? 0xcdc5b4 : trim
    )
  }
  if (near) {
    g.cyl(trim, ...at(u, v, y + 0.204), 0.215, 0.095, 0, 0, 10)
    g.cyl(ash, ...at(u, v, Y - 0.358), 0.167, 0.039, 0, 0, 10)
    for (let i = 0; i < 8; i++) {
      const t = (i * pi) / 4,
        dx = Math.cos(t),
        dz = Math.sin(t)
      const A = at(u + dx * 0.147, v + dz * 0.147, Y - 0.356)
      const B = at(u + dx * 0.233, v + dz * 0.233, Y - 0.174)
      const C = at(u + dx * 0.205 - dz * 0.043, v + dz * 0.205 + dx * 0.043, Y - 0.209)
      const D = at(u + dx * 0.205 + dz * 0.043, v + dz * 0.205 - dx * 0.043, Y - 0.209)
      tri(g, A, B, C, trim)
      tri(g, A, D, B, pale)
    }
  }
}
function railing(o: Pass, u: number, v: number, U: number, V: number, y: number, cross = false) {
  const f = wall(o.g, a(u, v), a(U, V), 0)
  f.box(trim, f.m, y + 0.098, 0, f.length, 0.085, 0.096)
  f.box(trim, f.m, y + 0.738, 0, f.length, 0.104, 0.114)
  if (cross) {
    const m = Math.ceil(f.length / 1.88)
    for (let j = 0; j < m; j++)
      for (const sign of [-1, 1]) {
        const x = ((j + 0.5) * f.length) / m,
          L = f.length / m
        f.box(
          trim,
          x,
          y + 0.422,
          sign * 0.017,
          Math.hypot(0.621, L),
          0.056,
          0.047,
          0,
          Math.atan2(sign * 0.621, L)
        )
      }
    return
  }
  const n = Math.ceil(f.length / (o.near ? 0.153 : 0.234))
  for (let i = 1; i < n; i++) {
    const t = (i * f.length) / n
    f.plate(trim, t, y + 0.428, 0, 0.047, 0.643)
    if (o.near) {
      f.plate(trim, t, y + 0.239, 0.007, 0.075, 0.138)
      f.plate(pale, t, y + 0.568, 0.007, 0.061, 0.104)
    }
  }
}
function lattice(o: Pass, u: number, v: number, U: number, V: number, y: number) {
  const f = wall(o.g, a(u, v), a(U, V), 0),
    n = Math.ceil(f.length / 2.85)
  for (let i = 0; i < n; i++) {
    const t = (f.length * (i + 0.5)) / n,
      w = f.length / n - 0.229
    const [x, , z] = f.at(t, 0, 0)
    const floor = o.ground(x, z) - 0.029,
      h = y - floor - 0.167
    if (h < 0.26) continue
    const mid = floor + h / 2
    f.plate(shadow, t, mid, 0.018, w, h)
    for (const sign of [-1, 1]) f.plate(cream, t + sign * w * 0.5, mid, 0.046, 0.116, h)
    if (!o.near) continue
    for (let q = -(w + h) / 2 + 0.115; q < (w + h) / 2 - 0.093; q += 0.175) {
      const start = Math.max(-w / 2, q - h / 2),
        end = Math.min(w / 2, q + h / 2)
      for (const side of [-1, 1]) {
        const Y = mid + side * (start - q),
          T = mid + side * (end - q)
        o.g.quad(
          f.at(t + start, Y, 0.037),
          f.at(t + end, T, 0.037),
          f.at(t + end, T + 0.029, 0.037),
          f.at(t + start, Y + 0.029, 0.037),
          ash
        )
      }
    }
  }
}
function stairs(o: Pass, s: Step) {
  const f = wall(o.g, stepPoint(s, 0, 0), stepPoint(s, 1, 0), 0)
  const red = s.id === manor && s.dz === 1
  for (let i = 0; i < s.n; i++) {
    const d = stepDistance(s, i),
      end = stepDistance(s, i + 1),
      y = stepLevel(s, i)
    const depth = end - d
    f.box(red ? brick : concrete, 0, y - 0.788, (end + d) / 2, s.width, 1.576, depth)
    if (o.near) {
      f.box(red ? 0xb06348 : pale, 0, y - 0.022, end - 0.008, s.width + 0.023, 0.043, 0.045)
      if (red) {
        const n = Math.ceil(s.width / 0.124)
        for (let j = 1; j < n; j++) {
          const t = s.width * (j / n - 0.5)
          f.plate(ash, t, y - 0.102, end + 0.003, 0.009, 0.154)
          o.g.quad(
            f.at(t, y + 0.002, d),
            f.at(t + 0.008, y + 0.002, d),
            f.at(t + 0.008, y + 0.002, end - 0.028),
            f.at(t, y + 0.002, end - 0.028),
            ash
          )
        }
      }
    }
  }
  for (const k of [-1, 1]) {
    const t = k * s.width * 0.492
    const A = f.at(t, s.top + 0.867, 0.02)
    const B = f.at(t, s.bottom + 0.905, s.run)
    beam(o.g, iron, A, B, 0.026, 7)
    beam(o.g, iron, A, f.at(t, s.top - 0.074, 0.02), 0.024)
    beam(o.g, iron, B, f.at(t, s.bottom - 0.104, s.run), 0.024)
    if (o.near) {
      for (let i = 1; i < s.n; i++) {
        const d = (s.run * i) / s.n
        const y = s.top - ((s.top - s.bottom) * i) / s.n
        beam(o.g, iron, f.at(t, y - 0.074, d), f.at(t, y + 0.894, d), 0.012, 4)
      }
      const end = f.at(t, s.bottom + 0.835, s.run + 0.073)
      beam(o.g, iron, B, end, 0.026)
    }
  }
}
function porches(o: Pass) {
  const { g, near, b } = o
  for (const [r, h] of decks[b.id]) {
    const [w, n, e, s] = r
    box(g, ash, (w + e) / 2, (n + s) / 2, h - 1.323, e - w, s - n, 2.412)
    box(g, h === first ? brick : trim, (w + e) / 2, (n + s) / 2, h - 0.085, e - w, s - n, 0.17)
    if (near && h === first) {
      const front = face(g, ring(r), 1)
      for (let i = 0.092; i < front.length; i += 0.103)
        front.plate(ochre, i, h - 0.084, 0.006, 0.009, 0.16)
    }
  }
  for (const step of steps) if (step.id === b.id) stairs(o, step)
  if (b.id === lodge) {
    for (const u of lodgeColumns) {
      box(g, trim, u, 296.51, 26.793, 0.109, 0.109, 2.127)
      box(g, trim, u, 296.51, 27.699, 0.197, 0.204, 0.214)
    }
    box(g, trim, -667.08, 296.51, 27.787, 7.658, 0.213, 0.161)
    lattice(o, -670.84, 296.69, -663.32, 296.69, 25.75)
  }
  if (b.id !== manor) return
  for (const [w, n, e, s] of balconies) {
    box(g, trim, (w + e) / 2, (n + s) / 2, second - 0.162, e - w, s - n, 0.324)
    box(g, trim, (w + e) / 2, (n + s) / 2, 34.023, e - w, s - n, 0.453)
  }
  const borders = [
    [-686.59, 319.94, -672.74, 319.94],
    [-672.74, 319.94, -672.74, 311.25],
  ]
  for (const [u, v, U, V] of borders) {
    const f = wall(g, a(u, v), a(U, V), 0)
    for (const y of [second, 34.246]) {
      f.box(trim, f.m, y - 0.117, 0.093, f.length + 0.221, 0.104, 0.211)
      f.plate(shadow, f.m, y - 0.191, 0.059, f.length, 0.044)
      if (near)
        for (let x = 0.087; x < f.length; x += 0.151) f.plate(pale, x, y - 0.251, 0.082, 0.093, 0.098)
    }
    lattice(o, u, v, U, V, first)
  }
  for (const [y, h] of [
    [first, second - 0.321],
    [second, 33.84],
  ]) {
    for (const u of southColumns) column(o, u, 319.72, y, h)
    for (const v of eastColumns) column(o, -672.97, v, y, h)
    railing(o, y === first ? -683.76 : -686.56, 319.72, -672.97, 319.72, y)
    railing(o, -672.97, 319.72, -672.97, 311.46, y)
  }
  for (const v of [303.135, 304.357, 305.585, 307.26]) {
    box(g, trim, -674.622, v, 28.274, 0.126, 0.126, 3.532)
    box(g, pale, -674.622, v, 29.94, 0.196, 0.196, 0.206)
  }
  for (const v of [303.135, 307.26]) railing(o, -676.07, v, -674.62, v, 26.51, true)
  railing(o, -674.62, 303.135, -674.62, 304.36, 26.51, true)
  railing(o, -674.62, 305.58, -674.62, 307.26, 26.51, true)
  lattice(o, -674.48, 307.46, -674.48, 302.98, 26.51)
}
export function sampsonHouse(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  if (!isSampsonHouse(b.id)) return
  const start = g.uv.length,
    o: Pass = { g, b, near, ground, light }
  for (const [i, [r, y, h]] of walls[b.id].entries()) limestone(o, r, y, h, i)
  if (b.id === manor) {
    carriageWay(o)
    const [w, n, e, s] = chimney
    box(g, cream, (w + e) / 2, (n + s) / 2, 37, e - w, s - n, 2.22)
    box(g, ash, (w + e) / 2, (n + s) / 2, 38.072, e - w + 0.1, s - n + 0.1, 0.133)
    for (const x of [-682.57, -682.16]) g.cyl(ochre, ...at(x, 314.98, 38.199), 0.128, 0.288, 0, 0, 8)
  }
  margins(o)
  porches(o)
  for (const q of roofs[b.id]) roof(o, q)
  probeWindows(g, start, probe)
}
