// Glove sculpt in palm coordinates. The hand and its cuff share one
// boundary and follow the same deformation before final mirroring.
// mag: a fist round a magazine or a round being brought to the gun. cup: the
// support hand laid over the firing hand on a handgun.
export type Fit = 'palm' | 'long' | 'wide' | 'low' | 'mag' | 'cup'
// Fists close round an upright grip; the others lie under a barrel.
export const upright = (fit: Fit): fit is 'palm' | 'mag' | 'cup' => fit === 'palm' || fit === 'mag' || fit === 'cup'

export type SupportFit = 'long' | 'wide' | 'low'
export const supportFits = new Map<string, 'palm' | SupportFit>([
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
  ['Rocket launcher', 'long'],
  ['Bazooka', 'long'],
])

// Half extents of the space inside the glove, then the offset of the palm
// along its contact normal. All measurements are local to the artwork.
export const profiles = {
  palm: { width: 0.0192, depth: 0.0307, offset: 0 },
  wide: { width: 0.0245, depth: 0.0245, offset: 0.00335 },
  long: { width: 0.025, depth: 0.0245, offset: 0.0031 },
  low: { width: 0.034, depth: 0.03, offset: 0.0041 },
  mag: { width: 0.016, depth: 0.038, offset: 0 },
  cup: { width: 0.047, depth: 0.06, offset: 0 },
}
// How far a grip leans back as it goes down (pipeline/arsenal/kit.py, raked).
export const rake = 0.24
export function supportOffset(fit: SupportFit, lower: number, away: number): [number, number, number] {
  const depth = { low: 0.183, wide: 0.383, long: 0.3 }[fit]
  // The middle of the fore-end: under the barrel, or round a pump's tube.
  const drop = fit === 'low' ? 0.102 + 0.103 * Math.min(1, lower * 3) : fit === 'long' ? -0.017 : -0.001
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
  if (fit !== 'low') {
    // Across the front, then round its far corner as far as they reach.
    const tip = (s: number) => {
      const past = Math.max(0, s - 2 * a) / curve
      return [a - Math.min(s, 2 * a) - Math.sin(past) * curve, -b - Math.cos(past) * curve + 0.002 * (s / 0.05)]
    }
    const reach = fit === 'cup' ? 0.052 : 0.049
    return [
      [x + 0.001, 0.011],
      [x + 0.0035, 0.002],
      [x + 0.0045, -b * 0.3],
      [x + 0.004, -b * 0.6],
      [x + 0.003, -b * 0.84],
      arc(0),
      arc(1),
      arc(2),
      arc(3),
      arc(4),
      ...[0.2, 0.45, 0.69, 0.86, 0.96, 1].map((t) => tip(t * reach * length)),
    ]
  }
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
  const main = upright(fit)
  const { width: a, depth: b, offset } = profiles[fit]
  for (let i = 0; i < pos.length; i += 3) {
    let x = pos[i],
      y = pos[i + 1],
      z = pos[i + 2]
    const panel = panels[i / 3] ?? 3
    // A thumb laid forward is already where it belongs.
    if (panel === 2 && main && fit !== 'cup') {
      x *= (1.19 * (a + 0.004)) / 0.033
      z *= (1.32 * (b + 0.012)) / 0.052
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
      if (panel === 3) {
        // The heel of a cupped hand lies further forward, half over the other.
        x += a - (fit === 'cup' ? 0.024 : 0.029)
        z += b - (fit === 'cup' ? 0.048 : 0.03)
      }
      if (fit !== 'mag') {
        // Fingers stay under the trigger guard; the web of the thumb rides
        // higher up the back strap, and the whole hand slants with it.
        const t = panel >= 2 ? 1 : Math.min(1, Math.max(0, (z + 0.022) / 0.04))
        const lift = 0.016 * t * t * (3 - 2 * t)
        y -= 0.028 - lift
        const top = lift - 0.036
        if (y > top - 0.01) y = top - 0.01 * Math.exp((top - 0.01 - y) / 0.01)
      }
      z += 0.002 - (y + 0.06) * rake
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

// The thumb of a hand laid over a handgun points along its side at the target.
export function forwardThumb(row: number) {
  // Rings crowd toward the tip, which would otherwise draw out to a point.
  const t = [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48, 0.55, 0.62, 0.69, 0.75, 0.81, 0.87, 0.92, 0.955, 0.98, 0.993, 1][row]
  const { width: a } = profiles.cup
  return [a + 0.017 + 0.007 * Math.sin(t * Math.PI), -0.05 + 0.04 * Math.sin((t * Math.PI) / 2), 0.05 - 0.112 * t]
}
