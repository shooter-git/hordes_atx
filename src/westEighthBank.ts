import profile from './data/westEighthBank.json'

// [v, u, lower y, upper y] picks from both sides of the ground-return
// discontinuity. The eastward return continues to the end of the high lot.
const end = profile.at(-1)!
export const bankEdges = profile.map(([v, u]) => [u, v]).concat([[-768.32, end[0]]])

export function westEighthGrade(u: number, v: number, h: number) {
  if (v <= 464 || v >= 512 || u <= -783 || u >= -767) return h
  const sat = (x: number) => Math.min(1, Math.max(0, x))
  let i = 1
  while (i < profile.length - 1 && v > profile[i][0]) i++
  const a = profile[i - 1],
    b = profile[i]
  const t = sat((v - a[0]) / (b[0] - a[0]))
  const blend = (k: number) => a[k] + t * (b[k] - a[k])
  const across = u - blend(1)
  const east = Math.max(0, across)
  const around = sat((v - 505) / 3)
  const low = blend(2) + around * east * east * 0.024
  const high = blend(3) + around * east * 0.045
  const d = Math.min(across, end[0] - v)
  const height = low + sat((d + 0.09) / 0.18) * (high - low)
  // Keep both faces vertical at the 18 cm break. Blend to the 2 m
  // surface beyond each crest and through the ends of the wall.
  const weight = sat(Math.min((v - 464) / 2, (-767 - u) / 1.4, (2.8 - Math.abs(d)) / 2.15))
  return h + weight * (height - h)
}
