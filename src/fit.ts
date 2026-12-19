// Glove sculpt in palm coordinates. The hand and its cuff share one
// boundary and follow the same deformation before final mirroring.
export type Fit = 'palm' | 'long' | 'wide' | 'low'

export type SupportFit = Exclude<Fit, 'palm'>
export const supportFits = new Map<string, Fit>([
  ['Pistol', 'palm'],
  ['Shotgun', 'wide'],
  ['Rifle', 'long'],
  ['Scoped rifle', 'long'],
  ['Crossbow', 'long'],
  ['Nail gun', 'low'],
  ['Revolver', 'palm'],
  ['Flare gun', 'palm'],
  ['Compound bow', 'palm'],
  ['Lever-action', 'long'],
  ['Double-barrel', 'long'],
])

// Half extents of the space inside the glove, then the offset of the palm
// along its contact normal. All measurements are local to the artwork.
const profiles = {
  palm: { width: 0.029, depth: 0.04, offset: 0 },
  wide: { width: 0.056, depth: 0.035, offset: 0.00335 },
  long: { width: 0.034, depth: 0.035, offset: 0.0031 },
  low: { width: 0.034, depth: 0.03, offset: 0.0041 },
}
export function supportOffset(fit: SupportFit, lower: number, away: number): [number, number, number] {
  const depth = { low: 0.183, wide: 0.383, long: 0.3 }[fit]
  const drop = fit === 'low' ? 0.102 + 0.103 * Math.min(1, lower * 3) : 0
  const shift = { low: 0, long: -0.026, wide: 0.037 }[fit]
  return [-away * 0.064, -drop - lower * 0.25, -depth + away * shift]
}

export function finger(fit: Fit, i: number) {
  const { width: a, depth: b } = profiles[fit]
  const pad = [0.0127, 0.013, 0.0124, 0.0107][i]
  const x = a + pad
  const z = b + pad
  const length = [0.97, 1, 0.9, 0.75][i]
  const curve = pad + 0.0038
  const arc = (j: number) => [
    a + Math.cos((j * Math.PI) / 8) * curve,
    -b - Math.sin((j * Math.PI) / 8) * curve,
  ]
  return [
    [x + 0.002, 0.011],
    [x + 0.005, 0.001],
    [x + 0.006, -0.01],
    [x + 0.005, -b * 0.63],
    [x + 0.004, -b * 0.85],
    arc(0),
    arc(1),
    arc(2),
    arc(3),
    arc(4),
    [a - 0.012 * length, -z - 0.0025],
    [a - 0.026 * length, -z - 0.001],
    [a - 0.039 * length, -z],
    [a - 0.047 * length, -z + 0.001],
    [a - 0.051 * length, -z + 0.002],
    [a - 0.052 * length, -z + 0.0023],
  ]
}
export function fitLeather(fit: Fit, pos: number[], panels: number[]) {
  const main = fit === 'palm'
  const { width: a, depth: b, offset } = profiles[fit]
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    const panel = panels[i / 3] ?? 3
    if (panel === 2 && main) {
      x *= 1.19
      z *= 1.32
    }
    if (panel === 0) {
      x += a - 0.023
      if (x < a + 0.011) x = a + 0.0007 + 0.0103 * Math.exp((x - a - 0.011) / 0.0103)
    }
    // Leather flattens where the pads meet the surface. Keep a little
    // thickness through the middle so adjacent rings never collapse.
    const u = Math.abs(x) / a,
      v = Math.abs(z) / b
    const major = Math.max(0.01, u, v)
    const corner = Math.min(u, v) / major
    const radius = major / (1 + 0.094 * corner ** 5)
    if (radius < 1.19 && panel !== 3) {
      const k = (1.02 + 0.17 * Math.exp((radius - 1.19) / 0.17)) / Math.max(0.01, radius)
      x *= k
      z *= k
    }
    if (main) {
      if (panel === 3) z += 0.01
      y -= 0.028
      if (y > -0.046) y = -0.036 - 0.01 * Math.exp((-y - 0.046) / 0.01)
      z += 0.002 - (y + 0.06) * 0.18
      pos[i] = x
      pos[i + 1] = y
      pos[i + 2] = z
    } else {
      pos[i] = z
      pos[i + 1] = -x + offset
      pos[i + 2] = -y
    }
  }
}

export function sideThumb(fit: SupportFit, row: number) {
  const t = [
    0, 0.07, 0.14, 0.22, 0.31, 0.4, 0.48, 0.56, 0.64, 0.71, 0.76, 0.81, 0.86, 0.91, 0.945, 0.974, 0.992,
    1,
  ][row]
  const { width: a, depth: b } = profiles[fit]
  const arch = Math.sin(t * Math.PI)
  return [
    a + 0.026 - (0.067 + 0.004 * arch) * t,
    -0.081 + 0.061 * t - 0.019 * arch,
    b + 0.011 + 0.012 * arch - 0.005 * t,
  ]
}
