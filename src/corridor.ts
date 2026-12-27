import {sweattFoot} from './skywalkPlan'
import {justiceBase} from './justiceBase'
import {justicePlaza} from './justicePlaza'
import {countyGarage} from './garagePlan'
import {parkingGarage} from './parkingGarage'
import { mercantile, westDisplays } from './mercantile'
import { artsBlock, sampson } from './avenuePlan'
import { terraceHotel } from './terraceHotel'
import { sweatt } from './sweatt'
import { wall, type Face } from './frontage'
export { wall } from './frontage'
export { congressLots } from './theatrePlan'
import { groundLots, takeoutWalls } from './theatrePlan'
import { terrace, theatreDetails, theatreRoof } from './theatres'
import { restaurant, paintedWall, parking } from './pizzeria'
import { countyPoint, countySkyline, plinth } from './county'
import { inLane } from './clearance'
import { display } from './shopGlass'
import { Batch, type V } from './mesh'
import type { Building, Point, World } from './world'
import { windowBand } from './windowGrid'
import { roofTone } from './roofTones'
import { tint } from './uptownKit'

type Grade = (x: number, z: number) => number
const stone = 0xe3ceb1,
  cream = 0xffe7b9,
  bronze = 0x58382a,
  brass = 0xcf9246,
  iron = 0x232127,
  glass = 0x24333b

export function hasCorridor(id: string) {
  return (
    id === countyGarage ||
    id === artsBlock ||
    id === sampson ||
    id === '651841' ||
    id === '484073' ||
    id === '507047' ||
    id === '677681' ||
    id === '714471' ||
    id === '732528'
  )
}
export function countyLots(p: Point[]) {
  return [
    [...p.slice(47), ...p.slice(0, 16)],
    [...p.slice(15, 19), ...p.slice(41, 48)],
    p.slice(18, 42),
  ]
}

function shell(
  g: Batch,
  p: Point[],
  base: number,
  h: number,
  c: number,
  grade: Grade,
  floors = 0,
  pitch = 3.3,
  ratio = 0.62,
  openings: Point[][] = [],
  upper = false,
  roof = 0x716b65
) {
  g.cap(p, base + h, roof, openings)
  for (let i = 0; i < p.length; i++) {
    const a = p[i],
      b = p[(i + 1) % p.length],
      f = wall(g, a, b, base)
    const lo = upper ? -0.03 : Math.min(-1, grade(...a) - base - 1, grade(...b) - base - 1)
    f.plate(c, f.m, (h + lo) / 2, 0, f.length, h - lo)
    // World-scaled courses have their own UV range in windowPaint.
    const brick = c === 0xa85e45 || c === 0xa72b21 || c === 0xc69872
    const u = brick ? 1000 : 3000,
      courseWidth = f.length / (brick ? 0.237 : 1.47),
      courseRows = (h - lo) / (brick ? 0.086 : 0.63)
    g.uv.splice(-8, 8, u, -courseRows, u + courseWidth, -courseRows, u + courseWidth, 0, u, 0)
    if (f.length < 2) continue
    f.box(0xb6aa99, f.m, h - 0.12, 0.06, f.length, 0.24, 0.24)
    if (!floors || f.length < pitch || (p.length === 19 && i >= 4 && i <= 12 && base === 32.47))
      continue
    const n = Math.max(1, Math.round(f.length / pitch)),
      w = f.length / n,
      r = (h - 1) / floors
    for (let k = 0; k < floors; k++) {
      const y = r * (k + 0.54)
      // On the south annex the grade rises across the facade. Keep the
      // heads level with the other windows and lift just the lower sill.
      const rise = p.length === 19 && i === 3 && base === 32.47 && k === 0 ? 1.16 : 0
      f.plate(k % 3 === 0 ? 0x344857 : 0x435867, f.m, y + rise * 0.5, 0.05, f.length, r * 0.69 - rise)
      windowBand(g, n, k, i * 127)
      f.plate(iron, f.m, y - r * 0.33 + rise, 0.09, f.length, 0.09)
    }
    for (let u = 0; u <= n; u++) {
      const width = w * (1 - ratio) * (u === 0 || u === n ? 0.5 : 1)
      f.box(
        c,
        u * w + (u === 0 ? width / 2 : u === n ? -width / 2 : 0),
        (h - 1) / 2,
        0.075,
        width,
        h - 1,
        0.18
      )
    }
  }
}
function glazing(
  f: Face,
  left: number,
  right: number,
  bottom: number,
  h: number,
  n: number,
  d: number
) {
  const w = (right - left) / n,
    m = (right + left) / 2
  f.plate(iron, m, bottom + h * 0.5, d, right - left, h)
  for (let i = 0; i < n; i++) {
    const t = left + (i + 0.5) * w
    f.plate(i % 3 === 0 ? 0x425861 : glass, t, bottom + h * 0.5, d + 0.04, w - 0.16, h - 0.22)
    windowBand(f.g, 1, 0, i + 43)
    f.plate(0x65757a, t, bottom + h * 0.84, d + 0.07, w - 0.17, h * 0.17)
    f.box(brass, t - w * 0.46, bottom + h / 2, d + 0.07, 0.046, h, 0.08)
    f.box(bronze, t, bottom + h * 0.71, d + 0.07, w, 0.055, 0.1)
    f.plate(brass, t, bottom + 0.4, d + 0.07, w - 0.18, 0.14)
  }
}
function theaters(p: Point[], g: Batch, light: Batch, grade: Grade, near: boolean, bh: number) {
  const lots = groundLots(p)
  const y = lots.map((a) => (grade(...a[0]) + grade(...a[1])) / 2)
  terraceHotel(lots[0], g, light, y[0], near)
  ;[9.65, 14.86, 30.22 - y[3], 30.34 - y[4]].forEach((h, index) => {
    const i = index + 1
    shell(
      g,
      lots[i],
      y[i],
      h,
      [0xe7ded0, 0xa85e45, 0xc9b69c, 0xc69872][index],
      grade,
      index < 2 ? 0 : 2,
      3.34,
      0.46
    )
  })
  for (const i of [1, 2]) theatreRoof(g, lots[i], y[i], i === 1)
  // The register maximum belongs to the rear plant. Half of the
  // podium is two stories tall, immediately beside the porch at 709.
  const hotel = wall(g, lots[4][0], lots[4][1], y[4])
  const local = (f: Face, a: number, b: number, d: number, e: number): Point[] =>
    [
      [a, d],
      [b, d],
      [b, e],
      [a, e],
    ].map(([t, r]) => {
      const [x, , z] = f.at(t, 0, -r)
      return [x, z]
    })
  const tower = local(hotel, 13.92, 29.76, 0.29, 47.68)
  shell(g, tower, 30.34, 71.87 - 30.34, 0xc69872, grade, 12, 2.81, 0.48, [], true)
  shell(
    g,
    local(hotel, 14.23, 25.75, 27.88, 42.6),
    71.87,
    77.08 - 71.87,
    0xc8a586,
    grade,
    0,
    3,
    0.5,
    [],
    true
  )
  shell(
    g,
    local(hotel, 16.23, 19.65, 36.85, 41.63),
    77.08,
    y[4] + bh - 77.08,
    0x897764,
    grade,
    0,
    3,
    0.5,
    [],
    true
  )
  const shop = wall(g, lots[3][0], lots[3][1], y[3])
  shell(
    g,
    local(shop, 0.26, shop.length - 0.26, 26.6, 47.1),
    30.22,
    0.86,
    0x8a684f,
    grade,
    0,
    3,
    0.5,
    [],
    true
  )
  shell(
    g,
    local(shop, 1.6, shop.length - 0.58, 3.03, 6.87),
    30.22,
    1.98,
    0x84755d,
    grade,
    0,
    3,
    0.5,
    [],
    true
  )
  if (!near) return
  const upper = wall(g, tower[0], tower[1], 71.87)
  for (const h of [-1.25, -0.7, -0.18])
    upper.box(stone, upper.m, h, 0.17, upper.length + 0.21, 0.22, 0.55)
  for (let i = 0; i < 22; i++)
    upper.box(cream, ((i + 0.5) * upper.length) / 22, -0.96, 0.254, 0.2, 0.32, 0.26)
  theatreDetails(lots, y, g, light)
  const awning=wall(g,lots[4][1],lots[4][2],0)
  awning.box(0x564437,awning.m,25.235,1.695,awning.length,.39,3.39)
  awning.box(0xc2a573,awning.m,25.37,3.413,awning.length,.074,.05)
  if(near)for(let i=0;i<16;i++){
    const t=(i+.5)*awning.length/16
    awning.box(0x463930,t,25.01,1.71,.105,.113,3.4)
    light.cyl(0xffe2ad,...awning.at(t+.5,25.03,2.31),.093,.06,0,0,6)
  }
  terrace(hotel, light)
  hotel.box(stone, hotel.m, 4.32, 0.16, hotel.length, 9.8, 0.67)
  glazing(hotel, 0.65, hotel.length - 0.65, -0.61, 4.8, 12, 0.58)
  glazing(hotel, 0.65, hotel.length - 0.65, 5.25, 3.32, 12, 0.57)
  hotel.box(iron, hotel.m, 4.64, 1.64, hotel.length, 0.32, 3.5)
  for (let i = 0; i < 7; i++)
    hotel.box(cream, 0.65 + (i * (hotel.length - 1.3)) / 6, 4.34, 0.63, 0.64, 9.7, 0.83)
  for (const h of [8.76, 9.19]) hotel.box(stone, hotel.m, h, 0.31, hotel.length, 0.42, 0.83)
}

function county(b: Building, g: Batch, lamps: Batch, grade: Grade, near: boolean) {
  const p = b.p, court=sweattFoot(p)

  // The City maximum spans the high roof in the west and the low grade
  // at its foot. Do not add it to the grade at the center of the block.
  // Recessed strip between the low wings, measured in the same grid.
  const inset = [
    [-44.58, -14.1],
    [-40.38, -14.1],
    [-40.38, 2.52],
    [-18.13, 2.52],
    [-18.13, 11.86],
    [-44.58, 11.86],
  ].map(([u, v]) => countyPoint(u, v))
  justiceBase(g,lamps,p,grade,near,[inset])
  g.cap(inset, 35.31, 0x756e62)
  for (let j = 0; j < inset.length; j++) {
    const f = wall(g, inset[j], inset[(j + 1) % inset.length], 35.31)
    f.plate(0xa89a87, f.m, (plinth - 35.31) / 2, 0, f.length, plinth - 35.31)
    if (near) f.box(0xbdb6a7, f.m, plinth - 35.31 - 0.12, 0, f.length, 0.235, 0.18)
  }
  justicePlaza(g,lamps,grade,near)
  const join = countyPoint(45.1, -12.864)
  shell(g, [...court.slice(0, 3), join], 32.47, 42.25 - 32.47, 0xcabda6, grade, 2)
  shell(g, [...court.slice(2), join], 32.47, 46.86 - 32.47, 0xd5c6ab, grade, 3, 3.14, 0.54)
  countySkyline(g, near)
  sweatt(g, p, near, lamps)
}

function pizza(b: Building, g: Batch, light: Batch, grade: Grade, near: boolean) {
  const main = b.id === '484073',
    p = main ? b.p : takeoutWalls(b.p)
  const roof = main ? 34.46 : 36.34
  const base = grade(...p[0])
  shell(g, p, base, roof - base, main ? 0xa72b21 : 0xe6d6b8, grade)
  if (!near) return
  for (const i of main ? [5] : [2, 3, 5]) {
    const a = p[i],
      e = p[(i + 1) % p.length],
      datum = (grade(...a) + grade(...e)) / 2
    const f = wall(g, a, e, datum)
    f.box(0x761d1b, f.m, roof - datum - 0.081, 0.08, f.length, 0.27, 0.33)
    if (i === 3) paintedWall(f, light)
    else restaurant(f, light, grade, main, i === 5 && !main)
  }
  if (main) paintedWall(wall(g, p[0], p[1], grade(...p[0])), light)
}

export function corridor(b: Building, g: Batch, light: Batch, y: number, grade: Grade, near: boolean) {
  if (!hasCorridor(b.id)) return false
  if (b.id === countyGarage) parkingGarage(g,light,grade,near)
  else if (b.id === '714471' || b.id === '732528') halls(b, g, grade, near)
  else if (b.id === artsBlock || b.id === sampson) mercantile(b, g, light, near, grade)
  else if (b.id === '651841') theaters(b.p, g, light, grade, near, b.h)
  else if (b.id === '677681') county(b, g, light, grade, near)
  else pizza(b, g, light, grade, near)
  return true
}

// Place 2-layer window interiors in the existing street detail draw.
// The pavement is subdivided to conform to the same grade as pedestrians.
export function corridorDetail(b: Building, g: Batch, grade: Grade, world?: World) {
  if(b.id===countyGarage)return
  const p = b.id === '507047' ? takeoutWalls(b.p) : b.p
  function pave(f: Face, width: number, depth: number, lit: boolean) {
    const pos = (x: number, d: number): V => {
      const [a, , z] = f.at(x, 0, d)
      return [a, grade(a, z) + (lit ? 0.027 : 0.094), z]
    }
    const n = Math.ceil(width / 2.5),
      step = width / n
    for (let j = 0; j < n; j++) {
      const x = f.m - width * 0.5 + j * step
      for (let i = 0; i < depth; i += 1.8) {
        const end = Math.min(i + 1.8, depth)
        const corners: [V, V, V, V] = [pos(x, end), pos(x + step, end), pos(x + step, i), pos(x, i)]
        if (world && corners.some(([x, , z]) => inLane(world, x, z))) continue
        g.quad(...corners, j % 2 ? 0xbcb19f : 0xb5a997)
        if (lit && i === 0) display(g, 9, step, j)
      }
    }
  }
  function room(f: Face, l: number, r: number, y: number, h: number, d: number, kind: number) {
    const w = r - l,
      n = Math.ceil(w / 5)
    for (let i = 0; i < n; i++) {
      const t = l + ((i + 0.5) * w) / n
      f.plate(glass, t, y + h * 0.5, d, w / n - 0.12, h)
      display(g, kind, w / n, i + 19)
    }
  }
  if (b.id === artsBlock) return westDisplays(b, g, grade)
  if (b.id === '714471' || b.id === '732528' || b.id === sampson) return
  if (b.id === '651841') {
    const lots = groundLots(p)
    for (let i = 0; i < 5; i++) {
      const a = lots[i][0],
        b = lots[i][1]
      const f = wall(g, a, b, (grade(...a) + grade(...b)) / 2)
      if (i === 0) room(f, 0.53, f.length - 0.6, 0.12, 3.13, 0.24, 1)
      if (i === 1) room(f, 2.5, 8.3, 0.54, 1.89, 0.28, 3)
      if (i === 4) {
        const pitch = (f.length - 1.3) / 6
        for (let j = 0; j < 6; j++)
          room(f, 1 + j * pitch, 0.27 + (j + 1) * pitch, 0.31, 2.96, 0.645, [0, 1, 3, 0, 5, 4][j])
      }
      pave(f, f.length, i === 0 ? 4.1 : i === 3 ? 5.1 : 6.9, true)
    }
  } else if (b.id === '677681') {
    pave(wall(g, countyPoint(103.26, 13.46), countyPoint(103.26, -3.13), 0), 16.6, 6, false)
  } else {
    for (const i of b.id === '484073' ? [5] : [2, 5]) {
      const a = p[i],
        e = p[(i + 1) % p.length],
        f = wall(g, a, e, (grade(...a) + grade(...e)) / 2)
      const dine = b.id === '484073',
        side = !dine && i === 5
      const n = side ? 9 : dine ? 7 : 6,
        l = side ? 0.42 : 3.33,
        w = (f.length - 0.42 - l) / n
      for (let j = 0; j < n; j++) {
        const x = l + (j + 0.5) * w
        f.plate(glass, x, 1.685, 0.237, w - 0.12, 1.49)
        display(g, dine ? 10 : side ? 12 : 11, w, j)
      }
      pave(f, f.length, side ? 1.8 : dine ? 8.1 : 14.4, true)
      if (dine) parking(g, grade, p[0], p[1])
    }
  }
}

// Two E-shaped City perimeters cover six separate halls and their connecting
// galleries. Party lines join opposite corners of the existing courts.
export function mallLots(p: Point[]) {
  return [
    [p[18], p[19], ...p.slice(0, 4)],
    [p[3], p[4], p[17], p[18]],
    [...p.slice(4, 8), ...p.slice(14, 18)],
    [p[7], p[8], p[13], p[14]],
    p.slice(8, 14),
  ]
}
function halls(b: Building, g: Batch, grade: Grade, near: boolean) {
  const east = b.id === '714471',
    p = b.p
  const lots = mallLots(p),
    clay = roofTone(b.id) ?? 0x8d5c4c
  const ends = east ? [1, 5, 9] : [19, 15, 11]
  const corners = [
    [1, 0, 2],
    [5, 16, 6],
    [9, 12, 10],
  ]
  const bases = ends.map((i) => (grade(...p[i]) + grade(...p[(i + 1) % 20])) / 2)
  for (let j = 0; j < 3; j++) {
    const base = bases[j],
      floors = j === 0 || (!east && j === 1) ? 4 : 3
    // Ridge including cap. Calhoun lacks a numeric OSM height, so use Parlin as a proxy.
    const peak = !east && j === 2 ? 16 : 20
    const height = peak - 4.04
    const end = ends[j],
      f = wall(g, p[end], p[(end + 1) % 20], base)
    shell(g, lots[j * 2], base, height, [0xd6ae7c, 0xd5b586, 0xdcb583][j], grade, floors, 3.16, 0.39)
    // Clay over the galleries of the east group, sheet metal over those of the west.
    if (j < 2)
      shell(g, lots[j * 2 + 1], base, 11.87, 0xc99e73, grade, 3, 2.85, 0.54, [], false, east ? tint(clay, 0.94) : 0x8a8a8d)
    const [nw, ne, sw] = corners[j].map((k) => p[k])
    const along = wall(g, nw, ne, base)
    const depth = Math.hypot(sw[0] - nw[0], sw[1] - nw[1])
    const { at, box, length: L } = along
    const eave = height + 0.205,
      top = eave + 3.69
    const a = at(-0.65, eave, -0.65),
      c = at(L + 0.65, eave, -0.65),
      d = at(L + 0.65, eave, depth + 0.65),
      e = at(-0.65, eave, depth + 0.65)
    const left = at(7.42, top, depth * 0.5),
      right = at(L - 7.42, top, depth * 0.5)
    // Courses of tile from the eave up, 24.5 cm wide and 16.4 cm high.
    const slope = (q: [V, V, V, V], long: number, inner: number, k: number) => {
      g.quad(...q, tint(clay, k))
      const n = 7100,
        [w, i, h] = [long / 0.245, inner / 0.245, Math.hypot(top - eave, depth / 2) / 0.164]
      g.uv.splice(-8, 8, n, 0, n + w, 0, n + w - i, h, n + i, h)
    }
    slope([a, c, right, left], L, 7.42, 0.97)
    slope([d, e, left, right], L, 7.42, 1.08)
    slope([c, d, right, right], depth, depth / 2, 0.92)
    slope([e, a, left, left], depth, depth / 2, 1.02)
    box(tint(clay, 1.12), L / 2, top, depth / 2, L - 14.75, 0.29, 0.38)
    box(0x774a33, L / 2, height + 0.05, depth / 2, L + 1.12, 0.43, depth + 1.12)
    box(stone, L / 2, height - 0.36, depth / 2, L + 0.82, 0.43, depth + 0.82)
    if (!near) continue
    for (let k = 1; k < 13; k++) {
      const u = k / 13
      for (const s of [-1, 1]) {
        const z = depth * 0.5 + s * (depth * 0.5 + 0.65) * (1 - u)
        box(
          tint(clay, k % 3 ? 0.94 : 1.1),
          L * 0.5,
          eave + (top - eave) * u,
          z,
          L + 1.34 - 16.15 * u,
          0.07,
          0.14
        )
      }
    }
    for (const h of [0.36, 4.51, height - 1.26]) f.box(stone, f.m, h, 0.18, f.length, 0.29, 0.56)
    for (const s of [-1, 1]) {
      const t = f.m + s * (f.m - 0.62)
      f.box(stone, t, height / 2, 0.24, 1.06, height, 0.54)
      f.box(cream, t, height - 0.91, 0.36, 1.52, 0.55, 0.81)
      for (let k = 0; k < floors * 7; k++) f.plate(0xb99c72, t, 0.31 + k * 0.62, 0.53, 1.03, 0.035)
    }
    f.box(stone, f.m, 2.8, 0.43, 5.73, 6.04, 0.66)
    glazing(f, f.m - 1.79, f.m + 1.79, -0.38, 4.3, 3, 0.79)
    for (let k = 0; k < 16; k++) {
      const arc = (i: number, r: number) =>
        f.at(f.m + Math.cos((i * Math.PI) / 16) * r, 3.62 + Math.sin((i * Math.PI) / 16) * r, 0.91)
      g.quad(arc(k, 1.62), arc(k + 1, 1.62), arc(k + 1, 2.18), arc(k, 2.18), k % 2 ? cream : stone)
      g.quad(arc(k, 1.62), arc(k + 1, 1.62), f.at(f.m, 3.62, 0.91), f.at(f.m, 3.62, 0.91), glass)
    }
    for (const s of [-1, 1]) f.box(cream, f.m + s * 1.93, 1.79, 0.83, 0.42, 3.79, 0.45)
    for (let k = 0; k < 4; k++)
      f.box(0xd0b693, f.m, -0.34 + 0.11 * k, 1.31 - 0.14 * k, 5.52, 0.59, 2.66 - 0.28 * k)
  }
}
