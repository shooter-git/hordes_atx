import gateway from '../src/data/firstStreet.json'
import {along} from '../src/secondStreet'
import layout from '../src/data/secondStreet.json'
import { paving } from '../src/pavedEdges'
import { approaches } from '../src/junction'
import { congressBlock, avenueFrame, avenuePaint, avenuePaving, treeGrate } from '../src/congressStreet'
import { probeWindows, windowBand } from '../src/windowGrid'
import { clearRoads, inLane } from '../src/clearance'
import { profileStreets } from '../src/streetProfiles'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createSim, vehicles } from '../src/sim'
import { City, within } from '../src/city'
import {
  artsBlock,
  avenue,
  inAvenue,
  sampson,
  westLots,
  westWall,
  shopsWest,
  treeByShop,
} from '../src/avenuePlan'
import { Batch } from '../src/mesh'
import { corridor } from '../src/corridor'
import { TowerTime } from '../src/towerTime'
import { groundLots } from '../src/theatrePlan'
import type { Point, World } from '../src/world'

const w: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
const city = new City(w)
const site = (id: string) => w.buildings.find((b) => b.id === id)!
const art = site(artsBlock)
function mesh(id: string, near: boolean) {
  const b = site(id),
    g = new Batch(),
    lights = new Batch()
  assert.ok(corridor(b, g, lights, 0, city.ground, near))
  for (const geo of [g, lights]) {
    if (near || geo === g) assert.ok(geo.idx.length > 0)
    assert.equal(geo.pos.length, geo.rgb.length)
    assert.equal(geo.uv.length * 3, 2 * geo.pos.length)
    assert.ok(geo.pos.every(Number.isFinite) && geo.uv.every(Number.isFinite))
  }
  return g.mesh()
}
const point = (u: number, v: number, y: number) => {
  const [x, z] = avenue(u, v)
  return { x, y, z }
}
function hit(m: T.Mesh, u: number, v: number, h = 160) {
  const [x, z] = avenue(u, v)
  const hits = new T.Raycaster(new T.Vector3(x, h, z), new T.Vector3(0, -1, 0)).intersectObject(m)
  assert.ok(hits.length, [u, v, h].join())
  return hits[0].point.y
}
function close(y: number, h: number) {
  assert.ok(Math.abs(y - h) < 0.067, [y, h].join())
}
const area = (p: Point[]) =>
  Math.abs(
    p.reduce((s, [x, z], i) => {
      const [a, b] = p[(i + 1) % p.length]
      return s + x * b - z * a
    }, 0)
  ) / 2

test('ten western lots meet on the same party lines and cover the complete recessed walls', () => {
  const lots = westLots(art.p)
  assert.deepEqual(
    lots.map((r) => r.number),
    [722, 720, 718, 716, 714, 710, 708, 706, 704, 700]
  )
  const p = westWall(art.p)
  const total = lots.reduce((sum, r) => sum + area(r.front) + area(r.rear) + area(r.lower), 0)
  assert.ok(Math.abs(total - area(p)) < 0.00001)
  for (const row of lots) {
    const mid = (row.north + row.end) / 2
    assert.ok(within(row.u - 1, mid, row.front))
    assert.ok(city.blocked(...avenue(row.u - 0.16, mid)))
    assert.ok(!city.blocked(...avenue(row.u + 1.21, mid)))
    close(inAvenue(...avenue(row.u, mid))[1], mid)
  }
  assert.ok(city.blocked(...avenue(-51.41, 577.64)))
})
test('museum canopy, terrace and wraparound awning occupy distinct heights at both detail levels', () => {
  for (const near of [true, false]) {
    const m = mesh(artsBlock, near)
    close(hit(m, -65, 656), 41.5)
    close(hit(m, -58.83, 662.76), 41.23)
    close(hit(m, -98.21, 652), 42.93)
    close(hit(m, -63, 638), 36.4)
    close(hit(m, -88, 638), 30)
    close(hit(m, -65, 656, 39), 33.98)
    close(hit(m, -52.4, 655, 29), 25.53)
    close(hit(m, -59, 664, 29), 25.53)
    close(hit(m, -69, 638), 36.4)
    close(hit(m, -55, 638), 31.2)
    close(hit(m, -51.2, 638, 26.98), 26.69)
    close(hit(m, -93, 646), 27.05)
    assert.equal(shopsWest.length, 10)
  }
  assert.ok(!city.blocked(...avenue(-52.4, 655)))
  assert.ok(city.blocked(...avenue(-54, 655)))
  for (const y of [33, 37, 41.25, 42.5])
    assert.equal(city.visible(point(-65, 647, y), point(-65, 666, y)), y === 37 || y === 42.5, 'y=' + y)
})
test('the Eighth Street tower stands behind its open deck in rendering and visibility', () => {
  const lot = groundLots(site('651841').p)[0]
  const y = (city.ground(...lot[0]) + city.ground(...lot[1])) / 2
  for (const near of [true, false]) {
    const m = mesh('651841', near)
    close(hit(m, -12, 583), y + 26.35)
    close(hit(m, -1, 583), y + 105.461)
  }
  for (const [u, h, clear] of [
    [-12, 45, 0],
    [-12, 55, 1],
    [-1, 55, 0],
    [-1, 129, 1],
  ]) {
    assert.equal(city.visible(point(u, 574, h), point(u, 593, h)), !!clear, [u, h].join())
  }
  assert.ok(city.blocked(...avenue(-17, 584)))
  assert.ok(!city.blocked(...avenue(-18.45, 584)))
})
test('the limestone block on Seventh and the barrel crown opposite the theatre keep separate roofs', () => {
  for (const near of [true, false]) {
    const stone = mesh(sampson, near)
    close(hit(stone, -66, 691), 36.71)
    close(hit(stone, -100, 692), 36.13)
    close(hit(stone, -67.73, 695.55), 39.13)
    close(hit(mesh(artsBlock, near), -63, 621), 39.61)
  }
})
test('both faces at Eighth advance with the simulation minute and retain opposite outward normals', () => {
  const clock = new TowerTime(0, 0, 0, true)
  assert.equal(clock.count, 4)
  const matrix = new T.Matrix4()
  for (const hour of [0, 3.25, 9.75, 23.5, 24]) {
    clock.setTime(hour)
    for (let j = 0; j < 4; j++) {
      clock.getMatrixAt(j, matrix)
      const angle = (hour * Math.PI * 2) / (j % 2 ? 1 : 12)
      const dir = new T.Vector3(0, 1, 0).transformDirection(matrix)
      close(dir.y, Math.cos(angle))
      close(dir.x, (j < 2 ? 1 : -1) * Math.sin(angle))
      assert.ok((j < 2 ? 1 : -1) * matrix.elements[14] * clock.scale.z > 0.155)
    }
  }
})

test('the clock post interrupts a sightline below the awning', () => {
  const across = (y: number) => city.visible(point(-52.6, 577.64, y), point(-50.1, 577.64, y))
  assert.equal(across(24.5), false)
  assert.equal(across(27.5), true)
})
test('old Congress saves move the passerby, infected and occupied vehicle clear of the new walls', async () => {
  const sim = await createSim(w, ['first', 'second'])
  const { players, vehicles: parked, zombies } = sim.state
  const car = parked[0]
  const driver = sim.pos(...avenue(-50.72, 577.67))
  Object.assign(players.first, sim.pos(...avenue(-51.4, 577.67)))
  Object.assign(zombies[0], sim.pos(...avenue(-53.3, 615.8)), { inside: '', roof: '' })
  Object.assign(car, driver, { driver: 'second' })
  Object.assign(players.second, driver, { vehicle: car.id })
  sim.load(sim.save())
  const { players: p, vehicles: v, zombies: z } = sim.state
  assert.ok(!sim.blocked(p.first.x, p.first.z))
  assert.ok(!sim.blocked(z[0].x, z[0].z))
  assert.ok(!sim.blocked(v[0].x, v[0].z, vehicles[v[0].name].r))
  assert.equal(v[0].x, p.second.x)
  assert.equal(v[0].z, p.second.z)
  const saved = sim.save()
  sim.load(saved)
  assert.ok(saved === sim.save())
})

test('the six stone piers guard the columns and narrow views between doors', () => {
  for (let i = 0; i <= 5; i++) {
    const v = 628.5 - 2.92 * i
    assert.ok(city.blocked(...avenue(-52.84, v), 0.35))
    assert.ok(!city.blocked(...avenue(-52.27, v), 0.35))
    assert.equal(city.visible(point(-52.86, v - 0.9, 24), point(-52.86, v + 1.1, 24)), false, 'pier ' + i)
  }
})
test('Congress pavements turn around the clock, marquee and hotel columns', () => {
  const display = profileStreets(clearRoads(w), w)
  const route = display.sidewalks!.filter((r) =>
    r.p.some(([x, z]) => {
      const [u, v] = inAvenue(x, z)
      return v > 576.7 && v < 668.01 && u > -53 && u < -19.4
    })
  )
  let checked = 0
  for (const r of route) {
    for (let j = 1; j < r.p.length; j++) {
      const [x, z] = r.p[j - 1]
      const dx = r.p[j][0] - x,
        dz = r.p[j][1] - z
      const n = Math.ceil(Math.hypot(dx, dz) * 10)
      for (let i = 0; i <= n; i++) {
        const a = x + (dx * i) / n,
          b = z + (dz * i) / n
        const [u, v] = inAvenue(a, b)
        if (u < -53 || v < 577) continue
        assert.ok(!city.blocked(a, b, r.w / 2), [u, v, r.w].join())
        assert.ok(!inLane(display, a, b), [u, v, 'road'].join())
        checked++
      }
    }
  }
  assert.ok(checked > 2000)
})
test('nine Congress blocks keep paired cycling lanes and sloped paving clear of intersections', () => {
  const display = profileStreets(clearRoads(w), w)
  const selected = display.roads.filter((r) => congressBlock(r))
  assert.deepEqual(
    selected.map((r) => congressBlock(r)).sort((a, b) => a - b),
    [100, 200, 300, 400, 500, 600, 700, 800, 900, 1000]
  )
  for (const r of selected) {
    const { local, len } = avenueFrame(r)
    const markings = new Batch(),
      walks = new Batch()
    avenuePaint(r, markings, city.ground, 12, len - 12)
    avenuePaving(r, walks, city.ground, display)
    assert.ok(walks.idx.length > 500 && markings.idx.length > 600)
    const fit = paving(r)
    const lines = new Set<number>()
    for (let i = 0; i < markings.pos.length; i += 3) {
      const [x, y, z] = markings.pos.slice(i, i + 3)
      const [s, d] = local(x, z)
      if(congressBlock(r)===100){
        const [u,v]=inAvenue(x,z),h=y-city.ground(x,z)
        assert.ok(v>1229.99&&v<1314.01&&u> -52&&u< -25,[u,v].join())
        assert.ok(h>.058&&h<.3,[u,v,h].join())
        if(Math.abs(h-.112)<1e-4)lines.add(Math.round((u-along(gateway.yellow,v))*1000))
        continue
      }
      if(congressBlock(r)===200){
        // This block is registered against the two crosswalks. The raised
        // bypass extends beyond the old curb, behind the loading island.
        const [u,v]=inAvenue(x,z)
        assert.ok(v>1122.02&&v<1210.89&&u>-52.92&&u< -22.54)
        const h=y-city.ground(x,z)
        assert.ok(h>.058&&h<.3)
        if(Math.abs(h-.115)<1e-4)lines.add(Math.round((u-along(layout.yellow,v))*1000))
        continue
      }
      assert.ok(s >= 11.84 && s <= len - 11.84)
      if (fit)
        assert.ok(
          -d > fit.offset(s, -10) && -d < fit.offset(s, 10),
          JSON.stringify([s, d, fit.offset(s, -10), fit.offset(s, 10)])
        )
      else assert.ok(Math.abs(d) < 9.5)
      assert.ok(y - city.ground(x, z) > 0.103)
      // Invert the fitted shoulder when checking separation stripes.
      // The edge of Fourth follows a different lane group than Fifth.
      let offset=d+(fit?.offset(s,0)??0)
      if(fit && congressBlock(r)<=400 && Math.abs(offset)>6.4){
        const side=Math.sign(offset)
        const reach=side*(fit.offset(s,0)-fit.offset(s,-side*10))
        offset=side*(6.4+(Math.abs(offset)-6.4)*3.6/(reach-6.4))
      }
      lines.add(Math.round(offset*100))
    }
    if(congressBlock(r)===100){
      for(const edge of [2874,2986,-2944,-3056,-5894,-6006,-8854,-8966])assert.ok(lines.has(edge),String(edge))
    }else for (const side of [-1, 1])
      for (const x of congressBlock(r)===200?[2984,3112,6344,6456]:congressBlock(r)===500 ? [414, 426, 694] : [314, 326, 634, 646, 706, 718, 922, 934])
        assert.ok(lines.has(side * x))
    for (let i = 0; i < walks.pos.length; i += 3) {
      const [x, y, z] = walks.pos.slice(i, i + 3)
      assert.ok(!inLane(display, x, z))
      const h = y - city.ground(x, z)
      assert.ok(h > 0.02 && h < 0.15)
    }
  }
})
test('the historic glass carries its own reflection lookup without losing the night floor index', () => {
  const g = new Batch()
  const p: [number, number, number] = [0, 0, 0]
  g.quad(p, p, p, p, 0)
  const prefix = g.uv.slice()
  for (const row of [0, 1, 2308, 4063]) {
    const start = g.uv.length
    g.quad(p, p, p, p, 0)
    windowBand(g, 2, 23, 40)
    probeWindows(g, start, (row + 0.5) / 4064)
    assert.deepEqual(g.uv.slice(0, prefix.length), prefix)
    for (let j = start + 1; j < g.uv.length; j += 2) {
      const v = Math.fround(g.uv[j])
      const recovered = (Math.floor(v / 128) - 0.5) / 65536
      assert.equal(Math.floor(recovered * 4064), row)
      assert.equal(v % 128, j - start < 4 ? 23 : 24)
    }
  }
})

test('the four displaced avenue trees have clear grates outside the traffic lanes', () => {
  const display = profileStreets(clearRoads(w), w)
  const moved = display.trees!.filter((p) => treeByShop(p) !== p)
  assert.equal(moved.length, 4)
  for (const source of moved) {
    const [x, z] = treeByShop(source)
    const g = new Batch()
    treeGrate(g, x, z, city.ground, display)
    assert.ok(g.idx.length > 0, source.join())
    for (let i = 0; i < g.pos.length; i += 3) {
      assert.ok(!inLane(display, g.pos[i], g.pos[i + 2]))
      assert.ok(!city.blocked(g.pos[i], g.pos[i + 2], 0.02))
    }
  }
})

test('upper Congress separators stay in the buffers and both walk edges meet each corner', () => {
  // Check both the source centerlines and the shifted Tenth/Eleventh crowns.
  for (const shifted of [false, true]) {
    const streets = clearRoads(w)
    const display = {
      ...streets,
      roads: streets.roads.map((road) => ({
        ...road,
        p: road.p.map(([x, z]): Point => {
          if (shifted && x === -139.5 && z === 320.9) return avenue(-33.05, inAvenue(x, z)[1])
          if (shifted && x === -107.1 && z === 216.1) return avenue(-32.9, inAvenue(x, z)[1])
          return [x, z]
        }),
      })),
    }
    const selected = display.roads.filter((r) => congressBlock(r) >= 800)
    assert.equal(selected.length, 3)
    for (const r of selected) {
      const { local, len } = avenueFrame(r)
      const { from, to } = approaches(display, r, 1)
      const paint = new Batch(),
        walk = new Batch()
      avenuePaint(r, paint, city.ground, from, to)
      avenuePaving(r, walk, city.ground, display)
      const sides = [-1, 1]
      const stations = [new Set<number>(), new Set<number>()]
      for (let i = 0; i < paint.pos.length; i += 3) {
        const [x, y, z] = paint.pos.slice(i, i + 3)
        if (y - city.ground(x, z) < 0.8) continue
        const [s, d] = local(x, z)
        assert.ok(Math.abs(Math.abs(d) - 6.76) < 0.07)
        assert.ok(s > from + 2 && s < to - 2 && !inLane(display, x, z, r))
        stations[Number(d > 0)].add(Math.round(s))
      }
      for (const side of sides) {
        assert.ok(stations[Number(side > 0)].size >= 12)
        let first = len,
          last = 0
        for (let i = 0; i < walk.pos.length; i += 3) {
          const [x, y, z] = walk.pos.slice(i, i + 3)
          assert.ok(!inLane(display, x, z) && y > city.ground(x, z))
          const [s, d] = local(x, z)
          if (Math.abs(d * side - 10.27) > 0.001) continue
          first = Math.min(first, s)
          last = Math.max(last, s)
        }
        assert.ok(first < 10 && last > len - 10)
      }
    }
    let count = 0
    for (const [x, z] of display.trees ?? []) {
      const [, v] = inAvenue(x, z)
      if (v < 246 || v >= 578) continue
      const g = new Batch()
      treeGrate(g, x, z, city.ground, display)
      if (!g.pos.length) continue
      count++
      for (let i = 0; i < g.pos.length; i += 3) {
        const [a, , b] = g.pos.slice(i, i + 3)
        assert.ok(!inLane(display, a, b) && !city.blocked(a, b, 0.02))
      }
    }
    assert.ok(count >= 26)
  }
})
