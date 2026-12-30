import { within } from './city'
import { CityBatch } from './cityBatch'
import { emptyRooms, raw } from './column'
import { remember } from './remember'
import { guardedGround } from './guardedGround'
import { clearedByCourts, courtsId, courtsPlaza, courtsPoint, courtsPosts, courtsTrees } from './civilCourtsPlan'
import { courtsShrubs } from './civilCourts'
import { policeId, policePoint, policePosts, yardTrees } from './policeHqPlan'
import { policeShrubs } from './policeHq'
import { policeBacking, policeYard } from './policeYard'
import { southArt } from './southArt'
import { isSouthBlock, southBlock } from './southBlocks'
import { quietStreet } from './southPlan'
import { southernLine, southTrees } from './southTrees'
import { socoApron, socoLines, socoWalk } from './southStreet'
import { socoRoad } from './socoPlan'
import {hillGardens} from './westSeventhHillGardens'
import {westSixthHillBeds,westSixthHillSigns,westSixthHillSignPosts} from './westSixthHillSigns'
import {westSeventhHillSigns,westSeventhHillSignPosts} from './westSeventhHillSigns'
import {westEighthSigns,westEighthSignPosts} from './westEighthSigns'
import {westNinthSigns,westNinthSignPosts} from './westNinthSigns'
import { waterlooPlanting } from './waterloo'
import { isWaterloo, parkTrees, waterlooCleared, waterlooPosts } from './waterlooPlan'
import { isRaineyRow, raineyRowPosts } from './raineyRowPlan'
import { eastSixthPosts, isEastSixth } from './eastSixthPlan'
import {westSixthHillStripes} from './westSixthHillStreet'
import {westSeventhHillStripes} from './westSeventhHillStreet'
import {westEighthStripes} from './westEighthStreet'
import {westNinthStripes} from './westNinthStreet'
import {isWestNinthNorth,westNinthNorthPosts} from './westNinthNorthPlan'
import {westSixthHillWestPosts,office as westSeventhOffice} from './westSixthHillWestPlan'
import {isWestSixthHillEast,westSixthHillEastPosts} from './westSixthHillEastPlan'
import {isWestSeventhHillNorth,westSeventhHillNorthPosts} from './westSeventhHillNorthPlan'
import {isWestEighthNorth,westEighthNorthPosts} from './westEighthNorthPlan'
import {isWestSeventhHillSouth,westSeventhHillSouthPosts} from './westSeventhHillSouthPlan'
import {isWestEighthSouth,westEighthSouthPosts} from './westEighthSouthPlan'
import {isWestNinthSouth,westNinthSouthPosts} from './westNinthSouthPlan'
import {nuecesNinthSigns,nuecesNinthSignPosts} from './nuecesNinthSigns'
import {isNinthNorth,ninthNorthPosts} from './ninthNorthPlan'
import {isNinthSouth,ninthSouthPosts} from './ninthSouthPlan'
import {ninthHedges} from './ninthNorth'
import {nuecesTenthSigns,nuecesTenthSignPosts} from './nuecesTenthSigns'
import {regencyGrounds} from './regency'
import {isSampsonHouse,sampsonHousePosts} from './sampsonHousePlan'
import {regencyPosts} from './regencyPlan'
import {nuecesNinthStripes} from './nuecesNinthStreet'
import {nuecesTenthStripes} from './nuecesTenthStreet'
import { westTenthSigns, westTenthSignPosts } from './westTenthSigns'
import { tenthGarden,rioBeds } from './tenthGarden'
import { isWestTenthNorth, westTenthNorthPosts } from './westTenthNorthPlan'
import { isWestTenthSouth, westTenthSouthPosts } from './westTenthSouthPlan'
import { westEighthBounds } from './westEighthRoad'
import { westTenthBounds } from './westTenthRoad'
import { westTenthStripes } from './westTenthStreet'
import { peaseGrounds, yardPosts } from './peaseGrounds'
import { isPeaseCampus, peasePosts } from './peaseCampusPlan'
import { peaseStripes } from './peaseStreet'
import { rioStreetPosts, rioStreet, rioStripes } from './rioEleventhStreet'
import { rioVillaPosts, isRioVilla } from './rioVillasPlan'
import { rioNorthPosts, isRioNorth } from './rioNorthPlan'
import { nuecesRails } from './nuecesEastPlan'
import { allanCanopy } from './antonioWest'
import { antonioSign, antonioPosts } from './antonioWestPlan'
import { gardenWall, bankWall, lotLines, nuecesPosts, nuecesSigns, stoneGarden } from './nuecesStreet'
import { churchDisplay, churchGarden } from './churchGarden'
import { earleStreet, earlePosts } from './earleStreet'
import { eleventhCafe } from './eleventhCafe'
import { grangerStreet, grangerPosts } from './grangerStreet'
import {posadaPlanting} from './posada'
import {rioGrounds} from './rioGrounds'
import {memorialGrade,oaks} from './woodmanseePlan'
import {courtSoil} from './justiceCourtPlan'
import {courtShrubs} from './justiceCourt'
import {bremondGrounds} from './bremondGrounds'
import { ninthSoil, westSoil } from './seventhGrade'
import {plazaGrade as countyPlazaGrade} from './plazaGrade'
import {middleWalk} from './middleWalk'
import {middleWalks,middlePaving} from './middlePaving'
import {upperDocks} from './sideWalk'
import {sixthGround} from './lavacaSixthPlan'
import {refineSixth,sixthTerrain} from './lavacaSixth'
import {upperWalks,upperPaving} from './upperPaving'
import { busLane, lowerTurnCut, sideRoads, westRoad } from './sideStreets'
import { duskFlight, gridPower } from './gridPower'
import {sidePaving,sideWalks} from './sidePaving'
import {cedarGround} from './lavacaMidPlan'
import {cedarTerrain,refineCedar} from './lavacaMid'
import {butlerSpan,trailLanding} from './butlerSpan'
import {isTrailBridge,trailSoil} from './butlerPlan'
import {gatewayPaving} from './gatewayStreet'
import {gatewayWalk,gatewayDocks} from './gatewayWalk'
import {firstEastGround,firstEastTerrain,refineFirstEast} from './firstEastSurface'
import {firstRamp,firstRampTerrain,refineFirstRamp} from './firstRamp'
import {firstRampGround} from './firstRampPlan'
import {secondLot,secondLotRoad} from './secondLot'
import {secondArrival,secondArrivalRoad} from './secondArrival'
import {secondWalk} from './secondWalk'
import { thirdWalk } from './thirdWalk'
import {thirdRefuges,thirdWorks} from "./thirdPaving"
import { fourthWalk,bicycleDocks } from './fourthWalk'
import { paving as fittedRoad } from './pavedEdges'
import { northRoof, westGreenhouse } from './westYardPlan'
import { besideTrees, fixture,fixtureId,placeFurniture,type Fixture } from './furniture'
import { fifthWalk } from './fifthWalk'
import { serviceLanes } from './serviceLanes'
import {northExterior} from './northExterior'
import { hotelId } from './jacintoWaterfrontPlan'
import { hotelWater } from './hotelDeck'
import { poolBox, poolSoil, nearPool } from './hotelDeckPlan'
import { inSite, longCenterId, siteGround, terrainBox } from './longCenterPlan'
import {northLamp} from './northLamp'
import { avenueGrade, roadbedCut, upperSoil } from './avenueGrade'
import { fourthPocket, crossPaint, crossSection, crossStreet,direction, westSixthExit } from './northStreets'
import { bakeryPlaza } from './bakeryPlaza'
import { celebrate, wayfinding,roadside,signsFor,signFinish } from './streetSigns'
import { congressWalls } from './congressWalls'
import { congressWalk,cornerBase } from './congressWalk'
import { ninthExterior, ninthWest } from './ninthWest'
import { offices, bakery } from './tenthPlan'
import { tenthExterior } from './tenth'
import { Paving } from './paving'
import { streetWear, laneTag } from './roadSurface'
import { layMedians } from './medians'
import { measureStreets, measuringStreets } from './streetWidths'
import { layPaint, markStreets, paintStreet, sectionAt, streetPaint, surveyedAt } from './streetPaint'
import { Scenery } from './scenery'
import { Bronzes } from './bronzeFigures'
import { bikewayBuilding, bikewayExterior } from './bikeway'
import {crossesLanding,latticePaving,latticeClearance,replacesLattice} from './lattice'
import {butlerJoin, riverDisplay} from './riverSurface'
import {riverFor} from './riverPlan'
import { creekPatches, creekSoil, creekStreetBridges, refineCreek } from './creekStreetBridges'
import { byCreekStreet, byRaised, byViaduct, keepOn, overCreek, passesUnder, walksBeside } from './creekStreets'
import { shoalCrossings } from './shoalBridges'
import { shoalDeck } from './shoalSpans'
import { byLamar, isLamarSpan, isLamarWalk, lamarGrade } from './lamarPlan'
import { bySite, convention } from './siteYard'
import { stationId } from './amtrak'
import { underTrack } from './unionPlan'
import { byUnion, unionSoil } from './unionYard'
import { byPath } from './railPlan'
import { siteCleared } from './worksPlan'
import { byStadium } from './stadiumPlan'
import { groundsPosts, onGrounds } from './groundsPlan'
import { groundsPaving, groundsPlanting } from './stadiumGrounds'
import { lamarPatches, lamarSoil, lamarUnderpass, refineLamar } from './lamarUnderpass'
import {creekCrossings,onCreekRoad,isCreekSpan,onCreekSpan} from './creekSpans'
import {firstSoil} from './firstGrade'
import {firstDisplay,firstShade} from './firstStreet'
import {isFirst} from './firstPlan'
import {byPfluger,byFirst,replacedSpan,underLamar,lowerGrade} from './bridgeGrade'
import { ParkingFill } from './parkingFill'
import {countyGarage,inGarage} from './garagePlan'
import {garageWire} from './garageWire'
import {sanAntonioPosts,atCornerLight} from './sanAntonioPlan'
import {sanAntonioStreet,curvedLight} from './sanAntonioStreet'
import {parkingPoint} from './parkingSites'
import {parkingFor, openParking, parkingMouth} from './parkingCuts'
import {parkingInterior} from './parkingInterior'
import { GarageCuts } from './garageTerrain'
import {sixth,townClock,clockHeight} from './sixthPlan'
import { squareTerrain, gradePatch, bankPatches, farNormals, refineBank, regrade, holdNormals, releaseNormals } from './squareTerrain'
import { civicBlock, byCivic, inCounty } from './civicGrade'
import { yardMesh } from './yard'
import { squareTrees, wooldridge, replacedTree } from './wooldridge'
import { archive } from './library'
import { atPlaza, stacks, libraryTrees, refineLibrary } from './libraryPlan'
import { librarySite } from './librarySite'
import plaza from './data/plaza.json'
import { atCourt } from './courtGrade'
import { churchId, cornerTrees } from './churchPlan'
import { church } from './ucc'
import { fountainCut, cutGrade } from './fountainCut'
import { underCongress } from './landingPlan'
import { catholicCenter, chapelOaks } from './chapelPlan'
import { chapel } from './chapel'
import { dobieGarage, perimeter } from './mulvaPlan'
import { mulvaHall } from './mulvaHall'
import { cityLamps, signLamps } from './signArt'
import { lowerCorner, openSite } from './worksGround'
import { ConventionSite } from './siteArt'
import { setbacks, steppedBuilding } from './setbacks'
import { campusTrees, refineCampus, isHall } from './hallsPlan'
import { uptownTrees } from './uptownTrees'
import { blanton, inPlaza, museumGround, myrtles } from './blantonPlan'
import { blantonShrubs, canopies } from './blantonArt'
import { pierced } from './blantonShell'
import { FarTrees } from './farTrees'
import { countryside, felled, rooting } from './woods'
import { beyond } from './eastAvenuePlan'
import { changedRings, isAdded, isGone, isNow } from './nowPlan'
import { avenuePosts, lotSheets, roadsideWorks, verge } from './eastAvenueGround'
import { playing } from './sports'
import { offPlay, onPlay, sportPosts } from './sportsPlan'
import { powerPosts } from './substationPlan'
import { parkPosts, underSail } from './parksPlan'
import { confluencePosts, onConfluence, replacesTrail } from './confluencePlan'
import { creekside } from './confluence'
import { onTerrace, polePosts } from './lbjPlan'
import { lbjPlanting } from './lbj'
import { terracePaving } from './terraceArt'
import { unionBrush } from './unionArt'
import { avenueLevel, avenueTerrain, isRefined, refineAvenue } from './eastAvenueLevel'
import avenueCrowns from './data/eastAvenueTrees.json'
import { crowns } from './eastAvenuePack'
import { moonlight, moonPosts } from './moonTowers'
import { isMall, planterPosts, speedway, uptownWalks } from './uptownGround'
import { academicHall } from './academicHall'
import { courts } from './universityPlan'
import { restoration } from './restoration'
import { lightCourts, northCourt, pavilion } from './extension'
import { houses, courtCut, refineCourt } from './extensionPlan'
import { boardwalkCells, pierClear } from './boardwalk'
import { corridor } from './corridor'
import { bedCut, bedTerrain, inBed, refineBed, stream } from './creekBeds'
import { creekMaterial, creekWater } from './creekWater'
import { creekRuns } from './visibleRuns'
import { loadCast } from './complexion'
import { marketTower, monarch, shoal } from './marketTowers'
import { loadRoadReflections, vehicleNight } from './vehicleGlass'
import { campusTower, westgate, union24 } from './campusTowers'
import { StreamRange } from './streamRange'
import { approaches, paintBounds, mast, registeringPedestrians } from './junction'
import { congressBlock, ownMarkings, avenueCrossing, avenuePaint, avenuePaving, treeGrate } from './congressStreet'
import { ZilkerArt } from './zilkerArt'
import { windowPaint, probeWindows } from './windowGrid'
import { shopLow, streetLit } from './poolLight'
import { bevel, cut } from './roadJoin'
import { concrete } from './concrete'
import { curbLine } from './curbs'
import { StreetVisibility, cullDecor, splitting } from './streetVisibility'
import { exterior, family, trim, pitched } from './exteriors'
import levels from './data/levels.json'
import { pools } from './pools'
import { bridgeFixtures, lampSites } from './lampSites'
import { profilingStreets, paintSixth, paveSixth } from './streetProfiles'
import { clearRoads, inLane } from './clearance'
import { meeting, meetLines } from './seamStreets'
import { bridges } from './bridges'
import { lake } from './lake'
import { keepCityTree } from './canopy'
import { laying, walkAfar } from './grounds'
import { shops, historicRow, shopPaint } from './storefront'
import { seaholm } from './seaholm'
import { riverTower } from './river'
import { TerrainBands, coarseIndices } from './terrainBands'
import {mappedCrowns} from './mappedCrowns'
import { artsBlock, avenue, inAvenue } from './avenuePlan'
import { TowerTime } from './towerTime'
import { FarBuildings } from './farBuildings'
import { Planting,cullGrove, grove, loadLeaves, streetTrees, treePost, beds, boulevard } from './trees'
import { dropAfterUpload, handheld, lean } from './device'
import { free } from './free'
import { weld } from './weld'
import { baked, lampAtlas, lightingReady } from './lighting'
import { freewayCell, freewayFloor, hasFreeway } from './freeway'
import { FreewayArt, onFreeway, outsideFreeway, outsideFreewayIndex } from './freewayArt'
import { stone } from './freewayStone'
import { litter } from './strewn'
import { rooftop } from './rooftops'
import { fits, uptownPlates } from './uptownPlan'
import { isOpenDeck, parkingTops, type Top } from './roofDecks'
import { hasExtras, roofExtras } from './roofExtras'
import { cleanTops, needsPaint, repaint, roofing, roofTone } from './roofTones'
import { loadWeather, turf } from './weathering'
import { facadeSkin } from './facadeSkin'
import * as T from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { MeshBVH, acceleratedRaycast } from 'three-mesh-bvh'
import { Batch, hash, type V } from './mesh'
import { raising } from './landmarks'
import { glazing, span } from './panes'
import type { World, Road, Point, Building } from './world'
import type { Access, Simulation } from './sim'

export const night = vehicleNight
const horizon = { value: null as T.Texture | null }
const trailGrain = {value: null as T.Texture | null}
const cityPaint = windowPaint(night,horizon,trailGrain)
const detailPaint = shopPaint(night)
// Cheap distant glazing on both streamed blocks and the outer rings of
// the active city. Preserve world scale across quantized GLB transforms.
const distant = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
distant.onBeforeCompile = (shader) => {
  shader.uniforms.night = night
  shader.uniforms.gridPower = gridPower
  shader.vertexShader =
    'varying vec3 streetPos;varying float wallFace;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nstreetPos=(modelMatrix*vec4(position,1.)).xyz;wallFace=1.-abs(normal.y);'
    )
  shader.fragmentShader =
    'varying vec3 streetPos;varying float wallFace;uniform float night,gridPower;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
    vec2 grid=vec2(streetPos.x+streetPos.z,streetPos.y)/vec2(2.67,3.63);
    float row=1.-smoothstep(.25,.43,abs(fract(grid.y)-.5));
    float bay=1.-smoothstep(.28,.49,abs(fract(grid.x)-.5));
    float windowMask=wallFace*row*bay;
    float panel=fract(sin(dot(floor(grid),vec2(32.1,73.7)))*1189.3);
    float fade=1.-smoothstep(.52,1.66,fwidth(grid.y));
    diffuseColor.rgb*=.84-.41*windowMask*fade;
    totalEmissiveRadiance+=fade*windowMask*step(.85,panel)*night*gridPower*vec3(.47,.30,.12);`
    )
    .replace(
      '#include <opaque_fragment>',
      'if(heatOn.x>0.)heat=mix(heatOf(diffuseColor.rgb,normal,vViewPosition,0.),heatPane(panel,normal,vViewPosition),windowMask*fade);\n#include <opaque_fragment>'
    )
}
const rowFor = new WeakMap<Building, number>()
const facade = facadeSkin(night, horizon)
type Cell = {
  x: number
  z: number
  extent: StreamRange
  distance: number
  buildings: Building[]
  roads: Road[]
  walks: Road[]
  fixtures: Fixture[]
  signs: number[][]
  trees: (Point | [number, number, number, number, number])[]
  planted: Point[]
  group?: T.Group
  details?: T.Group
  // How it was last built: 0 landmarks only, 1 every building in its plain
  // form with the streets (phones), 2 in full.
  level: 0 | 1 | 2
  builtQuality: number
}
const size = 240
const alongFreeway = (w: World) => w.buildings.some((b) => b.id === '587915')
function grid(w: World, x: number, z: number) {
  const t = w.terrain,
    u = Math.max(0, Math.min(t.cols - 1.001, (x - t.x) / t.step)),
    v = Math.max(0, Math.min(t.rows - 1.001, (z - t.z) / t.step))
  const i = Math.floor(v) * t.cols + Math.floor(u),
    s = u % 1,
    q = v % 1,
    a = t.heights
  return (a[i] * (1 - s) + a[i + 1] * s) * (1 - q) + (a[i + t.cols] * (1 - s) + a[i + t.cols + 1] * s) * q
}
const asphalt = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.81,
  polygonOffset: true,
  polygonOffsetFactor: -0.2,
  polygonOffsetUnits: -1,
})
// The membrane is drawn after the opaque courtyard and branches.
// Its frame and lamp hardware stay in the regular building batches.
const tentFilm = new T.MeshStandardMaterial({
  vertexColors: true, side: T.DoubleSide, roughness: .26, transparent: true,
  opacity: .32, depthWrite: false, forceSinglePass: true,
})
const earth = new T.MeshStandardMaterial({ color: 0xd9d2c2, side: T.DoubleSide, roughness: 1 })
export function surfaces(renderer: T.WebGLRenderer, world: World, mobile = false) {
  lampAtlas.value = pools(world)
  baked(earth, asphalt)
  baked(asphalt)
  streetWear(asphalt)
  const loader = new KTX2Loader()
    .setTranscoderPath(import.meta.env.BASE_URL + 'basis/')
    .setWorkerLimit(1)
    .detectSupport(renderer)
  const load = (name: string) => loader.loadAsync(import.meta.env.BASE_URL + 'surfaces/' + name + '.ktx2')
  const tasks = [
    lightingReady,
    load('cast').then((t) => loadCast(dropAfterUpload(t))),
    new T.TextureLoader().loadAsync(import.meta.env.BASE_URL + 'surfaces/skyline.png').then((tex) => {
      tex.flipY = false
      tex.minFilter = tex.magFilter = T.NearestFilter
      tex.generateMipmaps = false
      tex.wrapS = T.RepeatWrapping
      if (tex.image.height !== surveyed(world).length)
        throw Error('Rebake skyline probes after updating the city')
      horizon.value = tex
      loadRoadReflections(surveyed(world), tex)
    }),
  ]
  for (const [name, m] of [
    ['asphalt', asphalt],
    ['turf', earth],
  ] as const)
    for (const type of ['diff', 'nor']) {
      tasks.push(
        load(name + '_' + type)
          .then((t) => {
            dropAfterUpload(t)
            t.wrapS = t.wrapT = T.RepeatWrapping
            if (mobile) dropLevel(t)
            // Keep ordinary trilinear mip filtering on touch devices.
            if (!mobile) t.anisotropy = 4
            if (type === 'diff') {
              t.colorSpace = T.SRGBColorSpace
              m.map = t
              if(m===asphalt)trailGrain.value=t
              else turf.value=t
            } else {
              m.normalMap = t
              m.normalScale.setScalar(0.8)
            }
            m.needsUpdate = true
          })
      )
    }
  tasks.push(
    load('weather').then((t) => {
      t.wrapS = t.wrapT = T.RepeatWrapping
      if (mobile) dropLevel(t)
      loadWeather(t, !mobile)
    }),
    load('leaves').then((t) => {
      t.colorSpace = T.SRGBColorSpace
      if (mobile) dropLevel(t)
      loadLeaves(t)
    })
  )
  return Promise.all(tasks).finally(() => loader.dispose())
}
// A phone never shows the largest level at its size; don't upload it.
function dropLevel(t: T.CompressedTexture) {
  const levels = t.mipmaps as { width: number; height: number; data: Uint8Array }[]
  if (levels.length < 2) return
  free(levels.shift()!.data)
  Object.assign(t.image as object, { width: levels[0].width, height: levels[0].height })
}
/** The first map's buildings, which the reflection probes were baked for. */
const surveyed = (w: World) => (w.zilker ? w.buildings.slice(0, w.buildings.length - w.zilker.buildings.length) : w.buildings).filter((b) => !isAdded(b.id))
/** The register's building nearest to one put up since, whose reflections it borrows. */
function neighbour(w: World, { p: [[x, z]] }: Building) {
  let best = Infinity,
    found = w.buildings[0]
  for (const b of w.buildings) {
    const d = isAdded(b.id) || isGone(b.id) ? Infinity : Math.hypot(b.p[0][0] - x, b.p[0][1] - z)
    if (d < best) [best, found] = [d, b]
  }
  return found
}
// More vertices at the end of a terrain tile.
function grow(g: T.BufferGeometry, more: ArrayLike<number>) {
  const { position, uv } = g.attributes
  const xyz = new Float32Array(position.array.length + more.length),
    tex = new Float32Array((xyz.length / 3) * 2)
  xyz.set(position.array)
  xyz.set(more, position.array.length)
  tex.set(uv.array)
  for (let k = position.count; k < tex.length / 2; k++) {
    tex[k * 2] = xyz[k * 3] / 8
    tex[k * 2 + 1] = xyz[k * 3 + 2] / 8
  }
  g.setAttribute('position', new T.BufferAttribute(xyz, 3))
  g.setAttribute('uv', new T.BufferAttribute(tex, 2))
}
function* terrain(w: World, grade: (x: number, z: number) => number) {
  const rebuilding = w.buildings.some((b) => b.id === convention) && w.terrain.step === 10
  const t = w.terrain,
    group = new T.Group(),
    count = 24
  const extension = w.buildings.some((b) => b.landmark === 'capitol') && t.step === 10
  const lamar = t.step === 10 && w.roads.some(isCreekSpan)
  for (let r = 0; r < t.rows - 1; r += count)
    for (let c = 0; c < t.cols - 1; c += count) {
      const dx = Math.min(t.cols - c - 1, count),
        dz = Math.min(t.rows - r - 1, count)
      const g = new T.PlaneGeometry(dx * t.step, dz * t.step, dx, dz)
      const { position, uv } = g.attributes
      for (let j = 0; j <= dz; j++)
        for (let i = 0; i <= dx; i++) {
          const x = t.x + (c + i) * t.step,
            z = t.z + (r + j) * t.step,
            k = j * (dx + 1) + i
          const h = t.heights[(j + r) * t.cols + i + c]
          position.setXYZ(
            k,
            x,
            (lamar ? lamarGrade(x, z, h) : h) -
              Math.max(inLane(w, x, z) ? 0.33 : 0.085, extension ? roadbedCut(x, z) : 0),
            z
          )
          uv.setXY(k, x / 8, z / 8)
        }
      g.computeVertexNormals()
      g.computeBoundingSphere()
      const m = new T.Mesh(g, earth)
      m.receiveShadow = true
      group.add(m)
      m.userData.fine = g.index
      yield
    }
  const fills = new Map<string,number[]>()
  const save = (id:string) => {
    if(!fills.has(id)) fills.set(id,[])
    return fills.get(id)!
  }
  const garages=parkingFor(w.buildings)
  const gates=garages.map(p=>parkingPoint(p,p.gate,0))
  const trail = boardwalkCells(w)
  const park = t.step === 10 ? w.zilker : undefined
  // Keep complete 10 m triangles around these cuts even in the far
  // terrain. A coarse triangle can cross a cut with its centre outside.
  const twelfthBounds = [[-890,-190,-690,-150],[-920,-150,-390,10],[-920,10,-390,50],[-920,50,-650,70],[-950,70,-650,140],[-950,140,-650,180],[-510,50,-390,170],[-390,-40,-260,170]]
  const civic = t.step === 10 && w.buildings.some((b) => b.id === civicBlock)
  const campusLibrary = t.step === 10 && w.buildings.some((b) => b.id === stacks)
  const hotelPool = t.step === 10 && w.buildings.some((b) => b.id === hotelId)
  const freeway = t.step === 10 && hasFreeway(w)
  const siteTerrain = t.step === 10 && w.buildings.some((b) => b.id === longCenterId)
  for (const child of group.children) {
    yield
    const m = child as T.Mesh<T.PlaneGeometry>
    const { widthSegments: dx, heightSegments: dz } = m.geometry.parameters
    const start = m.geometry.attributes.position
    const c = Math.round((start.getX(0) - t.x) / t.step),
      r = Math.round((start.getZ(0) - t.z) / t.step)
    const x = start.getX(0),
      z = start.getZ(0)
    const cut = extension && x <= 20 && x + dx * 10 >= 0 && z <= -120 && z + dz * 10 >= -150
    // Retain DEM vertices on both bands beside each driveway. A
    // thirty-metre chord can cross the Seaholm apron well above eye level.
    const approaches=gates.filter(([a,b])=>a>x-8&&a<x+10*dx+8&&b>z-8&&b<z+10*dz+8)
    let coarse: ArrayLike<number> = coarseIndices(
      dx,
      dz,
      (i, j) =>
        lamar && refineBed(x + i * 10, z + j * 10) ||
        (freeway && [0, 1, 2].some((a) => [0, 1, 2].some((b) => freewayCell(c + i + a, r + j + b)))) ||
        (siteTerrain && x+i*10+30>terrainBox[0] && x+i*10<terrainBox[2] &&
         z+j*10+30>terrainBox[1] && z+j*10<terrainBox[3]) ||
        approaches.some(([a,b])=>Math.abs(x+i*10+15-a)<23&&Math.abs(z+j*10+15-b)<23) ||
        (hotelPool && nearPool(x + 10 * i, z + 10 * j, 30)) ||
        (extension && twelfthBounds.some(([l,t,r,b]) =>
          x+10*i+30>l && x+10*i<r && z+10*j+30>t && z+10*j<b)) ||
        (extension && (upperSoil(x+10*i+15,z+10*j+15,24)||refineSixth(x+10*i,z+10*j)||refineCedar(x+10*i,z+10*j)||refineFirstEast(x+10*i,z+10*j)||refineFirstRamp(x+10*i,z+10*j))) ||
        (t.step===10 && refineBank(x+10*i,z+10*j)) ||
        (lamar && (refineLamar(x+10*i,z+10*j) || refineCreek(x+10*i,z+10*j))) ||
        (freeway && refineAvenue(x+10*i,z+10*j)) ||
        (civic && x + 10 * i >= -640 && x + 10 * i <= -460 && z + 10 * j >= 150 && z + 10 * j <= 330) ||
        trail(c + i, r + j) ||
        (park && [0, 1, 2].some((a) => [0, 1, 2].some((b) => park.has(x + 10 * (i + a) + 5, z + 10 * (j + b) + 5)))) ||
        (rebuilding &&
          x + 10 * i >= -110 &&
          x + 10 * i <= 200 &&
          z + 10 * j >= 1020 &&
          z + 10 * j <= 1420) ||
        (t.step === 10 && refineCampus(x + 10 * i, z + 10 * j)) ||
        (campusLibrary && refineLibrary(x + 10 * i, z + 10 * j)) ||
        (cut && refineCourt(x + 10 * i, z + 10 * j))
    )
    if (t.step === 10 && x <= 20 && x + dx * 10 >= 60 && z <= -1030 && z + dz * 10 >= -1000) {
      coarse = fountainCut(m.geometry, coarse)
      m.userData.fine = m.geometry.index
    }
    if (campusLibrary && x <= 160 && x + dx * 10 >= 190 && z <= -960 && z + dz * 10 >= -920) {
      coarse = cutGrade(m.geometry, coarse, plaza.pieces, plaza.ring, 30.48)
      m.userData.fine = m.geometry.index
    }
    if (cut) {
      m.geometry.setIndex(courtCut(m.geometry.index!.array, dx + 1, x, z))
      m.userData.fine = m.geometry.index
      coarse = courtCut(coarse, dx + 1, x, z)
    }
    // The Twelfth Street grade crosses into the county terrain tile.
    // Use the same elevation on either side of the tile boundary.
    const twelfthSoil = (a: number, b: number, dem: number) => {
      const [u, v] = inAvenue(a,b)
      // Carry the fine grade past the outer West Avenue and Eleventh walks.
      // Ease back to the cut roadbed outside the surveyed street strip.
      const west = Math.max(0, Math.min(1, (-583-u)/12))
      const tenth = Math.max(0, Math.min(1,(u+846)/10,(-588-u)/10,(v-224)/10,(364-v)/10))
      const weight = Math.max(tenth, Math.min(1,(u+846)/9,(-256-u)/9,(v-74)/9,(250+west*9-v)/9))
      const shoulder = Math.max(0, Math.min(1, (-716-u)/5, (v-92)/10, (222-v)/12))
      // The courtyard and asphalt sheets cover this parcel. Keep the
      // coarse DEM below the angular cuts at the terrace edges.
      const school = Math.max(0,Math.min(1, (u+819)/3,(-720-u)/3,(v-106)/3,(233-v)/3))
      // Preserve the short excavation beside the north return of 708.
      const areaway = Math.max(0,Math.min(1,(u+808)/3,(-792-u)/3,(v-301)/3,(312-v)/3))
      const lot = Math.max(0,Math.min(1,(u+816)/3,(-717-u)/3,(v-235)/4,(342-v)/5))
      const court = Math.max(0,Math.min(1,(u+712)/3,(-605-u)/4,(v-235)/5,(342-v)/4))
      const basin = Math.max(0,Math.min(1,(u+669)/6,(-635-u)/6,(v-258)/6,(295-v)/6))
      const bank = Math.max(0,Math.min(1,(u+817)/2,(-806-u)/2,(v-106)/4,(228-v)/4))
      const base = weight ? dem + weight*(avenueGrade(a,b,grade(a,b))-.19+.095*shoulder-.42*school-1.48*bank-.43*lot-.52*court-1.26*basin-2.32*areaway-dem) : dem
      return v > 346 ? ninthSoil(u,v,base,avenueGrade(a,b,grade(a,b))) : base
    }
    holdNormals(m.geometry)
    if (civic && x < -510 && x + dx * 10 > -650 && z < 180 && z + dz * 10 > 50) {
      coarse = gradePatch(m.geometry, coarse, [-650, 50, -510, 180], (a, b, dem) => {
        if (extension) dem = twelfthSoil(a,b,dem)
        const [u, v] = inCounty(a,b)
        const plaza = Math.min(u + 23, 38 - u, v + 30, 25 - v)
        const memorial = Math.min(u-1,28-u,v-19,51-v)
        const recess = Math.min(u + 60, -35 - u, v + 39, -21 - v)
        const weight = Math.max(0, Math.min(1, Math.max(plaza, recess, memorial) / 3))
        const bed = Math.max(0, Math.min(1,(u-4)/1.8,(21-u)/1.6,(v-21)/2,(42.6-v)/2))
        return courtSoil(u,v,dem + weight * (memorialGrade(u,v,countyPlazaGrade(u,v,avenueGrade(a,b,grade(a,b)))) - .092 - .24*bed - dem))
      })
      m.userData.fine = m.geometry.index
    }
    if (extension) for (const bounds of twelfthBounds) {
      const [l,t,r,b] = bounds
      if (x>=r || x+10*dx<=l || z>=b || z+10*dz<=t) continue
      coarse = gradePatch(m.geometry,coarse,bounds,twelfthSoil)
      m.userData.fine = m.geometry.index
      yield
    }
    if(extension)for(const bounds of [[-990,180,-610,330],[-1020,240,-990,330],[-1130,330,-950,680],[-950,330,-520,550],[-950,550,-550,680]]){
      const [l,t,r,b]=bounds
      if(x>=r||x+10*dx<=l||z>=b||z+10*dz<=t)continue
      coarse=gradePatch(m.geometry,coarse,bounds,(a,b,dem)=>westSoil(a,b,dem,avenueGrade(a,b,grade(a,b))))
      m.userData.fine=m.geometry.index
      yield
    }
    if (civic && x < -460 && x + dx * 10 > -610 && z < 330 && z + dz * 10 > 180) {
      coarse = squareTerrain(m.geometry, coarse, grade)
      m.userData.fine = m.geometry.index
    }
    if(t.step===10)for (const patch of bankPatches){
      const [l,top,r,b]=patch
      if(x>=r||x+10*dx<=l||z>=b||z+10*dz<=top)continue
      coarse=gradePatch(m.geometry,coarse,patch,(x,z,dem)=>{
        const bare=grade(x,z)
        const Y=trailSoil(x,z,firstSoil(x,z,lowerGrade(x,z,bare)))
        // Avoid bringing the bank back up through adjacent paving.
        const edge=(x>-421&&x< -399&&z>1350&&z<1430)?Math.min(z-1350,1430-z):0
        const w=Math.min(1,Math.max(0,edge/3,Math.min(x-l,r-x,z-top,b-z)/3))
        return dem+(Y-Math.max(.094,bare-dem)-dem)*w
      })
      m.userData.fine=m.geometry.index
      yield
    }
    if(lamar)for (const patch of lamarPatches){
      const [l,top,r,b]=patch
      if(x>=r||x+10*dx<=l||z>=b||z+10*dz<=top)continue
      coarse=gradePatch(m.geometry,coarse,patch,(a,b,dem)=>lamarSoil(a,b,dem,inLane(w,a,b)?.33:.085))
      m.userData.fine=m.geometry.index
      yield
    }
    if(lamar)for (const patch of creekPatches){
      const [l,top,r,b]=patch
      if(x>=r||x+10*dx<=l||z>=b||z+10*dz<=top)continue
      coarse=gradePatch(m.geometry,coarse,patch,creekSoil)
      m.userData.fine=m.geometry.index
      yield
    }
    if(extension && x < 100 && x+10*dx > 0 && z < 300 && z+10*dz > 220){
      coarse=gradePatch(m.geometry,coarse,[0,220,100,300],(a,b,dem)=>{
        const h=avenueGrade(a,b,grade(a,b))
        const blend=Math.min(1,Math.max(0,Math.min(a,100-a,b-220,300-b)/5))
        return dem+blend*(h-.31-dem)
      })
      m.userData.fine=m.geometry.index
    }
    if(extension && x < 50 && x+10*dx > -40 && z < 420 && z+10*dz > 330){
      coarse=gradePatch(m.geometry,coarse,[-40,330,50,420],(a,b,dem)=>{
        const h=avenueGrade(a,b,grade(a,b))
        const blend = Math.min(1, Math.max(0, Math.min(a+40,50-a,b-330,420-b)/3))
        return dem+blend*Math.min(0,h-.19-dem)
      })
      m.userData.fine=m.geometry.index
    }
    if(extension && x < -416 && x+10*dx > -524 && z < 747 && z+10*dz > 565){
      coarse=sixthTerrain(m.geometry,coarse,(a,b)=>avenueGrade(a,b,grade(a,b)))
      m.userData.fine=m.geometry.index
    }
    if (hotelPool && x < poolBox[2] && x+10*dx > poolBox[0] && z < poolBox[3] && z+10*dz > poolBox[1]) {
      coarse = gradePatch(m.geometry, coarse, poolBox, poolSoil)
      m.userData.fine = m.geometry.index
    }
    if(siteTerrain && x < terrainBox[2] && x+10*dx > terrainBox[0] && z < terrainBox[3] && z+10*dz > terrainBox[1]){
      // Long Center terrace, retaining walls, upper lawn and Palmer Pond at 1 m.
      coarse=gradePatch(m.geometry,coarse,terrainBox,(a,b,dem)=>{
        const mix=Math.min(1, (a-terrainBox[0])/3, (b-terrainBox[1])/3, (terrainBox[2]-a)/3, (terrainBox[3]-b)/3)
        return dem+mix*(siteGround(a,b,grade(a,b))-(inLane(w,a,b)?0.33:0.085)-dem)
      })
      m.userData.fine=m.geometry.index
    }
    if(extension && x < -490 && x+10*dx > -520 && z < 890 && z+10*dz > 830){
      coarse=cedarTerrain(m.geometry,coarse,(a,b)=>avenueGrade(a,b,grade(a,b)))
      m.userData.fine=m.geometry.index
    }
    if(extension && x < -310 && x+10*dx > -520 && z < 1350 && z+10*dz > 1170){
      const base=(a:number,b:number)=>lowerGrade(a,b,avenueGrade(a,b,grade(a,b)))
      coarse=firstRampTerrain(m.geometry,coarse,base)
      coarse=firstEastTerrain(m.geometry,coarse,base)
      m.userData.fine=m.geometry.index
    }
    if(lamar){
      const dug=bedTerrain({x,z,dx,dz,position:m.geometry.attributes.position.array as Float32Array,fine:m.geometry.index!.array,coarse,other:isRefined})
      if(dug){
        const before=[m.geometry.attributes.position.array,m.geometry.attributes.uv.array,m.geometry.index!.array,coarse]
        grow(m.geometry,dug.xyz)
        free(...before)
        m.geometry.setIndex(dug.fine)
        regrade(m.geometry)
        coarse=dug.coarse
        m.userData.fine=m.geometry.index
      }
    }
    if (rebuilding && x <= 200 && x + dx * 10 >= -110 && z <= 1420 && z + dz * 10 >= 1020) {
      coarse = openSite(m.geometry, coarse)
      m.userData.fine = m.geometry.index
      lowerCorner(m.geometry)
      regrade(m.geometry)
    }
    yield
    releaseNormals(m.geometry)
    let tile: GarageCuts | undefined
    if(x < -588 && x+dx*10 > -663 && z < 227 && z+dz*10 > 166 && w.buildings.some(b=>b.id===countyGarage)){
      tile=new GarageCuts(m.geometry,coarse)
      tile.excavate(undefined,save(countyGarage))
    }
    for (const p of garages) {
      const X=p.x+p.dx*p.length*.5,Z=p.z+p.dz*p.length*.5
      const rx=(Math.abs(p.dx)*p.length+Math.abs(p.dz)*p.width)*.5,
        rz=(Math.abs(p.dz)*p.length+Math.abs(p.dx)*p.width)*.5
      if(X+rx<=x || X-rx>=x+dx*t.step || Z+rz<=z || Z-rz>=z+dz*t.step)continue
      yield
      tile??=new GarageCuts(m.geometry,coarse)
      tile.excavate(p,save(p.building??p.id))
    }
    if(tile){
      yield
      coarse=tile.finish()
      m.userData.fine=m.geometry.index
    }
    if(freeway && x<1710 && x+10*dx>90 && z<3270 && z+10*dz>-1550){
      const position=m.geometry.attributes.position
      m.geometry.setIndex(outsideFreewayIndex(m.geometry.index!.array,position))
      m.userData.fine=m.geometry.index
      coarse=outsideFreewayIndex(coarse,position)
    }
    if(park && x < -1580){
      // Zilker Park has a sheet of its own.
      const {position}=m.geometry.attributes
      const outside=(index:ArrayLike<number>)=>{
        const out:number[]=[]
        for(let k=0;k<index.length;k+=3){
          const [a,b,d]=[index[k],index[k+1],index[k+2]]
          if(!park.has((position.getX(a)+position.getX(b)+position.getX(d))/3,(position.getZ(a)+position.getZ(b)+position.getZ(d))/3))out.push(a,b,d)
        }
        return out
      }
      m.geometry.setIndex(outside(m.geometry.index!.array))
      m.userData.fine=m.geometry.index
      coarse=outside(coarse)
    }
    if(freeway){
      const cut=avenueTerrain({x,z,dx,dz,position:m.geometry.attributes.position.array,fine:m.geometry.index!.array,coarse})
      if(cut){
        const {position,uv,normal}=m.geometry.attributes
        grow(m.geometry,cut.xyz)
        free(position.array,uv.array,normal.array)
        m.geometry.deleteAttribute('normal')
        m.geometry.setIndex(cut.fine)
        m.geometry.computeVertexNormals()
        m.geometry.computeBoundingSphere()
        coarse=cut.coarse
        m.userData.fine=m.geometry.index
      }
    }
    farNormals(m.geometry, coarse)
    m.userData.coarse = new T.BufferAttribute(m.geometry.attributes.position.count>65534 ? new Uint32Array(coarse) : new Uint16Array(coarse), 1)
  }
  return { group, fills }
}
function dispose(group: T.Group) {
  group.traverse((obj) => {
    if (obj instanceof T.Mesh) {
      obj.geometry.dispose()
    }
  })
  group.removeFromParent()
}
// A fixture's vertex ranges in its cell's paint and lamp batches.
type Piece = [id: string, paint0: number, paint1: number, lamp0: number, lamp1: number]
// Fold a fixture's vertices onto one point so it vanishes from a shared
// batch. Batch never shares vertices between primitives, and cullDecor
// reorders and rewrites the index buffer, so the vertices are what to edit.
// A host that keeps no CPU copy of a batch can collapse the vertices itself.
export const fixtureHooks: { collapse?: (mesh: T.Mesh, from: number, to: number) => boolean } = {}
function collapse(mesh: T.Mesh | undefined, from: number, to: number) {
  if (mesh && to > from && fixtureHooks.collapse?.(mesh, from, to)) return
  const position = mesh?.geometry.attributes.position
  if (!(position instanceof T.BufferAttribute) || to <= from) return
  const a = position.array
  for (let i = from * 3; i < to * 3; i += 3) a.copyWithin(i, from * 3, from * 3 + 3)
  position.addUpdateRange(from * 3, (to - from) * 3)
  position.needsUpdate = true
}
// Keep the BVH lazy, without retaining a cell's temporary wall, street
// and decoration arrays through the builder's lexical scope.
function castFacade(this: T.Mesh, ray: T.Raycaster, hits: T.Intersection[]) {
  if (!this.geometry.boundsTree) this.geometry.boundsTree = new MeshBVH(this.geometry)
  acceleratedRaycast.call(this, ray, hits)
}

// The windows a block has besides those of its plain walls (src/panes.ts), as
// `reach` finds them: the numbers, and the box they fit in.
type Glass = { list: Float32Array; box: T.Box3 }
function noteGlass({ pos, uv, idx }: Batch): Glass | undefined {
  const [p, u, i] = [pos, uv, idx].map(raw)
  const list = glazing({ pos: p, uv: u, idx: i } as Parameters<typeof glazing>[0], idx.length)
  if (!list.length) return
  const box = new T.Box3(),
    v = new T.Vector3()
  for (let j = 0; j < list.length; j += span)
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]])
      box.expandByPoint(v.set(...([0, 1, 2].map((k) => list[j + k] + a * list[j + 3 + k] + b * list[j + 6 + k]) as V)))
  return { list: new Float32Array(list), box }
}

export class Downtown extends T.Group {
  cells = new Map<number, Cell>()
  paving = new Paving()
  world!: World
  ground!: (x: number, z: number) => number
  // Below the street decks over Shoal Creek.
  private bank!: (x: number, z: number) => number
  // As `ground`, but under West Fifteenth's viaduct rather than on it.
  private below!: (x: number, z: number) => number
  private garages!: ReturnType<typeof parkingFor>
  rooms!: Access[]
  dome = new T.PointLight(0xffc589, 0, 155, 1.7)
  water!: ReturnType<typeof lake>
  // The share of blocks the latest streaming pass has been through.
  streamed = 0
  spans!: Scenery
  gardens!: Scenery
  private walk!: Scenery
  private bronzes?: Bronzes
  private site?: ConventionSite
  private previousQuality = -1
  land!: T.Group
  bands!: TerrainBands
  fill!: ParkingFill
  collision: T.Mesh[] = []
  private solidWalls: T.Mesh[] = []
  outskirts = new FarBuildings(distant)
  revision = 0
  // Street fixtures the simulation has broken. A built cell collapses their
  // triangles; a cell built later leaves them out.
  private broken = new Set<string>()
  clock?: TowerTime
  streetClock?: TowerTime
  sixthClock?: TowerTime
  works?: T.Mesh
  freeway?: FreewayArt
  zilker?: ZilkerArt
  // How high the camera was above the lake when it was last drawn.
  private eye = 0
  hideWorks = false
  // Building the city takes seconds. A host that must keep answering (All
  // the Spaces) passes `later` and runs the steps a few at a time; on its own
  // they run straight through, as they always have.
  constructor(sim: Simulation, later?: (steps: Generator<void, void>) => void) {
    super()
    const steps = this.setup(sim)
    if (later) later(steps)
    else while (!steps.next().done);
  }
  /** A host's hook: each block (and each block's details) as soon as it's built. */
  settled?: (group: T.Group) => void
  private *setup(sim: Simulation) {
    markStreets(sim.world.zilker?.first ?? sim.world)
    measureStreets(sim.world.zilker?.first ?? sim.world)
    const cleared = clearRoads(sim.world)
    yield
    const profiled = yield* profilingStreets(cleared, sim.world)
    yield
    const w = (this.world = riverDisplay(firstDisplay(yield* measuringStreets(profiled, sim.world))))
    this.garages=parkingFor(w.buildings)
    this.rooms = sim.access
    yield
    const hotelPool = w.terrain.step === 10 && w.buildings.some((b) => b.id === hotelId)
    const site = w.terrain.step === 10 && w.buildings.some((b) => b.id === longCenterId)
    this.avenue = alongFreeway(w)
    const spans = (this.dug = w.roads.some(isCreekSpan))
    const bare = (x: number, z: number) =>
      spans && byLamar(x, z) ? lamarGrade(x, z, grid(w, x, z)) : grid(w, x, z) + (this.avenue ? avenueLevel(x, z) : 0)
    const land = (x: number, z: number) =>
      hotelPool && nearPool(x, z) ? sim.ground(x, z) :
      site && inSite(x, z) ? siteGround(x, z, grid(w, x, z)) :
      // Stop the northern garage grade before the raised terrace across Tenth.
      (x > -730 && x < -670 && z > 36 && z < 150 && inAvenue(x,z)[1]<350) ||
      (x > -734 && x < -677 && z > 162 && z < 198) ||
      (x > -640 && x < -517 && z > 64 && z < 161) || byCivic(x, z) || atCourt(x, z) || atPlaza(x, z) ? sim.ground(x, z) : guardedGround(x,z,sixthGround(x,z,cedarGround(x,z,firstEastGround(x,z,firstRampGround(x,z,lowerGrade(x,z,avenueGrade(x,z,bare(x, z))))))))
    const freeway = w.terrain.step === 10 && hasFreeway(w)
    // Street level on I-35's own sheet; its bridges are drawn apart.
    const dug = this.dug ? (x: number, z: number) => land(x, z) + bedCut(x, z) : land
    const street = freeway ? (x: number, z: number) => freewayFloor(x, z) ?? dug(x, z) : dug
    const park = w.zilker
    this.bank = remember(park ? (x, z) => (park.has(x, z) ? park.bare(x, z) : street(x, z)) : street)
    // North Lamar's lanes and islands stay below; its two bridges are drawn whole.
    // The stadium's floors and the railway's bridges are drawn whole too, over the ground.
    this.ground = spans ? (x, z) => (byLamar(x, z) || byStadium(x, z) || bySite(x, z) ? undefined : byUnion(x, z) ? unionSoil(x, z) : shoalDeck(x, z)) ?? this.bank(x, z) : this.bank
    const top = this.ground
    if (spans) this.below = (x, z) => (byViaduct(x, z) ? this.bank : top)(x, z)
    else this.below = top
    const cell = ([x, z]: Point) => {
      const a = Math.floor(x / size),
        b = Math.floor(z / size),
        i = a * 1000 + b
      if (!this.cells.has(i))
        this.cells.set(i, {
          x: (a + 0.5) * size,
          z: (b + 0.5) * size,
          extent: new StreamRange((a + 0.5) * size, (b + 0.5) * size),
          distance: Infinity,
          buildings: [],
          roads: [],
          walks: [],
          fixtures: [],
          signs: [],
          trees: [],
          planted: [],
          level: 0,
          builtQuality: -1,
        })
      return this.cells.get(i)!
    }
    const probed = surveyed(w).length
    w.buildings.forEach((b, i) => {
      if(b.id===sixth){
        const [x,z]=townClock
        this.sixthClock=new TowerTime(x,this.ground(x,z)+clockHeight,z,true)
        this.add(this.sixthClock)
      }
      if(b.id===artsBlock){
        const [x,z]=avenue(-53.10+2.302,577.41+1.04)
        const y=(this.ground(...avenue(-53.10,588.6))+this.ground(...avenue(-53.10,577.41)))/2
        this.streetClock=new TowerTime(x,y+3.79,z,true)
        this.add(this.streetClock)
      }
      if (b.landmark === 'ut') {
        const xs = b.p.map((v) => v[0]),
          zs = b.p.map((v) => v[1])
        const x = (Math.min(...xs) + Math.max(...xs)) / 2,
          z = (Math.min(...zs) + Math.max(...zs)) / 2
        this.clock = new TowerTime(x, this.ground(x, z), z)
        this.works = restoration(x, this.ground(x, z), z)
        this.add(this.clock, this.works)
      }
      rowFor.set(b, i < probed ? (i + 0.5) / probed : isAdded(b.id) ? rowFor.get(neighbour(w, b))! : 0.5)
      if (isGone(b.id)) return
      if (b.id==='677951') return // Removed service structure remains in the historical inventory.
      if(b.id==="677392")return // Gabled public canopy streamed with the county complex.
      // Use a neighboring reflection probe without changing the public outline order.
      if(b.id===northRoof){
        rowFor.set(westGreenhouse,rowFor.get(b)!)
        cell(westGreenhouse.p[0]).buildings.push(westGreenhouse)
      }
      if (b.p.length > 2) cell(b.p[0]).buildings.push(b)
    })
    if (this.avenue)
      for (const b of beyond) {
        rowFor.set(b, 0.5)
        cell(b.p[0]).buildings.push(b)
      }
    yield
    for (const r of w.roads) if (r.p.length && !replacesLattice(r) && !replacesTrail(r) && !isFirst(r) && !riverFor(r) && !isCreekSpan(r) && !isLamarSpan(r) && !replacedSpan(r)) for (const part of freeway ? outsideFreeway(r) : [r]) cell(part.p[Math.floor(part.p.length / 2)]).roads.push(part)
    const side = sideWalks((w.sidewalks ?? []).filter((r) => !isLamarWalk(r)).flatMap((r) => spans ? walksBeside(r) : [r]).flatMap((r) => this.avenue ? offPlay(r).flatMap((q) => offPlay(q, onGrounds)).flatMap((q) => offPlay(q, museumGround)).flatMap((q) => offPlay(q, siteCleared)).flatMap((q) => offPlay(q, byPath)) : [r]))
    yield
    const upper = upperWalks(side)
    yield
    for (const r of middleWalks(upper)) if (r.p.length) for (const part of freeway ? outsideFreeway(r, true) : [r]) cell(part.p[0]).walks.push(part)
    if (w.buildings.some((b) => b.id === '655373')) for (const r of uptownWalks.flatMap((r) => offPlay(r, onGrounds)).flatMap((r) => offPlay(r, museumGround))) if (!onTerrace((r.p[0][0] + r.p[1][0]) / 2, (r.p[0][1] + r.p[1][1]) / 2)) cell(r.p[0]).walks.push(r)
    yield
    if(w.buildings.some(b=>b.id===civicBlock))
      for(const tree of oaks)cell([tree[0],tree[1]]).trees.push(tree)
    if(w.buildings.some(b=>b.id==='507697')){
      const p=avenue(-711.27,343.34)
      cell(p).trees.push([...p,7.86,3.7,0])
    }
    const treeSize=mappedCrowns((sim.world.zilker?.first??sim.world).trees)
    const courts=w.buildings.some(b=>b.id===courtsId)
    if(courts)for(const [u,v,h,r] of courtsTrees){
      const p=courtsPoint(u,v)
      cell(p).trees.push([...p,h,r,0])
    }
    if(w.buildings.some(b=>b.id===policeId))for(const [u,v,h,r] of yardTrees){
      const p=policePoint(u,v)
      cell(p).trees.push([...p,h,r,0])
    }
    for (const t of w.trees ?? []) if (!(freeway && onFreeway(t[0], t[1])) && !(courts && clearedByCourts(t)) && keepCityTree(t) && !replacedTree(t) && !(spans && (overCreek(t[0], t[1]) || byRaised(t[0], t[1]))) && !latticeClearance(t[0],t[1],4)) {
      const place=treeSize(t)
      // Separate surveyed tree centres from the gallery and end wall.
      if(place[0]> -750 && place[0]< -674 && place[1]>18 && place[1]<70){
        const [u,v]=inAvenue(place[0],place[1])
        if(Math.abs(v-246.19)<.23 && (Math.abs(u+638.53)<.2 || Math.abs(u+646.12)<.2))
          [place[0],place[1]]=avenue(u,245.04)
        if(Math.abs(u+696.71)<.2 && Math.abs(v-261.11)<.2)
          [place[0],place[1]]=avenue(-697.78,v)
      }
      cell([place[0],place[1]]).trees.push(place)
    }
    if (w.buildings.some((b) => b.id === catholicCenter))
      for (const t of chapelOaks) cell(t).trees.push(t)
    if (w.buildings.some((b) => isWaterloo(b.id))) for (const [x, z, h, r] of parkTrees) cell([x, z]).trees.push([x, z, h, r, 0])
    if (w.buildings.some((b) => b.id === stacks))
      for (const t of libraryTrees) cell([t[0], t[1]]).trees.push(t)
    if (w.buildings.some((b) => b.id === churchId)) for (const t of cornerTrees) cell(t).trees.push(t)
    // 2017 class 5 clusters in the spiral, clear of the lower trail.
    if (w.roads.some(r=>r.name==='Pfluger Bridge')) {
      for(const [x,z,h,r] of [[-1469,944,3.2,1.35],[-1467,948,3.1,1.25],[-1472,948,3.45,1.4],[-1478,942,3.12,1.05]])
        cell([x,z]).trees.push([x,z,h,r,0])
    }
    for (const t of campusTrees) cell(t).trees.push(t)
    if (w.buildings.some((b) => b.id === '655373')) for (const t of uptownTrees) cell([t[0], t[1]]).trees.push(t)
    if (this.avenue) for (const [x, z, h, r] of crowns(avenueCrowns)) if (!onFreeway(x, z)) cell([x, z]).trees.push([x, z, h, r, 0])
    if (park)
      for (const [x, z, h, r] of park.crowns())
        if (within(x, z, park.boundary)) cell([x, z]).trees.push([x, z, h, r, 0])
    yield
    const surveyedSouth = southTrees(w, sim).filter((t) => !(freeway && onFreeway(t[0], t[1])))
    yield
    const planted = streetTrees(w, sim).filter((p) => !surveyedSouth.length || p[1] < southernLine)
    for (const t of surveyedSouth) cell([t[0], t[1]]).trees.push(t)
    yield
    const occupied: Point[] = [...planted, ...surveyedSouth.map((t): Point => [t[0], t[1]])]
    yield* registeringPedestrians(w, planted,occupied)
    yield
    for(const row of signsFor(w,sim,occupied))cell([row[0],row[1]]).signs.push(row)
    yield
    placeFurniture(w,cell)
    yield
    for (const p of planted) {
      const c = cell(p)
      if(!latticeClearance(p[0],p[1],4))c.trees.push(p)
      c.planted.push(p)
    }
    for (const c of this.cells.values()) if (c.trees.some((t) => inPlaza(t[0], t[1]))) c.trees = c.trees.filter((t) => !inPlaza(t[0], t[1]))
    // Nor in the water of a creek.
    if (spans) for (const c of this.cells.values()) c.trees = c.trees.filter((t) => stream(t[0], t[1], 0.35) === undefined)
    // What the aerials show: trees that have gone, and crowns that no list had.
    if (w.buildings.some((b) => b.id === '655373')) {
      // Nor may one stand where a building has gone up since the list was made.
      const sites = changedRings().filter((a) => a.built)
      const under = (x: number, z: number) => onPlay(x, z) || underTrack(x, z) || siteCleared(x, z) || onConfluence(x, z, 0.7) || onTerrace(x, z, 0.7) || sites.some((a) => x > a.x && x < a.X && z > a.z && z < a.Z && within(x, z, a.p))
      for (const c of this.cells.values()) {
        c.trees = c.trees.filter((t) => !felled(t[0], t[1]) && !under(t[0], t[1]))
        c.planted = c.planted.filter((t) => !felled(...t) && !under(...t) && !waterlooCleared(t))
      }
      yield
      const taken = [...this.cells.values()].flatMap((c) => [...c.trees, ...c.signs.map((s) => [s[0], s[1]]), ...c.fixtures.filter((f) => !besideTrees(f)).map((f) => [f.row[0], f.row[1]])])
      for (const t of yield* rooting(w, sim, taken))
        if (!onPlay(t[0], t[1]) && !underTrack(t[0], t[1]) && !siteCleared(t[0], t[1]) && !onConfluence(t[0], t[1], 0.7) && !onTerrace(t[0], t[1], 0.7) && !waterlooCleared(t) && !underSail(t[0], t[1]) && !(freeway && onFreeway(t[0], t[1])) && !inPlaza(t[0], t[1]) && !latticeClearance(t[0], t[1], 4) && !(spans && (overCreek(t[0], t[1]) || byRaised(t[0], t[1]) || stream(t[0], t[1], 0.35) !== undefined)))
          cell([t[0], t[1]]).trees.push(t)
    }
    if (w.buildings.some((b) => b.id === '655373')) for (const t of myrtles) cell([t[0], t[1]]).trees.push(t)
    yield
    // Past the reach of street detail the crowns stay, as light trees.
    const stands = [...this.cells.values()].map((c) => ({ x: c.x, z: c.z, rows: c.trees, near: () => !!c.details }))
    this.far = new FarTrees(w.terrain.step === 10 ? [...stands, ...countryside()] : stands, this.below)
    // The simulation collides with exactly the trunks and posts drawn here.
    const posts: { x: number; z: number; r: number }[] = []
    for (const c of this.cells.values()) {
      for (const t of c.trees) posts.push(treePost(t))
      for (const f of c.fixtures) if (f.kind === 'lamp') posts.push({ x: f.row[0], z: f.row[1], r: 0.15 })
      for (const [x, z] of c.signs) posts.push({ x, z, r: 0.08 })
    }
    if (w.buildings.some((b) => b.id === '655373')) posts.push(...planterPosts(), ...moonPosts())
    yield
    for (const b of w.buildings) {
      if (b.id===courtsId) posts.push(...courtsPosts())
      if (b.id===policeId) posts.push(...policePosts())
      if (b.id==='552344') posts.push(...rioStreetPosts())
      if (isWaterloo(b.id)) posts.push(...waterlooPosts())
      if (isEastSixth(b.id)) posts.push(...eastSixthPosts(b.id))
      if (isRaineyRow(b.id)) posts.push(...raineyRowPosts(b.id))
      if (isRioVilla(b.id)) posts.push(...rioVillaPosts(b))
      if(isWestNinthNorth(b.id)) posts.push(...westNinthNorthPosts(b))
      if(b.id===westSeventhOffice) posts.push(...westSixthHillWestPosts())
      if(isWestSixthHillEast(b.id)) posts.push(...westSixthHillEastPosts(b))
      if(isWestSeventhHillNorth(b.id)) posts.push(...westSeventhHillNorthPosts(b))
      if(isWestEighthNorth(b.id)) posts.push(...westEighthNorthPosts(b))
      if(isWestSeventhHillSouth(b.id)) posts.push(...westSeventhHillSouthPosts(b))
      if(isWestEighthSouth(b.id)) posts.push(...westEighthSouthPosts(b))
      if(isWestNinthSouth(b.id)) posts.push(...westNinthSouthPosts(b))
      if(b.id==='1328995') posts.push(...westSixthHillSignPosts())
      if(b.id==='466199') posts.push(...westSeventhHillSignPosts())
      if(b.id==='485447') posts.push(...westEighthSignPosts())
      if(b.id==='569514') posts.push(...westNinthSignPosts())
      if(isNinthNorth(b.id)) posts.push(...ninthNorthPosts(b))
      if(isNinthSouth(b.id)) posts.push(...ninthSouthPosts(b))
      if(b.id==='484770') posts.push(...nuecesNinthSignPosts())
      if(isSampsonHouse(b.id)) posts.push(...sampsonHousePosts(b))
      if (b.id==='502964') posts.push(...regencyPosts(), ...nuecesTenthSignPosts())
      if (isWestTenthSouth(b.id)) posts.push(...westTenthSouthPosts(b))
      if (isWestTenthNorth(b.id)) posts.push(...westTenthNorthPosts(b))
      if (isPeaseCampus(b.id)) posts.push(...peasePosts(b))
      if (b.id==='507697') posts.push(...westTenthSignPosts())
      if (b.id===countyGarage) posts.push(...sanAntonioPosts())
      if (b.id==='622559') posts.push(...yardPosts())
      if (isRioNorth(b.id)) posts.push(...rioNorthPosts(b))
    }
    if (w.buildings.some(b=>b.id==='529730')) {
      for (const [x,z] of antonioSign) posts.push({x,z,r:.26})
      for (const b of w.buildings) for (const [x,z,r] of antonioPosts(b)) posts.push({x,z,r})
    }
    if (w.buildings.some(b=>b.id==='462804')) {
      posts.push(...nuecesRails())
      for (const [x,z] of gardenWall) posts.push({x,z,r:.19})
      for (const [x,z] of nuecesPosts) posts.push({x,z,r:.08})
    }
    if (w.buildings.some(b=>b.id==='732323')) {
      for (const [x,z] of churchDisplay) posts.push({x,z,r:.26})
      for (const [x,z] of earlePosts) posts.push({x,z,r:.08})
    }
    if (w.buildings.some(b=>b.id==='567624')) {
      for (const u of [-430.98,-430.35,-429.72]) {
        const [x,z] = avenue(u,225.8)
        posts.push({x,z,r:u===-430.35?.365:.24})
      }
    }
    if (w.buildings.some(b=>b.id==='732497')) posts.push(...grangerPosts.map(([x,z])=>({x,z,r:.08})))
    if (this.avenue) posts.push(...avenuePosts(), ...sportPosts(), ...powerPosts(), ...parkPosts(), ...confluencePosts(), ...polePosts(), ...groundsPosts())
    yield
    sim.plant(posts)
    yield
    for (const c of this.cells.values()) {
      for (const r of c.roads) c.extent.add(r.p, r.w / 2 + 2)
      for(const [x,z] of c.trees)c.extent.add([[x,z]],4)
      for(const {row:[x,z]} of c.fixtures)c.extent.add([[x,z]],1.4)
      for(const [x,z] of c.signs)c.extent.add([[x,z]],1.5)
      for (const r of c.walks) c.extent.add(r.p, r.w / 2)
      for (const b of c.buildings)
        c.extent.add(
          b.id === dobieGarage ? perimeter : b.p,
          b.id === dobieGarage ? 56 : b.id === civicBlock ? 138 : 0
        )
    }
    yield
    this.water = lake(w.water, night, park && (park.first ?? w).water)
    yield
    if (hotelPool) this.add(hotelWater(this.water.mirror.material as T.ShaderMaterial))
    const ground = this.ground
    this.gardens = new Scenery(function* (group) {
      group.add(yield* laying(ground))
    }, 50)
    this.walk = new Scenery(function* (group) {
      group.add(yield* walkAfar(ground))
    }, 50)
    this.dome.position.set(-48, this.ground(-33, 2) + 68, 45)
    this.add(this.dome, this.outskirts)
    if (this.far) this.add(this.far.group)
    this.spans = new Scenery((group) => bridges(group, w, asphalt, ground, earth, cityPaint), 140)
    this.add(this.water.mirror, this.gardens, this.walk, this.spans)
    yield
    // Creek crossings extend far north of the lake streaming boundary.
    // Give each its own bounding sphere and keep it outside the lake group.
    if (w.roads.some(isCreekSpan)) this.add(...creekCrossings(), ...shoalCrossings(), lamarUnderpass(asphalt), ...creekStreetBridges((x, z) => inLane(w, x, z), this.bank))
    const { group, fills } = yield* terrain(w, (x, z) => grid(w, x, z))
    if (w.buildings.some((b) => b.landmark === 'capitol')) this.add(northCourt(this.ground).mesh(), (this.bronzes = new Bronzes(this.ground)))
    if (w.terrain.step === 10 && w.buildings.some((b) => b.id === convention)) this.add((this.site = new ConventionSite(cityPaint, cityLamps, this.ground)))
    fills.get(policeId)?.push(...policeBacking())
    this.fill = new ParkingFill(fills)
    this.add(this.fill)
    this.land = group
    yield
    let packing: Generator<void, void> | undefined
    this.bands = new TerrainBands(this.land, earth, (steps) => (packing = steps))
    yield* packing!
    yield
    this.add(this.bands)
    const flowing = creekMaterial(this.water.mirror.material as T.ShaderMaterial),
      creek = creekWater(w).mesh(flowing)
    // Before the ground: nobody sees that under the water, and its light costs more than the water's.
    creek.renderOrder = -1
    this.creeks = creekRuns(creek.geometry)
    this.add(this.land, creek)
    if (freeway) {
      this.freeway = new FreewayArt({ stone, asphalt, earth, paint: cityPaint, lamps: cityLamps })
      yield* this.freeway.prepare(w)
      this.add(this.freeway)
    }
    if (park) {
      this.zilker = new ZilkerArt(park, { earth, asphalt, stone: concrete, paint: cityPaint, lamps: cityLamps, distant, water: flowing, film: tentFilm }, night)
      this.add(this.zilker)
    }
  }
  stream(x: number, z: number, quality: number, immediate = false) {
    const steps = this.streaming(x, z, quality, immediate)
    while (!steps.next().done);
  }
  *streaming(x: number, z: number, quality: number, immediate = false) {
    let n = 0
    if(this.sixthClock)this.sixthClock.visible=Math.hypot(this.sixthClock.position.x-x,this.sixthClock.position.z-z)<165
    if(this.streetClock)this.streetClock.visible=Math.hypot(this.streetClock.position.x-x,this.streetClock.position.z-z)<165
    if (this.works)
      this.works.visible =
        !this.hideWorks &&
        Math.hypot(this.works.position.x - x, this.works.position.z - z) < [470, 720, 1010, 1370][quality]
    const bank = Math.min((quality > 1 ? -150 : 660) - z, 1200 - Math.abs(x))
    const park = Math.max(Math.abs(x) - 630, z - (quality ? 400 : 280), -1670 - z)
    if (yield* this.spans.approach(bank)) this.revision++
    const colony = this.spans.getObjectByName('Congress Avenue bats')
    if (colony) colony.visible = duskFlight.value > 0
    if (yield* this.gardens.approach(park)) this.revision++
    // Up Congress the Capitol's walk is in view before its grounds are.
    if (yield* this.walk.approach(this.gardens.visible ? 1 : Math.max(Math.abs(x + 150) - 260, z - 600, 60 - z))) this.revision++
    if (this.bronzes?.stream(x, z, quality, this.gardens.visible)) this.revision++
    if (this.site && (yield* this.site.stream(x, z, quality))) this.revision++
    yield
    this.water.select(x, z, quality)
    // From Zilker Park the towers stand two kilometres off across the water.
    // The blocks between are plain or not built at all, so there is room for them.
    const west = !!this.zilker && x < -1720 && !(lean.on && !quality)
    const far = lean.on && !quality ? 1000 : Math.max([1370, 1870, 3540, 4440][quality], west ? 3250 : 0)
    const downgrade = quality < this.previousQuality
    this.previousQuality = quality
    // A session after a crash draws less of the distance (src/main.ts).
    const close = lean.on && !quality ? 0.7 : 1
    const range = [440, 870, 1430, 2020][quality] * close,
      // On Low a phone builds only the nearest blocks in full and those beyond
      // in their plain form: at 240 m a window sill is under a pixel.
      full = handheld && !quality ? 240 * close : range,
      detail = [175, 335, 440, 580][quality] * close
    for (const c of this.cells.values()) c.distance = c.extent.distance(x, z)
    const d = (c: Cell) => c.distance
    let visited = 0
    for (const c of [...this.cells.values()].sort((a, b) => d(a) - d(b))) {
      this.streamed = visited++ / this.cells.size
      const distance = d(c),
        near = distance < full,
        plain = !near && distance < range,
        level = near ? 2 : plain ? 1 : 0,
        high = distance < detail
      // Release cells that cannot contribute to this preset. On a quality
      // drop, skip the usual movement buffer around each detailed ring.
      if (c.group && distance > far + 160) {
        dispose(c.group)
        c.group = undefined
        c.level = 0
        this.revision++
      }
      // Moving away, keep a block as it is for a while beyond each ring.
      const slack = quality < c.builtQuality ? 0 : quality ? 350 : full < range ? 60 : 135
      const reduce = (c.level === 2 && distance > full + slack) || (c.level === 1 && distance > range + slack)
      if ((!c.group || reduce || level > c.level) && (immediate || n < 3)) {
        const needed = near || plain || (distance < far + 80 && c.buildings.some(
          (b) =>
            b.landmark ||
            b.h >= (quality ? 30 : west ? 44 : 70) ||
            isHall(b.id) ||
            b.id === stacks ||
            houses.has(b.id) ||
            b.id === dobieGarage ||
            b.id === catholicCenter ||
            b.id === churchId
        ))
        if (c.group) {
          dispose(c.group)
          c.group = undefined
          c.level = 0
          this.revision++
        }
        if (needed) {
          c.group = yield* this.build(c, near, plain)
          yield* this.splitting(c.group)
          this.settled?.(c.group)
          c.level = level
          c.builtQuality = quality
          this.add(c.group)
          n++
        }
      }
      if (!c.details && high && (immediate || n < 3)) {
        c.details = yield* this.detail(c)
        yield* this.splitting(c.details)
        this.settled?.(c.details)
        this.add(c.details)
        this.fill.show(c.buildings,false)
        n++
      } else if (c.details && distance > detail + (downgrade ? 0 : 120)) {
        this.revision++
        dispose(c.details)
        c.details = undefined
        this.fill.show(c.buildings,true)
      }
    }
    if (this.freeway && (yield* this.freeway.stream(x, z, quality, immediate, (g) => this.settled?.(g)))) this.revision++
    if (
      this.zilker &&
      (yield* this.zilker.stream(x, z, this.eye, quality, immediate, (k) => !!this.cells.get(k)?.details, (g) =>
        this.settled?.(g)
      ))
    )
      this.revision++
    this.fill.update()
    this.far?.update(x, z, Math.min(far, [300, 1500, 2600, 3400][quality]), quality ? 600 : -1, immediate)
    emptyRooms()
    if (n) this.revision++
    this.collision = []
    this.solidWalls = []
    // Fade the farthest geometry into the atmosphere before its supporting
    // terrain ends. Keep nearby detail and collision data independent.
    for (const c of this.cells.values())
      if (c.group) c.group.visible = d(c) < far
    for (const c of this.cells.values())
      if (c.group && d(c) < 420)
        for (const o of c.group.children)
          if(o instanceof T.Mesh) {
            if(o.material===facade)this.solidWalls.push(o)
            if(o.material===facade||o.name===countyGarage)this.collision.push(o)
          }
  }
  /** The noted windows within `reach` metres of a point, for src/panes.ts. */
  glassAt(x: number, y: number, z: number, reach: number) {
    const found: number[] = [],
      at = new T.Vector3(x, y, z)
    for (const c of this.cells.values())
      for (const g of [c.group, c.details]) {
        const glass = g?.userData.glass as Glass | undefined
        if (!glass || glass.box.distanceToPoint(at) > reach) continue
        const { list } = glass
        for (let j = 0; j < list.length; j += span) {
          // Most are on other floors.
          if (list[j + 1] - reach > y || list[j + 1] + list[j + 4] + list[j + 7] + reach < y) continue
          const n = (k: number) => list[j + k],
            wide = Math.hypot(n(3), n(4), n(5)),
            tall = Math.hypot(n(6), n(7), n(8))
          const along = ((x - n(0)) * n(3) + (y - n(1)) * n(4) + (z - n(2)) * n(5)) / wide,
            up = ((x - n(0)) * n(6) + (y - n(1)) * n(7) + (z - n(2)) * n(8)) / tall
          if (along < -reach || along > wide + reach || up < -reach || up > tall + reach) continue
          const off = (x - n(0)) ** 2 + (y - n(1)) ** 2 + (z - n(2)) ** 2 - along ** 2 - up ** 2
          if (off < reach * reach) for (let k = 0; k < span; k++) found.push(n(k))
        }
      }
    return found
  }
  private far?: FarTrees
  /** Whether the creeks have beds here. */
  private dug = false
  // Set when the world holds the blocks along Interstate 35.
  private avenue = false
  private creeks!: ReturnType<typeof creekRuns>
  private visibility = new StreetVisibility()
  private trimmed = false
  private looked = false
  /** Which way the camera faces and what the walls hide, ahead of this frame's cull. */
  look(camera: T.PerspectiveCamera, shadow?: T.Frustum) {
    this.visibility.begin(camera, this.solidWalls, shadow)
    this.looked = true
    return this.visibility
  }
  cull(camera: T.PerspectiveCamera, quality: number, reflecting: boolean, shadow?: T.Frustum) {
    // Planar reflections and shadow maps need geometry outside the main frustum.
    // Testing every street against the mirrored view as well costs more than it saves.
    const active = !reflecting && (quality < 2 || !!shadow)
    if (active && !this.looked) this.look(camera, shadow)
    this.looked = false
    const cover = active ? this.visibility : undefined
    // At altitude the full lake is visible past the street-level cutoff.
    // Keep the compact coarse banks under it, still using frustum culling.
    const elevated = camera.position.y - this.ground(camera.position.x,camera.position.z) > 8 || !!this.zilker && camera.position.x < -1720
    this.eye = camera.position.y
    this.zilker?.glow(camera.position.x, camera.position.z)
    this.bands.update(
      camera.position.x,
      camera.position.z,
      [275, 335, 440, 580][quality],
      elevated ? camera.far + 180 : [1560, 2040, 3750, 4650][quality],
      cover
    )
    this.outskirts.update(camera, quality, cover)
    if (!active && !this.trimmed) return
    this.trimmed = active
    for (const group of [...(this.freeway?.here ?? []), ...(this.zilker?.here ?? [])]) for (const obj of group.children) cullDecor(obj as T.Mesh, cover)
    this.creeks.select(cover)
    for (const cell of this.cells.values()) {
      for (const group of [cell.group, cell.details]) {
        if (!group) continue
        for (const obj of group.children) {
          if (obj instanceof T.Mesh && obj.material !== facade) cullDecor(obj, cover)
          else if (obj instanceof T.Group) cullGrove(obj, cover)
        }
      }
    }
    return quality < 2 ? cover?.frustum : undefined
  }
  // The first look around would split every batch for culling at once.
  // A phone's graphics card holds each corner of a street only once.
  private *surface(batch: CityBatch, material: T.Material) {
    const mesh = batch.mesh(material)
    if (handheld) yield* weld(mesh.geometry)
    return mesh
  }
  private *splitting(group: T.Group) {
    for (const o of group.children)
      if (o instanceof T.Mesh && o.material !== facade) {
        yield
        yield* splitting(o)
      }
  }
  *build(c: Cell, near: boolean, plain = false) {
    const parcels: number[] = []
    const g = new T.Group(),
      mat = new CityBatch(),
      shells = new CityBatch(),
      walls = new CityBatch(),
      lighting = new CityBatch(),
      skyline = new CityBatch(),
      road = new CityBatch(),planting=new Planting()
    let settle: (() => void) | undefined
    for (const b of c.buildings) {
      settle?.()
      settle = undefined
      yield
      // The survey rows know each level's roof; the rest take one colour each.
      const street = this.ground(...b.p[0]),
        tops: Top[] = []
      const measured = Object.hasOwn(fits, b.id)
      mat.topping = measured ? undefined : roofing(b, street, tops)
      const marks = [mat, shells, walls].map((g): [Batch, number] => [g, g.pos.length / 3])
      settle = () => {
        if (needsPaint(b.id)) marks.forEach(([g, from]) => repaint(g, from, b.id, street))
        cleanTops(mat, marks[0][1], Math.max(...b.p.map((p) => this.ground(...p))))
      }
      const dressRoof = () => {
        const deck = near && isOpenDeck(b.id)
        if (!deck && !hasExtras(b.id)) return
        mat.topping = undefined
        const levels = measured ? uptownPlates(b).map(([p, , top]): Top => [p, top]) : tops
        if (deck) parkingTops(mat, b.id, levels, street)
        roofExtras(mat, b.id, levels, near)
      }
      const custom=northExterior(b.id)
      if(b.id==='596897') bankWall(mat,near)
      if(near && b.id==='596897') {
        const film = new CityBatch()
        allanCanopy(b,film)
        const cover = film.mesh(tentFilm)
        cover.castShadow = false
        g.add(cover)
      }
      if(near && b.id===blanton.michener) {
        const shells = new CityBatch()
        canopies(shells,this.ground)
        g.add(shells.mesh(pierced()))
        blantonShrubs(planting,this.ground)
      }
      if(near && b.id==='462804') stoneGarden(mat,this.ground)
      if(near && b.id===courtsPlaza) courtsShrubs(planting)
      if(near && b.id===civicBlock) courtShrubs(planting)
      if(near && b.id===policeId) policeShrubs(planting,this.ground)
      if(b.id==='502964') regencyGrounds(mat,this.ground,near,planting)
      if(near && (isWestSeventhHillNorth(b.id)||isWestSeventhHillSouth(b.id))) hillGardens(b.id,planting,this.ground)
      if(near && b.id==='1328995') westSixthHillBeds(planting,this.ground)
      if(near && b.id==='1328995') westSixthHillSigns(mat,this.ground)
      if(near && b.id==='466199') westSeventhHillSigns(mat,this.ground)
      if(near && b.id==='485447') westEighthSigns(mat,this.ground)
      if(near && b.id==='569514') westNinthSigns(mat,this.ground)
      if(near && b.id==='484770') nuecesNinthSigns(mat,this.ground)
      if(near && b.id==='655319') ninthHedges(planting,this.ground)
      if(near && b.id==='502964') nuecesTenthSigns(mat,this.ground)
      if(near && b.id==='507697') westTenthSigns(mat,this.ground)
      if(near && b.id==='718140') rioBeds(mat,this.ground,planting)
      if(near && b.id==='569734') tenthGarden(mat,this.ground,planting)
      if(near && b.id==='622559') peaseGrounds(mat,this.ground,planting)
      if(near && b.id==='552344') rioStreet(mat,this.ground)
      if(near && b.id==='529730') nuecesSigns(mat,this.ground)
      if(near && b.id==='732323') {
        churchGarden(mat,this.ground)
        earleStreet(mat,this.ground)
      }
      if(near && b.id==='567624')eleventhCafe(mat,this.ground)
      if(near && b.id==='732497')grangerStreet(mat,this.ground,lighting)
      if (
        !near && !plain &&
        !b.landmark &&
        b.h < 30 && (!custom || isNow(b.id)) && b.id !== ninthWest && b.id !== bakery &&
        !isHall(b.id) &&
        !houses.has(b.id) &&
        b.id !== dobieGarage &&
        b.id !== catholicCenter &&
        b.id !== churchId
      )
        continue
      const xs = b.p.map((p) => p[0]),
        zs = b.p.map((p) => p[1]),
        x = (Math.min(...xs) + Math.max(...xs)) / 2,
        z = (Math.min(...zs) + Math.max(...zs)) / 2
      const y = this.ground(x, z)
      if (b.id === bikewayBuilding) {
        bikewayExterior(mat, b, y)
        continue
      }
      if (b.id === stacks) {
        archive(b, mat, near)
        yield
        librarySite(mat, this.ground, near, lighting)
        continue
      }
      if (b.id === churchId) {
        church(mat, b, near)
        continue
      }
      if (b.id === catholicCenter) {
        chapel(mat, this.ground, near)
        continue
      }
      if (b.id === dobieGarage) {
        mulvaHall(this.ground, mat, lighting, near)
        continue
      }
      if(near)middleWalk(b.id,mat,lighting,this.ground)
      // Drawn from their own plans: siteArt.ts and amtrak.ts.
      if (b.id === convention || b.id === stationId) continue
      congressWalls(b, shells)
      if(custom){
        yield
        firstRamp(b.id,mat,this.ground,near,planting)
        if(near)fifthWalk(b.id,mat,lighting,this.ground)
        if(near&&b.id==="570352")thirdWorks(mat,this.ground)
        if(b.id==='549930'){
          secondLotRoad(road,this.ground)
          if(near)secondLot(mat,lighting,this.ground)
        }
        if(b.id==='655110'){
          secondArrivalRoad(road,this.ground)
          if(near)secondArrival(mat,lighting,this.ground)
        }
        if(b.id===policeId)policeYard(road,this.ground,near)
        if(b.id==="622486"||b.id==="527480"||b.id==="462758")gatewayPaving(b.id,road,mat,this.ground)
        if(near&&b.id==="626371")bicycleDocks(upperDocks[0],mat,lighting,this.ground,1,[0,1,4],.08,true)
        if(near&&b.id==="507924")bicycleDocks(upperDocks[1],mat,lighting,this.ground,1,[1,3,4,6],.08,true)
        if(near&&b.id==="677777")bicycleDocks(upperDocks[2],mat,lighting,this.ground,1,[0,2,3,5,9,11,13],.08,true)
        if(near&&b.id==="622486")bicycleDocks(gatewayDocks,mat,lighting,this.ground,-1,[0,2,4,5,8,11,13,14,16,20,21],-.063)
        if(near&&b.id==="589044")gatewayWalk(mat,this.ground,planting)
        if(near&&b.id==="655110")secondWalk(mat,lighting,this.ground,planting)
        if(near)thirdWalk(b.id,mat,lighting,this.ground)
        if(near)fourthWalk(b.id,mat,lighting,this.ground)
        if(b.id==='503676')posadaPlanting(planting)
        if(near&&isWaterloo(b.id))waterlooPlanting(planting,this.ground)
        rioGrounds(b.id,mat,this.ground,near)
        bremondGrounds(b.id,mat,this.ground,near)
        yield
        custom(b,mat,isNinthSouth(b.id)?(x,z)=>avenueGrade(x,z,grid(this.world,x,z)):this.ground,near,rowFor.get(b)!,lighting)
        dressRoof()
        continue
      }
      if (b.id === offices || b.id === bakery || b.id === ninthWest) {
        const start = mat.uv.length
        if (b.id === ninthWest) ninthExterior(b, mat, this.ground, near)
        else tenthExterior(b, mat, this.ground, near)
        probeWindows(mat, start, rowFor.get(b)!)
        continue
      }
      yield
      // The two stepped blocks on the south shore keep their measured levels.
      if (near && setbacks[b.id] && isSouthBlock(b.id)) {
        const start = mat.uv.length
        southBlock(b, mat, this.ground, near, lighting)
        probeWindows(mat, start, rowFor.get(b)!)
        continue
      }
      if (steppedBuilding(b, y, this.ground, near, walls, mat, lighting, parcels, rowFor.get(b)!)) {
        dressRoof()
        continue
      }
      if (b.id === monarch || b.id === shoal) {
        marketTower(b, y, this.ground, near, walls, mat, parcels, rowFor.get(b)!)
        continue
      }
      if (b.id === westgate || b.id === union24) {
        campusTower(b, y, this.ground, near, walls, mat, parcels, rowFor.get(b)!)
        continue
      }
      if (academicHall(b, mat, y, this.ground, near)) continue
      if (b.id === civicBlock) {
        wooldridge(mat, lighting, near, this.ground)
        g.add(yardMesh())
        g.add(grove(squareTrees, this.ground, !near))
      }
      // The open sides cannot serve as solid occlusion polygons.
      if (b.id === countyGarage) {
        const shell=new CityBatch()
        corridor(b,shell,lighting,y,this.ground,near)
        const structure=shell.mesh(concrete)
        shell.release()
        // Project concrete seams in metres, with horizontal expansion
        // joints on the decks and vertical formwork on the walls.
        const {position,normal,uv}=structure.geometry.attributes
        for(let j=0;j<position.count;j++){
          const [u,v]=inGarage(position.getX(j),position.getZ(j))
          const above=Math.abs(normal.getY(j))>.71
          const along=Math.abs(normal.getX(j))>.7?v:u
          uv.setXY(j,(above?u:along)*.547,above?v*.4:(position.getY(j)-41.29)*.497)
        }
        structure.name=countyGarage
        g.add(structure)
        continue
      }
      const first=mat.uv.length
      if (corridor(b, mat, lighting, y, this.ground, near)) {
        probeWindows(mat, first, rowFor.get(b)!)
        const deck = this.rooms.find((r) => r.id === b.id)
        if (deck) mat.box(0x777c79, deck.roofX, deck.roofY - 0.17, deck.roofZ, 9, 0.34, 9)
        continue
      }
      // Stream the eight glass courts and planting once, with the central
      // eastern pavilion, so they don't burden distant campus views.
      if (near && b.id === '590681') {
        yield
        const courts = new CityBatch()
        lightCourts(courts, this.ground)
        yield
        g.add(courts.mesh())
        courts.release()
        yield
      }
      if (pavilion(b, y, mat, near)) continue
      if (near && historicRow(b, y, this.ground, mat)) continue
      const river = b.id === '681625',
        residences = b.id === '125542'
      if (!near && !b.landmark && !river && !residences) {
        // The simplified shape still follows the geographic perimeter.
        const roof = y + b.h,
          color = b.h > 44 ? 0x7294a6 : 0xb69b82
        skyline.cap(b.p, roof, roofTone(b.id) ?? 0x827f78)
        for (let i = 0; i < b.p.length; i++) {
          const [a, u] = b.p[i],
            [c, v] = b.p[(i + 1) % b.p.length]
          const floor = Math.min(y - 1, this.ground(a, u) - 1, this.ground(c, v) - 1)
          skyline.quad([a, floor, u], [c, floor, v], [c, roof, v], [a, roof, u], color, 1, 1, 0.56)
        }
        continue
      }
      const tags = exterior(b)
      const rise =
        tags?.roof === 'hipped' && !this.rooms.some((a) => a.id === b.id) ? Math.min(4.2, b.h * 0.175) : 0
      const h = residences
        ? seaholm(b, y, mat)
        : river
          ? riverTower(b, y, mat)
          : b.landmark
            ? yield* raising(b, x, y, z, mat, lighting, near)
            : b.h - rise
      // The Capitol supplies its own walls, roof and landing on the east wing.
      if (b.landmark === 'capitol') continue
      const deck = b.landmark && this.rooms.find((r) => r.id === b.id)
      if (deck && b.landmark !== 'ut') {
        const { roofX: dx, roofY: dy, roofZ: dz } = deck
        mat.box(0x777c79, dx, dy - 0.17, dz, 9, 0.34, 9)
        if (b.landmark === 'block185') {
          for (const u of [-1, 1])
            for (const v of [-1, 1]) mat.cyl(0x656a6b, dx + u * 3, dy - 5, dz + v * 3, 0.14, 10)
        }
      }
      const r = hash(b.id),
        glass = b.h > 38 && !['jail', 'ut', 'garage', 'bullock'].includes(b.landmark ?? '')
      const civic = ['ut', 'bullock'].includes(b.landmark ?? '')
      const style = family(b, glass ? 2 + (r % 2) : r % 2)
      const color = tags?.paint
        ? parseInt(tags.paint.slice(1), 16)
        : style === 4
          ? 0xdac7a5
          : style === 5
            ? 0xa6a09a
            : style === 7
              ? 0xb6aa92
              : style === 9
                ? 0x8f5544
                : civic
                  ? b.landmark === 'ut'
                    ? 0xe2d1b0
                    : 0xc59980
                  : glass && (style === 2 || style === 3 || style === 10)
                    ? [0x7996a4, 0x788486, 0x94a8ab, 0x4e6774][r % 4]
                    : [0xc4b39e, 0xc3937c, 0xd3ccc1, 0x986358, 0x9b8271, 0xd3c49e, 0xaaaba3][r % 7]

      const floors = residences
        ? 6
        : river
          ? 9
          : civic
            ? 3
            : ((levels as Record<string, number>)[b.id] ??
              Math.max(1, Math.round(h / (glass ? 3.78 : 3.5))))
      for (let i = 0; i < b.p.length; i++) {
        const [x0, z0] = b.p[i],
          [x1, z1] = b.p[(i + 1) % b.p.length]
        const length = Math.hypot(x1 - x0, z1 - z0),
          bottom = Math.min(y - 1, this.ground(x0, z0) - 0.7, this.ground(x1, z1) - 0.7)
        const u = Math.max(1, Math.round(length / (civic ? 4.8 : glass ? 1.72 : 3.1)))
        const seed = (r % 1093) * 0.033 + i * 0.852
        const probe = rowFor.get(b)!
        parcels.push(seed, probe, seed, probe, seed, probe, seed, probe)
        walls.quad(
          [x0, y, z0],
          [x1, y, z1],
          [x1, y + h, z1],
          [x0, y + h, z0],
          color,
          u,
          floors,
          0.55,
          style * 256
        )
        if (near && !b.landmark && !residences && length > 3)
          trim(mat, b, i, x0, z0, x1 - x0, z1 - z0, y, h, floors, u, style, color)
        // The six-metre campus approaches have no retail frontage overlays.
        // Give their long, bare podiums recessed bays between projecting
        // masonry piers. The bay dimensions are estimates on the City shells.
        if (near && length > 14 && (b.id === '573761' || b.id === '550711' || b.id === '487284')) {
          const dx = (x1 - x0) / length,
            dz = (z1 - z0) / length
          const yaw = -Math.atan2(dz, dx)
          const deck = b.id === '573761'
          const limestone = deck ? 0xbba791 : 0xe4cfac
          const column = deck ? 0xa7795e : 0xc0a583
          const count = Math.max(2, Math.round(u / (deck ? 3 : 2)))
          const pitch = length / count
          const band = (c: number, t: number, lo: number, hi: number, w: number, d: number) =>
            mat.box(c, x0 + dx * t, (lo + hi) / 2, z0 + dz * t, w, hi - lo, d, yaw)
          for (let j = 0; j <= count; j++) {
            const t = pitch * j
            const grade = this.ground(x0 + dx * t, z0 + dz * t)
            band(column, t, grade - 0.3, y + h - 0.29, deck ? 0.85 : 0.54, deck ? 1.08 : 0.88)
            band(limestone, t, y + h - 0.93, y + h - 0.22, deck ? 1.12 : 0.83, 1.23)
            band(limestone, t, grade - 0.23, grade + 0.91, deck ? 1.14 : 0.84, 1.12)
          }
          for (let j = 1; j <= floors; j++) {
            const top = y + (h * j) / floors
            band(limestone, length * 0.5, top - (deck ? 0.54 : 0.24), top - 0.06, length + 0.23, 0.78)
            if (deck || j === 1 || j === floors)
              band(0x655448, length * 0.5, top - 0.66, top - 0.57, length + 0.18, 0.64)
          }
          for (let j = 0; j < count; j++) {
            const t = pitch * (j + 0.5)
            const grade = this.ground(x0 + dx * t, z0 + dz * t)
            if (deck || j % 4 === 2) {
              const low = grade + 0.72,
                high = y + h - 0.96
              for (let m = 0; m < (deck ? floors : 1); m++) {
                const top = deck ? y + ((m + 1) * h) / floors - 0.72 : high
                const foot = deck ? Math.max(low, y + (m * h) / floors + 0.27) : low
                if (top - foot < 0.32) continue
                const width = pitch - (deck ? 0.85 : 0.54)
                band(deck ? 0x303536 : 0x52666d, t, foot, top, width, 0.195)
                if (deck) {
                  band(0x5f605e, t, foot + 0.19, foot + 0.35, width, 0.27)
                  band(0x87877e, t, foot + 0.38, foot + 0.45, width, 0.32)
                } else {
                  for (const off of [-0.25, 0, 0.25])
                    band(0x797c78, t + width * off, foot, top, 0.13, 0.45)
                }
              }
            }
            if (!deck && j % 3 === 0) band(0x605849, t, grade + 3.02, grade + 3.27, pitch - 0.32, 2.34)
          }
        }
        // The south court has custom masonry and an arcade. A generic
        // floor band across that elevation slices the arch openings.
        const court = b.landmark === 'ut' && (z0 + z1) * 0.5 > z + 24
        if (civic && length > 2 && !court) {
          for (const f of [1, h * 0.32, h * 0.35, h * 0.85, h * 0.89, h - 0.5]) {
            mat.box(
              f < 2 ? 0x9c8770 : 0xe0c4a3,
              (x0 + x1) / 2,
              y + f,
              (z0 + z1) / 2,
              length + 0.32,
              f < 2 ? 2 : 0.33,
              1.03,
              -Math.atan2(z1 - z0, x1 - x0)
            )
          }
        }
        mat.quad([x0, bottom, z0], [x1, bottom, z1], [x1, y, z1], [x0, y, z0], 0x70685f)
      }
      if (rise) pitched(mat, b, y + h, rise)
      else mat.cap(b.p, y + h, 0x89847a, b.landmark === 'ut' ? courts : undefined)
      if (
        near &&
        !river &&
        !residences &&
        !rise &&
        !b.landmark &&
        h > 6 &&
        !this.rooms.some((a) => a.id === b.id)
      ) {
        rooftop(mat, b, y + h, color, roofTone(b.id))
      }
    }
    settle?.()
    mat.topping = undefined
    yield
    const sites=near?parkingFor(c.buildings):[]
    const shellCuts=openParking(shells,sites,this.ground,undefined,true)
    const wallCuts=openParking(walls,sites,this.ground,parcels,true)
    if(sites.length){
      for(const layer of [mat,road,lighting,skyline]){
        openParking(layer,sites,this.ground)
        yield
      }
      for(const p of sites)parkingMouth(mat,p,this.ground)
    }
    const pieces: Piece[] = []
    if (near)
      for (const item of c.fixtures) {
        const id = fixtureId(item)
        if (this.broken.has(id)) continue
        const paint0 = mat.pos.length / 3,
          lamp0 = lighting.pos.length / 3
        fixture(item, mat, lighting, this.ground)
        pieces.push([id, paint0, mat.pos.length / 3, lamp0, lighting.pos.length / 3])
      }
    g.userData.fixtures = pieces
    if (this.avenue) {
      roadsideWorks(c.x, c.z, mat, lighting, this.ground, near)
      moonlight(c.x, c.z, size / 2, mat, lighting, this.ground, near)
      playing(c.x, c.z, mat, this.ground, near, this.bank)
      if (near) verge(c.x, c.z, planting, this.ground)
      if (near) creekside(c.x, c.z, planting, this.bank)
      if (near) lbjPlanting(c.x, c.z, planting)
      if (near) unionBrush(c.x, c.z, planting, this.bank)
      if (near) groundsPlanting(c.x, c.z, planting, this.bank)
    }
    const painted = mat.pos.length / 3
    if (near || plain)
      for (const r of c.roads) {
        if (isMall(r)) speedway(r, mat, this.ground)
        else this.road(r, road, mat, lighting, true)
        socoApron(r, road, mat, this.ground)
        litter(mat, r, this.under(r), (x, z) => inLane(this.world, x, z, r))
        yield
      }
    streetLit(mat, painted)
    if (shells.pos.length) {
      // CPU-only proxy. StreetVisibility reads four vertices per wall.
      // Keep these out of the GPU and the dynamic shadow pass.
      const shell = shells.mesh(facade)
      if(shellCuts)shell.geometry.userData.facadeCuts=shellCuts
      shell.visible = shell.castShadow = shell.receiveShadow = false
      shell.raycast = castFacade
      g.add(shell)
    }
    if (walls.pos.length) {
      const m = walls.mesh(facade)
      if(wallCuts)m.geometry.userData.facadeCuts=wallCuts
      m.geometry.setAttribute('parcel', new T.Float32BufferAttribute(parcels, 2))
      if (near) m.raycast = castFacade
      g.add(m)
    }
    yield
    if (skyline.pos.length) {
      const far = skyline.mesh(distant)
      far.castShadow = far.receiveShadow = false
      g.add(far)
    }
    planting.attach(g)
    if (near) southArt(c.buildings, g, this.ground, night)
    yield
    if (mat.pos.length) g.add((g.userData.paint = mat.mesh(cityPaint)))
    if (near) g.userData.glass = noteGlass(mat)
    yield
    if (road.pos.length) g.add(this.paving.track(yield* this.surface(road, asphalt)))
    if (lighting.pos.length) g.add((g.userData.lamps = lighting.mesh(signLamps(lighting, night))))
    for (const batch of [mat, shells, walls, lighting, skyline, road]) batch.release()
    return g
  }
  breakFixture(id: string) {
    if (this.broken.has(id)) return
    this.broken.add(id)
    for (const c of this.cells.values()) {
      const piece = (c.group?.userData.fixtures as Piece[] | undefined)?.find((a) => a[0] === id)
      if (!piece) continue
      collapse(c.group!.userData.paint, piece[1], piece[2])
      collapse(c.group!.userData.lamps, piece[3], piece[4])
      this.revision++
    }
  }
  // A new game or an older save: rebuild the cells that lost fixtures.
  restoreFixtures() {
    if (!this.broken.size) return
    const gone = this.broken
    this.broken = new Set()
    for (const c of this.cells.values()) {
      if (!(c.group?.userData.fixtures as Piece[] | undefined)?.some((a) => gone.has(a[0]))) continue
      dispose(c.group!)
      c.group = undefined
      c.level = 0
      this.revision++
    }
  }
  /** The surface a street lies on: the one below where it runs beneath a viaduct. */
  private under(r: Road) {
    return this.dug && passesUnder(r) ? this.below : this.ground
  }
  road(r: Road, paving: Batch, extra: Batch, light: Batch, mark: boolean) {
    // Everything on a street asks for the same ground.
    const top = this.ground
    this.ground = this.under(r)
    this.lay(r, paving, extra, light, mark)
    this.ground = top
  }
  private lay(r: Road, paving: Batch, extra: Batch, light: Batch, mark: boolean) {
    if(isTrailBridge(r))return butlerSpan(extra, light)
    const w = r.w * 0.5
    const customPaint = mark && paintSixth(r, extra, this.ground)
    const sixthExit = westSixthExit(r)
    const connection = r.bridge === undefined ? butlerJoin(r) : undefined
    for (let i = 1; i < r.p.length; i++) {
      const [x, z] = r.p[i - 1],
        [X, Z] = r.p[i],
        len = Math.hypot(X - x, Z - z)
      if (len < 0.05) continue
      const cap = trailLanding(r,i)
      const u = (X - x) / len,
        v = (Z - z) / len,
        bank = r.foot && r.bridge===undefined && (connection || (x>=-563&&x<=-490&&z>=1277&&z<1330) || byPfluger(x,z)||byFirst(x,z)||underLamar(x,z)),
        landing = r.foot && r.bridge === undefined && crossesLanding(x,z,u,v,len),
        raised = !r.foot && r.bridge === undefined && !passesUnder(r) && (byCreekStreet(x, z) || byCreekStreet(X, Z) || byCreekStreet((x + X) / 2, (z + Z) / 2)),
        // Over a creek's bed the ground has posts every 2.5 m.
        dug = this.dug && r.foot && r.bridge === undefined && [0, 0.25, 0.5, 0.75, 1].some((t) => inBed(x + (X - x) * t, z + (Z - z) * t)),
        lowerTurn = lowerTurnCut(r),
        divided = r.name==='W 12TH ST' && r.w<9 && (r.p[0][0]===-397.7 || r.p[0][0]===-501.4 || r.p[0][0]===-604.2 || r.p[0][0]===-708.4),
        eighthJoin = r.name === 'W 8TH ST' && x === -745.3 && z === 355.9,
        ninthJoin = r.name === 'W 9TH ST' && x === -815.6 && z === 216.6,
        westJoin = sixthExit || (r.name === 'WEST AVE' && X === -1019.1 && Z === 488.1),
        fitted = fittedRoad(r),
        n = cap ? 1 : fitted ? fitted.cuts.length - 1 : Math.ceil(len / (divided ? .62 : eighthJoin || ninthJoin || westJoin ? .85 : landing ? .4 : bank ? .7 : dug ? 1.2 : r.foot ? 2.8 : 4)),
        step = len / n,
        angle = Math.atan2(u, v),
        meet = meeting(r, i)
      const pt = (a: number, b: number, offset = 0): V => {
        let dx = x + u * a + v * b,
          dz = z + v * a - u * b
        if (raised) [dx, dz] = keepOn(dx, dz)
        const h = (r.bridge ?? (r.foot ? this.bank : this.ground)(dx, dz)) + (r.foot ? 0.038 : meet ? 0.073 - 0.11 * meet.sunk(a) : 0.073) + offset
        return [dx, landing ? latticePaving(dx, dz, h) : h, dz]
      }
      const bounds = mark && !r.foot && !customPaint && w >= 3 ? approaches(this.world, r, i) : undefined
      const circle = westTenthBounds(r) ?? westEighthBounds(r)
      const stripeStart = Math.max(bounds?.from ?? 0, circle?.start ?? 0)
      const to = Math.min(bounds?.to ?? len, circle?.end ?? len)
      const crossing=mark&&crossStreet(r)
      // The lateral slope changes within a single lane near the squares and West Seventh.
      // Keep the same curb and paint stations, with shorter cross sections.
      const segment = crossing && sideRoads[crossing - 16]?.id
      const refineAcross = westJoin || ninthJoin || (segment && westRoad(segment)) || segment === 390 || segment === 420 || segment === 473 || segment === 762 || segment === 109 || segment === 165 || segment === 946 || segment === 49 || segment === 734 || segment === 972
      const bus = crossing && busLane(crossing, stripeStart, to)
      if(crossing)crossPaint(r,extra,this.ground,stripeStart,to)
      const avenueStripes=mark&&ownMarkings(r)
      const soco=mark&&socoRoad(r)
      const quiet=mark&&quietStreet(r)
      // Track the painted carriageway only. No wheel bands in the
      // protected cycle lanes, curb parking or across stop lines.
      const section = soco ? {lanes:5,span:3.05}:sixthExit ? {lanes:3,span:3.2}:avenueStripes===100 ? {lanes:4,span:3.05}:avenueStripes===200 ? {lanes:4,span:3.2}:crossing && (crossing <= 8 || crossing >= 12) ? crossSection(crossing, r) : undefined
      const lane = section ? section.span : avenueStripes ? 3.2 : 3.4
      const offset = section && section.lanes % 2 ? 0.5 : 0
      const shoulder = section ? section.lanes * lane * 0.5 : w
      const traffic = mark && !r.foot && !customPaint && (w >= 7 || crossing && crossing>=12 || w >= 4 && r.paint) && r.bridge == null
      if(avenueStripes)avenuePaint(r,extra,this.ground)
      if(mark)avenueCrossing(r,extra,this.ground)
      const join = cut(r, i)
      const parkLines = meet && mark && meet.meet.lanes !== undefined
      // Streets with no fitted plan take the City's survey of their paint.
      const survey = mark && !r.foot && !customPaint && !avenueStripes && !crossing && !soco && !divided && !parkLines
        ? streetPaint(r, i) : undefined
      if (parkLines) meetLines(extra, r, i, i === 1 ? stripeStart : 0, (a, d, up) => pt(a + join(a, d), d, up))
      const trailEnd = i === r.p.length - 1 ? connection : undefined
      const approach = connection && i >= r.p.length - 2
      const patch = bevel(r, i)
      const lowerTrail = (u: number, v: number) =>
        (r.name === 'Ann and Roy Butler Hike and Bike Trail'||r.name==='LAB') && (underCongress(u,v)||byFirst(u,v)||byPfluger(u,v)||underLamar(u,v))
      if (patch && (!r.foot || approach || lowerTrail(x, z) || !inLane(this.world, x, z, r))) {
        const main = !r.foot && mark
        const batch = main ? paving : extra
        const base = batch.pos.length / 3
        for (const [xx, zz] of patch) {
          const h = this.ground(xx, zz) + (main ? 0.073 : 0.038)
          batch.vertex(
            xx,
            landing ? latticePaving(xx, zz, h) : h,
            zz,
            main ? 0xededef : 0xb2aa97,
            xx / 6,
            zz / 6
          )
        }
        batch.idx.push(base, base + 1, base + 2)
      }
      const strip = (
        batch: Batch,
        a: number,
        b: number,
        left: number,
        right: number,
        color: number,
        height = 0
      ) => {
        if (batch === extra && !r.foot) {
          // Paint follows the crown in short pieces. One long piece would dip under it.
          const across = Math.ceil(Math.abs(right - left) / 2.2)
          if (across > 1) {
            const d = (right - left) / across
            for (let m = 0; m < across; m++) strip(batch, a, b, left + m * d, left + (m + 1) * d, color, height)
            return
          }
        }
        const j = batch.pos.length / 3
        for (let corner = 0; corner < 4; corner++) {
          const along = corner < 2 ? a : b,
            side = corner === 1 || corner === 2 ? right : left
          const p = cap && (cap.west ? along >= len : along <= 0) ? cap.point(side) : trailEnd && along >= len ? trailEnd(side) : meet ? pt(along + join(along, meet.across(along, side)), meet.across(along, side), height) : pt(along + join(along, side), fitted ? fitted.offset(along, side) : side, height)
          if (mark && r.foot && r.name === 'Ann and Roy Butler Hike and Bike Trail' && r.bridge === undefined) {
            batch.vertex(p[0],p[1],p[2],color,22000+p[0],p[2],byFirst(p[0],p[2]) ? firstShade(p[0],p[2]) : 1)
          }
          else if (r.foot) batch.vertex(p[0],p[1],p[2], color, along, side, byFirst(p[0],p[2]) ? firstShade(p[0],p[2]) : 1)
          else if (traffic && batch === paving && left >= -shoulder && right <= shoulder) {
            const fade = Math.max(0, Math.min(1, (along - stripeStart) / 5, (to - along) / 5))
            if (survey) {
              const { mid, lane, lanes } = sectionAt(survey, (a + b) / 2)
              const driven = Math.abs((left + right) / 2 - mid) < (lanes.length * lane) / 2
              batch.vertex(p[0],p[1],p[2], color, laneTag + (side - mid) / lane + (lanes.length % 2 ? 0.5 : 0), driven ? fade : 0)
              continue
            }
            batch.vertex(p[0],p[1],p[2], color, laneTag + side / lane + (crossing===12 ? .5*fourthPocket(r,along) : offset), fade)
          } else batch.vertex(p[0],p[1],p[2], color, p[0] / 6, p[2] / 6)
        }
        // Keep the geometric normal above the pavement. Double-sided
        // shading flips the fragment normal but shadow bias uses the vertex.
        const up = (left < right) === (a < b)
        batch.triangle(j, up ? j + 2 : j + 1, up ? j + 1 : j + 2)
        batch.triangle(j, up ? j + 3 : j + 2, up ? j + 2 : j + 3)
      }
      for (let j = 0; j < n; j++) {
        const a = Math.max(circle?.start ?? 0, fitted ? fitted.cuts[j] : j * step),
          end = Math.min(circle?.end ?? len, fitted ? fitted.cuts[j + 1] : (j + 1) * step),
          b = lowerTurn ? Math.min(len - lowerTurn, end) : end
        if (a >= b) continue
        const main = !r.foot && mark
        const cx=x+u*(a+b)/2,cz=z+v*(a+b)/2
        if(r.name==='W RIVERSIDE DR'&&onCreekRoad(cx,cz))continue
        if(r.foot&&!r.name&&onCreekSpan(cx,cz))continue
        if (r.foot && r.bridge === undefined) {
          const mid = (a + b) * 0.5
          const mx = x + u * mid,
            mz = z + v * mid
          if (!approach && !lowerTrail(mx, mz) && inLane(this.world, mx, mz, r)) continue
        }
        const strips = main ? Math.ceil(w / (divided || eighthJoin && a < 14 ? .5 : (segment === 1273 || segment === 463) ? .37 : refineAcross ? 1.15 : 4.5)) : landing ? Math.ceil(w / 0.4) : dug && inBed(cx, cz) ? Math.ceil(w / 0.7) : 1
        // The fitted walk shares the asphalt's stations. Seat the asphalt
        // just inside its raised face to close the seam at sharp tapers.
        const lo = (fitted || cap) && j ? a : a - 0.025
        const hi = (fitted || cap) && j < n - 1 ? b : b + 0.025
        if (section) {
          const edge = fitted ? w + 0.035 : w
          const innerTurn = (segment === 962 && a > 26 && a < 38) || (segment === 1213 && a > 94) || (segment === 353 && a < 38) ||
            (segment === 147 && a > 89)
          for (const [left, right] of [[-edge, -shoulder], [shoulder, edge]]) {
            const outerBank = (segment === 1214 && left < 0 && a < 84) ||
              (segment === 147 && left > 0 && a < 59)
            const count = outerBank ? 25 : innerTurn ? 12 : segment === 1273 ? 12 : refineAcross ? 5 : 1
            const step = (right - left) / count
            for (let k = 0; k < count; k++)
              strip(paving, lo, hi, left + k * step, left + (k + 1) * step, 0xededef)
          }
        }
        if (survey) {
          // Asphalt in strips that end where the driven lanes do.
          const { mid, lane, lanes, red } = sectionAt(survey, (lo + hi) / 2)
          const reach = (lanes.length * lane) / 2, parts = Math.ceil(reach / 2.25)
          const sides = [-w, ...Array.from({ length: parts + 1 }, (_, k) => mid - reach + (2 * reach * k) / parts), w]
          const inRed = red && lo >= stripeStart && hi <= to
          if (inRed) {
            sides.push(...red)
            sides.sort((p, q) => p - q)
          }
          for (let k = 1; k < sides.length; k++) {
            const [left, right] = [sides[k - 1], sides[k]], middle = (left + right) / 2
            if (right - left > 0.02)
              strip(paving, lo, hi, left, right, inRed && middle > red[0] && middle < red[1] ? 0xfa9494 : 0xededef)
          }
        } else for (let m = -strips; m < strips; m++){
          // A three-lane section puts the red cut through a second
          // asphalt strip. Split only the portion inside the bus lane.
          if (bus && hi > bus.first && lo < bus.last) {
            const left = m * shoulder / strips, right = (m+1) * shoulder / strips
            const l = bus.reverse ? Math.max(left, bus.inner) : left
            const h = bus.reverse ? right : Math.min(right, bus.inner)
            if (h > l) {
              const a = Math.max(lo, bus.first), b = Math.min(hi, bus.last)
              if (left < l) strip(paving,lo,hi,left,l,0xededef)
              if (h < right) strip(paving,lo,hi,h,right,0xededef)
              if (lo < a) strip(paving,lo,a,l,h,0xededef)
              strip(paving,a,b,l,h,0xfa9494)
              if (b < hi) strip(paving,b,hi,l,h,0xededef)
              continue
            }
          }
          strip(
            main ? paving : extra,
            lo,
            hi,
            (m * shoulder) / strips,
            ((m + 1) * shoulder) / strips,
            main ? 0xededef : 0xb2aa97
          )
        }
        if (divided && main && i===2 && a>2 && b<len-2 && a%6<3) {
          strip(extra,lo,hi,-.065,.065,0xe3ded2,.026)
        }
        if (!survey && !divided && !quiet && !parkLines && main && w >= 4 && !customPaint && !avenueStripes && !crossing) {
          const lo = Math.max(a, stripeStart),
            hi = Math.min(b, to)
          if (soco) {
            if (hi > lo + 0.03) socoLines((a, b, l, r, c, h) => strip(extra, a, b, l, r, c, h), lo, hi)
            continue
          }
          if (hi > lo + 0.03)
            for (const s of [-1, 1]) {
              if (sixthExit) {
                // Preserve the dash length through the finer grade cuts.
                const period = 7.2
                for (let start = Math.floor(lo / period) * period; start < hi; start += period) {
                  const from = Math.max(lo, start), end = Math.min(hi, start + 2.9)
                  if (from < end) strip(extra, from, end, s * 1.54, s * 1.66, 0xd5d2bd, 0.031)
                }
                continue
              }
              strip(extra, lo, hi, s * 0.052, s * 0.16, 0xdbac57, 0.026)
              const dash = Math.min(hi, a + step * 0.49)
              if (w >= 7 && step > 2 && dash > lo + 0.12)
                strip(extra, lo, dash, s * 3.4, s * 3.53, 0xd5d2bd, 0.031)
              strip(extra, lo, hi, s * (w - 0.43), s * (w - 0.31), 0xd3cfbb, 0.03)
            }
        }
        if (r.bridge != null) {
          extra.box(0x797977, ...pt(a + step / 2, 0, -0.57), w * 2, 1.02, step + 0.09, angle)
          if (j % 5 === 0) {
            const radius = Math.min(w * 0.48, 1.4)
            const p = pt(a, 0, -5.2)
            if (!underLamar(p[0],p[2])&&(r.foot || pierClear(this.world, p[0], p[2], radius))) extra.cyl(0x8a8b83, ...p, radius, 10)
          }
          if (!/CONGRESS AVE|S 1ST ST|S LAMAR BLVD|Pfluger Bridge|Boardwalk Trail/.test(r.name ?? ''))
            for (const s of [-1, 1]) {
              extra.box(0x918a7d, ...pt(a + step / 2, s * w, 0.93), 0.16, 0.15, step + 0.12, angle)
              extra.box(0x6e716c, ...pt(a, s * w, 0.48), 0.15, 0.99, 0.15, angle)
            }
        }
      }
      if (mark && !r.foot && (w > 4 || boulevard(r)) && len > 24) {
        if (!bridgeFixtures(r))
          lampSites(this.world, r, i, (a, b, s, reach) => {
            if (congressBlock(r)>=700||congressBlock(r)===500||congressBlock(r)===200||congressBlock(r)===100) {
              northLamp(extra,light,pt,a,b,s,reach,angle)
              return
            }
            if (atCornerLight(pt(a,b,0))) return curvedLight(extra,light,pt,a,b,-s,reach)
            if (!reach) {
              const post = 0x353c38
              extra.cyl(post, ...pt(a, b, 1.98), 0.074, 3.96, 0, 0, 9)
              for (const [height, r, h] of [
                [0.104, 0.192, 0.217],
                [0.4, 0.143, 0.501],
                [0.736, 0.165, 0.13],
                [3.8, 0.147, 0.149],
                [3.94, 0.211, 0.131],
                [4.42, 0.273, 0.115],
                [4.52, 0.145, 0.103],
                [4.64, 0.049, 0.17],
              ])
                extra.cyl(post, ...pt(a, b, height), r, h, 0, 0, 10)
              light.oval(0xffdfa4, ...pt(a, b, 4.187), 0.195, 0.271, 0.195)
              for (const d of [-0.19, 0.19]) extra.cyl(post, ...pt(a + d, b, 4.18), 0.019, 0.46, 0, 0, 5)
              return
            }
            extra.cyl(0x40494b, ...pt(a, b, 4.2), 0.105, 8.4, 0, 0, 7)
            extra.box(0x525e60, ...pt(a, b - 1.15 * s, 8.36), 2.55, 0.14, 0.13, angle)
            light.box(0xffe0ac, ...pt(a, b - reach * s, 8.25), 1, 0.14, 0.43, angle)
          })
      }
      if (survey) {
        const edge = paintBounds(this.world, r, i)
        for (const arm of [bounds?.start, bounds?.end])
          if (arm && !surveyedAt(survey, arm.start)) edge[arm.sign > 0 ? 'from' : 'to'] = arm.end + arm.sign * 0.8
        paintStreet(
          survey,
          len,
          edge,
          (a, b, left, right, color, height) => strip(extra, a, b, left, right, color, height),
          (points, color, height) => layPaint(extra, points.map(([a, b]) => pt(a + join(a, b), b, height)), color)
        )
      }
      if (bounds)
        for (const arm of [bounds.start, bounds.end]) {
          if (!arm) continue
          if (survey && surveyedAt(survey, arm.start)) {
            const flow = survey.runs[0].section.lanes.every((l) => l.way === arm.sign) ? 0 : 1
            if (flow || survey.runs[0].section.lanes.some((l) => l.way === arm.sign)) mast(extra, light, pt, arm, angle, r.name)
            continue
          }
          const width = w - 0.48
          const pitch = (width * 2) / Math.floor((width * 2) / 0.97)
          for (let j = 0; j < Math.floor((width * 2) / 0.97); j++) {
            const offset = -width + (j + 0.25) * pitch
            strip(extra, arm.start, arm.end, offset, offset + pitch * 0.5, 0xcac9b9, 0.044)
          }
          if (!direction(r)||direction(r)===-arm.sign) strip(
            extra,
            arm.end + arm.sign * (avenueStripes===200?(arm.sign===1?1.7:2.53):0.32),
            arm.end + arm.sign * (avenueStripes===200?(arm.sign===1?2.01:2.84):0.63),
            direction(r)? -arm.sign*(w-.45):arm.sign * 0.2,
            arm.sign * (avenueStripes===100&&arm.sign===-1?6.17:w - 0.45),
            0xddd8c6,
            0.043
          )
          if(!direction(r)||direction(r)===arm.sign)mast(extra, light, pt, arm, angle, r.name)
        }
    }
  }
  *detail(c: Cell) {
    const g = new T.Group(),
      extra = new CityBatch()
    const walk = new CityBatch(), parking=new CityBatch()
    for (const r of c.walks) {
      this.road({ ...r, foot: true }, walk, walk, walk, false)
      yield
    }
    for (const r of c.roads) {
      curbLine(walk, r, this.world, this.under(r))
      yield
    }
    for (const r of c.roads) {
      yield
      paveSixth(r, walk, this.ground, this.world)
      thirdRefuges(r,walk,this.ground)
      avenuePaving(r,walk,this.ground,this.world,parking,extra)
      socoWalk(r,walk,this.ground,this.world)
    }
    for(const {id} of c.buildings) {
      yield
      congressWalk(id, walk, this.ground, this.world)
      serviceLanes(id,walk,parking,extra,this.ground)
      if(id==='505265')cornerBase(walk,this.ground)
    }
    yield
    sidePaving(c.buildings,walk,parking,extra,this.ground)
    yield
    upperPaving(c.buildings,walk,parking,extra,this.ground)
    yield
    middlePaving(c.buildings,walk,parking,this.ground)
    if (this.avenue) lotSheets(c.x, c.z, walk, parking, extra, this.below)
    if (this.avenue) groundsPaving(c.x, c.z, walk, parking, this.bank)
    if (this.avenue) terracePaving(c.x, c.z, walk, this.bank)
    layMedians(this.world, c.x - size / 2, c.z - size / 2, size, walk, this.below)
    if(c.buildings.some(b=>b.id==='1328995')) westSixthHillStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='466199')) westSeventhHillStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='485447')) westEighthStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='569514')) westNinthStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='484770')) nuecesNinthStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='502964')) nuecesTenthStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='507697')) westTenthStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id===countyGarage)) sanAntonioStreet(extra,walk,parking,this.ground)
    if(c.buildings.some(b=>b.id==='734780')) peaseStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='552344')) rioStripes(extra,this.ground)
    if(c.buildings.some(b=>b.id==='529730')) lotLines(extra,this.ground)
    const sites=parkingFor(c.buildings)
    // An approach can belong to the cell across the street. Retain
    // the same opening through every overlapping sidewalk batch.
    const approaches=this.garages.filter(p=>c.extent.distance(...parkingPoint(p,p.gate,0))<129)
    yield
    openParking(parking,approaches,this.ground)
    yield
    openParking(walk,approaches,this.ground)
    yield
    if (parking.pos.length)g.add(this.paving.track(parking.mesh(asphalt)))
    for(const [x,z] of c.trees)treeGrate(walk,x,z,this.ground,this.world)
    yield
    if (walk.pos.length) g.add(this.paving.track(yield* this.surface(walk, concrete)))
    // So far all of it lies on the ground.
    streetLit(extra, 0, shopLow)
    const hasGuide = c.buildings.some(b=>b.id==='610792')
    const history=c.buildings.some(b=>b.id==='612472')
    if(c.signs.length||hasGuide||history){
      const faces=new CityBatch()
      if(history)celebrate(extra,faces,this.ground)
      if(hasGuide)wayfinding(extra,faces,this.ground)
      for(const row of c.signs)roadside(row,extra,faces,this.ground)
      g.add(faces.mesh(signFinish()))
      faces.release()
    }
    if(c.buildings.some(b=>b.id===countyGarage))g.add(garageWire())
    if(c.buildings.some(b=>b.id===bakery))bakeryPlaza(extra,this.ground)
    yield
    shops(c.buildings, this.ground, extra, this.world)
    beds(c.planted, this.ground, extra)
    yield
    // A leaf over a viaduct's edge hangs from a tree on the ground below.
    g.add(grove(c.trees, this.below))
    yield
    for (const room of this.rooms) {
      const p = room.front
      if (!p || Math.abs(p.x - c.x) >= size / 2 || Math.abs(p.z - c.z) >= size / 2) continue
      // The far view of it: close by, src/render.ts hangs the modelled one round this.
      const nx = Math.sin(p.yaw),
        nz = Math.cos(p.yaw)
      extra.box(0x3b4448, p.x - 0.17 * nx, p.y + 1.61, p.z - 0.17 * nz, 2.5, 3.1, 0.4, p.yaw)
      for (const s of [-1, 1])
        extra.box(0x91a5a0, p.x + s * 0.62 * nz, p.y + 1.98, p.z - s * 0.62 * nx, 1.07, 1.8, 0.08, p.yaw)
      extra.box(0xd87a34, p.x + 0.41 * nx, p.y + 3.31, p.z + 0.41 * nz, 3.0, 0.12, 0.76, p.yaw)
    }
    if(sites.length){
      openParking(extra,sites,this.ground)
      const decks=new CityBatch(),lamps=new CityBatch()
      for(const p of sites)parkingInterior(p,decks,lamps,this.ground,true)
      const mesh=decks.mesh(cityPaint)
      mesh.name='parking'
      g.add(mesh)
      if(lamps.pos.length)g.add(lamps.mesh(signLamps(lamps,night)))
      decks.release()
      lamps.release()
    }
    yield
    if (extra.pos.length) g.add(extra.mesh(detailPaint))
    g.userData.glass = noteGlass(extra)
    for (const batch of [extra, walk, parking]) batch.release()
    return g
  }
}

export { asphalt, concrete, earth, facade }
