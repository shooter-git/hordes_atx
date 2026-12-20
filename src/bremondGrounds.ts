import { avenue } from './avenuePlan'
import { john, pierre, eugene, houston, history, porches } from './bremondPlan'
import { hash, random, type Batch, type V } from './mesh'
import type { Ground } from './lavacaDetails'

// The south approaches descend from lawns with short stair runs.
// Follow the relief at each end of every paving panel rather than
// stretching the stair slab down the hillside.
function path(g: Batch, ground: Ground, key: keyof typeof porches, reach: number) {
  const [u, v, , w, n, a, b] = porches[key]
  const point = (i: number, d: number): V => {
    const [x, z] = avenue(u + a * (n + i) + b * d, v + b * (n + i) - a * d)
    return [x, ground(x, z) + 0.059, z]
  }
  const half = Math.min(0.93, w / 2 - 0.14)
  for (let i = 0; i < reach; i += 0.72) {
    const j = Math.min(i + 0.709, reach)
    g.quad(
      point(i, -half),
      point(j, -half),
      point(j, half),
      point(i, half),
      i % 1.44 < 0.72 ? 0xc7bbaa : 0xc4b9ad
    )
  }
}

export function bremondGrounds(id: string, g: Batch, ground: Ground, near: boolean) {
  if (id !== john && id !== pierre && id !== eugene && id !== houston && id !== history) return
  const rnd = random(hash(id))
  function planting(u: number, v: number, U: number, V: number, r: number) {
    const n = Math.max(1, Math.ceil(Math.hypot(U - u, V - v) / (r * 1.09)))
    for (let j = 0; j < n; j++) {
      const f = (j + 0.5) / n
      const [x, z] = avenue(u + f * (U - u), v + f * (V - v))
      const h = ground(x, z)
      g.oval(
        j % 2 ? 0x3c592a : 0x485d2a,
        x,
        h + 0.28 * r,
        z,
        r,
        r * 0.88,
        r * 0.9,
        0.17,
        rnd() * 6,
        0.08,
        true
      )
      if (near)
        for (let k = 0; k < 3; k++) {
          const a = rnd() * Math.PI * 2
          const c = [0x5b711f, 0x496320, 0x69812d, 0x466421][Math.floor(rnd() * 4)]
          g.oval(
            c,
            x + 0.47 * r * Math.cos(a),
            h + r * (0.72 + rnd() * 0.16),
            z + 0.46 * r * Math.sin(a),
            0.576 * r,
            0.498 * r,
            0.522 * r,
            rnd(),
            a,
            0.19,
            true
          )
        }
    }
  }
  if (id === history) {
    // Two planted flanks to the three arches, leaving the center rail clear.
    for (const d of [-1, 1]) {
      planting(-440.21 + d * 2.86, 462.67, -440.21 + d * 2.95, 468.25, 0.58)
      planting(-440.21 + d * 6.1, 470.85, -440.21 + d * 10.37, 471.3, 0.72)
    }
  }
  if (id === john) {
    path(g, ground, 'johnSouth', 13.72)
    path(g, ground, 'johnEast', 6.65)
    planting(-426.1, 644.72, -421.3, 644.8, 0.77)
    planting(-416.6, 644.86, -411.33, 644.86, 0.73)
    planting(-407.04, 641.2, -406.95, 634.31, 0.83)
    planting(-405.18, 628.86, -405.29, 625.74, 0.69)
  }
  if (id === houston) path(g, ground, 'houston', 7.28)
  if (id === pierre) {
    path(g, ground, 'pierre', 13.76)
    planting(-449.55, 644.52, -444.12, 644.52, 0.61)
    planting(-442.11, 640.33, -442.17, 631.32, 0.6)
  }
  if (id === eugene) {
    path(g, ground, 'eugene', 11.22)
    planting(-481.32, 647.2, -477.01, 647.32, 0.61)
    planting(-472.06, 644.99, -467.64, 645, 0.76)
  }
  // OSM 149706994 is a cliff. Irregular ledges and undergrowth follow
  // the ridge between the two road surfaces. No new paved connection.
  if (id === pierre) {
    const ridge = [
      [-493.31, 666.26],
      [-485.5, 670.41],
      [-476.83, 672.26],
      [-446.19, 672.15],
      [-434.72, 671.34],
    ]
    for (let j = 1; j < ridge.length; j++) {
      const [u, v] = ridge[j - 1],
        [U, V] = ridge[j]
      const n = Math.ceil((U - u) / 1.28)
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n
        const a = u + t * (U - u),
          b = v + t * (V - v)
        const [x, z] = avenue(a, b)
        const top = ground(...avenue(a, b - 1.86)),
          bottom = ground(...avenue(a, b + 1.53))
        if (top - bottom < 0.28) continue
        const levels = near ? Math.ceil((top - bottom) * 1.43) : 1
        for (let h = 0; h < levels; h++) {
          const [px, pz] = avenue(a + (rnd() - 0.5) * 0.74, b + 0.68 - h * 0.21 + rnd() * 0.213)
          const r = near ? 0.42 + rnd() * 0.23 : 0.93
          // Keep the face embedded in the ground at every change of slope.
          g.oval(
            [0x74685a, 0x877d6d, 0x847868, 0x908372][Math.floor(rnd() * 4)],
            px,
            ground(px, pz) - 0.22,
            pz,
            1.06 + rnd() * 0.53,
            r,
            0.422,
            0.12,
            -0.306 + rnd() * 0.08,
            0.016,
            true
          )
        }
        if (near && rnd() > 0.34) {
          const r = 0.35 + rnd() * 0.43
          g.oval(0x52612e, x, ground(x, z) + 0.06, z, r, 0.55 * r, r, 0.14, rnd(), 0.2, true)
        }
      }
    }
  }
}
