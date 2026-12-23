// Offline architectural massing, one mesh per populated 240 m tile and LOD.
// Keep this independent of the game's procedural details and collision data.
import { NodeIO, Document, Logger } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { meshopt } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'
import earcut from 'earcut'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { fileURLToPath } from 'node:url'

const root = new URL('../', import.meta.url)
const outskirts = process.argv.includes('--skyline')
const output = new URL(outskirts ? 'public/skyline/' : 'raw/tiles/', root)
await mkdir(output, { recursive: true })
const bytes = await readFile(new URL('public/data/world.json', root))
const city = JSON.parse(bytes)
const hash = data => createHash('sha256').update(data).digest('hex')
const size = outskirts ? 720 : 240
// The first row beside Interstate 35 is drawn by the game itself.
const strip = new Set(JSON.parse(await readFile(new URL('src/data/eastAvenue.json',root))).outer.map(b => b.id))
// So are Zilker Park and what stands round it (pipeline/zilker.py).
for (const id of JSON.parse(await readFile(new URL('pipeline/zilker_taken.json',root)))) strip.add(id)
const buildings = outskirts ? JSON.parse(await readFile(new URL('raw/skyline.json',root))).filter(b => !strip.has(b.id)) : city.buildings
const register = ['building_id,footprint,height_source,height_m,tile,plan_check,height_check']
const groups = new Map()
const t = city.terrain

function height(x, z) {
  const u = Math.min(t.cols - 1.0001, Math.max(0, (x - t.x) / t.step))
  const v = Math.min(t.rows - 1.0001, Math.max(0, (z - t.z) / t.step))
  const i = Math.floor(u) + Math.floor(v) * t.cols
  const line = j => t.heights[j] * (1 - u % 1) + t.heights[j + 1] * (u % 1)
  return line(i) * (1 - v % 1) + line(i + t.cols) * (v % 1)
}
for (const building of buildings) {
  const [x,z] = building.p[0].map(k => Math.floor(k / size))
  const key = x + '_' + z
  if (!groups.has(key)) groups.set(key, {x, z, key, objects: []})
  groups.get(key).objects.push(building)
}

await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready])
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder
})
const logger = new Logger(Logger.Verbosity.WARN)

// Input rings wind clockwise in x/z. Triangles must face +Y on tops.
function extrude({p, h, landmark, id}, data) {
  const {indices, positions, normals, colors} = data
  const vertex = (x, y, z, normal, rgb, ao = 1) => {
    positions.push(x, y, z)
    normals.push(...normal)
    colors.push(...rgb.map(c => c * ao))
  }
  const xx = p.map(([x]) => x), zz = p.map(([,z]) => z)
  const cx = (Math.min(...xx) + Math.max(...xx)) / 2
  const cz = (Math.min(...zz) + Math.max(...zz)) / 2
  const base = height(cx, cz), roof = base + h
  const start = positions.length / 3
  for (const [x,z] of p) vertex(x, roof, z, [0,1,0], [.24,.235,.21])
  const triangles = earcut(p.flat())
  for (let i=0; i<triangles.length; i+=3)
    indices.push(start+triangles[i], start+triangles[i+2], start+triangles[i+1])
  const palette = [[.54,.42,.31],[.31,.35,.39],[.42,.28,.22],[.46,.43,.39],[.39,.42,.41]]
  const tint = outskirts ? palette[parseInt(id) % palette.length] : landmark === 'capitol' ? [.68,.39,.25] :
    h > 38 ? [.19,.31,.38] : [.52,.42,.33]
  const sign = p.reduce((s, [x,z], i) => {
    const [u,v] = p[(i+1)%p.length]
    return s+x*v-z*u
  }, 0) > 0 ? -1 : 1
  for(let i=0; i<p.length; i++) {
    const [x,z] = p[i], [u,v] = p[(i+1)%p.length]
    const bottom = Math.min(base-1, height(x,z)-.7, height(u,v)-.7)
    const length = Math.hypot(u-x, v-z)
    if (!length) throw new Error('Degenerate edge on '+id)
    const normal = [sign*(z-v)/length, 0, sign*(u-x)/length]
    const n = positions.length / 3
    vertex(x, bottom, z, normal, tint, .64)
    vertex(u, bottom, v, normal, tint, .64)
    vertex(u, roof, v, normal, tint)
    vertex(x, roof, z, normal, tint)
    if (sign>0) indices.push(n,n+1,n+2,n,n+2,n+3)
    else indices.push(n,n+2,n+1,n,n+3,n+2)
  }
}

async function encode(group, lod, objects) {
  const doc = new Document().setLogger(logger)
  const buffer = doc.createBuffer()
  const data = {positions:[], normals:[], colors:[], indices:[]}
  for(const b of objects) extrude(b, data)
  const attr = (type,array) => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array)
  const primitive = doc.createPrimitive()
    .setAttribute('POSITION', attr('VEC3', new Float32Array(data.positions)))
    .setAttribute('NORMAL', attr('VEC3', new Float32Array(data.normals)))
    .setAttribute('COLOR_0', attr('VEC3', new Float32Array(data.colors)))
    .setIndices(attr('SCALAR', new Uint32Array(data.indices)))
    .setMaterial(doc.createMaterial().setMetallicFactor(.08).setRoughnessFactor(.69))
  const node = doc.createNode(group.key).setMesh(doc.createMesh().addPrimitive(primitive))
  doc.createScene('Austin').addChild(node)
  doc.getRoot().getAsset().copyright = 'City of Austin, USGS 3DEP, © OpenStreetMap contributors, ODbL 1.0'
  await doc.transform(meshopt({encoder:MeshoptEncoder, level:'high', quantizePosition:15}))
  const glb = await io.writeBinary(doc)
  // Decode each buffer before admitting it to the manifest.
  const decoded = await io.readBinary(glb)
  const check = decoded.getRoot().listMeshes()[0].listPrimitives()[0]
  const count = check.getIndices().getCount()
  if (count !== data.indices.length || !check.getAttribute('POSITION').getCount())
    throw new Error('Failed round trip '+group.key)
  if (outskirts && lod === 0) {
    // Verify that all the exported eaves survived quantization, welding and
    // reordering in world metres. A spatial hash keeps the check linear.
    const m = decoded.getRoot().listNodes()[0].getWorldMatrix()
    const attr = check.getAttribute('POSITION'), points = new Map()
    const key = (x,z) => Math.floor(x) * 10000 + Math.floor(z)
    const v = [0,0,0]
    for(let i=0;i<attr.getCount();i++){
      attr.getElement(i,v)
      const pt = [0,1,2].map(j=>m[j]*v[0]+m[j+4]*v[1]+m[j+8]*v[2]+m[j+12])
      const index = key(pt[0],pt[2])
      if (!points.has(index)) points.set(index,[])
      points.get(index).push(pt)
    }
    for(const b of objects){
      const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1])
      const top=height((Math.min(...xs)+Math.max(...xs))/2,(Math.min(...zs)+Math.max(...zs))/2)+b.h
      let error=0
      for (const [x,z] of b.p) {
        let best=Infinity
        for (let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
          for(const pt of points.get(key(x+i,z+j))||[])
            best=Math.min(best,Math.hypot(pt[0]-x,pt[1]-top,pt[2]-z))
        error=Math.max(error,best)
      }
      if(error>=.1) throw new Error('Roof corner discrepancy '+b.id+' '+error)
      register.push([b.id,'COA',b.source,b.h,group.key,error.toFixed(5),'pending'].join(','))
    }
  }
  const path = group.key + '_lod' + lod + '.glb'
  await writeFile(new URL(path, output), glb)
  return {lod, path, count: objects.length, triangles: count/3, bytes: glb.length, sha256: hash(glb)}
}

const manifest = {source:hash(bytes), size, axes:'x east, y up, z south', tiles:[]}
for(const group of groups.values()) {
  const levels = []
  for(const [lod, minHeight] of (outskirts ? [0,10] : [0,20,70]).entries()) {
    const visible = group.objects.filter(b => b.h >= minHeight || b.landmark)
    if (!visible.length) continue
    levels.push(await encode(group, lod, visible))
  }
  manifest.tiles.push({x:group.x, z:group.z, levels})
}
await writeFile(new URL('manifest.json',output), JSON.stringify(manifest,null,2)+'\n')
if(outskirts){
  register[0]=register[0].replace('plan_check','max_corner_error_m')
  await writeFile(new URL('docs/skyline.csv',root),register.join('\n')+'\n')
}
const levels = manifest.tiles.flatMap(t => t.levels)
console.log(manifest.tiles.length, 'tiles,', levels.length, 'GLBs,',
  levels.reduce((n,t)=> n+t.bytes, 0), 'bytes at', fileURLToPath(output))
