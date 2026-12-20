import type { Building } from './world'
import type { Batch, V } from './mesh'
import { radial, type Face } from './frontage'
import { face, windows, type Ground } from './lavacaDetails'
import { lettering } from './rioLetters'
import { probeWindows } from './windowGrid'
import { ninthDetails } from './ninthDetails'
import type { Rect } from './ninthSouthPlan'
import {
  plans,
  groundPoint,
  align,
  ring,
  stages,
  stageLocal,
  stageY,
  pillars,
  edges,
  walls,
  casa,
  brick,
  bungalow,
  half,
  garage,
  office,
  annex,
  studio,
  court,
  isWestEighthSouth,
} from './westEighthSouthPlan'

const cream = 0xebe2c9,
  iron = 0x343535,
  rust = 0x804735,
  wood = 0x867057,
  glass = 0x314248,
  shadow = 0x504f49
export function westEighthSouth(
  b: Building,
  g: Batch,
  ground: Ground,
  near: boolean,
  probe = 0.5,
  light?: Batch
) {
  const id = b.id
  if (!isWestEighthSouth(id)) return
  const start = g.uv.length,
    { wing, roofs, stacks, porches, finish, trim, floor, tin } = plans[id]
  const { point, local, box, slab, skirt, roof, sash, door } = ninthDetails(
    b,
    g,
    ground,
    near,
    light,
    plans[id],
    groundPoint,
    align,
    ring,
    { noVent: true, seams: id === half || id === bungalow || id === annex }
  )
  const timber = id === half || id === bungalow || id === annex
  function blind(f: Face, x: number, y: number, w: number, depth = 0.47) {
    const n = id === office ? 1 : near ? Math.ceil(w / 0.228) : 4
    for (let i = 0; i < n; i++) {
      const u = x - w / 2 + ((i + 0.5) * w) / n,
        c = id === office ? 0x1c503e : i % 2 ? 0xf4d79e : 0xe8b978
      f.box(c, u, y - 0.104, depth / 2, w / n, 0.034, Math.hypot(depth, 0.268), Math.atan(0.268 / depth))
      f.plate(c, u, y - 0.328, depth, w / n, 0.182)
      if (near && id === casa) radial(f, c, u, y - 0.408, depth, (w / n) * 0.5, 0.058)
    }
  }
  function pane(f: Face, x: number, y: number, w: number, h: number, n = 1) {
    const c = id === annex ? trim : id === casa ? 0x877057 : cream
    f.plate(shadow, x, y + h / 2, 0.02, w + 0.19, h + 0.22)
    f.plate(c, x, y + h / 2, 0.031, w + 0.122, h + 0.153)
    windows(f, glass, x, w, y, y + h, 0.047, n, 1, 124)
    f.plate(c, x, y + h / 2, 0.068, w, 0.069)
    for (let i = 1; i < n; i++) f.plate(c, x - w / 2 + (i * w) / n, y + h / 2, 0.067, 0.086, h)
    f.box(id === casa ? trim : c, x, y - 0.088, 0.069, w + 0.195, 0.103, 0.156)
    if (!near) return
    if (id === casa || id === brick) {
      for (let i = 1; i < 6; i++) if (i !== 3) f.plate(c, x, y + (h * i) / 6, 0.058, w, 0.021)
      for (let j = 0; j < n; j++)
        for (let k = 1; k < 4; k++)
          f.plate(c, x - w / 2 + ((j + k / 4) * w) / n, y + h / 2, 0.059, 0.021, h)
    }
    for (const side of [-1, 1])
      f.box(c, x + side * (w / 2 + 0.042), y + h / 2, 0.079, 0.081, h + 0.177, 0.086)
  }
  function shutter(f: Face, x: number, y: number, w: number) {
    f.box(shadow, x, y + 1.119, 0.025, w + 0.216, 2.341, 0.101)
    for (let k = 0; k < 5; k++)
      f.plate(id === garage ? 0x89918c : 0xcbbda0, x, y + 0.239 + k * 0.433, 0.086, w, 0.417)
    for (let k = 0; k < 4; k++) f.plate(iron, x + (w * (k - 1.5)) / 4, y + 1.989, 0.097, w * 0.192, 0.131)
    if (near)
      for (let k = 0; k < 3; k++) f.plate(wood, x + ((k - 1) * w) / 4, y + 1.086, 0.093, 0.019, 2.158)
  }
  function casaOpenings(f: Face, k: number, i: number) {
    if (k === 0) {
      if (i === 2) {
        // Recessed entrance below the perforated parapet.
        const x = 3.78
        f.box(cream, x, 22.825, 0.061, 1.132, 2.417, 0.14)
        windows(f, glass, x, 0.848, 22.829, 23.888, 0.137, 1, 1, 61)
        f.plate(cream, x, 23.125, 0.142, 0.883, 0.077)
        for (const s of [-1, 1]) f.plate(0x544436, x + s * 0.202, 22.261, 0.141, 0.29, 0.778)
        pane(f, 5.63, 22.487, 1.446, 1.226, 2)
        pane(f, 5.63, 25.163, 1.034, 1.747)
        blind(f, 5.63, 23.948, 1.763)
        pane(f, x, 25.162, 0.978, 1.722)
        f.box(finish, x, 24.963, 0.54, 2.077, 0.602, 0.225)
        for (let a = 0; a < 7; a++)
          for (let j = 0; j < 2; j++)
            f.plate(0x695535, x - 0.797 + a * 0.265, 24.835 + j * 0.241, 0.657, 0.149, j ? 0.119 : 0.241)
        f.box(trim, x, 25.296, 0.554, 2.169, 0.122, 0.295)
      } else if (!i || i === 3) {
        const xs = !i ? [1.48, 4.28, 7.74, 9.23] : [1.26, 4.17, 7.47, 10.12]
        for (const x of xs)
          for (const y of [22.41, 25.184])
            if (i !== 3 || x !== 7.47 || y > 24) pane(f, x, y, 1.114, 1.565)
        if (i === 3) door(f, 7.424, floor)
      } else {
        for (const x of [1.653, 5.85, 8.835, 12.546]) pane(f, x, 25.18, 1.463, 1.834, 2)
        for (const x of [1.722, 12.784]) pane(f, x, 22.376, 1.583, 1.606, 2)
      }
    } else if (k === 1) {
      if (i === 2) {
        const x = f.m
        pane(f, x, 22.667, 2.818, 1.232, 3)
        pane(f, x, 25.321, 2.675, 1.872, 3)
        f.box(trim, x, 24.378, 0.14, 3.686, 0.331, 0.298)
        for (let j = -4; j <= 4; j++) f.box(wood, x + j * 0.453, 24.445, 0.314, 0.078, 0.124, 0.437)
        blind(f, x, 24.197, 3.151, 0.645)
        f.plate(trim, x, 25.193, 0.032, f.length, 0.124)
      } else if (i === 3) for (const y of [22.457, 25.211]) pane(f, f.m, y, 1.114, 1.649)
    } else if (i !== 3) {
      const n = i === 1 ? 3 : 1
      for (let j = 0; j < n; j++) {
        const x = (f.length * (j + 0.5)) / n,
          w = f.length / n - 0.366
        pane(f, x, 22.408, w, 1.491, 2)
        blind(f, x, 24.071, w + 0.194)
      }
      f.box(trim, f.m, 24.642, 0.172, f.length, 0.19, 0.327)
      for (let x = 0.179; x < f.length; x += 0.412) f.box(wood, x, 24.653, 0.331, 0.086, 0.091, 0.522)
    }
  }
  function brickOpenings(f: Face, k: number, i: number) {
    if (!k) {
      if (i === 2) {
        door(f, 4.189, floor, '802')
        for (const t of [1.61, 5.814]) pane(f, t, 22.713, 1.24, 1.421, 1)
      } else if (!i) {
        door(f, 2.45, floor)
        for (const t of [4.54, 7.856]) pane(f, t, 22.834, 1.582, 1.402, 2)
      } else {
        const xs = i === 1 ? [11.655, 14.07, 16.044] : [2.41, 6.49, 8.824, 15.359]
        for (const t of xs) pane(f, t, 22.749, 1.493, 1.433, 2)
      }
    } else if (k === 1 && i === 2) pane(f, f.m, 22.635, 2.759, 1.78, 3)
    else if (k === 2 && i === 1) for (const t of [1.568, 4.524, 7.722]) pane(f, t, 22.726, 1.79, 1.435, 2)
    else if (k === 3 && i === 2) shutter(f, f.m, ground(...point(-739.9, 510.71)) + 0.051, 2.055)
  }
  function openings(f: Face, k: number, i: number) {
    if (id === casa) return casaOpenings(f, k, i)
    if (id === brick) return brickOpenings(f, k, i)
    if (id === half || id === bungalow) {
      if (!k) {
        if (!i) door(f, id === half ? 6.14 : 5.46, floor, id === half ? '' : '803')
        if (i === 2) {
          if (id === bungalow) door(f, 6.743, floor)
          for (const t of [1.612, 4.088]) sash(f, t, floor + 0.648, 1.434, 1.471, 2)
        }
        if (i === 1 || i === 3)
          for (const t of [1.388, 4.33, 7.43, 9.792])
            sash(f, t, floor + 0.599, id === half ? 1.093 : 1.5, 1.817, id === half ? 1 : 2)
      } else if (!i) sash(f, f.m, floor + 0.532, 2.591, 1.804, 3)
      else if (i === 3) sash(f, f.m, floor + 0.681, 1.096, 1.633)
    } else if (id === office) {
      if (!k && i === 0) {
        windows(f, glass, f.m, 3.31, 15.734, 18.071, 0.038, 3, 1, 12)
        for (let j = -1; j <= 1; j++) f.box(wood, f.m + j * 1.03, 16.93, 0.079, 0.068, 2.514, 0.084)
      } else if (i === 1 && !k) {
        for (const t of [1.873, 4.77, 8.426, 11.652, 15.3, 18.09, 21.56])
          if (t === 8.426 || t === 18.09) door(f, t, floor + 0.079)
          else pane(f, t, 16.314, 1.884, 1.516, 2)
      } else if (i === 3 && !k) for (let j = 0; j < 6; j++) pane(f, 6.1 + 3.08 * j, 16.471, 1.583, 1.246)
      else if (k && i !== 1 && i !== 2) pane(f, f.m, 16.779, 1.147, 0.914)
    } else if (id === annex) {
      if (i === 0) door(f, 1.903, floor)
      if (i === 1) {
        pane(f, 1.681, 16.83, 2.435, 1.463, 3)
        door(f, 3.66, 16.246)
        pane(f, 1.743, 19.634, 2.156, 1.739, 2)
      }
      if (i !== 1) {
        const xs = i === 3 ? [1.39, 4.378, 7.645] : [1.309, 4.49]
        for (const x of xs) {
          if (i !== 0 || x > 3) pane(f, x, 19.632, 1.328, 1.578)
          pane(f, x, 16.921, 1.314, 1.434)
        }
      }
    } else if (id === studio) {
      if (i === 2 && k === 0) {
        door(f, 3.715, floor)
        for (const t of [1.332, 5.977]) pane(f, t, 22.351, 1.425, 1.519, 2)
      } else if ((!k && i !== 1) || (k && i !== 3))
        pane(f, f.m, k ? 22.069 : 22.257, 1.547, k ? 1.339 : 1.523, 2)
    } else if (id === garage || id === court) {
      if (i === 1) shutter(f, f.m, floor + 0.021, id === garage ? 2.713 : 4.515)
      else if (i !== 3) pane(f, f.m, floor + 1.367, 1.231, 0.534, 2)
    } else if (!i) door(f, f.m, floor)
    else if (i === 1 || i === 3) pane(f, f.m, floor + 1.199, 0.878, 0.513, 2)
  }
  function material(f: Face, h: number, y: number) {
    if (!near) return
    if (id === brick) {
      for (let k = 0; y + 0.064 + k * 0.082 < h - 0.012; k++) {
        const z = y + 0.064 + k * 0.082
        f.plate(0xbb9881, f.m, z, 0.004, f.length, 0.009)
        if (k % 2 === 0)
          for (let t = 0.154 + 0.12 * (k % 4); t < f.length; t += 1.061)
            f.plate(
              [0x854739, 0x9d6455, 0x995542][(Math.floor(t) + k) % 3],
              t,
              z - 0.04,
              0.006,
              0.196,
              0.065
            )
      }
    } else if (timber)
      for (let z = y + 0.104; z < h - 0.013; z += 0.124) f.plate(0xb4a48d, f.m, z, 0.008, f.length, 0.012)
    for (const x of [0.072, f.length - 0.072])
      f.plate(id === brick ? rust : trim, x, (y + h) / 2, 0.014, 0.137, h - y)
    f.box(id === casa ? 0xd5ae69 : trim, f.m, h - 0.13, 0.066, f.length, 0.157, 0.172)
  }
  function body(r: Rect, h: number, k: number) {
    const p = ring(id, r),
      sill = id === annex ? 16.237 : floor
    g.cap(p, h - 0.001, shadow)
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i)
      f.plate(id === casa ? 0xc69e60 : shadow, f.m, (sill + 12) / 2, 0, f.length, sill - 12)
      f.plate(finish, f.m, (sill + h) / 2, 0, f.length, h - sill)
      f.plate(id === casa ? finish : 0xa29481, f.m, sill - 0.192, 0.017, f.length, 0.391)
      material(f, h, sill)
      openings(f, k, i)
    }
  }
  function deck(r: Rect, k: number) {
    const floating = id === annex
    if (!floating) slab(r, floor - 0.118, 3.24, id === brick ? rust : id === casa ? finish : wood)
    slab(r, floor, 0.178, id === casa ? 0xf3eddf : id === brick ? 0xa3a19a : 0xa29685)
    const front = floating ? 1 : id === casa ? (k ? 3 : 2) : id === brick ? (k ? 0 : 2) : k ? 2 : 0
    for (const [a, b, i] of edges(id, r)) {
      if (i === (front + 2) % 4 || (id === casa && !k) || (i === 3 && !k && timber && !floating)) continue
      const f = local(...a, ...b)
      if (f.length < 0.05) continue
      const c = id === brick ? cream : floating ? iron : trim
      if (id === bungalow && !k && i === front) {
        f.box(finish, f.m, floor + 0.36, -0.142, f.length, 0.732, 0.321)
        f.box(trim, f.m, floor + 0.751, -0.142, f.length, 0.096, 0.359)
        continue
      }
      for (const y of [0.123, 0.84]) f.box(c, f.m, floor + y, -0.059, f.length, 0.062, 0.076)
      for (let t = 0.101; t < f.length - 0.071; t += near ? 0.144 : 0.288) {
        if (near) f.box(c, t, floor + 0.479, -0.058, id === brick ? 0.093 : 0.044, 0.723, 0.058)
        else f.plate(c, t, floor + 0.482, -0.047, 0.064, 0.718)
      }
    }
  }
  function flights() {
    for (const q of stages)
      if (q.id === id) {
        const f = local(...stageLocal(q, 0, 0), ...stageLocal(q, 1, 0))
        const floating = id === annex,
          marble = id === casa && q.side === 2
        const c = marble ? 0xece6d9 : floating ? 0x937d68 : id === brick ? 0xaaa49a : 0x98948a,
          d = q.d / q.n
        for (let j = 0; j < q.n; j++) {
          const y = stageY(q, j),
            h = floating ? 0.102 : y - q.y + 0.314
          f.box(c, 0, y - h / 2, d * (j + 0.5), q.w, h, d)
          if (near) f.box(marble ? 0xfffbec : cream, 0, y - 0.014, d * (j + 1), q.w + 0.019, 0.028, 0.051)
        }
        const rise = floor - q.y,
          L = Math.hypot(rise, q.d),
          pitch = Math.atan(rise / q.d)
        for (const t of [-q.w / 2, q.w / 2]) {
          if (marble) {
            f.box(finish, t, floor - 0.724, 0.188, 0.331, 1.368, 0.471)
            f.box(cream, t, floor - 0.014, 0.188, 0.409, 0.079, 0.515)
            continue
          }
          const c = id === brick ? 0x745147 : iron
          if (floating) f.box(wood, t, floor - rise / 2 - 0.092, q.d / 2, 0.092, 0.252, L, pitch)
          f.box(c, t, floor - rise / 2 + 0.854, q.d / 2, 0.061, 0.056, L + 0.06, pitch)
          const n = near ? q.n : 2
          for (let j = 0; j <= n; j++)
            f.box(
              c,
              t,
              floor - (rise * j) / n + 0.383,
              (q.d * j) / n,
              j === 0 || j === n ? 0.055 : 0.027,
              0.932,
              0.039
            )
        }
      }
  }
  function columns() {
    for (const [u, v] of pillars[id] ?? []) {
      const high =
        id === brick
          ? 24.8
          : id === office
            ? 18.39
            : id === annex
              ? 18.85
              : id === casa
                ? 24.052
                : id === half
                  ? 19.62
                  : 19.514
      const low = id === office || id === annex ? ground(...point(u, v)) - 0.12 : floor
      const w = id === brick ? 0.449 : id === casa ? 0.22 : 0.195
      box(id === brick ? rust : id === office ? finish : trim, u, v, (low + high) / 2, w, w, high - low)
      box(id === brick ? cream : finish, u, v, high - 0.149, w + 0.15, w + 0.15, 0.139)
      if (id === brick && near) {
        for (let y = low + 0.084; y < high - 0.18; y += 0.083)
          box(0xb88c72, u, v, y, w + 0.009, w + 0.009, 0.011)
        for (const t of [-1, 1]) {
          box(cream, u + 0.231, v + t * 0.127, high - 0.453, 0.036, 0.055, 0.531)
          box(cream, u + t * 0.119, v - 0.231, high - 0.453, 0.044, 0.038, 0.531)
        }
      }
    }
  }
  function suspended(r: Rect, y: number, h: number) {
    slab(r, y + 0.144, 0.144, shadow)
    slab(r, h, 0.163, tin)
    const p = ring(id, r)
    for (let i = 0; i < 4; i++) {
      const f = face(g, p, i)
      f.plate(finish, f.m, (y + h) / 2, 0, f.length, h - y)
      f.plate(trim, f.m, h - 0.124, 0.031, f.length, 0.134)
      if (id === office) {
        if (i === 0) {
          pane(f, 3.547, 19.186, 1.439, 1.502)
          blind(f, 3.547, 20.99, 1.634)
        }
        if (i === 1 || i === 3)
          for (let j = 0; j < 6; j++) {
            const x = 1.948 + 4.048 * j
            pane(f, x, 19.342, 1.396, 1.266)
            if (i === 1) blind(f, x, 20.944, 1.541)
          }
        if (i === 2) pane(f, 4.26, 19.37, 1.619, 1.21, 2)
      } else {
        if (i === 1) for (let j = 0; j < 3; j++) pane(f, 1.164 + j * 2.116, 19.619, 1.46, 1.731, 2)
        if (i === 0 || i === 2) pane(f, 2.39, 19.632, 1.29, 1.698)
        material(f, h, y)
      }
    }
  }
  function upper() {
    for (const [k, [r, y, h]] of stacks.entries()) {
      if (id === annex || id === office) {
        suspended(r, y, h)
        continue
      }
      const [w, n, e, s] = r
      if (id === casa && k === 3) continue
      const chimney = (id === brick && k === 2) || (id === casa && k === 1)
      slab(r, h, h - y, chimney ? (id === brick ? rust : finish) : trim)
      if (chimney) {
        slab([w - 0.04, n - 0.04, e + 0.04, s + 0.04], h, 0.124, id === brick ? iron : 0xdcaf69)
        continue
      }
      if (id === casa && k === 0) {
        const f = local(w, s, e, s)
        for (let x = 0.162; x < f.length; x += 0.436)
          f.box(wood, x, h - 0.114, 0.145, 0.092, 0.119, 0.367)
        for (const i of [0, 1, 2]) {
          const a = face(g, ring(id, r), i)
          for (const q of [0.114, 0.91]) a.box(iron, a.m, h + q, 0, a.length, 0.044, 0.059)
          for (let x = 0.088; x < a.length; x += near ? 0.135 : 0.345)
            a.plate(iron, x, h + 0.474, 0, 0.027, 0.884)
        }
      }
      if (id === brick && k === 1) {
        for (const u of [w + 0.226, e - 0.226]) {
          const gy = ground(...point(u, n + 0.146))
          box(iron, u, n + 0.146, (gy + y) / 2, 0.078, 0.078, y - gy)
        }
      }
    }
  }
  // The survey apron ends at the roof edge. Carry concrete to the
  // recessed downstairs walls, retaining the fall to the west.
  function apron([w, n, e, s]: Rect) {
    const nx = Math.ceil((e - w) / 1.04),
      nz = Math.ceil((s - n) / 1.04)
    function p(i: number, j: number): V {
      const [x, z] = point(w + ((e - w) * i) / nx, n + ((s - n) * j) / nz)
      return [x, ground(x, z) + 0.048, z]
    }
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++)
        g.quad(p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), i % 4 === 0 ? 0x878478 : 0x89867b)
  }
  // Round caps on each plane of the tiled hips at 800. Clip the ends to
  // the two hips on either side of the face instead of overlaying a grid.
  function tileCourses() {
    if (!near) return
    for (const [r, c, y, h] of roofs) {
      const low = ring(id, r),
        high = ring(id, c)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4,
          f = face(g, low, i),
          [x, z] = low[i],
          L = f.length
        const dx = (low[j][0] - x) / L,
          dz = (low[j][1] - z) / L
        const along = (k: number) => (high[k][0] - x) * dx + (high[k][1] - z) * dz
        const a = along(i),
          b = along(j),
          d = (high[i][0] - x) * dz - (high[i][1] - z) * dx
        for (let k = 0, t = 0.131; t < L - 0.091; t += 0.246, k++) {
          const m = t < a ? t / a : t > b ? (L - t) / (L - b) : 1
          if (m < 0.074) continue
          const Y = y + (h - y) * m,
            p = f.at(t, y + 0.025, 0),
            q = f.at(t, Y + 0.025, -d * m)
          g.quad(
            f.at(t - 0.054, y + 0.004, 0),
            p,
            q,
            f.at(t - 0.054, Y + 0.004, -d * m),
            k % 5 ? 0xbf6847 : 0xc47755
          )
          g.quad(
            p,
            f.at(t + 0.054, y + 0.004, 0),
            f.at(t + 0.054, Y + 0.004, -d * m),
            q,
            k % 7 ? 0x90432e : 0x85412f
          )
        }
      }
    }
  }
  function details() {
    if (id === casa) {
      tileCourses()
      // 2024 east view. The canopy has a dipped edge on either
      // side of its central arch. Its brackets project over the steps.
      const f = local(-730.29, 542.15, -730.29, 531.48)
      const y = (t: number) =>
        24.31 + (0.371 * (1 + Math.cos(Math.PI * Math.min(1, Math.abs(t / 0.841))))) / 2
      const count = near ? 24 : 12
      for (let j = 0; j < count; j++) {
        const a = 2.599 + (2.362 * j) / count,
          b = a + 2.362 / count,
          Y = y(a - 3.78),
          H = y(b - 3.78)
        for (const d of [0, -0.179])
          g.quad(
            f.at(a, Y + d, 0),
            f.at(a, Y + d, 1.646),
            f.at(b, H + d, 1.646),
            f.at(b, H + d, 0),
            d ? cream : trim
          )
        g.quad(
          f.at(a, Y, 1.646),
          f.at(a, Y - 0.179, 1.646),
          f.at(b, H - 0.179, 1.646),
          f.at(b, H, 1.646),
          trim
        )
      }
      for (const x of [2.896, 4.664]) {
        f.box(wood, x, 23.858, 0.274, 0.107, 0.723, 0.121)
        f.box(wood, x, 24.066, 0.704, 0.132, 0.109, 1.112, -0.469)
      }
      f.box(iron, 3.78, 24.063, 0.824, 0.107, 0.356, 0.134)
      f.plate(0xffcb76, 3.78, 24.114, 0.907, 0.13, 0.242, light ?? g)
      if (near)
        for (const side of [-1, 1]) {
          const [x, , z] = f.at(3.78 + side * 0.967, floor, 1.468)
          g.cyl(0x997757, x, floor + 0.154, z, 0.136, 0.299, 0, 0, 8)
          g.cyl(0xb1936c, x, floor + 0.32, z, 0.161, 0.056, 0, 0, 8)
          g.oval(0x546537, x, floor + 0.418, z, 0.164, 0.147, 0.158, 0.2, 0.3, 0.2, true)
        }
      lettering(f, '800', 3.78, 24.568, 1.657, 0.094, iron)
    } else if (id === brick || id === bungalow || id === half) {
      const j = id === brick ? 2 : 1,
        idx = id === brick ? 2 : 0
      const [r, , y, h] = roofs[j],
        f = face(g, ring(id, r), idx)
      if (id === brick) {
        const L = f.length
        // A pale infill and quartered oculus behind the dark fly rafters.
        for (let j = 0; j < 24; j++) {
          const w = (L * (24 - j)) / 24
          f.plate(cream, f.m, y + ((h - y) * (j + 0.47)) / 24, 0.036, w, (h - y) / 24 + 0.006)
        }
        radial(f, 0x604d45, f.m, y + 0.739, 0.057, 0.391, 0.391)
        radial(f, glass, f.m, y + 0.739, 0.063, 0.313, 0.313)
        for (const t of [-0.126, 0, 0.126]) {
          f.plate(wood, f.m + t, y + 0.739, 0.069, 0.026, 0.558)
          f.plate(wood, f.m, y + 0.739 + t, 0.069, 0.558, 0.026)
        }
        f.box(0x686964, f.m, y - 0.094, 0.082, L, 0.189, 0.172)
      } else {
        radial(f, trim, f.m, y + 0.286, 0.036, 0.432, 0.361, true)
        radial(f, shadow, f.m, y + 0.286, 0.044, 0.389, 0.317, true)
        for (const t of [0.263, f.m, f.length - 0.263])
          f.box(trim, t, y - 0.091, 0.146, 0.121, 0.233, 0.423)
      }
    }
  }
  function borders() {
    for (const [w, n, e, s] of walls[id] ?? []) {
      const axis = e - w > s - n
      const f = axis ? local(w, (n + s) / 2, e, (n + s) / 2) : local((w + e) / 2, n, (w + e) / 2, s)
      const count = Math.ceil(f.length / 1.53)
      for (let j = 0; j < count; j++) {
        const q = (f.length * (j + 0.5)) / count,
          [x, , z] = f.at(q, 0, 0),
          h = ground(x, z),
          W = f.length / count
        if (id === brick) {
          f.box(0x4b5836, q, h + 0.291, 0, W, 0.72, 0.53)
          if (near)
            for (let k = -2; k <= 2; k++)
              g.oval(
                k % 2 ? 0x526437 : 0x647645,
                ...f.at(q + W * k * 0.191, h + 0.621, 0.02),
                0.328,
                0.235,
                0.319,
                0.188,
                k,
                0.077,
                true
              )
        } else {
          f.box(0xac9980, q, h + 0.121, 0, W, 0.457, 0.232)
          f.box(iron, q - W / 2, h + 0.755, 0, 0.059, 1.362, 0.065)
          for (const y of [0.467, 1.221])
            if (near) f.box(iron, q, h + y, 0, W, 0.034, 0.048)
            else f.plate(iron, q, h + y, 0, W, 0.045)
          const bars = near ? 10 : 5
          for (let i = 0; i < bars; i++) {
            const t = q + W * (i / bars - 0.5)
            if (near) f.box(iron, t, h + 0.83, 0, 0.021, 1.076, 0.021)
            else f.plate(iron, t, h + 0.83, 0, 0.041, 1.076)
            if (near) f.box(iron, t, h + 1.361, 0, 0.059, 0.059, 0.042, 0, 0.785)
          }
        }
      }
    }
  }
  skirt()
  if (id === office) apron([-803.63, 538.72, -779.36, 541.28])
  if (id === annex) apron([-774.71, 543.31, -768.1, 547.31])
  if (id === brick) apron([-740.09, 509.38, -734.1, 511.91])
  for (const [i, [r, h]] of wing.entries()) body(r, h, i)
  for (const [i, R] of roofs.entries()) roof(R, i)
  upper()
  for (const [i, r] of porches.entries()) deck(r, i)
  columns()
  details()
  flights()
  borders()
  probeWindows(g, start, probe)
}
