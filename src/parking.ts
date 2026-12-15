import { Batch, type V } from './mesh'
import parking from './data/parking.json'
import type { World } from './world'
import { inLane } from './clearance'

// Follow the same triangle diagonal and the same road recess as the
// ten-metre ground mesh. Split each painted bar for the steep driveways.
export function parkingLines(world: World, ground: (x: number, z: number) => number) {
  const g = new Batch()
  const height = (x: number, z: number) => ground(x, z) - (inLane(world, x, z) ? 0.33 : 0.085)
  function surface(x: number, z: number) {
    const a = Math.floor(x / 10) * 10,
      b = Math.floor(z / 10) * 10
    const u = (x - a) / 10,
      v = (z - b) / 10
    const left = height(a, b + 10),
      right = height(a + 10, b)
    return (
      (u + v <= 1
        ? height(a, b) * (1 - u - v) + left * v + right * u
        : height(a + 10, b + 10) * (u + v - 1) + left * (1 - u) + right * (1 - v)) + 0.024
    )
  }
  for (const [x, z, angle, u, v, step, n] of parking.rows) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const at = (a: number, b: number): V => {
      const X = x + (u + a) * c - (v + b) * s,
        Z = z + (v + b) * c + (u + a) * s
      return [X, surface(X, Z), Z]
    }
    for (let i = 0; i <= n; i++) {
      const t = i * step
      for (let k = -5; k < 5; k++) {
        const a = k * 0.49
        g.quad(
          at(a, t - 0.049),
          at(a + 0.49, t - 0.049),
          at(a + 0.49, t + 0.049),
          at(a, t + 0.049),
          0xc7c4ad
        )
      }
    }
  }
  return g
}
