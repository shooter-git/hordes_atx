import { avenue } from './avenuePlan'
import {
  gallery,
  patioWest,
  patioEast,
  smokehouse,
  coping,
  smokeHood,
  galleryId,
  hotel,
  hotelId,
  smokehouseId,
  poolDeckY,
  upperHotel,
  hotelColumns,
  arrival,
  facadePosts,
  gardenBoxes,
  westEdge,
  isSecondEast,
  type SecondPlate,
} from './secondEastPlan'
import { wall, type Face } from './frontage'
import type { Batch, V } from './mesh'
import { display } from './shopGlass'
import { probeWindows, windowBand } from './windowGrid'
import type { Building } from './world'
type Ground = (x: number, z: number) => number
const stone = 0xdbd1bd,
  limestone = 0xe4d5b7,
  cream = 0xf7eace,
  grille = 0x332827,
  dark = 0x172330,
  glass = 0x284765,
  zinc = 0x586069,
  frame = 0x443932,
  bronze = 0x695042,
  copper = 0xa8624e,
  wood = 0x9e653c,
  sand = 0x967964,
  silver = 0xa7b5b5,
  white = 0xfef7e9,
  warm = 0xffdeb5
function side(g: Batch, q: SecondPlate, i: number) {
  const p = q[0]
  return wall(g, p[i], p[(i + 1) % p.length], 0)
}
function face(g: Batch, u: number, v: number, U: number, V: number) {
  return wall(g, avenue(u, v), avenue(U, V), 0)
}
function masonry(f: Face, c: number, y: number, Y: number, d = 0, brick = false) {
  f.plate(c, f.m, (y + Y) / 2, d, f.length, Y - y)
  const u = brick ? 1000 : 3000,
    U = u + f.length / (brick ? 0.245 : 1.32),
    pitch = brick ? 0.089 : 0.643
  f.g.uv.splice(-8, 8, u, y / pitch, U, y / pitch, U, Y / pitch, u, Y / pitch)
}
function shell(g: Batch, p: SecondPlate, c: number, roof: number, brick = false) {
  for (let i = 0; i < p[0].length; i++) masonry(side(g, p, i), c, p[1] ?? 11.65, p[2], 0, brick)
  g.cap(p[0], p[2], roof)
}
function pane(
  f: Face,
  c: number,
  t: number,
  y: number,
  d: number,
  w: number,
  h: number,
  count: number,
  phase: number
) {
  f.plate(c, t, y, d, w, h)
  windowBand(f.g, count, Math.floor(y / 3.98), phase)
}
function pier(f: Face, c: number, t: number, lo: number, hi: number, d: number, w: number, back = 0) {
  f.plate(c, t, (lo + hi) / 2, d, w, hi - lo)
  if (c === limestone) {
    const u = 3000.11,
      U = u + w / 1.3,
      y = lo / 0.644,
      Y = hi / 0.644
    f.g.uv.splice(-8, 8, u, y, U, y, U, Y, u, Y)
  }
  for (const s of [-1, 1]) {
    const x = t + (s * w) / 2
    f.g.quad(f.at(x, lo, back), f.at(x, lo, d), f.at(x, hi, d), f.at(x, hi, back), c)
  }
}
function triangle(g: Batch, a: V, b: V, c: V, color: number) {
  const i = g.pos.length / 3
  g.vertex(...a, color)
  g.vertex(...b, color)
  g.vertex(...c, color)
  g.idx.push(i, i + 1, i + 2)
}

function sill(f: Face, t: number, ground: Ground) {
  const [x, , z] = f.at(t, 0, 0.19)
  return ground(x, z) + 0.11
}

function slab(f: Face, c: number, h: number, d: number, a: number, b: number, w: number) {
  f.g.quad(f.at(a, h, d), f.at(b, h, d), f.at(b, h, d + w), f.at(a, h, d + w), c)
}
function slot(f: Face, x: number, y: number, w: number, h: number, near: boolean, d = 0.126) {
  f.plate(grille, x, y, d, w, h)
  if (near) {
    const n = Math.ceil(h / 0.185)
    for (let j = 0; j < n; j++)
      f.plate(0x64554a, x, y - 0.5 * h + ((j + 0.5) * h) / n, d + 0.044, w, 0.055)
  }
}
function skin(f: Face, c: number, lo: number, hi: number, count: number, phase: number, offset = 0.085) {
  pane(f, c, f.m, (lo + hi) / 2, offset, f.length - 0.033, hi - lo, count, phase)
}
// Copper strips and recessed blue glass span the tall pair of elevations.
// End glazing wraps the corners. Metal fins continue past the room floors.
function tower(g: Batch, near: boolean, lights?: Batch) {
  const { high, low, crown, spine, blade } = upperHotel
  shell(g, high, 0x315071, zinc)
  shell(g, low, 0x365678, zinc)
  shell(g, crown, 0x212d3c, zinc)
  shell(g, spine, 0x686966, 0x9b978b)
  shell(g, blade, 0x844738, copper)
  for (const [id, p] of [high, low].entries()) {
    const start = id ? 45.92 : 42.87
    const count = id ? 16 : 30,
      step = 2.818
    for (let i = 0; i < p[0].length; i++) {
      const f = side(g, p, i)
      if (id && i === 2) continue
      const n = Math.max(2, Math.round(f.length / 1.88))
      for (let k = 0; k < count; k++) {
        const y = start + k * step
        pane(
          f,
          i % 2 ? 0x2e4c6a : 0x355168,
          f.m,
          y + step * 0.52,
          0.097,
          f.length - 0.06,
          step * 0.776,
          n,
          165 + id * 370 + i * 63
        )
        if (near) f.plate(0x6a8193, f.m, y + 0.276, 0.155, f.length, 0.076)
      }
      if (near || !id)
        for (let j = 1; j < n; j++) {
          f.plate(0x405271, (j * f.length) / n, (start + p[2]) / 2, 0.17, 0.078, p[2] - start)
        }
      if (id) {
        f.box(0x9b6051, f.m, 92.471, -0.039, f.length, 1.568, 0.417)
        if (i === 0 || i === 5) {
          for (let k = 0; k < 5; k++)
            pier(f, copper, ((k + 0.22) * f.length) / 5, start, 93.39, 0.328, 0.64)
        }
      }
    }
  }
  // A narrow copper panel and a taller return rise beyond the short wing.
  const a = side(g, high, 0)
  const north = 1133.33 - 1129.81,
    span = 1203.89 - 1133.33
  for (const i of [0, 2]) {
    const f = side(g, high, i)
    const edge = i === 0 ? north : 1211.94 - 1203.89
    const c = i === 0 ? side(g, crown, i) : face(g, 84.22, 1203.89, 84.22, 1133.33)
    const n = 18
    for (let k = 0; k < n; k++) {
      const t = edge + ((k + 0.5) * span) / n
      if (i === 2) continue
      for (let j = 0; j < 3; j++) {
        const h = 128.92 + j * 3.106
        f.plate(j === 2 ? 0x162332 : grille, t, h, 0.152, span / n - 0.799, 2.269)
        if (near && j !== 2) f.plate(0x61433b, t, h - 0.884, 0.194, span / n - 0.88, 0.196)
      }
    }
    for (let j = 0; j <= n; j++) {
      const t = edge + (j * span) / n,
        w = j === 0 || j === n ? 0.971 : 0.815
      const color = [0x9e5949, 0xb56f5d, 0xa05c50][j % 3]
      if (near) {
        pier(f, color, t, poolDeckY, i === 2 && j > 13 ? 127.94 : 137.85, 0.414, w)
        f.plate(0xd39478, t - w * 0.44, 84.21, 0.43, 0.043, 86.94)
      } else {
        const top = i === 2 && j > 13 ? 127.94 : 137.85
        f.plate(color, t, (poolDeckY + top) / 2, 0.414, w, top - poolDeckY)
      }
    }
    const lip = i === 0 ? span : (span * 13) / 18
    for (let h = 127.41; h < 137; h += 3.106) f.plate(copper, edge + lip * 0.5, h, 0.282, lip, 0.651)
    c.box(copper, lip * 0.5, 137.61, 0.124, lip + 0.8, 0.379, 0.592)
    for (const end of [0, lip]) {
      const p = c.at(end, 137.92, 0.337)
      if (lights) lights.box(0xff5b46, ...p, 0.15, 0.214, 0.15)
    }
  }
  pier(a, 0x81483e, north + 6.07, 92.34, 137.8, 0.824, 7.04)
  a.plate(copper, north + 3.051, 115.06, 0.867, 0.455, 45.42)
  // Closely spaced transverse steel fins bridge the open east screen.
  for (let i = 0; i <= (near ? 23 : 11); i++) {
    const v = 1151.49 + (52.29 * i) / (near ? 23 : 11)
    const f = face(g, 78.66, v, 84.38, v)
    f.box(zinc, f.m, 137.599, 0, f.length, 0.268, 0.241)
    if (near) f.box(0x5d605d, f.m, 132.497, 0, f.length, 0.231, 0.238)
  }
  for (const i of [1, 3]) {
    const f = side(g, crown, i)
    skin(f, 0x274660, 127.4, 137.72, 11, 811 + i * 27)
    if (near)
      for (let j = 0; j < 10; j++) f.plate(0x4c6277, f.m, 128.6 + j * 0.885, 0.196, f.length, 0.066)
  }
}

// Deck paving and roof fixtures are confined to the elevated terrace.
function terrace(g: Batch, near: boolean, lights?: Batch) {
  const { westHall, eastHall, lift, stub, link } = upperHotel
  for (const p of [westHall, eastHall, lift, stub, link]) {
    shell(g, p, 0xb0a18d, 0x999791)
    for (let i = 0; i < 4; i++) {
      const f = side(g, p, i)
      f.plate(bronze, f.m, p[2] - 0.563, 0.068, f.length, 1.023)
      if (p === westHall || p === eastHall)
        skin(f, glass, 41.08, 45.04, Math.round(f.length / 2.35), 401 + i * 92)
    }
  }
  const deck = poolDeckY
  const south = face(g, -19.25, 1211.94, 61.25, 1211.94)
  const west = face(g, -19.25, 1146.5, -19.25, 1211.94)
  for (const f of [south, west]) {
    f.plate(glass, f.m, 41.238, 0.059, f.length, 1.128)
    f.plate(zinc, f.m, 41.819, 0.127, f.length, 0.093)
    const n = Math.ceil(f.length / (near ? 1.92 : 5.6))
    for (let j = 0; j <= n; j++) f.plate(zinc, (j * f.length) / n, 41.232, 0.129, 0.089, 1.129)
  }
  // Long canopy with projecting open crossmembers above the outer edge.
  for (const d of [-3.1, 3.86]) south.box(zinc, south.m, 42.005, d, south.length, 0.188, 0.198)
  const count = near ? 22 : 14
  for (let i = 0; i <= count; i++) {
    const x = (south.length * i) / count
    south.box(zinc, x, 42.135, 0.546, 0.153, 0.222, 8.03)
    if (i % 2 === 0) south.box(zinc, x, 41.343, -0.197, 0.177, 1.577, 0.221)
  }
  const pool = face(g, 11.62, 1209.92, 42.83, 1209.92)
  slab(pool, cream, deck + 0.032, -4.78, -0.33, pool.length + 0.33, 5.137)
  slab(pool, 0x459da6, deck + 0.046, -4.412, 0, pool.length, 4.412)
  if (!near) return
  for (let i = 0; i < 37; i++) {
    const t = ((i + 0.5) * pool.length) / 37
    slab(pool, 0x67b5b6, deck + 0.061, -4.41, t - 0.025, t + 0.025, 4.405)
  }
  for (let i = 0; i < 12; i++) {
    const t = 1.25 + i * 2.535
    pool.box(white, t, deck + 0.313, -6.039, 0.749, 0.173, 1.923)
    pool.box(cream, t, deck + 0.566, -6.658, 0.729, 0.652, 0.113, 0.545)
    pool.plate(0xffdfa6, t, deck + 0.133, -5.056, 0.699, 0.086, lights)
  }
  for (const f of [south, west]) {
    const n = f === south ? 5 : 9
    for (let i = 0; i < n; i++) {
      const t = f === south ? 63.61 + i * 3.744 : 4.23 + i * 6.15
      f.box(bronze, t, deck + 0.342, -1.946, 2.655, 0.689, 1.092)
      for (const s of [-1, 1])
        g.oval(
          s > 0 ? 0x47653d : 0x6d8243,
          ...f.at(t + s * 0.623, deck + 0.861, -1.946),
          1.634,
          0.881,
          1.11,
          0,
          0,
          0,
          true
        )
    }
  }
}

// The city ring captures an overhang. Keep its underside high and
// model the darker paving as part of the street, outside this batch.
function porte(g: Batch, ground: Ground, near: boolean, lights?: Batch) {
  const { lobby, canopy, edge } = hotel
  const { west, east, lobby: v, soffit } = arrival
  const f = face(g, west, v, east, v)
  const lit = lights ?? g
  for (const p of [lobby, edge, canopy]) g.cap(p[0], p[1]!, wood)
  for (const [k, x] of facadePosts.entries()) {
    const col = hotelColumns[k]
    shell(g, col, 0xcab396, stone)
    const t = x - west
    const y = sill(f, t, ground)
    if (k === facadePosts.length - 1) continue
    const w = facadePosts[k + 1] - x
    const h = soffit - y
    pane(f, 0x2b3230, t + w / 2, y + h / 2, 0.094, w - 1.143, h, 4, 1334 + 5 * k)
    for (let j = 1; j < 4; j++)
      f.plate(frame, t + 0.585 + (j * (w - 1.17)) / 4, y + h / 2, 0.193, 0.076, h)
    f.plate(frame, t + w / 2, y + h * 0.643, 0.185, w - 1.17, 0.122)
    if (near) {
      for (const s of [-1, 1]) {
        f.box(silver, t + w / 2 + s * 0.119, y + 1.52, 0.267, 0.079, 1.691, 0.163)
        f.plate(bronze, t + w / 2 + s * 1.414, y + 1.484, 0.239, 0.108, 2.94)
      }
      f.plate(bronze, t + w / 2, y + 2.941, 0.241, 2.841, 0.13)
    }
    const p = t + w * 0.5
    f.box(dark, p, soffit - 0.259, 1.07, 0.123, 0.583, 0.127)
    f.box(frame, p, soffit - 1.126, 1.07, 0.355, 1.241, 0.355)
    f.plate(warm, p, soffit - 1.164, 1.283, 0.232, 1.087, lights)
    if (near)
      for (let j = 0; j < 8; j++) f.plate(frame, p, soffit - 0.67 - 0.137 * j, 1.313, 0.254, 0.043)
  }
  // Honey colored plank ceiling, recessed fixtures and stone toe lights.
  if (near) {
    for (let i = 0; i < 32; i++) {
      slab(
        f,
        [0x9e683f, 0x815535, 0xc18954, 0x906540][(i * 7 + (i % 5)) % 4],
        soffit - 0.021,
        0.012 + i * 0.24,
        0,
        f.length,
        0.228
      )
    }
  }
  for (const d of [2.27, 5.78])
    for (let i = 0; i < 17; i++) {
      const t = 1.752 + i * 3.726
      const pt = (x: number, z: number) => f.at(t + x, soffit - 0.052, d + z)
      lit.quad(pt(-0.137, -0.126), pt(0.137, -0.126), pt(0.137, 0.126), pt(-0.137, 0.126), warm)
    }
  for (const x of facadePosts) {
    const t = x - west,
      y = sill(f, t, ground)
    f.plate(0x766457, t, y + 0.079, 1.827, 1.176, 0.178)
    f.plate(warm, t, y + 0.059, 1.861, 0.782, 0.087, lights)
  }
  // Projecting end returns are distinct from the long glass wall.
  for (const i of [0, 2]) {
    const end = side(g, canopy, i)
    end.box(zinc, end.m, 22.713, 0.313, end.length + 0.151, 0.276, 0.914)
    end.plate(silver, end.m, 22.756, 0.781, end.length + 0.152, 0.093)
    if (near)
      for (let j = 0; j < 6; j++)
        end.plate(dark, end.m, 21.903 + 0.112 * j, 0.092, end.length - 0.17, 0.062)
  }
  const front = side(g, canopy, 1)
  front.plate(zinc, front.m, 22.283, 0.084, front.length, 0.961)
  front.plate(copper, front.m, 22.635, 0.127, front.length, 0.154)
  for (let i = 0; i <= 12; i++) {
    const t = ((i + 0.5) * front.length) / 13
    front.box(zinc, t, 21.764, -2.523, 0.189, 0.242, 5.03)
    front.plate(cream, t, 21.762, 0.048, 0.139, 0.127, lights)
  }
}
function corniceLouvre(f: Face, near: boolean) {
  for (const [lo, h] of [
    [24.714, 0.317],
    [30.062, 0.238],
    [35.432, 0.147],
  ]) {
    f.plate(0xb9af9b, f.m, lo, 0.133, f.length, h)
    if (near) f.plate(0xffead0, f.m, lo + h * 0.5, 0.146, f.length, 0.064)
  }
}
function podium(g: Batch, ground: Ground, near: boolean, lights?: Batch) {
  for (const p of Object.values(hotel)) shell(g, p, p === hotel.canopy ? zinc : stone, 0xb2a493)
  porte(g, ground, near, lights)
  const west = face(g, westEdge, 1146.5, westEdge, 1211.94)
  const south = face(g, westEdge, 1211.94, 84.22, 1211.94)
  for (const f of [west, south]) {
    corniceLouvre(f, near)
    const a = f === west ? 17.58 : 0,
      b = f === west ? f.length : f.length - 21.71
    const n = Math.floor((b - a) / 15.18)
    for (let j = 0; j < n; j++) {
      const w = (b - a) / n,
        t = a + w * (j + 0.5)
      const h = 3.87 - (j % 2) * 0.606
      pane(f, glass, t, 28.027, 0.175, w - 0.127, h, 9, 901 + 9 * j)
      f.plate(0x9f978b, t, 27.893 - h / 2, 0.241, w, 0.216)
      if (near) for (let k = 1; k < 9; k++) f.plate(zinc, t + w * (k / 9 - 0.5), 28.027, 0.251, 0.061, h)
    }
    slot(f, f === west ? f.length - 5.27 : 5.27, 33.596, 10.54, 3.14, near)
    const topWidth = f === west ? 44.3 : 18.85
    pane(
      f,
      0x243f5a,
      f === west ? f.length - topWidth * 0.5 : topWidth * 0.5,
      38.55,
      0.113,
      topWidth,
      4.19,
      Math.round(topWidth / 1.633),
      564
    )
    if (near)
      for (let k = 0; k < topWidth; k += 3.223)
        f.plate(zinc, f === west ? f.length - k : k, 38.55, 0.218, 0.149, 4.21)
  }
  // The outer terrace lip continues past the upper glass face. The
  // canopy posts and the deeper paving below are separate geometry.
  south.box(zinc, 39.89, 41.564, 0.611, 79.791, 0.612, 1.462)
  south.plate(stone, 39.89, 41.403, 1.363, 79.782, 0.169)
  // The upper room windows wrap around the corner. Bronze battens
  // front the steel apron, with staggered ventilation slots above.
  const corner = side(g, hotel.corner, 1)
  skin(corner, glass, 18.251, 24.704, 10, 818, 0.201)
  slot(corner, corner.m, 18.657, corner.length - 0.107, 0.814, near, 0.254)
  for (let i = 1; i < 10; i++) {
    corner.plate(frame, (i * corner.length) / 10, 21.476, 0.295, 0.105, 6.475)
  }
  for (const f of [side(g, hotel.east, 1), side(g, hotel.floor, 3), side(g, hotel.north, 0)]) {
    // Rear curtain walls border the planted court and the hotel wing.
    const n = Math.ceil(f.length / 8)
    for (let j = 0; j < n; j++) {
      const w = f.length / n,
        t = (j + 0.5) * w
      pane(f, 0x354654, t, 27.899, 0.147, w - 0.257, 3.175, 4, 457 + j * 5)
      if (j % 3 !== 0) slot(f, t, 33.441, w - 0.249, 1.723, near, 0.157)
      pane(f, 0x37495a, t, 20.812, 0.188, w - 0.645, 4.86, 5, 553 + j * 5)
      if (near) {
        for (const s of [-1, 1]) f.plate(zinc, t + s * (w - 0.645) * 0.218, 20.826, 0.237, 0.106, 4.751)
        f.plate(frame, t, 18.192, 0.23, w - 0.189, 0.259)
        f.plate(frame, t, 23.388, 0.23, w - 0.189, 0.283)
        pier(f, stone, t - w * 0.477, 12.341, 24.73, 0.287, 0.369)
      }
    }
    f.plate(0xb0a593, f.m, 16.005, 0.058, f.length, 2.33)
    f.plate(0x736653, f.m, 17.225, 0.094, f.length, 0.085)
  }
  // Copper return and the separate light and dark bands on Congress.
  west.plate(copper, 3.72, 25.31, 0.199, 7.44, 21.83)
  west.plate(copper, 12.347, 34.727, 0.17, 10.42, 2.99)
  slot(west, 13.24, 31.864, 8.69, 2.486, near, 0.191)
  if (near)
    for (let k = 0; k < 26; k++) {
      const t = (k + 0.5) * 0.285
      west.plate([0x8e4e3b, 0xac6954, 0x95543d][k % 3], t, 25.313, 0.211, 0.251, 21.794)
    }
  const door = face(g, westEdge, 1157.26, westEdge, 1163.64)
  const y = sill(door, door.m, ground)
  door.plate(dark, door.m, y + 1.59, 0.037, door.length, 2.844)
  door.box(wood, door.m, y + 0.737, 0.287, door.length, 0.341, 0.632)
  door.box(zinc, door.m, 16.666, 0.79, door.length, 0.19, 1.951)
  door.plate(warm, door.m, 16.575, 1.781, door.length - 0.282, 0.067, lights)
  if (near) {
    for (let j = 0; j < 13; j++) door.plate(bronze, 0.251 + j * 0.485, y + 0.343, 0.419, 0.347, 0.62)
    for (const s of [-1, 1])
      pier(door, frame, door.m + s * (door.m - 0.079), y + 0.782, 16.652, 0.453, 0.136)
  }
  // Stair flights expressed as alternating opaque diagonals in a glass bay.
  const stair = face(g, westEdge, 1167.26, westEdge, 1175.91)
  skin(stair, 0x3b3932, 13.64, 24.759, 6, 1027)
  for (let k = 0; k < 4; k++) {
    const h = 13.893 + k * 2.593
    const a = k % 2 ? 6.11 : 1.078,
      b = k % 2 ? 1.078 : 6.11
    g.quad(
      stair.at(a, h, 0.148),
      stair.at(b, h + 2.593, 0.148),
      stair.at(b, h + 3.027, 0.148),
      stair.at(a, h + 0.434, 0.148),
      dark
    )
    stair.plate(0xffce91, k % 2 ? 0.729 : 7.188, h + 2.86, 0.179, 1.446, 0.128, lights)
  }
  for (let j = 1; j < 6; j++) stair.plate(zinc, (j * stair.length) / 6, 19.24, 0.213, 0.084, 10.95)
  // Repeated public glass and screening on the other street walls.
  for (const f of [face(g, 84.22, 1211.94, 84.22, 1129.81), face(g, 74.81, 1123.27, 35.7, 1123.27)]) {
    corniceLouvre(f, near)
    const n = Math.ceil(f.length / 13)
    for (let i = 0; i < n; i++) {
      const t = ((i + 0.5) * f.length) / n,
        w = f.length / n
      pane(f, glass, t, 28.118, 0.153, w - 0.35, 3.483, 7, 771 + 8 * i)
      if (i % 3) slot(f, t, 33.2, w - 0.631, 1.763, near, 0.27)
      if (near) pier(f, stone, t - w * 0.46, 12.71, 24.6, 0.274, 0.638)
      if (i % 2 === 0) f.plate(0xffdcab, t - w * 0.46, 17.039, 0.347, 0.283, 1.298, lights)
    }
  }
  const east = face(g, 84.22, 1211.94, 84.22, 1129.81)
  for (const v of [1154.05]) {
    const t = 1211.94 - v
    east.plate(dark, t, 16.032, 0.337, 7.92, 4.57)
    if (near) for (let j = 0; j < 20; j++) east.plate(zinc, t, 14.12 + 0.21 * j, 0.369, 7.85, 0.145)
    east.box(frame, t, 18.398, 0.401, 8.495, 0.327, 0.867)
  }
}

// The separate display pass uses the established district atlas.
type Front = { f: Face; n: number; head: number; kind: number; c: number; door?: number; lift?: number }
function shopfront(b: Building, g: Batch, ground: Ground, near: boolean, inside = false) {
  const edges: Front[] = []
  if (b.id === hotelId) {
    const x = westEdge
    edges.push(
      { f: face(g, x, 1157.28, x, 1163.62), n: 1, head: 16.429, kind: 1, c: zinc, lift: 0.895 },
      { f: face(g, x, 1175.93, x, 1209.18), n: 7, head: 17.073, kind: 2, c: bronze },
      { f: side(g, hotel.corner, 1), n: 3, head: 17.697, kind: 2, c: bronze },
      { f: face(g, 84.22, 1148.71, 84.22, 1130.22), n: 4, head: 17.39, kind: 6, c: stone },
      { f: face(g, 84.22, 1211.7, 84.22, 1190.58), n: 4, head: 17.659, kind: 6, c: stone },
      { f: face(g, 74.78, 1123.27, 35.89, 1123.27), n: 7, head: 17.749, kind: 6, c: stone }
    )
  } else if (b.id === galleryId) {
    edges.push(
      { f: side(g, gallery, 0), n: 1, head: 18.99, kind: 4, c: olive, door: 0 },
      { f: side(g, gallery, 1), n: 2, head: 18.689, kind: 4, c: olive },
      { f: face(g, -12.11, 1122.94, -16.328, 1122.94), n: 1, head: 17.989, kind: 4, c: olive }
    )
  } else if (b.id === smokehouseId) {
    edges.push({ f: side(g, smokehouse, 0), n: 4, head: 18.287, kind: 1, c: frame })
  }
  for (const [id, { f, n, head, kind, c, door, lift = 0 }] of edges.entries()) {
    const pitch = f.length / n
    const width = pitch - (c === stone ? 0.757 : 0.428)
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) * pitch,
        low = sill(f, t, ground) + lift,
        h = head - low,
        center = low + 0.5 * h
      if (inside) {
        f.plate(white, t, center, 0.105, width, h)
        display(g, kind, width, 23 + 7 * k + id * 5)
        continue
      }
      f.plate(grille, t, center, 0.054, width + 0.159, h + 0.179)
      f.plate(glass, t, center, 0.073, width, h)
      f.plate(frame, t, low, 0.235, width, 0.199)
      if (c === bronze) {
        pane(f, 0x30404b, t, 20.77, 0.183, width - 0.212, 5.881, 3, 619 + 4 * k)
        f.plate(0x695345, t, 20.227, 0.227, width - 0.111, 0.716)
        if (near) {
          for (const s of [-1, 1]) f.plate(dark, t + (s * width) / 6, 20.75, 0.24, 0.088, 6.42)
        }
      }
      if (!near || lift) continue
      for (const s of [-1, 1]) f.plate(c, t + s * 0.264 * width, center, 0.177, 0.065, h)
      f.plate(c, t, head - 0.708, 0.198, width, 0.11)
      f.plate(cream, t, head - 0.641, 0.215, width, 0.032)
      if (k === door) {
        f.plate(frame, t, low + 2.681, 0.197, width * 0.64, 0.165)
        for (const s of [-1, 1]) {
          f.box(zinc, t + s * 0.12, low + 1.19, 0.278, 0.068, 0.736, 0.127)
          f.plate(frame, t + s * 0.314 * width, low + 1.37, 0.207, 0.116, 2.7)
        }
      }
    }
    if (!inside && !lift)
      for (let j = 0; j <= n; j++) {
        const t = j * pitch + (j === 0 ? 0.114 : j === n ? -0.114 : 0)
        const foot = sill(f, t, ground) - 0.354
        const w = j === 0 || j === n ? 0.225 : pitch - width
        const top = c === bronze ? 24.774 : head
        if (near) pier(f, c, t, foot, top, 0.342, w)
        else f.plate(c, t, (foot + top) / 2, 0.242, w, top - foot)
      }
  }
}
export function secondEastDisplays(b: Building, g: Batch, ground: Ground) {
  if (isSecondEast(b.id)) shopfront(b, g, ground, true, true)
}

function restaurant(g: Batch, ground: Ground, near: boolean, lights?: Batch) {
  const f = face(g, westEdge, 1175.93, westEdge, 1209.2)
  for (const [start, end, h] of [
    [1176.71, 1184.05, 17.214],
    [1185.33, 1188.57, 17.204],
    [1195.12, 1198.01, 17.222],
    [1199.03, 1208.3, 18.003],
  ]) {
    const t = (start + end) * 0.5 - 1175.93,
      w = end - start
    f.box(frame, t, h, 1.32, w, 0.225, 2.871)
    slab(f, wood, h - 0.129, 0.218, t - w * 0.5, t + w * 0.5, 2.521)
    f.plate(warm, t, h - 0.101, 2.776, w - 0.142, 0.066, lights)
    const n = Math.floor(w / 0.17)
    if (near)
      for (let i = 0; i < n; i++) {
        const k = t + w * ((i + 0.5) / n - 0.5)
        f.plate(i % 3 ? wood : 0xc4854e, k, h - 0.57, 2.616, 0.064, 0.898)
      }
  }
  // Small low planter boxes along the attached outdoor seating line.
  for (const [v, w] of gardenBoxes) {
    const t = v - 1175.93,
      y = sill(f, t, ground)
    f.box(0x75523b, t, y + 0.19, 0.638, w, 0.533, 0.792)
    for (let i = 0; i < 3; i++) {
      g.oval(
        i % 2 ? 0x466740 : 0x688041,
        ...f.at(t + w * (i - 1) * 0.285, y + 0.559, 0.644),
        w * 0.506,
        0.582,
        0.736,
        0,
        0,
        0,
        true
      )
    }
  }
  const south = side(g, hotel.corner, 1)
  south.box(0x4a3831, south.m, 17.989, 1.065, south.length, 0.221, 2.441)
  slab(south, wood, 17.859, 0.122, 0, south.length, 2.154)
  for (let j = 0; j < 4; j++) {
    const t = ((j + 0.17) * south.length) / 4,
      y = sill(south, t, ground)
    south.box(0x625244, t, (y + 17.72) / 2, 0.346, 0.411, 18.2 - y, 0.521)
    south.plate(warm, t, 17.749, 0.637, 0.245, 0.123, lights)
  }
  if (near)
    for (let k = 0; k < 93; k++)
      south.plate(wood, ((k + 0.5) * south.length) / 93, 17.391, 2.117, 0.069, 0.991)
}

const olive = 0x949153,
  shade = 0x806a55,
  metal = 0x777466,
  champagne = 0xc3ad85
function cornice(f: Face, y: number, near: boolean) {
  f.box(cream, f.m, y - 0.109, 0.211, f.length + 0.414, 0.216, 0.718)
  f.plate(shade, f.m, y - 0.267, 0.456, f.length + 0.258, 0.124)
  if (near) {
    const n = Math.floor(f.length / 0.482)
    for (let i = 0; i < n; i++) f.plate(cream, ((i + 0.5) * f.length) / n, y - 0.359, 0.297, 0.197, 0.224)
    f.box(cream, f.m, y - 0.49, 0.105, f.length + 0.173, 0.089, 0.499)
  }
}
function fan(f: Face, t: number, y: number, w: number, rise: number, near: boolean, c: number) {
  const n = near ? 9 : 5
  function pt(k: number, inset: number, d: number) {
    const theta = (k * Math.PI) / n
    return f.at(t + (w / 2 - inset) * Math.cos(theta), y + (rise - inset) * Math.sin(theta), d)
  }
  for (let k = 0; k < n; k++) {
    triangle(f.g, f.at(t, y, 0.061), pt(k, 0, 0.061), pt(k + 1, 0, 0.061), glass)
    f.g.quad(
      pt(k, 0, 0.268),
      pt(k + 1, 0, 0.268),
      pt(k + 1, -0.185, 0.268),
      pt(k, -0.185, 0.268),
      k % 3 ? c : 0xdfcba9
    )
    if (near) {
      f.g.quad(pt(k, 0, 0.075), pt(k, 0, 0.268), pt(k + 1, 0, 0.268), pt(k + 1, 0, 0.075), shade)
      if (k > 0 && k % 2 === 0)
        triangle(f.g, f.at(t, y, 0.139), pt(k - 0.06, 0, 0.139), pt(k + 0.06, 0, 0.139), champagne)
    }
  }
  f.plate(cream, t, y + rise + 0.111, 0.293, 0.248, 0.326)
}
function sash(f: Face, t: number, y: number, w: number, h: number, near: boolean, phase: number) {
  f.plate(shade, t, y, 0.053, w + 0.166, h + 0.176)
  pane(f, 0x31434a, t, y, 0.086, w, h, 2, phase)
  f.plate(cream, t, y - h / 2 - 0.064, 0.216, w + 0.35, 0.167)
  if (!near) return
  for (const s of [-1, 1])
    pier(f, cream, t + s * (w + 0.102) * 0.5, y - h / 2, y + h / 2, 0.219, 0.115, 0.049)
  f.plate(metal, t, y, 0.126, 0.062, h)
  f.plate(bronze, t, y + 0.28, 0.142, w, 0.088)
  f.plate(cream, t, y + h / 2 + 0.039, 0.192, w + 0.264, 0.119)
}

function pena(g: Batch, near: boolean, lights?: Batch) {
  shell(g, gallery, 0xd7c4a3, 0x9f8f73, true)
  for (const [i, n] of [
    [0, 1],
    [1, 2],
    [4, 7],
  ]) {
    const f = side(g, gallery, i)
    const count = i === 4 ? 7 : n
    const pitch = f.length / count
    for (let k = 0; k < count; k++) {
      const t = pitch * (k + 0.5),
        w = i === 0 ? 1.579 : i === 1 ? 1.27 : 1.19
      sash(f, t, 21.226, w, 2.094, near, 1111 + 17 * i + 3 * k)
      fan(f, t, 22.287, w, 0.768, near, i === 4 ? limestone : 0xceaa57)
      if (i !== 4) {
        for (const s of [-1, 1]) {
          const x = t + s * (w * 0.5 + 0.365)
          pier(f, olive, x, 19.682, 23.824, 0.313, 0.263)
          if (near) {
            f.box(0xb3a65b, x, 23.402, 0.161, 0.432, 0.236, 0.458)
            f.plate(cream, x - 0.081, 21.617, 0.33, 0.067, 3.412)
          }
        }
      }
    }
    f.box(i === 4 ? limestone : olive, f.m, 19.449, 0.125, f.length + 0.162, 0.312, 0.517)
    f.box(olive, f.m, 24.321, -0.109, f.length + 0.114, 0.437, 0.493)
    cornice(f, 24.789, near)
    if (i === 0) f.box(olive, f.m, 24.486, 0.399, f.length + 0.471, 0.168, 0.937)
    if (i !== 4) f.plate(0x9b792f, f.m, 19.713, 0.294, f.length, 0.117)
  }
  // Short sloping burgundy shades over the Congress windows.
  const f = side(g, gallery, 1)
  for (let i = 0; i < 2; i++) {
    const t = ((i + 0.5) * f.length) / 2
    g.quad(
      f.at(t - 1.322, 18.998, 0.21),
      f.at(t + 1.322, 18.998, 0.21),
      f.at(t + 1.322, 17.677, 1.497),
      f.at(t - 1.322, 17.677, 1.497),
      0x802c3a
    )
    f.plate(0x651f2e, t, 17.546, 1.505, 2.644, 0.293)
    if (near)
      for (const s of [-1, 1]) {
        const x = t + s * 1.321
        triangle(g, f.at(x, 17.645, 0.219), f.at(x, 18.954, 0.219), f.at(x, 17.645, 1.47), 0x661d27)
      }
  }
  const q = side(g, gallery, 0)
  q.plate(dark, q.m, 18.104, 0.261, 2.062, 1.151)
  q.plate(0xffde96, q.m, 17.521, 0.282, 1.914, 0.052, lights)
  const a = side(g, gallery, 4)
  if (near)
    for (let k = 0; k < 4; k++) {
      pier(a, olive, a.length - (4.113 * k + 4.393), 13.671, 19.333, 0.121, 0.263)
    }
}
// The rear patio is represented by a higher flat cover and a lower
// pitched canvas. Their edges follow two separate clusters of returns.
function patio(g: Batch, near: boolean, lights?: Batch) {
  shell(g, patioWest, bronze, 0x8d8a80)
  g.cap(patioWest[0], 22.01, frame)
  const f = side(g, patioEast, 3)
  const mid = -(1146.19 - 1139.12) * 0.5
  for (const s of [-1, 1]) {
    const z = s < 0 ? 0 : mid * 2
    slab(f, frame, 17.68, z, 0, f.length, 0.145)
    f.plate(0x73675d, f.m, 17.912, z, f.length, 0.524)
    const arch = (t: number, d: number, h: number) => f.at(t, h, d)
    g.quad(
      arch(0, z, 18.174),
      arch(f.length, z, 18.174),
      arch(f.length, mid, 19.32),
      arch(0, mid, 19.32),
      s < 0 ? 0x9d9689 : 0x867d70
    )
    if (near)
      for (let i = 0; i < 16; i++) {
        const x = ((i + 0.5) * f.length) / 16
        const glow = lights ?? g
        glow.quad(
          f.at(x - 0.044, 17.552, z + 0.077),
          f.at(x + 0.044, 17.552, z + 0.077),
          f.at(x + 0.044, 17.676, z + 0.077),
          f.at(x - 0.044, 17.676, z + 0.077),
          warm
        )
      }
  }
  for (const x of [0, f.length]) {
    triangle(g, f.at(x, 18.168, 0), f.at(x, 18.168, mid * 2), f.at(x, 19.32, mid), sand)
    f.box(bronze, x, 17.866, mid, 0.152, 0.438, -mid * 2)
  }
}
function restaurantRow(g: Batch, near: boolean, lights?: Batch) {
  patio(g, near, lights)
  shell(g, smokehouse, 0xac8055, 0x82705c, true)
  shell(g, coping, 0x9f8f73, 0xbcaa91)
  shell(g, smokeHood, 0x806e60, 0x625949)
  const f = side(g, smokehouse, 0)
  f.box(0xa28a66, f.m, 23.447, -0.17, f.length, 0.721, 0.554)
  f.box(cream, f.m, 23.833, 0.063, f.length + 0.135, 0.211, 0.404)
  f.plate(bronze, f.m, 23.611, 0.153, f.length, 0.131)
  for (let i = 0; i < 6; i++) {
    const t = ((i + 0.5) * f.length) / 6
    sash(f, t, 21.038, 1.358, 2.446, near, 141 + 3 * i)
    if (near) f.plate(frame, t, 21.721, 0.212, 1.335, 0.119)
  }
  f.box(wood, f.m, 18.979, 0.164, f.length, 0.987, 0.42)
  f.box(frame, f.m, 18.381, 0.513, f.length, 0.181, 1.43)
  f.plate(0x473029, f.m, 19.204, 0.419, f.length - 0.756, 0.138)
  if (near) {
    for (let j = 0; j < 58; j++) {
      const t = ((j + 0.5) * f.length) / 58
      f.plate(j % 2 ? 0x7a4b2d : 0xa5663d, t, 18.993, 0.392, 0.213, 0.894)
    }
    for (let j = 0; j < 8; j++)
      f.plate(warm, ((j + 0.5) * f.length) / 8, 18.347, 1.241, 0.424, 0.071, lights)
  }
  const rear = side(g, smokehouse, 2)
  rear.plate(0x61443a, rear.m, 17.262, 0.108, rear.length, 1.186)
  for (let k = 0; k < 3; k++) {
    const t = rear.m + (k - 1) * 3.644
    pane(rear, glass, t, 20.524, 0.084, 1.397, 1.962, 2, 134 + 2 * k)
    rear.plate(shade, t, 19.417, 0.173, 1.722, 0.201)
  }
}

export function secondEastExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  if (!isSecondEast(b.id)) return
  const start = g.uv.length
  if (b.id === hotelId) {
    podium(g, ground, near, lighting)
    tower(g, near, lighting)
    terrace(g, near, lighting)
    restaurant(g, ground, near, lighting)
  } else if (b.id === galleryId) pena(g, near, lighting)
  else restaurantRow(g, near, lighting)
  shopfront(b, g, ground, near)
  probeWindows(g, start, probe)
}
