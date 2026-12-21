import { display } from './shopGlass'
import type { Batch } from './mesh'
import type { Building, Point } from './world'
import { avenue, inAvenue, sampson, sampsonSlope, westLots } from './avenuePlan'
import { wall, radial, rail, endFace, type Face } from './frontage'
import { arch, tips } from './tips'
import { jones } from './jones'
import { windowBand } from './windowGrid'

type Ground = (x: number, z: number) => number
const wood = 0x653622,
  ebony = 0x262626,
  stone = 0xede0cf,
  cornice = 0xe9dbbe,
  bronze = 0x624737

function block(g: Batch, p: Point[], top: number, finish: number, grade: Ground, brick = false) {
  g.cap(p, top, 0x8e8980)
  for (let j = 0; j < p.length; j++) {
    const a = p[j],
      b = p[(j + 1) % p.length],
      f = wall(g, a, b, 0)
    const low = Math.min(grade(...a), grade(...b)) - 1.8
    f.plate(finish, f.m, (low + top) / 2, 0, f.length, top - low)
    const start = brick ? 1000 : 3000,
      w = f.length / (brick ? 0.235 : 1.07),
      h = (top - low) / (brick ? 0.085 : 0.48)
    g.uv.splice(-8, 8, start, -h, start + w, -h, start + w, 0, start, 0)
  }
}

function doors(f: Face, light: Batch, t: number, w: number, h: number, c: number, near: boolean) {
  f.plate(ebony, t, h / 2 - 0.2, 0.083, w, h + 0.4)
  for (const dir of [-1, 1]) {
    const m = t + dir * w * 0.239
    f.plate(c, m, h / 2 - 0.12, 0.107, w * 0.472, h + 0.14)
    f.plate(0x3e4a4d, m, h * 0.565, 0.129, w * 0.405, h * 0.712)
    windowBand(f.g, 1, 0, 32)
    if (near) {
      f.plate(0x986738, m, h * 0.836, 0.154, w * 0.397, 0.052, light)
      f.plate(0x44332c, m, h * 0.104, 0.127, w * 0.387, h * 0.151)
      f.plate(c, m, h * 0.104, 0.147, w * 0.35, h * 0.101)
      f.box(0xba925b, m - dir * w * 0.163, 1.08, 0.19, 0.044, 0.46, 0.06)
    }
  }
}

function sash(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  trim: number,
  arched: boolean,
  near: boolean
) {
  const r = w * 0.5,
    cap = arched ? r * 0.83 : 0,
    spring = y + h - cap
  f.plate(0x2f2b2b, t, (spring + y) * 0.5, 0.09, w + 0.14, spring - y + 0.098)
  f.plate(0x455161, t, (spring + y) * 0.5, 0.11, w - 0.06, spring - y - 0.047)
  windowBand(f.g, 1, 1, 32 + Math.round(t))
  if (arched) {
    radial(f, 0x34414d, t, spring, 0.138, r, cap, true)
    arch(f, t, spring, 0.202, r, cap, 0.123, trim, near ? 14 : 7)
    if (near)
      for (let k = -2; k <= 2; k++) {
        const a = (k * Math.PI) / 6,
          dx = r * Math.sin(a),
          dy = cap * Math.cos(a)
        f.box(
          trim,
          t + dx / 2,
          spring + dy / 2,
          0.159,
          0.025,
          Math.hypot(dx, dy),
          0.023,
          0,
          -Math.atan2(dx, dy)
        )
      }
  }
  for (const x of [-r, r]) f.box(trim, t + x, (spring + y) / 2, 0.146, 0.118, spring - y, 0.138)
  f.plate(trim, t, spring, 0.184, w + 0.09, 0.109)
  f.box(trim, t, y - 0.058, 0.203, w + 0.36, 0.146, 0.304)
  if (near) {
    f.plate(trim, t, (spring + y) * 0.5, 0.172, w, 0.05)
    f.plate(trim, t, (spring + y) * 0.5, 0.165, 0.044, spring - y)
  }
}

function sampsonFront(b: Building, g: Batch, light: Batch, near: boolean, grade: Ground) {
  const [a, e, n] = b.p
  // The main plane falls gently toward the alley. The projecting cornice
  // above Seventh stays level across the wall.
  const start = g.pos.length
  block(g, b.p, 36.64, 0xd4be9a, grade)
  for (let i = start; i < g.pos.length; i += 3) {
    if (Math.abs(g.pos[i + 1] - 36.64) < 0.001)
      g.pos[i + 1] = sampsonSlope(inAvenue(g.pos[i], g.pos[i + 2])[0])
  }
  const f = wall(g, a, e, 21.21),
    w = f.length / 4
  const side = wall(g, e, n, 21.21)
  for (let j = 0; j < 4; j++) {
    const t = w * (j + 0.5)
    doors(f, light, t, w - 0.58, 4.09, wood, near)
    if (near) for (let k = 0; k < 12; k++) f.plate(0xab9373, t, 3.1 + 0.057 * k, 0.147, w - 0.79, 0.034)
    for (const y of [5.63, 10.42]) sash(f, t, y, 1.68, 3.46, stone, true, near)
  }
  for (let i = 0; i <= 4; i++) f.box(cornice, i * w, 2.24, 0.1, 0.52, 4.86, 0.38)
  for (const face of [f, side]) {
    for (const h of [4.89, 9.68, 14.48, 15.14]) {
      face.box(0x8d7964, face.m, h - 0.16, 0.162, face.length + 0.28, 0.095, 0.34)
      face.box(cornice, face.m, h, 0.182, face.length + 0.41, 0.181, 0.427)
    }
    const n = Math.ceil(face.length / 0.38)
    if (near)
      for (let i = 0; i < n; i++)
        face.box(stone, ((i + 0.5) * face.length) / n, 14.87, 0.231, 0.181, 0.17, 0.28)
    for (const t of [0.22, 0.71, face.length - 0.71, face.length - 0.22])
      face.box(stone, t, 14.72, 0.255, 0.313, 0.59, 0.59)
  }
  for (const t of [2.51, 6.18, 13.82, 18.35, 23.07, 30.76, 36.32, 40.17, 44.36]) {
    for (const y of [5.6, 10.43]) sash(side, t, y, 1.331, 3.08, 0xccba9e, false, near)
  }
  doors(side, light, 13.82, 2.44, 3.49, bronze, near)
  side.box(0x1d2540, 13.82, 3.58, 0.69, 2.69, 0.38, 1.47)
  f.box(0x807a72, 3.79, 16.67, -14.45, 2.4, 2.5, 2.9)
}

function corner(f: Face, light: Batch, near: boolean) {
  const width = f.length
  for (let k = 0; k <= 6; k++) f.plate(0xbdb8ad, (k * width) / 6, 6.18, 0.053, 0.039, 3.72)
  f.plate(0xbdb8ad, f.m, 6.2, 0.057, width, 0.046)
  f.box(0x83817f, f.m, 2.958, 0.964, width, 0.26, 2.07)
  f.box(0xad602f, f.m, 2.796, 0.964, width, 0.069, 2.027)
  f.box(0xc9bcaa, width - 0.27, 1.38, 1.686, 0.433, 3.08, 0.47)
  f.plate(0x383836, f.m, 1.38, 0.062, width, 2.9)
  for (let i = 0; i < 6; i++) {
    const t = ((i + 0.5) * width) / 6
    f.plate(0x4b504e, t, 1.58, 0.077, width / 6 - 0.065, 1.86)
    windowBand(f.g, 1, 0, i + 12)
    f.plate(0xaaa090, t, 0.33, 0.127, width / 6 - 0.031, 0.68)
    if (near) f.plate(0xf6c587, t, 1.1, 0.143, width / 6 - 0.27, 0.21, light)
  }
  doors(f, light, 2.53, 1.9, 2.64, ebony, near)
  const t = width - 1.04
  f.box(0x692638, t, 5.84, 0.632, 0.25, 6.06, 1.14)
  f.box(0x7c2e44, t, 3.82, 1.52, 0.258, 1.19, 2.89)
  for (const dir of [-1, 1]) {
    const face = endFace(f, t + dir * 0.138, 2.302, 1.34, dir)
    radial(face, bronze, face.m, 3.79, 0.002, 0.624, 0.624)
    radial(face, stone, face.m, 3.79, 0.017, 0.553, 0.553)
    face.plate(ebony, face.m, 3.79, 0.028, 0.05, 0.05)
    if (near)
      for (let j = 0; j < 12; j++) {
        const a = (Math.PI * j) / 6
        face.plate(ebony, face.m + 0.449 * Math.sin(a), 3.79 + 0.449 * Math.cos(a), 0.029, 0.044, 0.044)
      }
  }
}

function shop(f: Face, no: number, top: number, light: Batch, near: boolean) {
  if (no === 722) {
    corner(f, light, near)
    return
  }
  const w = f.length / 3
  const tint = no === 714 ? 0x6c3635 : no === 706 ? 0x653833 : no === 720 ? 0x343639 : bronze
  const arched = no === 706 || no === 718 || no === 708
  const trim = no === 714 ? 0xc9957c : no === 720 ? 0x4a4140 : stone
  const bays = no === 720 ? 2 : 3
  const pitch = f.length / bays
  const level = no === 706 ? 4.74 : 4.17
  f.plate(tint, f.m, 1.92, 0.032, f.length - 0.123, 4.12)
  for (let j = 0; j < bays; j++) {
    const t = (j + 0.5) * pitch
    if (no === 706 || j === 1) doors(f, light, t, pitch - 0.24, 3.21, tint, near)
    else {
      f.plate(0x465455, t, 1.72, 0.056, pitch - 0.26, 2.73)
      windowBand(f.g, 1, 0, no + j)
      f.plate(tint, t, 0.45, 0.082, pitch - 0.18, 0.132)
      if (near) f.plate(0xffcb80, t, 2.897, 0.106, pitch - 0.41, 0.046, light)
    }
    if (no === 706) {
      radial(f, 0x353c43, t, 3.17, 0.133, pitch * 0.403, 0.91, true)
      arch(f, t, 3.17, 0.242, pitch * 0.403, 0.91, 0.154, stone)
    } else {
      f.plate(0x394249, t, 3.64, 0.083, pitch - 0.17, 0.71)
      if (near)
        for (const dx of [-0.25, 0, 0.25]) f.plate(tint, t + pitch * dx, 3.64, 0.115, 0.04, 0.73)
    }
    sash(
      f,
      t,
      level + 0.436,
      no === 720 ? pitch - 0.26 : pitch * 0.62,
      Math.min(3.39, top - level - 1.12),
      trim,
      arched,
      near
    )
  }
  for (let i = 0; i <= bays; i++) {
    const t = pitch * i
    if (no === 708 || no === 718) {
      f.g.cyl(trim, ...f.at(t, 2.02, 0.145), 0.14, 4.38, 0, 0, near ? 12 : 6)
      for (const h of [0.157, 3.99]) f.box(trim, t, h, 0.19, 0.39, 0.26, 0.385)
    } else f.box(no === 706 ? stone : tint, t, 1.96, 0.137, 0.144, 4.28, 0.183)
  }
  f.box(trim, f.m, level, 0.19, f.length, 0.191, 0.392)
  for (const h of [top - 0.28, top + 0.054]) f.box(trim, f.m, h, 0.21, f.length + 0.08, 0.168, 0.453)
  if (no === 714)
    for (let j = 0; j < 4; j++) f.box(0xad7162, j * w, top - 0.41, 0.088, 0.322, 1.38, 0.31)
  if (no === 716) {
    const peak = f.at(f.m, top + 1.95, 0.129)
    for (const d of [-1, 1]) {
      const end = f.at(f.m * (1 + d), top, 0.129)
      const mid = f.at(f.m, top, 0.129)
      const a = f.g.pos.length / 3
      for (const p of [mid, end, peak]) f.g.vertex(...p, 0xcab194)
      f.g.idx.push(a, a + 1, a + 2)
      f.box(
        trim,
        f.m * (1 + d * 0.5),
        top + 0.975,
        0.163,
        Math.hypot(f.m, 1.95),
        0.191,
        0.329,
        0,
        -d * Math.atan2(1.95, f.m)
      )
    }
  }
  if (no === 718) f.box(0x2b3031, f.m, 3.86, 1.02, f.length - 0.05, 0.36, 2.02)
  if (no === 706) {
    f.box(ebony, f.m, level - 0.095, 1.81, f.length, 0.18, 3.62)
    if (near) {
      rail(f, f.m, level, 3.52, f.length - 0.144, 1.01, ebony)
      for (const dir of [-1, 1]) {
        const g = endFace(f, f.m + dir * (f.m - 0.072), 1.76, 3.52, dir)
        rail(g, g.m, level, 0, 3.52, 1.01, ebony)
      }
    } else f.box(ebony, f.m, level + 1, 3.52, f.length, 0.079, 0.091)
  }
}

export function mercantile(b: Building, g: Batch, light: Batch, near: boolean, grade: Ground) {
  if (b.id === sampson) return sampsonFront(b, g, light, near, grade)
  for (const row of westLots(b.p)) {
    const { number: no, u, north, end, top, finish, front, rear, back } = row
    const a = avenue(u, end),
      e = avenue(u, north),
      base = (grade(...a) + grade(...e)) / 2
    const f = wall(g, a, e, base)
    const points = (p: Point[]) => p.map(([x, z]) => avenue(x, z))
    block(g, points(front), top, finish, grade, no === 714 || no === 720)
    if (back !== undefined) block(g, points(rear), back, no === 700 ? 0xd6d4d0 : 0xb8a797, grade)
    if (row.lower.length) block(g, points(row.lower), 30, 0xb8a797, grade)
    if (no === 700) jones(g, light, near)
    else if (no === 710) tips(f, light, near)
    else {
      shop(f, no, top - base, light, near)
      if (no === 722) {
        const side = wall(g, e, b.p[14], base)
        side.box(0x918d89, 3.75, 2.958, 0.842, 7.5, 0.26, 1.736)
        side.box(0x9a6038, 3.75, 2.793, 0.842, 7.5, 0.068, 1.714)
        for (let j = 0; j < 6; j++) sash(side, 1 + j * 1.87, 0.63, 1.79, 1.85, bronze, false, near)
      }
      if (no === 706) {
        const extra = wall(g, avenue(row.split!, end), avenue(row.split!, north), 31.2)
        for (let j = 0; j < 3; j++) sash(extra, 1.22 + j * 2.39, 0.91, 1.541, 2.67, stone, false, near)
      }
    }
  }
}

// Near windows share the existing two-layer retail atlas. Each display
// stays behind the projecting transoms and door frames.
export function westDisplays(b: Building, g: Batch, grade: Ground) {
  const add = (
    f: Face,
    t: number,
    y: number,
    d: number,
    w: number,
    h: number,
    kind: number,
    seed: number
  ) => {
    f.plate(0x35434c, t, y, d, w, h)
    display(g, kind, w, seed)
  }
  for (const { number: no, end, north, u } of westLots(b.p)) {
    const a = avenue(u, end),
      e = avenue(u, north)
    const f = wall(g, a, e, (grade(...a) + grade(...e)) / 2)
    if (no === 700) {
      for (let j = 0; j < 8; j++) {
        if (j === 2 || j === 3) continue
        const width = f.length / 8
        add(
          f,
          (j + 0.5) * width,
          23 - f.at(0, 0, 0)[1],
          0.101,
          width - 0.151,
          2.63,
          j % 2 ? 3 : 1,
          j + 3
        )
      }
    } else if (no === 722) {
      for (let j = 0; j < 6; j++) {
        if (j === 1) continue
        const width = f.length / 6
        add(f, (j + 0.5) * width, 1.58, 0.096, width - 0.112, 1.79, j % 3 === 0 ? 2 : 4, j + 6)
      }
    } else if (no !== 710 && no !== 706) {
      const count = no === 720 ? 2 : 3,
        width = f.length / count
      for (let j = 0; j < count; j++) {
        if (j === 1) continue
        add(f, (j + 0.5) * width, 1.72, 0.072, width - 0.284, 2.62, (no / 2 + j) % 6, no + j)
      }
    }
  }
}
