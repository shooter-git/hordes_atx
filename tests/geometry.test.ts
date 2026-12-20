import { stackExterior } from '../src/guadStack'
import {secondWestExterior} from '../src/secondWest'
import districts from '../src/data/districts.json'
import {fourthEastExterior} from '../src/fourthEast'
import { PerspectiveCamera, Raycaster, Vector3 } from 'three'
import { City } from '../src/city'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { heroes, type World } from '../src/world'
import { courts, shaftCenter, universityPoint } from '../src/universityPlan'
import { icon } from '../src/landmarks'
import { corridor } from '../src/corridor'
import { Batch } from '../src/mesh'

test('all landmarks exist and their modeled peaks follow the height table', () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(world)
  for (const key of heroes) {
    const matches = world.buildings.filter(b => b.landmark === key)
    assert.equal(matches.length, 1, key)
    const building = matches[0], forms = new Batch(), lights = new Batch()
    // The streamed county block uses absolute elevations relative to the
    // lake. Its City height starts at MIN_GROUND, not the parcel center.
    if(key==='sixth')stackExterior(building,forms,city.ground,true,.5,lights)
    else if(key==='austonian')secondWestExterior(building,forms,city.ground,true,.5,lights)
    else if(key==='frost')fourthEastExterior(building,forms,city.ground,true,.5,lights)
    const fitted = key==='sixth'||key==='austonian'||key==='frost'||corridor(building, forms, lights, 0, city.ground, true)
    const datum = key === 'sixth' ? 18.58525 : key === 'austonian' ? city.ground(...building.p[0]) : key === 'frost' ? 16.86 : key === 'garage' ? 497.64999 * .3048 - 130.4204 : key === 'jail' ? 497.25 * 0.3048 - 130.4204 : 0
    let peak = fitted ? -Infinity : icon(building, 0, 0, 0, forms, lights)
    for (const batch of [forms, lights]) {
      for (let i = 1; i < batch.pos.length; i += 3) peak = Math.max(peak, batch.pos[i] - datum)
    }
    assert.ok(Math.abs(peak / building.h - 1) <= .03, key + ' peak ' + peak + ' vs ' + building.h)
  }
})

test('landmark access lands on solid roofing across the entire walkable deck', () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(world)
  city.addAccess()
  const ray = new Raycaster(new Vector3(), new Vector3(0,-1,0))
  for (const key of heroes) {
    const room = city.access.find(r => r.name === key)
    assert.ok(room, key + ' has no roof route')
    const building = world.buildings.find(b => b.id === room.id)!
    const forms = new Batch(), lights = new Batch()
    if(key==='sixth')stackExterior(building,forms,city.ground,true,.5,lights)
    else if(key==='austonian')secondWestExterior(building,forms,city.ground,true,.5,lights)
    else if(key==='frost')fourthEastExterior(building,forms,city.ground,true,.5,lights)
    else if (!corridor(building, forms, lights, room.y, city.ground, true)) {
      const base = icon(building, room.x, room.y, room.z, forms, lights)
      if(key!=='capitol')forms.cap(building.p, room.y + base, 0xffffff, key === 'ut' ? courts : undefined)
    }
    // Cast against the actual building below the observation platform. An
    // isolated platform over empty air, or one inside a tower, must fail.
    const surfaces = [forms.mesh()]
    if (lights.pos.length) surfaces.push(lights.mesh())
    for (let dx=-4; dx<=4; dx++) for (let dz=-4; dz<=4; dz++) {
      // Cover the circular terrace through its rim, including the
      // diagonal headings which used to fall outside the supporting wing.
      const radius=key==='austonian' ? districts.austonian.radius : key==='frost' ? 3.4 : Infinity
      const scale=Math.min(1,radius/Math.max(.001,Math.hypot(dx,dz)))
      ray.ray.origin.set(room.roofX+scale*dx, room.y+building.h+20, room.roofZ+scale*dz)
      const hit = ray.intersectObjects(surfaces)[0]
      assert.ok(hit && Math.abs(hit.point.y-room.roofY) <= .2,
        key+' deck at '+dx+','+dz+' expected '+room.roofY+' m, got '+hit?.point.y)
    }
  }
})


test('ten skyline and landmark cameras frame the intended building without intervening walls', () => {
  const world: World = JSON.parse(readFileSync('public/data/world.json', 'utf8'))
  const city = new City(world)
  city.addAccess()
  const profiles: typeof import('./views.json') = JSON.parse(readFileSync('tests/views.json','utf8'))
  const rad = Math.PI / 180
  let count = 0
  for (const view of profiles) {
    if (!view.subject) continue // The other two frame streetscapes.
    count++
    const camera = new PerspectiveCamera(view.fov, 16/9, .045, 5900)
    const x=(view.lon+97.74)*96200, z=(30.2747-view.lat)*110980
    camera.position.set(x, view.elevation || city.ground(x,z)+1.7, z)
    camera.rotation.set(view.pitch*rad, -view.yaw*rad, 0, 'YXZ')
    camera.updateMatrixWorld()
    const building = world.buildings.find(b => b.landmark === view.subject)!
    const room = city.access.find(r => r.id === building.id)!
    for (const ratio of [.75,1]) {
      const [tx,tz] = view.subject === 'ut'
        ? universityPoint(...shaftCenter,room.x,room.z)
        : [room.x,room.z]
      const target = new Vector3(tx, room.y+building.h*ratio, tz)
      assert.ok(city.visible(camera.position,target,room.id), view.name+' occluded')
      const ndc = target.project(camera)
      assert.ok(Math.max(Math.abs(ndc.x),Math.abs(ndc.y),Math.abs(ndc.z)) <= 1, view.name+' clipped')
    }
  }
  assert.ok(count >= 10)
})
