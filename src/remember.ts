/**
 * A height function that keeps its latest answers. Neighbouring pieces of
 * paving share their corners, so most points are asked for several times.
 */
export function remember(height: (x: number, z: number) => number, size = 1 << 15) {
  const xs = new Float64Array(size).fill(NaN),
    zs = new Float64Array(size),
    ys = new Float64Array(size)
  return (x: number, z: number) => {
    const i = ((Math.imul(x * 4096, 73856093) ^ Math.imul(z * 4096, 19349663)) >>> 9) & (size - 1)
    if (xs[i] === x && zs[i] === z) return ys[i]
    const y = height(x, z)
    xs[i] = x
    zs[i] = z
    return (ys[i] = y)
  }
}
