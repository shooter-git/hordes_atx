// Takes out of src/data/uptownWalks.json what the City's own paving
// (src/data/groundCover.json) draws already, so that no campus path lies there
// twice, a couple of metres apart. Run after pipeline/uptown_walks.py and
// pipeline/ground_cover.py:
//   node --import tsx pipeline/trim-campus-walks.mjs
import { readFileSync, writeFileSync } from 'node:fs'
import { coverRings } from '../src/eastAvenueGround.ts'

const file = new URL('../src/data/uptownWalks.json', import.meta.url)
const walks = JSON.parse(readFileSync(file, 'utf8'))
// How near a line counts as the same path, and how long it has to stay so near.
const beside = 1.9,
  along = 7,
  step = 0.5,
  over = 1

const sheets = new Map()
const near = (x, z) => {
  const i = Math.floor(x / 240),
    j = Math.floor(z / 240)
  for (let a = i - 1; a <= i + 1; a++)
    for (let b = j - 1; b <= j + 1; b++) {
      const key = `${a},${b}`
      if (!sheets.has(key))
        sheets.set(
          key,
          coverRings(key).map((p) => ({ p, box: [0, 1].flatMap((k) => [Math.min(...p.map((q) => q[k])) - beside, Math.max(...p.map((q) => q[k])) + beside]) }))
        )
      for (const { p, box } of sheets.get(key)) {
        if (x < box[0] || x > box[1] || z < box[2] || z > box[3]) continue
        let hit = false
        for (let n = 0, m = p.length - 1; n < p.length; m = n++) {
          const [u, v] = p[n],
            [U, V] = p[m]
          if (v > z !== V > z && x < ((U - u) * (z - v)) / (V - v) + u) hit = !hit
          const l = (U - u) ** 2 + (V - v) ** 2,
            t = l ? Math.max(0, Math.min(1, ((x - u) * (U - u) + (z - v) * (V - v)) / l)) : 0
          if (Math.hypot(x - u - t * (U - u), z - v - t * (V - v)) < beside) return true
        }
        if (hit) return true
      }
    }
  return false
}

const out = []
let before = 0,
  after = 0
for (const [w, p] of walks) {
  const ends = [0]
  for (let i = 1; i < p.length; i++) ends.push(ends[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]))
  const length = ends[ends.length - 1],
    n = Math.max(1, Math.round(length / step))
  const at = (s) => {
    let i = 1
    while (i < p.length - 1 && ends[i] < s) i++
    const t = (s - ends[i - 1]) / (ends[i] - ends[i - 1] || 1)
    return [0, 1].map((k) => Math.round((p[i - 1][k] + (p[i][k] - p[i - 1][k]) * t) * 10) / 10)
  }
  before += length
  const twice = Array.from({ length: n + 1 }, (_, i) => near(...at((length * i) / n)))
  // Short touches are crossings and junctions: those stay.
  const cuts = []
  for (let i = 0; i <= n; i++) {
    if (!twice[i]) continue
    let j = i
    while (j < n && twice[j + 1]) j++
    const [a, b] = [(length * i) / n, (length * j) / n]
    if (b - a >= Math.min(along, length * 0.9)) cuts.push([a, b])
    i = j
  }
  let from = 0
  for (const [a, b] of [...cuts, [length, length]]) {
    const to = a < length ? Math.min(length, a + (a > 0 ? over : 0)) : length
    if (to - from > 3) {
      out.push([w, [at(from), ...p.filter((_, i) => ends[i] > from + 0.3 && ends[i] < to - 0.3), at(to)]])
      after += to - from
    }
    from = Math.max(0, b - over)
    if (b >= length) break
  }
}
writeFileSync(file, JSON.stringify(out) + '\n')
console.log(walks.length, 'paths of', Math.round(before), 'm; kept', out.length, 'of', Math.round(after), 'm')
