// Lists the streets that sink where they cross a mapped creek, and those that
// cross it on a dam in the elevation raster, with the game's
// own ground along each, for pipeline/creek_streets.py to fit bridges to:
//   npx tsx bench/creek-axes.ts > .cache/creek-axes.json
import { readFileSync } from 'node:fs'
import { City } from '../src/city'
import { bedCut } from '../src/creekBeds'
import { creekStreet } from '../src/creekStreets'
import { measureStreets } from '../src/streetWidths'
import type { Point, World } from '../src/world'

const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(world)
// The ground as it lies without the bridges this list is for.
const bridge = city.bridge.bind(city)
city.bridge = (x, z, level) => {
  const y = bridge(x, z, level)
  return y === creekStreet(x, z, level) ? undefined : y
}
// And before the beds are dug to them.
const ground = (x: number, z: number) => city.ground(x, z, 60) - (city.bridge(x, z, 60) === undefined ? bedCut(x, z) : 0)
measureStreets(world)
// The raster was filled up under these.
const filled = new Set(['E 5TH ST', 'E 6TH ST', 'E 7TH ST', 'E 23RD ST', 'BARTON SPRINGS RD'])
const cross = (a: Point, b: Point, p: Point, q: Point) => {
  const d = (b[0] - a[0]) * (q[1] - p[1]) - (b[1] - a[1]) * (q[0] - p[0])
  if (!d) return
  const t = ((p[0] - a[0]) * (q[1] - p[1]) - (p[1] - a[1]) * (q[0] - p[0])) / d,
    u = ((p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])) / d
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return t
}
const creeks = (world as unknown as { creeks: { p: Point[] }[] }).creeks.map((c) => c.p ?? (c as unknown as Point[]))
creeks.push(...(JSON.parse(readFileSync('pipeline/west_bouldin.json', 'utf8')) as Point[][]))
const streets = world.roads.filter((r) => r.name && r.w >= 6)
const out: unknown[] = []
for (const r of streets)
  for (let k = 1; k < r.p.length; k++)
    for (const c of creeks)
      for (let m = 1; m < c.length; m++) {
        const [a, b] = [r.p[k - 1], r.p[k]],
          t = cross(a, b, c[m - 1], c[m])
        if (t === undefined) continue
        const l = Math.hypot(b[0] - a[0], b[1] - a[1]),
          u: Point = [(b[0] - a[0]) / l, (b[1] - a[1]) / l],
          o: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
        const at = (s: number, d: number): Point => [o[0] + u[0] * s + u[1] * d, o[1] + u[1] * s - u[0] * d]
        const g = (s: number) => ground(...at(s, 0))
        if (!filled.has(r.name!) && Math.max((g(-20) + g(20)) / 2 - g(0), (g(-30) + g(30)) / 2 - g(0)) < 0.9) continue
        // How far the street stays on this line each way, and where others meet it.
        const row = r.p.map(([x, z]) => [(x - o[0]) * u[0] + (z - o[1]) * u[1], (x - o[0]) * u[1] - (z - o[1]) * u[0]])
        const meets: [number, number, string][] = []
        for (const q of streets) {
          if (q === r) continue
          for (let i = 1; i < q.p.length; i++) {
            const w = cross(at(-75, 0), at(75, 0), q.p[i - 1], q.p[i])
            if (w !== undefined) meets.push([+(w * 150 - 75).toFixed(1), q.w, q.name!])
          }
        }
        const S = Array.from({ length: 76 }, (_, i) => i * 2 - 75 + 0)
        out.push({
          name: r.name, road: world.roads.indexOf(r), w: r.w, measured: r.measured?.w, o: o.map((v) => +v.toFixed(2)), u: u.map((v) => +v.toFixed(5)),
          row: row.map((p) => p.map((v) => +v.toFixed(1))), meets,
          s: S, d: [-14, -10, -6, 0, 6, 10, 14],
          ground: S.map((s) => [-14, -10, -6, 0, 6, 10, 14].map((d) => +ground(...at(s, d)).toFixed(2))),
        })
      }
console.log(JSON.stringify(out))
