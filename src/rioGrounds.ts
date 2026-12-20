import { avenue } from './avenuePlan'
import { wall } from './frontage'
import { at, iron, sand, pearl, type Ground } from './lavacaDetails'
import { gilfillan, martin, rioPorches, sayers, hotel, seven } from './rioPlan'
import { hash, random, type Batch } from './mesh'

export function rioGrounds(id: string, g: Batch, ground: Ground, near: boolean) {
  const rnd = random(hash(id))
  function border(u: number, v: number, U: number, V: number, r: number) {
    const count = Math.ceil(Math.hypot(U - u, V - v) / r)
    for (let i = 0; i < count; i++) {
      const t = (i + 0.5) / count,
        [x, z] = avenue(u + t * (U - u), v + t * (V - v))
      const y = ground(x, z)
      g.oval(
        i % 2 ? 0x40522b : 0x384a28,
        x,
        y + r * 0.576,
        z,
        r,
        r * 0.895,
        r * 0.941,
        0,
        rnd() * 4,
        0.031,
        true
      )
      if (near)
        for (let j = 0; j < 3; j++)
          g.oval(
            j === 2 ? 0x617337 : 0x545f30,
            x + r * (rnd() - 0.5),
            y + r * (1 + 0.13 * rnd()),
            z + r * (rnd() - 0.5),
            r * 0.56,
            r * 0.517,
            r * 0.499,
            rnd(),
            rnd() * 5,
            0.3,
            true
          )
    }
  }
  if (id === hotel) {
    border(-680, 766.81, -672, 766.88, 0.419)
    return
  }
  if (id === seven) {
    border(-700.43, 687.71, -700.52, 696.29, 0.482)
    border(-685.19, 684.59, -660.39, 684.68, 0.406)
    return
  }
  if (id !== martin && id !== gilfillan && id !== sayers) return
  const [u, v, y, w, n, a, b, toe] = rioPorches[id],
    f = wall(
      g,
      avenue(u - (b * w) / 2, v + (a * w) / 2),
      avenue(u + (b * w) / 2, v - (a * w) / 2),
      0
    )
  const count = Math.round((y - toe) / 0.169),
    d = n / count,
    rise = (y - toe) / count
  const terra = id === sayers
  for (let i = 0; i < count; i++) {
    const top = y - i * rise
    f.box(
      terra ? 0x994c3b : sand,
      f.m,
      (top + toe) / 2 - 0.39,
      (i + 0.5) * d,
      w,
      top - toe + 0.78,
      d + 0.004
    )
    if (near)
      f.box(terra ? 0xb86b52 : pearl, f.m, top - 0.037, (i + 1) * d, w + 0.061, 0.072, 0.092)
  }
  for (const sign of [-1, 1]) {
    const t = f.m + sign * (w / 2 + 0.129)
    if (terra) {
      f.box(0xc8874d, t, (toe + y) / 2, 1.112, 0.408, 2.14, 2.47)
      f.box(pearl, t, y + 0.32, 1.114, 0.484, 0.109, 2.62)
    } else {
      const h = Math.hypot(n, y - toe)
      f.box(iron, t, (y + toe) / 2 + 0.893, n * 0.5, 0.074, 0.083, h, Math.atan2(y - toe, n))
      for (const j of [0, 0.5, 1])
        f.box(iron, t, y + 0.411 - j * (y - toe), j * n, 0.064, 1.006, 0.073)
    }
  }
  if (id === martin) {
    border(-636.69, 651.7, -632.3, 651.73, 0.667)
    border(-627.72, 652.07, -621.48, 652.14, 0.724)
    for (const x of [-632.19, -628.37]) {
      const y = ground(...avenue(x, 654.43))
      g.box(sand, ...at(x, 654.43, y + 0.44), 0.419, 0.932, 0.404, -0.306)
      g.box(pearl, ...at(x, 654.43, y + 0.901), 0.586, 0.145, 0.577, -0.306)
      g.oval(0x56612e, ...at(x, 654.43, y + 1.245), 0.441, 0.435, 0.437, 0.07, 0.3, 0.039, true)
    }
  } else if (id === gilfillan) {
    border(-647.98, 576.01, -643.07, 576.04, 0.969)
    border(-638.99, 576.12, -631.28, 576.14, 0.89)
    for (let j = 0; j < 2; j++) {
      const start = j ? -639.1 : -648.59
      for (let i = 0; i < 8; i++) {
        const x = start + i * 0.986,
          Y = ground(...avenue(x, 574.931))
        g.box(0x96907f, ...at(x, 574.931, Y + 0.096), 0.97, 0.744, 0.36, -0.306)
        g.box(sand, ...at(x, 574.931, Y + 0.491), 0.988, 0.073, 0.468, -0.306)
      }
    }
  } else {
    border(-689.53, 573.26, -689.47, 577.02, 0.94)
    border(-689.31, 584.39, -689.32, 587.35, 0.831)
  }
}
