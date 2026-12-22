// Local sculpt coordinates in metres, prior to mirroring. The palm rests
// at the side of the object. The fingertips and opposing thumb follow two
// separate curves, with less reach for the ring and little fingers.
export type Carry = { radius: number; y: number; z: number; slab?: boolean; paired?: boolean }
export const loads = new Map<string, Carry>([
  ['Cinder block', { radius: 0.1405, y: 0.078, z: 0.016, slab: true, paired: true }],
  ['Propane tank', { radius: 0.124, y: 0.083, z: 0, paired: true }],
  ['Molotov', { radius: 0.0376, y: 0.085, z: 0 }],
  ['Fireworks', { radius: 0.044, y: 0.072, z: 0 }],
  ['Pipe bomb', { radius: 0.025, y: 0.106, z: 0 }],
])
export function palmX(pose: Carry) {
  return pose.radius - 0.015
}
export function fingerArc(pose: Carry, n: number, i: number) {
  const k = [0.938, 1, 0.9, 0.755][i]
  const t = n / 15
  const reach = k * (n <= 11 ? t * (1.38 - 0.38 * t) : [0.86, 0.907, 0.935, 0.948][n - 12])
  // Ease the fingertip pad toward the surface after the first knuckle.
  const tall = 0.0134 + 0.009 * (1 - Math.min(1, reach * 3)) + 0.0016 * Math.sin(reach * 9)
  if (pose.slab) {
    const extension = reach * 0.139 - 0.0975
    const turn = Math.min(Math.PI / 2, Math.max(0, extension / 0.014))
    const x = 0.015 + tall * Math.cos(turn) - Math.max(0, extension - 0.022)
    const z = -0.0885 - Math.min(0, extension) - tall * Math.sin(turn)
    return [x, z]
  }
  const radius = pose.radius + tall
  const angle = (reach * 0.117 - 0.009) / (pose.radius + 0.013)
  return [radius * Math.cos(angle) - palmX(pose), -radius * Math.sin(angle)]
}
export function thumbArc(pose: Carry, n: number) {
  const t = [
    0, 0.079, 0.159, 0.24, 0.32, 0.4, 0.48, 0.55, 0.62, 0.68, 0.736, 0.79, 0.84, 0.886, 0.93, 0.966,
    0.988, 1,
  ][n]
  const rise = -0.079 + 0.056 * t + 0.012 * Math.sin(Math.PI * t)
  if (pose.slab) return [0.041 - 0.102 * t, rise, 0.058 + 0.019 * Math.sin(Math.PI * t * 0.8)]
  const angle = (0.046 + 0.073 * t) / (pose.radius + 0.018)
  const radius = pose.radius + 0.014 + 0.014 * (1 - t) ** 2
  const a = radius * Math.cos(angle) - palmX(pose),
    b = radius * Math.sin(angle)
  return [a + 0.021 * (1 - t) ** 3, rise, b]
}

// Let the leather compress across the face of the load. Ease back to
// the original contour over a narrow band beyond the contact patch.
export function pressLeather(pos: number[], pose: Carry, panels: number[]) {
  const dx = palmX(pose),
    dz = pose.z
  const radius = pose.radius
  for (let k = 0; k < pos.length; k += 3) {
    const x = pos[k] + dx,
      z = pos[k + 2] + dz
    if (pose.slab) {
      if (panels[k / 3] === 1 && z < -0.0725) {
        const d = -0.0725 - z
        if (d < 0.005) pos[k + 2] = -0.0725 - dz - 0.001 - 0.004 * Math.exp((d - 0.005) / 0.004)
        continue
      }
      const across = panels[k / 3] === 2
      const at = across ? k + 2 : k
      const edge = across ? 0.0725 - dz : radius - dx
      const d = pos[at] - edge
      if (d < 0.005) pos[at] = edge + 0.0007 + 0.0043 * Math.exp((d - 0.005) / 0.0043)
    } else {
      const r = Math.hypot(x, z)
      const band = 0.0028
      if (r > radius + band) continue
      const t = Math.max(0, (r - radius) / band)
      const projected = radius + 0.00055 + (0.0028 - 0.00055) * t * t
      pos[k] = (x * projected) / r - dx
      pos[k + 2] = (z * projected) / r - dz
    }
  }
}
