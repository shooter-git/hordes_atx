import { inAvenue } from './avenuePlan'
import { eighth, terraceColumns } from './eighthPlan'
import { wall, radial, panel, type Face } from './frontage'
import type { Batch } from './mesh'
import { display } from './shopGlass'
import { windowBand, probeWindows } from './windowGrid'
import type { Building, Point } from './world'

type Ground = (x: number, z: number) => number
const ivory = 0xe1dfd4,
  bronze = 0x3a3632,
  blue = 0x384d59,
  ink = 0x232e32,
  limestone = 0xdbc8a8,
  pale = 0xe5d6b9,
  granite = 0xb1ada5,
  sage = 0x33594b
const brick: Record<string, number> = {
  '811': 0xe1d0b3,
  '809': 0xa15c41,
  '807': 0xcba77d,
  '805': 0x98503b,
  '801': 0xd0ac76,
  bremond: 0xc39d68,
  annex: 0xa46c51,
  '804': 0xa3553d,
  '800': 0xb2846a,
  gable: 0xa3553d,
}
function skin(f: Face, name: string, low: number, top: number) {
  const body =
    brick[name] ??
    (
      {
        tower: 0xb6aea2,
        podium: granite,
        wing: 0xbcb5aa,
        '823': ivory,
        hall: limestone,
        crest: pale,
        terrace: ink,
        shade: sage,
        plant: 0x938f88,
        upper: 0x99857b,
      } as Record<string, number>
    )[name] ??
    granite
  f.plate(body, f.m, (low + top) / 2, 0, f.length, top - low)
  if (name === 'shade' || name === 'terrace') return
  const fired = brick[name] && name !== '811'
  const u = fired ? 1000 : 3000,
    v = fired ? 0.083 : 0.81
  const end = u + f.length / (fired ? 0.228 : 1.22)
  f.g.uv.splice(-8, 8, u, low / v, end, low / v, end, top / v, u, top / v)
}
function glass(
  f: Face,
  t: number,
  y: number,
  w: number,
  h: number,
  d: number,
  n: number,
  k: number,
  color = blue
) {
  f.plate(color, t, y, d, w, h)
  windowBand(f.g, n, k, Math.round(t * 7))
}
function cornice(f: Face, top: number, near: boolean, material = pale) {
  f.box(material, f.m, top - 0.12, 0.13, f.length, 0.24, 0.38)
  if (!near) return
  f.plate(bronze, f.m, top - 0.3, 0.06, f.length, 0.12)
  f.box(material, f.m, top - 0.54, 0.06, f.length, 0.09, 0.18)
  const n = Math.round(f.length / 0.46)
  for (let i = 0; i < n; i++) f.plate(material, ((i + 0.5) * f.length) / n, top - 0.37, 0.14, 0.17, 0.21)
}
function ribbons(f: Face, name: string, low: number, top: number, near: boolean) {
  const white = name === '823',
    upper = name === 'upper'
  const n = Math.max(1, Math.round(f.length / (white ? 7.32 : upper ? 3.55 : 5.34)))
  const first = white ? 29.11 : upper ? 29.5 : 34.2
  const pitch = white ? 3.94 : upper ? 4.04 : 3.56
  const columns = n * (white ? 4 : upper ? 2 : 3)
  for (let k = 0; k < 21; k++) {
    const sill = first + k * pitch
    if (sill < low - 0.05 || sill + 2.55 > top) continue
    const h = white ? 2.64 : upper ? 2.83 : 2.24
    f.plate(ink, f.m, sill + h * 0.5, 0.039, f.length, h + 0.23)
    glass(
      f,
      f.m,
      sill + h * 0.5,
      f.length - 0.13,
      h,
      0.068,
      columns,
      k,
      white ? 0x426076 : upper ? 0x454953 : 0x4c565a
    )
    if (near) {
      f.plate(white ? ivory : granite, f.m, sill - 0.15, 0.12, f.length, 0.12)
      f.plate(0x222b32, f.m, sill + h - 0.13, 0.087, f.length, 0.23)
    }
  }
  const base = Math.max(first - 0.76, low)
  if (low < first - 1 && name !== 'upper' && !(white && f.length > 43 && f.length < 44)) {
    glass(f, f.m, (first + low) / 2, f.length - 0.21, first - low - 0.57, 0.052, columns, 0, ink)
  }
  if (near && base < top) {
    for (let i = 0; i <= n; i++) {
      const t = 0.19 + ((f.length - 0.38) * i) / n
      f.box(
        white ? ivory : upper ? 0xad9684 : granite,
        t,
        (base + top) / 2,
        0.083,
        white ? 0.37 : 0.29,
        top - base,
        0.24
      )
      if (white) f.plate(0xaaa9a0, t, (base + top) / 2, 0.207, 0.052, top - base)
    }
  }
  f.plate(white ? 0xb1b4ae : 0x8b877d, f.m, top - 0.18, 0.06, f.length, 0.18)
}

// Keep the shop interior atlas in its own batch. Both passes use the
// same door stations, width and sill heights, even as the pavement drops.
function shop(f: Face, name: string, ground: Ground, interiors: boolean, near: boolean) {
  const office = name === '823',
    back = name === '800'
  const count = office ? 6 : f.length > 10 ? Math.round(f.length / 5) : 1
  const pitch = f.length / count
  for (let i = 0; i < count; i++) {
    const t = pitch * (i + 0.5),
      [x, , z] = f.at(t, 0, 0.3),
      sill = ground(x, z) + 0.15
    const h = office ? 3.2 : back ? 3.48 : 2.87
    const metal = office ? 0x4f5552 : back ? ink : bronze
    const kind = office ? i : (i + Number(name)) % 6
    const door = t - pitch / 2 + 0.93,
      center = t + 0.58,
      w = pitch - 1.98
    for (const [u, width, lift] of [
      [center, w, 0.32],
      [door, 1, 0],
    ]) {
      const y = sill + (h + lift) / 2
      if (interiors) {
        f.plate(0xffffff, u, y, 0.127, width, h - lift)
        display(f.g, kind, width, 5 * i)
      } else {
        f.plate(metal, u, y, 0.069, width + 0.17, h - lift + 0.21)
        f.plate(ink, u, y, 0.103, width, h - lift)
      }
    }
    if (interiors || !near) continue
    f.box(metal, t, sill + h + 0.12, 0.114, pitch - 0.32, 0.17, 0.19)
    f.box(metal, t - pitch / 2 + 0.18, (sill + h) / 2 + 10, 0.092, 0.28, sill + h - 20, 0.28)
    f.plate(0x9a968a, door + 0.36, sill + 1.17, 0.171, 0.052, 0.64)
    const n = Math.ceil(w / 1.65)
    for (let j = 1; j < n; j++)
      f.plate(metal, center + w * (j / n - 0.5), sill + h / 2 + 0.16, 0.171, 0.063, h - 0.32)
    f.plate(metal, t, sill + h - 0.53, 0.172, pitch - 0.69, 0.078)
    f.box(office ? ivory : pale, center, sill + 0.22, 0.122, w + 0.14, 0.16, 0.29)
    if (office) {
      const y = sill + h + 0.33
      f.plate(ink, t, (y + 28.64) / 2, 0.039, pitch - 0.14, 28.64 - y)
      f.box(0x777977, t, y, 0.46, pitch - 0.072, 0.18, 0.97)
      f.plate(0xe6d5b0, t, y - 0.068, 0.949, pitch - 0.14, 0.04)
    }
  }
}

function historic(f: Face, name: string, top: number, near: boolean) {
  const bay = name === '804',
    gold = name === '801' || name === 'bremond'
  const count = bay ? 3 : gold ? Math.round(f.length / 2.52) : name === '811' ? 3 : 2
  const step = f.length / count,
    rows = name === '807' ? 1 : name === '809' ? 0 : 2
  const material = bay ? 0x41403f : pale
  cornice(f, top, near, material)
  if (name === '811') {
    // Allen–Von Boeckmann has a raised, semicircular central parapet.
    radial(f, limestone, f.m, top - 0.19, 0.09, 1.52, 1.47, true)
    radial(f, ivory, f.m, top - 0.19, 0.11, 1.37, 1.31, true)
    radial(f, limestone, f.m, top - 0.19, 0.12, 1.22, 1.16, true)
    if (near)
      for (const sign of [-1, 1]) f.box(pale, f.m + sign * 1.56, top + 0.13, 0.04, 0.32, 0.63, 0.38)
  }
  if (name === '807' && near) {
    const y = 26.74
    f.box(ink, f.m, y, 1.26, f.length, 0.18, 2.54)
    for (let k = 0; k <= 34; k++)
      f.plate(ink, 0.05 + ((f.length - 0.1) * k) / 34, y + 0.54, 2.5, k % 17 === 0 ? 0.1 : 0.041, 1.09)
    for (const h of [0.17, 1.06]) f.box(ink, f.m, y + h, 2.52, f.length, 0.072, 0.081)
    for (const side of [-1, 1]) {
      const t = f.m + side * (f.m - 0.05)
      for (let k = 0; k < 11; k++) f.box(ink, t, y + 0.55, (k + 0.5) * 0.23, 0.048, 1.03, 0.048)
      f.box(ink, t, y + 1.06, 1.27, 0.081, 0.072, 2.51)
    }
  }
  if (!rows) {
    // Retain the raised wall at 809. Current construction behind it is uncertain.
    for (let i = 0; i < 3; i++) {
      const t = ((i + 0.5) * f.length) / 3
      f.plate(0x834939, t, 28.61, 0.041, f.length / 3 - 0.28, 2.6)
      f.plate(0xa55b43, t, 28.6, 0.049, f.length / 3 - 0.48, 2.41)
    }
    return
  }
  const start = bay ? 28.68 : 26.95
  const pitch = (top - start - 0.88) / rows
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5) * step
    const projected = bay && i !== 1
    const w = projected ? step * 0.8 : step * (gold ? 0.55 : 0.61)
    const d = projected ? 0.67 : 0.19
    if (projected) f.box(material, t, (start + top - 0.74) / 2, 0.31, w + 0.42, top - 0.74 - start, 0.67)
    for (let k = 0; k < rows; k++) {
      const sill = start + pitch * k + 0.36,
        h = pitch * (gold ? 0.6 : 0.67)
      const spring = sill + h
      if (gold) {
        radial(f, pale, t, spring, d - 0.09, w * 0.64, w * 0.56, true)
        radial(f, ink, t, spring, d - 0.062, w * 0.52, w * 0.46, true)
        if (near) {
          f.plate(pale, t, spring + w * 0.52, d - 0.03, 0.21, 0.36)
          for (const side of [-1, 1]) f.plate(pale, t + side * w * 0.58, sill + h / 2, d - 0.087, 0.16, h)
        }
      }
      f.plate(ink, t, sill + h / 2, d - 0.017, w + 0.17, h + 0.22)
      glass(f, t, sill + h / 2, w, h, d, projected ? 3 : 1, k, 0x3e4647)
      if (near) {
        f.box(material, t, sill - 0.11, d - 0.031, w + 0.39, 0.18, 0.27)
        if (!gold) f.box(material, t, spring + 0.135, d - 0.031, w + 0.39, 0.19, 0.26)
        f.plate(material, t, sill + h * 0.62, d + 0.02, w, 0.07)
        for (const delta of projected ? [-w / 6, w / 6] : [0])
          f.plate(material, t + delta, sill + h / 2, d + 0.021, 0.056, h)
      }
    }
    if (projected && near) {
      f.box(material, t, start - 0.08, 0.3, w + 0.65, 0.34, 0.9)
      for (const side of [-1, 1])
        f.box(bronze, t + side * w * 0.39, start - 0.43, 0.24, 0.21, 0.7, 0.32, -0.5)
    }
  }
  if (near) f.box(material, f.m, start - 0.09, 0.106, f.length, 0.21, 0.29)
}

function municipal(f: Face, low: number, near: boolean) {
  const central = f.length > 20 && f.length < 22
  const count = central ? 9 : Math.max(1, Math.round(f.length / 2.93))
  const step = f.length / count
  for (let i = 0; i < count; i++) {
    const main = central && i >= 3 && i <= 5,
      t = (i + 0.5) * step,
      w = step * (main ? 0.79 : 0.58)
    const y = main ? 30.46 : Math.max(low + 0.31, 31.52)
    f.plate(0x9c886e, t, (y + 42.84) / 2, 0.044, w + 0.21, 42.84 - y)
    for (let k = 0; k < 3; k++) {
      const base = k ? 31.42 + 3.94 * k : y
      if (base < y) continue
      const height = 35.02 + 3.94 * k - base
      glass(f, t, base + height / 2, w, height, 0.072, 2, k, 0x38413f)
      if (near) {
        f.plate(bronze, t, base + height / 2, 0.088, 0.067, height)
        f.plate(bronze, t, base + height * 0.71, 0.089, w, 0.083)
        if (k < 2) f.plate(0x766345, t, base + height + 0.15, 0.076, w, 0.3)
      }
    }
    if (near) {
      for (const side of [-1, 1]) {
        f.box(pale, t + side * (w / 2 + 0.16), (30 + 43.34) / 2, 0.092, 0.18, 13.34, 0.22)
        for (let j = 0; j < 3; j++)
          f.plate(0xb2a184, t + side * (w / 2 + 0.16), 43.23 + j * 0.14, 0.215, 0.22 - 0.043 * j, 0.081)
      }
    }
  }
  f.box(pale, f.m, 43.85, 0.13, f.length, 0.21, 0.33)
  if (central) f.box(0x94846a, f.m, 35.16, 0.35, 3 * step + 0.21, 0.23, 0.83)
}

// The black portal wraps the double-height lobby glass at 816.
function lobby(f: Face, low: number, near: boolean, portal: boolean) {
  const n = Math.max(1, Math.round(f.length / 2.34))
  const step = f.length / n
  if (portal) {
    const spring = 30.27
    radial(f, ink, f.m, spring, 0.168, 3.96, 4.88, true)
    radial(f, 0x40505a, f.m, spring, 0.208, 3.46, 4.4, true)
    f.plate(ink, f.m, (low + spring) / 2, 0.162, 7.92, spring - low)
    glass(f, f.m, (low + spring) / 2, 6.92, spring - low, 0.208, 6, 0)
    if (near) {
      for (let i = 0; i < 24; i++) {
        const p = (j: number, d: number, r: number) =>
          f.at(
            f.m + r * Math.cos((Math.PI * j) / 24),
            spring + (r + 0.92) * Math.sin((Math.PI * j) / 24),
            d
          )
        f.g.quad(p(i, 0.43, 3.96), p(i + 1, 0.43, 3.96), p(i + 1, 0.43, 3.47), p(i, 0.43, 3.47), ink)
        for (const r of [3.47, 3.96])
          f.g.quad(p(i, 0.146, r), p(i + 1, 0.146, r), p(i + 1, 0.43, r), p(i, 0.43, r), bronze)
      }
      for (let k = -3; k <= 3; k++) {
        const h = spring + 4.39 * Math.sqrt(1 - (k / 3.45) ** 2)
        f.plate(ink, f.m + k, (low + h) / 2, 0.245, 0.071, h - low)
      }
      for (const h of [26.6, 28.47, spring]) f.plate(ink, f.m, h, 0.254, 6.96, 0.094)
      for (const sign of [-1, 1])
        f.box(ink, f.m + 3.715 * sign, (low + spring) / 2, 0.24, 0.49, spring - low, 0.38)
    }
    return
  }
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) * step
    if (low < 27.5) {
      glass(f, t, (low + 30.25) / 2, step - 0.39, 30.25 - low, 0.067, 2, 0, ink)
      if (near) f.plate(ink, t, 28.92, 0.095, step - 0.39, 0.095)
    }
    for (let k = 0; k < 2; k++) glass(f, t, 32.33 + 3.75 * k, step * 0.68, 2.63, 0.06, 1, k + 1)
    if (near) f.box(granite, t - step / 2 + 0.1, (low + 38.85) * 0.5, 0.092, 0.2, 38.85 - low, 0.23)
  }
  f.box(granite, f.m, 30.59, 0.135, f.length, 0.32, 0.37)
}

function show(f: Face, name: string, a: Point, b: Point) {
  const [u, v] = inAvenue(...a),
    [U, V] = inAvenue(...b)
  if (name === '823') return v < V && u < -16 && f.length > 43
  if (name === '800') return V < v && Math.abs(u + 58) < 0.01
  if (name === '804') return V < v && u > -53
  return brick[name] && ((u < -16 && v < V) || (name === '801' && U > u && v > 556))
}
export function eighthDisplays(b: Building, g: Batch, ground: Ground) {
  for (const [name, , , , panels] of eighth[b.id])
    for (const [a, end, l] of panels) {
      const f = wall(g, a, end, 0)
      if (!l && f.length > 3 && show(f, name, a, end)) shop(f, name, ground, true, true)
    }
}
export function eighthExterior(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  lighting?: Batch
) {
  const start = g.uv.length
  for (const [name, base, roof, p, panels] of eighth[b.id]) {
    g.cap(p, roof, name === 'shade' ? sage : name === 'terrace' ? 0x626566 : 0x8a8880)
    if (base !== null && ['shade', 'tower', 'wing', 'podium', 'terrace'].includes(name))
      g.cap([...p].reverse(), base, 0x46423c)
    for (const [a, end, l, h] of panels) {
      const f = wall(g, a, end, 0),
        low = l || Math.min(ground(...a), ground(...end)) - 1.1
      skin(f, name, low, h)
      if (f.length < 1.34) continue
      const [u, v] = inAvenue(...a),
        [U, V] = inAvenue(...end)
      if (!l && h === 34 && u > -107 && u < -101 && Math.abs(u - U) < 0.01 && v < 509) {
        if (near) {
          f.plate(0x545451, f.m, (31 + low) / 2, 0.017, f.length, 31 - low)
          f.plate(0xcdb576, f.m, 31, 0.026, f.length, 0.18)
          for (let j = 1; j < f.length; j += 5.5) f.box(0xf3dfac, j, 33.75, 0.34, 1.28, 0.12, 0.31)
        }
        continue
      }
      const front = f.length > 3 && show(f, name, a, end)
      if (name === '823' && front) {
        // Use the pier between tree crowns, one bay south of the central lamp.
        const t = (f.length * 2) / 3,
          y = 30.45
        f.box(ink, t, y, 0.285, 1.38, 4.54, 0.59)
        if (lighting) panel(f, lighting, 'avenue823', t, y, 0.597, 1.32, 4.45)
        if (near)
          for (const side of [-1, 1]) f.box(0xad9972, t + side * 0.692, y, 0.589, 0.046, 4.56, 0.069)
      }
      if (front && !l) shop(f, name, ground, false, near)
      if (name === 'bremond' && U > u && v > 554 && near) {
        // A rusticated base below the arched side elevation. No inferred shop entrances.
        f.plate(0x8c7254, f.m, 22.86, 0.025, f.length, 1.14)
        f.box(limestone, f.m, 23.42, 0.075, f.length, 0.13, 0.19)
        for (let i = 1.6; i < f.length; i += 5.04) {
          f.box(0xb7976d, i, 24.51, 0.046, 0.4, 4.45, 0.155)
          f.box(pale, i, 26.62, 0.078, 0.55, 0.2, 0.23)
        }
      }
      if (['tower', 'wing', '823', 'upper', 'podium'].includes(name)) ribbons(f, name, low, h, near)
      else if (name === 'hall') municipal(f, low, near)
      else if (name === '816' && !l) lobby(f, low, near, u > -53 && Math.abs(v - 518) < 0.1)
      else if ((front || (name === 'bremond' && U > u && v > 554)) && h === roof && name !== '800')
        historic(f, name, roof, near)
      else if (name === 'shade' && near) {
        f.plate(0xd2c7a0, f.m, l + 0.075, 0.016, f.length, 0.041)
        for (let i = 1; i < f.length; i += 2.4) f.box(ink, i, l - 0.5, -0.57, 0.054, 0.075, 1.57, -0.73)
      } else if (name === '800' && !front && U > u) {
        for (let t = f.length - 2; t > 0; t -= 4.6) {
          const [x, , z] = f.at(t, 0, 0.1),
            base = ground(x, z) + 0.48
          if (base > 27.3) continue
          glass(f, t, (base + 28.62) / 2, 3.25, 28.62 - base, 0.05, 4, 0, ink)
          if (near) f.plate(ink, t, 28.68, 0.091, 3.52, 0.18)
        }
      } else if (!l && h > 30 && u > 23 && V < v && near) {
        for (let i = 2; i < f.length; i += 4.42) {
          const [x, , z] = f.at(i, 0, 0.05),
            floor = ground(x, z)
          f.plate(bronze, i, floor + 1.26, 0.046, 2.5, 2.84)
          f.box(ink, i, floor + 2.8, 0.15, 2.81, 0.17, 0.38)
          if (h > 33) glass(f, i, 30.91, 1.42, 1.58, 0.04, 2, 1)
        }
      }
    }
  }
  if (b.id === '733229') {
    for (const [x, z] of terraceColumns) {
      const y = ground(x, z) - 0.6
      g.box(ink, x, (28.75 + y) / 2, z, 0.32, 28.75 - y, 0.32, -0.306)
      if (near) g.box(0x79736b, x, y + 0.82, z, 0.44, 0.62, 0.44, -0.306)
    }
  }
  probeWindows(g, start, probe)
}
