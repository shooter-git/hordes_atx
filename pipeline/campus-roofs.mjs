import { wirePanels } from '../src/yard.ts'
import { northExterior } from '../src/northExterior.ts'
import { ninthWest, ninthExterior } from '../src/ninthWest.ts'
import { offices, bakery } from '../src/tenthPlan.ts'
import { tenthExterior } from '../src/tenth.ts'
import { houses } from '../src/extensionPlan.ts'
import { archive } from '../src/library.ts'
import { stacks } from '../src/libraryPlan.ts'
import { pavilion } from '../src/extension.ts'
import { church } from '../src/ucc.ts'
import { churchId } from '../src/churchPlan.ts'
import { chapel } from '../src/chapel.ts'
import { catholicCenter } from '../src/chapelPlan.ts'
// Sample the visible top surface of the actual triangle batches, including the
// separate metalwork. Omit temporary scaffolding and the surrounding terrain.
// Pixel (i,j) covers one 50 cm cell. Evaluate the plane at its center.
import { steppedBuilding, setbacks } from '../src/setbacks.ts'
import { corridor } from '../src/corridor.ts'
import { Batch } from '../src/mesh.ts'
import { City } from '../src/city.ts'
import { readFileSync } from 'node:fs'
import { academicHall } from '../src/academicHall.ts'
import { isHall } from '../src/hallsPlan.ts'
import { icon } from '../src/landmarks.ts'
import { courts } from '../src/universityPlan.ts'
const w = JSON.parse(readFileSync('public/data/world.json'))
const c = new City(w)
c.addAccess()
const sheets = {}
const capitol = process.argv.includes('--capitol')
const chapelSite = process.argv.includes('--chapel')
const fitted = process.argv.includes('--setbacks')
const shops = process.argv.includes('--congress')
// The two towers and the Fifth worksite postdate the 2017 flight.
// One enclosure has no interior core. The pub has under 5% roof coverage.
// Fifth and Brazos, the glass tower at Sixth, and the new West Tenth
// headquarters postdate the flight. Two small rear buildings lack roof samples.
// The retired site, later towers and the small utility structures
// do not have a stable pre-construction sample on this flight.
// Only 51 of the small west service roof's 90 core cells are classified.
// The Ronald Earle site was a pit with zero classified roof cells.
// Two Pease sheds have no classified roof cells. The southwest shed is gone.
// The tiny 1012 Rio Grande outbuilding has no classified samples.
// 900 Rio Grande rear store has only seven classified cells out of 28.
// Two small West Eighth outbuildings have no class 6 observations.
// Two outbuildings and the roof under trees at 704 lack sufficient coverage.
const laterOrSparse=['554703','675864','611644','548389','622909','663096','661156','506126','590374','677951','506281','551856','552344','699100','550488','596897','700362','675245','548904','506563','530377','462908','505747','594575','528471','652499','655571','663109','736574','570544','596899','osm-55932534','463503','566828','590584','612352','651813','697971','714865','503420','529498','527903','626371','726444','654878','654648','463431','osm-55932516','570947','528250','osm-1032979883']
const county = process.argv.includes('--county')
for (const b of w.buildings.filter((b) =>
  capitol ? b.landmark === 'capitol' : chapelSite ? b.id === catholicCenter : shops ? ['651841','484073','507047'].includes(b.id) : fitted ? (northExterior(b.id) && !['554736','osm-328631279','488208','615189','464701','733184','594752','589044',...laterOrSparse].includes(b.id)) || [offices,bakery,ninthWest].includes(b.id) || b.id==='568150'||b.id==='697547' || b.id==='633923' || b.id===stacks || houses.has(b.id) || b.landmark === 'capitol' || b.id === churchId || setbacks[b.id] : county ? b.id === '677681' : isHall(b.id) || b.landmark === 'ut'
)) {
  const span = (k) => b.p.map((p) => p[k])
  const center = (k) => (Math.min(...span(k)) + Math.max(...span(k))) / 2
  const x = center(0),
    z = center(1),
    y = c.ground(x, z)
  const g = new Batch(),
    metal = new Batch()
  if (b.id === offices || b.id === bakery) {
    tenthExterior(b, g, c.ground, true)
  } else if (northExterior(b.id)) {
    northExterior(b.id)(b,g,c.ground,true)
    // The hotel and its attached terrace share a wall. Include both
    // meshes in the projection on each side of the City's split.
    if (b.id==='462758'||b.id==='507616') {
      const other=w.buildings.find(row=>row.id===(b.id==='462758'?'507616':'462758'))
      northExterior(other.id)(other,g,c.ground,true)
    }
  } else if (b.id === ninthWest) {
    ninthExterior(b, g, c.ground, true)
  } else if (b.id===stacks) {
    archive(b,g,true)
  } else if (b.landmark === 'capitol') {
    icon(b, x, y, z, g, metal)
  } else if (houses.has(b.id)) {
    pavilion(b, y, g)
  } else if (chapelSite) {
    chapel(g, c.ground, true)
  } else if (b.id === churchId) {
    church(g,b,true)
  } else if (b.id==='568150'||b.id==='697547'||b.id==='633923') {
    corridor(b,g,metal,y,c.ground,true)
  } else if (fitted) {
    const walls = new Batch()
    if (!steppedBuilding(b, y, c.ground, true, walls, g, metal, [], 0.5)) throw Error(b.id)
    // All window faces are vertical. Caps, railings, trim and the spire
    // are in the two opaque batches sampled by the projection below.
  } else if (shops) {
    corridor(b, g, metal, y, c.ground, true)
  } else if (county) {
    corridor(b, g, metal, y, c.ground, true)
    const deck = c.access.find((r) => r.id === b.id)
    g.box(0x777c79, deck.roofX, deck.roofY - 0.17, deck.roofZ, 9, 0.34, 9)
  } else if (b.landmark === 'ut') {
    const deck = icon(b, x, y, z, g, metal)
    g.cap(b.p, y + deck, 0x89847a, courts)
  } else academicHall(b, g, y, c.ground, true)
  const left = Math.floor(Math.min(...span(0))) - 5,
    top = Math.floor(Math.min(...span(1))) - 5
  const cols = 2 * (Math.ceil(Math.max(...span(0))) + 5 - left),
    rows = 2 * (Math.ceil(Math.max(...span(1))) + 5 - top)
  const roof = new Float64Array(cols * rows).fill(-Infinity)
  for (const { idx, pos } of county ? [g, metal, wirePanels()] : [g, metal])
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 3,
        h = idx[k + 1] * 3,
        m = idx[k + 2] * 3
      const x = pos[a],
        z = pos[a + 2],
        u = pos[h] - x,
        v = pos[h + 2] - z,
        U = pos[m] - x,
        V = pos[m + 2] - z
      const det = u * V - v * U
      if (Math.abs(det) < 1e-8) continue
      const minX = Math.ceil(2 * (x + Math.min(0, u, U) - left) - 0.5),
        maxX = Math.floor(2 * (x + Math.max(0, u, U) - left) - 0.5)
      const minZ = Math.ceil(2 * (z + Math.min(0, v, V) - top) - 0.5),
        maxZ = Math.floor(2 * (z + Math.max(0, v, V) - top) - 0.5)
      for (let j = Math.max(0, minZ); j <= Math.min(maxZ, rows - 1); j++)
        for (let i = Math.max(0, minX); i <= Math.min(maxX, cols - 1); i++) {
          const dx = left + i * 0.5 + 0.25 - x,
            dz = top + j * 0.5 + 0.25 - z
          const s = (dx * V - dz * U) / det,
            t = (dz * u - dx * v) / det
          if (s < -1e-7 || t < -1e-7 || s + t > 1.0000001) continue
          const key = j * cols + i
          roof[key] = Math.max(
            roof[key],
            pos[a + 1] + s * (pos[h + 1] - pos[a + 1]) + t * (pos[m + 1] - pos[a + 1])
          )
        }
    }
  const high = roof.reduce((a, b) => Math.max(a, b), -Infinity)
  if (!isFinite(high)) throw new Error('Empty roof ' + b.id)
  sheets[b.id] = {
    left,
    top,
    cols,
    rows,
    y,
    roof: Array.from(roof, (a) => (isFinite(a) ? Math.round(a * 100) : null)),
  }
}
process.stdout.write(JSON.stringify(sheets))
