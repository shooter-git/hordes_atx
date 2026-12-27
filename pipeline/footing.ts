// Writes public/data/ground.bin: what there is to walk on, a metre to a square,
// for the sound of a step and the dust of a round (src/footing.ts). It takes
// the ground as the game draws it, not as the surveys name it: a trail that is
// drawn in concrete sounds of concrete. Run after anything that lays paving:
//
//   node bench/paving-map.mjs .cache/kinds --kinds
//   npx tsx pipeline/footing.ts
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { City } from '../src/city'
import { courses, stream } from '../src/creekBeds'
import covers from '../src/data/groundCover.json'
import lots from '../src/data/eastAvenueLots.json'
import { paving } from '../src/eastAvenueGround'
import { kinds } from '../src/footing'
import { freewayKind, groundKinds } from '../src/freeway'
import { isGone } from '../src/nowPlan'
import { beds, crossings, island, lines, onStones, redEast, redPath, redWide, span } from '../src/railPlan'
import { cover } from '../src/springs'
import { floors, pool, ribbon, shelf } from '../src/springsPlan'
import { gravelBar, inChannel, ledges, mulch, rock, rubbleBar, stage, stillWater } from '../src/waterlooPlan'
import { distant, lines as union, overLamar } from '../src/unionPlan'
import { standing } from '../src/woods'
import { at, cutting, hall, inSite, pit } from '../src/worksPlan'
import type { Point, World } from '../src/world'
import { joinZilker, unpackZilker } from '../src/zilker'

const file = readFileSync('public/data/zilker.bin')
const park = await unpackZilker(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer)
const first = JSON.parse(readFileSync('public/data/world.json', 'utf8')) as World & { boundary: Point[]; parks: Point[][] }
const world = joinZilker(first, park) as typeof first
const { hard, grass, brush, gravel } = kinds

const west = -3560,
  north = -1560,
  cols = 4990,
  rows = 4620
const map = new Uint8Array(cols * rows)

/** Every square whose middle lies in the rings: inside an odd number of them, or in any. */
function fill(rings: Iterable<ArrayLike<number>[]>, put: (i: number, x: number, z: number) => void, odd = false) {
  const cuts: number[][] = []
  const row = (list: number[][]) =>
    list.forEach((at, r) => {
      at.sort((a, b) => a - b)
      for (let k = 0; k + 1 < at.length; k += 2)
        for (let c = Math.max(0, Math.ceil(at[k] - west - 0.5)); c < Math.min(cols, Math.ceil(at[k + 1] - west - 0.5)); c++)
          put(r * cols + c, west + c + 0.5, north + r + 0.5)
    })
  const cross = (p: ArrayLike<number>[], list: number[][]) => {
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      const [ax, az] = [p[j][0], p[j][1]],
        [bx, bz] = [p[i][0], p[i][1]]
      for (let r = Math.max(0, Math.ceil(Math.min(az, bz) - north - 0.5)); r < Math.min(rows, Math.ceil(Math.max(az, bz) - north - 0.5)); r++)
        (list[r] ??= []).push(ax + ((bx - ax) * (north + r + 0.5 - az)) / (bz - az))
    }
  }
  for (const p of rings) {
    if (odd) cross(p, cuts)
    else {
      const own: number[][] = []
      cross(p, own)
      row(own)
    }
  }
  if (odd) row(cuts)
}
const bands = (p: Point[], w: number) =>
  p.slice(1).map(([x, z], i): Point[] => {
    const [a, b] = p[i],
      l = Math.hypot(x - a, z - b) || 1,
      u = ((x - a) / l) * (w / 2),
      v = ((z - b) / l) * (w / 2)
    return [[a - u - v, b - v + u], [x + u - v, z + v + u], [x + u + v, z + v - u], [a - u + v, b - v - u]]
  })
/** Lays a kind over what is there, if `over` lets it. */
const lay = (kind: number, over = (i: number, _x: number, _z: number) => map[i] > 0) => (i: number, x: number, z: number) => {
  if (over(i, x, z)) map[i] = kind
}

const disc = (x: number, z: number, r: number) =>
  Array.from({ length: 12 }, (_, k): Point => [x + r * Math.cos((k * Math.PI) / 6), z + r * Math.sin((k * Math.PI) / 6)])

// Inside the edge of play everything is grass until something is laid on it.
fill([world.boundary], (i) => (map[i] = grass))

// Trees close over the banks of the lake and the creeks: rough ground.
const shade = new Uint8Array(map.length)
fill(
  ([...standing, ...first.trees!.map(([x, z]) => [x, z, 9, 4])] as number[][]).map(([x, z, , r]) => disc(x, z, r * 1.3)),
  (i) => (shade[i] = 1)
)
const banks = [...world.water[0].map((p, i, all) => [p, all[(i + 1) % all.length]]), ...courses.flatMap((c) => c.slice(1).map((p, i): Point[] => [[c[i].x, c[i].z], [p.x, p.z]]))]
for (const p of banks) fill(bands(p as Point[], 32), lay(brush, (i, x, z) => map[i] === grass && !!shade[i] && !park.has(x, z)))

// The first map's ground wears a picture of the City's paving (src/lighting.ts).
const wide = 1184,
  high = 4096
const picture = spawnSync('ffmpeg', ['-v', 'error', '-i', 'public/surfaces/pavement.webp', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 1 << 28 }).stdout
if (picture.length !== wide * high * 3) throw Error('Unexpected paving picture')
for (let r = 0; r < rows; r++)
  for (let c = 0; c < cols; c++) {
    const i = r * cols + c,
      x = west + c + 0.5,
      z = north + r + 0.5,
      u = Math.floor((x + 2080) / 1.05),
      v = Math.floor((z + 1680) / 1.05)
    if (!map[i] || u < 0 || v < 0 || u >= 3456 || v >= high || park.has(x, z)) continue
    const band = Math.floor(u / 1152)
    // Half way from bare to paved, as the shader has it.
    if (picture[(v * wide + u + 16 - 1152 * band) * 3 + band] > 110) map[i] = hard
  }

// What is laid over it, as it is drawn.
const frame = JSON.parse(readFileSync('.cache/kinds.json', 'utf8')),
  drawn = readFileSync('.cache/kinds.bin'),
  laid = [0, hard, grass, gravel]
for (let r = 0; r < rows; r++)
  for (let c = 0; c < cols; c++) {
    const a = (west + c - frame.x) / frame.step,
      b = (north + r - frame.z) / frame.step
    if (a < 0 || b < 0 || a + 1 >= frame.cols || b + 1 >= frame.rows || !map[r * cols + c]) continue
    const seen = [0, 0, 0, 0]
    for (const k of [0, 1]) for (const j of [0, 1]) seen[drawn[(b + j) * frame.cols + a + k]]++
    const most = seen.indexOf(Math.max(...seen))
    if (most) map[r * cols + c] = laid[most]
  }
// Gravel yards and lots are the third kind of surveyed sheet.
for (const sheets of [covers, lots] as unknown as Record<string, Record<string, string>>[])
  for (const [key, row] of Object.entries(sheets)) {
    const [left, top] = key.split(',').map((v) => Number(v) * 240)
    if (row[2]) fill(paving(row[2], left, top), lay(gravel, (i, x, z) => map[i] === hard && !park.has(x, z)))
  }
// In Waterloo Park the playground lies deep in bark, the bank over the pond in
// loose rock, and the stage is a floor. Along the creek there lie a ledge of
// limestone, gravel, and rubble under the bridge.
fill([mulch], lay(brush))
fill([rock, gravelBar, rubbleBar], lay(gravel))
fill([stage, ...ledges], lay(hard))
// Interstate 35 and its banks are drawn from their own sheet.
for (let r = 0; r < rows; r++)
  for (let c = Math.floor(100 - west); c < cols; c++) {
    const kind = map[r * cols + c] ? freewayKind(west + c + 0.5, north + r + 0.5) : undefined
    if (kind !== undefined) map[r * cols + c] = kind === groundKinds.earth ? grass : hard
  }

// Zilker Park is painted from its own outlines (src/zilkerArt.ts): mown fields,
// litter under the trees beyond them, pale walks, dark streets.
const inPark = (i: number, x: number, z: number) => map[i] > 0 && park.has(x, z)
fill([world.boundary], lay(grass, inPark))
fill(park.crowns().map(([x, z, , r]) => disc(x, z, r * 1.05)), lay(brush, inPark))
fill(park.outlines('lawn'), lay(grass, inPark), true)
const pale = new Uint8Array(map.length)
fill(park.outlines('light'), (i, x, z) => {
  if (inPark(i, x, z)) map[i] = pale[i] = hard
}, true)
// Pale strips are walks. Pale ground with room for a square of 9 m is an
// unpaved lot, or the bare granite of Lou Neff Point.
const room = new Uint16Array(map.length)
for (let i = cols + 1; i < map.length; i++) if (pale[i]) room[i] = Math.min(room[i - 1], room[i - cols], room[i - cols - 1]) + 1
for (let i = map.length - cols - 2; i >= 0; i--) room[i] = Math.max(room[i] < 9 ? 0 : room[i], Math.max(room[i + 1], room[i + cols], room[i + cols + 1], 1) - 1)
for (let edge = 0; edge < 4; edge++)
  for (const i of [...room.keys()].filter((i) => pale[i] && !room[i] && (room[i - 1] || room[i + 1] || room[i - cols] || room[i + cols]))) room[i] = 1
for (let i = 0; i < map.length; i++) if (pale[i] && room[i]) map[i] = gravel
// Its one trail by name is the western loop of the hike and bike trail. The
// survey's line runs a little beside the walk that is painted.
for (const r of park.roads) if (r.name === 'LAKE TRAIL') for (const p of bands(r.p, r.w + 5)) fill([p], lay(gravel, (i, x, z) => map[i] === hard && park.has(x, z)))
fill(park.outlines('paved'), lay(hard, inPark), true)
// Barton Springs has a plan of its own (src/springsPlan.ts): lawns, trodden
// earth, paving, the cliff's rock, and gravel where the pool's bed comes up dry.
for (const [kind, rings] of [[grass, cover.lawn], [grass, cover.bare], [hard, cover.walk]] as const) fill(rings, lay(kind, inPark))
fill([ribbon(shelf, 5)], lay(hard, (i, x, z) => inPark(i, x, z) && z > 1240))
fill([pool], lay(gravel, inPark))
for (const f of [...floors].reverse()) fill([f.p], lay(hard, inPark))

// The creeks run over stones; at their edges some of the bed is dry.
for (const c of courses)
  for (const s of c)
    fill([bands([[s.x - 2.6 * s.u, s.z - 2.6 * s.v], [s.x + 2.6 * s.u, s.z + 2.6 * s.v]], 40)[0]], (i, x, z) => {
      if ((map[i] === grass || map[i] === brush) && !stillWater(x, z) && stream(x, z, 0.6) !== undefined) map[i] = gravel
    })
fill([[[426, -62], [449, -62], [449, 57], [426, 57]]], (i, x, z) => {
  if ((map[i] === grass || map[i] === brush) && inChannel(x, z, 0.6)) map[i] = gravel
})
// Floors, of the buildings that stand today.
for (const b of new City(world).world.buildings) if (!isGone(b.id)) fill([b.p], lay(hard))

// The convention center's dig has a floor of broken rock and a deck of concrete,
// and the Red Line lies in stones but where a street or a bridge carries it.
const placed = (p: Point[]) => p.map(([u, v]) => at(u, v))
const onStreet = (x: number, z: number) => {
  const [u] = inSite(x, z)
  return [...crossings, span].some(([a, b]) => u > a && u < b)
}
const stones = lay(gravel, (i, x, z) => map[i] > 0 && !onStreet(x, z))
fill([pit, cutting], lay(gravel))
fill([placed([[hall.u[0], hall.v[0]], [hall.u[1], hall.v[0]], [hall.u[1], hall.v[1]], [hall.u[0], hall.v[1]]])], lay(hard))
fill([placed([[123, -156], [317, -156], [317, -145], [123, -145]])], (i, x, z) => {
  if (onStones(x, z)) stones(i, x, z)
})
// So does the Union Pacific, up on its bank and off to both sides of the map.
// The deck over North Lamar has its own floor above the street.
for (const p of [...union, ...distant, overLamar.filter(([x]) => x < -1470), overLamar.filter(([x]) => x > -1441)]) for (const q of bands(p.map(([x, z]): Point => [x, z]), 6.4)) fill([q], lay(gravel))
for (const { p } of lines) for (const b of bands(placed(p), 4.4)) fill([b], stones)
fill(beds.map(placed), stones)
fill([placed(island)], lay(hard))
for (const p of [redPath, redEast]) for (const b of bands(placed(p), p === redPath ? redWide : 3.8)) fill([b], lay(hard))

// A lone square among others of one kind is an edge, not a place to step on.
for (let pass = 0; pass < 3; pass++) {
  const rough = map.slice()
  for (let r = 1; r < rows - 1; r++)
    for (let c = 1; c < cols - 1; c++) {
      const i = r * cols + c,
        near = [0, 0, 0, 0, 0]
      if (!rough[i]) continue
      for (const j of [-cols, 0, cols]) for (const k of [-1, 0, 1]) near[rough[i + j + k]]++
      for (let k = 1; k < 5; k++) if (near[k] > 4 + (near[rough[i]] > 2 ? 1 : 0)) map[i] = k
    }
}

// Runs along each row: a kind in the low three bits, the rest their length,
// seven bits to a byte.
const out: number[] = []
for (let r = 0; r < rows; r++)
  for (let c = 0; c < cols; ) {
    const kind = map[r * cols + c]
    let n = 1
    while (c + n < cols && map[r * cols + c + n] === kind) n++
    c += n
    for (let v = n * 8 + kind; ; v >>= 7) {
      out.push(v > 127 ? (v & 127) | 128 : v)
      if (v < 128) break
    }
  }
const head = Buffer.alloc(12)
head.write('AGND', 0, 'latin1')
head.writeInt16LE(west, 4)
head.writeInt16LE(north, 6)
head.writeUint16LE(cols, 8)
head.writeUint16LE(rows, 10)
const packed = gzipSync(Buffer.concat([head, Buffer.from(out)]), { level: 9 })
writeFileSync('public/data/ground.bin', packed)
writeFileSync('.cache/ground.map', map)
const count = [0, 0, 0, 0, 0]
for (const k of map) count[k]++
console.log(JSON.stringify({ bytes: packed.length, runs: out.length, hectares: Object.fromEntries(Object.entries(kinds).map(([k, i]) => [k, Math.round(count[i] / 1e3) / 10])) }))
