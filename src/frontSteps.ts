import type { Point } from './world'

// Outside stairs of the hand-drawn fronts (src/cityFronts.ts) that can be
// climbed: the simulation raises the ground under a walker, and the model
// draws its steps from the same numbers. Nothing here may import the renderer.

/** A flight in front of a wall: x and z are its middle on the wall, and it goes down in the direction of a. */
export type Flight = {
  x: number
  z: number
  a: number
  /** Half its width, the depth of the landing, and each step's depth and height. */
  half: number
  land: number
  run: number
  rise: number
  count: number
  top: number
}
/** A place on a wall, from the middle and turn of a building's own frame. */
const flight = (x: number, z: number, turn: number, u: number, v: number, side: number, rest: Omit<Flight, 'x' | 'z' | 'a'>): Flight => ({
  x: x + u * Math.cos(turn) - v * Math.sin(turn),
  z: z + u * Math.sin(turn) + v * Math.cos(turn),
  a: turn + side,
  ...rest,
})
export const flights = {
  // Saint Elias, up from East Eleventh.
  '487353': flight(320.6, 321, 0.3133, 4.08, 12.3, Math.PI / 2, { half: 1.5, land: 0.9, run: 0.32, rise: 0.161, count: 13, top: 24.5 }),
  // The State Library, up from Brazos Street.
  '502006': flight(145, 85, 0.2915, -8.75, 0, Math.PI, { half: 6.1, land: 0.4, run: 0.36, rise: 0.16, count: 6, top: 36.5 }),
  // The Capitol Visitors Center, on its south side.
  '484171': flight(67.9, 226.4, 0.2896, 0, 15.2, Math.PI / 2, { half: 1.6, land: 0.5, run: 0.32, rise: 0.16, count: 4, top: 37.92 }),
  // The porches of the two old houses on Brush Square.
  '549104': flight(108.4, 995.4, 0.2965, 0.5, -5.05, -Math.PI / 2, { half: 1.75, land: 2, run: 0.3, rise: 0.12, count: 2, top: 16.04 }),
  '568924': flight(86, 1001, 0.3088, -2.4, -3.8, -Math.PI / 2, { half: 3.3, land: 1.65, run: 0.3, rise: 0.15, count: 1, top: 16.3 }),
}
/** The City's outline of the path to the Dickinson porch starts 0.75 m in from the side of its steps. This piece brings it to their full width. */
export const porchPath = ([[-2, 2.1], [-2.25, 4.1], [-0.87, 4.15], [-1, 2]] as const).map(([t, d]): Point => {
  const { x, z, a } = flights['549104']
  return [x + d * Math.cos(a) + t * Math.sin(a), z + d * Math.sin(a) - t * Math.cos(a)]
})
const all = Object.values(flights),
  reach = all.map((f) => (Math.hypot(f.land + f.count * f.run, f.half) + 0.5) ** 2)
// The ground is asked for many times a frame: only squares of 64 m with steps in them look further.
const square = (x: number, z: number) => ((z + 2048) >> 6) * 64 + ((x + 2048) >> 6),
  squares = new Uint8Array(64 * 80)
for (const f of all) for (const x of [-9, 0, 9]) for (const z of [-9, 0, 9]) squares[square(f.x + x, f.z + z)] = 1
/** The ground with the steps on it. */
export function frontWalk(x: number, z: number, base: number) {
  if (!squares[square(x, z)]) return base
  for (let i = 0; i < all.length; i++) {
    const f = all[i],
      X = x - f.x,
      Z = z - f.z
    if (X * X + Z * Z > reach[i]) continue
    const c = Math.cos(f.a),
      n = Math.sin(f.a),
      d = X * c + Z * n
    if (d < 0 || Math.abs(Z * c - X * n) > f.half) return base
    const k = Math.ceil((d - f.land) / f.run)
    return k > f.count ? base : Math.max(base, f.top - Math.max(0, k) * f.rise)
  }
  return base
}

/** Walls and planters beside the steps: from and to along the wall, and how far they stand out. */
export type Beside = { t: number; T: number; d: number }
export const beside: Partial<Record<keyof typeof flights, Beside[]>> = {
  '487353': [{ t: -1.9, T: -1.5, d: 4.6 }, { t: 1.5, T: 1.9, d: 4.6 }],
  '502006': [{ t: -19.4, T: -6.1, d: 2.3 }, { t: 6.1, T: 19.4, d: 2.3 }],
}
const corner = (f: Flight, t: number, d: number): Point => [f.x + d * Math.cos(f.a) + t * Math.sin(f.a), f.z + d * Math.sin(f.a) - t * Math.cos(f.a)]
export const frontWalls = Object.entries(beside).flatMap(([id, list]) => {
  const f = flights[id as keyof typeof flights]
  return list!.map(({ t, T, d }, i) => ({ id: `front-${id}-${i}`, h: f.top + 0.6, p: [corner(f, t, 0), corner(f, T, 0), corner(f, T, d), corner(f, t, d)] }))
})
/** Whether a place lies on or beside one of the flights, for games saved before they were there. */
export const byFront = (x: number, z: number) => all.some((f) => Math.abs(x - f.x) < 22 && Math.abs(z - f.z) < 22)
