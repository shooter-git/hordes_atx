import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import * as T from 'three'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { cockpit, rollingFrame, vehicle } from '../src/fleet'
import {
  assemble, assembleCabin, barGlow, cabinFiles, coat, decodeFleet, dressVehicle, driveCabin, fleetReady, install, installCabin, installKits,
  loadFleet, modelled, modelledFrame, modelledKit, siren, sources, vehicleWear, without, type CabinState, type FleetFile, type Fitted,
} from '../src/fleetModel'
import { bodyFinish, finish, newWear, type Wear } from '../src/fleetShade'
import { dressKits } from '../src/kitArt'
import { vehiclePose, wheelSpans } from '../src/settle'
import { hulls, kits, type Kit, type Vehicle } from '../src/sim'
import { drawLettering, drawn as badge, slab } from '../src/fleetSheet'
import { drawn, nobodys } from './drawn'

const folder = 'public/models/fleet/'
await MeshoptDecoder.ready
const read = (entry: string): FleetFile => {
  const [name, part] = entry.split('!')
  const data = readFileSync(folder + name + '.bin')
  return without(decodeFleet(data.buffer.slice(data.byteOffset, data.byteOffset + data.length) as ArrayBuffer, MeshoptDecoder), part)
}
const formerly = Object.fromEntries(
  ['Sedan', 'Police cruiser', 'Pickup', 'City bus', 'Fire truck', 'Golf cart', 'Pedicab', 'Bike', 'E-scooter', 'Kayak', 'Pontoon boat'].map((n) => [n, true])
)
const built = new Map(Object.keys(sources).map((name) => [name, vehicle(name)]))
const car = (name: string, more: Partial<Vehicle> = {}): Vehicle => ({
  id: 'test', name, driver: '1', x: 0, y: 0, z: 0, yaw: 0, hp: 100, speed: 6, inside: '', roof: '', ...more,
})

test('without a page nothing loads and the bodies built in code stay in use', async () => {
  await loadFleet()
  for (const [name, o] of built) {
    assert.equal(fleetReady(name), false)
    assert.equal(o.userData.fleet, undefined)
    assert.ok(o.children.length > 0, name)
  }
  assert.throws(() => decodeFleet(new TextEncoder().encode('<!doctype html>').buffer as ArrayBuffer, MeshoptDecoder))
})

test('the models stay inside their download', () => {
  const bytes = readdirSync(folder).reduce((n, f) => n + statSync(folder + f).size, 0)
  assert.ok(bytes < 6e6, String(bytes))
})

test('each modelled body keeps the size, hubs and tyre contact the simulation uses', () => {
  for (const [name, list] of Object.entries(sources)) {
    const kind: Fitted = assemble(list.map(read))
    install(name, kind)
    const [w, front, rear, h] = hulls[name]
    const { min, max } = kind.parked[0].boundingBox!
    assert.ok(max.x <= w + 0.25 && min.x >= -w - 0.25, name + ' width')
    // The hull leaves room ahead of the bus for mirrors on their arms.
    assert.ok(front + min.z > -0.12 && front + min.z < 0.32 && Math.abs(max.z - rear) < 0.15, `${name} length ${min.z} ${max.z}`)
    // Thin aerials may stand above the hull.
    assert.ok(max.y > h - 0.2 && max.y < h + 1.1, `${name} height ${max.y}`)
    const old = rollingFrame(built.get(name)!)
    const place = (v: T.Vector3) => [v.x, v.y, v.z].map((k) => k.toFixed(3)).join()
    // The newer kinds never had one built in code: a sedan stands in for them.
    const own = name in formerly
    const hubs = kind.wheels.map((k) => place(k.hub)).sort()
    if (own) assert.deepEqual(hubs, old ? old.children.slice(1).map((m) => place(m.position)).sort() : [], name)
    if (hubs.length) {
      const [track, extent] = wheelSpans(car(name))
      assert.ok(Math.abs(Math.max(...kind.wheels.map((k) => k.hub.z)) - extent) < (own ? 0.35 : 0.001), name)
      if (!own) assert.ok(Math.abs(Math.max(...kind.wheels.map((k) => k.hub.x)) - track) < 0.001, name)
    }
    for (const { hub, geometry } of kind.wheels) {
      geometry.computeBoundingBox()
      const r = -geometry.boundingBox!.min.y
      assert.ok(Math.abs(r - hub.y) < 0.004, `${name} tyre ${r} at ${hub.y}`)
    }
    const [near, middle, far] = kind.triangles
    assert.ok(near < 46000 && middle < near * 0.55 && far < 8000 && far <= middle, `${name} ${kind.triangles}`)
  }
})

test('paint is steady for one vehicle and varied along a street', () => {
  const street = Array.from({ length: 40 }, (_, i) => coat('Sedan', 'v' + i))
  assert.deepEqual(street, Array.from({ length: 40 }, (_, i) => coat('Sedan', 'v' + i)))
  assert.ok(new Set(street).size > 4)
  assert.ok(street.filter((c, i) => c === street[i + 1]).length < 12)
  // The bonnet ahead of the driver is the same car's.
  const paint = (o: T.Group) => (o.userData.fleet ?? o.userData.cabin).wear.coat.value[0].getHex()
  installCabin('Sedan', assembleCabin(cabinFiles['Sedan'].map(read)))
  for (const id of ['a', 'b', 'c']) assert.equal(paint(vehicle('Sedan', id)), paint(cockpit('Sedan', id)))
})

test('modelled wheels follow the road, steer and give way to the parked body again', () => {
  for (const name of ['Sedan', 'City bus', 'Fire truck', 'Pedicab', 'Bike']) {
    const o = vehicle(name, 'x'), before = o.children.slice()
    assert.ok(o.userData.fleet)
    const v = car(name)
    const level = (x: number, z: number) => 0.06 * x - 0.09 * z
    assert.ok(vehiclePose(o, v, level, 1))
    const frame = o.children.at(-1)!
    assert.equal(frame.children[0].name, 'frame')
    const tyres = frame.children.slice(1)
    assert.ok(tyres.length >= 2 && tyres.every((t) => t.name === 'wheel'))
    for (const t of tyres) {
      const at = t.getWorldPosition(new T.Vector3())
      assert.ok(Math.abs(at.y - t.position.y - level(at.x, at.z)) < 0.012, name)
    }
    assert.equal(before[0].visible, false)
    assert.equal(vehiclePose(o, { ...v, driver: '', speed: 0 }, level, 1), false)
    assert.deepEqual(o.children, before)
    assert.ok(before[0].visible)
  }
})

test('detail falls away with distance, sooner at Low, and a wreck burns', () => {
  const o = vehicle('Sedan', 'y'), v = car('Sedan', { driver: '', speed: 0 })
  const { body, glass, kind, wear } = o.userData.fleet
  const at = (away: number, quality: number) => {
    dressVehicle(o, v, away, quality, 0, 0, 1 / 60)
    return kind.parked.indexOf(body.geometry)
  }
  assert.deepEqual([3, 25, 90].map((d) => at(d, 2)), [0, 1, 2])
  assert.equal(glass.visible, false)
  assert.equal(at(3, 2), 0)
  assert.equal(glass.visible, true)
  assert.ok(at(30, 0) > at(30, 3))
  assert.equal(wear.wear.value.z, 0)
  v.hp = 0
  dressVehicle(o, v, 5, 2, 1, 0, 1 / 60)
  assert.equal(wear.wear.value.z, 1)
  assert.equal(wear.lamps.value.x, 0)
  v.hp = 100
  v.driver = '1'
  dressVehicle(o, v, 5, 2, 1, 0, 1 / 60)
  assert.ok(wear.lamps.value.x > 0.9 && wear.lamps.value.y > 0)
})

test('the police word stands on the front door on both sides, and only police cars are numbered', () => {
  // Each flank's lettering whose cell holds this point of the sheet, as [z, u] pairs.
  const panel = (file: string, side: number, u: [number, number], v: [number, number]) => {
    const out: [number, number][] = []
    for (const p of read(file).parts) {
      if (p.name !== 'letters' && p.name !== 'plates') continue
      for (let i = 0; i < p.count; i++) {
        const [x, , z] = p.position.subarray(i * 3), [a, b] = [...p.sheet.subarray(i * 2, i * 2 + 2)].map((k) => k / 256)
        if (x * side > 0.7 && a >= u[0] && a <= u[1] && b >= v[0] && b <= v[1]) out.push([z, a])
      }
    }
    return out.sort((a, b) => a[0] - b[0])
  }
  for (const side of [-1, 1]) {
    // src/fleetShade.ts draws the word 1.7 times smaller from the panel's front
    // end: the cell's left on the left flank, its right on the right.
    const word = panel('police', side, [0.25, 0.5], [0.87, 1]).filter(([z]) => z > -0.6)
    const [front, rear] = [word[0], word.at(-1)!]
    assert.ok(Math.abs(front[1] - (side < 0 ? 0.25 : 0.5)) < 0.005, String(front))
    const end = front[0] + (rear[0] - front[0]) / 1.7
    // The door runs from about -0.9 to its gap at 0.115.
    assert.ok(front[0] > -0.62 && end > 0 && end < 0.1, `${front[0]} ${end}`)
    // The troopers' numbers lie past where the shader leaves them off, the police's short of it.
    const number = (file: string) => panel(file, side, [0.5625, 0.625], [0.9375, 1]).map(([z]) => z)
    assert.ok(Math.min(...number('trooper')) > 2 && Math.max(...number('police')) < 2)
  }
})

test('no patrol car or its screens names a real police force, or has a number in the range one uses', async () => {
  const { words, paths } = await drawn(drawLettering)
  for (const line of ['POLICE', 'OFFICER', 'STATE TROOPER', 'POLICE DISPATCH', 'TROOPER DISPATCH']) assert.ok(words.some((w) => w.includes(line)), line)
  // The slab capitals are outlines, not text.
  assert.equal(paths.map((d) => Object.keys(slab).find((l) => slab[l][1] === d)).join(''), 'STATETROOPER')
  // The fire engine keeps its own.
  assert.ok(words.includes('AFD ENGINE 1') && words.some((w) => w.includes('AUSTIN FIRE DEPARTMENT')))
  nobodys(words.map((w) => w.replace(/AUSTIN FIRE DEPARTMENT|AFD/, '')))
  assert.equal(new Set(words.filter((w) => /^\d-\d\d$/.test(w))).size, 8)
  for (const line of words) assert.doesNotMatch(line, /\b9[2-4]\d\d\b/)
})

test("the white roof is the city patrol car's alone, and lies between the sedan's own grooves", () => {
  for (const name of Object.keys(sources))
    for (const id of ['', 'a', 'v10', 'v15']) {
      const { w } = (vehicle(name, id).userData.fleet as { wear: Wear }).wear.roof.value
      assert.equal(w > 0.5, name === 'Police cruiser', name)
    }
  // A vehicle nobody has dressed has none either.
  assert.equal(newWear().roof.value.w, 0)
  const material = bodyFinish(newWear()), s = { ...T.ShaderLib.standard, uniforms: {} } as unknown as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(s, {} as T.WebGLRenderer)
  const gate = s.fragmentShader.indexOf('if(roof.w>.5){'), white = s.fragmentShader.indexOf('float white=')
  assert.ok(gate > 0 && white > gate && s.fragmentShader.split('float white=').length === 2)
  // The shell every sedan shares: one paint above the glass line, no second one.
  const [, half, bow, middle] = /vec3\(([.\d]+)-([.\d]+)\*\(at\.y-([.\d]+)\)/.exec(s.fragmentShader)!.map(Number)
  const [from, to] = (vehicle('Police cruiser', 'a').userData.fleet as { wear: Wear }).wear.roof.value.toArray()
  let groove = 0
  for (const part of read('sedan').parts)
    for (let i = 0; i < part.count; i++) {
      const [x, y, z] = part.position.subarray(i * 3), [kind, , gap] = part.surf.subarray(i * 4)
      if (y > 1.25) assert.notEqual(kind, finish('paint2'), `${x} ${y} ${z}`)
      if (y < 1.36 || gap || Math.abs(x) < 0.4 || z < from || z > to) continue
      groove++
      assert.ok(Math.abs(Math.abs(x) - half + bow * (z - middle) ** 2) < 0.002, `${x} ${z}`)
    }
  assert.ok(groove > 8, String(groove))
  // Seen before the model has loaded.
  const top = (name: string) => {
    const colours = new Set<string>()
    built.get(name)!.traverse((o) => {
      const g = (o as T.Mesh).geometry, p = g?.getAttribute('position'), c = g?.getAttribute('color')
      for (let i = 0; p && c && i < p.count; i++)
        if (p.getY(i) > 1.49 && p.getY(i) < 1.51 && Math.abs(p.getX(i)) > 0.5) colours.add(new T.Color(c.getX(i), c.getY(i), c.getZ(i)).getHexString())
    })
    return [...colours]
  }
  assert.equal(top('Sedan').length, 1)
  assert.equal(top('Police cruiser').length, 2)
})

test("the city's patrol car has door handles, a guard, a bar and wheels of its own", () => {
  const sedan = read('sedan'), bare = read('sedan!wheel+handles'), city = new Map(read('police').parts.map((p) => [p.name, p]))
  const material = bodyFinish(newWear()), s = { ...T.ShaderLib.standard, uniforms: {} } as unknown as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(s, {} as T.WebGLRenderer)
  // Where the doors are cut away over the cups, and that it is on this car only.
  const cut = /cup=vLocal\.zy-\(vLocal\.z<([.\d]+)\?vec2\(([-.\d]+),([.\d]+)\):vec2\(([-.\d]+),([.\d]+)\)\);\s+if\(dot\(cup,cup\)<([.\d]+)\) discard/.exec(s.fragmentShader)!
  const [, , z0, y0, z1, y1, reach] = cut.map(Number), wide = Math.sqrt(reach)
  assert.ok(s.fragmentShader.lastIndexOf('if(roof.w>.5){', cut.index) > s.fragmentShader.lastIndexOf('#ifndef CABIN', cut.index))
  const near = (y: number, z: number) => [[z0, y0], [z1, y1]].findIndex(([a, b]) => Math.hypot(z - a, y - b) < wide)
  const corners = (p: FleetFile['parts'][number], level = 0) => Array.from(p.index[level], (i) => [...p.position.subarray(i * 3, i * 3 + 3)])
  // The sedan's own handles go, at every level, and nothing else of it does.
  for (const [i, part] of sedan.parts.filter((p) => p.name !== 'wheel').entries())
    for (let level = 0; level < 3; level++) {
      const was = corners(part, level), left = corners(bare.parts[i], level), gone = was.length - left.length
      assert.equal(gone > 0, part.name === 'fine' && level < 2, `${part.name} ${level}`)
      if (!gone) continue
      assert.ok(gone / 3 < 400, String(gone / 3))
      const kept = new Set(left.map(String))
      for (const [x, y, z] of was.filter((k) => !kept.has(String(k)))) assert.ok(Math.abs(x) > 0.87 && y > 0.74 && y < 0.87 && z > -0.3 && z < 1.1, `${x} ${y} ${z}`)
    }
  // A black handle and a cup under each cut, on both sides, whose edge is
  // under the door's skin all the way round.
  for (const name of ['handles', 'cups']) {
    const part = city.get(name)!, at = new Set<number>()
    assert.ok(part.mirror)
    for (let i = 0; i < part.count; i++) {
      const [, y, z] = part.position.subarray(i * 3), k = near(y, z)
      if (k >= 0) at.add(k)
      assert.equal(part.surf[i * 4], finish(name === 'cups' ? 'paint2' : 'gloss'))
      assert.equal(part.sheet[i * 2] > 128, name === 'cups')
    }
    assert.equal(at.size, 2, name)
  }
  const cups = corners(city.get('cups')!)
  for (const [z, y] of [[z0, y0], [z1, y1]]) assert.ok(Math.max(...cups.filter((c) => Math.abs(c[2] - z) < 0.1).map((c) => Math.hypot(c[2] - z, c[1] - y))) > wide + 0.005)
  // The marks that tell a cup from a door are on no other paint of this car.
  for (const [name, part] of [...city, ...sedan.parts.map((p) => [p.name, p] as const)])
    if (name !== 'cups') for (let i = 0; i < part.count; i++) if (part.surf[i * 4] < 3) assert.ok(part.sheet[i * 2] < 128, name)
  const box = (name: string, k: number) => {
    const all = corners(city.get(name)!).map((c) => c[k])
    return [Math.min(...all), Math.max(...all)]
  }
  // The guard stands inside the head lamps, on the hull's front, clear of the road.
  const close = (a: number[], b: number[], by = 0.012) => a.forEach((k, i) => assert.ok(Math.abs(k - b[i]) < by, `${a} ${b}`))
  close(box('push', 0), [0, 0.372])
  close(box('push', 1), [0.2, 0.81])
  assert.ok(box('push', 2)[0] > -hulls['Police cruiser'][1] - 0.08)
  // A thin bar, 1.16 m long, whose slab clears the white roof.
  close(box('bar', 1), [1.47, 1.529])
  close(box('bar', 0), [0, 0.58])
  // Each end stands on a bracket that reaches from the bar to the door gap. Far
  // off it is left out: a pixel of black on the white roof blinks.
  close(box('feet', 1), [1.36, 1.47])
  assert.equal(city.get('feet')!.index[2].length, 0)
  // Five holes: seen from the side, five gaps on one circle.
  const wheel = read('police').parts.find((p) => p.name === 'wheel')!, mesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ side: T.DoubleSide }))
  mesh.geometry.setAttribute('position', new T.BufferAttribute(wheel.position, 3))
  mesh.geometry.setIndex(new T.BufferAttribute(wheel.index[0], 1))
  const ray = new T.Raycaster(), deep = Array.from({ length: 90 }, (_, i) => {
    const a = (i / 90) * 2 * Math.PI
    ray.set(new T.Vector3(1, 0.14 * Math.cos(a), 0.14 * Math.sin(a)), new T.Vector3(-1, 0, 0))
    return ray.intersectObject(mesh)[0].distance > 0.93
  })
  assert.equal(deep.filter((d, i) => d && !deep.at(i - 1)).length, 5)
  // The troopers keep the bar and the guard they had.
  assert.ok(read('trooper').parts.every((p) => p.name !== 'cups' && p.name !== 'handles'))
})

test("the whole of the city car's front plate shows below its guard's shelf", () => {
  const front = (entry: string) => read(entry).parts.flatMap((p) => {
    const at: number[][] = []
    for (const i of p.index[0]) if (p.surf[i * 4] === finish('decal') && p.position[i * 3 + 2] < -2) at.push([...p.position.subarray(i * 3, i * 3 + 3)])
    return at
  })
  const [, own] = sources['Police cruiser'], shared = sources['Police cruiser'][0]
  assert.ok(front('sedan').length > 0 && !front(shared).length, 'the sedan keeps its plate and the city car does not take it')
  // The rear one stays.
  const rear = (entry: string) => read(entry).parts.find((p) => p.name === 'plates')!.index[0].length
  assert.ok(rear(shared) > 0 && rear(shared) < rear('sedan'))
  const plate = front(own), top = Math.max(...plate.map((q) => q[1])), z = Math.min(...plate.map((q) => q[2]))
  // Past the lower front edge of the shelf, from a standing eye 5 m ahead of it.
  const shelf = read(own).parts.find((p) => p.name === 'push')!, edge = [0, 9, 0]
  for (const i of shelf.index[0]) {
    const [x, y, w] = shelf.position.subarray(i * 3)
    if (x < 0.1 && y > 0.4 && y < 0.55 && w < -2.42 && y < edge[1]) edge.splice(0, 3, x, y, w)
  }
  assert.ok(top < edge[1] - ((1.62 - edge[1]) / 5) * (z - edge[2]), `${top} ${edge}`)
})

test("nothing lettered on the city car reads backwards through its windscreen", () => {
  const material = bodyFinish(newWear()), s = { ...T.ShaderLib.standard, uniforms: {} } as unknown as Parameters<typeof material.onBeforeCompile>[0]
  material.onBeforeCompile(s, {} as T.WebGLRenderer)
  const drop = s.fragmentShader.indexOf('&&inside>.5) discard;')
  assert.ok(drop > 0 && s.fragmentShader.lastIndexOf('if(roof.w>.5){', drop) > s.fragmentShader.lastIndexOf('#ifndef CABIN', drop))
  // Nor do the tail lamps shine forward through it.
  assert.ok(s.fragmentShader.includes('||inside>.5&&') && s.fragmentShader.lastIndexOf('glow=vec3(0.);') > drop)
  // It goes by which side of a triangle is seen: every one must face outward.
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3()
  let seen = 0
  for (const entry of sources['Police cruiser'])
    for (const p of read(entry).parts)
      for (const list of p.index)
        for (let i = 0; i < list.length; i += 3) {
          if (p.surf[list[i] * 4] !== finish('decal')) continue
          ;[a, b, c].forEach((v, k) => v.fromArray(p.position, list[i + k] * 3))
          assert.ok(b.sub(a).cross(c.sub(a)).dot(n.fromArray(p.normal, list[i] * 3)) > 0, p.name)
          seen++
        }
  assert.ok(seen > 50, String(seen))
})

test("the light bar's glow keeps the lenses' time and colours", () => {
  // Both sides flash in one beat, the outer lamps of one with the inner of the other.
  const states = Array.from({ length: 200 }, (_, i) => siren('Police cruiser', i / 240))
  assert.deepEqual([...new Set(states)].sort(), [0, 1, 2])
  // The others keep the beat they had.
  assert.deepEqual([0.02, 0.09, 0.14, 0.32, 0.44, 0.86].map((t) => siren('State trooper SUV', t)), [1, 0, 1, 0, 2, 1])
  const o = modelled('Police cruiser', 'a')!, v = car('Police cruiser', { lights: true, yaw: 0.6, x: 3, z: -2 })
  const right = (p: T.Vector3) => (p.x - v.x) * Math.cos(v.yaw) + (p.z - v.z) * Math.sin(v.yaw)
  // Twelve metres ahead of it, then behind.
  for (const way of [1, -1]) {
    const eye = new T.Vector3(v.x + way * 12 * Math.sin(v.yaw), 1.6, v.z - way * 12 * Math.cos(v.yaw))
    for (let t = 7; t < 9; t += 1 / 60) {
      dressVehicle(o, v, 12, 2, 1, t, 0)
      const lit = vehicleWear(o)!.lamps.value.z, seen = barGlow(v, eye, t, 1)
      assert.deepEqual(seen.map((g) => g.color), lit ? [0xff2020, 0x2a5cff] : [])
      if (!lit) continue
      const [red, blue] = seen.map((g) => right(g.at))
      assert.ok(red < 0 && blue > 0 && (lit === 1) === -red > blue, `${red} ${blue} ${lit}`)
      // In front of all the car's roof on that side, which would cut it.
      for (const g of seen) assert.ok(g.at.distanceTo(eye) < 12 - 0.75)
    }
  }
  // Nor over the head of whoever drives it.
  assert.equal(barGlow({ ...v, x: 0, z: 0, yaw: 0 }, new T.Vector3(-0.37, 1.46, -0.37), 7.6, 1).length, 0)
  // By another beat than the rest of the car goes by: in the night vision
  // goggles the bar burns, or a sixth of the picture would flash.
  const steady = new Set<number>()
  for (let t = 7; t < 9; t += 1 / 60) {
    dressVehicle(o, v, 12, 2, 1, t, 0, false, false, 0)
    steady.add(vehicleWear(o)!.lamps.value.z)
  }
  assert.deepEqual([...steady], [siren(v.name, 0)])
  assert.ok(siren(v.name, 0) && siren('State trooper SUV', 0) && siren('Fire truck', 0))
  // A loaded save or a shared game has another clock than the page: both must
  // be given the page's.
  const [draw, puffs] = ['render', 'effects'].map((f) => readFileSync(`src/${f}.ts`, 'utf8'))
  assert.match(draw, /dressVehicle\([^)]*\)[^\n]*this\.elapsed, dt[,)][^\n]*, this\.beat\)\n\s*dressKits\(o, v, this\.beat\)/)
  assert.match(draw, /get beat\(\) \{\n\s*return this\.goggled \? 0 : this\.elapsed\n/)
  assert.match(draw, /this\.effects\.clock = this\.beat\n\s*this\.effects\.update\(/)
  assert.match(puffs, /barGlow\(v, eye, this\.clock, this\.night\)[\s\S]*const red = Math\.floor\(this\.clock \* 4\)/)
})

test("the city car's wheels are drawn no finer than its body when it moves", () => {
  for (const name of ['Police cruiser', 'Sedan']) {
    const o = modelled(name, 'a')!, v = car(name), frame = modelledFrame(o)!, wheel = frame.children[1] as T.Mesh
    const count = (away: number) => {
      dressVehicle(o, v, away, 2, 0, 0, 1 / 60)
      return wheel.geometry.index!.count
    }
    const near = count(5), middle = count(30), far = count(80)
    if (name === 'Sedan') assert.ok(near === middle && near === far)
    else assert.ok(near > 2 * middle && middle > far && far > 0, `${near} ${middle} ${far}`)
    assert.equal(count(5), near)
  }
})

test("the number on the patrol car's rear flank stands upright and even", () => {
  // The sheet draws the figures leaning by this much (src/fleetSheet.ts).
  const lean = 0.13, words = read('police').parts.find((p) => p.name === 'letters')!
  for (const side of [-1, 1]) {
    const at: number[][] = []
    for (let i = 0; i < words.count; i++) {
      const [x, y, z] = words.position.subarray(i * 3), [u, v] = words.sheet.subarray(i * 2)
      if (x * side > 0.7 && z > 1) at.push([z * -side, y, (u / 255) * 2048, (v / 255) * 1024])
    }
    // Least squares: along the car by the sheet's two ways, then up it.
    const fit = (k: number) => {
      const n = at.length, m = at.reduce((a, r) => a.map((q, i) => q + r[i] / n), [0, 0, 0, 0])
      let uu = 0, uv = 0, vv = 0, ku = 0, kv = 0
      for (const r of at) {
        const u = r[2] - m[2], v = r[3] - m[3], q = r[k] - m[k]
        uu += u * u; uv += u * v; vv += v * v; ku += q * u; kv += q * v
      }
      const d = uu * vv - uv * uv
      return [(ku * vv - kv * uv) / d, (kv * uu - ku * uv) / d]
    }
    const [along, drift] = fit(0), [, up] = fit(1)
    // A stroke that leans on the sheet goes straight up the car.
    assert.ok(along > 0 && Math.abs(along * lean + drift) / up < 0.03, `${along} ${drift} ${up}`)
    // The figures are about 103 dots long and 34 high there.
    assert.ok(Math.abs(along * 103 - 0.26) < 0.01 && Math.abs(up * 34.5 - 0.073) < 0.005, `${along * 103} ${up * 34.5}`)
  }
})

test("the city car's badge is 31 cm high and clear of the lettering on both front doors", () => {
  for (const side of [-1, 1]) {
    const at: number[][] = []
    for (const p of read('police').parts)
      if (p.name === 'letters')
        for (let i = 0; i < p.count; i++) {
          const [x, y, z] = p.position.subarray(i * 3), [u, v] = [...p.sheet.subarray(i * 2, i * 2 + 2)].map((k) => k / 256)
          assert.ok(y < 1.2, 'lettering on the roof')
          if (x * side > 0 && u > 0.88 && v < 0.25) at.push([y, z])
        }
    const reach = (k: number) => [Math.min(...at.map((a) => a[k])), Math.max(...at.map((a) => a[k]))]
    const [foot, head] = reach(0), [front, rear] = reach(1)
    assert.ok(Math.abs(head - foot - 0.314) < 0.01, `${foot} ${head}`)
    // Between the door's front gap and the P of POLICE.
    assert.ok(front > -0.86 && rear < -0.595, `${front} ${rear}`)
  }
})

test("the city car's badge is black, grey and white, and dark enough to tell from the door", () => {
  const light = (hex: string) => {
    const { r, g, b } = new T.Color(hex)
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a: number, b: number) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
  for (const hex of Object.values(badge)) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
    assert.ok(Math.max(r, g, b) - Math.min(r, g, b) <= 12, hex)
  }
  // The white of the door, as src/fleetShade.ts has it under POLICE.
  const door = 0.589
  // From a few steps away rays and field are one tone, half of each.
  assert.ok(contrast((light(badge.face) + light(badge.field)) / 2, door) > 1.7)
  assert.ok(contrast(light(badge.line), door) > 6 && contrast(light(badge.ink), door) > 10)
  for (const white of [badge.gold, badge.first]) assert.ok(contrast(light(white), light(badge.field)) > 5)
  assert.ok(contrast(light(badge.words), light(badge.gold)) > 15)
})

test("the driver's view leaves the road clear and its needles read", () => {
  const ray = new T.Raycaster(), eye = new T.Vector3()
  for (const [name, list] of Object.entries(cabinFiles)) {
    installCabin(name, assembleCabin(list.map(read)))
    const o = cockpit(name, 'z')
    o.updateMatrixWorld(true)
    const solid: T.Object3D[] = []
    o.traverse((m) => {
      if (m instanceof T.Mesh && !(m.material as T.Material).transparent) solid.push(m)
    })
    // The cart's front post stands close by its driver's left.
    for (let yaw = name === 'Golf cart' ? -15 : -18; yaw <= 18; yaw += 3)
      // Couches run up both sides of the barge's deck.
      for (let pitch = name === 'Pontoon boat' ? -3 : -9; pitch <= 15; pitch += 3) {
        const a = (yaw * Math.PI) / 180, b = (pitch * Math.PI) / 180
        ray.set(eye, new T.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)))
        assert.equal(ray.intersectObjects(solid, false).length, 0, `${name} blocks ${yaw}, ${pitch}`)
      }
  }
  const o = cockpit('Sedan', 'z'), state = o.userData.cabin as CabinState
  const v = car('Sedan', { speed: 0 }), sun = new T.Vector3(0, 1, 0)
  driveCabin(o, v, sun, 0, 1 / 60)
  const rest = state.speed!.rotation.z, full = state.hull!.rotation.z
  v.speed = 25
  v.hp = 40
  driveCabin(o, v, sun, 0, 1 / 60)
  assert.ok(state.speed!.rotation.z < rest - 1.5 && state.hull!.rotation.z > full + 1.5)
  for (let i = 0; i < 40; i++) {
    v.yaw += 0.02
    driveCabin(o, v, sun, 0, 1 / 60)
  }
  assert.ok(state.steer!.rotation.z < -0.3)
})

test('every kit for a modelled vehicle has its fitted part', () => {
  installKits(read('kits'))
  // Fitted out of sight.
  const hidden = ['fob', 'runflat', 'silencer', 'ejector']
  for (const [kit, { vehicle: name }] of Object.entries(kits))
    if (sources[name] && !hidden.includes(kit)) assert.ok(modelledKit(kit), kit)
  assert.ok(modelledKit('trailer')!.getObjectByName('cargo'))
  assert.ok(modelledKit('rack')!.getObjectByName('load'))
  // The lamps in the city car's grille do not hang in the air when it is crushed.
  const o = new T.Group(), v = car('Police cruiser', { hp: 40, kits: { lights: true }, dents: [[0, -24, 6, 420, 'wall', 18]] })
  o.add(modelled(v.name, 'k')!)
  Object.assign(o.userData, o.children[0].userData)
  const lamps = () => o.getObjectByName('nose')!.position.z
  dressKits(o, { ...v, dents: [] }, 0)
  assert.equal(lamps(), 0)
  for (let i = 0; i < 60; i++) dressVehicle(o, v, 5, 2, 0, i / 60, 1 / 60)
  dressKits(o, v, 1)
  assert.ok(lamps() > 0.2, String(lamps()))
  assert.equal(modelledKit('flame' satisfies Kit), undefined)
})
