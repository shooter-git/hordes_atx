import { level, opening, pier, shelf, windows, type Ground, type Pass } from './lavacaDetails'
import { probeWindows } from './windowGrid'
import { lettering } from './rioLetters'
import { at3, balconies, curtain, deck, each, ground, plantRoom, punched, skirt, storefront, storeys, terraceHouse, type Skin } from './westKit'
import {
  books,
  bow,
  bowie,
  bowieGarage,
  chiller,
  cooling,
  deckLevels,
  flats,
  grocer,
  grocery,
  library,
  park,
  parkPlaza,
  parkTower,
  plant,
  plaza,
  power,
  westAvenue,
} from './seaholmWestPlan'
import type { Batch, V } from './mesh'
import type { Face } from './frontage'
import type { Building } from './world'

const poured = 0xc2b498,
  pouredDark = 0x9d9078,
  limestone = 0xd2b283,
  bronze = 0x43342f,
  steelWhite = 0xc9ccc6

function beam(g: Batch, a: V, b: V, w: number, c: number) {
  // A square member between any two points.
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    flat = Math.hypot(d[0], d[2]),
    l = Math.hypot(flat, d[1])
  if (l < 0.01) return
  const s: V = flat > 0.01 ? [(-d[2] / flat) * w, 0, (d[0] / flat) * w] : [w, 0, 0],
    t: V = flat > 0.01 ? [(-d[1] * d[0] * w) / (flat * l), (flat * w) / l, (-d[1] * d[2] * w) / (flat * l)] : [0, 0, w]
  const p = (q: V, i: number, j: number): V => [
    q[0] + (s[0] * i + t[0] * j) / 2,
    q[1] + (s[1] * i + t[1] * j) / 2,
    q[2] + (s[2] * i + t[2] * j) / 2,
  ]
  const ring: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]
  for (let i = 0; i < 4; i++) {
    const [m, n] = ring[i],
      [M, N] = ring[(i + 1) % 4]
    g.quad(p(a, m, n), p(a, M, N), p(b, M, N), p(b, m, n), c)
  }
}

/** Poured wall with the shutter lines of its lifts. */
function concrete(o: Pass, f: Face, y: number, Y: number, d = 0, c = poured) {
  if (Y - y < 0.05) return
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  if (!o.near || f.length < 3) return
  for (let h = y + 1.3; h < Y - 0.4; h += 1.83) f.plate(0xaa9d83, f.m, h, d + 0.012, f.length, 0.05)
  for (let t = 5.5; t < f.length - 1; t += 5.5) f.plate(0xb0a389, t, (y + Y) / 2, d + 0.012, 0.045, Y - y)
}

// Seaholm Power Plant. A board-formed turbine hall with steel sash, the
// boiler bay beside it and five free-standing stacks along the railway.
function powerPlant(o: Pass) {
  const { b, g, near, light } = o,
    p = power
  each(o, b.p, (f, j) => {
    const w = f.length
    if (j === 3) {
      // Glazed entries below a long canopy on the plaza.
      const mid = w * 0.5
      storefront(o, f, 15.4, 9, 0x4a4f50, 5.4, mid - 11, mid + 11, false)
      if (o.displayOnly) return
      skirt(o, f, 11.2, pouredDark, 0)
      f.plate(poured, (mid - 11) / 2, 13.8, 0.03, mid - 11, 5.4)
      f.plate(poured, (mid + 11 + w) / 2, 13.8, 0.03, w - mid - 11, 5.4)
      f.plate(poured, f.m, 15.9, 0.03, w, 1.2)
      shelf(f, 0x55585a, mid, 23, 15.2, 0.32, 2.4, 0x7b5c3f)
      if (light) f.plate(0xffdfae, mid, 15.12, 2.42, 21, 0.05, light)
      return
    }
    if (j === 4) {
      // South windows of the pump room, opened down to a dining terrace.
      const n = 11
      for (let i = 0; i < n; i++) {
        const t = ((i + 0.5) * w) / n
        if (i % 3 !== 1) continue
        storefront(o, f, 14.9, 31 + i, 0x3a4144, 5, t - 2.6, t + 2.6, false)
      }
      if (o.displayOnly) return
      concrete(o, f, Math.min(level(f, 0, o.ground), level(f, w, o.ground)) - 1, p.low, 0)
      return
    }
    if (o.displayOnly) return
    concrete(o, f, Math.min(level(f, 0, o.ground), level(f, w, o.ground)) - 1, p.low, 0)
    if (w > 5 && j > 8) windows(f, 0x5b6d72, f.m, Math.min(3.4, w * 0.5), 12.3, 15.4, 0.04, 3, 3, 40 + j)
  })
  if (o.displayOnly) return
  g.cap(b.p, p.low, 0x9a9688)
  const sash = (f: Face, t: number, w: number, y: number, Y: number, seed: number) => {
    windows(f, 0x688088, t, w, y, Y, near ? 0.05 : 0.2, 4, Math.round((Y - y) / 1.1), seed)
    if (!near) return
    shelf(f, 0xcfc3a9, t, w + 0.5, y - 0.24, 0.24, 0.22)
    for (const s of [-1, 1]) f.plate(0x6d5b49, t + (s * w) / 2, (y + Y) / 2, 0.09, 0.12, Y - y)
    for (let k = 1; k < 4; k++) f.plate(0x54524a, t - w / 2 + (k * w) / 4, (y + Y) / 2, 0.08, 0.07, Y - y)
  }
  each(o, p.south, (f, j) => {
    if (j === 2) return
    concrete(o, f, p.low, p.southTop)
    if (j === 0) for (let i = 0; i < 11; i++) sash(f, ((i + 0.5) * f.length) / 11, 4.3, 17.1, 20.6, 60 + i)
  })
  each(o, p.hall, (f, j) => {
    concrete(o, f, p.low, p.hallTop)
    if (j === 0) for (let i = 0; i < 11; i++) sash(f, ((i + 0.5) * f.length) / 11, 4.3, 22.3, 25.6, 80 + i)
    if (j === 2) for (let i = 0; i < 9; i++) sash(f, 7 + i * 8.4, 3.6, 22.4, 25.6, 95 + i)
    if (j === 1) sash(f, f.m, 5, 18.4, 24.4, 118)
    if (j === 3) {
      // Red channel letters face the setting sun and light up at dusk.
      const red = 0x9c2b22
      if (near) {
        lettering(f, 'CITY OF AUSTIN', f.m, 23.9, 0.17, 1.42, 0x3c1512)
        lettering(f, 'POWER PLANT', f.m, 21.3, 0.17, 1.42, 0x3c1512)
      }
      lettering(f, 'CITY OF AUSTIN', f.m, 24, 0.3, 1.42, red, light)
      lettering(f, 'POWER PLANT', f.m, 21.4, 0.3, 1.42, red, light)
    }
  })
  each(o, p.north, (f, j) => {
    if (j === 0) return
    concrete(o, f, p.low, p.northTop)
    if (j === 2) for (let i = 0; i < 8; i++) sash(f, 4 + i * 7.4, 3, 17.4, 20.4, 130 + i)
  })
  each(o, p.boiler, (f, j) => {
    concrete(o, f, p.low, p.boilerTop, 0, 0xb6aa92)
    if (j === 2 || j === 3) windows(f, 0x55666c, f.m, f.length * 0.6, 18, 24, 0.05, 5, 5, 150 + j)
  })
  deck(o, p.south, p.southTop, 0xb8b2a2, poured, 0.8)
  deck(o, p.north, p.northTop, 0xb8b2a2, poured, 0.6)
  deck(o, p.boiler, p.boilerTop, 0xa9a596, poured, 0.4)
  deck(o, p.hall, p.hallTop, 0xc7c1b2, poured, 0.9)
  if (near)
    for (let i = 0; i < 6; i++) {
      // Roof monitors over the turbine floor.
      g.box(0xb3ab98, ...at3(-916 + i * 13, 1231.5, p.hallTop + 1), 5.6, 2, 3.4, -0.306)
      g.box(0x6f7a7c, ...at3(-916 + i * 13, 1231.5, p.hallTop + 2.1), 6, 0.2, 3.9, -0.306)
    }
  // Exposed steel left standing over the boiler bay.
  const us = [-921.4, -915.9, -910.5],
    vs = [1194, 1200, 1206, 1211.6],
    hs = [p.boilerTop, 30, p.frameTop]
  for (const u of us) for (const v of vs) beam(g, at3(u, v, p.boilerTop - 0.2), at3(u, v, p.frameTop), 0.32, steelWhite)
  for (const h of hs.slice(1)) {
    for (const u of us) beam(g, at3(u, vs[0], h), at3(u, vs[3], h), 0.3, steelWhite)
    for (const v of vs) beam(g, at3(us[0], v, h), at3(us[2], v, h), 0.3, steelWhite)
  }
  if (near) {
    for (let i = 0; i < 2; i++)
      for (let k = 0; k < 2; k++) {
        beam(g, at3(us[i], vs[0], hs[k]), at3(us[i + 1], vs[0], hs[k + 1]), 0.16, steelWhite)
        beam(g, at3(us[0], vs[i + k], hs[k]), at3(us[0], vs[i + k + 1], hs[k + 1]), 0.16, steelWhite)
      }
    for (let v = 1194; v < 1211; v += 0.9) beam(g, at3(us[0], v, 30.2), at3(us[1], v, 30.2), 0.1, 0x7d8582)
    g.cyl(0x8c8f8a, ...at3(-913, 1203, 28.7), 1.5, 3.4, 0, 0, 14)
    g.cyl(0x8c8f8a, ...at3(-918.6, 1207, 28.2), 1.2, 2.6, 0, 0, 12)
  }
  for (const [i, [u, v, top]] of p.stacks.entries()) {
    const [x, , z] = at3(u, v, 0),
      y = o.ground(x, z)
    const sides = near ? 24 : 12
    g.cyl(0xb7ad99, x, y + 1.2, z, 2.5, 4, 0, 0, sides)
    g.cyl(i ? 0xd8d6cc : 0xe2e0d6, x, (y + 3 + top) / 2, z, 1.72, top - y - 3, 0, 0, sides)
    g.cyl(0x4a4844, x, top - 0.05, z, 1.8, 0.5, 0, 0, sides)
    if (!near) continue
    for (let h = y + 9; h < top - 2; h += 6.1) g.cyl(0xc3c1b6, x, h, z, 1.75, 0.09, 0, 0, sides)
    for (const s of [-0.22, 0.22]) beam(g, [x + s, y + 3, z + 1.86], [x + s, top, z + 1.86], 0.05, 0x7a7d7b)
    for (let h = y + 4; h < top; h += 0.62) beam(g, [x - 0.22, h, z + 1.86], [x + 0.22, h, z + 1.86], 0.035, 0x7a7d7b)
  }
}

// Austin Central Library. Buff stone with bronze mesh screens, a glass corner
// hung over the creek, saw-tooth skylights and one broad thin roof.
function centralLibrary(o: Pass) {
  const { b, g, near, light } = o,
    B = books
  const mesh = (f: Face, a: number, e: number, y: number, Y: number, out: number) => {
    // Perforated panels stand off the glass, so lamps read through them.
    const w = e - a,
      m = (a + e) / 2
    f.plate(bronze, m, (y + Y) / 2, out, w, Y - y)
    if (!near) return
    f.plate(0x32272a, m, y - 0.02, out * 0.5, w, 0.06)
    for (let h = y + 0.24; h < Y; h += 0.34) f.plate(0x5b4a43, m, h, out + 0.02, w, 0.13)
    for (let t = a; t <= e + 0.01; t += w / Math.max(1, Math.round(w / 1.55))) f.plate(0x2d2427, t, (y + Y) / 2, out + 0.035, 0.07, Y - y)
    for (const t of [a, e]) f.g.quad(f.at(t, y, 0), f.at(t, y, out), f.at(t, Y, out), f.at(t, Y, 0), 0x352a2b)
    f.g.quad(f.at(a, Y, 0), f.at(a, Y, out), f.at(e, Y, out), f.at(e, Y, 0), 0x352a2b)
  }
  const masonry = (f: Face, a: number, e: number, y: number, Y: number, out = 0.3) => {
    const w = e - a
    if (w < 0.05) return
    if (!near) return void f.plate(limestone, (a + e) / 2, (y + Y) / 2, out, w, Y - y)
    pier(f, limestone, (a + e) / 2, w, y, Y, out)
    let k = 0
    for (let h = y + 0.62; h < Y - 0.2; h += 0.62, k++) {
      f.plate(0xbe9f6d, (a + e) / 2, h, out + 0.011, w, 0.035)
      for (let t = a + ((k * 7) % 5) * 0.31 + 0.6; t < e - 0.3; t += 1.55)
        f.plate((k * 3 + Math.floor(t)) % 4 ? 0xd8bb8d : 0xcaa974, t, h - 0.31, out + 0.008, 1.46, 0.56)
    }
  }
  const glass = (f: Face, a: number, e: number, y: number, Y: number, floors: number, seed: number) =>
    curtain(o, f, y, Y, floors, { glass: 0x456f7c, slab: 0x5a6264, rib: 0x4c5558, bay: 1.7, panes: 1, slabHigh: 0.24, ribWide: 0.09, deep: 0.14 }, seed, a, e)
  each(o, b.p, (f, j) => {
    const w = f.length,
      low = Math.min(level(f, 0.1, o.ground), level(f, w - 0.1, o.ground)) - 1,
      Y = B.low
    if (j === 15) {
      // Second Street: public doors under the glass, then stone.
      storefront(o, f, 15.4, 210, 0x3b3130, 5.2, 0, 26, true)
      if (o.displayOnly) return
      skirt(o, f, 11, 0x8a7a62, 0)
      glass(f, 0, 9, 15.4, Y, 3, 212)
      mesh(f, 9, 26, 15.8, Y, 0.8)
      masonry(f, 26, w, low, Y)
      for (let i = 0; i < 4; i++) windows(f, 0x35525c, 31 + i * 6.4, 1.5, 13.2 + (i % 2) * 2, Y - 1.4, 0.33, 1, 3, 220 + i)
      return
    }
    if (o.displayOnly) return
    if (j === 14 || (j > 8 && j < 14)) {
      // The hanging glass corner, with an open café terrace beneath it.
      if (w < 3) return void curtain(o, f, 15.4, Y, 3, { glass: 0x3e6f7c, slab: 0x555d5f, rib: 0x4c5558, bay: 1.7, panes: 1, slabHigh: 0.2, ribWide: 0.1, deep: 0.1 }, 230 + j)
      masonry(f, 0, w, low, 11.2, 0.35)
      windows(f, 0x725a3c, f.m, w, 11.2, 15.2, 0, Math.round(w / 1.7), 1, 232 + j)
      shelf(f, 0x8a6b45, f.m, w, 15, 0.42, near ? 1.1 : 0.5, 0xa06f3c)
      glass(f, 0, w, 15.4, Y, 3, 236 + j)
      if (near)
        for (let t = 0.6; t < w; t += 1.4) f.plate(0x8d9696, t, 12, 0.5, 0.05, 1.1)
      f.plate(0x8d9696, f.m, 12.5, 0.52, w, 0.07)
      return
    }
    if (j === 16) {
      // West Avenue: staggered stone and mesh with tall slots of glass.
      masonry(f, 0, 15, low, Y)
      glass(f, 15, 19, low, Y, 4, 240)
      masonry(f, 19, 36, low, 14.6)
      mesh(f, 19, 36, 14.6, Y, 0.7)
      glass(f, 36, 40, low, Y, 4, 242)
      masonry(f, 40, w, low, 14.6)
      mesh(f, 40, w, 14.6, Y, 0.95)
      for (let i = 0; i < 3; i++) windows(f, 0x35525c, 3.6 + i * 4, 1.3, 13 + i, Y - 1.2, 0.33, 1, 3, 246 + i)
      opening(o, f, w - 9, 6)
      return
    }
    // Lake and creek sides.
    if (w < 3) return void mesh(f, 0, w, low, Y, 0.4)
    masonry(f, 0, w, low, 13.6)
    windows(f, 0x3f5e68, f.m, w * 0.8, 9, 12.6, 0.34, Math.round(w / 2), 1, 250 + j)
    glass(f, 0, w, 13.6, Y, 3, 252 + j)
    for (let k = 0; k < 3; k++) {
      const y = 14 + (k * (Y - 13.6)) / 3,
        cut = ((k + j) % 2) * w * 0.12
      mesh(f, cut, w - ((k + j + 1) % 2) * w * 0.1, y + 0.7, y + 4.05, 0.55 + 0.2 * (k % 2))
    }
  })
  if (o.displayOnly) return
  g.cap(b.p, B.low, 0xa9a18f)
  each(o, B.garden, (f, j) => {
    if (j > 3) return
    glass(f, 0, f.length, B.low, B.gardenTop, 1, 260 + j)
    mesh(f, 0, f.length, B.low + 2.6, B.gardenTop, 0.5)
  })
  each(o, B.main, (f, j) => {
    const w = f.length
    if (w < 2.4) return void f.plate(0x4c5558, f.m, (B.low + B.mainTop) / 2, 0.05, w, B.mainTop - B.low)
    if (j === 11) {
      glass(f, 0, 9, B.low, B.mainTop, 2, 270)
      masonry(f, 9, w, B.low, 33.6)
      glass(f, 9, w, 33.6, B.mainTop, 1, 271)
      return
    }
    if (j > 5 && j < 11) {
      masonry(f, 0, w, B.low, 33.4)
      glass(f, 0, w, 33.4, B.mainTop, 1, 274 + j)
      return
    }
    mesh(f, 0, w, B.low + 0.2, 32.8, 0.7)
    glass(f, 0, w, 32.8, B.mainTop, 1, 280 + j)
  })
  deck(o, B.garden, B.gardenTop, 0x6f7f55, 0x4a4040, 1.1)
  // One thin roof, deep over the creek, with a pale metal underside.
  const top = B.roofTop
  g.cap(B.roof, top, 0x8d918f)
  g.cap([...B.roof].reverse(), top - 0.5, 0xb9b3a4)
  each(o, B.roof, (f) => {
    f.plate(0x6d6a66, f.m, top - 0.25, 0, f.length, 0.5)
    // Underside, so the eaves read from the street below.
    f.g.quad(f.at(0, top - 0.5, 0), f.at(0, top - 0.75, -4.4), f.at(f.length, top - 0.75, -4.4), f.at(f.length, top - 0.5, 0), 0xc0bab0)
  })
  // Saw-tooth skylights look north over the reading rooms.
  for (const [v, V, y, Y] of [
    [1246.5, 1257, 43.9, 41],
    [1257.4, 1266.4, 43, 39.8],
    [1266.8, 1273, 42.2, 39],
  ]) {
    const u = -807,
      U = -764.6
    g.quad(at3(U, v, top), at3(u, v, top), at3(u, v, y), at3(U, v, y), 0x5c7f8a)
    g.quad(at3(u, v, y), at3(u, V, Y), at3(U, V, Y), at3(U, v, y), 0x8b8f8d)
    g.quad(at3(u, V, top), at3(U, V, top), at3(U, V, Y), at3(u, V, Y), 0x6f7270)
    for (const q of [u, U]) g.quad(at3(q, v, top), at3(q, V, top), at3(q, V, Y), at3(q, v, y), 0x6f7270)
    light?.quad(at3(U - 0.6, v - 0.05, top + 0.5), at3(u + 0.6, v - 0.05, top + 0.5), at3(u + 0.6, v - 0.05, y - 0.5), at3(U - 0.6, v - 0.05, y - 0.5), 0x40606e)
  }
  // Solar trellis over the roof garden.
  for (const u of [-778.6, -768.4, -758.8]) for (const v of [1276, 1285.4, 1294.8]) beam(g, at3(u, v, B.gardenTop), at3(u, v, 36.9), 0.24, 0x4d4b49)
  for (let i = 0; i < 9; i++) {
    const u = -780.6 + i * 2.6
    g.box(0x27303c, ...at3(u + 1.1, 1285.4, 37.05), 2.1, 0.1, 21.4, -0.306)
  }
  for (const v of [1276, 1285.4, 1294.8]) beam(g, at3(-781, v, 36.8), at3(-756.8, v, 36.8), 0.26, 0x4d4b49)
  if (near)
    for (let i = 0; i < 7; i++) {
      const [x, y, z] = at3(-778 + (i % 4) * 5.6, 1279 + Math.floor(i / 4) * 11, B.gardenTop)
      g.oval(0x5e7f45, x, y + 0.8, z, 1.3, 0.9, 1.3)
    }
  // Raised letters beside the Second Street doors.
  each(o, b.p, (f, j) => {
    if (j === 15) lettering(f, 'CENTRAL LIBRARY', 40.5, 24.7, 0.42, 1.2, 0x3a3030, light)
  })
}

// The market hall. Two floors of buff brick, zinc and glass round the corner.
function marketHall(o: Pass) {
  const { b } = o,
    Y = grocery.top
  each(o, b.p, (f, j) => {
    const w = f.length,
      low = Math.min(level(f, 0.1, o.ground), level(f, w - 0.1, o.ground)),
      split = Math.max(low + 5.2, 16.6),
      brick = j % 4 < 2 ? 0xb98d63 : 0x7c8587
    if (w > 5) storefront(o, f, split, 300 + j * 3, 0x3f4648, 5.8)
    if (o.displayOnly) return
    skirt(o, f, low + 0.3, 0x6b6258)
    if (w <= 5) return void f.plate(brick, f.m, (low + Y) / 2, 0.1, w, Y - low)
    punched(o, f, split, Y, 1, brick, { bay: 5.8, wide: 4, high: 3, sill: 1.1, deep: 0.26, glass: 0x4a6873, trim: 0xd8d0bd }, 330 + j)
    shelf(f, 0x55595a, f.m, w, Y - 0.1, 0.36, 0.9, 0x8d6a45)
  })
  if (o.displayOnly) return
  deck(o, b.p, Y, 0xb6b3a7, 0x6d6a60, 0.9)
  plantRoom(o, -944, 1098, -900, 1120, Y, 51)
  plantRoom(o, -934, 1140, -918, 1172, Y, 52)
}

// District cooling plant: a long shell of blue and grey fins on a brick base.
function coolingPlant(o: Pass) {
  if (o.displayOnly) return
  const Y = chiller.top
  each(o, o.b.p, (f, j) => {
    const w = f.length
    skirt(o, f, 11.6, 0x90563f)
    f.plate(0x4c575d, f.m, (11.6 + Y) / 2, 0, w, Y - 11.6)
    const n = Math.max(1, Math.round(w / (o.near ? 0.9 : 1.8)))
    for (let i = 0; i < n; i++)
      f.plate([0x8fa3aa, 0xb4bfc0, 0x6f8c99, 0xa3afb1][(i * 5 + j) % 4], ((i + 0.5) * w) / n, (12 + Y) / 2, o.near ? 0.24 : 0.3, (w / n) * 0.55, Y - 12.4)
    for (const h of [11.6, 19, Y - 0.4]) shelf(f, 0x3f474a, f.m, w, h, 0.4, 0.4)
  })
  deck(o, o.b.p, Y - 1.4, 0x8c8f8b, 0x4c575d, 1.4)
  if (o.near)
    for (const [u, v] of [[-1000, 1186], [-1002, 1176], [-998, 1196]]) {
      o.g.cyl(0xa6aaa6, ...at3(u + 5, v, Y - 0.2), 2, 2.4, 0, 0, 14)
      o.g.cyl(0x303535, ...at3(u + 5, v, Y + 1.02), 1.7, 0.1, 0, 0, 14)
    }
}

const cream = 0xe0dac9
// 111 Sandra Muraida. A curved lens of blue glass and cream balconies above
// a brick-faced parking terrace.
function lensTower(o: Pass) {
  const { b, g } = o
  ground(o, park.low, [21, 33, 35, 39, 43, 46], 0xb49a7c, { doors: { 5: [25] }, frame: 0x4d4a44, lift: 4.6 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    if (f.length > 6 && j !== 21 && j < 33) punched(o, f, 11.4, park.low, 1, 0xa66f51, { bay: 5, wide: 3, high: 2.2, sill: 1.6, open: true, deep: 0.3 }, 400 + j)
  })
  deck(o, b.p, park.low, 0x969799, cream)
  const skin: Skin = { glass: 0x4d7f9b, slab: cream, rib: 0xbfc6c4, bay: 3.3, panes: 2, slabHigh: 0.5, ribWide: 0.12, deep: 0.22 }
  each(o, park.slab, (f, j) => {
    const w = f.length
    curtain(o, f, park.low, park.slabTop, 15, skin, 420 + j)
    if (w > 10) balconies(o, f, w * 0.52, Math.min(5.6, w * 0.42), storeys(park.low, park.slabTop, 15, 1), 1.6, cream, 0x7f8d92)
    if (j === 7 || j === 0) pier(f, cream, w - 0.6, 1.2, park.low, park.slabTop + 2.4, 0.9)
  })
  deck(o, park.slab, park.slabTop, 0xa6a59b, cream, 1.3)
  each(o, park.slab, (f) => shelf(f, cream, f.m, f.length, park.slabTop + 1.3, 0.4, 1.3, 0xcac3b2))
  each(o, park.core, (f, j) => curtain(o, f, park.slabTop, park.coreTop, 1, { ...skin, panes: 1 }, 460 + j))
  g.cap(park.core, park.coreTop, 0xa6a59b)
  // Trees by the lawns and the pool of the wide podium: src/roofExtras.ts has their places.
  if (o.near)
    for (const [i, [x, z]] of [[-1378.4, 806.5], [-1378, 815.5], [-1362.6, 803.5], [-1362.5, 821], [-1391.5, 818.6], [-1383, 832.4], [-1371.5, 826], [-1345, 797], [-1339, 795.6], [-1334, 793.6]].entries()) {
      const y = park.low
      g.cyl(0x6d5a43, x, y + 1.3, z, 0.1, 2.6, 0, 0, 5)
      g.oval(i % 2 ? 0x5b7b44 : 0x6f8d4d, x, y + 3.2, z, 1.6, 1.5, 1.6)
    }
}

// 311 Bowie. Pale framed tower over ten floors of screened parking.
function bowieTower(o: Pass) {
  const { b, g } = o
  ground(o, bow.low, [0, 3, 4, 5, 7], 0xa79c8a, { doors: { 5: [15] }, frame: 0x3a3f42, lift: 5 })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    if (f.length < 4) return void f.plate(cream, f.m, 23, 0.25, f.length, 12)
    punched(o, f, 17.4, bow.low, 4, cream, { bay: 4.4, wide: 2.9, high: 1.5, sill: 0.95, open: j < 6, deep: 0.3, glass: 0x567686 }, 500 + j)
  })
  deck(o, b.p, bow.low, 0x8e9086, cream)
  const low: Skin = { glass: 0x55839c, slab: 0xe2ded1, rib: 0xe2ded1, bay: 5.4, panes: 3, slabHigh: 0.4, ribWide: 0.55, deep: 0.4 }
  each(o, bow.porch, (f, j) => curtain(o, f, bow.low, bow.porchTop, 1, low, 520 + j))
  deck(o, bow.porch, bow.porchTop, 0x788a5c, cream)
  each(o, bow.terrace, (f, j) => curtain(o, f, bow.low, bow.terraceTop, 5, low, 530 + j))
  deck(o, bow.terrace, bow.terraceTop, 0x788a5c, cream)
  g.box(0x3f9fb6, ...at3(-998, 955, bow.terraceTop + 0.12), 12, 0.2, 5, -0.306)
  const shaft = (p: typeof bow.tower, Y: number, floors: number, seed: number) => {
    each(o, p, (f, j) => {
      const w = f.length
      curtain(o, f, bow.low, Y, floors, { ...low, slab: 0xc8cbc6, slabHigh: 0.32, deep: 0.3, ribWide: w > 8 ? 0.6 : 0.3 }, seed + j * 9)
      if (w > 18) for (const t of w > 28 ? [0.24, 0.5, 0.76] : [0.3, 0.7]) balconies(o, f, w * t, 3.8, storeys(bow.low, Y, floors, 1), 1.5, 0xd9d6ca, 0x7b868a)
      f.plate(cream, 0.6, (bow.low + Y) / 2 + 0.7, 0.62, 1.2, Y - bow.low + 1.4)
    })
    deck(o, p, Y, 0xa4a59d, cream, 1.4)
  }
  shaft(bow.north, bow.northTop, 25, 550)
  shaft(bow.tower, bow.towerTop, 31, 600)
  each(o, bow.core, (f) => {
    f.plate(0xd6d1c3, f.m, (bow.towerTop + bow.coreTop) / 2, 0, f.length, bow.coreTop - bow.towerTop)
    for (let h = bow.towerTop + 1; h < bow.coreTop; h += 1) f.plate(0xaeb0aa, f.m, h, 0.06, f.length, 0.3)
  })
  g.cap(bow.core, bow.coreTop, 0x9a9b95)
  plantRoom(o, -1005, 966, -980, 982, bow.towerTop, 61)
}

function westAvenueFlats(o: Pass) {
  const { b } = o
  ground(o, 16.4, [5, 8, 16, 18, 20, 22, 24, 25, 27, 31], 0x8a6a53, { doors: { 11: [11] }, frame: 0x44423e, lift: 4.2 })
  if (o.displayOnly) return
  const tones = [0xa9684b, 0xd6c8aa, 0x8f9390, 0xc4a373]
  terraceHouse(o, b.p, 16.4, flats.low, 2, tones, 700)
  deck(o, b.p, flats.low, 0xb1aea2, 0xd6c8aa)
  terraceHouse(o, flats.west, flats.low, flats.westTop, 2, tones, 800)
  deck(o, flats.west, flats.westTop, 0xb1aea2, 0xd6c8aa)
  terraceHouse(o, flats.east, flats.low, flats.eastTop, 1, tones, 850)
  deck(o, flats.east, flats.eastTop, 0xb1aea2, 0xd6c8aa)
  plantRoom(o, -1030, 1000, -985, 1040, flats.westTop, 71)
  plantRoom(o, -918, 1022, -866, 1054, flats.low, 72)
}
function parkPlazaFlats(o: Pass) {
  const { b, g } = o
  ground(o, 12.6, [4, 5, 21, 23, 27, 31, 35, 36, 112, 113], 0x95664b, { doors: { 114: [2] }, frame: 0x3d4144, lift: 5 })
  if (o.displayOnly) return
  const tones = [0x9c5f44, 0xcdbb98, 0xb7b8ae]
  terraceHouse(o, b.p, 12.6, plaza.low, 4, tones, 900)
  const { bars, barsTop, court, terrace, terraceTop } = plaza,
    lip = 0xcdbb98
  deck(o, b.p, plaza.low, 0x9a958b, lip)
  terraceHouse(o, bars, plaza.low, barsTop, 2, tones, 950)
  deck(o, bars, barsTop, 0xb3b1a6, lip, 1, [court, terrace])
  // The court and the pool terrace have walls of their own, seen from within.
  terraceHouse(o, [...court].reverse(), plaza.low, barsTop, 2, tones, 990)
  terraceHouse(o, [...terrace].reverse(), terraceTop, barsTop, 1, tones, 1010)
  g.cap(court, plaza.low + 0.05, 0x8a7a64)
  g.cap(terrace, terraceTop, 0x9c8a76)
  g.cap([[-1461.2, 764.7], [-1454.7, 766], [-1456.7, 771.3], [-1462.8, 769.3]], terraceTop + 0.08, 0x43919f)
  if (o.near)
    for (const [x, z, h] of [[-1440, 733, 3.2], [-1445, 745, 2.6], [-1433, 742, 3], [-1438, 755, 2.4], [-1425, 747, 2.8], [-1430, 752, 2.2], [-1444, 751, 2]]) {
      g.cyl(0x5c4a3b, x, plaza.low + h * 0.4, z, 0.12, h * 0.8)
      g.oval(0x5b7b44, x, plaza.low + h, z, h * 0.55, h * 0.45, h * 0.55)
    }
}
function bowieParking(o: Pass) {
  const { b } = o,
    Y = deckLevels.low
  ground(o, 13.6, [0], 0xaaa18d, { doors: { 13: [11], 15: [6] }, frame: 0x44494b })
  if (o.displayOnly) return
  each(o, b.p, (f, j) => {
    if (f.length < 3) return void f.plate(0xc7beab, f.m, (13.6 + Y) / 2, 0.2, f.length, Y - 13.6)
    punched(o, f, 13.6, Y, 4, 0xc7beab, { bay: 6.4, wide: 5.4, high: 1.7, sill: 1.15, open: true, deep: 0.34 }, 1000 + j)
  })
  deck(o, b.p, Y - 0.2, 0x9b9a92, 0xc7beab, 1.1)
  each(o, deckLevels.core, (f, j) => punched(o, f, Y, deckLevels.coreTop, 1, 0xb9b09c, { bay: 4, wide: 1.2, high: 1.8, deep: 0.16 }, 1040 + j))
  o.g.cap(deckLevels.core, deckLevels.coreTop, 0x8f9089)
}

const drawings: Record<string, (o: Pass) => void> = {
  [plant]: powerPlant,
  [library]: centralLibrary,
  [grocer]: marketHall,
  [cooling]: coolingPlant,
  [parkTower]: lensTower,
  [bowie]: bowieTower,
  [westAvenue]: westAvenueFlats,
  [parkPlaza]: parkPlazaFlats,
  [bowieGarage]: bowieParking,
}
export function seaholmWest(b: Building, g: Batch, ground: Ground, near: boolean, probe = 0.5, light?: Batch) {
  const start = g.uv.length
  drawings[b.id]({ b, g, ground, near, light })
  probeWindows(g, start, probe)
}
export function seaholmWestDisplays(b: Building, g: Batch, ground: Ground) {
  drawings[b.id]({ b, g, ground, near: true, displayOnly: true })
}
