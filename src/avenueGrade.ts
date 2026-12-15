import fit from './data/avenueGrade.json'

// Smoothed class 2 correction, in centimetres. The outer samples are
// zero so the local mesh blends continuously into the 10 m grid.
export function avenueGrade(x: number, z: number, y: number) {
  if (
    x < fit.x ||
    z < fit.z ||
    x >= fit.x + fit.step * (fit.cols - 1) ||
    z >= fit.z + fit.step * (fit.rows - 1)
  )
    return y
  const a = (x - fit.x) / fit.step,
    b = (z - fit.z) / fit.step
  const i = Math.floor(a) + Math.floor(b) * fit.cols
  const u = a % 1,
    v = b % 1,
    q = fit.cm
  const p = i + fit.cols
  return y + ((q[i] * (1 - u) + q[i + 1] * u) * (1 - v) + (q[p] * (1 - u) + q[p + 1] * u) * v) * 0.01
}
