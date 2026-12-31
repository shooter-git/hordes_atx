import { gateFloor, parkingBase, parkingKey, nearParkingGate, parkingMove, parkingPursuit, parkingRoom, slabThickness, spareStoreys, walkParking } from './parkingPlan'
import { byCourts, byPolice } from './guardedGround'
import { policeId } from './policeHqPlan'
import { parkingLocal, parkingPoint } from './parkingSites'
import { packedWing, powerWing, pad, shores, type Wing } from './paramotor'
import { aloft, armed, carried, changeOver, eyeIn, gunning, hands, openCraft, shoved, wingMode, wingModes } from './openCraft'
import { berthOf, berths, cabined, seated, vacancy } from './seating'
import { aboard, balloonName, balloonSpec, drift as float, envelopeHit, moored, mooring, stood, type Bag } from './balloon'
import { bomb, gunAt, hung, manned, parked, placed, reel, rocket, tooLow, tube } from './balloonKits'
import {guadStack} from './guadStackPlan'
import { openingHour, outageHour, simulationHz } from './gridPower'
import {isRaineyTower} from './raineyTowersPlan'
import {streetDecks} from './streetDecks'
import { inCourt } from './courtyards'
import { roost,way as stairWay } from './roost'
import {isUptown} from './uptownPlan'
import {isStrip} from './eastAvenuePlan'
import {isGone,isNow} from './nowPlan'
import {byFifthWest} from './avenueGrade'
import {byFront} from './frontSteps'
import {lobby} from './sportsPlan'
import {avenueLevel} from './eastAvenueLevel'
import {atTrailBridge, recoverTrail, spanHeight, trailBarrier} from './butlerPlan'
import {austonian} from './secondWestPlan'
import {frostId} from './fourthEastPlan'
import {latticeRail} from './lattice'
import {byRiver,riverDeck,riverBarrier,recoverRiver} from './riverGrade'
import {firstDeck,firstBarrier,recoverFirstWater} from './firstGrade'
import {byFill,byShoal,shoalBarrier} from './shoalSpans'
import {byLamar} from './lamarPlan'
import {byViaduct,creekStreet} from './creekStreets'
import {inBed} from './creekBeds'
import {firstAt,firstLocal,firstRoadHalf,firstRoadY} from './firstPlan'
import {byPfluger,byFirst,underLamar,recoverSpan,pflugerDeck} from './bridgeGrade'
import {freewayCeiling,freewayFloor} from './freeway'
import {freewayStops} from './freewayWalk'
import {seatFreeway} from './freewaySeats'
import {onTerrace} from './lbjPlan'
import {bowl,byStadium} from './stadiumPlan'
import {afloat} from './springsGround'
import {rebuiltHere,springsCeiling} from './springsWalls'
import * as gameDay from './stadiumCrowd'
import {inletId} from './waterlooPlan'
import * as lastShow from './waterlooCrowd'
import * as lastSwim from './springsCrowd'
import * as lastShift from './siteCrowd'
import * as lineSide from './unionCrowd'
import {bySite,siteShut} from './siteYard'
import {byUnion,unionShut} from './unionYard'
import {freewayRoutes} from './freewayRoute'
import {campus,officer,uniformAt} from './posts'
import {PostGrid,type Post} from './postGrid'
import {countyGarage,garageWalk,byGarage,garageMouth,garagePoint,deckHeight,garageCeiling,garageAccess,garageInterior,garageTop,garageAxis} from './garagePlan'
import {garagePursuit,garageRecover} from './garageRoute'
import {byCivic,civicBlock} from './civicGrade'
import {byJusticeCourt} from './justiceCourtPlan'
import {CourtPursuit} from './courtPursuit'
import {atPlaza} from './libraryPlan'
import parking from './data/parking.json'
import bayCars from './data/bayCars.json'
import {plant} from './roofPlan'
import {mallRise} from './universityPlan'
import {lawnRise} from './sanAntonioPlan'
import type { Front } from './entrances'
import type { World } from './world'
import { beaten, press, type Blow, type Dent } from './dents'
import { crashed, impact, share, type Cause } from './toughness'
import { gear, kitBody, kitByName, kitIds, kitName, kits, kitSites, mariachi, mariachiSite, modes, type Kit } from './upgrades'
export { gear, kitName, kits, kitSites, mariachi, modes, modeName, type Kit } from './upgrades'
export type Role='runner'|'marksman'|'clearer'|'medic'|'mechanic'|'demolitionist'
// power: the paramotor's throttle or the balloon's burner, on a control of its own.
// head: how the lamp and the goggles should be, not that a key was pressed (src/lamp.ts).
export type Command={head?:'lit'|'out'|'down'|'up',power?:boolean,arm?:number,forward?:number,right?:number,yaw?:number,pitch?:number,fire?:boolean,aim?:boolean,sprint?:boolean,jump?:boolean,reload?:boolean,use?:boolean,cycle?:number,slot?:number,brake?:boolean,assist?:boolean,descend?:boolean,hold?:boolean,shove?:boolean,horn?:boolean}
export type Pos={x:number,y:number,z:number}
export type Body=Pos & {jumpFloor?:number,id:string,yaw:number,hp:number,inside:string,roof:string,speed:number}
export type Item={name:string,ammo:number,reserve:number}
// A BASE rig after the jumper has left the roof. An absent rig is packed.
// heading and speed belong to the canopy, which flies on its own while the
// jumper looks and shoots wherever they like. left and right are the toggle
// positions (0 up, 1 at full brake); bank is drawn by the renderer.
export type Rig={phase:'freefall'|'deploy'|'canopy'|'down'|'spent',t:number,vx:number,vz:number,heading:number,speed:number,left:number,right:number,bank:number,stall:number,pack?:number,seat?:boolean,was?:boolean}
// seat: an ejector seat's own canopy; was: the jumper's rig was already spent.
// held: in a creature's grip, at that point, prised open as grip nears 1.
// flung: metres a second it is still being thrown at.
// recoil: how far the last shots have lifted the view. strike: a swing on its
// way, landing in t seconds, or a throw leaving the hand then.
// In a shared run, down: seconds left for a friend to come, none once dead for
// good. help: seconds a friend has been at it. helping: who this player is
// helping up.
// brace: the arms after a shove (src/shove.ts).
// lens: the thermal imager they carry (src/thermal.ts).
// unlit: they put their headlamp out. goggles: they have a pair, over the eyes or raised.
export type Player=Body & {unlit?:true,goggles?:'up'|'down',brace?:Brace,lens?:Lens,down?:number,help?:number,helping?:string,held?:{by:string,at:Pos,grip:number,until:number,heave?:number,ledge?:boolean},flung?:{x:number,z:number},recoil?:Recoil,strike?:{t:number,name:string,assist?:boolean},seat?:string,berth?:number,fish?:number,rig?:Rig,carry?:string,perk?:string,role:Role,pitch:number,gear:Item[],slot:number,reload:number,cooldown:number,vehicle:string,kills:number,aim:boolean,vy:number,hurt:number,idle:number}
// flesh: what is left of a body to feed on (1 when it falls). meal: the body
// this one is feeding on. pile and rank: the climbing pile it is part of.
// trek: where a migrating herd is bound. With a y it is where a rocket was
// fired, and they go there by the streets, to that level.
export type Kind='shambler'|'runner'|'crawler'|'heavy'|'gorger'|'howler'|'spire'|'brood'|'drowned'
// drawn: seconds still following a loudspeaker call or a flare, which
// outweighs a player in sight farther than a few metres.
// beast: a rare creature's move, wounds and memory (src/creatures/beast.ts).
// stun: seconds off balance after a hard hit. shove: metres it is still being
// driven back. legs: damage its legs have taken.
// attack: seconds left of an attack (src/attacks.ts). blow: it has yet to land.
// fell: how it was thrown as it died (src/falls.ts). reel: the last blow it
// lived through: which way it was driven, how hard, for how long and where it
// struck, for the picture. topple: seconds left of going down with its legs shot away.
// act, left, rests, roused: what holds it, for how long, the tick before which it
// does nothing sudden again, and that it has noticed someone (src/instinct.ts).
// sway: damage a Heavy has just taken; knelt: it has been brought to its knee once.
// skirt: how it is getting round what stands in its way (src/skirt.ts). pressed: how the
// others have pushed it over the last tenth of a second. leans: the tick until which it
// reaches over the shoulders of the row in front.
export type Zombie=Body & {skirt?:Skirt,pressed?:{x:number,z:number},leans?:number,fell?:Fell,reel?:Reel,topple?:number,act?:Act,left?:number,rests?:number,roused?:boolean,sway?:number,knelt?:boolean,blow?:boolean,beast?:Beast,way?:[number,number],stun?:number,shove?:{x:number,z:number},legs?:number,look?:number,drawn?:number,mother?:string,birth?:number,flesh?:number,meal?:string,pile?:string,rank?:number,trek?:{x:number,y?:number,z:number},burn?:number,burner?:string,kind:Kind,mass?:number,shout?:number,wall?:{top:number,roof:string,yaw:number},hit:number,reaction?:string,dead:number,phase:number,climb:number,alert:number,tx:number,tz:number,attack:number}
// Multirotor state. Velocity is world-space; ax/az hold the thrust tilt the
// flight computer has reached, expressed as horizontal acceleration.
// ferry: flying itself to a charging pad after a call, from ox, oz through
// the turning points in path (on leg now) along the course's height
// profile (older saves fly straight, some at one cruise height); salvage:
// the game hour a recovery crew delivers a rebuilt airframe to the
// Roost.
export type Ferry={x:number,y:number,z:number,cruise:number,phase:'climb'|'cruise'|'descend',ox?:number,oz?:number,path?:Waypoint[],leg?:number}
// Grackle payloads. arm is the one Fire uses; rack counts thermite grenades;
// fuel is flamethrower seconds; kits are the upgrades fitted; light and siren
// are switched on; fitting is a kit being installed on foot.
export type Payload='gun'|'thermite'|'flame'|'light'|'siren'|'winch'|'thermal'|'speaker'
export type Fire=Pos & {id:string,r:number,left:number,owner:string,kind:'thermite'|'fuel'}
// sling: what hangs on the winch line; thermal: the camera is on.
export type Airframe={sling?:{id:string,crate?:boolean},thermal?:boolean,arm?:Payload,rack?:number,fuel?:number,kits?:Partial<Record<Kit,boolean>>,light?:boolean,siren?:boolean,trigger?:boolean,drop?:number,fitting?:{kit:Kit,by:string,t:number},ferry?:Ferry,salvage?:number,gun?:{yaw:number,pitch:number},repair?:number,mechanic?:string,vx:number,vy:number,vz:number,ax:number,az:number,battery:number,ammo:number,reserve:number,reload:number,cooldown:number,base:number,landed:boolean,strike:number,noise:number}
// Kit equipment on a ground vehicle or the paramotor. mode: the equipment
// Fire works; water, foam: fire truck tank seconds; flares: charges left;
// cargo: a crate on the golf cart's trailer; rack: what rides on the bike
// rack; riders: players in passenger seats; gun: the pontoon's bow M249;
// ladder: the top of a raised aerial ladder; fall: vertical speed of a
// vehicle dropped from the winch; slung: the aircraft carrying it.
export type Gun={ammo:number,reserve:number,reload:number,cooldown:number}
// The balloon's: bombs on the rack, salvos in the battery, and one going up:
// rockets still to go, seconds to the next, and the side they leave from.
export type Salvo={left:number,wait:number,side:number}
export type Vehicle=Body & {dents?:Dent[],mend?:number,alarmed?:boolean,name:string,driver:string,air?:Airframe,wing?:Wing,bag?:Bag,
 kits?:Partial<Record<Kit,boolean>>,fitting?:{kit:Kit,by:string,t:number},mode?:string,trigger?:boolean,
 water?:number,foam?:number,flares?:number,bombs?:number,shells?:number,salvo?:Salvo,can?:boolean,lights?:boolean,lamp?:boolean,grill?:boolean,cargo?:boolean,
 jingle?:boolean,honk?:number,runaway?:number,dust?:number,dusting?:boolean,
 rack?:string,riders?:string[],gun?:Gun,ladder?:Pos,fall?:number,dropper?:string,slung?:string,drop?:number}
// until: the tick loose rounds are gone by (src/scavenge.ts).
export type Pickup=Pos & {id:string,name:string,inside:string,until?:number}
// A street ammo cache can be used again once it has been restocked.
export type Cache=Pos & {id:string,inside:string,ready:number}
export type Sector=Pos & {id:string,yaw:number,name:string,count:number,clear:boolean}
// door: where a player stands to go in. front: the plain doors on the wall there.
export type Access=Pos & {id:string,name:string,door:Pos,front?:Front,roofX:number,roofY:number,roofZ:number,w:number,d:number}
// A hit also says whose it was, whether it killed, and where it struck.
// saw: that infected has seen a headlamp from far off; the name says whose.
export type Sfx=Pos & {type:'shot'|'reload'|'hit'|'death'|'blast'|'pickup'|'step'|'hurt'|'enter'|'exit'|'drive'|'growl'|'crash'|'spawn'|'win'|'impact'|'break'|'ignite'|'flame'|'siren'|'lure'|'howl'|'brood'|'water'|'foam'|'dust'|'music'|'beast'|'foley'|'blow'|'shove'|'horn'|'saw',id:string,name:string,gain?:number,rate?:number,by?:string,kill?:boolean,spot?:[number,number,number]}
// A launched body in flight: bullet, bolt, flare or thrown stock. cone widens
// the hit radius with distance for spread charges and aim assist. pellets: what
// is left of a shell (src/pellets.ts). fuse: seconds until something that has
// landed goes off (src/decoys.ts).
export type Shot=Pos & {id:string,owner:string,name:string,vx:number,vy:number,vz:number,travel:number,age:number,inside:string,roof:string,hits:string[],cone:number,pellets?:number,fuse?:number}
export type Resupply=Pos & {name:string,at:number}
// The start location and outbreak size chosen for a new game.
export type Setup={start:string,horde:string}
// Where a rare infected was last seen or heard, a little off the true spot.
export type Sighting={kind:Kind,x:number,z:number,tick:number}
// Foam patches and flare lines laid by vehicle kits.
export type Patch=Pos & {id:string,r:number,left:number}
export type Line={id:string,ax:number,az:number,bx:number,bz:number,y:number,left:number}
// fuel: unlit crop-duster patches; speakers: mariachi boomboxes playing.
export type Speaker=Pos & {id:string,hp:number,left:number,owner:string}
// A friend who is out of a shared run, as they were. who is what tells them
// from the others wherever the run is played next, id their place in this room.
export type Guest={who:string,name?:string,id:string}&Pick<Player,'role'|'hp'|'gear'|'slot'|'kills'|'perk'|'carry'|'unlit'|'goggles'>
// guests: friends to come back. crew: how many the city has got used to
// facing, none for one alone. saver: whose player is the one who saved.
// saved: which run this is among those kept (src/saves.ts).
// skies: which order of skies the run goes through (src/skyMood.ts).
// outage: the hour the grid fails, 34 where it isn't said.
// truce: until this tick the infected notice only who shoots or walks into them,
// and after it only slowly further off again (someone's very first run).
// pace: how the run is going and what it does next (src/pace.ts), when it has one.
// deal: the number this run's city was dealt from (src/opening.ts).
export type State={pace?:Pace,deal?:number,outage?:number,truce?:number,skies?:number,guests?:Guest[],crew?:number,saver?:string,saved?:string,slicks?:Slick[],hurled?:Hurled[],fuel?:Patch[],speakers?:Speaker[],foam?:Patch[],lines?:Line[],sightings?:Record<string,Sighting>,piles?:Pile[],migrated?:number,lures?:Lure[],rung?:Record<string,number>,fires?:Fire[],setup?:Setup,resupply?:Resupply[],tick:number,shots:Shot[],wear:Record<string,number>,broken:string[],hours:number,secondsPerHour:number,streak:number,won:boolean,remaining:number,gas:Pos[],players:Record<string,Player>,zombies:Zombie[],vehicles:Vehicle[],pickups:Pickup[],caches:Cache[],sectors:Sector[],infiltration:boolean,waves:number,nextWave:number,seed:number,serial:number}
import { makeBeast, type Beast } from './creatures/beast'
import type { Arena, Hurled, Slick } from './creatures/arena'
import { mindOf } from './creatures/minds'
import { newPace, Pacing, type Pace } from './pace'
import { cell, Ground, Way } from './ways'
import { Deal, slowClock, splitStart, usualClock, roomAt } from './opening'
import { howlerTune } from './creatures/howlerMind'
import { spireTune } from './creatures/spireMind'
import { drift, fallout, pace } from './creatures/fallout'
import { init } from '@dimforge/rapier3d-compat'
import zilker from './data/zilker.json'
import config from './data/districts.json'
import catalog from './data/gear.json'
import { City, clamp, dist, within, type Defer } from './city'
import { atOnce, slices } from './slices'
import { courseTop, searching, type Waypoint } from './airway'
import { aside, blowAt, front, leaps, lunging, period as spell, reels, seeds, swivel, styleOf } from './attacks'
import { among, apart, over } from './apart'
import { clamber, topmost } from './heap'
import { tempo } from './gaits'
import events from './data/events.json'
import { carry, fling, lands, reelOf, settled, type Fell, type Reel } from './falls'
import { blocked, onward, widest, type Skirt } from './skirt'
import { burstPace, calmDown, dull, dullness, facesWalls, heed, heedless, held, lot, mercy, minding, nerve, notice, passing, spared, stands, swerve, type Act } from './instinct'
import { stature } from './wreck'
import { feelOf, footingOf, kick, legless, roll, scatter, settle, sightLine, stray, type Recoil } from './recoil'
import { advance, boxHit, breakables, cylinderHit, durability, gravity, holdOver, lob, throwSpeed, type Breakable } from './ballistics'
import { cover, force as spent, loads, skull, strike as volley, type Load } from './pellets'
import { bodyHit, headshot, onHead } from './headZone'
import { push, recover, rested, shovedBy, spend, type Brace } from './shove'
import { dress } from './clothes'
import { box, carries, destitute, finds, pocket, search, turnUp } from './scavenge'
import { calls, decoys, heard, quiet, snap, turned } from './decoys'
import { horn, horns } from './horns'
import { backBlast, burst, inBackBlast, kickback, launcher, launcherSites, muffled, stays } from './launchers'
import { imager, type Lens } from './thermal'
import { afterDark, beacon, goggles, lampOn, seenFrom } from './lamp'

// radius: blast reach in metres. feed: rounds load one at a time and
// firing interrupts the reload, as with a tube magazine.
// speed: muzzle velocity in m/s. Hand-thrown stock derives its own from range.
// drag: air drag per metre. A round keeps e^(-drag*d) of its muzzle speed
// after d metres: buckshot sheds speed fast, rifle bullets hold it longest.
// The two shoulder tubes (src/launchers.ts) have more. direct: what a rocket
// does to whatever it goes into, before it bursts. stock: rounds that come with
// it besides the one loaded, and all there will ever be. single: thrown away
// once it is empty. loud: how far off it is heard, in metres. afoot: fired
// standing on one's own feet and from nothing else. zero: how far off it still
// strikes where its sights rest, in metres.
export type Weapon={kind:string,mag:number,reload:number,range:number,delay:number,damage:number,radius:number,feed:boolean,speed:number,drag:number,direct?:number,stock?:number,single?:boolean,loud?:number,afoot?:boolean,zero?:number}
type Entry=[string,number,number,number,number,number,{radius?:number,feed?:number,speed?:number,drag?:number,direct?:number,stock?:number,single?:number,loud?:number,afoot?:number,zero?:number}?]
export const weapons:Record<string,Weapon>=Object.fromEntries(Object.entries(catalog.weapons as unknown as Record<string,Entry>).map(([k,[kind,mag,reload,range,delay,damage,extra]])=>[k,{kind,mag,reload,range,delay,damage,radius:extra?.radius??9,feed:!!extra?.feed,speed:extra?.speed??0,drag:extra?.drag??0,direct:extra?.direct,stock:extra?.stock,single:!!extra?.single,loud:extra?.loud,afoot:!!extra?.afoot,zero:extra?.zero}]))
// Hand-thrown stock is used up. A launcher with a reload keeps a reserve.
export const thrown=(w:Weapon)=>(w.kind==='throw'||w.kind==='blast')&&!w.reload
// Whether caches, the dead and one's own pockets have anything for it.
export const supplied=(w:Weapon|undefined)=>!!w?.reload&&w.stock===undefined
// Game hours before an emptied ammo cache can be used again.
export const restock=1
// Waits are set down in game hours, for a clock that gives each of them half an
// hour of play. A faster one takes more of them, down to the usual clock, so a
// cache is empty as long by either. Below that they shorten with the clock.
export const stretch=(seconds:number,most=slowClock/usualClock)=>clamp(slowClock/Math.max(.001,seconds),1,most)
// Waves come thicker by a faster clock, or the last would be a day's play off,
// but not so thick that nothing else has room to happen.
const waveStretch=2
// Shared runs. A fallen friend can be helped up for this many seconds, from
// this near (metres), by holding Use this long, and gets up with this much
// health. For every player past the first the infected hear and see this much
// farther and a breach is this much larger, building up over this many
// seconds, but never past this many of them within this distance.
export const helpUp='Hold to help up'
export const patchUp='Hold to patch up'
type Chance={label:string,run:()=>void,info?:boolean}
export const rescue={time:40,reach:2.2,hold:4,hp:40}
// What the last three classes can do. Medic: helps up this many times as fast
// and to this health, heals themself this soon (seconds of being hurt left)
// and this often (ticks a point), and others at this rate (ticks a point).
// Mechanic: standing beside a vehicle mends it (ticks a point), a wreck in
// this many seconds to this much, and what they ride in takes this share of
// its damage. Demolitionist: blasts reach this much farther, a pipe bomb is
// ready every so many seconds up to this many, and sprinting is slower.
export const trades={
 medic:{speed:2,hp:70,hurt:2,own:6,others:5},
 mechanic:{own:12,wreck:15,hull:35,damage:.65,speed:2},
 demolitionist:{blast:1.25,every:20,carry:6,sprint:6.6},
}
const bombs='Pipe bomb'
const classOf=(role:unknown):Role=>Object.hasOwn(catalog.roles,role as string)?role as Role:'runner'
const kitOf=(role:Role):Item[]=>catalog.roles[role].map(name=>name===bombs?{...item(name),ammo:trades.demolitionist.carry}:item(name))
const company={senses:.12,breach:.3,settle:120,near:220,most:220}
// Vehicle-mounted guns are never carried. M249: 200-round belt, about 750
// rounds a minute, 5.56 mm at 915 m/s, 800 m area-target range, five-second
// belt change.
// Payloads after real equipment:
// - AN-M14 TH3 thermite grenade: 0.9 kg, burns about 40 s at about 2,200 C.
//   Six ride a belly rack and drop from a hover, as small drones drop munitions.
// - Throwflame TF-19 WASP drone flamethrower, as utility crews use to burn
//   debris off power lines: about 7.6 m (25 ft) of flame, about 100 s of fuel.
// - A helicopter-class searchlight (about 1.6 kW) and a long-range siren
//   (about 0.4 kW) that carries several hundred metres.
// The airframe draws about 45 kW in the hover, so the lamp costs about 4%
// of the battery's rate and the siren about 1%.
export const payload={
 rack:6,drop:.45,
 thermite:{time:40,radius:2.5,dps:45,player:25,vehicle:25},
 burning:{time:6,dps:12},
 // A bottle of petrol: the pool it leaves burning.
 molotov:{time:5,radius:1.9},
 flame:{reach:7.6,cone:.21,fuel:100,dps:70,patch:{time:6,radius:1.4}},
 light:.016/.45,siren:{radius:450,draw:.004/.45},
 fit:20,
}
// Noise that draws a crowd without a shot fired, after real equipment:
// - A building alarm uses a recorded bell or evacuation signal.
//   The sound carries from an outdoor bell and the open bays.
//   Audible across about a block and a half.
// - Church bells rung in a peal carry furthest, across several blocks.
// - A car alarm sounds when a parked sedan or pickup is struck: a shot, a
//   ram or anything thrown at it. About a block.
// - A rocket going off someone's shoulder is over in a moment: launch is how
//   long the infected go on making for where it came from, not a sound.
// time is seconds sounding; rearm is game hours before a site can sound again.
export type LureKind='alarm'|'bells'|'car'|'speaker'|'flare'|'show'|'launch'|'bomb'|'crackers'
export type Lure=Pos & {id:string,kind:LureKind,left:number,radius:number,source:Pos,owner?:string,inside?:string}
export const lures={alarm:{radius:220,time:90,rearm:1/3},bells:{radius:500,time:60,rearm:.5},car:{radius:120,time:45},speaker:{radius:gear.speaker.radius,time:gear.speaker.time},flare:{radius:gear.flares.radius,time:gear.flares.time},show:{radius:gear.fireworks.show,time:gear.fireworks.time},launch:{radius:260,time:30},...calls}
export type LureSite={id:string,kind:'alarm'|'bells',name:string,at:Pos,source:Pos}
const alarmed=new Set(['Sedan','Pickup','Tesla Model 3','Tesla Model Y','Cybertruck','Cybercab','Waymo','Zoox'])
// Cars with no engine to hear.
export const electric=new Set(['Tesla Model 3','Tesla Model Y','Cybertruck','Cybercab','Waymo','Zoox'])
// Nothing aboard to charge anything from.
const motorless=new Set(['Bike','Pedicab','Kayak',balloonName])
export const thermite='Thermite'
// Things carried in the hands rather than held as gear: the kits and the speaker.
const kitNames=new Set([...Object.values(kitName),mariachi])
export const carryables=[...kitNames]
// An aircraft keeps its kits on the airframe, so a rebuild starts bare.
const holder=(v:Vehicle):{kits?:Partial<Record<Kit,boolean>>,fitting?:{kit:Kit,by:string,t:number}}=>v.air??v
export const fitted=(v:Vehicle,k:Kit)=>!!holder(v).kits?.[k]
// The Fire selections a ground vehicle's kits add, in kit order.
export const vehicleModes=(v:Vehicle)=>kitIds.flatMap(k=>fitted(v,k)?modes[k]??[]:[])
// Passenger seats, as the vehicle really has them (src/seating.ts).
export const seats=(v:Vehicle)=>v.hp>0?v.bag?balloonSpec.riders:berths(v).length:0
// The mariachi speaker is lobbed by hand like a cinder block.
export const mounted:Record<string,Weapon>={[mariachi]:{kind:'throw',mag:1,reload:0,range:22,delay:.9,damage:0,radius:0,feed:false,speed:0,drag:.002},[thermite]:{kind:'fire',mag:6,reload:0,range:5000,delay:.45,damage:30,radius:2.5,feed:false,speed:0,drag:.004},M249:{kind:'shot',mag:200,reload:5.4,range:800,delay:.08,damage:57,radius:0,feed:false,speed:915,drag:.0013},
 // The balloon's: a 9 kg bottle let go to fall, and a rocket that bursts where
 // it strikes or at the end of its burn.
 [bomb]:{kind:'blast',mag:gear.bombs.count,reload:0,range:5000,delay:gear.bombs.gap,damage:gear.bombs.damage,radius:gear.bombs.radius,feed:false,speed:0,drag:.002},
 [rocket]:{kind:'blast',mag:gear.fireworks.shells,reload:1,range:gear.fireworks.reach,delay:gear.fireworks.gap,damage:gear.fireworks.damage,radius:gear.fireworks.radius,feed:false,speed:gear.fireworks.speed,drag:0}}
export const arms=(name:string):Weapon|undefined=>weapons[name]??mounted[name]
// How hard a crash at so many metres a second sounds, 0 to 1.
export const struck=(speed:number)=>Math.round(Math.min(1,Math.max(.15,speed/18))*100)/100
export const vehicles:Record<string,{speed:number,water:boolean,accel:number,r:number}>=Object.fromEntries(Object.entries(catalog.vehicles).map(([k,[speed,water,accel,r]])=>[k,{speed,water:!!water,accel,r}]))
export const aircraft=new Set(['Grackle','Paramotor',balloonName])
// A vehicle from a newer build becomes the nearest kind this one knows.
export const known=<V extends Pick<Vehicle,'name'|'air'|'wing'|'bag'>>(v:V):V=>{
 if(!Object.hasOwn(vehicles,v.name))v.name=v.bag?balloonName:v.wing?'Paramotor':v.air?'Grackle':'Sedan'
 return v
}
// Supply crates hold belts for the mounted gun and a charged swap pack.
export const ammoCrate='M249 ammo'
export const mountedGun='M249'
// A pilot who steps out on a building top walks the mapped roof surface.
export const sky='sky'
export const flightSpec={
 // Grackle, after production single-seat eVTOL figures: 102 km/h software
 // limit, about 20 minutes per pack, 1,500 ft AGL ceiling. Tilt, climb and yaw rates are typical for a crewed multirotor.
 tilt:35*Math.PI/180,climb:5,sink:3.5,yawRate:1.75,lag:.22,endurance:1200,ceiling:457,
 motors:[[-.62,-.86],[.62,-.86],[-.62,.86],[.62,.86]] as [number,number][],prop:.52,
}
// Upkeep. Packs charge only on a pad: the Roost's runs on a generator of
// its own, the other rooftop pads on the city grid until it fails. Hull repairs happen on foot beside the landed aircraft: a full
// service on a pad, or a field repair that gets a downed airframe flying.
export const service={pad:1/240,grid:1/300,reach:3,padReach:4.5,repair:15,field:40,fieldHull:35}
// Calling the Grackle to a pad: it cruises at 22 m/s, 25 m over the roofs
// within 10 m of its course. It flies around towers when that is quicker
// than climbing over them, climbs before a taller roof early enough to
// clear it at its climb rate and sinks back after it, then lets down onto
// the pad. A wreck is rebuilt in half a game hour.
// BASE jumping, after published figures for a 270 sq ft seven-cell BASE
// canopy at 90 kg exit weight (about 0.73 lb/sq ft): see docs/base-jumping.md.
// Freefall: belly-to-earth terminal velocity about 54 m/s. Slider-off
// hand deploy: about 2 s from the pitch to a flying canopy. Canopy flight:
// 10 m/s forward and 4.5 m/s sink in full flight, 7 and 2.8 at half brakes,
// 5.5 and 1.8 in deep brakes; a held full-brake pull stalls it. One toggle
// turns about 33 degrees a second at 30 degrees of bank.
export const chute={
 terminal:54,track:2.5,exit:3.2,opening:2,span:6.6,chord:3.6,lines:5,
 brakes:[0,.5,.8,1],forward:[10,7,5.5,4.5],sink:[4.5,2.8,1.8,2.2],
 turn:.58,hands:2.6,settle:1.3,bleed:.7,lift:1.1,floor:.5,stallSink:7,stallAfter:2,
 clean:{sink:2,run:5},injury:{sink:6,run:9},minimum:12,reach:6,repack:45,
}
const ramp=(xs:number[],ys:number[],x:number)=>{
 for(let i=1;i<xs.length;i++)if(x<=xs[i]){const t=(x-xs[i-1])/(xs[i]-xs[i-1]);return ys[i-1]+(ys[i]-ys[i-1])*t}
 return ys[ys.length-1]
}
export const recall={speed:22,clearance:25,corridor:10,step:8,cell:10,around:250,levels:6,budget:4,margin:.06,rebuild:.5}
type CallCourse={path:Waypoint[],time:number,cruise:number,len:number}
export const batteryPack='Battery pack'
export type Charger=Pos & {name:string,grid:boolean}
const airframe=(ammo=config.grackle.ammo,reserve=config.grackle.reserve):Airframe=>({vx:0,vy:0,vz:0,ax:0,az:0,battery:1,ammo,reserve,reload:0,cooldown:0,base:0,landed:true,strike:0,noise:0})
// Thrust tilt of a multirotor: nose down to accelerate, banked into a strafe.
export function attitude(v:Vehicle){
 const a=v.air
 if(!a)return {nose:0,roll:0}
 const s=Math.sin(v.yaw),c=Math.cos(v.yaw)
 const ahead=a.ax*s-a.az*c,right=a.ax*c+a.az*s
 return {nose:-Math.atan(ahead/9.81),roll:-Math.atan(right/9.81)}
}
// The M249 rides a powered, stabilised mount under the nose, like a gunship
// chin turret. Stowed, it is boresighted 3 degrees below the airframe datum
// and the pilot aims by pointing the aircraft. Holding aim slaves it to the
// pilot's sight: 100 degrees either side of the nose, 15 up to 75 down,
// slewing at 100 degrees a second. Its pivot sits at (0, .25, -.98) in model
// space with the muzzle .78 m out along the barrel.
export const boresight=3*Math.PI/180
export const gunMount={arc:100*Math.PI/180,up:15*Math.PI/180,down:-75*Math.PI/180,slew:100*Math.PI/180,barrel:.78}
export const wrap=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export function gunAim(v:Vehicle){
 if(v.bag){
  const {yaw,pitch}=v.bag.aim??parked(v)
  return {...gunAt(v,yaw,pitch),yaw,pitch}
 }
 const {nose}=attitude(v),g=v.air?.gun
 const pitch=g?g.pitch:nose-boresight,yaw=v.yaw+(g?.yaw??0)
 // The pivot is carried through the nose attitude; the barrel then points
 // along the mount's own bearing and elevation.
 const py=.25*Math.cos(nose)+.98*Math.sin(nose),pa=.98*Math.cos(nose)-.25*Math.sin(nose)
 const c=Math.cos(pitch),b=gunMount.barrel
 return {x:v.x+Math.sin(v.yaw)*pa+Math.sin(yaw)*c*b,y:v.y+py+Math.sin(pitch)*b,z:v.z-Math.cos(v.yaw)*pa-Math.cos(yaw)*c*b,yaw,pitch}
}
export function lobbyY(room:Access,z:number){
 const t=clamp((room.z-room.d*.1-z)/(room.d*.4-1),0,1)
 return room.y+1.8*(room.name==='garage'?t:Math.floor(t*10+.00001)/10)
}
// Rooms are open boxes from the stepped lobby floor to a 6 m ceiling.
const open=(room:Access,q:Pos)=>{const f=lobbyY(room,q.z);return Math.abs(q.x-room.x)<room.w/2&&Math.abs(q.z-room.z)<room.d/2&&q.y>=f&&q.y<f+6}
const dt=1/simulationHz
const item=(name:string):Item=>{const w=weapons[name];return {name,ammo:w.mag,reserve:w.stock??(w.reload?w.mag*8:0)}}
const body=(id:string,{x,y,z}:Pos,yaw=0):Body=>({id,x,y,z,yaw,hp:100,inside:'',roof:'',speed:0})
const at=({x,y,z}:Pos):Pos=>({x,y,z})
const eye=(p:Player):Pos=>({x:p.x,y:p.y+1.62,z:p.z})
const look=(p:Player)=>{const {yaw,pitch}=sightLine(p);return {x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}}
const cm=(v:number)=>Math.round(v*100)/100
const lerp=(a:Pos,b:Pos,t:number):Pos=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t})
const cellOf=(x:number,z:number)=>(Math.floor(x/10)+2048)*4096+Math.floor(z/10)+2048
// What a flight segment struck first, as a fraction t along it.
type Strike={speaker?:Speaker,t:number,kind:'zombie'|'vehicle'|'gas'|'prop'|'world'|'water'|'speaker'|'cloth',zombie?:Zombie,part?:string,spot?:string,vehicle?:Vehicle,gas?:Pos,prop?:Breakable}
type Flight={inside:string,roof:string,hits:string[],cone:number,travel:number,owner?:string,pellets?:number}
const offset=(a:Pos,yaw:number,d:number,r=0)=>({x:a.x+d*Math.sin(yaw)+r*Math.cos(yaw),y:a.y,z:a.z-d*Math.cos(yaw)+r*Math.sin(yaw)})
// How a prompt names a vehicle.
const called=(v:Vehicle)=>v.bag?'the balloon':v.name
// Interactions and body contacts must not cross a deck. The lowest mapped
// boardwalk is two metres above the water, ordinary road slopes are gentler.
const sameLevel=(a:Pos,b:Pos)=>Math.abs(a.y-b.y)<2
// Body outlines measured from the fleet.ts models without their mirrors:
// half width, then reach toward the nose (model -z) and toward the tail.
// The fourth figure is the body's height for shots.
export const hulls:Record<string,[number,number,number,number]>={
 'E-scooter':[.22,.59,.59,1.16],Bike:[.22,.87,.87,1.16],Pedicab:[.6,.87,1.57,1.82],Sedan:[.95,2.29,2.27,1.5],
 Pickup:[1.02,2.71,2.71,1.75],'City bus':[1.45,6.08,5.85,3.41],'Police cruiser':[.95,2.4,2.27,1.53],
 'Fire truck':[1.45,4.79,4.56,3.17],'Golf cart':[.68,1.22,1.2,1.88],Kayak:[.4,1.87,1.87,.53],'Pontoon boat':[1.21,3.11,2.96,1.4],
 'Paramotor':[.74,.48,.81,1.75],
 'Grackle':[.62,1.26,1.18,1.12],[balloonName]:[.95,.75,.75,1.24],
 'Tesla Model 3':[.95,2.36,2.36,1.45],'Tesla Model Y':[.99,2.4,2.4,1.72],Cybertruck:[1.06,2.86,2.88,1.8],Cybercab:[.91,2.23,2.23,1.42],
 Waymo:[.98,2.34,2.34,1.6],Zoox:[.95,1.76,1.76,1.95],'State trooper SUV':[1.08,2.88,2.76,1.96],
}
const walker=.3
// How much of the middle of a vehicle's nose meets a wall.
const nosing=.4
// Signed clearance from a point to a vehicle's outline, negative inside it.
export function hullGap(v:Vehicle,x:number,z:number){
 const [w,front,rear]=hulls[v.name]??[vehicles[v.name].r,vehicles[v.name].r,vehicles[v.name].r]
 const dx=x-v.x,dz=z-v.z,s=Math.sin(v.yaw),c=Math.cos(v.yaw)
 const ex=Math.abs(dx*c+dz*s)-w,ahead=dx*s-dz*c
 const ez=ahead>0?ahead-front:-ahead-rear
 return ex>0||ez>0?Math.hypot(Math.max(ex,0),Math.max(ez,0)):Math.max(ex,ez)
}
// Where the way from a to b meets a vehicle's body, as a fraction of it.
function hullHit(a:Pos,b:Pos,v:Vehicle){
 const [w,front,rear,h]=hulls[v.name]??[1,1,1,1.5],cy=Math.cos(v.yaw),sy=Math.sin(v.yaw)
 return boxHit(a,b,v.x,v.y,v.z,cy,sy,sy,-cy,-w,w,-rear,front,.12,h)
}
const swimY=-.7
const nearest=<T extends Pos>(a:Pos,arr:T[])=>{
 let result=arr[0],best=Infinity
 for(const b of arr){
  const d=(b.x-a.x)**2+(b.z-a.z)**2
  if(d<best){result=b;best=d}
 }
 return result
}
const velocities:Record<Kind,number>={shambler:1.18,runner:4.7,crawler:1.04,heavy:1.62,gorger:1.7,howler:3.9,spire:4.6,brood:0,drowned:3.3}
// Rare infected, each a few per district or fewer.
// - Gorger: eats the dead and grows with every body, from about 2 m to about
//   5 m. It gains toughness and reach as it slows, plows parked cars aside,
//   swats an aircraft hovering within reach, and is weakest in its torn body.
// - Howler and Spire: their numbers are with their minds, in src/creatures.
// every: districts per specimen (about).
// pry: how far each heave (jump or use) opens a creature's grip on a player.
export const species={
 pry:.13,
 gorger:{hp:640,perBody:165,grow:.07,widen:.025,maxMass:26,eat:.2,reach:80,hit:30,hitGrow:2.2,slow:.018,swat:1.2,every:5},
 howler:{hp:howlerTune.hp,every:2},
 spire:{hp:spireTune.hp,every:3},
 // - Brood: a swollen mass rooted at the back of a lobby. While a player is
 //   within reach it births a crawler every so often, up to a brood of ten,
 //   and they pour out when a player is near the door. It never moves and
 //   keeps its district from clearing; blasts hurt it half as much again.
 brood:{hp:900,every:4,interval:20,reach:150,brood:10,door:60,blast:1.5},
 // - Drowned: lurks under Lady Bird Lake and the creeks. It surfaces for a
 //   player in a boat or swimming within reach, swims faster than a swimmer,
 //   batters boats, can tip a kayak and drags at swimmers. It never leaves
 //   the water, and the lake is no district street: it does not count.
 drowned:{hp:120,reach:30,hit:12,boat:10,tip:.35,deep:1.8,lake:8},
}
// Size for drawing and for hits: overall scale and how much wider than tall.
export function build(m:{kind:Kind,mass?:number,id?:string}){
 if(m.kind==='gorger'){const n=m.mass??0;return {scale:1.25+species.gorger.grow*n,width:1+species.gorger.widen*n}}
 if(m.kind==='howler')return {scale:1.04,width:.82}
 if(m.kind==='spire')return {scale:1.2,width:.74}
 return {scale:(m.kind==='heavy'?1.27:m.kind==='runner'?.95:1)*stature(m),width:1}
}
const special=new Set<Kind>(['gorger','howler','spire','brood','drowned'])
// A rare infected is marked when seen within `seen` metres or heard roaring
// within `heard`, somewhere within `blur` of where it really was.
export const sighting={seen:150,heard:220,blur:25}
const height=(m:Zombie):number=>mindOf(m)?.hull?.(m).height??(m.kind==='brood'?1.6:m.kind in elevation?elevation[m.kind as keyof typeof elevation]*(m.kind==='crawler'?1:stature(m))+(m.topple?m.topple/toppling*.95:m.act==='knee'?-.5:0):1.64*build(m).scale)
const girth=(m:Zombie):number=>mindOf(m)?.hull?.(m).girth??(m.kind==='brood'?1.3:m.kind==='heavy'?.59:m.kind==='gorger'?.42*build(m).scale*build(m).width:m.kind==='howler'||m.kind==='spire'?.33:.39)
// How the horde behaves as a crowd.
// - corpse: bodies stay until eaten or burned, at most life seconds and cap
//   bodies; calm infected within reach go to one and feed, eat a share each
//   second, and hear half as well while they do.
// - spread: a burning body sets alight others it brushes against.
// - temper: faster and sharper-eared after dark, sluggish in the afternoon heat.
// - pile: blocked at the wall under a player on a roof up to max metres high,
//   they climb on each other, a body height at a time; once the pile is within
//   reach of the edge they go up one after another.
// - trek: each dusk part of the most crowded district sets off for the next.
//   Those who heard a rocket trot to where it came from, as far as walk metres
//   by the streets, till they are within near.
export const horde={
 corpse:{life:240,cap:300,reach:22,eat:.025,burn:.3},
 spread:{gap:.9,chance:.3},
 temper:{night:1.25,heat:.82},
 pile:{body:.34,rate:.4,max:7,cap:30,climb:1.2,reach:1.3},
 knee:{damage:180,time:.95},
 trek:{hour:19.5,share:.12,max:60,speed:1.05,arrive:20,trot:1.3,near:8,walk:420},
}
export type Pile=Pos & {id:string,target:string,height:number,next:number,count:number}
const elevation={shambler:1.64,runner:1.57,crawler:.55,heavy:2.04}
const decay=(n:number)=>Math.max(0,n-dt)
// Seconds a walker takes to go down when its legs are shot away.
const toppling=.42
const districtKey=Symbol('district')
type DistrictCache={i:number,x:number,z:number,slack:number}
type Source=Pos & {id:string}
let ready:Promise<void>|undefined
export const starts=config.starts
export const outbreaks=config.outbreaks as Record<string,{name:string,scale:number,note:string}>
export async function createSim(world:World,ids:string[],role:Role='runner',setup:Partial<Setup>={}){
 await (ready??=init())
 // Making one takes a fifth of a second. The page has turns meanwhile.
 let steps:Generator<void,void>|undefined
 const sim=new Simulation(world,ids,role,setup,s=>{steps=s})
 await slices(steps!)
 return sim
}

const still={x:0,z:0}
export class Simulation extends City{
 state!:State
 private events:Sfx[]=[]
 // Breakable street fixtures in a 10 m grid. Their damage lives in state.
 props:Breakable[]=[]
 private propGrid=new Map<number,Breakable[]>()
 private brokenSet=new Set<string>()
 private rooms=new Map<string,Access>()
 private next(){return 'e'+this.state.serial++}
 private random(){return (this.state.seed=(Math.imul(this.state.seed,1664525)+1013904223)>>>0)/4294967296}
 // gain: how hard, 0 to 1, for a crash.
 private fx(type:Sfx['type'],a:Source,name='',gain?:number){this.events.push({type,id:a.id,...at(a),name,...gain===undefined?{}:{gain}})}
 constructor(world:World,ids:string[],role:Role,options:Partial<Setup>={},defer:Defer=atOnce){
  let city:Generator<void,void>|undefined
  super(world,steps=>{city=steps})
  defer(this.opening(city!,world,ids,role,options))
 }
 private *opening(city:Generator<void,void>,world:World,ids:string[],role:Role,options:Partial<Setup>):Generator<void,void>{
  yield* city
  this.addAccess()
  yield
  for(const a of this.access)this.rooms.set(a.id,a)
  this.placeProps(breakables(world,(x,z)=>this.ground(x,z)))
  yield
  const setup:Setup={start:'congress',horde:'heavy',...options}
  const {start:wanted,deal}=splitStart(setup.start)
  const choice=starts.find(a=>a.id===wanted)??starts[0]
  setup.start=choice.id
  if(!outbreaks[setup.horde])setup.horde='heavy'
  const scale=outbreaks[setup.horde].scale
  const s:State={setup,shots:[],wear:{},broken:[],gas:[],players:{},sectors:[],zombies:[],vehicles:[],pickups:[],caches:[],streak:0,won:false,tick:0,hours:openingHour,secondsPerHour:1800,remaining:0,infiltration:true,waves:config.horde.initialWaves,nextWave:11.25,seed:12778,serial:0}
  this.state=s
  const near=roomAt(choice.id)
  const dealt=deal===undefined?undefined:new Deal(deal,near)
  if(deal!==undefined){s.deal=deal;s.seed=deal;s.pace=newPace(deal)}
  const {x,z,road}=config.start
  // Congress anchors its district. The chosen start places the players.
  const start=this.road(x,z,road)
  const origin=this.origin(choice,start)
  const rows=(dealt?.finds(config.sectors,origin.street)??config.sectors) as typeof config.sectors
  for(const [i,id] of ids.entries()){
   const from=choice.id==='congress'&&dealt?.stand()||{ahead:0,right:0,turn:0}
   const a=origin.roof?origin:offset(origin,origin.yaw,from.ahead,from.right+i*1.4)
   const spot=origin.roof?a:this.free(a.x,a.z)
   const p:Player={...body(id,spot,origin.yaw+from.turn),roof:origin.roof,pitch:choice.id==='shores'?-.205:0,role,gear:kitOf(role),slot:0,aim:false,kills:0,cooldown:0,reload:0,vehicle:'',vy:0,hurt:0,idle:0}
   if(choice.perk)p.perk=choice.perk
   for(const [name,extra] of choice.gear as [string,number][]){
    const held=p.gear.find(w=>w.name===name)
    if(held)held.reserve+=extra
    else{const loot=item(name);loot.reserve+=extra;p.gear.push(loot)}
   }
   s.players[id]=p
  }
  const car=(name:string,a:Pos,yaw:number)=>s.vehicles.push({...body(this.next(),a,yaw),name,driver:''})
  for(const [i,row] of rows.entries()){
   const [name,x,z,v,w1,w2]=row as [string,number,number,string,string,string]
   yield
   const a=name==='Congress'?start:this.road(x,z)
   s.sectors.push({...a,name,count:0,id:'s'+i,clear:false})
   const spot=(d:number,r:number,rad=.4)=>{
    const t=offset(a,a.yaw,d,r)
    return this.free(t.x,t.z,rad)
   }
   // Authored in each road anchor's local frame, [forward, right] in metres.
   // Keep the campaign random stream independent of level dressing.
   const {pickup,pipe,fleet=[-36,3.9]}:{pickup:number[],pipe:number[],fleet?:number[]}=config.streetOffsets[name as keyof typeof config.streetOffsets]
   s.gas.push(spot(pipe[0],pipe[1],1.25))
   car(v,spot(4,-3.9,1.85),a.yaw)
   // Some of the sedans along the curbs are newer than others.
   car((config.fleetSwaps as Record<string,string>)[name]??config.fleet[i%config.fleet.length],spot(fleet[0],fleet[1],1.8),a.yaw+Math.PI)
   s.pickups.push({id:this.next(),...spot(pickup[0],pickup[1],1.5),name:w1,inside:''})
   const lobby=nearest(a,this.access)
   s.pickups.push(lobby?{id:this.next(),name:w2,...at(lobby),inside:lobby.id}:{id:this.next(),name:w2,...spot(-5,2),inside:''})
   for(let j=0;j<config.horde.street*scale*(dealt?.crowd(i,rows.length)??1);j++){
    let t=spot((j%2?1:-1)*(21+this.random()*139),this.random()*71-35)
    // What goes on where they arrive is not walked into by the district's own.
    for(let k=0;k<4&&dealt&&dist(origin.street,t)<62;k++)t=spot((j%2?1:-1)*(75+this.random()*110),this.random()*71-35)
    if(dist(start,t)>14&&(choice.id==='congress'&&!dealt||dist(origin.street,t)>60))this.spawn(t)
   }
  }
  yield
  for(const row of config.docks){
   const [x,z,name]=row as [number,number,string]
   const a=this.free(x,z,1,true)
   if(this.wet(a.x,a.z))car(name,{...a,y:0},Math.PI/2)
  }
  for(const a of this.access.slice(0,this.firstRooms)){
   const share=dealt?.lobby()??1
   for(let i=0;i<config.horde.inside*scale*share;i++){
    const pos=offset(a,0,this.random()*a.d*.45,(this.random()-.5)*a.w*.69)
    pos.y=lobbyY(a,pos.z)
    this.spawn(pos,a.id)
   }
  }
  // The opening crowd gathers ahead of the start, at street level. Other
  // starts leave room to use their advantage before the first contact.
  if(dealt){
   let dead=''
   const herd:Zombie[]=[],cast:Zombie[]=[]
   for(const {ahead,right,as,to,held:time,herd:goes} of dealt.greet(config.horde.local,near)){
    const a=offset(origin.street,origin.yaw,ahead,right),m=this.spawn(this.free(a.x,a.z),'',(as||to||goes)&&'shambler')
    if(as==='dead'||as==='officer'){Object.assign(m,{hp:0,dead:20},as==='officer'&&{look:officer});dead=m.id}
    if(as||to||goes)cast.push(m)
    if(as==='feeding')m.meal=dead
    if(to){
     const b=offset(origin.street,origin.yaw,...to)
     heed(m,b,time!)
     m.yaw=Math.atan2(b.x-m.x,m.z-b.z)
    }
    if(goes)herd.push(m)
   }
   // Going by as they arrive, on the way to the end of that street.
   if(herd.length){
    const side=Math.sign(herd[0].x-herd.at(-1)!.x)||1,
     to=this.free(herd[0].x+Math.cos(origin.yaw)*58*side,herd[0].z+Math.sin(origin.yaw)*58*side)
    s.pace!.herd={ids:herd.map(m=>m.id),to,until:120*60,from:40*60,say:'A crowd is going by. Stand still and hold your fire.'}
    for(const m of herd){m.yaw=Math.atan2(to.x-m.x,m.z-to.z);m.trek={x:to.x,z:to.z}}
   }
   // One of the cars from the curb nearby, or the police car: across the lanes
   // with its lights going, burnt out and still burning, or sounding its alarm.
   const scene=dealt.car(near),v=scene&&s.vehicles.filter(v=>scene.as==='police'?v.name==='Police cruiser':this.alarmable(v)).sort((a,b)=>dist(a,origin.street)-dist(b,origin.street))[0]
   if(scene&&v){
    const a=offset(origin.street,origin.yaw,scene.ahead,scene.right),yaw=origin.yaw+scene.turn
    Object.assign(v,this.free(a.x,a.z,1.8),{yaw})
    // Whoever had been put where it came to stand is moved out from under it.
    for(const m of s.zombies){
     const d=dist(m,v),far=scene.as==='fire'?3:Math.max(...hulls[v.name])+.6
     if(m.hp<=0||m.inside||d>far||scene.as!=='fire'&&hullGap(v,m.x,m.z)>.45)continue
     Object.assign(m,at(this.free(v.x+(m.x-v.x)/(d||1)*(far+.3),v.z+(m.z-v.z)/(d||1)*(far+.3))))
    }
    // It holds those who are there already, and calls nobody else.
    if(scene.as==='alarm'){this.arena.alarm(v);Object.assign(s.lures!.at(-1)!,{radius:1,left:75})}
    else press(v,{at:offset(v,yaw,3,-.5),by:'wall'},scene.as==='fire'?90:30,hulls[v.name])
    if(scene.as==='police'){v.hp=70;v.lights=true}
    // No wider than the wreck, and nobody's: it burns the players and no one else.
    if(scene.as==='fire'){
     v.hp=0
     ;(s.fires??=[]).push({id:this.next(),x:v.x,y:v.y,z:v.z,r:1.7,left:240,owner:'',kind:'fuel'})
    }
   }
   cast.forEach((m,i)=>dress(m,cast.slice(0,i)))
  }else for(let i=0;i<config.horde.local;i++){
   const a=offset(origin.street,origin.yaw,near+i*2.5,(this.random()-.5)*14)
   this.spawn(this.free(a.x,a.z))
  }
  // Add measured-lot vehicles after the legacy spawns to retain stable IDs.
  if(this.access.some(r=>r.id===plant)){
   for(const row of parking.cars){
    const [name,x,z,yaw]=row as [string,number,number,number]
    car(name,this.pos(x,z),yaw)
   }
  }
  // The later street arsenal and ammo caches follow every legacy spawn so
  // their IDs leave earlier entities unchanged.
  for(const [i,row] of rows.entries()){
   const a=s.sectors[i],w3=row[6] as string
   yield
   const {extra,ammo}=config.streetOffsets[a.name as keyof typeof config.streetOffsets]
   const spot=([d,r]:number[],rad:number)=>{
    const t=offset(a,a.yaw,d,r)
    return this.free(t.x,t.z,rad)
   }
   s.pickups.push({id:this.next(),...spot(extra,1.5),name:w3,inside:''})
   s.caches.push({id:this.next(),...spot(ammo,1.5),inside:'',ready:0})
  }
  yield
  this.addAircraft()
  yield
  this.placeLures()
  this.placeCase()
  yield
  this.placeSpecies(dealt?.shift)
  yield
  yield* this.placeDepths(dealt?.shift)
  this.openGarage()
  this.addParamotor()
  this.addBalloon()
  this.parkAt(config.patrol)
  this.parkAt(config.robotaxis)
  // Left nose in where Congress has its angled bays.
  this.parkAt(bayCars)
  // A start's own vehicle waits at the curb beside the players.
  if(choice.vehicle){
   const at=offset(origin.street,origin.yaw,6,3.8)
   car(choice.vehicle,this.free(at.x,at.z,vehicles[choice.vehicle].r+.6),origin.yaw)
  }
  // Redistribute existing distant street patrols into the entrance and,
  // in taller garages, onto a higher deck. Keep roster, IDs and RNG intact.
  const patrols=s.zombies.filter(m=>m.kind==='shambler'&&!m.roof&&!m.inside&&dist(origin.street,m)>140)
  const assignments=this.parking.active.flatMap(site=>site.levels>=7||site.crew===2||site.id==='674970'?[site,site]:[site])
  const stride=Math.max(1,patrols.length/assignments.length)
  for(const [i,site] of assignments.entries()){
   const upper=site===assignments[i-1]
   const u=upper?site.width/2-3.2:site.gate+(site.gate>0?-1:1)*Math.min(1.3,site.span*.25)
   const v=upper?site.length*.4:3.8
   const [x,z]=parkingPoint(site,u,v)
   if(dist(origin.street,{x,z})<35)continue
   const m=patrols[Math.floor(i*stride)]
   if(!m)break
   const y=parkingBase(site,u,v,gateFloor(site,this.ground))+(upper?Math.floor(site.levels/2):site.entryLevel??0)*site.rise
   Object.assign(m,{x,z,y,tx:x,tz:z,roof:parkingKey(site)})
   // The uniform belongs to the place, so a moved patrol is dressed again.
   delete m.look
   this.enlist(m)
  }
  if(this.freeway)this.seatAll(true)
  yield
  this.openPark(origin.street)
  this.openPlace(bowl,gameDay,origin.street)
  this.openPlace(inletId,lastShow,origin.street)
  this.openPlace(lastSwim.beside,lastSwim,origin.street)
  this.openPlace(lastShift.beside,lastShift,origin.street)
  this.openPlace(lineSide.beside,lineSide,origin.street)
  this.placeArms()
  this.placeImagers()
  this.recount()
 }
 // Where the players begin: a street point, a lawn beside the Grackle or a
 // landmark roof. street is the ground point the opening crowd faces from.
 private origin(choice:(typeof starts)[number],start:Pos & {yaw:number}):Pos & {yaw:number,roof:string,street:Pos}{
  if('roof' in choice&&choice.roof){
   const room=this.access.find(a=>a.name===choice.roof)
   if(room){
    // Face south over the mall; the crowd gathers below the door.
    return {x:room.roofX,y:room.roofY,z:room.roofZ,yaw:Math.PI,roof:room.id,street:room.door}
   }
  }
  // A start a host adds may name a fixed spot and heading.
  if('at' in choice&&Array.isArray(choice.at)){
   const [x,z]=choice.at as [number,number]
   const p={...this.free(x,z),yaw:Number((choice as {yaw?:number}).yaw)||0,roof:''}
   return {...p,street:p}
  }
  // Behind the paramotor's right side on the garage deck, facing it. The
  // crowd gathers below, by the garage's driveway on San Antonio.
  if(choice.id==='shores'){
   const a=offset({...pad,y:0},pad.yaw,-3.05,1.97)
   const p={x:a.x,y:garageWalk(a.x,a.z)??this.support(a.x,a.z,Infinity).y,z:a.z,yaw:pad.yaw-Math.atan2(1.97,2.78),roof:countyGarage}
   return {...p,street:this.free(...garageAccess)}
  }
  // On the Roost, behind the Grackle's right side, with downtown past its
  // nose. The crowd gathers far below, by the tower's door.
  if('aircraft' in choice&&choice.aircraft){
   const {x,z,yaw}=config.grackle,room=this.access.find(a=>a.id===roost.id)
   const p={...offset(this.dropAt(x,z),yaw,-2.9,1.9),yaw:yaw-Math.atan2(1.9,3.6),roof:room?.id??''}
   return {...p,street:room?.door??p}
  }
  if(choice.id==='congress'||!('x' in choice))return {...start,roof:'',street:start}
  const r=this.road(choice.x!,choice.z!,choice.road)
  return {...r,roof:'',street:r}
 }
 // Stable ID keeps existing entity numbers and the spawn RNG intact on upgrade.
 private addParamotor(){
  const {x,z,yaw}=pad
  if(!this.state.vehicles.some(v=>v.name==='Paramotor')){
   this.state.vehicles.push({...body('paramotor',{x,z,y:this.support(x,z,Infinity).y},yaw),name:'Paramotor',driver:'',wing:packedWing()})
  }
 }
 // The balloon stands moored on open grass, with an ID of its own as well.
 private addBalloon(){
  const {x,z,yaw}=mooring
  if(!this.state.vehicles.some(v=>v.name===balloonName))
   this.state.vehicles.push({...body('balloon',{x,z,y:this.ground(x,z)},yaw),name:balloonName,driver:'',bag:moored()})
 }
 // One nobody has flown stands wherever the map now keeps it.
 private moveBalloon(){
  for(const v of this.state.vehicles){
   const b=v.bag,home=b?.home
   if(!b||!home||v.driver||v.riders?.length||!b.landed||home[0]===mooring.x&&home[1]===mooring.z)continue
   if(Math.hypot(v.x-home[0],v.z-home[1])<3)this.moor(v)
   b.home=[mooring.x,mooring.z]
  }
 }
 // Back on its lines, whole and full.
 private moor(v:Vehicle){
  Object.assign(v,{x:mooring.x,z:mooring.z,y:this.ground(mooring.x,mooring.z),yaw:mooring.yaw,speed:0,hp:100,driver:'',bag:moored()})
  delete v.riders
  this.rearm(v)
 }
 // Cars with places and IDs of their own, like the paramotor: the troopers at
 // the Capitol's gates, the driverless cabs that stopped where they were and
 // the cars in the avenue's bays.
 private parkAt(rows:unknown[][]){
  const s=this.state
  for(const [id,name,x,z,yaw] of rows as [string,string,number,number,number][]){
   if(s.vehicles.some(v=>v.id===id||Math.abs(v.x-x)<6&&Math.abs(v.z-z)<6))continue
   s.vehicles.push({...body(id,{x,z,y:this.ground(x,z)},yaw),name,driver:''})
  }
 }
 // A paramotor still parked on the Auditorium Shores lawn moves to the garage.
 private moveParamotor(){
  const v=this.state.vehicles.find(v=>v.name==='Paramotor')
  if(!v||v.driver||!v.wing?.landed||Math.hypot(v.x-shores.x,v.z-shores.z)>40)return
  Object.assign(v,{x:pad.x,z:pad.z,y:this.support(pad.x,pad.z,Infinity).y,yaw:pad.yaw,speed:0})
 }
 // The Grackle waits on the Roost, its pad on the roof of Sixth and Guadalupe.
 // Crates sit on flat roofs near each district and beside the pad.
 private addAircraft(){
  const s=this.state,{x,z,yaw}=config.grackle
  if(!s.vehicles.some(v=>v.name==='Grackle')){
   s.vehicles.push({...body(this.next(),this.dropAt(x,z),yaw),name:'Grackle',driver:'',air:{...airframe(),base:yaw}})
  }
  this.chargers=(config.grackle.chargers as [number,number,string,boolean][]).map(([x,z,name,grid])=>({...this.dropAt(x,z),name,grid}))
  s.resupply??=[]
  if(!s.pickups.some(a=>a.name===ammoCrate)&&!s.resupply.length)for(const row of config.drops){
   const [x,z,name]=row as [number,number,string]
   // The crate on the Roost came later. An ID of its own keeps every other's.
   s.pickups.push({id:name===config.grackle.chargers[0][2]?'roost':this.next(),...this.dropAt(x,z),name:ammoCrate,inside:''})
  }
  this.placeKits()
  this.placeMariachi()
 }
 // A Grackle still parked on the lawn beside the Long Center, where it used to
 // wait, moves to the Roost. The crate beside its pad is there from now on.
 private moveGrackle(){
  const s=this.state,{x,z,yaw,lawn}=config.grackle
  for(const v of s.vehicles){
   const a=v.air
   if(!a||v.driver||v.hp<=0||!a.landed||a.ferry||Math.hypot(v.x-lawn[0],v.z-lawn[1])>4)continue
   Object.assign(v,this.dropAt(x,z),{yaw,speed:0})
   a.base=yaw
   delete a.mechanic;delete a.repair
  }
  const row=config.drops.find(d=>d[2]===config.grackle.chargers[0][2])
  if(!row)return
  const spot=this.dropAt(row[0] as number,row[1] as number)
  if(![...s.pickups,...s.resupply??[]].some(a=>a.name===ammoCrate&&dist(a,spot)<1&&Math.abs(a.y-spot.y)<1))s.pickups.push({id:'roost',...spot,name:ammoCrate,inside:''})
 }
 // Fire stations and bell towers that can be set sounding, from their
 // OpenStreetMap positions. The trigger is the open ground nearest the
 // building; the sound comes from its roof.
 lureSites:LureSite[]=[]
 private placeLures(){
  this.lureSites=(config.lures as [LureSite['kind'],string,number,number][]).map(([kind,name,x,z])=>{
   const top=this.roofTop(x,z,600)
   const ground=this.ground(x,z)
   return {id:'lure:'+name,kind,name,at:this.free(x,z,.6),source:{x,z,y:top&&!top.inside?top.y:ground+(kind==='bells'?24:8)}}
  })
 }
 // The two upgrade kits wait at their sites unless they are already lying
 // there, carried, fitted or due back.
 private placeKits(){
  const s=this.state
  for(const [kit,x,z] of kitSites){
   const name=kitName[kit]
   const somewhere=s.pickups.some(a=>a.name===name)||Object.values(s.players).some(q=>q.carry===name)||
    s.vehicles.some(v=>fitted(v,kit)||v.rack===name)||(s.resupply??[]).some(r=>r.name===name)
   // The balloon's came later: IDs of their own keep every other's.
   if(!somewhere)s.pickups.push({id:kits[kit].vehicle===balloonName?'kit:'+kit:this.next(),...this.free(x,z,.6),name,inside:''})
  }
 }
 // The fire brigade's thermal imagers: one before the Engine 1 door of its
 // first station, one in the lobby of its second. They lie there in every run,
 // with IDs of their own, so that everything else stays where it was.
 private placeImagers(){
  for(const [id,x,z,station,indoors] of config.imagers as [string,number,number,string,string?][]){
   if(!this.world.buildings.some(b=>b.id===station))continue
   const room=indoors&&this.rooms.get(station)
   this.state.pickups.push({id,...(room?{x,y:lobbyY(room,z),z}:this.free(x,z,.6)),name:imager.name,inside:room?station:''})
  }
 }
 // A flight crew's night vision goggles, in the lobby of their hospital. The
 // case is part of the map and never empty: nothing of it is in a save.
 crewCase?:Pos & {inside:string}
 private placeCase(){
  const [inside,east,south]=config.goggles as [string,number,number],room=this.rooms.get(inside)
  if(!room)return
  const x=room.x+east,z=room.z+south
  this.crewCase={x,y:lobbyY(room,z),z,inside}
 }
 // A kit lost with its vehicle, or dropped in the lake, waits at its site again.
 private returnKit(kit:Kit){
  const [x,z]=kits[kit].site
  ;(this.state.resupply??=[]).push({...this.free(x,z,.6),name:kitName[kit],at:this.state.hours})
 }
 // A wrecked vehicle loses its kits and whatever rides on its rack.
 private stripKits(v:Vehicle){
  const h=holder(v)
  for(const k of kitIds)if(h.kits?.[k])this.returnKit(k)
  delete h.kits;delete h.fitting
  const rack=v.rack&&kitByName.get(v.rack)
  if(rack)this.returnKit(rack)
  delete v.rack;delete v.ladder;v.cargo=false;v.lights=v.lamp=v.grill=false
 }
 private dropAt(x:number,z:number):Pos{
  const top=this.roofTop(x,z,600)
  // A roof crate keeps the surveyed point. A street crate avoids fixtures.
  if(top&&!top.inside&&top.y>this.ground(x,z)+.3)return {x,y:top.y,z}
  return this.free(x,z,.6)
 }
 // Everybody and everything on the open ground beside a creek, down to its bed
 // or up on its bank, on the LBJ Library's terrace, in the stadium, by Barton Springs and in the convention center's dig.
 private lowerToBeds(){
  const {players,zombies,vehicles:cars,pickups,caches,gas}=this.state
  const low=(a:Pos)=>{
   const pool=bySite(a.x,a.z)||byUnion(a.x,a.z)||this.world.zilker&&rebuiltHere(a.x,a.z)
   if(pool&&(this.blocked(a.x,a.z)||this.wet(a.x,a.z)||siteShut(a.x,a.z,this.ground(a.x,a.z,a.y),.35)||unionShut(a.x,a.z,this.ground(a.x,a.z,a.y),.35)))Object.assign(a,this.free(a.x,a.z,.6))
   else if(pool||inBed(a.x,a.z)||onTerrace(a.x,a.z)||byStadium(a.x,a.z))a.y=this.ground(a.x,a.z,a.y)
  }
  for(const m of zombies)if(!m.inside&&!m.roof&&!m.wall&&m.kind!=='drowned')low(m)
  for(const v of cars)if(!vehicles[v.name].water&&!v.bag&&(!v.air||v.air.landed)&&(!v.wing||v.wing.landed))low(v)
  for(const a of [...pickups,...caches])if(!a.inside)low(a)
  gas.forEach(low)
  for(const p of Object.values(players))if(!p.inside&&!p.roof&&!p.vehicle&&!p.seat&&!p.vy)low(p)
 }
 // Buildings gone, built or measured anew since the save (src/nowPlan.ts):
 // whoever and whatever was on, in or under one gets a level to stand on.
 private standOnRoofs(revision:number){
  const {players,zombies,vehicles:cars,pickups,caches,shots}=this.state
  this.state.shots=shots.filter(a=>!isGone(a.inside))
  for(const a of [...Object.values(players),...zombies,...pickups,...caches]){
   if(isGone(a.inside))Object.assign(a,this.free(a.x,a.z,.35),{inside:''})
   if(revision<2&&a.inside===lobby.id){a.x+=lobby.by[0];a.y+=lobby.by[1];a.z+=lobby.by[2]}
  }
  for(const a of [...Object.values(players),...zombies]){
   if(a.inside||'vehicle' in a&&a.vehicle)continue
   const room=isNow(a.roof)?this.rooms.get(a.roof):undefined
   if(room){
    // Keep the phase of a jump, whether or not an older rule already moved it.
    if(a.y<room.roofY||a.y>room.roofY+1.2)a.y=room.roofY+clamp(a.y-streetDecks.get(room.id)!.oldY,0,1.2)
    if(!this.onRoof(a.x,a.z,a.roof)){a.x=room.roofX;a.z=room.roofZ}
    continue
   }
   if(isGone(a.roof))Object.assign(a,this.free(a.x,a.z,.35),{roof:''})
   else if(a.roof===sky&&this.rebuilt(a.x,a.z)){
    const top=this.support(a.x,a.z,Infinity)
    a.y=top.y
    if(!top.id&&!inCourt(a.x,a.z))a.roof=''
   }else{
    if(!a.roof&&this.rebuilt(a.x,a.z,.35)&&(this.blocked(a.x,a.z,.35)||this.inStands(a.x,a.z,a.y,.35)))Object.assign(a,this.recoverWalker(a.x,a.z))
    // Steps stand now where the ground ran up to a door, and Fifth and West has finer ground.
    else if(!a.roof&&(byFront(a.x,a.z)||byFifthWest(a.x,a.z)))a.y=this.ground(a.x,a.z)
    continue
   }
   if('vy' in a)a.vy=0
  }
  for(const v of cars){
   const {r,water}=vehicles[v.name]
   if(water||!this.rebuilt(v.x,v.z,r))continue
   if(aircraft.has(v.name)){
    const parked=v.air?.landed||v.wing?.landed||v.bag?.landed,under=this.support(v.x,v.z,v.y+.6)
    if(!under.inside&&(!parked||Math.abs(under.y-v.y)<.3))continue
    v.y=this.support(v.x,v.z,Infinity).y+(parked?0:3)
   }else if(!this.parking.at(v.x,v.z)&&(this.blocked(v.x,v.z,r)||this.inStands(v.x,v.z,v.y,r)))Object.assign(v,this.free(v.x,v.z,r))
   else if(!v.roof&&!v.inside&&byFifthWest(v.x,v.z))v.y=this.ground(v.x,v.z)
   if(v.driver&&players[v.driver])Object.assign(players[v.driver],at(v))
  }
  // Crates lie on the roof at their place, and nothing inside a wall.
  for(const a of [...pickups,...caches])if(!a.inside&&this.rebuilt(a.x,a.z)){
   const site=this.parking.at(a.x,a.z),top=this.roofTop(a.x,a.z,600)
   if(site&&a.y<site.base+site.rise*site.levels-.5)continue
   if(!top)a.y=this.ground(a.x,a.z)
   else if(a.y>this.ground(a.x,a.z)+2)a.y=top.y
   else if(this.blocked(a.x,a.z,.3)||this.inStands(a.x,a.z,a.y,.3))Object.assign(a,this.free(a.x,a.z,.6))
  }
 }
 private routes?:ReturnType<typeof freewayRoutes>
 // Every body, vehicle and find beside I-35 on the level it belongs to, clear
 // of its walls and columns. In list order and without the random stream, so
 // each player's copy agrees.
 private seatAll(fresh:boolean){
  const s=this.state,open=(x:number,z:number,r:number)=>!this.blocked(x,z,r)&&!this.wet(x,z)
  const seat=(a:Pos,i:number,kind:'body'|'vehicle'|'find',r:number)=>{
   const spot=seatFreeway(a,i,kind,r,fresh,(x,z)=>open(x,z,r))
   if(!spot)return
   Object.assign(a,spot)
   if('tx' in a)Object.assign(a,{tx:spot.x,tz:spot.z})
  }
  for(const [i,m] of s.zombies.entries())if(!m.inside&&!m.roof&&!m.wall&&m.kind!=='drowned')seat(m,i,'body',walker)
  for(const [i,v] of s.vehicles.entries()){
   const k=vehicles[v.name]
   if(k.water||aircraft.has(v.name)&&!fresh&&!(v.air?.landed||v.wing?.landed))continue
   seat(v,i,'vehicle',k.r)
   if(v.driver&&s.players[v.driver])Object.assign(s.players[v.driver],at(v))
  }
  for(const [i,a] of [...s.pickups.filter(a=>!a.id.startsWith('kit:')),...s.caches].entries())if(!a.inside)seat(a,i,'find',.6)
  for(const [i,a] of s.gas.entries())seat(a,i,'find',1.1)
  for(const [i,p] of Object.values(s.players).entries())if(!p.inside&&!p.roof&&!p.vehicle&&!p.vy)seat(p,i,'body',walker)
 }
 // The surface an aircraft skid or a rooftop walker rests on at x,z: the
 // highest building top or ground deck at or below level, or the lake.
 support(x:number,z:number,level:number):{y:number,id:string,inside:boolean}{
  const top=this.roofTop(x,z,level)
  const g=this.wet(x,z)?Math.max(0,this.ground(x,z,level)):this.ground(x,z,level)
  if(top&&(top.inside||top.y>g))return top
  return {y:g,id:'',inside:false}
 }
 // Playing together (src/ats). A puppet copy moves only the players it is
 // given and the shots in flight; the run's owner sends it everything else.
 puppet=false
 /** Brings a player into the run beside another (or at the start), fresh. */
 join(id:string,wanted:Role,beside?:string){
  const role=classOf(wanted)
  const s=this.state
  const living=Object.values(s.players).filter(p=>p.id!==id&&p.hp>0)
  const anchor=(beside?s.players[beside]:undefined)??living[0]
  let spot:Pos,yaw:number,roof=''
  if(anchor&&anchor.hp>0){
   const v=s.vehicles.find(a=>a.id===(anchor.vehicle||anchor.seat))
   const near=v??anchor
   yaw=near.yaw
   const t=offset(near,yaw,-1.2,1.6)
   spot=this.free(t.x,t.z)
   if(anchor.roof===roost.id&&!v){spot=anchor;roof=anchor.roof}
  }else{
   const choice=starts.find(a=>a.id===s.setup?.start)??starts[0]
   const {x,z,road}=config.start
   const origin=this.origin(choice,this.road(x,z,road))
   yaw=origin.yaw
   spot=origin.roof?origin:this.free(origin.x,origin.z)
   roof=origin.roof
  }
  const p:Player={...body(id,spot,yaw),roof,pitch:0,role,gear:kitOf(role),slot:0,aim:false,kills:0,cooldown:0,reload:0,vehicle:'',vy:0,hurt:0,idle:0}
  this.leave(id)
  s.players[id]=p
  this.stale=true
  return p
 }
 /** Takes a player out of the run, out of any seat. */
 leave(id:string){
  const s=this.state,p=s.players[id],kit=p?.carry&&kitByName.get(p.carry)
  if(p?.vehicle||p?.seat)this.evict(p)
  for(const v of s.vehicles)if(v.driver===id){v.driver='';if(!v.air&&!v.wing&&!v.bag)v.speed=0}
  delete s.players[id]
  // What there is only one of goes back to where it is found.
  if(kit)this.returnKit(kit)
  else if(p?.carry===mariachi)this.placeMariachi()
  this.stale=true
 }
 /** Gives a player who is back what they had when they left. */
 restore(id:string,was:Guest){
  const s=this.state,p=s.players[id],{role,hp,gear,slot,kills,perk,carry}=was
  if(!p)return
  Object.assign(p,{role:classOf(role),hp,gear,slot,kills})
  if(perk)p.perk=perk
  if(was.unlit)p.unlit=true
  if(was.goggles)p.goggles=was.goggles
  if(!carry)return
  if(kitNames.has(carry)){
   // Unless somebody has taken it since.
   const list=[s.pickups,s.resupply??[]].find(a=>a.some(k=>k.name===carry))
   if(!list)return
   list.splice(list.findIndex(k=>k.name===carry),1)
  }
  p.carry=carry
 }
 /** Whether this player's run is over: not while a friend could still help them up. */
 lost(id:string){
  const {players}=this.state,p=players[id]
  return !!p&&p.hp<=0&&(p.down===0||Object.keys(players).length<2)
 }
 save(){return JSON.stringify({version:1,bridgeRevision:1,firstRevision:1,riverRevision:2,streetRevision:4,outbreakRevision:1,kitRevision:4,speciesRevision:2,wingRevision:2,roostRevision:1,balloonRevision:1,guardedRevision:1,avenueRevision:1,courtRevision:1,postRevision:2,freewayRevision:1,patrolRevision:1,parkRevision:1,bedRevision:7,roofRevision:9,poolRevision:1,siteRevision:1,railRevision:1,armsRevision:1,imagerRevision:1,state:this.state})}
 load(json:string){
  const {version,state,bridgeRevision,firstRevision,riverRevision,streetRevision,outbreakRevision,kitRevision,speciesRevision,wingRevision,roostRevision,balloonRevision,guardedRevision,avenueRevision,courtRevision,postRevision,freewayRevision,patrolRevision,parkRevision,bedRevision,roofRevision,poolRevision,siteRevision,railRevision,armsRevision,imagerRevision}=JSON.parse(json)
  if(version!==1||!state?.players||!Array.isArray(state.zombies))throw new Error('Incompatible save')
  // Saves from before the ammo caches receive full ones.
  state.caches??=this.state.caches.map(a=>({...a,ready:0}))
  // Saves from before projectiles and breakable fixtures.
  state.shots??=[];state.wear??={};state.broken??=[]
  this.state=state
  this.brokenSet=new Set(state.broken)
  if(streetRevision!==4)for(const p of Object.values(this.state.players)){
   if(!isUptown(p.roof)&&!isRaineyTower(p.roof)&&(streetRevision===3||p.roof!=='466199'&&(streetRevision===2||(streetRevision===1&&p.roof!==guadStack))))continue
   const deck=streetDecks.get(p.roof)
   if(!deck||!this.rooms.has(p.roof))continue
   p.y=deck.y+clamp(p.y-deck.oldY,0,1.2)
   // The remodelled towers step, so the old spot may hang over a lower roof.
   if(isRaineyTower(p.roof)||!this.onRoof(p.x,p.z,p.roof)){p.x=deck.point[0];p.z=deck.point[1]}
  }
  // Ten garages lost decks that stood above their surveyed roofs. Bring
  // anyone up there down by whole storeys, keeping the phase of a jump.
  if(streetRevision!==4||!avenueRevision||!roofRevision){
   const lower=(a:Pos & {jumpFloor?:number},site=this.parking.at(a.x,a.z))=>{
    if(!site)return
    const id=site.building??site.id
    if(!(isStrip(id)&&!avenueRevision)&&!(isUptown(id)&&streetRevision!==4)&&!(isNow(id)&&!roofRevision))return
    const drop=spareStoreys(site,a.x,a.z,a.y,gateFloor(site,this.ground))*site.rise
    if(!drop)return
    a.y-=drop
    if(a.jumpFloor!==undefined)a.jumpFloor-=drop
   }
   for(const a of [...Object.values(this.state.players),...this.state.zombies]){
    const site=parkingRoom(a.roof)
    if(site)lower(a,site)
   }
   for(const v of this.state.vehicles)if(!aircraft.has(v.name)&&!vehicles[v.name].water)lower(v)
  }
  // Preserve a standing or airborne visitor on the old east landing
  // when opening a save from the flat Capitol roof.
  const east=this.access.find(r=>r.name==='capitol')
  if(east)for(const p of Object.values(this.state.players)){
   const offset=p.y-(east.y+22)
   if(p.roof===east.id&&offset>=-.05&&offset<=1.2)p.y=east.roofY+Math.max(0,offset)
  }
  // The original Austonian landing was at the podium center, 8.44 m
  // from the roof. Keep jump phase and project its square corners inwards.
  const home=this.rooms.get(austonian)
  if(home)for(const p of Object.values(this.state.players)){
   if(p.roof!==austonian||this.onRoof(p.x,p.z,austonian))continue
   const dx=p.x-home.x,dz=p.z-home.z
   const scale=Math.min(1,(config.austonian.radius-.001)/Math.max(.001,Math.hypot(dx,dz)))
   const rise=clamp(p.y-221.57395,0,1.2)
   Object.assign(p,{x:home.roofX+dx*scale,z:home.roofZ+dz*scale,y:home.roofY+rise})
  }
  // Old saves used a pad displaced from the tower. Retain each visitor's
  // local displacement up to the terrace edge and preserve jump velocity.
  const terrace=this.rooms.get(frostId)
  if(terrace)for(const p of Object.values(this.state.players)){
   if(p.roof!==frostId||this.onRoof(p.x,p.z,frostId))continue
   const dx=p.x-terrace.x-26,dz=p.z-terrace.z-10
   const scale=Math.min(1,(config.frost.radius-.001)/Math.max(.001,Math.hypot(dx,dz)))
   const rise=clamp(p.y-127.14095,0,1.2)
   Object.assign(p,{x:terrace.roofX+dx*scale,z:terrace.roofZ+dz*scale,y:terrace.roofY+rise})
  }
  // Prior to the county survey, the center roof inherited the
  // peak of another wing. Preserve motion on all unaffected roofs.
  const county=this.access.find(r=>r.name==='jail')
  if(county)for(const p of Object.values(this.state.players)){
   // A held jump can start 15 cm above the surface and gain another
   // 93 cm. Transfer its offset and velocity, including on descent.
   const offset=p.y-(county.y+62.78)
   if(p.roof===county.id&&offset>=-.05&&offset<=1.2)
    p.y=county.roofY+Math.max(0,offset)
  }
  // Move occupants of the former flat center pad to the flat west
  // landing, retaining the original in-pad position and jump phase.
  const garage=this.rooms.get(countyGarage)
  if(garage)for(const p of Object.values(this.state.players)){
   const jump=p.y-(garage.y+27.3)
   if(p.roof!==countyGarage||jump<-.05||jump>1.2)continue
   const x=garage.roofX+(p.x-garage.x),z=garage.roofZ+(p.z-garage.z)
   const standing=garageWalk(x,z)
   if(standing===undefined)Object.assign(p,{x:garage.roofX,z:garage.roofZ})
   else Object.assign(p,{x,z})
   p.y=(standing??garage.roofY)+Math.max(0,jump)
  }
  // The old plant used one high surface across the entire site. Keep
  // valid positions and the phase of a jump on the middle roof.
  const office=this.rooms.get(plant)
  if(office)for(const p of Object.values(this.state.players)){
   if(p.roof!==plant)continue
   const offset=p.y-(office.y+30.11)
   if(offset>=-.05&&offset<=1.2)p.y=office.roofY+Math.max(0,offset)
   if(!this.onRoof(p.x,p.z,plant))Object.assign(p,{x:office.roofX,z:office.roofZ})
  }
  const restoreBridge=(body:Pos,r=.35,vehicle=false)=>{
   if(this.river&&riverRevision!==2&&byRiver(body.x,body.z)){
    if(riverRevision===1&&body.y>0&&!atTrailBridge(body.x,body.z))return
    if(body.y>=1.95&&body.y<=3.85&&atTrailBridge(body.x,body.z)){
     const y=this.ground(body.x,body.z,body.y)
     const h='vy' in body&&body.vy?clamp(body.y-Number('jumpFloor' in body?body.jumpFloor??2:2),0,1.8):0
     if(trailBarrier(body.x,body.z,spanHeight,r)||this.wet(body.x,body.z)){
      const onTrail=recoverTrail(body.x,body.z,r)
      if(onTrail)Object.assign(body,onTrail)
     }else body.y=y
     if(h)Object.assign(body,{jumpFloor:body.y,y:body.y+h})
     return
    }
    const point=recoverRiver(body.x,body.z,body.y,r,(x,z)=>this.water(x,z),vehicle)
    if(point){
     const old=byRiver(body.x,body.z)?.id==='lamar'?8:13.1
     const height='vy' in body&&body.vy?clamp(body.y-Number('jumpFloor' in body?body.jumpFloor??old:old),0,1.8):0
     Object.assign(body,point)
     if(height)Object.assign(body,{jumpFloor:point.y,y:point.y+height})
    }
   }
   if(this.first&&!firstRevision&&body.y<=0&&byFirst(body.x,body.z)){
    const point=recoverFirstWater(body.x,body.z,r,(x,z)=>this.water(x,z))
    if(point)Object.assign(body,point)
   }
   if(this.first&&!firstRevision&&body.y>5.95&&byFirst(body.x,body.z)){
    const {s,d}=firstLocal(body.x,body.z)
    if(Math.abs(d)<=firstAt(s).w/2&&firstDeck(body.x,body.z)!==undefined){
     // The old flat road ran west of the measured axis. Keep old cars
     // on the traffic side of the divider, including old edge positions.
     const limit=firstRoadHalf(s)-r-.12
     const offset=clamp(d,-limit,limit),p=firstAt(s)
     const y=firstRoadY(s,offset)
     const jump='vy' in body&&body.vy?clamp(body.y-Number('jumpFloor' in body?body.jumpFloor??8.5:8.5),0,1.8):0
     Object.assign(body,{x:p.x+p.dz*offset,z:p.z-p.dx*offset,y:y+jump})
     if(jump)Object.assign(body,{jumpFloor:y})
    }
   }
   if(bridgeRevision||!byPfluger(body.x,body.z)||body.y<=0)return
   const {x,z,y}=body
   // An old approach can lie over dry ground, including the Butler path.
   // Restrict the migration to the former deck and its jump envelope.
   const level=y>=7.8?7.8:2
   if(y<level||y>level+1.2)return
   const road=this.previousSpan(x,z,level)
   if(road||this.water(x,z)){
    const restored=recoverSpan(x,z,y,road)
    if(restored){
     Object.assign(body,restored)
     if('vy' in body&&body.vy)Object.assign(body,{jumpFloor:restored.y-Math.min(1.1,y-level)})
    }
   }
  }
  for(const v of state.vehicles as Vehicle[]){
   if(aircraft.has(known(v).name))continue
   if(!vehicles[v.name].water&&(!bridgeRevision||!firstRevision&&byFirst(v.x,v.z)||riverRevision!==2&&byRiver(v.x,v.z))){
    restoreBridge(v,vehicles[v.name].r,true)
    if(byPfluger(v.x,v.z)||byFirst(v.x,v.z)||byRiver(v.x,v.z)||underLamar(v.x,v.z))v.y=this.ground(v.x,v.z,v.y)
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }
   const r=vehicles[v.name].r
   if(vehicles[v.name].water&&(!firstRevision&&byFirst(v.x,v.z)||riverRevision!==2&&byRiver(v.x,v.z))){
    restoreBridge(v,r)
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }
   if(vehicles[v.name].water&&this.dock(v.x,v.z,r)){
    const spot=this.free(v.x,v.z,r,true)
    Object.assign(v,{x:spot.x,y:0,z:spot.z})
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }else if(this.insideNewFixture(v.x,v.z,r)){
    Object.assign(v,this.recoverTrailer(v.x,v.z,r)??this.free(v.x,v.z,r))
    if(v.driver)Object.assign(state.players[v.driver],at(v))
   }else if(!vehicles[v.name].water&&(atPlaza(v.x,v.z)||byCivic(v.x,v.z))){
    // The upper walk now crosses above the old smoothed terrain.
    v.y=this.ground(v.x,v.z)
    if(v.driver)state.players[v.driver].y=v.y
   }
  }
  // Woodmansee Plaza was a smooth ramp before its steps and terrace were
  // built. Stand everyone there on the new level first; anyone now inside a
  // wall is moved clear of it below.
  if(!courtRevision){
   for(const v of state.vehicles as Vehicle[])if((!aircraft.has(v.name)||v.air?.landed&&v.y<34.5)&&byJusticeCourt(v.x,v.z)){
    v.y=this.ground(v.x,v.z)
    if(v.driver)state.players[v.driver].y=v.y
   }
   for(const a of [...Object.values(this.state.players),...this.state.zombies])
    if(!a.inside&&!a.roof&&!('vehicle' in a&&a.vehicle)&&byJusticeCourt(a.x,a.z)){
     const y=this.ground(a.x,a.z),jump='vy' in a&&a.vy?clamp(a.y-y,0,1.2):0
     a.y=y+jump
     if('vy' in a&&!jump)a.vy=0
    }
  }
  for(const actor of [...Object.values(this.state.players),...this.state.zombies]){
   if(actor.inside||actor.roof||('vehicle' in actor&&actor.vehicle))continue
   restoreBridge(actor)
   if(byCivic(actor.x,actor.z)){
    const y=this.ground(actor.x,actor.z)
    if(!('vy' in actor)||!actor.vy||actor.y<y)actor.y=y
   }
   if(atPlaza(actor.x,actor.z))actor.y=Math.max(actor.y,this.ground(actor.x,actor.z))
   if(!this.insideNewFixture(actor.x,actor.z,.35))continue
   const rise=Math.max(0,actor.y-this.ground(actor.x,actor.z))
   // A Spire asleep on a wall hangs clear of whatever stands below it.
   if('kind' in actor&&actor.kind==='spire'&&rise>2.5)continue
   Object.assign(actor,this.recoverWalker(actor.x,actor.z))
   actor.y+=rise
  }
  // Before the police and courts blocks were surveyed their ground was the
  // bare street grade and the headquarters garage ran under the offices.
  if(!guardedRevision)for(const actor of [...Object.values(this.state.players),...this.state.zombies]){
   const site=parkingRoom(actor.roof)
   if(site?.id===policeId){
    const [u,v]=parkingLocal(site,actor.x,actor.z),entry=gateFloor(site,this.ground)
    const floor=walkParking(site,u,v,actor.y,entry)
    if(floor===undefined){
     const [x,z]=parkingPoint(site,site.gate,3.8)
     Object.assign(actor,{x,z,y:parkingBase(site,site.gate,3.8,entry)})
    }else actor.y=Math.max(floor,Math.min(actor.y,floor+1.2))
   }else if(!actor.inside&&!actor.roof&&!('vehicle' in actor&&actor.vehicle)&&(byCourts(actor.x,actor.z)||byPolice(actor.x,actor.z)))
    actor.y=Math.max(actor.y,this.ground(actor.x,actor.z))
  }
  // The ground and four roofs beside the freeway moved to their surveyed heights.
  if(!avenueRevision){
   for(const p of Object.values(this.state.players)){
    const deck=isStrip(p.roof)?streetDecks.get(p.roof):undefined
    if(!deck||!this.rooms.has(p.roof))continue
    p.y=deck.y+clamp(p.y-deck.oldY,0,1.2)
    if(!this.onRoof(p.x,p.z,p.roof)){p.x=deck.point[0];p.z=deck.point[1]}
   }
   for(const actor of [...Object.values(this.state.players),...this.state.zombies])
    if(!actor.inside&&!actor.roof&&!('vehicle' in actor&&actor.vehicle)&&avenueLevel(actor.x,actor.z))actor.y=Math.max(actor.y,this.ground(actor.x,actor.z))
  }
  // Cars and dropped gear from before the hotel pit was filled at Second
  // and Nueces, or on the approaches to the creek decks.
  if(this.creeks)for(const a of [...this.state.vehicles,...this.state.pickups])
   if(!('inside' in a&&a.inside)&&(byShoal(a.x,a.z)||byFill(a.x,a.z)))a.y=Math.max(a.y,this.ground(a.x,a.z,a.y))
  // North Lamar was a shallow valley before it had its walls and bridges.
  if(this.creeks)for(const a of [...this.state.vehicles,...this.state.pickups])
   if(!('inside' in a&&a.inside)&&byLamar(a.x,a.z)&&a.y<16&&!('air' in a&&a.air)&&!('wing' in a&&a.wing)&&!('bag' in a&&a.bag))a.y=this.ground(a.x,a.z,a.y)
  // Streets over the other creeks ran through their beds: cars left there go up.
  // West Fifteenth dipped to North Lamar's level: only what stood high goes up.
  if(this.creeks&&(bedRevision??0)<2)for(const v of this.state.vehicles){
   const y=v.air||v.wing||v.bag?undefined:creekStreet(v.x,v.z)
   if(y!==undefined&&(byViaduct(v.x,v.z)?v.y>y-3.5:!bedRevision))v.y=Math.max(v.y,y)
  }
  // The beds of the creeks lay metres higher.
  if(this.creeks&&((bedRevision??0)<7||!poolRevision||!siteRevision||!railRevision))this.lowerToBeds()
  if((roofRevision??0)<9)this.standOnRoofs(roofRevision??0)
  if((bedRevision??0)<5)this.openPlace(bowl,gameDay)
  if((bedRevision??0)<6)this.openPlace(inletId,lastShow)
  if(!poolRevision)this.openPlace(lastSwim.beside,lastSwim)
  if(!siteRevision)this.openPlace(lastShift.beside,lastShift)
  if(!railRevision)this.openPlace(lineSide.beside,lineSide)
  if(!armsRevision)this.placeArms()
  if(!imagerRevision)this.placeImagers()
  // Older saves could put a player above the newly opened east court.
  const ut=this.access.find(r=>r.name==='ut')
  if(ut)for(const p of Object.values(this.state.players)){
   if(p.roof===ut.id&&(Math.abs(p.x-ut.roofX)>4||Math.abs(p.z-ut.roofZ)>4)){
    Object.assign(p,{x:ut.roofX,y:ut.roofY,z:ut.roofZ,vy:0})
   }
  }
  // The aircraft was briefly saved under its prototype name.
  for(const v of this.state.vehicles)if((v.name as string)==='Jetson One')v.name='Grackle'
  // Saves from before the outbreak update gain the aircraft and its crates.
  if(!outbreakRevision)this.addAircraft()
  else{
   this.chargers=(config.grackle.chargers as [number,number,string,boolean][]).map(([x,z,name,grid])=>({...this.dropAt(x,z),name,grid}))
   // Saves from before the Grackle's upgrade kits, or before every vehicle
   // had its own, gain the missing ones at their sites.
   if((kitRevision??0)<4)this.placeKits()
   if((kitRevision??0)<3)this.placeMariachi()
  }
  // Saves from before the rare infected gain them.
  if(!speciesRevision)this.placeSpecies()
  if((speciesRevision??0)<2)atOnce(this.placeDepths())
  this.openGarage()
  if(!wingRevision)this.addParamotor()
  else if(wingRevision<2)this.moveParamotor()
  if(!roostRevision)this.moveGrackle()
  if(!balloonRevision)this.addBalloon()
  else this.moveBalloon()
  // Saves from before the troopers' cars gain them; the rest stay as saved.
  if(!patrolRevision)this.parkAt(config.patrol)
  // Saves from before the posts gain their uniforms. One from before the campus
  // had police of its own gains only those: the others may have walked since.
  if((postRevision??0)<2)for(const m of this.state.zombies)this.enlist(m,postRevision?campus:undefined)
  if(!parkRevision)this.openPark()
  // Before I-35 was surveyed everything on it stood on one smoothed slope.
  if(!freewayRevision&&this.freeway)this.seatAll(false)
  this.events=[]
 }
 // Zilker Park joined the map later. Its district, vehicles, supplies and
 // infected come after everything else, so that all of that stays where it
 // was, and a save from before gains them.
 private openPark(start?:Pos){
  const s=this.state
  if(!this.world.zilker||s.sectors.some(a=>a.name===zilker.name))return
  const a=this.road(...zilker.centre as [number,number],zilker.road),scale=outbreaks[s.setup?.horde??'heavy']?.scale??1
  s.sectors.push({...a,name:zilker.name,count:0,id:'s'+s.sectors.length,clear:false})
  const clear=([x,z]:number[])=>Math.hypot(x-zilker.balloon[0],z-zilker.balloon[1])>zilker.balloon[2]&&(!start||Math.hypot(x-start.x,z-start.z)>60)
  this.parkAt(zilker.vehicles)
  for(const [id,name,x,z,yaw] of zilker.boats as [string,string,number,number,number][]){
   const b=this.free(x,z,1,true)
   if(this.wet(b.x,b.z)&&!s.vehicles.some(v=>v.id===id))s.vehicles.push({...body(id,{...b,y:0},yaw),name,driver:''})
  }
  for(const [name,x,z] of zilker.pickups as [string,number,number][])s.pickups.push({id:this.next(),...this.free(x,z,.6),name,inside:''})
  for(const [x,z] of zilker.caches)s.caches.push({id:this.next(),...this.free(x,z,1),inside:'',ready:0})
  for(const [x,z] of zilker.gas)s.gas.push(this.free(x,z,1.25))
  for(const [x,z,r,n] of zilker.crowds)for(let i=0;i<n*scale;i++){
   const turn=this.random()*Math.PI*2,out=r*Math.sqrt(this.random())
   const at=[x+Math.cos(turn)*out,z+Math.sin(turn)*out]
   if(clear(at))this.spawn(this.free(at[0],at[1]))
  }
  for(const [kind,x,z] of zilker.rare as [Kind,number,number][])if(clear([x,z]))this.spawn(this.free(x,z,.8),'',kind)
  for(const room of this.access.slice(this.firstRooms??this.access.length))for(let i=0;i<config.horde.inside*scale;i++){
   const pos=offset(room,0,this.random()*room.d*.45,(this.random()-.5)*room.w*.69)
   pos.y=lobbyY(room,pos.z)
   this.spawn(pos,room.id)
  }
  this.stale=true
 }
 // Memorial Stadium opened later still, then Waterloo Park, Barton Springs, the convention center's dig and the railway. What lies there
 // has IDs of its own; the crowd are infected of the districts beside it, so roster, IDs and RNG stay.
 private openPlace(id:string,place:Omit<typeof gameDay,'cart'>&Partial<typeof gameDay>,start?:Pos){
  const s=this.state
  if(!this.creeks||!this.world.buildings.some(b=>b.id===id))return
  // The heights as listed name the floor; stand each thing on it exactly, as loading a save does.
  for(const [id,name,x,z,y] of place.finds)if(!s.pickups.some(a=>a.id===id))s.pickups.push({id,x,y:this.ground(x,z,y),z,name,inside:''})
  for(const [id,x,z,y] of place.ammo)if(!s.caches.some(a=>a.id===id))s.caches.push({id,x,y:this.ground(x,z,y),z,inside:'',ready:0})
  if(place.cart)this.parkAt(place.cart)
  if(!start)return
  const beside=s.sectors.flatMap((a,i)=>place.districts.includes(a.name)?[i]:[])
  const pool=s.zombies.filter(m=>m.kind!=='drowned'&&!special.has(m.kind)&&!m.roof&&!m.inside&&!m.wall&&dist(start,m)>140&&beside.includes(this.district(m)))
  const stride=Math.max(1,pool.length/place.crowd.length)
  for(const [i,[x,z,y]] of place.crowd.entries()){
   const m=pool[Math.floor(i*stride)]
   if(!m)break
   if(dist(start,{x,z})<60)continue
   Object.assign(m,{x,z,y:this.ground(x,z,y),tx:x,tz:z})
   delete m.look
   this.enlist(m)
  }
 }
 // The shoulder tubes (src/launchers.ts) lie where they always do, with IDs of
 // their own. A save from before them gains them once.
 private placeArms(){
  const {pickups}=this.state
  if(!this.creeks)return
  for(const [id,name,x,z,inside] of launcherSites){
   const room=this.rooms.get(inside)
   if(inside&&!room||pickups.some(a=>a.id===id))continue
   pickups.push({id,...room?{x,y:lobbyY(room,z),z}:this.free(x,z,.6),name,inside})
  }
 }
 // The old garage lobby was a separate room. Put its occupants on
 // the north aisle by the same driveway, without advancing the RNG.
 private openGarage(){
  const room=this.rooms.get(countyGarage)
  if(!room)return
  for(const actor of [...Object.values(this.state.players),...this.state.zombies,...this.state.pickups,...this.state.caches]){
   if(actor.inside!==countyGarage)continue
   const u=-5+clamp(actor.x-room.x,-8,8),v=-10+clamp((actor.z-room.z)*.4,-4,4)
   const [x,z]=garagePoint(u,v)
   Object.assign(actor,{x,z,y:deckHeight(u,false,5),inside:''})
   if('roof' in actor)actor.roof=countyGarage
   if('tx' in actor){actor.tx=x;actor.tz=z}
  }
  // The northeast stair's flights once left gaps, changed sides, and dropped
  // anyone who jumped going down to the ground beneath the decks. Stand
  // whoever a save left there, or in a wall, on the nearest floor.
  for(const actor of [...Object.values(this.state.players),...this.state.zombies]){
   const here=actor.roof===countyGarage
   if(!here&&(actor.roof||actor.inside||'vehicle' in actor&&(actor.vehicle||actor.seat||actor.rig))||!garageInterior(actor.x,actor.z)||actor.y>=garageTop(actor.x,actor.z)-.1&&!here)continue
   const floor=garageWalk(actor.x,actor.z,actor.y,this.ground),jump='vy' in actor&&actor.vy?1.2:.1
   if(here&&floor!==undefined&&actor.y>floor-.1&&actor.y<floor+jump)continue
   Object.assign(actor,garageRecover(actor.x,actor.z,actor.y,this.ground),{roof:countyGarage})
   if('vy' in actor)actor.vy=0
  }
 }
 // Deputies fell at the courthouses, troopers at the Capitol and the campus
 // police at the university. A body in a lobby belongs to the building whose
 // door it is behind. `only`: deal out this one uniform, and leave the rest.
 private enlist(m:Zombie,only?:number){
  if(m.kind==='brood'||m.kind==='gorger'||m.kind==='drowned')return
  const at=m.inside?this.rooms.get(m.inside)?.door??m:m
  const look=uniformAt(m.id,at.x,at.z)
  if(only!==undefined&&(look!==only||m.look!==undefined&&m.look!==officer))return
  if(look!==undefined)m.look=look
 }
 spawn(a:Pos,inside='',special?:Kind,quiet=false){
  const r=special?0:this.random(),kind:Kind=special??(r<.05?'heavy':r<.2?'runner':r<.26?'crawler':'shambler')
  const hp=kind==='gorger'||kind==='howler'||kind==='spire'||kind==='brood'||kind==='drowned'?species[kind].hp:kind==='heavy'?265:kind==='crawler'?58:90
  const m:Zombie={...body(this.next(),a,this.random()*Math.PI*2),kind,inside,hp,hit:0,dead:0,phase:this.random()*6.28,climb:0,alert:0,tx:a.x,tz:a.z,attack:0}
  this.enlist(m)
  this.state.zombies.push(m)
  this.awake.push(m);this.rosterSize=this.state.zombies.length
  this.state.streak=0
  // quiet: born of a Brood, not a breaching wave.
  if(!quiet)this.fx('spawn',m,kind)
  return m
 }
 // Each body keeps its district until it has moved half the gap between its
 // nearest and second-nearest district centres, which cannot change the answer.
 // The cache rides on the body under a symbol, which saves never serialize.
 private district(m:Zombie){
  // Map pins lead to the door even when the room spans two districts.
  const location=m.inside?this.rooms.get(m.inside)?.door??m:m
  const known=(m as Zombie & {[districtKey]?:DistrictCache})[districtKey]
  if(known){
   const dx=location.x-known.x,dz=location.z-known.z
   if(dx*dx+dz*dz<known.slack*known.slack)return known.i
  }
  const sectors=this.state.sectors
  let i=0,best=Infinity,next=Infinity
  for(let k=0;k<sectors.length;k++){
   const d=(sectors[k].x-location.x)**2+(sectors[k].z-location.z)**2
   if(d<best){next=best;best=d;i=k}
   else if(d<next)next=d
  }
  ;(m as Zombie & {[districtKey]?:DistrictCache})[districtKey]={i,x:location.x,z:location.z,slack:(Math.sqrt(next)-Math.sqrt(best))/2}
  return i
 }
 // Infected out of every player's sight sleep where they stand. The renderer
 // never draws a body beyond its crowd range, so nothing is lost by not
 // moving it. Approach, gunfire, rotor noise, alarms and damage wake them.
 // sight is that crowd range plus a margin; the device sets it. The Grackle's
 // thermal camera shows them farther out than a phone draws them.
 sight=840
 private sees(p:Player){
  return p.vehicle&&this.state.vehicles.find(v=>v.id===p.vehicle)?.air?.thermal?Math.max(this.sight,gear.thermal.range+60):this.sight
 }
 private awake:Zombie[]=[]
 private roster?:Zombie[]
 private rosterSize=-1
 private stale=true
 /** Bodies the simulation and renderer currently need. */
 get active(){return this.awake}
 private wake(players:Player[]){
  const s=this.state,eyes=players.map(p=>({p,r2:this.sees(p)**2}))
  this.awake.length=0
  this.sleeping=s.sectors.map(()=>0);this.sleepers=0;this.tallied=s.sectors
  for(const m of s.zombies){
   if(m.hp<=0||m.alert>0||m.climb>0||m.hit>0||m.attack>0||m.trek){this.awake.push(m);continue}
   // A lobby's occupants wake with a player inside or near their door.
   const {inside,roof}=m,at=inside?this.rooms.get(inside)?.door??m:m,{x,z}=at
   let near=false
   for(const {p,r2} of eyes)if((x-p.x)**2+(z-p.z)**2<r2||inside&&inside===p.inside||roof&&roof===p.roof&&parkingRoom(roof)){near=true;break}
   if(near)this.awake.push(m)
   // The Drowned keep to the lake, which is no district street.
   else if(m.kind!=='drowned'){this.sleeping[this.district(m)]++;this.sleepers++}
  }
  this.roster=s.zombies;this.rosterSize=s.zombies.length;this.stale=false
 }
 // Sleepers neither move nor die without waking, so their district tallies
 // are taken once per refresh and only the waking bodies are counted each step.
 private sleeping:number[]=[]
 private sleepers=0
 private tallied?:Sector[]
 recount(){
  const s=this.state
  const full=this.stale||this.tallied!==s.sectors||this.roster!==s.zombies
  for(const [i,sec] of s.sectors.entries())sec.count=full?0:this.sleeping[i]
  s.remaining=full?0:this.sleepers
  for(const m of full?s.zombies:this.awake)if(m.hp>0&&m.kind!=='drowned'){
   s.sectors[this.district(m)].count++
   s.remaining++
  }
  for(const sec of s.sectors)sec.clear=!sec.count
 }
 private wave(){
  const s=this.state
  if(!s.infiltration||s.waves<=0||s.hours<s.nextWave)return
  if(s.pace&&!this.director().overdue())return
  // They come in along the park's own edges while someone is out there.
  const west=!!this.world.zilker&&Object.values(s.players).some(p=>p.hp>0&&p.x< -1850)
  const groups=west?[zilker.waves]:Object.values(config.waves),group=groups[s.waves%groups.length]
  const [x,z]=group[Math.floor(this.random()*group.length)]
  // Only where nobody sees them come from nowhere, or they wait a little.
  const places=s.pace&&this.director().covert(x,z)
  if(places&&!places.length)return
  this.breach([{x,y:0,z}],places&&(i=>places[i%places.length]))
 }
 /** The next wave comes in here, on however many sides, each at a place of its own if there are any: whoever it brought. */
 breach(sides:Pos[],room?:(i:number)=>Pos|undefined):Zombie[]{
  const s=this.state,[{x,z}]=sides
  const night=s.hours%24>=19||s.hours%24<6
  const scale=outbreaks[s.setup?.horde??'heavy']?.scale??1
  // More for more players, as far as there is room for them near where they come in.
  const usual=(night?7:4)*scale,crew=s.crew??1
  let extra=0
  if(crew>1){
   let about=0
   for(const m of this.awake)if(m.hp>0&&Math.hypot(m.x-x,m.z-z)<company.near)about++
   extra=clamp(Math.round(usual*company.breach*(crew-1)),0,Math.max(0,company.most-about-usual))
  }
  const came:Zombie[]=[]
  for(let i=0;i<usual+extra;i++){
   const at=sides[i%sides.length]
   came.push(this.spawn(room?.(i)??this.free(at.x+this.random()*8*Math.sqrt(scale),at.z+this.random()*8*Math.sqrt(scale))))
  }
  s.waves--
  s.nextWave=s.hours+config.horde.interval*(night?.5:1)*(1+this.random())*stretch(s.secondsPerHour,waveStretch)
  return came
 }
 // What gives the run its shape, for one that has it: made anew when a save or
 // another player's copy has replaced the one it went by.
 private pacing?:Pacing
 // Whoever has turned away from someone nearly dead stays turned for a while, and
 // a herd just told of can't be woken yet.
 private spared(m:Zombie){
  return spared(this.state,m)
 }
 /** The lamp and the goggles on a head. */
 private don(p:Player,c:Command){
  if(p.hp<=0){if(p.goggles==='down')p.goggles='up';return}
  const want=c.head
  if(!want||(want==='down'||want==='up')&&!p.goggles)return
  const down=p.goggles==='down',unlit=!!p.unlit
  if(p.goggles)p.goggles=want==='down'?'down':'up'
  if(want==='lit')delete p.unlit
  else if(want==='out')p.unlit=true
  if(down!==(p.goggles==='down'))this.fx('reload',p,down?'Goggles up':'Goggles down')
  else if(unlit!==!!p.unlit)this.fx('reload',p,unlit?'Lamp on':'Lamp out')
 }
 /** Where the light somebody carries is, which way it points, and how far off they are noticed without it. */
 private lampOf(p:Player){
  if(p.hp<=0||p.inside||!lampOn(p)||p.seat||p.rig&&p.rig.phase!=='spent'||p.roof===countyGarage||parkingRoom(p.roof))return
  if(!p.vehicle)return {...eye(p),yaw:p.yaw,plain:beacon.plain}
  // A motor is heard from further than its lights are seen. A quiet car's lights give it away.
  const plain=this.hushed.get(p.id),v=plain===undefined?undefined:this.state.vehicles.find(v=>v.id===p.vehicle)
  if(v&&!v.air&&!v.bag&&!v.wing)return {x:v.x,y:v.y+.8,z:v.z,yaw:v.yaw,plain:plain!}
 }
 // After dark a lit lamp is seen from far off by those it shines toward. They
 // come to where it was, so whoever puts it out and walks aside has lost them.
 private lampsSeen(players:Player[]){
  const s=this.state,{awake}=this
  if(!afterDark(s.hours))return
  const most=s.hours<(s.outage??outageHour)?beacon.lit:beacon.out,
   ease=.4+.6*(s.pace?this.director().ease:1),keen=(1+company.senses*((s.crew??1)-1))*Math.sqrt(s.pace?.lull??1)
  for(let k=0;k<players.length;k++){
   // In turn by the round, not by the tick, or half the infected would for good look at the same one first.
   const p=players[(Math.floor(s.tick/beacon.every)+k)%players.length],lamp=this.lampOf(p)
   if(!lamp)continue
   for(let i=s.tick%beacon.every;i<awake.length;i+=beacon.every){
    const m=awake[i]
    if(m.hp<=0||m.inside||m.roof||m.alert>beacon.again||m.drawn||m.act==='heed'||m.trek||special.has(m.kind)||dull(m)||this.passing(m))continue
    const dx=m.x-lamp.x,dz=m.z-lamp.z,d=Math.hypot(dx,m.y-lamp.y,dz)
    if(d<1)continue
    const reach=seenFrom(lamp.plain,most,(dx*Math.sin(lamp.yaw)-dz*Math.cos(lamp.yaw))/d,ease)*keen*mercy(s,d)
    // Not with their back to it, and the further off the longer it takes.
    if(d>=reach||(dz*Math.cos(m.yaw)-dx*Math.sin(m.yaw))/d<-.1||lot(m.id,s.tick)>.05+.5*(1-(d/reach)**2))continue
    if(this.visible(lamp,{x:m.x,y:m.y+(m.kind==='crawler'?.4:1.5),z:m.z},p.roof)){
     if(m.alert<=0&&d>lamp.plain)this.fx('saw',m,p.id)
     m.alert=beacon.alert;m.tx=lamp.x;m.tz=lamp.z
    }
    // Looking along a street is the dear part: one such look a tick, for all lamps together.
    return
   }
  }
 }
 // One of a herd going by has eyes for the back in front of it: what the player
 // does wakes it, not another of them running past.
 private passing(m:Zombie){return passing(this.state,m)}
 private director(){
  if(!this.pacing||this.pacing.kept!==this.state.pace)this.pacing=new Pacing(this)
  return this.pacing
 }
 /** Puts one of the infected somewhere else, for when nobody can see it go. */
 relocate(m:Zombie,to:Pos){
  Object.assign(m,at(to),{tx:to.x,tz:to.z,roof:'',climb:0,speed:0})
  delete m.meal;delete m.trek;delete m.way;delete m.drawn;delete m.skirt;delete m.pressed;delete m.leans
  calmDown(m)
  this.stale=true
 }
 /** The ground that parked vehicles stand on, about a place: whoever is on foot goes round them. */
 parked(at:{x:number,z:number},far:number){
  const lots=new Map<number,Vehicle[]>(),lot=(x:number,z:number)=>Math.floor(x/12)*65536+Math.floor(z/12)
  for(const v of this.state.vehicles){
   if(v.driver||v.air||v.wing||v.bag||Math.abs(v.x-at.x)>far||Math.abs(v.z-at.z)>far||Math.abs(v.y-this.ground(v.x,v.z))>2)continue
   const over=new Set([-9,9].flatMap(a=>[-9,9].map(b=>lot(v.x+a,v.z+b))).concat(lot(v.x,v.z)))
   for(const k of over)lots.set(k,[...lots.get(k)??[],v])
  }
  return (x:number,z:number)=>!!lots.get(lot(x,z))?.some(v=>hullGap(v,x,z)<.45)
 }
 /** Whether some vehicle's side is that near to a place on foot. */
 byVehicle(at:Pos,far:number){
  return this.state.vehicles.some(v=>Math.abs(v.x-at.x)<9&&Math.abs(v.z-at.z)<9&&Math.abs(v.y-at.y)<2&&hullGap(v,at.x,at.z)<far)
 }
 /** A line of news for whoever is near there. */
 tell(p:Pos,text:string){this.fx('pickup',{...at(p),id:'news'},text)}
 /** Whether its alarm would go off if something touched it. */
 alarmable(v:Vehicle){return v.hp>0&&!v.driver&&!v.alarmed&&alarmed.has(v.name)}
 // Pads within reach of a landed aircraft that have power right now.
 chargers:Charger[]=[]
 charger(v:Vehicle){
  if(!v.air?.landed)return
  return this.chargers.find(c=>Math.hypot(c.x-v.x,c.z-v.z)<service.padReach&&Math.abs(c.y-v.y)<1.5&&this.powered(c))
 }
 // A grid pad has power until the outage, or while a pickup's generator is
 // parked within cable reach of it.
 powered(c:Charger){
  if(!c.grid||this.state.hours<(this.state.outage??outageHour))return true
  return this.state.vehicles.some(v=>v.hp>0&&fitted(v,'generator')&&Math.hypot(v.x-c.x,v.z-c.z)<gear.generator.reach)
 }
 // A downed Grackle or paramotor can be field-repaired anywhere, by anybody and
 // not only by who brought it down; a damaged Grackle on a pad.
 repairJob(v:Vehicle){
  if(!v.air&&!v.wing||v.driver||this.sunk(v))return
  if(v.hp<=0)return {time:service.field,hull:service.fieldHull}
  if(v.air&&v.hp<100&&this.chargers.some(c=>Math.hypot(c.x-v.x,c.z-v.z)<service.padReach&&Math.abs(c.y-v.y)<1.5))return {time:service.repair,hull:100}
 }
 // A paramotor that came down in the water: mended there, it would be a wreck
 // again as soon as somebody got in.
 private sunk(v:Vehicle){return !!v.wing&&v.y<=.3&&this.wet(v.x,v.z)}
 private upkeep(){
  const s=this.state
  for(const v of s.vehicles){
   if(v.bag)this.tether(v,v.bag)
   if(v.wing)this.tended(v,v.wing)
   const a=v.air
   if(!a)continue
   if(a.ferry&&!v.driver&&v.hp>0)this.ferry(v,a)
   if(a.salvage!==undefined&&s.hours>=a.salvage)this.rebuild(v,a)
   const pad=this.charger(v)
   if(pad&&v.hp>0)a.battery=Math.min(1,a.battery+dt*(pad.grid?service.grid:service.pad))
   this.tended(v,a)
  }
 }
 // The work of whoever is at a grounded aircraft.
 private tended(v:Vehicle,a:Airframe|Wing){
  if(!a.mechanic)return
  const m=this.state.players[a.mechanic],job=this.repairJob(v)
  if(!m||m.hp<=0||m.vehicle||!job){delete a.mechanic;delete a.repair;return}
  // Gone off elsewhere, they have left the job, but what is done of it is done.
  if(m.inside||dist(m,v)>12){delete a.mechanic;return}
  // It pauses while the mechanic is away from the airframe or under attack.
  if(dist(m,v)>service.reach+.8||!sameLevel(m,v)||m.hurt>3.5)return
  a.repair=(a.repair??0)+dt
  if(this.state.tick%45===0)this.fx('reload',m,'Repair')
  if(a.repair>=job.time){
   v.hp=Math.max(v.hp,job.hull)
   delete a.repair;delete a.mechanic
   this.fx('pickup',m,v.wing?'Note:Paramotor flies again':'Repaired')
  }
 }
 // The flight time and charge a call from here would take, whether it can,
 // and the course it flies: cruise is the highest it goes, len its length.
 // Unless finish is set, the planning runs a few milliseconds at a time and
 // this answers undefined until it is done.
 recallPlan(v:Vehicle,pad:Pos,finish=true){
  const c=this.callCourse(v,pad,finish)
  if(!c)return
  const charge=c.time/this.flight(v).endurance*1.05
  return {...c,charge,able:(v.air?.battery??0)>=charge+recall.margin}
 }
 // Marks the city's outlines for course planning ahead of the first call,
 // in idle time.
 prepareCourses(){this.outlineGrid(recall.cell)}
 // Courses being planned or planned, kept while both ends stay put: the
 // prompt asks every frame at a pad.
 private calls=new Map<string,{work:Generator<undefined,CallCourse>,done?:CallCourse}>()
 private planned=-1
 private callCourse(v:Pos,pad:Pos,finish:boolean){
  const id=[v.x,v.y,v.z,pad.x,pad.z].map(n=>n.toFixed(1)).join()
  let c=this.calls.get(id)
  if(!c){
   if(this.calls.size>64)this.calls.clear()
   c={work:this.planCall(v,pad)}
   this.calls.set(id,c)
  }
  // One slice a tick, however many times the interface asks.
  if(!finish&&!c.done&&this.planned===this.state.tick)return
  this.planned=this.state.tick
  const until=finish?Infinity:performance.now()+recall.budget
  while(!c.done){
   const r=c.work.next()
   if(r.done)c.done=r.value
   else if(performance.now()>=until)break
  }
  return c.done
 }
 // The quickest course from where the airframe stands to the pad. Straight
 // over the roofs, or around every one taller than some height between the
 // ends' and the straight line's highest, whichever flies sooner. Yields
 // between searches.
 private *planCall(v:Pos,pad:Pos):Generator<undefined,CallCourse>{
  const a:Waypoint=[v.x,v.z],b:Waypoint=[pad.x,pad.z],r=recall.around,cell=recall.cell
  const grid=this.skyGrid(Math.min(a[0],b[0])-r,Math.min(a[1],b[1])-r,Math.max(a[0],b[0])+r,Math.max(a[1],b[1])+r,cell,recall.corridor)
  const at=(p:Waypoint)=>grid.top[clamp(Math.floor((p[1]-grid.z)/cell),0,grid.rows-1)*grid.cols+clamp(Math.floor((p[0]-grid.x)/cell),0,grid.cols-1)]
  const straight:Waypoint[]=[b],high=courseTop(grid,a,straight),low=Math.max(at(a),at(b))
  const options=[straight]
  for(let i=0;i<recall.levels;i++){
   yield
   const ceiling=low+(high-low)*i/recall.levels
   const path=ceiling<high-1?yield* searching(grid,a,b,ceiling):undefined
   if(path&&!options.some(o=>o.length===path.length&&o.every((q,j)=>q[0]===path[j][0]&&q[1]===path[j][1])))options.push(path)
  }
  // Rank the options on the grid, then fly the best one's exact profile.
  const quick=(path:Waypoint[])=>{
   const bins:[number,number][]=[]
   let p=a
   for(const q of path){
    const d=Math.hypot(q[0]-p[0],q[1]-p[1]),n=Math.max(1,Math.ceil(d/recall.step))
    for(let i=0;i<n;i++){
     const s:Waypoint=[p[0]+(q[0]-p[0])*i/n,p[1]+(q[1]-p[1])*i/n],e:Waypoint=[p[0]+(q[0]-p[0])*(i+1)/n,p[1]+(q[1]-p[1])*(i+1)/n]
     bins.push([d/n,courseTop(grid,s,[e])+recall.clearance])
    }
    p=q
   }
   return this.flyTime(v,pad,a,path,bins)
  }
  let pick=options[0],fastest=Infinity
  for(const o of options){const t=quick(o).time;if(t<fastest){fastest=t;pick=o}}
  yield
  const exact=yield* this.profiling(a[0],a[1],pick)
  return {path:pick,...this.flyTime(v,pad,a,pick,exact.at.map((s,i)=>[(exact.at[i+1]??exact.len)-s,exact.need[i]]))}
 }
 // Time over a course given as stretches [length, height to hold]: the climb
 // where it starts, the cruise with any stops to climb, the slow-down at
 // each corner and the let-down onto the pad.
 private flyTime(v:Pos,pad:Pos,a:Waypoint,path:Waypoint[],bins:[number,number][]){
  const k=flightSpec,need=bins.map(b=>b[1])
  const rise=(i:number)=>k.climb*bins[i][0]/recall.speed
  for(let i=need.length-2;i>=0;i--)need[i]=Math.max(need[i],need[i+1]-rise(i))
  let y=Math.max(v.y,this.hold(need,0)),cruise=y,len=0,time=(y-v.y)/k.climb
  for(let i=0;i<need.length;i++){
   const t=this.hold(need,i),leg=bins[i][0]/recall.speed
   if(t>y)time+=Math.max(0,(t-y)/k.climb-leg)
   y=Math.max(t,y-k.sink*leg);cruise=Math.max(cruise,y);len+=bins[i][0]
  }
  const brake=9.81*Math.tan(k.tilt)
  for(let i=0;i+1<path.length;i++){
   const corner=recall.speed*this.cornerCos(i===0?a:path[i-1],path[i],path[i+1])
   time+=(recall.speed-corner)**2/(brake*recall.speed)
  }
  time+=len/recall.speed+Math.max(0,y-pad.y)/k.sink
  return {time,cruise,len}
 }
 // How much of its speed the airframe keeps turning at q from p toward r.
 private cornerCos(p:Waypoint,q:Waypoint,r:Waypoint){
  const ux=q[0]-p[0],uz=q[1]-p[1],wx=r[0]-q[0],wz=r[1]-q[1]
  return Math.max(.3,(ux*wx+uz*wz)/(Math.hypot(ux,uz)*Math.hypot(wx,wz)||1))
 }
 // The height to hold along a course from o through each turning point, by
 // 8 m stretches starting at the distances in at: the clearance over the
 // roofs beside it, raised before a taller roof by what the climb rate
 // cannot make up on the way.
 private profiles=new Map<string,{at:number[],need:number[],len:number}>()
 courseProfile(ox:number,oz:number,path:Waypoint[]){
  const work=this.profiling(ox,oz,path)
  for(;;){
   const r=work.next()
   if(r.done)return r.value
  }
 }
 // The same, pausing after each piece of up to 400 m.
 private *profiling(ox:number,oz:number,path:Waypoint[]):Generator<undefined,{at:number[],need:number[],len:number}>{
  const id=[ox,oz,...path.flat()].map(n=>n.toFixed(1)).join()
  let out=this.profiles.get(id)
  if(out)return out
  const at:number[]=[],need:number[]=[]
  let px=ox,pz=oz,len=0
  for(const [x,z] of path){
   const d=Math.hypot(x-px,z-pz),pieces=Math.max(1,Math.ceil(d/400))
   for(let j=0;j<pieces;j++){
    const ax=px+(x-px)*j/pieces,az=pz+(z-pz)*j/pieces,bx=px+(x-px)*(j+1)/pieces,bz=pz+(z-pz)*(j+1)/pieces
    const tops=this.routeProfile(ax,az,bx,bz,recall.corridor,recall.step),start=len+d*j/pieces
    tops.forEach((h,i)=>{at.push(start+d/pieces*i/tops.length);need.push(h+recall.clearance)})
    yield
   }
   len+=d;px=x;pz=z
  }
  for(let i=need.length-2;i>=0;i--)need[i]=Math.max(need[i],need[i+1]-flightSpec.climb*(at[i+1]-at[i])/recall.speed)
  out={at,need,len}
  if(this.profiles.size>64)this.profiles.clear()
  this.profiles.set(id,out)
  return out
 }
 // Over stretch i, already rising for the next one.
 private hold(need:number[],i:number){return Math.max(need[i],need[i+1]??need[i])}
 private ferry(v:Vehicle,a:Airframe){
  const f=a.ferry!,k=flightSpec
  a.landed=false
  const path=f.path??[[f.x,f.z]],leg=Math.min(f.leg??0,path.length-1),[tx,tz]=path[leg]
  const dx=tx-v.x,dz=tz-v.z,d=Math.hypot(dx,dz)
  a.vx=a.vz=a.vy=0
  // The height to hold here: the profile's where the call recorded the
  // course's start, else the one cruise height.
  let hold=f.cruise
  if(f.ox!==undefined&&f.oz!==undefined){
   const c=this.courseProfile(f.ox,f.oz,path)
   let along=0,px=f.ox,pz=f.oz
   for(let i=0;i<leg;i++){along+=Math.hypot(path[i][0]-px,path[i][1]-pz);[px,pz]=path[i]}
   const run=Math.hypot(tx-px,tz-pz)||1
   along+=((v.x-px)*(tx-px)+(v.z-pz)*(tz-pz))/run
   let i=0
   while(i+1<c.at.length&&c.at[i+1]<=along)i++
   hold=this.hold(c.need,i)
  }
  if(f.phase==='climb'){
   a.vy=k.climb
   if(v.y>=hold)f.phase='cruise'
  }else if(f.phase==='cruise'){
   // Brake into each corner and the pad, sharper turns slower, and hold
   // position to climb if the airframe has fallen well behind the profile.
   const last=leg===path.length-1,brake=9.81*Math.tan(k.tilt)
   const corner=last?0:recall.speed*this.cornerCos(leg?path[leg-1]:[f.ox??v.x,f.oz??v.z],path[leg],path[leg+1])
   const speed=v.y<hold-3?0:Math.min(recall.speed,Math.sqrt(corner*corner+2*brake*d),v.speed+brake*dt,last?d/dt:Infinity)
   if(d>.05){
    a.vx=dx/d*speed;a.vz=dz/d*speed
    const turn=Math.atan2(Math.sin(Math.atan2(dx,-dz)-v.yaw),Math.cos(Math.atan2(dx,-dz)-v.yaw))
    v.yaw+=clamp(turn,-k.yawRate*dt,k.yawRate*dt)
   }
   a.vy=v.y<hold?k.climb:-Math.min(k.sink,(v.y-hold)/dt)
   if(!last&&d<=Math.max(.5,speed*dt))f.leg=leg+1
   else if(last&&d<.3)f.phase='descend'
  }else{
   const height=v.y-f.y
   a.vy=-(height>3?k.sink:Math.max(.45,height*.6))
   if(height+a.vy*dt<=0){
    Object.assign(v,{x:f.x,y:f.y,z:f.z,speed:0})
    Object.assign(a,{vx:0,vy:0,vz:0,ax:0,az:0,landed:true})
    delete a.ferry
    this.fx('pickup',v,'Grackle landed')
    return
   }
  }
  v.x+=a.vx*dt;v.y+=a.vy*dt;v.z+=a.vz*dt
  v.speed=Math.hypot(a.vx,a.vz)
  a.battery=Math.max(0,a.battery-dt/this.flight(v).endurance)
  if(this.state.tick%12===0)this.fx('drive',v,v.name)
 }
 // A recovery crew takes the wreck to the Roost and rebuilds it there.
 private rebuild(v:Vehicle,a:Airframe){
  const pad=this.chargers[0]
  Object.assign(v,{x:pad.x,y:pad.y,z:pad.z,yaw:config.grackle.yaw,hp:100,speed:0,driver:''})
  this.letGo(v,a)
  v.air={...airframe(a.ammo,a.reserve),base:config.grackle.yaw}
  // Fitted kits were lost with the wreck; replacements wait at their sites.
  for(const kit of kitIds)if(a.kits?.[kit])this.returnKit(kit)
  this.fx('pickup',v,'Grackle rebuilt')
 }
 /** The game hour at which a wait of so many hours by the slow clock is over. */
 after(hours:number){return this.state.hours+hours*stretch(this.state.secondsPerHour)}
 /** Another clock from here on. What is being waited for stays as far off in play. */
 setClock(seconds:number){
  const s=this.state,was=s.secondsPerHour,by=(most?:number)=>stretch(seconds,most)/stretch(was,most)
  const move=(at:number,by:number)=>at>s.hours?s.hours+(at-s.hours)*by:at
  for(const c of s.caches)c.ready=move(c.ready,by())
  for(const r of s.resupply??[])r.at=move(r.at,by())
  for(const id in s.rung)s.rung[id]=move(s.rung[id],by())
  for(const v of s.vehicles){
   if(v.air?.salvage!==undefined)v.air.salvage=move(v.air.salvage,by())
   if(v.bag?.left!==undefined)v.bag.left=s.hours-(s.hours-v.bag.left)*by()
  }
  s.nextWave=move(s.nextWave,by(waveStretch))
  s.secondsPerHour=seconds
 }
 /** Minutes of play until a game hour comes round. */
 private wait(until:number){return Math.max(1,Math.ceil((until-this.state.hours)*this.state.secondsPerHour/60-1e-6))}
 private restock(){
  const s=this.state
  if(s.tick%60===0&&s.pickups.some(a=>a.until&&a.until<=s.tick))s.pickups=s.pickups.filter(a=>!a.until||a.until>s.tick)
  if(s.tick%60||!s.resupply?.length)return
  for(const r of [...s.resupply])if(s.hours>=r.at){
   s.pickups.push({id:this.next(),x:r.x,y:r.y,z:r.z,name:r.name,inside:''})
   s.resupply.splice(s.resupply.indexOf(r),1)
  }
 }
 // Alarm runs through a crowd. An agitated body drags the ones around it
 // toward the same noise, weakening with each hand-off.
 private herd(){
  const s=this.state
  if(s.tick%15)return
  const cells=new Map<number,Zombie[]>()
  const cell=(x:number,z:number)=>Math.floor(x/14+512)*4096+Math.floor(z/14+512)
  for(const m of this.awake)if(m.hp>0&&!m.inside){
   const k=cell(m.x,m.z),list=cells.get(k)
   if(list)list.push(m);else cells.set(k,[m])
  }
  for(const m of this.awake){
   if(m.hp<=0||m.inside||m.alert<4)continue
   const cx=Math.floor(m.x/14+512),cz=Math.floor(m.z/14+512)
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const n of cells.get((cx+i)*4096+cz+j)??[]){
    if(n.alert>=m.alert-3||dist(n,m)>14||!sameLevel(n,m)||this.spared(n)||this.passing(n))continue
    n.alert=m.alert-3;n.tx=m.tx;n.tz=m.tz
   }
  }
 }
 // info marks a prompt that only tells the player something; Use does nothing.
 /** How fast somebody runs, with what they have in their hands. */
 sprint(p:Player){return (p.role==='runner'?9.1:p.role==='demolitionist'?trades.demolitionist.sprint:7.2)*feelOf(p.gear[p.slot].name).carry}
 // One heave at a creature's grip: jump or Use, as fast as it can be pressed.
 private heave(held:NonNullable<Player['held']>){
  if(this.state.tick-(held.heave??-99)<6)return
  held.heave=this.state.tick;held.grip+=species.pry
 }
 // A friend who is down within this player's reach.
 private fallenBy(p:Player){
  if(p.vehicle||p.seat||p.held||p.rig&&p.rig.phase!=='spent')return
  let best:Player|undefined
  for(const q of Object.values(this.state.players))
   if(q.down&&q!==p&&q.inside===p.inside&&sameLevel(p,q)&&dist(p,q)<rescue.reach&&(!best||dist(p,q)<dist(p,best)))best=q
  return best
 }
 // Someone often falls beside the car the others need: with something else to
 // do here as well, it is the friend if that is where this player looks.
 private interaction(p:Player):Chance|undefined{
  const friend=this.fallenBy(p),help={label:helpUp,run:()=>{}}
  if(!friend)return this.trade(p)
  const facing=dist(p,friend)<.6?p.pitch<-.5:Math.cos(Math.atan2(friend.x-p.x,p.z-friend.z)-p.yaw)>.6
  return facing||p.helping===friend.id?help:this.chance(p)??help
 }
 // What a medic or a mechanic can do here, along with the rest.
 private trade(p:Player):Chance|undefined{
  const hurt=p.role==='medic'?this.patient(p):undefined,rest=this.chance(p)
  if(hurt&&(!rest||p.helping===hurt.id||Math.cos(Math.atan2(hurt.x-p.x,p.z-hurt.z)-p.yaw)>.9))return {label:patchUp,run:()=>{}}
  const v=p.role==='mechanic'?this.mendable(p):undefined
  if(!v)return rest
  const text=(v.hp>0?'repairing ':'repairing the wreck ')+Math.floor(v.hp>0?v.hp:(v.mend??0)/trades.mechanic.wreck*100)+'%'
  return rest?{...rest,label:rest.label+' · '+text}:{label:called(v)+' · '+text,run:()=>{},info:true}
 }
 // A friend on their feet who could do with a medic.
 patient(p:Player){
  if(p.vehicle||p.seat||p.held||p.rig&&p.rig.phase!=='spent')return
  let best:Player|undefined
  for(const q of Object.values(this.state.players))
   if(q.hp>0&&q.hp<100&&q!==p&&!q.vehicle&&!q.seat&&q.inside===p.inside&&sameLevel(p,q)&&dist(p,q)<rescue.reach&&(!best||q.hp<best.hp))best=q
  return best
 }
 // The damaged vehicle a mechanic stands beside, with both hands free.
 private mendable(p:Player){
  if(p.hp<=0||p.vehicle||p.seat||p.held||p.inside||p.helping||p.rig&&p.rig.phase!=='spent')return
  let best:Vehicle|undefined,gap=1.6
  for(const v of this.state.vehicles){
   if(v.hp>=100||v.bag||v.runaway||v.slung||this.sunk(v)||Math.abs(v.speed)>.5||Math.abs(p.x-v.x)>8||Math.abs(p.z-v.z)>8||!sameLevel(p,v)||v.air&&(!v.air.landed||v.air.salvage!==undefined))continue
   const g=hullGap(v,p.x,p.z)
   if(g<gap){best=v;gap=g}
  }
  return best
 }
 private chance(p:Player):Chance|undefined{
  if(p.held)return {label:(p.held.ledge?'Pull yourself up · ':'Tear free · ')+Math.min(99,Math.floor(p.held.grip*100))+'%',run:()=>this.heave(p.held!)}
  const s=this.state
  const v=s.vehicles.find(v=>v.id===p.vehicle)
  if(v?.wing&&(!v.wing.landed||v.speed>1))return {label:v.wing.landed?'Stop to exit':'Land to exit',run:()=>{},info:true}
  if(v&&v.air&&!v.air.landed){
   const under=this.support(v.x,v.z,v.y+.3),agl=v.y-under.y
   if(agl<8)return {label:'Land to exit',run:()=>{},info:true}
   // Step out with the BASE rig high enough to open; the aircraft lets
   // itself down onto whatever is below.
   if(agl>=60&&!p.rig&&v.hp>0)return {label:'Bail out · '+Math.round(agl)+' m',run:()=>{
    const a=v.air!
    a.ferry={x:v.x,y:under.y,z:v.z,cruise:v.y,phase:'descend'}
    v.driver='';p.vehicle=''
    this.leap(p,{x:v.x,y:v.y-.2,z:v.z},v.yaw,a.vx,a.vy,a.vz)
   }}
   return
  }
  if(v&&fitted(v,'ejector')&&Math.abs(v.speed)>gear.ejector.speed)return {label:'Eject',run:()=>this.eject(p,v)}
  if(v?.bag&&aloft(v))return this.overboard(p,v)
  if(v)return {label:'Exit '+called(v),run:()=>this.exit(p,v)}
  if(parkingRoom(p.roof))return
  // A passenger gets off; anything else waits until they do.
  const seat=p.seat?s.vehicles.find(a=>a.id===p.seat):undefined
  if(seat?.bag&&aloft(seat))return this.overboard(p,seat)
  if(seat)return {label:!seat.bag&&!seat.driver?'Get out / move to drive':(cabined(seat,p)&&seat.name!=='City bus'?'Get out of ':'Get off ')+(seat.bag?called(seat):'the '+seat.name),run:()=>this.alightSeat(p,seat)}
  // An upgrade kit is carried to the aircraft and fitted there.
  const kit=s.pickups.find(a=>kitNames.has(a.name)&&a.inside===p.inside&&sameLevel(p,a)&&dist(p,a)<2.6)
  const canCollect=!p.roof||p.roof===countyGarage
  if(kit&&canCollect)return p.carry?{label:'Hands full',run:()=>{},info:true}:{label:'Take '+kit.name.toLowerCase(),run:()=>{
   p.carry=kit.name
   s.pickups.splice(s.pickups.indexOf(kit),1)
   this.fx('pickup',p,kit.name)
  }}
  const pair=this.crewCase,byCase=!!pair&&pair.inside===p.inside&&sameLevel(p,pair)&&dist(p,pair)<2.55
  if(byCase&&!p.goggles)return {label:'Take '+goggles.toLowerCase(),run:()=>{
   p.goggles='up'
   this.fx('pickup',p,'Note:'+goggles+', worn on the head')
  }}
  const pick=nearest(p,s.pickups.filter(a=>a.inside===p.inside&&a.name!==ammoCrate&&!a.until&&!kitNames.has(a.name)&&sameLevel(p,a)))
  if(pick && canCollect && dist(p,pick)<2.55)return {label:'Take '+pick.name,run:()=>{
   const i=p.gear.findIndex(w=>w.name===pick.name)
   const loot=item(pick.name)
   if(i===-1)p.gear.push(loot)
   else {
    loot.reserve+=p.gear[i].reserve
    // There are too few of these to lose the one that was loaded.
    if(!supplied(weapons[loot.name])&&weapons[loot.name].reload)loot.reserve+=p.gear[i].ammo
    if(p.role==='demolitionist'&&loot.name===bombs)loot.ammo=Math.max(p.gear[i].ammo,Math.min(trades.demolitionist.carry,p.gear[i].ammo+loot.ammo))
    p.gear[i]=loot
   }
   p.slot=i===-1?p.gear.length-1:i;p.reload=0
   s.pickups.splice(s.pickups.indexOf(pick),1)
   this.fx('pickup',p,pick.name)
  }}
  const cache=nearest(p,s.caches.filter(a=>a.inside===p.inside&&sameLevel(p,a)))
  if(cache&&canCollect&&dist(p,cache)<2.55){
   const low=p.gear.filter(g=>supplied(weapons[g.name])&&g.reserve<weapons[g.name].mag*8)
   if(low.length&&cache.ready>s.hours)return {label:'Ammo cache restocks in '+this.wait(cache.ready)+' min',run:()=>{},info:true}
   if(low.length)return {label:'Restock ammo',run:()=>{
    for(const g of low)g.reserve=weapons[g.name].mag*8
    cache.ready=this.after(restock)
    this.fx('reload',p,'Ammo')
   }}
  }
  // A roof edge within reach offers a jump; on a stair roof the stairs come first.
  const jump=()=>{
   const edge=this.baseExit(p)
   return edge&&{label:'BASE jump · '+Math.round(edge.drop)+' m',run:()=>this.leap(p,edge,p.yaw,Math.sin(p.yaw)*chute.exit,.8,-Math.cos(p.yaw)*chute.exit)}
  }
  // Down the raised aerial ladder of a parked fire truck.
  const ladder=p.roof===sky?s.vehicles.find(a=>a.ladder&&a.hp>0&&Math.hypot(a.ladder.x-p.x,a.ladder.z-p.z)<gear.ladder.top&&Math.abs(a.ladder.y-p.y)<1.5):undefined
  if(ladder)return {label:'Climb down the ladder',run:()=>{
   Object.assign(p,this.dismount(ladder),{roof:'',inside:'',vy:0})
   delete p.jumpFloor
   this.fx('exit',p,'Ladder')
  }}
  const open=p.roof===sky?jump():undefined
  if(open)return open
  if(p.rig?.phase==='spent'&&p.rig.pack===undefined&&!p.inside)return {label:'Repack canopy',run:()=>{p.rig!.pack=0;this.fx('reload',p,'Repack')}}
  // A fire alarm pull station or a bell rope, by the building.
  const site=p.inside?undefined:this.lureSites.find(a=>dist(p,a.at)<3&&Math.abs(p.y-a.at.y)<2)
  if(site){
   const what=site.kind==='alarm'?'Fire alarm':'Bells'
   if(s.lures?.some(l=>l.id===site.id))return {label:site.kind==='alarm'?'Fire alarm sounding':'Bells ringing',run:()=>{},info:true}
   const ready=s.rung?.[site.id]??0
   if(ready>s.hours)return {label:what+' ready again in '+this.wait(ready)+' min',run:()=>{},info:true}
   return {label:site.kind==='alarm'?'Pull the fire alarm':'Ring the bells',run:()=>{
    this.sound(site.id,site.kind,site.at,site.source)
    ;(s.rung??={})[site.id]=this.after(lures[site.kind].rearm)
   }}
  }
  // At a charging pad, call the aircraft in or send for a rebuilt one.
  const pad=p.inside?undefined:this.chargers.find(c=>Math.hypot(c.x-p.x,c.z-p.z)<service.padReach&&Math.abs(c.y-p.y)<1.5)
  const bird=pad&&s.vehicles.find(a=>a.air&&!a.driver&&Math.hypot(a.x-pad.x,a.z-pad.z)>=service.padReach)
  const call=bird?.air
  if(pad&&bird&&call){
   if(call.salvage!==undefined)return {label:'Grackle rebuild ready in '+this.wait(call.salvage)+' min',run:()=>{},info:true}
   if(bird.hp<=0)return {label:'Request Grackle recovery',run:()=>{
    call.salvage=this.after(recall.rebuild)
    delete call.mechanic;delete call.repair
    this.fx('pickup',p,'Recovery requested')
   }}
   if(call.ferry)return {label:'Grackle inbound',run:()=>{},info:true}
   // While the course is still being planned, offer the call over the
   // straight distance; Use finishes the planning.
   const plan=this.recallPlan(bird,pad,false)
   const km=((plan?.len??Math.hypot(bird.x-pad.x,bird.z-pad.z))/1000).toFixed(1)
   if(plan&&!plan.able)return {label:'Grackle battery too low to fly '+km+' km here',run:()=>{},info:true}
   return {label:'Call Grackle · '+km+' km',run:()=>{
    const plan=this.recallPlan(bird,pad)!
    if(!plan.able)return
    call.ferry={x:pad.x,y:pad.y,z:pad.z,cruise:plan.cruise,phase:'climb',ox:bird.x,oz:bird.z,path:plan.path,leg:0}
    delete call.mechanic;delete call.repair
    this.fx('pickup',p,'Grackle called')
   }}
  }
  const room=this.rooms.get(p.inside||p.roof)
  if(room&&p.inside){
   if(Math.abs(p.x-room.x)<3){
    if(p.z>room.z+room.d/2-3)return {label:'Exit to street',run:()=>{
     Object.assign(p,room.door,{inside:'',vy:0})
     if(room.id===civicBlock)p.yaw=Math.PI/2+.306
     this.fx('exit',p,room.name)
    }}
    if(p.z<room.z-room.d/2+3)return {label:'Access roof',run:()=>{
     Object.assign(p,{x:room.roofX,y:room.roofY,z:room.roofZ,inside:'',roof:room.id,vy:0})
     // The Roost's stair opens towards its pad.
     if(room.id===roost.id)Object.assign(p,{yaw:stairWay,pitch:0})
     this.fx('enter',p,'Roof')
    }}
   }
   return byCase?{label:'You have a pair',run:()=>{},info:true}:undefined
  }
  // Service an aircraft on foot: install a carried pack, repair on a pad,
  // or field-repair a downed airframe. A second press boards instead.
  // An aircraft on a roof is served and boarded there too.
  const work=this.kitInteraction(p)
  if(work)return work
  const wing=s.vehicles.find(a=>a.wing&&a.hp<=0&&this.repairJob(a)&&sameLevel(p,a)&&dist(p,a)<service.reach+.8)
  if(wing?.wing&&wing.wing.mechanic!==p.id&&p.role!=='mechanic')return {label:'Field-repair '+wing.name,run:()=>{wing.wing!.mechanic=p.id}}
  const craft=s.vehicles.find(a=>a.air&&!a.driver&&sameLevel(p,a)&&dist(p,a)<service.reach+.8)
  if(craft?.air){
   const air=craft.air
   if(p.carry===batteryPack&&air.battery<.99)return {label:'Install battery pack',run:()=>{
    air.battery=1;air.reserve+=config.grackle.refill;delete p.carry
    this.restockPayloads(air)
    this.fx('pickup',p,batteryPack)
   }}
   const job=this.repairJob(craft)
   if(job&&air.mechanic!==p.id&&p.role!=='mechanic')return {label:(craft.hp>0?'Repair ':'Field-repair ')+craft.name,run:()=>{air.mechanic=p.id}}
  }
  // A crate on the ground can be broken open on foot for its spare pack.
  const crate=s.pickups.find(a=>a.name===ammoCrate&&!a.inside&&sameLevel(p,a)&&dist(p,a)<2.6)
  if(crate&&!p.carry)return {label:'Take battery pack and belts',run:()=>{
   p.carry=batteryPack
   // Every drop carries a packed BASE rig.
   if(p.rig?.phase==='spent')delete p.rig
   s.pickups.splice(s.pickups.indexOf(crate),1)
   ;(s.resupply??=[]).push({...at(crate),name:crate.name,at:this.after(config.grackle.respawnHours)})
   this.fx('pickup',p,ammoCrate)
  }}
  // Long bodies are boarded from anywhere along their sides and ends.
  let car:Vehicle|undefined,gap=Infinity
  for(const a of s.vehicles){
   if(a.hp<=0||a.driver||a.runaway||!sameLevel(p,a)||Math.abs(p.x-a.x)>8||Math.abs(p.z-a.z)>8)continue
   const g=hullGap(a,p.x,p.z)
   if(g<gap&&(g<1.6||dist(p,a)<4)){car=a;gap=g}
  }
  // A passenger seat in a vehicle someone else is driving, if that is nearer.
  let bench:Vehicle|undefined,reach=Infinity
  for(const a of s.vehicles){
   if(!a.driver||seats(a)<=(a.riders?.length??0)||!sameLevel(p,a)||Math.abs(p.x-a.x)>8||Math.abs(p.z-a.z)>8)continue
   const g=hullGap(a,p.x,p.z)
   if(g<reach&&g<(fitted(a,'fortress')?gear.fortress.grab:1.6)){bench=a;reach=g}
  }
  if(bench&&reach<gap)car=undefined
  const tend=car?.bag&&this.groundCrew(p,car,car.bag)
  if(tend)return tend
  if(car)return {label:(car.air||car.wing||car.bag?'Fly ':'Drive ')+called(car),run:()=>{
   car.driver=p.id;p.vehicle=car.id;p.vy=0;p.reload=0;p.roof=''
   delete p.jumpFloor
   if(car.air){car.air.base=car.yaw;delete car.air.mechanic}
   delete car.ladder
   Object.assign(p,at(car),{yaw:car.yaw,pitch:0})
   this.fx('enter',p,car.name)
  }}
  if(bench)return {label:'Ride in '+(bench.bag?called(bench):'the '+bench.name),run:()=>{
   const berth=bench.bag?undefined:vacancy(bench,p,s.players)
   if(berth===undefined)delete p.berth
   else{p.berth=berth;p.yaw=bench.yaw;p.pitch=0}
   ;(bench.riders??=[]).push(p.id);p.seat=bench.id;p.vy=0;p.roof='';p.reload=0
   delete p.jumpFloor
   this.perch(p,bench)
   this.fx('enter',p,bench.name)
  }}
  // A closed court has no gate of its own: the way out is through the building.
  if(p.roof===sky&&inCourt(p.x,p.z))return {label:'Leave through the building',run:()=>{
   Object.assign(p,this.free(p.x,p.z,.6),{roof:'',inside:'',vy:0})
   delete p.jumpFloor
   this.fx('exit',p,'Court')
  }}
  // A stair roof: the way back down, then any edge to jump from.
  if(room&&p.roof){
   if(room.id!==countyGarage&&Math.hypot(p.x-room.roofX,p.z-room.roofZ)<3.5)return {label:'Return to lobby',run:()=>{
    Object.assign(p,at(room),{z:room.z-room.d/2+1.3,y:lobbyY(room,room.z-room.d/2+1.3),inside:room.id,roof:'',yaw:Math.PI,vy:0})
    this.fx('enter',p,'Lobby')
   }}
   return jump()
  }
  const entry=this.access.find(a=>a.id!==countyGarage&&sameLevel(p,a.door)&&dist(p,a.door)<3.6)
  if(entry)return {label:'Enter '+entry.name,run:()=>{
   Object.assign(p,at(entry),{z:entry.z+entry.d/2-1.3,yaw:0,pitch:0,inside:entry.id,vy:0})
   this.fx('enter',p,entry.name)
  }}
  // Nothing else to hand: lob the mariachi speaker where the sight rests.
  if(p.carry===mariachi&&!p.inside)return {label:'Throw the mariachi speaker',run:()=>this.toss(p)}
  // The remote for a sedan's alarm: nothing nearer to use, the car in range.
  if(p.inside)return
  let fob:Vehicle|undefined,far=gear.fob.range
  for(const a of s.vehicles)if(a.hp>0&&!a.driver&&fitted(a,'fob')){const d=dist(p,a);if(d>gear.fob.near&&d<far){far=d;fob=a}}
  if(fob){
   const car=fob,id='car:'+car.id
   if(s.lures?.some(l=>l.id===id))return {label:'Car alarm sounding · '+Math.round(far)+' m',run:()=>{},info:true}
   return {label:'Set off the car alarm · '+Math.round(far)+' m',run:()=>this.sound(id,'car',car,{...at(car),y:car.y+1})}
  }
 }
 prompt(id:string){const p=this.state.players[id];return p?.hp>0?this.interaction(p)?.label??'':''}
 // Whether pressing Use would do anything for this player right now.
 actionable(id:string){const p=this.state.players[id];const a=p?.hp>0?this.interaction(p):undefined;return !!a&&!a.info}
 // The roof somebody stands on who comes down on t at x,z, or none for the open
 // ground. The Roost has a stair, so whoever lands there can walk down again. The
 // floor of a closed court counts as a roof even where it is the ground itself.
 private roofOf(t:{y:number,id:string},x:number,z:number){
  if(t.id&&t.y>this.ground(x,z)+.3)return t.id===roost.id?t.id:sky
  return inCourt(x,z)?sky:''
 }
 // Step off the skids onto whatever carries them: a roof, a deck or the street.
 private alight(v:Pos & {yaw:number}){
  const here=this.support(v.x,v.z,v.y+.6)
  for(const turn of [Math.PI/2,-Math.PI/2,Math.PI,0,.62,-.62,Math.PI+.62,Math.PI-.62]){
   for(const d of [1.25,1.7]){
    const a=offset(v,v.yaw+turn,0,-d)
    if(!within(a.x,a.z,this.boundary)||this.wet(a.x,a.z))continue
    const t=this.support(a.x,a.z,v.y+.6)
    if(t.inside||Math.abs(t.y-v.y)>.6)continue
    if(!t.id&&!inCourt(a.x,a.z)&&this.blocked(a.x,a.z,.35))continue
    return {...a,y:t.y,roof:this.roofOf(t,a.x,a.z)}
   }
  }
  return {...at(v),y:here.inside?v.y:here.y,roof:here.inside?'':this.roofOf(here,v.x,v.z)}
 }
 private dismount(v:Vehicle,right=false){
  const spec=vehicles[v.name]
  // Try both sides first, then the corners and ends. Searching the whole
  // map for dry terrain can move a boater to the far shore or onto a bridge.
  for(const turn of [0,Math.PI,.62,-.62,Math.PI+.62,Math.PI-.62,Math.PI/2,-Math.PI/2]){
   const a=offset(v,v.yaw+turn+(right?Math.PI:0),0,-spec.r-1.1)
   if(hullGap(v,a.x,a.z)<walker+.1||this.blocked(a.x,a.z,.4)||this.sweep(v,a.x-v.x,a.z-v.z,.35))continue
   if(!spec.water&&this.wet(a.x,a.z))continue
   a.y=spec.water&&this.water(a.x,a.z)?swimY:this.ground(a.x,a.z,v.y)
   if(!sameLevel(v,a)||this.river&&riverBarrier(a.x,a.z,a.y,.35)||this.first&&firstBarrier(a.x,a.z,a.y,.35)||this.creeks&&shoalBarrier(a.x,a.z,a.y,.35)||this.freeway&&freewayStops(v,a.x,a.z,.35))continue
   if(this.state.vehicles.some(o=>o!==v&&sameLevel(a,o)&&hullGap(o,a.x,a.z)<walker+.1))continue
   return a
  }
  // An enclosed wreck still has to release its occupant on the same surface.
  return {...at(v),y:spec.water?swimY:v.y}
 }
 private exit(p:Player,v:Vehicle){
  if(v.air||v.wing||v.bag){
   if(v.wing)Object.assign(v.wing,packedWing(),{fuel:v.wing.fuel})
   Object.assign(p,this.alight(v),{vehicle:'',speed:0,vy:0})
   delete p.jumpFloor
   v.driver='';v.speed=0
   this.fx('exit',p,v.name)
   return
  }
  Object.assign(p,this.dismount(v),{vehicle:'',speed:0,vy:0})
  delete p.jumpFloor
  v.driver='';v.speed=0
  this.fx('exit',p,v.name)
 }
 // The dead keep no seat that somebody still alive could take. Alone, a run
 // ends where it ended.
 private unseat(players:Player[]){
  if(!players.some(p=>p.hp>0))return
  for(const p of players){
   if(p.hp<=0&&(p.vehicle||p.seat))this.evict(p)
  }
 }
 // Out of whatever they are in, and onto the ground.
 private evict(p:Player){
  const v=this.state.vehicles.find(a=>a.id===(p.vehicle||p.seat))
  if(v?.riders)v.riders=v.riders.filter(id=>id!==p.id)
  if(v?.driver===p.id){
   v.driver=''
   if(!v.bag)v.speed=0
   // An aircraft lets itself down, as it does after a bail-out.
   if(v.air&&!v.air.landed&&v.hp>0)v.air.ferry={x:v.x,y:this.support(v.x,v.z,v.y).y,z:v.z,cruise:v.y,phase:'descend'}
   if(v.wing){
    Object.assign(v.wing,packedWing(),{fuel:v.wing.fuel})
    v.y=this.support(v.x,v.z,v.y).y
   }
  }
  if(v)Object.assign(p,v.air||v.wing||v.bag?this.alight(v):this.dismount(v),{speed:0,vy:0})
  p.vehicle='';delete p.seat;delete p.berth;delete p.jumpFloor
 }
 // In a shared run whoever falls goes down first, for a friend to help up.
 // With nobody left standing it is over for them all. Alone, falling is the end.
 private fallen(players:Player[]){
  const up=players.some(p=>p.hp>0)
  for(const p of players){
   if(p.hp>0){delete p.down;delete p.help;continue}
   if(p.down===undefined){
    if(players.length<2)continue
    p.down=rescue.time
    const flying=p.rig&&['freefall','deploy','canopy'].includes(p.rig.phase)
    if(flying)Object.assign(p,this.alight(p),{vy:0})
    if(flying)Object.assign(p.rig!,{phase:'down',t:1.2})
    delete p.flung;delete p.strike;delete p.helping
    Object.assign(p,{reload:0,aim:false,speed:0,idle:0,fish:0})
   }
   if(!up)p.down=0
   if(!p.down){delete p.help;continue}
   // The time stands still while a friend is at it.
   const by=players.filter(q=>q.hp>0&&q.helping===p.id)
   if(by.length){
    const medic=by.some(q=>q.role==='medic')
    p.help=(p.help??0)+dt*(medic?trades.medic.speed:1)
    if(p.help<rescue.hold)continue
    p.hp=medic?trades.medic.hp:rescue.hp;p.hurt=4
    delete p.down;delete p.help
   }else{
    p.down=decay(p.down)
    if(p.help&&!(p.help=Math.max(0,p.help-2*dt)))delete p.help
   }
  }
 }
 // What a class does for others, or in time: only where the run is kept.
 private ply(players:Player[]){
  const {tick}=this.state,{medic,mechanic,demolitionist}=trades
  for(const p of players){
   if(p.hp<=0)continue
   if(p.role==='medic'&&p.helping&&tick%medic.others===0){
    const q=this.state.players[p.helping]
    if(q?.hp>0)q.hp=Math.min(100,q.hp+1)
   }else if(p.role==='mechanic'&&!p.cooldown&&!p.reload&&p.hurt<=3.5){
    const v=this.mendable(p)
    if(!v)continue
    if(tick%45===0)this.fx('reload',p,'Repair')
    if(v.hp>0){
     if(tick%mechanic.own===0&&this.mendTo(v,v.hp+1)===100)this.fx('pickup',p,'Note:'+called(v)+' repaired')
    }else if((v.mend=(v.mend??0)+dt)>=mechanic.wreck){
     this.mendTo(v,mechanic.hull)
     delete v.mend
     this.fx('pickup',p,'Note:'+called(v)+' runs again')
    }
   }else if(p.role==='demolitionist'&&tick%(demolitionist.every*60)===0){
    const some=p.gear.find(g=>g.name===bombs)
    if(!some)p.gear.push({name:bombs,ammo:1,reserve:0})
    else if(some.ammo<demolitionist.carry)some.ammo++
   }
  }
 }
 // The city gets used to how many there are of them, a little at a time.
 private muster(players:Player[]){
  const s=this.state,was=s.crew??1,now=players.reduce((n,p)=>n+(p.hp>0||p.down?1:0),0)
  const crew=was+clamp(Math.max(1,now)-was,-dt/company.settle,dt/company.settle)
  if(crew>1)s.crew=crew
  else delete s.crew
 }
 // name and from: the weapon, and where the blow came from, for its force.
 private damage(m:Zombie,p:Player,d:number,part='torso',name='',from:{x:number,z:number}=p,force=1,spot?:Pos){
  if(m.hp<=0)return
  // A blast or a long shot can reach a sleeper; it wakes at once.
  if(!m.alert&&!m.hit)this.stale=true
  const mind=mindOf(m)
  if(mind?.struck)d=mind.struck(this.arena,m,{damage:d,part,by:p})
  m.hp=Math.max(0,m.hp-d)
  m.hit=.22;m.reaction=part
  // One that had let go of somebody nearly dead (src/pace.ts) turns back on
  // whoever hurts it, and it alone: the noise turns none of them.
  if(m.hp&&this.spared(m)){m.alert=Math.max(m.alert,14);m.tx=p.x;m.tz=p.z;if(!this.passing(m))delete m.trek}
  this.events.push({type:'hit',id:m.id,...at(m),name:part,by:p.id,...m.hp?{}:{kill:true},...spot?{spot:[spot.x,spot.y,spot.z]}:{}})
  if(!m.hp&&m.beast)mind?.died?.(this.arena,m,{damage:d,part,by:p})
  if(!m.hp){m.dead=dt;if(!special.has(m.kind)&&!m.mother)m.fell??=fling(m,part,name,from,force,d);p.kills++;this.fx('death',m,m.kind);delete this.state.sightings?.[m.id]}
  else{
   // A bang rocks whoever lives through it in full, however little of it reached them.
   const jolt=feelOf(name).stagger
   if(name)this.rock(m,d,part,name,from,part==='blast'?1:force)
   if(!special.has(m.kind)&&!m.mother)m.reel=reelOf(m,part,part==='blast'?Math.max(.5,jolt):part==='snap'?0:name?jolt*force:.5,from)
  }
 }
 // Some of the dead have rounds on them (src/scavenge.ts), which lie where they come to rest.
 private spill(m:Zombie){
  const s=this.state
  if(this.puppet||m.roof||!carries(m))return
  const lying=s.pickups.filter(a=>a.until)
  if(lying.length>=finds.cap)s.pickups.splice(s.pickups.indexOf(lying[0]),1)
  // Beside the body, not under it: it lies along the way it was thrown, or
  // faced. Only where somebody could walk to from there.
  const f=m.fell,along=f&&Math.hypot(f.x,f.z)>.6?Math.atan2(f.x,-f.z):m.yaw,side=(m.phase>3.14?1:-1)*finds.aside/3
  const beside=(k:number)=>{
   const q={...m}
   for(let i=0;i<3;i++)q.y=this.move(q,Math.cos(along)*k,Math.sin(along)*k)
   return q
  }
  let q=beside(side)
  if(dist(q,m)<.6){const other=beside(-side);if(dist(other,m)>dist(q,m))q=other}
  s.pickups.push({id:'r'+m.id,x:cm(q.x),y:cm(q.y),z:cm(q.z),name:box,inside:m.inside,until:s.tick+finds.life})
 }
 // Walking over loose rounds picks them up, if there is a gun they are for.
 // A copy of a run sees a box again until its owner hears: once is enough.
 private pocketed=new Set<string>()
 private scoop(p:Player){
  const s=this.state
  for(const a of s.pickups){
   if(!a.until||a.inside!==p.inside||Math.abs(a.x-p.x)>finds.reach||Math.abs(a.z-p.z)>finds.reach||!sameLevel(p,a)||this.puppet&&this.pocketed.has(a.id))continue
   const got=pocket(p)
   if(!got)return
   if(this.puppet)this.pocketed.add(a.id)
   s.pickups.splice(s.pickups.indexOf(a),1)
   this.fx('pickup',p,'Rounds:'+got)
   return
  }
 }
 // Both hands into whoever is at arm's length (src/shove.ts).
 private shoveOff(p:Player){
  const from=eye(p),moved=shovedBy(p,this.awake).filter(m=>p.inside||this.visible(from,{...at(m),y:m.y+1},p.roof))
  spend(p)
  this.fx('shove',p,!moved.length?'miss':moved.every(m=>footingOf(m)<.4)?'heavy':'body')
  for(const m of moved){
   const k=footingOf(m),x=m.x-p.x,z=m.z-p.z,r=Math.hypot(x,z)||1
   if(!this.spared(m)){
    if(!m.alert)this.stale=true
    m.alert=Math.max(m.alert,14);m.tx=p.x;m.tz=p.z;delete m.meal
   }
   if(!k)continue
   m.stun=Math.max(m.stun??0,push.stun*k);m.hit=.22;m.reaction='shove'
   if(!m.mother)m.reel=reelOf(m,'shove',push.stun*k,p)
   m.shove={x:x/r*push.drive*k,z:z/r*push.drive*k}
  }
 }
 // A body that lives through a hit is knocked off balance and driven back by
 // the weapon's weight, more by a head or a leg hit. Enough damage to the
 // legs leaves a walker crawling.
 private rock(m:Zombie,d:number,part:string,name:string,from:{x:number,z:number},force:number){
  const w=feelOf(name),k=footingOf(m)*force
  if(w.stagger*k)m.stun=Math.max(m.stun??0,w.stagger*k*(part==='leg'?1.35:part==='head'?1.25:1))
  if(w.push*k&&!m.wall&&!m.climb){
   const x=m.x-from.x,z=m.z-from.z,r=Math.hypot(x,z)||1
   m.shove={x:x/r*w.push*k,z:z/r*w.push*k}
  }
  if(part==='leg'&&(m.kind==='shambler'||m.kind==='runner')){
   m.legs=(m.legs??0)+d
   if(m.legs>=legless){m.kind='crawler';m.topple=toppling;m.stun=Math.max(m.stun??0,toppling+.2);m.attack=0;delete m.blow;delete m.pile;delete m.rank;calmDown(m)}
  }
  // A Heavy goes down on one knee, once, under enough of it at a time.
  if(m.kind==='heavy'){
   if(d>=120)m.stun=Math.max(m.stun??0,.45)
   m.sway=(m.sway??0)+d
   if(m.sway>=horde.knee.damage&&!m.knelt){m.knelt=true;m.act='knee';m.left=horde.knee.time;m.stun=horde.knee.time;m.attack=0;delete m.blow}
  }
 }
 // A dead body goes on the way it was thrown, over whatever ground is there,
 // until a wall or a car stops it; one killed up on a pile comes down.
 private tumble(m:Zombie,was:number){
  if(m.dead>settled||special.has(m.kind)||m.mother)return
  const v=m.fell?carry(m.fell,m.dead)*dt:0
  if(v||m.climb){
   const floor=this.move(m,v?m.fell!.x*v:0,v?m.fell!.z*v:0)
   if(m.climb&&m.y>floor+.02)m.y=Math.max(floor,m.y-9.81*m.dead*dt)
   else{m.y=floor;m.climb=0}
  }
  // What it had on it lies beside it once it lies still.
  if(m.fell&&was<lands(m.fell)&&m.dead>=lands(m.fell))this.spill(m)
 }
 // One tick of being driven back: most of the way in the first tenth of a second.
 private slide(m:Zombie){
  const v=m.shove!,k=.2
  m.y=this.move(m,v.x*k,v.z*k)
  v.x*=1-k;v.z*=1-k
  if(Math.hypot(v.x,v.z)<.015)delete m.shove
 }
 // inside and roof: where it goes off, which need not be where the thrower is by then.
 private blast(p:Player,a:Pos,name:string,inside=p.inside,roof=p.roof){
  this.fx('blast',{...at(a),id:p.id},name)
  const w=arms(name),r=(w?.radius??9)*(w&&p.role==='demolitionist'?trades.demolitionist.blast:1),hurt=w?.damage??300
  for(const m of this.state.zombies){
   const d=Math.hypot(m.y-a.y,dist(m,a))
   if(d<r && m.inside===inside&&
    (!(parkingRoom(roof)||parkingRoom(m.roof))||this.visible(a,{...at(m),y:m.y+1})))this.damage(m,p,hurt*(1-d/(r+1))*(m.kind==='brood'?species.brood.blast:1),'blast',name,a,1-d/r)
  }
  if(!inside)for(const pipe of [...this.state.gas])if(Math.hypot(a.y-pipe.y,dist(a,pipe))<r-1&&this.state.gas.includes(pipe)){
   this.state.gas.splice(this.state.gas.indexOf(pipe),1)
   this.blast(p,pipe,'Gas line','','')
  }
  if(!inside)for(const v of this.state.vehicles){
   const d=Math.hypot(v.y-a.y,dist(v,a))
   if(v.bag&&name===bomb){this.shoveBag(v,v.bag,d);continue}
   if(v.hp>0&&d<r-1)this.wreck(v,p,190*r/9*(1-d/r),'blast',{at:a,by:'blast'})
  }
  if(!inside&&this.state.fuel?.length)this.kindleFuel(a,r)
  if(!inside)for(const s of [...this.state.speakers??[]])if(Math.hypot(s.x-a.x,s.z-a.z,s.y-a.y)<r)this.smash(s)
  if(!inside)for(const b of this.propsNear(a.x,a.z,r)){
   const d=Math.hypot(b.y+b.h/2-a.y,dist(b,a))
   if(d<r)this.wearProp(b,hurt*1.3*(1-d/(r+1)))
  }
  if(w?.direct)this.shock(a,w.radius,inside,roof)
 }
 // Of all the blasts only a rocket's hurts whoever fired it and their friends,
 // unless there is a wall between. What a demolitionist adds to it spares them.
 private shock(a:Pos,r:number,inside:string,roof:string){
  if(this.puppet)return
  for(const q of Object.values(this.state.players)){
   const d=Math.hypot(dist(q,a),Math.max(0,q.y-a.y,a.y-q.y-1.7))
   if(q.hp<=0||q.inside!==inside||d>=r)continue
   // Felt out from them to it: at its end it may stand in the face of a wall.
   const from={...at(q),y:q.y+1},x=a.x-from.x,y=a.y+.5-from.y,z=a.z-from.z,far=Math.hypot(x,y,z)
   if(inside||this.gap(from,{x:x/far,y:y/far,z:z/far},far-.15,q.roof||roof)>=far-.15)this.injure(q,burst*(1-d/r),'Blast')
  }
 }
 // cause: how much of it this vehicle feels (src/toughness.ts). blow: where it
 // struck and what did, for the way the body bends (src/dents.ts).
 private wreck(v:Vehicle,p:Player,amount:number,cause:Cause='other',blow?:Blow){
  if(v.hp<=0)return
  if(v.bag){this.tear(v,v.bag,amount);return}
  amount*=share(v.name,cause)
  // A parked car's alarm goes off the first time it is struck.
  if(!v.driver&&!v.alarmed&&alarmed.has(v.name)){
   v.alarmed=true
   this.sound('car:'+v.id,'car',v,{...at(v),y:v.y+1})
  }
  if(fitted(v,'armor'))amount*=gear.armor.damage
  if([v.driver,...v.riders??[]].some(id=>this.state.players[id]?.role==='mechanic'))amount*=trades.mechanic.damage
  // A friend's page waits for the owner's word: two tellings would bend it twice.
  if(blow&&!this.puppet&&!v.air&&!v.wing&&hulls[v.name])press(v,blow,Math.min(amount,v.hp),hulls[v.name])
  // Run-flats keep a crashed car going: a crash never takes the last of it.
  if((cause==='crash'||cause==='ram')&&fitted(v,'runflat')){v.hp=Math.max(Math.min(v.hp,gear.runflat.floor),v.hp-amount*gear.runflat.crash);return}
  v.hp=Math.max(0,v.hp-amount)
  if(!v.hp){
   // Burnt out, it has nothing left to sound its alarm or flash its lights with.
   this.state.lures=this.state.lures?.filter(l=>l.id!=='car:'+v.id)
   if(v.air?.sling)this.letGo(v,v.air)
   if(v.slung){
    const carrier=this.state.vehicles.find(a=>a.id===v.slung)
    if(carrier?.air?.sling?.id===v.id)delete carrier.air.sling
    delete v.slung;v.fall=0
   }
   for(const id of v.riders??[]){const q=this.state.players[id];if(q?.seat===v.id){q.hp=Math.max(0,q.hp-20);this.alightSeat(q,v)}}
   if(!v.air)this.stripKits(v)
   if(v.wing){
    const t=this.support(v.x,v.z,v.y+.3)
    if(!t.inside)v.y=t.y
    // Down and folded up, or whoever mends it would sit in a wing still in the air.
    Object.assign(v.wing,{landed:true,inflation:0,throttle:0,bank:0,brake:0,vy:0,strike:0,out:0,gun:false})
    v.speed=0
   }
   if(v.air&&!v.air.landed){
    // The ballistic parachute lowers airframe and pilot to the surface below.
    const t=this.support(v.x,v.z,v.y+.3)
    v.y=t.inside?v.y:t.y
    Object.assign(v.air,{vx:0,vy:0,vz:0,ax:0,az:0,landed:true})
    if(v.driver)this.fx('exit',v,'Parachute')
   }
   if(v.driver){const q=this.state.players[v.driver];q.hp=Math.max(0,q.hp-32);this.exit(q,v)}
   if(!v.wing)this.blast(p,v,v.name)
  }
 }
 // Put right to this much health, its dents beaten out as far.
 private mendTo(v:Vehicle,hp:number){
  const was=v.hp
  v.hp=Math.min(100,hp)
  beaten(v,was,v.hp)
  return v.hp
 }
 // The middle of the end that leads would go into a wall with this step. One
 // that has been swung into it already is let go, so nobody is stuck.
 private nosed(v:Vehicle,dx:number,dz:number){
  const [,front,rear]=hulls[v.name],end=(v.speed>0?front:rear)-nosing
  if(end<=vehicles[v.name].r)return false
  const tip={...offset(v,v.yaw,Math.sign(v.speed)*end),y:v.y}
  return !this.blocked(tip.x,tip.z,nosing)&&(this.blocked(tip.x+dx,tip.z+dz,nosing)||this.sweep(tip,dx,dz,nosing))
 }
 // How squarely a vehicle stopped by a wall was going at it: the sine of the
 // least turn that would have taken it clear, and which side the wall is on.
 private graze(v:Vehicle,r:number){
  // Tried a car's length on, not one step: a hair short of a wall, a slight turn
  // always leaves room for one more step. As its nose has met it, far enough
  // that its middle would at sixty degrees.
  const [,front,rear]=hulls[v.name],far=Math.sign(v.speed)*(2*Math.max(0,(v.speed>0?front:rear)-r)+Math.max(1.5,Math.abs(v.speed)*dt*4))
  const clear=(q:number)=>{
   const b=offset(v,v.yaw+q,far)
   return !(this.blocked(b.x,b.z,r)||this.wet(b.x,b.z)!==this.wet(v.x,v.z)||this.sweep(v,b.x-v.x,b.z-v.z,r)||this.freeway&&freewayStops(v,b.x,b.z,Math.min(r,1.7)))
  }
  for(const deg of [10,20,30,45,60]){
   const q=deg*Math.PI/180,right=clear(q),left=clear(-q)
   // Clear to the right: the wall is on the left. Backing up it is the other way about.
   if(right||left)return {square:Math.sin(q),side:right===left?0:(right?-1:1)*Math.sign(v.speed)}
  }
  return {square:1,side:0}
 }
 // The big one nearest a vehicle: whose blow it was, when only the blow is known.
 private bigOneBy(v:Vehicle){
  let best=9,one:Zombie|undefined
  for(const m of this.awake)if(m.hp>0&&special.has(m.kind)&&Math.abs(m.x-v.x)<best&&Math.abs(m.z-v.z)<best){const d=dist(m,v);if(d<best){best=d;one=m}}
  return one
 }
 private drive(p:Player,v:Vehicle,c:Command){
  const k=this.spec(v),bump=fitted(v,'bumper'),plow=fitted(v,'plow')
  const gas=clamp(c.forward??0),turn=clamp(c.right??0)
  const resistance=v.speed*(Math.abs(v.speed)*k.accel/(k.speed*k.speed)+(gas===0?.42:0))
  v.speed+=dt*(gas*k.accel-resistance)
  if(c.brake)v.speed*=.9
  v.speed=clamp(v.speed,-k.speed*.4,k.speed)
  v.yaw+=turn*dt*clamp(v.speed/3)*(2.45-1.38*Math.abs(v.speed/k.speed))
  const a=offset(v,v.yaw,v.speed*dt),speed=Math.abs(v.speed)
  const [,front,rear]=hulls[v.name],end=(v.speed>0?front:-rear)*.92,tip=offset(v,v.yaw,end),next=offset(a,v.yaw,end)
  let obstacle=this.state.vehicles.find(o=>o.id!==v.id&&sameLevel(o,v)&&(dist(o,a)<k.r+vehicles[o.name].r &&dist(o,a)<dist(o,v)||
   // Its nose meets the other's side before their middles are that near.
   !aloft(o)&&Math.abs(o.x-v.x)<15&&Math.abs(o.z-v.z)<15&&hullGap(o,next.x,next.z)<nosing&&hullGap(o,next.x,next.z)<hullGap(o,tip.x,tip.z)))
  // A plow blade shoves a car in the way ahead of it.
  if(obstacle&&plow&&speed>.5&&!obstacle.air&&!obstacle.wing&&this.budge(obstacle,(a.x-v.x)*1.6,(a.z-v.z)*1.6)){
   if(this.state.tick%20===0)this.fx('crash',obstacle,'Shove',.2)
   obstacle=undefined
  }
  const leavesDeck=!k.water&&(this.world.zilker?.nearDeck(v.x,v.z)||byPfluger(v.x,v.z)||byFirst(v.x,v.z)||byRiver(v.x,v.z)||underLamar(v.x,v.z)||this.creeks&&byShoal(v.x,v.z))&&Math.abs(this.ground(a.x,a.z,v.y)-v.y)>.43
  const freewayWall=!k.water&&this.freeway&&freewayStops(v,a.x,a.z,Math.min(k.r,1.7))
  // Trees, lamp and sign posts never give; a fixture still standing holds too.
  const post=!k.water&&this.rams(v,a,speed)
  if(post||obstacle||leavesDeck||freewayWall||this.river&&riverBarrier(a.x,a.z,v.y,k.r)||this.first&&firstBarrier(a.x,a.z,v.y,k.r)||this.creeks&&shoalBarrier(a.x,a.z,v.y,k.r)||this.blocked(a.x,a.z,k.r)||!k.water&&this.nosed(v,a.x-v.x,a.z-v.z)||(k.water?!this.water(a.x,a.z)||this.dock(a.x,a.z,k.r):this.wet(a.x,a.z))||this.sweep(v,a.x-v.x,a.z-v.z,k.r)){
   const way=Math.sign(v.speed)
   if(speed>3){
    const [wide]=hulls[v.name],soft=bump?gear.bumper.crash:plow?gear.plow.crash:1
    // Along a wall it scrapes; a post or another vehicle it meets head on.
    const {square,side}=post||obstacle||leavesDeck?{square:1,side:0}:this.graze(v,k.r)
    // The wall lies aslant when it wasn't square on.
    const nose=offset(v,v.yaw,way>0?front:-rear,wide*side),heading=way>0?v.yaw:v.yaw+Math.PI,lean=way*(Math.PI/2-Math.asin(square))
    this.fx('crash',v,v.name,struck(speed*Math.max(.4,square)))
    if(obstacle)this.wreck(obstacle,p,crashed(obstacle.name,speed,1,v.name),'crash',{at:nose,by:'wall',way:heading})
    this.wreck(v,p,crashed(v.name,speed,square,obstacle?.name)*soft,'crash',{at:nose,by:post?'post':'wall',way:heading+Math.PI+lean*side})
   }
   v.speed*=-.29
  }else{
   Object.assign(v,a,{y:k.water?0:this.ground(a.x,a.z,v.y)})
  }
  if(!v.hp)return
  // Fixtures in the way give at speed: bins and stops at a jog, shelters at a run.
  if(speed>1.5)for(const b of this.propsNear(v.x,v.z,7)){
   if(!sameLevel(b,v)||![0,1,-1].some(k=>hullGap(v,b.x+b.ux*b.hu*k,b.z+b.uz*b.hu*k)<b.hv))continue
   // A plow clears fixtures without losing way.
   this.wearProp(b,speed*45*(plow?4:1))
   if(plow)continue
   v.speed*=.9
   this.wreck(v,p,impact.fixture,'ram',{at:b,by:'body'})
   if(!v.hp)return
  }
  for(const m of this.state.zombies){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>7||Math.abs(m.z-v.z)>7||!sameLevel(m,v))continue
   const gap=hullGap(v,m.x,m.z)
   if(speed<1.8){
    // Creeping bodies shove a walker aside along the nearer face.
    if(gap<walker)this.shove(m,v,walker-gap)
    continue
   }
   if(gap>.55)continue
   this.damage(m,p,speed*32,'ram')
   if(bump||plow){
    // Thrown off the bumper or blade to the nearer side, and the car keeps its way.
    const side=Math.sign((m.x-v.x)*Math.cos(v.yaw)+(m.z-v.z)*Math.sin(v.yaw))||1,t=gear.bumper.throw
    m.y=this.move(m,Math.cos(v.yaw)*side*t,Math.sin(v.yaw)*side*t)
   }else v.speed*=.94
   this.wreck(v,p,impact.ram*(bump?gear.bumper.ram:1),'ram',{at:m,by:'body',up:.85})
   if(!v.hp)return
  }
  if(this.state.tick%12===0&&speed>.1&&!fitted(v,'silencer'))this.fx('drive',v,v.name)
  // A runaway car from an ejector seat drives itself.
  if(p.vehicle!==v.id)return
  Object.assign(p,at(v),{speed:v.speed,yaw:v.yaw+(c.yaw??0),pitch:clamp(c.pitch??0,-1.4,1.4)})
  this.equipment(p,v,c)
 }
 // Attitude-command multirotor, as on production single-seat eVTOLs: the
 // sticks set a thrust tilt, released sticks brake into a hands-free hover,
 // and climb or sink commands hold altitude when let go.
 private pilot(p:Player,v:Vehicle,c:Command){
  const a=v.air!,k=flightSpec,s=this.state,g=9.81,fl=this.flight(v)
  const top=fl.speed,reach=g*Math.tan(k.tilt)
  const look=a.base+(c.yaw??0),pitch=clamp(c.pitch??0,-1.4,1.4)
  p.aim=!!c.aim
  const powered=a.battery>0&&v.hp>0
  const climb=powered?Number(!!c.brake)-Number(!!c.descend):-1
  if(a.landed&&climb>0)a.landed=false
  // Holding aim hands the sight to the gun: the airframe keeps its heading
  // and turns only as far as needed to keep the target inside the mount's arc.
  const gunner=!!c.aim&&v.hp>0
  if(a.landed){
   a.vx=a.vy=a.vz=a.ax=a.az=0
  }else{
   const off=wrap(look-v.yaw),edge=gunMount.arc-.17
   const turn=!gunner?off:off>edge?off-edge:off<-edge?off+edge:0
   v.yaw+=clamp(turn,-k.yawRate*dt,k.yawRate*dt)
   const sin=Math.sin(v.yaw),cos=Math.cos(v.yaw)
   let f=clamp(c.forward??0),r=clamp(c.right??0)
   const hands=Math.hypot(f,r)>.05
   if(hands){const n=Math.max(1,Math.hypot(f,r));f/=n;r/=n}
   let tx=hands?(f*sin+r*cos)*reach:-a.vx/1.1
   let tz=hands?(-f*cos+r*sin)*reach:-a.vz/1.1
   const t=Math.hypot(tx,tz)
   if(t>reach){tx*=reach/t;tz*=reach/t}
   const lag=Math.min(1,dt/k.lag)
   a.ax+=(tx-a.ax)*lag;a.az+=(tz-a.az)*lag
   // Quadratic drag balances full tilt at the software speed limit.
   const speed=Math.hypot(a.vx,a.vz),drag=reach/(top*top)
   a.vx+=dt*(a.ax-drag*a.vx*speed);a.vz+=dt*(a.az-drag*a.vz*speed)
   const now=Math.hypot(a.vx,a.vz)
   if(now>top){a.vx*=top/now;a.vz*=top/now}
   const under=this.support(v.x,v.z,v.y+.3),agl=v.y-under.y
   let rate=climb>0?fl.climb:climb<0?(powered?-k.sink:-1.5):0
   // Radar-assisted touchdown: the sink rate eases off over the last metres.
   if(rate<0&&agl<3)rate=Math.max(rate,-.45-agl*.6)
   if(v.y>this.ground(v.x,v.z)+fl.ceiling)rate=Math.min(rate,0)
   a.vy+=clamp(rate-a.vy,-5*dt,5*dt)
   const tilt=Math.hypot(a.ax,a.az)/reach
   a.battery=Math.max(0,a.battery-dt/fl.endurance*(.85+.15*tilt+.2*Math.max(0,a.vy)/k.climb))
   this.glide(p,v,a,climb)
   if(v.hp<=0)return
   this.rotors(p,v,a)
  }
  this.resupply(p,v,a)
  this.traverse(v,a,gunner,look,pitch)
  this.payloads(p,v,a,c)
  v.speed=Math.hypot(a.vx,a.vz)
  Object.assign(p,at(v),{speed:v.speed,yaw:look,pitch})
  if(!a.landed&&s.tick%12===0)this.fx('drive',v,v.name)
 }
 // The skids and the four rotor hubs carry the airframe. Report the highest
 // surface below level under any of them, or a wall that one would enter.
 private hull(v:Vehicle,x:number,z:number,level:number){
  let y=-Infinity,id='',inside=false
  const sin=Math.sin(v.yaw),cos=Math.cos(v.yaw)
  for(const [u,w] of [[0,0],...flightSpec.motors]){
   const px=x+u*cos-w*sin,pz=z+u*sin+w*cos
   if(!within(px,pz,this.boundary))return {y:Infinity,id:'',inside:true,edge:true}
   const t=this.support(px,pz,level)
   if(t.inside)inside=true
   if(t.y>y){y=t.y;id=t.id}
  }
  return {y,id,inside,edge:false}
 }
 private glide(p:Player,v:Vehicle,a:Airframe,climb:number){
  const step=.45
  const clear=(x:number,z:number)=>{
   const h=this.hull(v,x,z,v.y+step)
   if(h.inside||h.y>v.y+step||this.roofTop(x,z,v.y+1.1)?.inside)return
   return h
  }
  const nx=v.x+a.vx*dt,nz=v.z+a.vz*dt
  let floor=a.vx||a.vz?clear(nx,nz):this.hull(v,v.x,v.z,v.y+step)
  if(floor&&(a.vx||a.vz)){v.x=nx;v.z=nz}
  else if(!floor){
   const speed=Math.hypot(a.vx,a.vz)
   // The map edge is a soft limit. Buildings and decks are not.
   if(speed>7&&!this.hull(v,nx,nz,v.y+step).edge){
    this.fx('crash',v,v.name,struck(speed))
    this.wreck(v,p,(speed-5)*4)
    if(v.hp<=0)return
   }
   // Slide along the face that stopped the airframe.
   const sx=clear(nx,v.z),sz=sx?undefined:clear(v.x,nz)
   if(sx){v.x=nx;a.vz*=-.2;floor=sx}
   else if(sz){v.z=nz;a.vx*=-.2;floor=sz}
   else{a.vx*=-.25;a.vz*=-.25}
   a.ax*=.3;a.az*=.3
   floor??=this.hull(v,v.x,v.z,v.y+step)
  }
  const ny=v.y+a.vy*dt
  if(a.vy>0&&this.roofTop(v.x,v.z,ny+1.15)?.inside)a.vy=0
  else v.y=ny
  const below=floor.inside||!Number.isFinite(floor.y)?this.support(v.x,v.z,v.y+step).y:floor.y
  if(v.y<=below){
   const impact=-a.vy
   v.y=below;a.vy=0
   if(impact>4.5){
    this.fx('crash',v,v.name,struck(impact*2))
    this.wreck(v,p,(impact-4)*9)
    if(v.hp<=0)return
   }
   if(climb<=0&&Math.hypot(a.vx,a.vz)<3){
    a.landed=true
    a.vx=a.vz=a.ax=a.az=0
   }else{a.vx*=.85;a.vz*=.85}
  }
 }
 // Low passes put the infected into the rotor discs.
 private rotors(p:Player,v:Vehicle,a:Airframe){
  a.strike=decay(a.strike)
  const sin=Math.sin(v.yaw),cos=Math.cos(v.yaw)
  for(const m of this.awake){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>2.4||Math.abs(m.z-v.z)>2.4)continue
   if(m.y+height(m)<v.y+.38||m.y>v.y+.92)continue
   for(const [u,w] of flightSpec.motors){
    if(Math.hypot(v.x+u*cos-w*sin-m.x,v.z+u*sin+w*cos-m.z)>flightSpec.prop+.22)continue
    this.damage(m,p,62,'ram')
    if(!a.strike){a.strike=.3;this.wreck(v,p,1.5)}
    break
   }
  }
  this.engineNoise(v,75)
 }
 // Only the powered wing draws attention. Cut the motor to scout quietly.
 private engineNoise(v:Vehicle,radius:number){
  if((this.state.tick+3)%30===0)for(const m of this.state.zombies){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>radius||Math.abs(m.z-v.z)>radius)continue
   if(Math.hypot(dist(m,v),v.y-m.y)>radius||this.spared(m))continue
   if(!m.alert)this.stale=true
   m.alert=Math.max(m.alert,5);m.tx=v.x;m.tz=v.z
  }
 }
 private resupply(p:Player,v:Vehicle,a:Airframe){
  const s=this.state
  for(const crate of s.pickups){
   if(crate.name!==ammoCrate||Math.abs(crate.x-v.x)>3.4||Math.abs(crate.z-v.z)>3.4||Math.abs(crate.y-v.y)>2.6)continue
   a.reserve+=config.grackle.refill
   a.battery=1
   v.hp=Math.min(100,v.hp+25)
   this.restockPayloads(a)
   s.pickups.splice(s.pickups.indexOf(crate),1)
   ;(s.resupply??=[]).push({...at(crate),name:crate.name,at:this.after(config.grackle.respawnHours)})
   this.fx('pickup',p,ammoCrate)
   return
  }
 }
 // ---- BASE jumping ----
 // The jump point ahead of a rooftop walker: the first spot within reach
 // along their facing where the drop below is at least the minimum.
 baseExit(p:Player){
  if(parkingRoom(p.roof))return
  if(!p.roof||p.inside||p.vehicle||p.rig||p.hp<=0)return
  for(let d=.3;d<=chute.reach;d+=.3){
   const a=offset(p,p.yaw,d)
   if(!within(a.x,a.z,this.boundary))return
   const t=this.support(a.x,a.z,p.y+.5)
   if(t.inside||t.y>p.y+.6)return
   if(p.y-t.y>=chute.minimum)return {x:a.x,y:p.y,z:a.z,drop:p.y-t.y}
   if(p.y-t.y>.6)return
  }
 }
 private leap(p:Player,from:Pos,heading:number,vx:number,vy:number,vz:number){
  p.rig={phase:'freefall',t:0,vx,vz,heading,speed:0,left:0,right:0,bank:0,stall:0}
  Object.assign(p,at(from),{vy,roof:'',inside:''})
  delete p.jumpFloor
  this.fx('exit',p,'BASE')
 }
 private injure(p:Player,amount:number,cause:string){
  if(amount<=0)return
  p.hp=Math.max(0,p.hp-amount);p.hurt=4
  this.fx('hurt',p,cause)
 }
 // Fly a jumper. True while airborne, when the walking code stands aside.
 private skydive(p:Player,r:Rig,c:Command):boolean{
  const k=chute,g=9.81
  if(r.phase==='spent'){
   // Repacking needs the jumper to stand still and stay unhurt.
   if(r.pack!==undefined){
    if(Math.abs(c.forward??0)>.1||Math.abs(c.right??0)>.1||c.fire||p.hurt>3.5)delete r.pack
    else if((r.pack+=dt)>=k.repack){delete p.rig;this.fx('pickup',p,'Canopy packed')}
   }
   return false
  }
  if(r.phase==='down'){
   r.t+=dt
   if(r.t>=1.2&&r.seat){
    // Off the seat's canopy: the jumper's own rig is as it was.
    if(r.was)p.rig={...r,phase:'spent',t:0,seat:undefined,was:undefined};else delete p.rig
    return false
   }
   if(r.t>=1.2){r.phase='spent';r.t=0}
   return false
  }
  r.t+=dt
  let vx=r.vx,vz=r.vz,vy=p.vy
  if(r.phase==='freefall'||r.phase==='deploy'&&r.t<1){
   // Body drag toward a 54 m/s terminal; the stick tracks along the view.
   const drag=g/(k.terminal*k.terminal)*(r.phase==='deploy'?1.15:1)
   const f=r.phase==='freefall'?clamp(c.forward??0):0,side=r.phase==='freefall'?clamp(c.right??0):0
   const ax=(f*Math.sin(p.yaw)+side*Math.cos(p.yaw))*k.track,az=(-f*Math.cos(p.yaw)+side*Math.sin(p.yaw))*k.track
   const speed=Math.hypot(vx,vy,vz)
   vx+=dt*(ax-drag*vx*speed);vz+=dt*(az-drag*vz*speed);vy+=dt*(-g-drag*vy*speed)
   if(r.phase==='freefall'){
    r.heading=p.yaw
    if(c.jump||c.use||c.brake&&r.t>.1){r.phase='deploy';r.t=0;this.fx('reload',p,'Pilot chute')}
   }else if(r.t+dt>=1){
    // Line stretch. About one opening in twenty comes in 30 to 90 degrees
    // off heading, and one in a hundred turns right around.
    const roll=this.random()
    if(roll<.01)r.heading+=Math.PI
    else if(roll<.06)r.heading+=(this.random()<.5?-1:1)*(.52+this.random()*1.05)
   }
  }else{
   if(r.phase==='deploy'&&r.t>=k.opening){r.phase='canopy';r.t=0;r.speed=Math.hypot(vx,vz)}
   // Toggles: stick back pulls both, sideways pulls one; a held flare pulls
   // both to the stops. Hands move at a finite rate.
   const flare=!!c.brake||!!c.jump
   const brake=Math.max(0,-clamp(c.forward??0)),turn=clamp(c.right??0)
   const wantL=flare?1:clamp(brake+Math.max(0,-turn),0,1),wantR=flare?1:clamp(brake+Math.max(0,turn),0,1)
   const hand=k.hands*dt
   r.left+=clamp(wantL-r.left,-hand,hand);r.right+=clamp(wantR-r.right,-hand,hand)
   // Only the brake both toggles share slows the wing; the difference banks
   // it into a turn that keeps flying speed and trades height for it.
   const b=Math.min(r.left,r.right),diff=r.right-r.left
   r.stall=b>.95?r.stall+dt:Math.max(0,r.stall-2*dt)
   const stalled=r.stall>k.stallAfter
   const cruise=stalled?.5:ramp(k.brakes,k.forward,b)
   const opening=r.phase==='deploy'
   // During inflation the wing slows the jumper over about half a second,
   // a peak near 3.5 g from a two-second delay.
   const settle=opening?.45:r.speed>cruise?k.bleed:k.settle
   const excess=Math.max(0,r.speed-cruise)
   r.speed+=(cruise-r.speed)*Math.min(1,dt/settle)
   const rate=opening?0:k.turn*diff*clamp(r.speed/10,.4,1)
   r.heading+=rate*dt
   r.bank=Math.atan(r.speed*rate/g)
   // Flare: speed above the brake setting's own turns into lift for a moment.
   let sink=stalled?k.stallSink:ramp(k.brakes,k.sink,b)/Math.cos(r.bank)**2
   if(!opening)sink=Math.max(k.floor,sink-k.lift*excess)
   const ease=Math.min(1,dt/(opening?.45:.25))
   if(opening){
    vx+=(Math.sin(r.heading)*k.forward[0]-vx)*ease
    vz+=(-Math.cos(r.heading)*k.forward[0]-vz)*ease
    r.speed=Math.hypot(vx,vz)
   }else{vx=Math.sin(r.heading)*r.speed;vz=-Math.cos(r.heading)*r.speed}
   vy+=(-sink-vy)*ease
  }
  // Move, meeting walls and the surface below.
  let nx=p.x+vx*dt,nz=p.z+vz*dt
  const ny=p.y+vy*dt
  if(!within(nx,nz,this.boundary)){nx=p.x;nz=p.z;vx=vz=0}
  const wall=this.roofTop(nx,nz,ny+.9)
  if(wall?.inside){
   // An object strike: the jumper slams into the face and swings away.
   const hit=Math.hypot(vx,vz)
   this.injure(p,Math.max(5,hit*4),'Wall')
   nx=p.x;nz=p.z
   r.heading+=Math.PI*.6;r.speed*=.3;vx=vz=0
  }
  const floor=this.support(nx,nz,p.y+.3)
  if(ny<=floor.y){
   const down=-vy,run=Math.hypot(vx,vz)
   const clean=down<=k.clean.sink&&run<=k.clean.run
   const harm=clean?0:Math.max(0,down-k.clean.sink)*6+Math.max(0,run-k.clean.run)*4+Math.max(0,down-k.injury.sink)**2*4
   const roof=floor.inside?'':this.roofOf(floor,nx,nz)
   Object.assign(p,{x:nx,z:nz,y:floor.y,vy:0,speed:0,roof,inside:''})
   if(!roof&&!floor.id&&this.wet(nx,nz))p.y=swimY
   r.vx=r.vz=0
   if(r.phase==='freefall')delete p.rig
   else{r.phase='down';r.t=0}
   if(harm)this.injure(p,harm,'Landing');else this.fx('step',p,'street')
   return true
  }
  Object.assign(p,{x:nx,y:ny,z:nz,vy,speed:Math.hypot(vx,vz),roof:'',inside:''})
  r.vx=vx;r.vz=vz
  return true
 }
 // Slew the mount toward the sight, or back to boresight when stowed.
 private traverse(v:Vehicle,a:Airframe,gunner:boolean,look:number,pitch:number){
  const m=gunMount,{nose}=attitude(v),g=a.gun??={yaw:0,pitch:nose-boresight}
  const yaw=gunner?clamp(wrap(look-v.yaw),-m.arc,m.arc):0
  const elevation=gunner?clamp(pitch,m.down,m.up):nose-boresight
  const step=m.slew*dt
  g.yaw+=clamp(yaw-g.yaw,-step,step)
  g.pitch+=clamp(elevation-g.pitch,-step,step)
 }
 // ---- Lures ----
 private sound(id:string,kind:LureKind,at:Pos,source:Pos){
  const k=lures[kind]
  ;(this.state.lures??=[]).push({id,kind,x:at.x,y:at.y,z:at.z,left:k.time,radius:k.radius,source})
  if(kind!=='launch')this.fx('lure',{...source,id},kind)
 }
 // Sounding alarms and bells: the crowd within earshot heads for the spot,
 // waking whoever slept, while it lasts.
 private lure(){
  const s=this.state,list=s.lures
  if(!list?.length)return
  for(let i=list.length-1;i>=0;i--)if((list[i].left-=dt)<=0)list.splice(i,1)
  for(const l of list){
   if(s.tick%15===0&&l.kind!=='launch')this.fx('lure',{...l.source,id:l.id},l.kind)
   if(s.tick%30===0)this.call(l)
   // The rest of a box of fireworks going off round their feet.
   if(l.kind==='crackers'&&(s.tick+7)%snap.every===0&&s.players[l.owner??''])for(const m of this.awake)
    if(m.hp>0&&m.inside===(l.inside??'')&&Math.abs(m.y-l.y)<2&&dist(m,l)<snap.reach)this.damage(m,s.players[l.owner!],snap.damage,'snap','',l)
  }
 }
 private call(l:Lure){
  const near=l.kind in calls,wide=near?3:10
  for(const m of this.state.zombies){
   // One of their own knocks into a parked car: a herd going by takes no notice.
   if(l.kind==='car'&&this.passing(m))continue
   if(m.hp<=0||m.inside!==(l.inside??'')||Math.abs(m.x-l.x)>l.radius||Math.abs(m.z-l.z)>l.radius||dist(m,l)>l.radius||this.spared(m))continue
   if(!m.alert)this.stale=true
   // A rocket is not heard twice: they keep in mind where it was, and find their way.
   if(l.kind==='launch'&&!special.has(m.kind)&&!m.roof&&!this.passing(m)){
    m.trek={x:Math.round(l.x),y:Math.round(l.y),z:Math.round(l.z)}
    delete m.meal
    continue
   }
   m.alert=Math.max(m.alert,20)
   // Whatever it was at, or about to do: this comes first.
   if(near){m.drawn=2;delete m.meal;if(m.act!=='knee')calmDown(m)}
   else if(l.kind==='speaker'||l.kind==='flare'||l.kind==='show')m.drawn=1
   this.beckon(m,l,wide)
  }
 }
 // The ways on foot to where rockets were fired, for those who heard one. Each is
 // worked out a little every tick, and dropped once nobody goes by it.
 private streets?:Ground
 private routed=new Map<string,{way:Way,used:number}>()
 private route(to:{x:number,y?:number,z:number}){
  const id=to.x+'/'+to.z
  let r=this.routed.get(id)
  if(!r){
   if(this.routed.size>3)return
   const far=lures.launch.radius+5
   r={way:new Way(this.streets??=new Ground(this),to,this.parked(to,far),2*Math.ceil(far/cell),horde.trek.walk),used:0}
   this.routed.set(id,r)
  }
  r.used=this.state.tick
  return r.way
 }
 private pave(){
  for(const [id,{way,used}] of this.routed){
   if(this.state.tick-used>300)this.routed.delete(id)
   else if(!way.ready){way.spread(this.sight<=240?20:40);return}
  }
 }
 // Sends one of them to a spot close by a noise or a light. It goes there, stands a
 // while and then tries another; a new spot twice a second had it wheel about.
 private beckon(m:Zombie,to:{x:number,z:number},wide:number){
  if(dist(m,{x:m.tx,z:m.tz})>.6){if(Math.abs(m.tx-to.x)<=wide/2&&Math.abs(m.tz-to.z)<=wide/2)return}
  else if(dist(m,to)<wide/2+1.5&&(this.state.tick+Math.floor(seeds(m.id)*240))%240>=30)return
  m.tx=to.x+(this.random()-.5)*wide;m.tz=to.z+(this.random()-.5)*wide
 }
 // ---- Grackle payloads ----
 private restockPayloads(a:Airframe){
  a.rack=payload.rack
  if(a.kits?.flame)a.fuel=payload.flame.fuel
 }
 // What Fire can be set to, in order: the gun, the thermite rack, then any kits.
 payloadList(a:Airframe):Payload[]{
  const list:Payload[]=['gun','thermite']
  if(a.kits?.flame)list.push('flame')
  if(a.kits?.pod)list.push('light','siren')
  if(a.kits?.winch)list.push('winch')
  if(a.kits?.thermal)list.push('thermal')
  if(a.kits?.speaker)list.push('speaker')
  return list
 }
 private payloads(p:Player,v:Vehicle,a:Airframe,c:Command){
  const list=this.payloadList(a)
  let arm:Payload=a.arm&&list.includes(a.arm)?a.arm:'gun'
  if(c.slot!==undefined&&list[c.slot])arm=list[c.slot]
  if(c.arm)arm=list[(list.indexOf(arm)+c.arm+list.length)%list.length]
  if(arm!==a.arm){a.arm=arm;this.fx('reload',p,'Payload')}
  const pressed=!!c.fire&&!a.trigger
  a.trigger=!!c.fire
  a.drop=decay(a.drop??0)
  // The gun keeps changing belts whatever Fire is set to.
  this.mountedFire(p,v,a,arm==='gun'?c:{...c,fire:false})
  const able=v.hp>0
  if(arm==='thermite'&&c.fire&&able&&!a.drop&&(a.rack??payload.rack)>0)this.release(p,v,a)
  if(arm==='flame'&&c.fire&&able)this.spray(p,v,a)
  if(arm==='light'&&pressed)a.light=!a.light
  if(arm==='siren'&&pressed)a.siren=!a.siren
  if(arm==='winch'&&pressed&&able)this.winch(p,v,a)
  if(arm==='thermal'&&pressed)a.thermal=!a.thermal
  if(arm==='speaker'&&pressed&&able&&a.battery>.02)this.broadcast(p,v,a)
  if(!a.kits?.pod||!able||a.battery<=0){a.light=false;a.siren=false}
  if(!a.kits?.thermal||!able||a.battery<=0)a.thermal=false
  // The lamp, the siren and the camera run off the flight battery.
  a.battery=Math.max(0,a.battery-dt/this.flight(v).endurance*((a.light?payload.light:0)+(a.siren?payload.siren.draw:0)+(a.thermal?gear.thermal.draw:0)))
  if(a.siren)this.wail(v)
 }
 // One grenade off the rack. It leaves with the aircraft's own motion.
 private release(p:Player,v:Vehicle,a:Airframe){
  a.rack=(a.rack??payload.rack)-1;a.drop=payload.drop
  const shot:Shot={id:this.next(),owner:p.id,name:thermite,x:v.x,y:v.y+.1,z:v.z,vx:a.vx,vy:a.vy-1,vz:a.vz,travel:0,age:0,inside:'',roof:'',hits:[],cone:0}
  this.state.shots.push(shot)
  this.fx('reload',p,thermite)
 }
 private ignite(p:Player,at:Pos,kind:'thermite'|'fuel',k:{time:number,radius:number}=kind==='thermite'?payload.thermite:payload.flame.patch){
  const fires=this.state.fires??=[]
  // Fuel landing on a patch already alight keeps it going instead.
  const near=kind==='fuel'?fires.find(f=>f.kind==='fuel'&&Math.hypot(f.x-at.x,f.z-at.z)<1&&Math.abs(f.y-at.y)<1):undefined
  if(near){near.left=k.time;return}
  fires.push({id:this.next(),x:at.x,y:at.y,z:at.z,r:k.radius,left:k.time,owner:p.id,kind})
  this.fx('ignite',{x:at.x,y:at.y,z:at.z,id:p.id},kind)
 }
 // The flamethrower rides the gun mount beside the barrel and points with it.
 private spray(p:Player,v:Vehicle,a:Airframe){
  if((a.fuel??0)<=0)return
  a.fuel=Math.max(0,(a.fuel??0)-dt)
  const k=payload.flame,aim=gunAim(v)
  const dir={x:Math.sin(aim.yaw)*Math.cos(aim.pitch),y:Math.sin(aim.pitch),z:-Math.cos(aim.yaw)*Math.cos(aim.pitch)}
  for(const m of this.awake){
   if(m.hp<=0||m.inside||Math.abs(m.x-aim.x)>k.reach+1||Math.abs(m.z-aim.z)>k.reach+1)continue
   const dx=m.x-aim.x,dy=m.y+1-aim.y,dz=m.z-aim.z,d=Math.hypot(dx,dy,dz)
   const along=dx*dir.x+dy*dir.y+dz*dir.z
   // The stream widens a little as it goes; a body counts across its width.
   if(d>k.reach+.4||along<=0||Math.acos(clamp(along/d,-1,1))>k.cone+.45/Math.max(1,d))continue
   if(!this.visible(aim,{...at(m),y:m.y+1}))continue
   this.scorch(m,p,k.dps*dt)
   this.kindle(m,p)
  }
  // Where the stream meets the ground, the fuel keeps burning.
  if(this.state.tick%18===0)for(let t=.5;t<=k.reach;t+=.5){
   const x=aim.x+dir.x*t,y=aim.y+dir.y*t,z=aim.z+dir.z*t,floor=this.support(x,z,y+.3)
   if(floor.inside)break
   if(y<=floor.y+.15){this.ignite(p,{x,y:floor.y,z},'fuel');break}
  }
  if(this.state.tick%4===0)this.fx('flame',{...at(aim),id:p.id},'Flamethrower')
 }
 // A siren carries hundreds of metres: the crowd within reach turns toward
 // the aircraft, waking whoever slept.
 private wail(v:Vehicle){
  const s=this.state,k=payload.siren
  if(s.tick%15===0)this.fx('siren',v,v.name)
  if(s.tick%30)return
  for(const m of s.zombies){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>k.radius||Math.abs(m.z-v.z)>k.radius||dist(m,v)>k.radius||this.spared(m))continue
   if(!m.alert)this.stale=true
   m.alert=Math.max(m.alert,20);m.tx=v.x+(this.random()-.5)*8;m.tz=v.z+(this.random()-.5)*8
  }
 }
 // Fire wounds quietly: no stagger, no blood, only the slow kill.
 private scorch(m:Zombie,p:Player|undefined,d:number){
  if(m.hp<=0)return
  if(!m.alert&&!m.burn)this.stale=true
  m.hp=Math.max(0,m.hp-d)
  if(!m.hp){m.dead=dt;if(!special.has(m.kind)&&!m.mother)m.fell??=fling(m,'fire','',m,0,d);if(p)p.kills++;this.fx('death',m,m.kind);delete this.state.sightings?.[m.id]}
 }
 private kindle(m:Zombie,p:Player|undefined){
  m.burn=Math.max(m.burn??0,payload.burning.time)
  if(p)m.burner=p.id
 }
 // Burning ground and burning bodies.
 private burn(){
  const s=this.state,k=payload,fires=s.fires
  if(fires?.length){
   for(let i=fires.length-1;i>=0;i--)if((fires[i].left-=dt)<=0)fires.splice(i,1)
   for(const f of fires){
    const owner=s.players[f.owner]
    const dps=f.kind==='thermite'?k.thermite.dps:k.flame.dps*.5
    const inside=(a:Pos)=>Math.abs(a.x-f.x)<f.r&&Math.abs(a.z-f.z)<f.r&&Math.hypot(a.x-f.x,a.z-f.z)<f.r&&Math.abs(a.y-f.y)<2
    for(const m of this.awake){
     if(m.inside||!inside(m))continue
     // One that nobody lit, the wreck a run may open on, kills none of them:
     // they are pushed round it.
     if(m.hp>0&&!f.owner){
      const l=Math.hypot(m.x-f.x,m.z-f.z)||1
      this.move(m,(m.x-f.x)/l*1.6*dt,(m.z-f.z)/l*1.6*dt)
      continue
     }
     if(m.hp>0){this.scorch(m,owner,dps*dt);this.kindle(m,owner)}
     // Bodies in the fire burn away and feed no one.
     else m.flesh=Math.max(0,(m.flesh??1)-horde.corpse.burn*dt)
    }
    for(const q of Object.values(s.players))if(q.hp>0&&!q.vehicle&&!q.inside&&inside(q)){
     q.hp=Math.max(0,q.hp-k.thermite.player*dt);q.hurt=4
     if(s.tick%20===0)this.fx('hurt',q,'Fire')
    }
    // Thermite burns through an engine block.
    if(f.kind==='thermite'&&owner)for(const v of s.vehicles)if(v.hp>0&&Math.hypot(v.x-f.x,v.z-f.z)<f.r+1&&Math.abs(v.y-f.y)<2)this.wreck(v,owner,k.thermite.vehicle*dt)
   }
  }
  for(const m of this.awake)if(m.burn&&m.hp>0){
   m.burn=Math.max(0,m.burn-dt)
   this.scorch(m,m.burner?s.players[m.burner]:undefined,k.burning.dps*dt)
  }
  // A burning body sets alight the ones it brushes against.
  if(s.tick%6)return
  const lit=this.awake.filter(m=>m.burn&&m.hp>0&&!m.inside)
  if(!lit.length)return
  const g=horde.spread.gap
  for(const m of this.awake){
   if(m.hp<=0||m.burn||m.inside)continue
   for(const b of lit){
    if(Math.abs(b.x-m.x)>g||Math.abs(b.z-m.z)>g||(b.x-m.x)**2+(b.z-m.z)**2>g*g||Math.abs(b.y-m.y)>1.5)continue
    if(this.random()<horde.spread.chance)this.kindle(m,b.burner?s.players[b.burner]:undefined)
    break
   }
  }
 }
 private mountedFire(p:Player,v:Vehicle,a:Airframe,c:Command){
  const w=mounted[mountedGun]
  a.cooldown=decay(a.cooldown)
  if(a.reload>0){
   a.reload=decay(a.reload)
   if(!a.reload){const n=Math.min(w.mag-a.ammo,a.reserve);a.reserve-=n;a.ammo+=n}
  }else if((c.reload||!a.ammo)&&a.reserve&&a.ammo<w.mag){
   a.reload=w.reload;this.fx('reload',p,mountedGun)
  }else if(c.fire&&!a.cooldown&&a.ammo>0&&v.hp>0){
   a.cooldown=w.delay;a.ammo--
   const aim=gunAim(v)
   // About 4 MOA of cone from a hard mount on a vibrating airframe.
   aim.yaw+=(this.random()-.5)*.0024;aim.pitch+=(this.random()-.5)*.0024
   // A fixed gun gets no aim assist: the pilot points the aircraft.
   this.shoot(p,w,mountedGun,false,aim)
  }
 }
 private shove(m:Zombie,v:Vehicle,depth:number){
  const [w,front,rear]=hulls[v.name]??[1,1,1]
  const dx=m.x-v.x,dz=m.z-v.z,s=Math.sin(v.yaw),c=Math.cos(v.yaw)
  const side=dx*c+dz*s,ahead=dx*s-dz*c
  const d=depth+.02
  if(w-Math.abs(side)<(ahead>0?front-ahead:rear+ahead)){
   const k=Math.sign(side)||1
   m.y=this.move(m,c*d*k,s*d*k)
  }else{
   const k=ahead>0?1:-1
   m.y=this.move(m,s*d*k,-c*d*k)
  }
 }
 // Preserve the swimmer's layer without introducing a new save field.
 // A foot traveler on the same x,z continues to follow the deck instead.
 private swimming(a:Body){
  return a.y===swimY&&'vy' in a?this.water(a.x,a.z):this.wet(a.x,a.z)
 }
 // How far a walker at x,z would overlap the nearest parked or moving body.
 // A walker already caught inside one may still step out of it.
 /** Whether a rail, a barrier or a bank keeps a body from walking from there to a place beside it. */
 barred(from:Pos,x:number,z:number){
  const r=.32
  return latticeRail(x,z,from.y,r)||!!this.river&&riverBarrier(x,z,from.y,r)||!!this.first&&firstBarrier(x,z,from.y,r)||!!this.creeks&&shoalBarrier(x,z,from.y,r)||!!this.freeway&&freewayStops(from,x,z,r)
 }
 private crowding(a:Pos,x:number,z:number,near:Vehicle[]=this.state.vehicles){
  let worst=0
  for(const v of near){
   if(Math.abs(x-v.x)>6.5||Math.abs(z-v.z)>6.5||!sameLevel(a,v))continue
   worst=Math.max(worst,walker-hullGap(v,x,z))
  }
  return worst
 }
 private move(a:Body,dx:number,dz:number){
  const site=parkingRoom(a.roof)??(!a.roof&&!a.inside?this.parking.at(a.x,a.z,true):undefined)
  if(site&&(a.roof||parkingLocal(site,a.x+dx,a.z+dz)[1]>=-.05))
   return parkingMove(site,a,dx,dz,this.ground)
  // Walkers only ever touch vehicles a few metres away; gather those once.
  let near:Vehicle[]|undefined
  const close=()=>{
   if(near)return near
   near=[]
   for(const v of this.state.vehicles)if(Math.abs(a.x-v.x)<9&&Math.abs(a.z-v.z)<9)near.push(v)
   return near
  }
  // Where nothing is touched there is no need to ask how it stands now.
  const roomy=(x:number,z:number)=>{const by=this.crowding(a,x,z,close());return by===0||by<=this.crowding(a,a.x,a.z,close())}
  const unsnagged=(x:number,z:number)=>{const by=this.snag(x,z,walker,a.y);return by===0||by<=Math.max(0,this.snag(a.x,a.z,walker,a.y)-1e-6)}
  if(a.roof===sky||a.roof===roost.id){
   // Walk the building top the aircraft set down on. The edge holds.
   const here=this.support(a.x,a.z,a.y+.3).y
   const valid=(x:number,z:number)=>{
    if(!within(x,z,this.boundary))return false
    const t=this.support(x,z,here+.5)
    return !t.inside&&Math.abs(t.y-here)<.5&&this.crowding(a,x,z,close())<=this.crowding(a,a.x,a.z,close())
   }
   if(dx&&valid(a.x+dx,a.z))a.x+=dx
   if(dz&&valid(a.x,a.z+dz))a.z+=dz
   return this.support(a.x,a.z,here+.5).y
  }
  const room=this.rooms.get(a.inside||a.roof)
  const ramp=a.roof===countyGarage
  // A walk-in bay is part of the world. Keep the current ramp in the
  // existing roof state so saves and concurrent walkers retain their level.
  const garage=ramp||(!room&&byGarage(a.x,a.z)&&this.rooms.has(countyGarage))
  const span=!room&&(this.world.zilker?.nearDeck(a.x,a.z)||byPfluger(a.x,a.z)||byFirst(a.x,a.z)||byRiver(a.x,a.z)||underLamar(a.x,a.z))&&a.y>0
  const oldFloor=ramp?garageWalk(a.x,a.z,a.y,this.ground):span?this.ground(a.x,a.z,a.jumpFloor??a.y):undefined
  // The level a step leads down to counts as well, or whoever walks down past the
  // top of a wall stands shut in for good. One who jumps may still come over a rail.
  // Who has jumped down close beside a creek's wall is caught in its width. They may
  // step out of it on the level they are on, or squeeze along it, but never through.
  const spare=(x:number,z:number,level:number)=>{
   let lo=0,hi=.32
   for(let i=0;i<6;i++){const r=(lo+hi)/2;if(shoalBarrier(x,z,level,r))hi=r;else lo=r}
   return lo
  }
  const eased=(x:number,z:number,level:number)=>{
   if(!shoalBarrier(a.x,a.z,level,.32)||Math.abs(this.ground(x,z,level)-level)>=.3)return false
   const now=spare(a.x,a.z,level)
   return now<.006||spare(x,z,level)>Math.min(now,.12)
  }
  const shut=(x:number,z:number)=>{
   const level=oldFloor??a.y
   if(shoalBarrier(x,z,level,.32))return !eased(x,z,level)
   if(!byShoal(x,z)||this.wet(x,z))return false
   const y=this.ground(x,z,level)
   return y<level&&!('vy' in a&&(Number(a.vy)>0||a.y-y>.3))&&shoalBarrier(x,z,y,.32)
  }
  const valid=(x:number,z:number)=>{
   if(garage&&(ramp||garageMouth(x,z))){
    const y=garageWalk(x,z,oldFloor??a.y,this.ground)
    if(y!==undefined){
     const before=oldFloor??this.ground(a.x,a.z)
     return Math.abs(before-y)<.2&&this.crowding(a,x,z,close())<=this.crowding(a,a.x,a.z,close())
    }
    if(ramp&&this.blocked(x,z))return false
   }
   if(room&&!ramp){
    if(a.inside)return Math.abs(x-room.x)<room.w/2-.38&&Math.abs(z-room.z)<room.d/2-.38&&!('gear' in a&&this.awake.some(m=>m.inside===a.inside&&mindOf(m)?.solid?.(m,x,z,a)))
    if(room.id===frostId||room.id===austonian||streetDecks.has(room.id))return this.onRoof(x,z,room.id)
    if(room.name!=='Lobby')return Math.abs(x-room.roofX)<=4&&Math.abs(z-room.roofZ)<=4
    return this.onRoof(x,z,room.id)
   }
   if(span&&oldFloor!==undefined){
    const water=this.wet(x,z)
    if(water&&(this.world.zilker?.deck(a.x,a.z,oldFloor)!==undefined||this.river&&riverDeck(a.x,a.z,oldFloor)!==undefined||pflugerDeck(a.x,a.z,oldFloor)!==undefined||this.first&&firstDeck(a.x,a.z,oldFloor)!==undefined))return false
    if(!water&&Math.abs(this.ground(x,z,oldFloor)-oldFloor)>(this.river&&riverDeck(x,z,oldFloor)!==undefined?.36:.22))return false
   }
   if(this.freeway&&!room&&!this.afloat(a.y,x,z)&&freewayStops(a,x,z,.32,'vy' in a&&a.vy!==0))return false
   return !latticeRail(x,z,oldFloor??a.y,.32)&&!(this.river&&riverBarrier(x,z,oldFloor??a.y,.32))&&!(this.first&&firstBarrier(x,z,oldFloor??a.y,.32))&&!(this.creeks&&shut(x,z))&&!this.blocked(x,z)&&roomy(x,z)&&
    // Tree trunks, posts and unbroken street fixtures stand in the way.
    // A walker already caught in one may still step out of it.
    (a.inside||unsnagged(x,z))
  }
  const x0=a.x,z0=a.z
  if(garage&&(ramp||garageMouth(a.x,a.z))){
   // Slide along the garage's own walls, which stand at an angle to the map.
   const [ax,az]=garageAxis,du=dx*ax+dz*az,dv=dz*ax-dx*az
   if(du&&valid(a.x+ax*du,a.z+az*du)){a.x+=ax*du;a.z+=az*du}
   if(dv&&valid(a.x-az*dv,a.z+ax*dv)){a.x-=az*dv;a.z+=ax*dv}
  }else{
   if(dx&&valid(a.x+dx,a.z))a.x+=dx
   if(dz&&valid(a.x,a.z+dz))a.z+=dz
  }
  // Held up against a trunk or post: slide round its side the way the
  // step was heading, as a person would.
  const step=Math.hypot(dx,dz)
  if(step&&Math.hypot(a.x-x0,a.z-z0)<step*.5&&!a.inside){
   let near:{x:number,z:number,r:number}|undefined,gap=Infinity
   for(const o of this.postsNear(a.x,a.z,1.5)){const d=Math.hypot(a.x-o.x,a.z-o.z)-o.r;if(d<gap){gap=d;near=o}}
   if(near&&gap<walker+.25){
    const nx=(a.x-near.x)/(gap+near.r),nz=(a.z-near.z)/(gap+near.r)
    let tx=-nz,tz=nx
    if(tx*dx+tz*dz<0){tx=-tx;tz=-tz}
    // A head-on step has no side to prefer; keep to the right.
    if(Math.abs(tx*dx+tz*dz)<1e-9*step){tx=nz;tz=-nx}
    const sx=tx*step,sz=tz*step
    if(valid(a.x+sx,a.z+sz)){a.x+=sx;a.z+=sz}
   }
   // Against a rack, bench or bin: along its outline, round the nearer end.
   // A bench is too long to carry a player along; they steer round it.
   if(Math.hypot(a.x-x0,a.z-z0)<step*.5)for(const b of this.propsNear(a.x,a.z,walker+.25)){
    if(Math.abs(b.y-a.y)>2||'gear' in a&&b.hu>.5)continue
    const ex=a.x-b.x,ez=a.z-b.z,u=ex*b.ux+ez*b.uz,v=ex*b.vx+ez*b.vz
    const nu=u-clamp(u,-b.hu,b.hu),nv=v-clamp(v,-b.hv,b.hv),off=Math.hypot(nu,nv)
    if(!off||off>walker+.25)continue
    const tx=(b.vx*nu-b.ux*nv)/off,tz=(b.vz*nu-b.uz*nv)/off,want=(tx*dx+tz*dz)/step
    const way=(Math.abs(want)>.5?Math.sign(want):Math.sign(tx*ex+tz*ez)||1)*step
    if(valid(a.x+tx*way,a.z+tz*way)){a.x+=tx*way;a.z+=tz*way;break}
   }
  }
  if(garage&&(ramp||garageMouth(a.x,a.z))){
   const floor=garageWalk(a.x,a.z,oldFloor??a.y,this.ground)
   if(floor!==undefined&&Math.abs((oldFloor??this.ground(a.x,a.z))-floor)<.2){
    a.roof=countyGarage
    if('vy' in a&&a.vy===0)a.y=floor
    return floor
   }
   if(ramp){a.roof='';return this.ground(a.x,a.z)}
  }
  if(span){
   if(this.swimming(a))return swimY
   const floor=this.ground(a.x,a.z,oldFloor)
   if(a.y===oldFloor&&'vy' in a&&a.vy===0)a.y=floor
   return floor
  }
  return room?(a.roof?room.roofY:lobbyY(room,a.z)):this.swimming(a)?swimY:this.ground(a.x,a.z,a.y)+mallRise(a.x,a.z)+lawnRise(a.x,a.z)
 }
 // A mounted gun passes its muzzle and fixed line. Hand weapons fire from the eye.
 private shoot(p:Player,w:Weapon,name:string,assist:boolean,gun?:Pos & {yaw:number,pitch:number}){
  this.fx('shot',gun?{...at(gun),id:p.id}:p,name)
  // A swing takes a moment to come round and a throw to wind up; a running
  // saw bites at once.
  const windup=gun?0:feelOf(name).contact,rear=w.direct?this.rear(p):undefined
  if(windup)p.strike={t:windup,name,...(assist?{assist}:{})}
  else if(w.kind==='melee')this.swing(p,w,name,assist)
  else this.launch(p,w,name,assist,gun)
  if(rear)this.vent(p,rear,name)
  // A throw is quiet: it is the bang that is heard, from where it goes off.
  this.startle(p,p.inside,w.loud??(w.kind==='melee'?8:w.kind==='bolt'?35:thrown(w)?quiet:140))
  if(w.loud)this.resound(p,w.loud)
 }
 // The infected for blocks round make for where a rocket was fired, or for the
 // door of whatever it was fired in.
 private resound(p:Player,loud:number){
  const door=p.inside?this.rooms.get(p.inside)?.door:undefined,share=door?muffled:1,spot=at(door??p)
  if(door)this.startle(door,'',loud*share)
  const id='launch:'+p.id
  this.state.lures=this.state.lures?.filter(l=>l.id!==id)
  this.sound(id,'launch',spot,spot)
  this.state.lures!.at(-1)!.radius*=share
 }
 /**
  * The way the gas goes out of the back of a tube fired now: from the shoulder,
  * along `back`, for `clear` metres until something stops it. `wall`: how far
  * behind whoever holds it a wall or a vehicle stands, if that is too near.
  */
 rear(p:Player):{from:Pos,back:Pos,clear:number,wall:number}{
  const from=eye(p),{x,y,z}=look(p),back={x:-x,y:-y,z:-z},flat=Math.hypot(x,z)
  // Pointed up it goes down behind them, and the ground is no wall. Cars are
  // lower than the eye.
  const wall=this.stretch({...from,y:from.y-.4},y>0&&flat>.1?{x:-x/flat,y:0,z:-z/flat}:back,backBlast.wall,p)
  return {from,back,clear:this.stretch(from,back,backBlast.reach,p),wall:wall<backBlast.wall?wall:Infinity}
 }
 // How far it is open from here along dir, as far as `far`, before a wall, the
 // ground or a vehicle.
 private stretch(a:Pos,dir:Pos,far:number,p:Body){
  const to={x:a.x+dir.x*far,y:a.y+dir.y*far,z:a.z+dir.z*far}
  let clear=far
  if(!p.inside)for(const v of this.state.vehicles)if(Math.abs(v.x-a.x)<far+7&&Math.abs(v.z-a.z)<far+7){
   const t=hullHit(a,to,v)
   if(t!==undefined)clear=Math.min(clear,t*far)
  }
  return this.gap(a,dir,clear,p.roof,p.inside)
 }
 // The same for walls and the ground alone. In short steps: a wall may be thinner
 // than those of visible(). That looks through the building of whoever stands on a
 // roof, but nothing goes down through it, or into what stands up from it.
 private gap(a:Pos,dir:Pos,far:number,roof:string,inside=''){
  const room=this.rooms.get(inside),step=.1
  const under=(q:Pos)=>{const top=this.roofTop(q.x,q.z,q.y);return !!top?.inside&&top.id===roof},over=!!roof&&!under(a)
  let was=a
  for(let d=step;d<=far;d+=step){
   const q={x:a.x+dir.x*d,y:a.y+dir.y*d,z:a.z+dir.z*d}
   if(room?!open(room,q):!this.visible(was,q,roof)||this.solid(q.x,q.y,q.z,was,roof)||over&&under(q))return d-step
   was=q
  }
  return far
 }
 // What comes out of the back, on whoever stands behind and on the shooter.
 private vent(p:Player,{from,back,wall}:ReturnType<Simulation['rear']>,name:string){
  const share=(b:Body,tall:number,girth?:number)=>{
   if(b===p||b.hp<=0||b.inside!==p.inside)return 0
   const k=inBackBlast(from,back,b,tall,girth)
   if(!k)return 0
   const x=b.x-from.x,y=b.y+tall*.6-from.y,z=b.z-from.z,d=Math.hypot(x,y,z),near=d-.4
   return near<=0||this.stretch(from,{x:x/d,y:y/d,z:z/d},near,p)>=near?k:0
  }
  for(const m of this.awake){
   const k=share(m,height(m),girth(m))
   if(k)this.damage(m,p,backBlast.infected*k,'blast',name)
  }
  // In a copy of a run its owner says which of the players are hurt.
  if(this.puppet)return
  for(const q of Object.values(this.state.players))this.injure(q,backBlast.friend*share(q,1.7),'Blast')
  if(p.hp>0)this.injure(p,kickback(wall,!!p.inside),'Blast')
 }
 private startle(a:Pos,inside:string,loud:number){
  const radius=loud*this.temper()*(this.state.pace?.lull??1)
  for(const m of this.state.zombies){
   if(this.spared(m))continue
   // A body bent over a meal hears half as far.
   if(m.inside===inside&&dist(m,a)<radius*(m.meal?.5:1)){if(!m.alert)this.stale=true;m.alert=14;m.tx=a.x;m.tz=a.z;delete m.meal}
   else if(!inside&&m.inside&&dist(this.rooms.get(m.inside)!.door,a)<radius*.8){
    if(!m.alert)this.stale=true
    m.alert=30;m.tx=a.x;m.tz=a.z
   }
  }
 }
 private launch(p:Player,w:Weapon,name:string,assist:boolean,gun?:Pos & {yaw:number,pitch:number}){
   const s=this.state
   // Firearms launch along the line of sight; thrown stock is lobbed onto
   // whatever the reticle rests on. Both then fly under gravity, and
   // rounds lose speed to the air as they go. A rocket is slow, and its sights
   // allow for what it drops on the way to where they rest.
   const luck=roll(p)
   const from=gun?at(gun):this.eyes(p),dir=gun?{x:Math.sin(gun.yaw)*Math.cos(gun.pitch),y:Math.sin(gun.pitch),z:-Math.cos(gun.yaw)*Math.cos(gun.pitch)}:thrown(w)?look(p):stray(look(p),scatter(p,name),luck)
   const v=thrown(w)?lob(from,this.aimPoint(p,w),throwSpeed(w.range),p.yaw,p.pitch):{x:dir.x*w.speed,y:dir.y*w.speed,z:dir.z*w.speed}
   if(w.zero){const to=this.aimPoint(p,w,w.zero);holdOver(v,Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z),w.drag)}
   const craft=gun?undefined:this.craft(p)
   if(craft)this.convey(v,craft,dir,assist&&!thrown(w))
   const shot:Shot={id:this.next(),owner:p.id,name,...from,vx:v.x,vy:v.y,vz:v.z,travel:0,age:0,inside:p.inside,roof:p.roof,hits:[],cone:assist?.032:0,...(loads[name]?{cone:assist?.08:loads[name].open+.01,pellets:loads[name].pellets}:{})}
   s.shots.push(shot)
   this.fly(shot)
   if(!gun&&!thrown(w))kick(p,name,luck)
   if(craft)shoved(craft,name,p.yaw)
 }
 // The open craft a player is in, whose way everything they let go of keeps.
 private craft(p:Player){
  const id=p.vehicle||p.seat,v=id?this.state.vehicles.find(a=>a.id===id):undefined
  return openCraft(v)?v:undefined
 }
 /** Where somebody's shots and throws start. */
 eyes(p:Player):Pos{const v=this.craft(p);return v?eyeIn(v,p):eye(p)}
 // held: with a thumb on glass or a stick there is no leading a shot for the
 // craft's own drift, so an assisted round leaves crabbed into it and flies
 // down the line of sight.
 private convey(v:Pos,craft:Vehicle,dir:Pos,held:boolean){
  const c=carried(craft),along=held?c.x*dir.x+c.y*dir.y+c.z*dir.z:0
  v.x+=held?dir.x*along:c.x;v.y+=held?dir.y*along:c.y;v.z+=held?dir.z*along:c.z
 }
 // A blow lands along the line of sight, wherever the player has turned by then.
 private swing(p:Player,w:Weapon,name:string,assist=false){
  const s=this.state,feel=feelOf(name)
  const from={x:p.x,z:p.z,y:p.y+1.62}
  const x=Math.sin(p.yaw),z=-Math.cos(p.yaw)
  const candidates:{m:Zombie,d:number,part:string}[]=[]
  for(const m of s.zombies){
   if(m.hp<=0||m.inside!==p.inside)continue
   const dx=m.x-p.x,dz=m.z-p.z,d=dx*x+dz*z
   if(d<-.05||d>w.range)continue
   const side=Math.abs(dx*z-dz*x)
   const h=height(m)
   const tolerance=feel.arc*d
   const y=from.y+Math.tan(p.pitch)*d-m.y
   if(side>girth(m)+tolerance)continue
   if(!p.inside&&!this.visible(from,{x:m.x,z:m.z,y:m.y+h*.8},p.roof))continue
   candidates.push({m,d,part:y<h*.34?'leg':y>h*.8?'head':'torso'})
  }
  // The one under the eye takes it first, and only that one can be hit on the head.
  const sight=look(p),eyed=(c:typeof candidates[0])=>onHead(c.m,from,sight,assist,this.aloft(c.m))
  candidates.sort((a,b)=>a.d-b.d)
  const first=candidates.find(eyed)
  if(first&&first.d<candidates[0].d+.7)candidates.sort((a,b)=>Number(b===first)-Number(a===first))
  for(const c of candidates)if(!mindOf(c.m)?.part)c.part=c===first&&c===candidates[0]?'head':c.part==='head'?'torso':c.part
  const vehicle=p.inside?undefined:s.vehicles.filter(v=>{
   const d=dist(v,p)
   return v.hp>0&&d<Math.min(w.range,candidates[0]?.d??Infinity)&&Math.abs(from.y+Math.tan(p.pitch)*d-v.y-.95)<1&&dist(offset(p,p.yaw,d),v)<vehicles[v.name].r&&this.visible(from,{...at(v),y:v.y+1},p.roof)
  }).sort((a,b)=>dist(p,a)-dist(p,b))[0]
  const pipe=p.inside?undefined:s.gas.find(a=>{
   const d=dist(a,p)
   return d<Math.min(w.range,candidates[0]?.d??Infinity,vehicle?dist(p,vehicle):Infinity)&&dist(offset(p,p.yaw,d),a)<.5&&Math.abs(from.y+Math.tan(p.pitch)*d-a.y-.8)<1&&this.visible(from,{...a,y:a.y+1},p.roof)
  })
  if(pipe){
   s.gas.splice(s.gas.indexOf(pipe),1)
   this.blast(p,pipe,'Gas line')
  }else if(vehicle)this.wreck(vehicle,p,w.damage*.42,'shot',{at:p,by:'body',up:.9})
  else if(candidates.length)for(const [i,{m,part}] of candidates.slice(0,feel.cleave).entries()){
   // The first body takes the weight of the swing; those behind it less.
   this.damage(m,p,w.damage*(mindOf(m)?.struck?1:part==='leg'?.8:part==='head'?feel.skull:1),mindOf(m)?.part?.(m,{x:p.x+x*w.range*.6,y:from.y+Math.tan(p.pitch)*dist(m,p),z:p.z+z*w.range*.6})??part,name,p,1/(1+i*feel.fade))
  }else if(!p.inside){
   // Nothing alive in reach: the swing lands on a fixture.
   const from=eye(p),dir=look(p),to={x:from.x+dir.x*w.range,y:from.y+dir.y*w.range,z:from.z+dir.z*w.range}
   const hit=this.propStrike(from,to,.25)
   if(hit)this.wearProp(hit.prop!,w.damage)
  }
 }
 // The point under the reticle: the first body, fixture, wall or ground the
 // line of sight meets within reach of a throw, or the end of that line.
 private aimPoint(p:Player,w:Weapon,reach=Math.min(70,w.range*1.6)){
  const from=this.eyes(p),dir=look(p)
  const to={x:from.x+dir.x*reach,y:from.y+dir.y*reach,z:from.z+dir.z*reach}
  const hit=this.collide(from,to,{inside:p.inside,roof:p.roof,hits:[],cone:0,travel:0,owner:p.id})
  return hit?lerp(from,to,hit.t):to
 }
 // Where a round fired now from an open craft would pass whatever is under
 // the reticle: beside it, for the craft's own way, and below it for the drop.
 lead(id:string,held:boolean):Pos|undefined{
  const p=this.state.players[id],craft=p&&this.craft(p),mode=craft?.bag&&p.vehicle?wingMode(craft):hands
  const w=mode===hands?p&&weapons[p.gear[p.slot].name]:mode==='rimgun'?mounted[mountedGun]:undefined
  if(!p||!w||!craft||!w.speed||thrown(w)||p.hp<=0)return
  const from=this.eyes(p),dir=look(p),reach=Math.min(450,w.range)
  const to={x:from.x+dir.x*reach,y:from.y+dir.y*reach,z:from.z+dir.z*reach}
  const hit=this.collide(from,to,{inside:'',roof:'',hits:[],cone:0,travel:0,owner:id}),d=reach*(hit?.t??1)
  const t=w.drag?(Math.exp(w.drag*d)-1)/(w.drag*w.speed):d/w.speed
  const v={x:0,y:0,z:0}
  this.convey(v,craft,dir,held)
  // The air slows the round's own way and the craft's alike.
  const s=d/w.speed
  return {x:from.x+dir.x*d+v.x*s,y:from.y+dir.y*d+v.y*s-gravity*t*t/2,z:from.z+dir.z*d+v.z*s}
 }
 // The arc the held throwable would follow now, ending where it lands.
 predictThrow(id:string):Pos[]|undefined{
  const p=this.state.players[id],item=p?.gear[p.slot],w=item&&weapons[item.name]
  const craft=p&&this.craft(p)
  if(craft?.bag&&p.vehicle&&wingMode(craft)!==hands)return
  if(!p||p.hp<=0||p.vehicle&&!craft||!w||!thrown(w)||!item.ammo)return
  const from=this.eyes(p),v=lob(from,this.aimPoint(p,w),throwSpeed(w.range),p.yaw,p.pitch)
  if(craft)this.convey(v,craft,v,false)
  const flight:Flight={inside:p.inside,roof:p.roof,hits:[],cone:0,travel:0,owner:p.id}
  const path=[from],step=dt*3
  let a=from
  for(let t=0;t<(craft?11:8);t+=step){
   const b={x:a.x+v.x*step,y:a.y+v.y*step-.5*gravity*step*step,z:a.z+v.z*step}
   const hit=this.collide(a,b,flight)
   if(hit){path.push(lerp(a,b,hit.t));return path}
   v.y-=gravity*step
   path.push(a=b)
  }
  return path
 }
 // ---- Solid street objects ----
 // Tree trunks and lamp and sign posts, as the renderer draws them, in an
 // 8 m grid. r is the trunk or post radius.
 private posts=new PostGrid()
 private highestTree=-Infinity
 private crownReach=0
 plant(list:Omit<Post,'y'>[]){
  this.highestTree=-Infinity;this.crownReach=0
  this.posts=new PostGrid(list.map(p=>{
   // Rooted on the ground: a deck or roof above passes over.
   const o={...p,y:(this.freeway?freewayFloor(p.x,p.z):undefined)??this.ground(p.x,p.z)}
   if(p.h&&p.w){
    this.highestTree=Math.max(this.highestTree,o.y+p.h)
    this.crownReach=Math.max(this.crownReach,p.w)
   }
   return o
  }))
 }
 /** Trees and posts whose crowns may come within reach of x, z. */
 trees(x:number,y:number,z:number,reach:number){
  return y<this.highestTree?this.postsNear(x,z,reach+this.crownReach):[]
 }
 // Reuse the display inventory already indexed for ground movement. Above
 // the treetops no spatial lookup or allocation is needed.
 nearWing(x:number,y:number,z:number){
  if(y<this.highestTree)return this.postsNear(x,z,6+this.crownReach)
 }
 private postsNear(x:number,z:number,reach:number){
  const out:Post[]=[]
  for(let i=Math.floor((x-reach)/8+4096);i<=Math.floor((x+reach)/8+4096);i++)
   for(let j=Math.floor((z-reach)/8+4096);j<=Math.floor((z+reach)/8+4096);j++)
    for(const o of this.posts.near(i*8192+j))out.push(o)
  return out
 }
 // How far a walker of radius r at x,z would sink into a post or a standing
 // fixture at its level; zero when clear.
 snag(x:number,z:number,r:number,y:number){
  let worst=0
  for(const o of this.postsNear(x,z,r+1)){
   if(Math.abs(o.y-y)>2.5)continue
   const d=Math.hypot(x-o.x,z-o.z)
   worst=Math.max(worst,r+o.r-d)
  }
  if(this.props.length)for(let i=Math.floor((x-r-3)/10);i<=Math.floor((x+r+3)/10);i++)
   for(let j=Math.floor((z-r-3)/10);j<=Math.floor((z+r+3)/10);j++)
    for(const b of this.propGrid.get((i+2048)*4096+j+2048)??[]){
     if(this.brokenSet.has(b.id)||Math.abs(b.y-y)>2)continue
     const dx=x-b.x,dz=z-b.z,u=Math.abs(dx*b.ux+dz*b.uz)-b.hu,v=Math.abs(dx*b.vx+dz*b.vz)-b.hv
     // Racks stand half a metre apart: one turns sideways to pass between two.
     const wide=b.kind==='rack'&&r<=walker?Math.min(r,.22):r
     // Outside the box: r less the distance to it. Inside: r plus the depth.
     worst=Math.max(worst,wide-Math.hypot(Math.max(0,u),Math.max(0,v))+(u<0&&v<0?Math.min(-u,-v):0))
    }
  return worst
 }
 // A vehicle moving to a meets a post or a standing fixture: posts stop it;
 // a fixture is battered at speed and holds only if it survives.
 private rams(v:Vehicle,a:Pos,speed:number){
  const k=vehicles[v.name],moved={...v,x:a.x,z:a.z}
  for(const o of this.postsNear(a.x,a.z,k.r+1))
   if(Math.abs(o.y-v.y)<2.5&&hullGap(moved,o.x,o.z)<o.r&&hullGap(moved,o.x,o.z)<hullGap(v,o.x,o.z))return true
  for(const b of this.propsNear(a.x,a.z,k.r)){
   if(!sameLevel(b,v))continue
   const touching=(w:Vehicle)=>[0,1,-1,.5,-.5].some(t=>hullGap(w,b.x+b.ux*b.hu*t,b.z+b.uz*b.hu*t)<b.hv)
   if(!touching(moved)||touching(v))continue
   if(speed>1.5)this.wearProp(b,speed*45*(fitted(v,'plow')?4:1))
   if(!this.brokenSet.has(b.id))return true
  }
  return false
 }
 private placeProps(list:Breakable[]){
  this.props=list
  this.propGrid.clear()
  for(const b of list){
   const k=cellOf(b.x,b.z)
   if(!this.propGrid.has(k))this.propGrid.set(k,[])
   this.propGrid.get(k)!.push(b)
  }
 }
 private propsNear(x:number,z:number,r:number){
  const out:Breakable[]=[]
  if(!this.props.length)return out
  for(let i=Math.floor((x-r-3)/10);i<=Math.floor((x+r+3)/10);i++)
   for(let j=Math.floor((z-r-3)/10);j<=Math.floor((z+r+3)/10);j++)
    for(const b of this.propGrid.get((i+2048)*4096+j+2048)??[])
     if(!this.brokenSet.has(b.id)&&dist(b,{x,z})<r+3)out.push(b)
  return out
 }
 private propStrike(a:Pos,b:Pos,grow=0):Strike|undefined{
  let best:Strike|undefined
  const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},half=Math.hypot(b.x-a.x,b.z-a.z)/2
  for(const prop of this.propsNear(mid.x,mid.z,half)){
   const t=boxHit(a,b,prop.x,prop.y,prop.z,prop.ux,prop.uz,prop.vx,prop.vz,-prop.hu-grow,prop.hu+grow,-prop.hv-grow,prop.hv+grow,0,prop.h+grow)
   if(t!==undefined&&(!best||t<best.t))best={t,kind:'prop',prop}
  }
  return best
 }
 private wearProp(b:Breakable,amount:number){
  const s=this.state
  if(this.brokenSet.has(b.id))return
  s.wear[b.id]=(s.wear[b.id]??0)+amount
  if(s.wear[b.id]<durability[b.kind]!)return
  delete s.wear[b.id]
  s.broken.push(b.id)
  this.brokenSet.add(b.id)
  this.fx('break',{...at(b),id:b.id},b.kind)
 }
 // The first thing the segment a→b strikes, for a body flying with c.
 // Up on the backs of the others at a wall, as src/horde.ts draws it.
 aloft(m:Zombie){return !!m.pile&&m.y-this.ground(m.x,m.z)>.35}
 private collide(a:Pos,b:Pos,c:Flight):Strike|undefined{
  const s=this.state,len=Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)
  let best:Strike|undefined
  const take=(hit:Strike)=>{if(!best||hit.t<best.t)best=hit}
  const x0=Math.min(a.x,b.x)-7,x1=Math.max(a.x,b.x)+7,z0=Math.min(a.z,b.z)-7,z1=Math.max(a.z,b.z)+7
  const slack=c.cone*(c.travel+len)
  // Rounds meet the bodies in sight; sleepers beyond it are never drawn.
  for(const m of this.awake){
   if(m.hp>0&&m.inside===c.inside)for(const q of mindOf(m)?.targets?.(this.arena,m)??[]){
    const t=cylinderHit(a,b,q.x,q.z,q.r+slack,q.y-q.r-slack,q.y+q.r+slack)
    if(t!==undefined)take({t,kind:'zombie',zombie:m,part:q.part,spot:q.part})
   }
   if(m.hp<=0||m.inside!==c.inside||m.x<x0||m.x>x1||m.z<z0||m.z>z1||c.hits.includes(m.id))continue
   // Aim assist and a shell's width find bodies more easily than heads.
   const on=bodyHit(a,b,m,girth(m),height(m),slack,slack*(c.pellets?.25:.5),!mindOf(m)?.part,this.aloft(m))
   if(on)take({...on,kind:'zombie',zombie:m})
  }
  if(c.inside){
   const room=this.rooms.get(c.inside)!
   if(!open(room,b)){
    let lo=0,hi=1
    for(let i=0;i<10;i++){const mid=(lo+hi)/2;if(open(room,lerp(a,b,mid)))lo=mid;else hi=mid}
    take({t:hi,kind:'world'})
   }
   return best
  }
  for(const v of s.vehicles){
   // A gunner's rounds never strike the craft they are fired from.
   if(v.x<x0||v.x>x1||v.z<z0||v.z>z1||c.owner&&(v.driver===c.owner||v.riders?.includes(c.owner)))continue
   if(v.bag){const t=envelopeHit(a,b,v);if(t!==undefined)take({t,kind:'cloth',vehicle:v})}
   const t=hullHit(a,b,v)
   if(t!==undefined)take({t,kind:'vehicle',vehicle:v})
  }
  for(const sp of s.speakers??[]){
   const t=cylinderHit(a,b,sp.x,sp.z,.3,sp.y,sp.y+.35)
   if(t!==undefined)take({t,kind:'speaker',speaker:sp})
  }
  for(const g of s.gas){
   const t=cylinderHit(a,b,g.x,g.z,.5,g.y-.2,g.y+1.8)
   if(t!==undefined)take({t,kind:'gas',gas:g})
  }
  const prop=this.propStrike(a,b)
  if(prop)take(prop)
  // Terrain and buildings. visible() samples inside the segment; solid()
  // covers its end, since a slow throw moves well under a sample a tick.
  if(!this.visible(a,b,c.roof)||this.solid(b.x,b.y,b.z,a,c.roof)){
   let lo=0,hi=1
   for(let i=0;i<10;i++){
    const mid=(lo+hi)/2,q=lerp(a,b,mid)
    if(this.visible(a,q,c.roof)&&!this.solid(q.x,q.y,q.z,a,c.roof))lo=mid;else hi=mid
   }
   take({t:hi,kind:'world'})
  }
  const roof=c.roof?this.rooms.get(c.roof):undefined
  if(roof&&roof.id!==countyGarage&&a.y>=roof.roofY&&b.y<roof.roofY){
   const t=(a.y-roof.roofY)/(a.y-b.y),q=lerp(a,b,t)
   if(this.onRoof(q.x,q.z,roof.id))take({t,kind:'world'})
  }
  if(b.y<=0&&this.wet(b.x,b.z))take({t:a.y>0?a.y/(a.y-b.y):0,kind:'water'})
  return best
 }
 // Advance one tick under drag and gravity and resolve whatever the shot strikes.
 private fly(b:Shot){
  const s=this.state,w=arms(b.name)!,p=s.players[b.owner]
  const blasting=w.kind==='blast'
  const done=()=>{const i=s.shots.indexOf(b);if(i>=0)s.shots.splice(i,1)}
  b.age+=dt
  // Landed, and waiting to go off.
  if(b.fuse!==undefined){
   if((b.fuse-=dt)>0)return
   done()
   if(p){this.blast(p,at(b),b.name,b.inside,b.roof);this.startle(b,b.inside,heard[b.name])}
   return
  }
  const a=at(b),{end,v}=advance(a,{x:b.vx,y:b.vy,z:b.vz},w.drag,dt)
  let hit=p?this.collide(a,end,b):undefined
  // A shell gives each body its share of the pellets and flies on with the rest.
  for(const load=loads[b.name];load&&p&&hit?.zombie;hit=this.collide(a,end,b))if(!this.riddle(p,b,load,hit,a)){done();return}
  if(!hit){
   b.travel+=Math.hypot(end.x-a.x,end.y-a.y,end.z-a.z)
   Object.assign(b,end,{vx:v.x,vy:v.y,vz:v.z})
   // Rounds are spent beyond their reach; a flare bursts there. Thrown
   // stock flies until it lands.
   const spent=!thrown(w)&&b.travel>w.range
   if(spent&&blasting&&p){
    this.blast(p,at(b),b.name,b.inside,b.roof)
    if(b.name===rocket)this.gather(p,at(b))
   }
   if(spent||b.age>(w.kind==='fire'||b.name===bomb?40:12)||b.y< -80||!p)done()
   return
  }
  const q=lerp(a,end,hit.t)
  // Explosives go off where they strike; the fireball sits on the ground
  // under a body or vehicle, or on the surface that stopped them.
  // A thermite grenade ignites where it lands: on the ground under a body or
  // vehicle, on the water, or on the surface that stopped it.
  if(b.name===mariachi){
   done()
   const y=hit.zombie?hit.zombie.y:hit.vehicle&&hit.kind!=='cloth'?hit.vehicle.y:hit.kind==='water'?0:q.y
   this.play(p,{x:q.x,y,z:q.z})
   return
  }
  if(w.kind==='fire'){
   done()
   if(hit.zombie)this.damage(hit.zombie,p,w.damage)
   const y=hit.zombie?hit.zombie.y:hit.vehicle&&hit.kind!=='cloth'?hit.vehicle.y:hit.kind==='water'?0:q.y
   this.ignite(p,{x:q.x,y,z:q.z},'thermite')
   return
  }
  if(blasting){
   done()
   const y=hit.zombie?hit.zombie.y:hit.vehicle&&hit.kind!=='cloth'?hit.vehicle.y:hit.kind==='water'?0:q.y
   // A rocket goes into what it meets first.
   if(w.direct){
    if(hit.zombie)this.damage(hit.zombie,p,w.direct,'blast',b.name,{x:q.x-b.vx,z:q.z-b.vz},1,q)
    else if(hit.vehicle)this.wreck(hit.vehicle,p,w.direct*.42,'blast',{at:q,by:'blast'})
   }
   if(hit.gas){s.gas.splice(s.gas.indexOf(hit.gas),1);this.blast(p,hit.gas,'Gas line',b.inside,b.roof);if(!w.direct)return}
   if(decoys[b.name]&&hit.kind!=='water'&&hit.kind!=='cloth')this.bait(p,b,hit.zombie||hit.vehicle?{x:q.x,y,z:q.z}:this.beneath(q,b))
   else{
    this.blast(p,{x:q.x,y,z:q.z},b.name,b.inside,b.roof)
    if(b.name===rocket)this.gather(p,{x:q.x,y,z:q.z})
    if(b.name==='Molotov'&&!b.inside&&hit.kind!=='water')this.ignite(p,{x:q.x,y,z:q.z},'fuel',payload.molotov)
    if(thrown(w))this.startle(q,b.inside,heard[b.name]??quiet)
   }
   return
  }
  const m=hit.zombie
  if(m){
   // A creature's own mind says where it is soft.
   const mind=mindOf(m),part=hit.spot??mind?.part?.(m,q)??hit.part
   this.damage(m,p,w.damage*(mind?.struck?1:part==='head'?headshot:part==='leg'?.8:1),part,b.name,{x:q.x-b.vx,z:q.z-b.vz},1,q)
  }else if(hit.vehicle){
   if(hit.vehicle.hp>0)this.wreck(hit.vehicle,p,w.damage*.42,'shot')
  }else if(hit.speaker){
   hit.speaker.hp-=w.damage
   if(hit.speaker.hp<=0)this.smash(hit.speaker)
  }else if(hit.gas){
   s.gas.splice(s.gas.indexOf(hit.gas),1)
   this.blast(p,hit.gas,'Gas line')
  }else if(hit.prop)this.wearProp(hit.prop,w.damage)
  if(!m&&!hit.gas)this.fx('impact',{...q,id:b.id},hit.kind==='water'?'water':hit.kind==='world'?b.name:hit.kind)
  done()
 }
 // Something thrown to draw a crowd comes to rest (src/decoys.ts): it calls
 // them over from where it lies.
 private bait(p:Player,b:Shot,a:Pos){
  const {kind,fuse}=decoys[b.name]
  if(fuse){Object.assign(b,a,{vx:0,vy:0,vz:0,fuse});this.state.shots.push(b)}
  else{this.blast(p,a,b.name,b.inside,b.roof);this.startle(a,b.inside,heard[b.name])}
  this.sound(kind+':'+b.id,kind,a,{...a,y:a.y+.15})
  const l=this.state.lures!.at(-1)!
  l.owner=p.id
  if(b.inside)l.inside=b.inside
  this.call(l)
 }
 // The floor under where it struck, a little back from the wall.
 private beneath(q:Pos,b:Shot):Pos{
  const flat=Math.hypot(b.vx,b.vz)||1,x=q.x-b.vx/flat*.12,z=q.z-b.vz/flat*.12
  const room=b.inside?this.rooms.get(b.inside):undefined
  return {x,y:room?lobbyY(room,z):Math.min(q.y,this.support(x,z,q.y+.3).y),z}
 }
 // What a shell does to one body in its way. False once no pellets are left.
 private riddle(p:Player,b:Shot,load:Load,hit:Strike,a:Pos){
  const m=hit.zombie!,mind=mindOf(m),w=weapons[b.name],flat=Math.hypot(b.vx,b.vz)||1e-6,ux=b.vx/flat,uz=b.vz/flat
  const q=lerp(a,{x:a.x+b.vx*dt,y:a.y+b.vy*dt,z:a.z+b.vz*dt},hit.t),d=b.travel+Math.hypot(q.x-a.x,q.y-a.y,q.z-a.z)
  const from={x:q.x-b.vx,z:q.z-b.vz},part=hit.spot??mind?.part?.(m,q)??hit.part!,left=b.pellets??load.pellets
  // The biggest of them take whatever is left of it, where it strikes.
  if(mind?.struck){this.damage(m,p,w.damage*left/load.pellets*spent(d),part,b.name,from,1/(1+d/14),q);return false}
  b.hits.push(m.id)
  const dx=m.x-a.x,dz=m.z-a.z,line=a.y+b.vy/flat*(dx*ux+dz*uz)
  const share=cover(load,d,dx*uz-dz*ux,m.y-line,m.y+height(m)+.16-line,girth(m)/.39,b.cone>=.08)
  // Half a pellet's worth is a miss.
  if(left*share<.6)return true
  const {used,damage}=volley(load,left,share,d,m.hp,part==='head'?skull:part==='leg'?.8:1)
  b.pellets=left-used
  this.damage(m,p,damage,part,b.name,from,Math.min(1,used/3)/(1+d/14),q)
  return b.pellets>=1
 }
 // Down: they can look about, and that is all.
 private lie(p:Player,c:Command){
  delete p.held
  p.yaw=c.yaw??p.yaw;p.pitch=clamp(c.pitch??p.pitch,-1.49,1.49)
  if(p.vehicle||p.seat)return
  const y=this.move(p,0,0)
  p.vy-=dt*14
  p.y=Math.max(y,p.y+p.vy*dt)
  if(p.y<=y)p.vy=0
 }
 private input(p:Player,c:Command){
  const s=this.state
  p.cooldown=decay(p.cooldown);p.hurt=decay(p.hurt)
  if(p.recoil)settle(p,dt)
  if(p.brace)recover(p,dt)
  if(p.hp<=0){
   if(p.down)this.lie(p,c)
   return
  }
  // A tube with nothing more to fire is thrown away once the shot is over, even
  // if something else is in the hands by then.
  if(!p.cooldown)for(let i=p.gear.length;i--;)if(weapons[p.gear[i].name]?.single)this.discard(p,i)
  this.power(p)
  // Whatever they are in. In a copy of a run, its owner says when they are let go.
  if(p.held&&!this.puppet&&(p.held.until<s.tick||this.clung(p)&&(p.hp<=events.grip.least||p.held.grip>=1||!this.awake.some(m=>m.id===p.held!.by&&m.hp>0))))delete p.held
  const v=s.vehicles.find(a=>a.id===p.vehicle)
  if(p.strike){
   const free=!p.vehicle||openCraft(v)
   p.strike.t=decay(p.strike.t)
   if(!free||!p.strike.t){
    const {name,assist}=p.strike,w=weapons[name]
    delete p.strike
    if(free){
     if(w.kind==='melee')this.swing(p,w,name,!!assist)
     else{this.launch(p,w,name,!!assist);this.discard(p,p.gear.findIndex(a=>a.name===name))}
    }
   }
  }
  const seat=p.seat?s.vehicles.find(a=>a.id===p.seat):undefined
  if(p.seat&&!seat)delete p.seat
  // Whoever is left in a basket takes the burner.
  if(seat?.bag&&!(s.players[seat.driver]?.hp>0)&&seat.riders?.find(id=>s.players[id]?.hp>0)===p.id){
   seat.riders=seat.riders.filter(id=>id!==p.id)
   seat.driver=p.id;p.vehicle=seat.id;delete p.seat
   this.input(p,c)
   return
  }
  // With nobody at the wheel, whoever reaches for the pedals first slides over.
  if(seat&&!seat.bag&&!seat.driver&&!seat.slung&&Math.abs(c.forward??0)>.5){
   seat.riders=seat.riders?.filter(id=>id!==p.id)
   seat.driver=p.id;p.vehicle=seat.id;p.reload=0;p.aim=false
   delete p.seat;delete p.berth
   Object.assign(p,at(seat),{yaw:seat.yaw,pitch:0})
   return
  }
  // Both hands on a friend: not while shooting.
  const does=c.hold&&!c.fire&&!v?this.interaction(p)?.label:''
  const friend=does===helpUp?this.fallenBy(p):does===patchUp?this.patient(p):undefined
  if(friend){p.helping=friend.id;c={...c,aim:false}}
  else if(p.helping)delete p.helping
  if(c.use){const interaction=this.interaction(p);if(interaction&&!((openCraft(v)||seat?.bag)&&interaction.info)){interaction.run();return}}
  if(v?.bag){
   const gun=wingMode(v)==='rimgun'
   this.burner(v,v.bag,c)
   aboard(v,p,c,gun)
   manned(v,v.bag,p,gun)
   this.handle(p,this.bagKits(p,v,v.bag,c),true)
   return
  }
  if(v?.wing){
   const own=this.wingKits(p,v,c),was=v.wing.gun
   const ready=changeOver(v,c,wingMode(v)===hands,dt)
   // The first turn of the wheel brings out the gun last carried.
   if(!!was!==v.wing.gun)this.fx('reload',p,v.wing.gun?'Unclip':'Clip')
   const damage=powerWing(this,v,p,ready?c:{...c,aim:false})
   if(damage){this.fx('crash',v,v.name);this.wreck(v,p,damage)}
   if(v.hp>0&&v.wing.throttle>0){
    this.engineNoise(v,60*v.wing.throttle)
    if(s.tick%12===0)this.fx('drive',v,v.name)
   }
   if(p.vehicle===v.id&&p.hp>0){
    const hold=was?own:{...own,cycle:undefined}
    if(ready)this.handle(p,hold,true)
    else{p.reload=0;this.choose(p,hold,true)}
   }
   return
  }
  if(v?.air){this.pilot(p,v,c);return}
  if(v){p.aim=false;this.drive(p,v,c);return}
  p.yaw=c.yaw??p.yaw;p.pitch=clamp(c.pitch??p.pitch,-1.49,1.49)
  // Raising something held in both hands is a shove as well.
  const shove=c.shove||c.aim&&!p.aim&&!c.fire&&weapons[p.gear[p.slot]?.name]?.kind==='melee'
  p.aim=!!c.aim
  // On their own feet: not in a seat, nor under a canopy.
  const afoot=!seat&&(!p.rig||p.rig.phase==='spent')
  if(shove&&afoot&&!p.held&&!p.strike&&rested(p))this.shoveOff(p)
  if(afoot)this.scoop(p)
  if(seat)this.perch(p,seat)
  else if(!(p.rig&&this.skydive(p,p.rig,c))){
  const held=p.held
  const f=held?0:clamp(c.forward??0),r=held?0:clamp(c.right??0)
  const wet=!p.inside&&!p.roof&&(this.swimming(p)||p.y<1.2&&afloat(p.x,p.z))
  const top=wet?2.85:p.aim||!c.sprint?(p.aim?2.3:4.6)*feelOf(p.gear[p.slot].name).carry:this.sprint(p)
  const d=top*pace(s.slicks,p)*dt/Math.max(1,Math.hypot(f,r))
  const a=offset(p,p.yaw,f*d,r*d)
  const x=p.x,z=p.z
  const y=this.move(p,a.x-x,a.z-z)
  p.speed=Math.hypot(p.x-x,p.z-z)/dt
  if(p.flung){
   this.move(p,p.flung.x*dt,p.flung.z*dt)
   p.flung.x*=.92;p.flung.z*=.92
   if(Math.hypot(p.flung.x,p.flung.z)<.3)delete p.flung
  }
  if(c.jump&&held)this.heave(held)
  else if(c.jump&&p.y<=y+.15&&!wet)p.vy=5.1
  // Down a street, a ramp or a stair they walk: only what falls away steeper
  // than that is a fall. Each step downhill used to be a small one.
  if(!p.vy&&!wet&&p.y>y&&p.y-y<=Math.hypot(p.x-x,p.z-z)*.7)p.y=y
  p.vy-=dt*14
  p.y=Math.max(y,p.y+p.vy*dt)
  const parking=parkingRoom(p.roof)
  if(parking&&p.y>y){
   const limit=y+parking.rise-slabThickness-1.76
   if(p.y>limit){p.y=Math.max(y,limit);p.vy=Math.min(0,p.vy)}
  }
  if(p.roof===countyGarage&&p.y>y){
   const limit=garageCeiling(p.x,p.z,y)-1.76
   if(p.y>limit){p.y=Math.max(y,limit);p.vy=Math.min(0,p.vy)}
  }
  if(this.freeway&&p.y>y&&!p.roof&&!p.inside){
   const soffit=freewayCeiling(p.x,p.z,y)??springsCeiling(p.x,p.z,y)
   if(soffit!==undefined&&p.y>soffit-1.76&&p.y<soffit+.6){p.y=Math.max(y,soffit-1.76);p.vy=Math.min(0,p.vy)}
  }
  if(p.y<=y)p.vy=0
  if(held){
   // Caught in the middle of a jump they come down: only a Spire holds anyone up.
   const falls=this.clung(p)
   if(falls)held.at.y=p.y
   Object.assign(p,held.at,{vy:falls?Math.min(0,p.vy):0,speed:0})
  }
  // The landing directly below a descending jump can move beyond
  // the layer tolerance before the player returns to the ground.
  if(p.vy&&!p.inside&&(parking||!p.roof&&byPfluger(p.x,p.z)))p.jumpFloor=y
  else if(p.jumpFloor!==undefined)delete p.jumpFloor
  // Going downhill the ground is always a hand lower by the next tick.
  if(p.speed>.2&&s.tick%(c.sprint?18:27)===0&&p.vy<=0&&p.y-y<.3)this.fx('step',p,wet?'water':'street')
  }
  // A field medic heals three times as fast.
  const medic=p.role==='medic'
  if(p.hurt<=(medic?trades.medic.hurt:0)&&s.tick%(p.perk==='medic'?medic?3:4:medic?trades.medic.own:12)===0)p.hp=Math.min(100,p.hp+1)
  // No room to swing a club in a cabin.
  this.handle(p,c,!!seat?.bag||cabined(seat,p))
 }
 // Which weapon it is. strapped: seated in an open craft, with no room to
 // swing a club. Nobody fires a shoulder tube from a vehicle, a seat or a
 // harness. False when there is nothing else to hold.
 private choose(p:Player,c:Command,strapped:boolean){
  const aboard=!!(p.vehicle||p.seat||p.rig&&p.rig.phase!=='spent')
  const n=p.gear.length,club=(i:number)=>{const w=weapons[p.gear[i].name];return strapped&&w.kind==='melee'||aboard&&!!w.afoot}
  if(c.cycle||c.slot!==undefined){
   let i=c.slot??(p.slot+(c.cycle??0)+n)%n
   if(c.slot===undefined)for(let k=1;k<n&&club(i);k++)i=(i+(c.cycle!<0?-1:1)+n)%n
   if(i!==p.slot&&p.gear[i]&&!club(i)){p.slot=i;p.reload=0;this.fx('pickup',p,p.gear[i].name)}
  }
  if(club(p.slot)&&!p.strike){
   const usable=p.gear.findIndex((a,i)=>!club(i)&&a.name!==imager.name&&(a.ammo||a.reserve)),i=usable<0?p.gear.findIndex((_,i)=>!club(i)):usable
   if(i<0)return false
   p.slot=i;p.reload=0
  }
  return true
 }
 // The weapon in a player's hands: switching, reloading, firing and throwing.
 private handle(p:Player,c:Command,strapped=false){
  if(!this.choose(p,c,strapped))return
  const loot=p.gear[p.slot],w=weapons[loot.name],lens=loot.name===imager.name
  // Nobody keeps it to their eye while something has hold of them, or with both hands in a shove.
  if(lens&&(p.held||p.brace?.busy))p.aim=false
  p.idle=!p.speed&&!(lens&&p.aim)&&destitute(p)&&!this.awake.some(m=>m.hp>0&&m.inside===p.inside&&dist(m,p)<search.clear&&Math.abs(m.y-p.y)<4)?p.idle+dt:0
  if(p.idle>=search.time){
   p.idle=0
   const found=turnUp(p)
   if(found)this.fx('pickup',p,'Found:'+found.name)
  }
  if(lens){this.view(p,c);return}
  // A shove takes both hands: a reload waits for it.
  if(p.brace?.busy)return
  // A tube-fed weapon can fire whatever is already loaded.
  if(p.reload>0&&w.feed&&c.fire&&loot.ammo>0)p.reload=0
  if(p.reload>0){
   p.reload=decay(p.reload)
   if(!p.reload){
    const n=Math.min(w.feed?1:w.mag,w.mag-loot.ammo,loot.reserve);loot.reserve-=n;loot.ammo+=n
    if(w.feed&&loot.ammo<w.mag&&loot.reserve){p.reload=w.reload;this.fx('reload',p,loot.name)}
   }
  }else if((c.reload||!loot.ammo&&!(launcher(loot.name)&&p.cooldown>w.delay-stays))&&loot.reserve&&loot.ammo<w.mag){
   p.reload=w.reload;this.fx('reload',p,loot.name)
  }else if(c.fire&&!p.cooldown&&loot.ammo>0){
   p.cooldown=w.delay
   loot.ammo--
   this.shoot(p,w,loot.name,!!c.assist)
   // The last of a thrown stock is still in the hand until it is let go, and a
   // spent tube until the shot is over.
   if(!(p.strike&&thrown(w))&&!w.single)this.discard(p,p.slot)
  }
 }
 // Something used up for good leaves the player's gear, but never the last weapon in it.
 private discard(p:Player,i:number){
  const a=p.gear[i],held=i===p.slot,single=weapons[a?.name]?.single&&held
  if(!a||a.ammo||a.reserve||weapons[a.name].reload&&!weapons[a.name].single||!p.gear.some(g=>g!==a&&g.name!==imager.name))return
  p.gear.splice(i,1)
  if(i<p.slot)p.slot--
  p.slot%=p.gear.length
  // After a spent tube a gun that fires, or at least something of use.
  const able=(k:Item)=>k.name!==imager.name&&!!(k.ammo||k.reserve),next=single?p.gear.find(k=>able(k)&&supplied(weapons[k.name]))??p.gear.find(able):undefined
  if(next)p.slot=p.gear.indexOf(next)
  // The hands go on to a weapon.
  else if(held&&p.gear[p.slot].name===imager.name)p.slot=(p.slot+1)%p.gear.length
 }
 // ---- The thermal imager ----
 /** Whether it is at this player's eye, with its screen on or dark. */
 raised(p:Player){
  if(!p.aim||p.hp<=0||p.gear[p.slot]?.name!==imager.name)return false
  const v=p.vehicle?this.state.vehicles.find(a=>a.id===p.vehicle):undefined
  return armed(p,v)&&!gunning(p,v)
 }
 /** Whether what this player sees is its picture. */
 looking(p:Player){return this.raised(p)&&p.gear[p.slot].ammo>0}
 // In the hands: Fire turns its greys round, once a press.
 private view(p:Player,c:Command){
  const l=p.lens!
  if(this.looking(p)&&c.fire&&!l.trigger){l.black=!l.black;this.fx('reload',p,'Payload')}
  l.trigger=!!c.fire
 }
 // Looking uses its battery up. In the seat of a working motor vehicle, or by
 // a charging pad that has power, it fills again. Every page of a shared run
 // does this for its own player, in coarse steps, so that they agree.
 private power(p:Player){
  const own=p.gear.find(g=>g.name===imager.name)
  if(!own)return
  const l=p.lens??={spent:0},on=this.looking(p),whole=imager.last*imager.step/100,full=weapons[imager.name].mag
  if(on&&!l.on)this.fx('reload',p,'Payload')
  l.on=on
  if(on)l.spent+=dt
  // Not at the eye: it would come on, go flat and come on again.
  else if(!this.raised(p)&&this.plugged(p))l.spent=Math.max(own.ammo<full?-whole:0,l.spent-dt*imager.last/imager.refill)
  if(Math.abs(l.spent)<whole-1e-6)return
  own.ammo-=Math.sign(l.spent)*imager.step
  l.spent=0
  if(!own.ammo)this.fx('pickup',p,'Note:The thermal imager is flat. '+(this.plugged(p)?'It charges once you lower it':'Any motor vehicle charges it'))
 }
 /** Whether what they sit in or stand by would charge it. */
 plugged(p:Player){
  const id=p.vehicle||p.seat,v=id&&this.state.vehicles.find(a=>a.id===id)
  if(v)return v.hp>0&&!motorless.has(v.name)
  return !p.inside&&this.chargers.some(c=>Math.hypot(c.x-p.x,c.z-p.z)<service.padReach&&Math.abs(c.y-p.y)<1.5&&this.powered(c))
 }
 // What the creatures' minds (src/creatures) may ask and do.
 readonly arena:Arena=this.stage()
 private stage():Arena{
  // eslint-disable-next-line @typescript-eslint/no-this-alias
  const sim=this
  return {
   dt,
   get tick(){return sim.state.tick},
   get hours(){return sim.state.hours},
   get temper(){return sim.temper()},
   get carry(){return sim.state.pace?.lull??1},
   get players(){return Object.values(sim.state.players)},
   get awake(){return sim.awake},
   get corpses(){return sim.corpses},
   get vehicles(){return sim.state.vehicles},
   find:id=>id?{player:sim.state.players[id],zombie:sim.awake.find(m=>m.id===id),vehicle:sim.state.vehicles.find(v=>v.id===id)}:{},
   room:id=>sim.rooms.get(id),
   visible:(a,b)=>sim.visible(a,b),
   ground:(x,z,y)=>sim.ground(x,z,y),
   support:(x,z,y)=>sim.support(x,z,y),
   solid:(x,y,z)=>sim.solid(x,y,z),
   blocked:(x,z,r)=>sim.blocked(x,z,r),
   water:(x,z)=>sim.water(x,z),
   mired:m=>!!sim.state.foam?.length&&sim.inFoam(m),
   fenced:(m,x,z)=>!!sim.state.lines?.length&&sim.fenced(m,x,z),
   gap:hullGap,
   floor:lobbyY,
   push(p,dx,dz){p.y=Math.max(p.y,sim.move(p,dx,dz))},
   capsize(v,p){
    if(p.vehicle!==v.id)return
    if(p.carry&&!fitted(v,'drybag'))sim.sink(p)
    sim.exit(p,v);sim.fx('crash',v,'Capsized')
   },
   decks:roof=>roof===countyGarage||!!parkingRoom(roof),
   route(m,p){const way=sim.garageWay(m,p)??sim.rampWay(m,p);return way&&{x:way[0],z:way[1]}},
   walk(m,dx,dz){
    const x=m.x,z=m.z,d=Math.hypot(dx,dz)
    m.y=sim.move(m,dx,dz)
    return d?Math.min(1,Math.hypot(m.x-x,m.z-z)/d):1
   },
   stride(m,dx,dz,r){
    const x0=m.x,z0=m.z,d=Math.hypot(dx,dz)
    // Trees and lamp posts still stand in its way; it goes round them.
    const crowd=(x:number,z:number)=>{let worst=0;for(const o of sim.postsNear(x,z,r+1))if(Math.abs(o.y-m.y)<2.5)worst=Math.max(worst,r*.55+o.r-Math.hypot(x-o.x,z-o.z));return worst}
    const deck=(x:number,z:number)=>Math.abs(sim.ground(x,z,m.y)-m.y)<1.1
    const free=(x:number,z:number)=>within(x,z,sim.boundary)&&(!sim.blocked(x,z,r)||sim.blocked(x0,z0,r)&&!sim.blocked(x,z,.35))&&!sim.wet(x,z)&&deck(x,z)&&crowd(x,z)<=crowd(m.x,m.z)
    if(dx&&dz&&free(x0+dx,z0+dz)){m.x+=dx;m.z+=dz}
    else{
     if(dx&&free(x0+dx,m.z))m.x+=dx
     if(dz&&free(m.x,z0+dz))m.z+=dz
     if(m.x===x0&&m.z===z0&&d)for(const s of [1,-1]){
      const u=x0-dz*s,v=z0+dx*s
      if(free(u,v)){m.x=u;m.z=v;break}
     }
    }
    m.y=sim.ground(m.x,m.z,m.y)+mallRise(m.x,m.z)
    return d?Math.min(1,Math.hypot(m.x-x0,m.z-z0)/d):1
   },
   hurt(p,damage,m,name=m.kind){
    if(p.hp<=0)return
    p.hp=Math.max(0,p.hp-damage);p.hurt=4
    sim.fx('hurt',p,name)
   },
   nudge(p,x,z){sim.move(p,x,z)},
   fling(p,x,z,up=0){
    if(p.vehicle)return
    p.flung={x,z}
    if(up&&!p.held)p.vy=Math.max(p.vy,up)
   },
   hold(p,m,at,ledge){
    if(p.held?.by!==m.id)p.held={by:m.id,at,grip:0,until:0}
    p.held.at={x:at.x,y:at.y,z:at.z};p.held.until=sim.state.tick+3
    if(ledge)p.held.ledge=true
   },
   release(p){delete p.held},
   topple(p,x,z){delete p.held;delete p.flung;sim.leap(p,at(p),p.yaw,x,.5,z)},
   crowd:(x,z,r)=>sim.state.zombies.filter(o=>o.hp>0&&!o.inside&&Math.abs(o.x-x)<=r&&Math.abs(o.z-z)<=r&&dist(o,{x,z})<=r),
   howl(m){sim.fx('howl',m,'howler');sim.sighted(m)},
   wreck(v,amount,by){const q=by??sim.state.players[v.driver]??Object.values(sim.state.players)[0];if(!q)return;const m=sim.bigOneBy(v);sim.wreck(v,q,amount,'beast',m&&{at:m,by:'body',up:1})},
   budge:(v,dx,dz)=>sim.budge(v,dx,dz),
   alarm(v){
    if(v.hp<=0||v.driver||v.alarmed||!alarmed.has(v.name))return
    v.alarmed=true
    sim.sound('car:'+v.id,'car',v,{...at(v),y:v.y+1})
   },
   smash(x,z,r,amount){
    const broke:string[]=[]
    for(const b of sim.propsNear(x,z,r)){
     if(dist(b,{x,z})>r+Math.max(b.hu,b.hv))continue
     sim.wearProp(b,amount)
     if(sim.brokenSet.has(b.id))broke.push(b.kind)
    }
    return broke
   },
   slay(o){
    if(o.hp<=0)return
    o.hp=0;o.dead=dt;o.reaction='blast'
    sim.fx('death',o,o.kind);delete sim.state.sightings?.[o.id]
   },
   consume(o){o.hp=0;o.dead=Math.max(o.dead,dt);o.flesh=0},
   spawn(a,inside,kind,mother){
    const m=sim.spawn(a,inside,kind,true)
    if(mother)m.mother=mother.id
    return m
   },
   spared:o=>sim.spared(o),
   rouse(o,a,seconds){
    if(!o.alert)sim.stale=true
    o.alert=Math.max(o.alert,seconds);o.tx=a.x;o.tz=a.z;delete o.meal
   },
   slick(a,r,seconds,kind){
    const list=sim.state.slicks??=[]
    list.push({...at(a),id:sim.next(),r,left:seconds,kind})
    if(list.length>24)list.shift()
   },
   hurl(h){(sim.state.hurled??=[]).push({...h,id:sim.next(),age:0})},
   loot(id,name,a){
    if(!sim.state.pickups.some(k=>k.id===id))sim.state.pickups.push({...at(a),id,name,inside:''})
   },
   cue:(name,a)=>sim.fx('beast',{...at(a),id:a.id??''},name),
   sighted:m=>sim.sighted(m),
  }
 }
 // Speed and hearing for the hour: sharper after dark, duller in the heat.
 temper(){
  const h=this.state.hours%24
  return h>=20||h<5.5?horde.temper.night:h>=13&&h<17?horde.temper.heat:1
 }
 // ---- Species ----
 // A Gorger plows parked and driven cars aside, swats an aircraft hovering
 // within its reach, and shakes the street as it walks.
 private rampage(m:Zombie,target?:Player){
  const s=this.state
  const beat=s.tick+Number(m.id.slice(1))
  if(m.speed>.2&&beat%36===0)this.fx('step',m,'gorger')
  if(beat%330===0)this.fx('growl',m,'gorger')
  if(s.tick%15)return
  const size=build(m),g=girth(m),top=m.y+height(m)+1
  const blame=target??Object.values(s.players)[0]
  if(!blame)return
  for(const v of s.vehicles){
   if(v.hp<=0||Math.abs(v.x-m.x)>g+4||Math.abs(v.z-m.z)>g+4)continue
   const d=Math.hypot(v.x-m.x,v.z-m.z)
   if(aloft(v)){
    if(d<g+2.5&&v.y<top&&v.y>m.y-1){this.wreck(v,s.players[v.driver]??blame,20+(m.mass??0),'beast');this.fx('crash',v,'Swat',.8)}
    continue
   }
   if(d>g+1.6)continue
   this.wreck(v,s.players[v.driver]??blame,3+(m.mass??0)*.3,'beast',{at:m,by:'body',up:1})
   // Shoved aside, a little further the bigger it has grown.
   const push=.25*size.scale,ux=(v.x-m.x)/(d||1),uz=(v.z-m.z)/(d||1)
   this.budge(v,ux*push,uz*push)
  }
 }
 // Move a vehicle by hand, only where it could be driven: never into another
 // vehicle, a building, a tree or post, or off the land. Nor up against anybody
 // on foot: with a wall behind them they could never get out again.
 private budge(v:Vehicle,dx:number,dz:number){
  const k=vehicles[v.name],a={x:v.x+dx,y:v.y,z:v.z+dz}
  if(k.water||v.bag||aloft(v))return false
  for(const p of Object.values(this.state.players)){
   if(p.hp<=0&&!p.down||p.vehicle||p.seat||p.inside||p.roof||!sameLevel(p,v)||Math.abs(p.x-a.x)>7||Math.abs(p.z-a.z)>7)continue
   const gap=hullGap({...v,...a},p.x,p.z)
   if(gap<walker+.15&&gap<hullGap(v,p.x,p.z))return false
  }
  if(this.state.vehicles.some(o=>o!==v&&sameLevel(o,v)&&dist(o,a)<k.r+vehicles[o.name].r&&dist(o,a)<dist(o,v)))return false
  if(this.freeway&&freewayStops(v,a.x,a.z,Math.min(k.r,1.7)))return false
  if(this.blocked(a.x,a.z,k.r)||this.wet(a.x,a.z)||this.sweep(v,dx,dz,k.r)||this.snag(a.x,a.z,k.r*.5,v.y)>this.snag(v.x,v.z,k.r*.5,v.y))return false
  v.x=a.x;v.z=a.z
  if(this.freeway&&freewayFloor(v.x,v.z)!==undefined)v.y=this.ground(v.x,v.z,v.y)
  return true
 }
 // A Heavy walked into a vehicle in its way leans into it and shoves it
 // aside, at a little under its walking pace.
 private barge(m:Zombie,step:number,target?:Player){
  const s=this.state,ux=Math.sin(m.yaw),uz=-Math.cos(m.yaw)
  const ahead={x:m.x+ux*.55,z:m.z+uz*.55}
  const v=s.vehicles.find(o=>o.hp>0&&sameLevel(m,o)&&!fitted(o,'armor')&&!aloft(o)&&Math.abs(o.x-m.x)<7&&Math.abs(o.z-m.z)<7&&hullGap(o,ahead.x,ahead.z)<walker+.15)
  if(!v)return false
  // Pushed along its heading and a little off to the side, as a body
  // shoulders past a car rather than straight through it.
  const off=Math.sign(((v.x-m.x)*uz-(v.z-m.z)*ux)||1)*.35
  const push=step*.8
  if(!this.budge(v,(ux-uz*off)*push,(uz+ux*off)*push))return false
  if((s.tick+Number(m.id.slice(1)))%45===0){
   this.fx('crash',v,'Shove',.25)
   const blame=s.players[v.driver]??target??Object.values(s.players)[0]
   // No alarm goes off for nothing in the first minute, while the opening holds.
   if(blame&&(m.alert||s.deal===undefined||s.tick>3600))this.wreck(v,blame,1,'blow',{at:m,by:'body',up:.9})
  }
  return true
 }
 // Rare infected a player can see: within range, in the open or in the same
 // room, with a clear line between them. Drowned only count once surfaced.
 private spot(players:Player[]){
  for(const m of this.awake){
   if(m.hp<=0||!special.has(m.kind))continue
   if(m.kind==='drowned'&&m.y<swimY-1)continue
   for(const p of players){
    if(p.hp<=0||p.inside!==m.inside||Math.abs(p.x-m.x)>sighting.seen||Math.abs(p.z-m.z)>sighting.seen||dist(p,m)>sighting.seen)continue
    if(!m.inside&&!this.visible(eye(p),{...at(m),y:m.y+Math.min(2,height(m)*.7)},p.roof))continue
    this.sighted(m);break
   }
  }
 }
 // Mark where a rare infected was last seen or heard, somewhere within
 // sighting.blur of the true spot. A Brood is marked at its lobby's door.
 sighted(m:Zombie){
  const s=this.state,at=m.inside?this.rooms.get(m.inside)?.door??m:m
  const all=s.sightings??={},was=all[m.id]
  // Still inside the last circle: keep it where it is, only fresher.
  if(was&&Math.hypot(was.x-at.x,was.z-at.z)<sighting.blur){was.tick=s.tick;return}
  const a=this.random()*Math.PI*2,r=this.random()*sighting.blur
  all[m.id]={kind:m.kind,x:at.x+Math.cos(a)*r,z:at.z+Math.sin(a)*r,tick:s.tick}
 }
 // Brood nests at the back of a lobby, one per few districts' worth of
 // lobbies; Drowned spread through open water away from the shore.
 private *placeDepths(shift=0):Generator<void,void>{
  const s=this.state,scale=outbreaks[s.setup?.horde??'heavy']?.scale??1
  // Dealt from a shuffled city, none lies in wait beside the start.
  const from=Object.values(s.players)[0],lobbies=this.access.filter(a=>a.name==='Lobby'&&!(shift&&from&&dist(from,a.door)<150))
  const nests=Math.max(1,Math.round(s.sectors.length/species.brood.every))
  for(let i=0;i<nests&&lobbies.length;i++){
   const a=lobbies[(Math.floor((i+.5)*lobbies.length/nests)+shift)%lobbies.length]
   // At the back of the lobby, away from the street door on its +z side.
   const at=offset(a,0,a.d*.32)
   const m=this.spawn({...at,y:lobbyY(a,at.z)},a.id,'brood')
   m.yaw=Math.PI;m.birth=6
  }
  // Open water: points with water all round them, spread along the lake.
  const spots:Pos[]=[]
  for(const poly of this.world.water??[]){
   let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity
   for(const [x,z] of poly){x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z)}
   for(let x=x0+20;x<x1;x+=45){
    yield
    for(let z=z0+20;z<z1;z+=45)
    if([[0,0],[8,0],[-8,0],[0,8],[0,-8]].every(([dx,dz])=>this.water(x+dx,z+dz)))spots.push({x,y:swimY-species.drowned.deep,z})
   }
  }
  const count=Math.min(spots.length,Math.round(species.drowned.lake*Math.sqrt(scale)))
  for(let i=0;i<count;i++)this.spawn(spots[Math.floor((i+.5)*spots.length/count)],'','drowned')
 }
 // A few of each rare kind, spread through the districts away from the start.
 private placeSpecies(shift=0){
  const s=this.state,start=Object.values(s.players)[0]
  const scale=outbreaks[s.setup?.horde??'heavy']?.scale??1
  s.sectors.forEach((sec,n)=>{
   const kinds:Kind[]=[],i=n+shift
   if(i%species.gorger.every===2)kinds.push('gorger')
   if(i%species.howler.every===0)for(let n=0;n<(scale>=4?2:1);n++)kinds.push('howler')
   if(i%species.spire.every===1)for(let n=0;n<(scale>=6?2:1);n++)kinds.push('spire')
   kinds.forEach((kind,j)=>{
    const a=(i*2.39+j*1.7)%(Math.PI*2),r=30+((i*37+j*53)%60)
    const at=this.free(sec.x+Math.cos(a)*r,sec.z+Math.sin(a)*r,.8)
    if(start&&dist(start,at)<120)return
    this.spawn(at,'',kind)
   })
  })
 }
 // A calm body near a fallen one goes to it and feeds. search: whether to look
 // for a new meal this step.
 private feed(m:Zombie,elapsed:number,search:boolean,reach=horde.corpse.reach,eat=horde.corpse.eat,hungry=false){
  if(m.alert&&!hungry)return false
  let body=m.meal?this.corpseIds.get(m.meal):undefined
  if(m.meal&&!body)delete m.meal
  if(!body&&search){
   let best=reach**2
   for(const c of this.corpses){
    if(c.inside!==m.inside||Math.abs(c.y-m.y)>2)continue
    const d=(c.x-m.x)**2+(c.z-m.z)**2
    if(d<best){best=d;body=c}
   }
   if(body)m.meal=body.id
  }
  if(!body)return false
  const d=dist(m,body)
  m.yaw=Math.atan2(body.x-m.x,m.z-body.z)
  if(d>.85){
   m.speed=(m.kind==='gorger'?1.2:.7)*this.temper()
   const step=Math.min(d-.8,m.speed*elapsed)
   m.y=this.move(m,Math.sin(m.yaw)*step,-Math.cos(m.yaw)*step)
   return true
  }
  m.speed=0
  const bite=Math.min(body.flesh??1,eat*elapsed)
  body.flesh=(body.flesh??1)-bite
  // A Gorger grows with what it eats.
  if(m.kind==='gorger'&&(m.mass??0)<species.gorger.maxMass){m.mass=(m.mass??0)+bite;m.hp+=species.gorger.perBody*bite}
  // Tearing at the body now and then; a Gorger's is heard down the street.
  if(!m.attack&&this.random()<elapsed*.7){m.attack=1.26;if(m.kind==='gorger')this.fx('growl',m,'gorger-eat')}
  return true
 }
 // Chasing a player on a low roof: head for the pile under them, or start one
 // where the wall stops this body. True once it has joined a pile.
 private climbTo(m:Zombie,p:Player){
  const k=horde.pile
  if(!p.roof||p.vehicle||m.inside||m.roof||m.kind==='crawler'||m.kind==='gorger'||m.kind==='spire')return false
  const rise=p.y-m.y
  if(rise<1.6||rise>k.max)return false
  const piles=this.state.piles??=[]
  const near=piles.find(a=>a.target===p.id&&Math.abs(a.y-m.y)<1&&dist(a,m)<20)
  if(near&&dist(near,m)>1.4){m.tx=near.x;m.tz=near.z;return false}
  let pile=near
  if(!pile){
   if(Math.hypot(p.x-m.x,p.z-m.z)>20)return false
   const toward=Math.atan2(p.x-m.x,m.z-p.z),ahead=offset(m,toward,.8)
   if(!this.blocked(ahead.x,ahead.z,.3))return false
   // Only the wall of the player's own roof: its top must be where they stand.
   const beyond=offset(m,toward,1.6),top=this.support(beyond.x,beyond.z,p.y+.5)
   if(top.inside||Math.abs(top.y-p.y)>1)return false
   pile={id:this.next(),target:p.id,x:m.x,y:m.y,z:m.z,height:0,next:0,count:0}
   piles.push(pile)
  }
  if(pile.count>=k.cap)return false
  m.pile=pile.id;m.rank=this.state.tick+m.phase;m.climb=1;m.speed=0;pile.count++
  calmDown(m)
  delete m.meal
  return true
 }
 // Piles rise a body at a time toward the edge; once within reach the one on
 // top climbs onto the roof. A pile falls apart when its player leaves.
 private climbing(){
  const s=this.state,piles=s.piles,k=horde.pile
  if(!piles?.length)return
  const groups=new Map<string,Zombie[]>()
  for(const m of this.awake)if(m.pile&&m.hp>0){const g=groups.get(m.pile);if(g)g.push(m);else groups.set(m.pile,[m])}
  for(let i=piles.length-1;i>=0;i--){
   const pile=piles[i],p=s.players[pile.target],members=(groups.get(pile.id)??[]).sort((a,b)=>(a.rank??0)-(b.rank??0))
   const rise=p?p.y-pile.y:0
   const held=!!p&&p.hp>0&&!p.vehicle&&!!p.roof&&rise>1.2&&rise<=k.max+.5&&Math.hypot(p.x-pile.x,p.z-pile.z)<25
   if(!held||!members.length){
    // It comes down: the ones on top drop, and take a moment to find their feet.
    let falling=false
    for(const m of members){
     if(m.y>pile.y+.6)m.stun=.4
     if(m.y>pile.y+.02){m.y=Math.max(pile.y,m.y-6*dt);m.speed=0;falling=true;continue}
     delete m.pile;delete m.rank;m.y=pile.y;m.climb=0
    }
    if(!falling)piles.splice(i,1)
    continue
   }
   pile.count=members.length
   pile.height+=clamp(Math.min(members.length*k.body,rise)-pile.height,-2*k.rate*dt,k.rate*dt)
   const toward=Math.atan2(p.x-pile.x,pile.z-p.z)
   clamber(members,pile,toward,dt)
   pile.next=Math.max(0,pile.next-dt)
   const top=pile.height+k.reach>=rise&&!pile.next?topmost(members,pile):undefined
   if(top){
    let spot:Pos|undefined
    for(const d of [1,1.6,2.4,3.2]){
     const q=offset(pile,toward,d),t=this.support(q.x,q.z,p.y+.5)
     if(!t.inside&&Math.abs(t.y-p.y)<.6){spot={x:q.x,y:t.y,z:q.z};break}
    }
    spot??={...offset(p,toward+Math.PI,1),y:p.y}
    Object.assign(top,spot,{roof:p.roof,climb:.5,alert:Math.max(top.alert,10),tx:p.x,tz:p.z})
    delete top.pile;delete top.rank
    pile.next=k.climb
    this.fx('growl',top,top.kind)
   }
  }
 }
 // At dusk part of the most crowded district sets off for its neighbour.
 private migrate(){
  const s=this.state,k=horde.trek,day=Math.floor(s.hours/24)
  if(s.hours%24<k.hour||(s.migrated??-1)>=day)return
  s.migrated=day
  let from=-1
  s.sectors.forEach((a,i)=>{if(a.count>0&&(from<0||a.count>s.sectors[from].count))from=i})
  if(from<0)return
  const source=s.sectors[from]
  const to=s.sectors.filter(a=>a!==source).reduce((a,b)=>dist(b,source)<dist(a,source)?b:a)
  const pool=s.zombies.filter(m=>m.hp>0&&!m.inside&&!parkingRoom(m.roof)&&!m.alert&&!m.pile&&!special.has(m.kind)&&this.district(m)===from)
  pool.sort((a,b)=>dist(a,source)-dist(b,source))
  const scale=outbreaks[s.setup?.horde??'heavy']?.scale??1
  const n=Math.min(Math.round(k.max*scale),Math.ceil(pool.length*k.share))
  for(const m of pool.slice(0,n)){
   m.trek={x:to.x+(this.random()-.5)*30,z:to.z+(this.random()-.5)*30}
   delete m.meal
  }
  if(n){this.stale=true;this.fx('pickup',{...to,id:'herd'},'Herd '+source.name+' / '+to.name)}
 }
 private court=new CourtPursuit((x,z,r)=>this.blocked(x,z,r))
 private corpses:Zombie[]=[]
 private corpseIds=new Map<string,Zombie>()
 // Where to walk next to reach someone in a garage, or to leave one after them.
 private garageWay(m:Zombie,target:Player):[number,number]|undefined{
  const parking=parkingRoom(m.roof),site=parking??parkingRoom(target.roof)
  if(site)return !m.roof||parking?parkingPursuit(site,m,target,this.ground):undefined
  if(target.roof===countyGarage?!m.roof&&dist(m,this.rooms.get(countyGarage)!)<75||m.roof===countyGarage:m.roof===countyGarage&&!target.roof&&!target.inside)
   return garagePursuit(m,target)
  // Up onto a raised lawn, or down off it.
  if(!m.roof&&!m.inside&&!target.roof&&!target.inside&&!!lawnRise(m.x,m.z)!==!!lawnRise(target.x,target.z)&&dist(m,target)<75)
   return garagePursuit(m,target)
 }
 // The way a creature takes along the freeway, up a ramp or round a wall, when
 // someone is well above or below it. Worked out afresh a few times a second.
 private rampWay(m:Zombie,target:Player):[number,number]|undefined{
  if(!this.freeway||m.roof||m.inside||m.wall||target.roof||target.inside)return
  const tick=this.state.tick
  let known=this.ramps.get(m)
  // Once on its way it keeps to it until it is level, not just near the top.
  if(Math.abs(target.y-m.y)<(known?.way&&known.target===target.id?.7:2.2)){this.ramps.delete(m);return}
  if(!known||known.target!==target.id||Math.abs(tick-known.tick)>=24)
   this.ramps.set(m,known={target:target.id,tick,way:(this.routes??=freewayRoutes(this))(m,target)})
  return known.way
 }
 private ramps=new WeakMap<Zombie,{target:string,tick:number,way?:[number,number]}>()
 // The tick until which one that struck a passing vehicle has no blow left.
 private spent=new WeakMap<Zombie,number>()
 // A blow lands on someone, or on what they are in.
 private land(m:Zombie,target:Player){
  const v=this.state.vehicles.find(a=>a.id===(target.vehicle||target.seat)),mass=m.mass??0
  this.fx('blow',m,v&&!v.bag?'car':'hit')
  // A basket's rim is no cabin: they reach over it for whoever is inside.
  if(v&&!v.bag)this.wreck(v,target,m.kind==='gorger'?30+2*mass:m.kind==='heavy'?14:4,m.kind==='gorger'||m.kind==='heavy'?'beast':'blow',{at:m,by:'body',up:.9})
  else{
   target.hp=Math.max(0,target.hp-(m.kind==='gorger'?species.gorger.hit+species.gorger.hitGrow*mass:m.kind==='heavy'?23:9))
   target.hurt=4
   this.fx('hurt',target,m.kind)
   this.cling(m,target)
  }
 }
 // A walker that takes hold with both hands, or a runner that lands on someone,
 // hangs on for a moment while the others come. Only of someone on their own feet
 // who can bear it, not with others beside them already, nor just after they were
 // let go, and never twice in a row. Tearing free ends it, and so does shooting
 // whoever it is, or the first blow that leaves them with little (`input`).
 private clings=new Map<string,{by:string;tick:number}>()
 clung(p:Player){
  const h=p.held
  let c=this.clings.get(p.id)
  // Loaded, or taken over from a friend, in the middle of one: the hold itself says when it began.
  if(h&&c?.by!==h.by&&this.awake.some(m=>m.id===h.by&&(m.kind==='shambler'||m.kind==='runner')))this.clings.set(p.id,c={by:h.by,tick:h.until-events.grip.time*60})
  return !!c&&h?.by===c.by&&this.state.tick-c.tick<events.grip.time*60+2
 }
 private cling(m:Zombie,p:Player){
  const {tick}=this.state,k=events.grip
  if(p.held||p.vehicle||p.seat||p.rig&&p.rig.phase!=='spent'||p.hp<=k.least||m.kind!=='shambler'&&m.kind!=='runner'||!this.pacing?.grips(styleOf(m),p,tick-(this.clings.get(p.id)?.tick??-1e9)))return
  this.clings.set(p.id,{by:m.id,tick})
  p.held={by:m.id,at:at(p),grip:0,until:tick+k.time*60}
 }
 private think(m:Zombie,players:Player[],i:number){
  if(m.hp<=0){const was=m.dead;m.dead+=dt;this.tumble(m,was);return}
  const s=this.state
  const mind=mindOf(m)
  if(mind){
   m.beast??=makeBeast(m.id)
   m.hit=decay(m.hit);m.alert=decay(m.alert)
   // Brought up along the streets by the pace, until it is there.
   if(this.pacing?.leads(m))return
   if(mind.think(this.arena,m,players))return
  }
  if(m.climb>0){m.climb=decay(m.climb);m.speed=0;return}
  if(m.shove)this.slide(m)
  if(m.stun&&!(m.stun=decay(m.stun)))delete m.stun
  // Going down with its legs shot away, or on one knee, it does nothing else.
  if(m.topple||m.act==='knee'){m.hit=decay(m.hit);m.alert=decay(m.alert)}
  if(m.topple){m.speed=0;if(!(m.topple=decay(m.topple)))delete m.topple;return}
  if(m.act==='knee'){m.speed=0;if((m.left=decay(m.left??0))<=0)calmDown(m);return}
  if(m.sway&&!(m.sway=Math.max(0,m.sway-60*dt)))delete m.sway
  if(m.reel&&!m.hit&&!m.stun)delete m.reel
  if(m.shout)m.shout=decay(m.shout)
  // Whoever has hold of somebody keeps its arms round them and tugs, till that is over.
  const grip=this.clings.size&&players.some(p=>this.clings.get(p.id)?.by===m.id&&this.clung(p))?spell(m.kind)-blowAt(m)-.14:0
  m.attack=grip&&m.attack<=grip+.02?grip-.05*(1-Math.cos(s.tick*.31+i)):decay(m.attack)
  m.hit=decay(m.hit);m.alert=decay(m.alert)
  if(m.drawn)m.drawn=decay(m.drawn)
  // Shot or knocked back before the blow: it comes to nothing. A Heavy shrugs
  // off all but what makes it stagger.
  if(m.blow&&((m.stun??0)>reels||m.hit&&m.kind!=='heavy')){delete m.blow;m.attack=0}
  // Something far off has its mind, until that is over, something rouses it or
  // somebody comes right up to it: then those round it turn as well.
  if(m.act==='heed'){
   if(!this.spared(m)&&players.some(p=>p.hp>0&&p.inside===m.inside&&dist(p,m)<heedless(s,p)&&Math.abs(p.y-m.y)<4))m.alert=Math.max(m.alert,9)
   if(m.alert||m.hit||m.stun||(m.left=decay(m.left??0))<=0)calmDown(m)
   else{
    // Right up against a car that sounds it beats on it, as long as it does.
    if(m.blow&&m.attack<=spell(m.kind)-blowAt(m)){delete m.blow;this.fx('blow',m,'car')}
    if(!m.attack&&(s.tick+i*17)%75===0&&s.lures?.length){
     const l=s.lures.find(l=>l.kind==='car'&&dist(l,m)<3.6),v=l&&s.vehicles.find(v=>'car:'+v.id===l.id)
     if(v&&hullGap(v,m.x,m.z)<1.3){m.attack=spell(m.kind);m.blow=true}
    }
    const turn=Math.atan2(m.tx-m.x,m.z-m.tz)-m.yaw
    m.speed=0
    if(m.left!<.9)m.yaw+=clamp(Math.atan2(Math.sin(turn),Math.cos(turn)),-3.4*dt,3.4*dt)
    this.ease(m)
    return
   }
  }
  let distance=Infinity,target:Player|undefined,contact=false
  for(const p of players){
   if(p.hp<=0||p.inside!==m.inside)continue
   const d=dist(p,m)
   // A closer player on another deck or behind a wall cannot block
   // contact with a reachable player. Preserve nearest pursuit otherwise.
   if(contact&&d>=distance)continue
   const ride=p.vehicle||p.seat
   const car=ride&&d<8?s.vehicles.find(v=>v.id===ride):undefined
   // A player on a roof is out of reach unless this body has climbed up too.
   const big=m.kind==='gorger'?girth(m)*.8:0
   const reach=(car?hullGap(car,m.x,m.z)<.9+big:!p.vehicle&&d<1.56+big+this.leans(m,p))&&(!p.roof||!!m.roof||!!parkingRoom(p.roof))&&(ride?sameLevel(p,m):Math.abs(p.y-m.y)<2.3)
   const touch=reach&&(!!m.inside||this.visible({...at(m),y:m.y+1},{...at(p),y:p.y+1}))
   if(touch||(!contact&&d<distance)){distance=d;target=p;contact=touch}
  }
  // The hand or the teeth arrive: on whoever is still there.
  if(m.blow&&m.attack<=spell(m.kind)-blowAt(m)){
   delete m.blow
   if(contact&&target&&Math.abs(aside(m,target))<front)this.land(m,target);else this.fx('blow',m,'miss')
  }
  if(m.act&&!target)calmDown(m)
  if(m.inside&&m.alert&&!target){
   const a=this.rooms.get(m.inside)!
   // Something loud on the floor keeps them in the room, whoever has left it.
   const kept=(m.drawn??0)>1,d=kept?{x:m.tx,z:m.tz}:{x:a.x,z:a.z+a.d/2-.68}
   if(kept&&dist(d,m)<.55)m.speed=0
   else if(dist(d,m)<.55){
    // Out through the door on its own feet, where the pace of a run sees to that.
    if(s.pace){
     if(!this.director().leaves(m,a)){m.speed=0;return}
    }else{
     Object.assign(m,a.door,{inside:'',climb:1+m.phase*.12})
     m.yaw=Math.atan2(m.tx-m.x,m.z-m.tz)
    }
    this.fx('crash',{...a.door,id:m.id},'Breach')
   }else{
    const to=Math.atan2(d.x-m.x,m.z-d.z),turn=Math.atan2(Math.sin(to-m.yaw),Math.cos(to-m.yaw))
    m.yaw+=clamp(turn,-15*dt,15*dt);m.speed=2.35
    m.y=this.move(m,Math.sin(to)*dt*m.speed,-Math.cos(to)*dt*m.speed)
   }
   return
  }
  // A Gorger goes for the dead unless a player is close or it is being hurt.
  if(m.kind==='gorger'&&!(target&&distance<14)&&!m.hit&&this.feed(m,dt,(s.tick+i)%30===0,species.gorger.reach,species.gorger.eat,true)){this.rampage(m,target);return}
  // Calm wanderers update in coarser steps with distance: every other step
  // past 30 m (9 mm strides at their pace), twice a second past 180 m and once
  // a second past 300 m. Anything alerted or chasing runs every step.
  const parking=parkingRoom(m.roof)
  // A ramp can carry the pursuer beyond street hearing range, even
  // when the player is waiting at the mouth of the same garage.
  const sameDecks=parking&&target&&(target.roof===m.roof||
   (!target.roof&&!target.inside&&nearParkingGate(parking,target)))
  const calm=distance>30&&!m.alert&&!sameDecks,period=distance<=180?2:m.trek?.y!==undefined?6:distance>300?60:30
  if(calm&&(s.tick+i)%period!==0)return
  const elapsed=calm?period/60:dt
  let routed=false
  const keen=mercy(s,distance)*(1+company.senses*((s.crew??1)-1))*(s.pace?.lull??1)
  const active=target&&(m.alert||!this.spared(m)&&(sameDecks||distance<(target.vehicle?this.hushed.get(target.id)??89:(target.speed>5?48:31)*(dull(m)?dullness:1))*keen*minding(s,m,target.vehicle?9:target.speed)))
  // One with its mind on a lure has yet to see you.
  if(active){if(!turned(m,distance))notice(m,distance)}
  else if(m.roused){if(m.act)calmDown(m);if(!target||distance>45)delete m.roused}
  if(target&&active){
   const known=(distance<31*keen||!!target.vehicle||target.speed>5)&&!turned(m,distance)
   if(known){m.tx=target.x;m.tz=target.z}
   // A runner is in the air before it is within arm's reach.
   const ready=!m.attack&&!m.hit&&!m.stun&&s.tick>=(this.spent.get(m)??0)&&Math.abs(aside(m,target))<front
   if(ready&&(contact||m.kind==='runner'&&distance<leaps&&!target.vehicle&&!target.seat&&!target.roof===!m.roof&&Math.abs(target.y-m.y)<1.2&&this.visible({...at(m),y:m.y+1},{...at(target),y:target.y+1}))&&(!this.pacing||this.pacing.turn(target))){
    m.attack=spell(m.kind);m.blow=true
    if(m.kind==='gorger'){this.fx('growl',m,'gorger-roar');this.sighted(m)}
    // What drives past within reach is struck as it goes by.
    const v=contact&&s.vehicles.find(a=>a.id===(target.vehicle||target.seat))
    if(v&&Math.abs(v.speed)>3){m.attack-=blowAt(m);delete m.blow;this.spent.set(m,s.tick+spell(m.kind)*60);this.land(m,target)}
   }
   if(contact){
    m.speed=0
    calmDown(m)
    if(!m.stun)m.yaw+=clamp(aside(m,target),-swivel(m)*dt,swivel(m)*dt)
    this.ease(m)
    return
   }
   nerve(m,s.tick,distance,dt,()=>this.visible({...at(m),y:m.y+1.4},{...at(target),y:target.y+1.4}))
   if(held(m)){
    // The head goes round first (src/bearing.ts), the body after it.
    m.speed=0
    if(m.act!=='notice'||m.left!<.35)m.yaw+=clamp(aside(m,target),-3.5*dt,3.5*dt)
    this.ease(m)
    return
   }
   // A Gorger on the hunt roars rather than growls, and is heard.
   if((s.tick+i*31)%411===0){this.fx('growl',m,m.kind==='gorger'?'gorger-roar':m.kind);if(m.kind==='gorger'&&dist(m,target)<sighting.heard)this.sighted(m)}
   const site=parking??parkingRoom(target.roof),way=this.garageWay(m,target)
   if(way){[m.tx,m.tz]=way;routed=!site}
   // Up a ramp or round a wall when the straight line is no way through.
   if(!site&&!routed&&this.freeway&&!m.roof&&!target.roof&&!m.climb){
    if((s.tick+i)%24===0){
     const way=(this.routes??=freewayRoutes(this))(m,target)
     if(way)m.way=way;else delete m.way
    }
    if(m.way){m.tx=m.way[0];m.tz=m.way[1]}
   }else if(m.way)delete m.way
   if(!known&&!routed&&!m.way&&!sameDecks){
    const left=dist(m,{x:m.tx,z:m.tz})
    // Told to wait where it is (src/pace.ts) it stands; at a noise or a light it
    // goes on shuffling. Either used to circle the spot as fast as it could turn.
    if(m.drawn){if(left<(m.speed>.31?.35:.8)){m.speed=left?.3:0;this.ease(m);return}}
    // Come to where it last knew of somebody, it looks about, then tries somewhere near.
    // Once it stands it stays, though the others push it a little way off.
    else if(left<(m.speed?.7+.25*m.speed:1.3)){
     if((s.tick+i*29)%110){m.speed=0;this.ease(m);return}
     m.tx=m.x+this.random()*14-7;m.tz=m.z+this.random()*14-7
    }
   }
   // Under a player on a low roof, join or start a climbing pile at the wall.
   if(!site&&!routed&&this.climbTo(m,target))return
  // Nobody on the way somewhere with all the others stops for a meal.
  }else if(!this.passing(m)&&!this.spared(m)&&m.trek?.y===undefined&&this.feed(m,elapsed,(s.tick+i)%240<elapsed*60)){
   return
  }else if(m.trek&&!m.inside){
   const {trek}=m,heard=trek.y!==undefined
   if(heard&&(s.tick+i)%20<elapsed*60){
    // One that is held up goes from cell to cell for a while, or round what is in its way.
    const way=this.route(trek),was=this.headway.get(m)
    if(was&&s.tick-was.since>90)was.slow=s.tick+240
    const slow=(was?.slow??0)>s.tick,to=way&&(slow&&way.round(m,3,q=>this.walks(m,q))||way.next(m,slow?1:3))
    if(to)m.way=[to.x,to.z];else delete m.way
   }
   [m.tx,m.tz]=heard&&m.way||[trek.x,trek.z]
   // How long it has got no nearer counts from before it was free to give up.
   const baulked=this.baulked(m)
   if(dist(m,trek)<(heard?horde.trek.near:horde.trek.arrive)||baulked&&(heard||s.pace&&!this.spared(m)&&!this.passing(m))){delete m.trek;delete m.way}
  }else if(!m.drawn&&!(this.passing(m)&&this.haste.has(m))&&stands(m,s.tick)){m.speed=0;this.ease(m,elapsed);return}
  else if((s.tick+i)%240<elapsed*60||dist(m,{x:m.tx,z:m.tz})<.2){
   m.tx=m.x+this.random()*12-6;m.tz=m.z+this.random()*12-6
   if(facesWalls(m))this.toWall(m)
  }
  let tx=m.tx,tz=m.tz,steered=false
  // Round the walls of Woodmansee Plaza, up its steps or down them.
  if(target&&active&&!m.inside&&!m.roof&&!target.roof&&this.court.ready){
   const way=this.court.steer(m,{x:tx,z:tz},s.tick)
   if(way){tx=way.x;tz=way.z;steered=true}
  }
  const angle=Math.atan2(tx-m.x,m.z-tz)+(active&&!steered&&!routed&&!m.way?swerve(m,s.tick,distance):0)
  // Past what stands in its way it goes by one side (src/skirt.ts).
  const led=(parking||routed)&&active||steered,skirt=led?undefined:m.skirt
  const aim=angle+(skirt?skirt.side*skirt.lean:0)
  const turn=Math.atan2(Math.sin(aim-m.yaw),Math.cos(aim-m.yaw))
  // One who goes by a way round turns within a step, or it would circle the next
  // corner. One who is led goes exactly that way while the body comes round to it.
  // And near where it is going it turns in fast enough to get there, not round it.
  const quick=led||active&&m.way?15:Math.max(skirt?8:5,Math.min(15,2.5*m.speed/(dist(m,{x:tx,z:tz})+.01)))
  m.yaw+=clamp(turn,-elapsed*quick,elapsed*quick)
  const course=led?angle:m.yaw
  const heft=m.kind==='gorger'?Math.max(.5,1-species.gorger.slow*(m.mass??0)):1
  const was=m.speed
  m.speed=(active?mindOf(m)?.pace??velocities[m.kind]*tempo(m):m.trek?m.trek.y===undefined?horde.trek.speed:velocities[m.kind]*tempo(m)+(m.kind==='runner'||m.kind==='crawler'?0:horde.trek.trot):.54)*(.92+.17*Math.sin(m.phase))*(m.hit||m.stun?.15:1)*(m.blow?lunging(m):m.act==='burst'?burstPace:1)*this.temper()*heft
  // Not while it is still turning round, or it would hurry the wrong way first.
  const haste=this.haste.get(m)
  if(haste&&!m.hit&&!m.stun)m.speed+=haste*Math.max(0,Math.cos(turn))
  // Foam underfoot takes most of a body's pace.
  if(s.foam?.length&&this.inFoam(m))m.speed*=gear.foam.slow
  const d=m.speed*elapsed
  const x=m.x,z=m.z,y=m.y,step={x:Math.sin(course)*m.speed,z:-Math.cos(course)*m.speed},lately=m.pressed,press=this.push.get(m)??(lately&&still)
  const v=press?among({id:m.id,speed:was},step,press,s.tick,lately):step
  // Held up by the ones in front: it stands and waits its turn.
  if(!v){m.speed=0;return}
  if(press)m.speed=Math.min(m.speed,Math.hypot(v.x,v.z))
  m.y=this.move(m,v.x*elapsed,v.z*elapsed)
  // A burning flare line holds them back. They stand before it and don't think
  // of going round, as they would round a car.
  if(s.lines?.length&&this.fenced(m,x,z)){m.x=x;m.z=z;m.y=y;m.speed=0;delete m.skirt;return}
  if(m.kind==='gorger')this.rampage(m,target)
  // A Heavy held up by a vehicle shoves it out of the way.
  if(m.kind==='heavy'&&Math.hypot(m.x-x,m.z-z)<d*.5&&this.barge(m,d,target))return
  const got=Math.hypot(m.x-x,m.z-z),asked=Math.hypot(v.x,v.z)*elapsed
  if(!asked)return
  // Slipping sideways along a creek's wall and back again is no way ahead.
  if((m.x-x)*v.x+(m.z-z)*v.z>asked*.4*Math.hypot(v.x,v.z)){
   if(skirt&&(s.tick+i)%6<elapsed*60&&!onward(skirt,s.tick,off=>this.opens(m,angle+off,asked,.45)))delete m.skirt
   return
  }
  // Up against a wall, some just stay there with their face to it.
  if(!active&&!m.trek&&facesWalls(m)){if(!got)m.speed=0;return}
  // Held up while still coming round: it finishes its turn first. Stepping the way
  // it means to go, it slid back again with the next step.
  if(this.opens(m,aim,asked))return
  // One who is led round goes by that alone.
  if(led)return
  // As near to a car alarm or a flare as it gets: there it stays.
  if(m.drawn&&s.lures?.some(l=>dist(m,l)<4.5)){m.tx=m.x+.02;m.tz=m.z;m.speed=.3;delete m.skirt;return}
  const next=blocked(skirt,s.tick,seeds(m.id)<.5?1:-1,off=>this.opens(m,angle+off,asked),side=>this.strides(m,{x:tx,z:tz},side))
  if(!next){if(!got)m.speed=0;return}
  if(active||m.trek)m.skirt=next
  // With nowhere to be it strolls off another way.
  else{const off=angle+next.side*next.lean;m.tx=m.x+Math.sin(off)*5;m.tz=m.z-Math.cos(off)*5}
 }
 // Whether a step at this bearing gets anywhere, and what is `ahead` that way is open too.
 private opens(m:Zombie,bearing:number,d:number,ahead=0){
  const sin=Math.sin(bearing),cos=-Math.cos(bearing)
  // Inside and on a roof the outline of the building says nothing about the way.
  if(ahead&&(!m.roof&&!m.inside&&this.blocked(m.x+sin*ahead,m.z+cos*ahead)||this.snag(m.x+sin*ahead,m.z+cos*ahead,walker,m.y)>0||this.crowding(m,m.x+sin*ahead,m.z+cos*ahead)>0))return false
  const q={id:m.id,x:m.x,y:m.y,z:m.z,yaw:m.yaw,hp:m.hp,inside:m.inside,roof:m.roof,speed:m.speed}
  this.move(q,sin*d,cos*d)
  return (q.x-m.x)*sin+(q.z-m.z)*cos>d*.75&&!(this.state.lines?.length&&this.fenced(q,m.x,m.z))
 }
 // How many strides it is along this side of what is in the way until the straight
 // line to where it is going lies open, or Infinity when that is not in the next ten metres.
 private strides(m:Zombie,to:{x:number,z:number},side:number){
  const q={id:m.id,x:m.x,y:m.y,z:m.z,yaw:m.yaw,hp:m.hp,inside:m.inside,roof:m.roof,speed:m.speed},stride=.45
  let lean=.2
  for(let n=0;n<22;n++){
   if(dist(q,to)<.6)return n
   const line=Math.atan2(to.x-q.x,q.z-to.z)
   for(lean=n?Math.max(0,lean-.6):lean;;lean+=.2){
    if(lean>widest)return Infinity
    const {x,y,z}=q,sin=Math.sin(line+side*lean),cos=-Math.cos(line+side*lean)
    const floor=this.move(q,sin*stride,cos*stride)
    if((q.x-x)*sin+(q.z-z)*cos>stride*.75&&!(this.state.lines?.length&&this.fenced(q,x,z))){q.y=floor;break}
    Object.assign(q,{x,y,z})
   }
   if(n&&!lean)return n
  }
  return Infinity
 }
 // One sent a short way off that has got no nearer for half a minute gives it up,
 // or it goes up and down the same house for the rest of the run and never sleeps.
 // What it did in between, a meal or a chase, doesn't count. The evening herd has
 // far to go and keeps at it.
 private baulked(m:Zombie){
  const trek=m.trek!,heard=trek.y!==undefined,left=dist(m,trek)
  if(!heard&&left>90)return false
  // One that goes to a rocket by the streets has only to move, and until they are
  // known. Where none leads, to a roof, it counts as for any other.
  const led=heard&&(!!m.way||this.routed.get(trek.x+'/'+trek.z)?.way.ready===false)
  const was=this.headway.get(m),{tick}=this.state
  if(was&&tick-was.last<150&&(led?dist(was,m)<1.5:left>was.left-1.5)){was.last=tick;return tick-was.since>(led?1200:1800)}
  this.headway.set(m,{x:m.x,z:m.z,left,since:tick,last:tick,slow:was?.slow})
  return false
 }
 private headway=new WeakMap<Zombie,{x:number,z:number,left:number,since:number,last:number,slow?:number}>()
 /** Whether a body gets from where it is to a place close by. */
 walks(m:Zombie,to:Pos){
  const body={...m},n=Math.ceil(dist(m,to)/.5)
  for(let i=n;i>0;i--)if(this.arena.walk(body,(to.x-body.x)/i,(to.z-body.z)/i)<.6)return false
  return dist(body,to)<1
 }
 // The nearest wall within a few steps, for one that goes and stands at it.
 private toWall(m:Zombie){
  if(m.inside||m.roof)return
  for(const r of [1.2,2.5,4])for(let k=0;k<8;k++){
   const q=offset(m,k*Math.PI/4,r)
   if(this.blocked(q.x,q.z,.1)){m.tx=q.x;m.tz=q.z;return}
  }
 }
 // The ones near anybody ease out of one another. Worked out anew every step:
 // an older answer makes a packed crowd tremble, and is in no save.
 private spread(players:Player[]){
  this.pressed.length=0
  for(const m of this.awake){
   const near=m.hp>0&&players.some(p=>Math.abs(p.x-m.x)<46&&Math.abs(p.z-m.z)<46)
   if(near&&!m.pile&&!m.climb&&!m.inside&&!m.wall&&!special.has(m.kind)&&!m.mother)this.pressed.push(m)
   else if(m.pressed)delete m.pressed
  }
  apart(this.pressed,this.push,players.filter(p=>p.hp>0&&!p.vehicle&&!p.seat&&!p.inside))
  for(const m of this.pressed){
   const now=this.push.get(m)??still,was=m.pressed
   if(!was){if(now!==still)m.pressed={...now};continue}
   was.x+=(now.x-was.x)*.14;was.z+=(now.z-was.z)*.14
   if(now===still&&Math.hypot(was.x,was.z)<.04)delete m.pressed
  }
 }
 // One held up by the row in front reaches over their shoulders, and goes on
 // doing so for half a second after they have made room.
 private leans(m:Zombie,p:Player){
  const {tick}=this.state,far=over(this.push.get(m),m,p)
  if(far&&dist(m,p)<1.56+far)m.leans=tick+30
  else if(m.leans&&m.leans<=tick)delete m.leans
  return far||(m.leans?.4:0)
 }
 // One that is not walking is still pressed aside.
 private ease(m:Zombie,t=dt){
  const v=this.push.get(m)
  if(v&&Math.hypot(v.x,v.z)>.3)m.y=this.move(m,v.x*t,v.z*t)
 }
 private push=new Map<Zombie,{x:number,z:number}>()
 /** Metres a second that one of a crowd goes on top of its own pace, to keep up with the others (src/pace.ts). */
 readonly haste=new WeakMap<Zombie,number>()
 private pressed:Zombie[]=[]

 // ---- Vehicle kits ----
 // Players driving a quiet golf cart, heard only as close as a walker.
 private hushed=new Map<string,number>()
 // Near enough to work on a vehicle: beside an aircraft, or at a car's flank
 // or a boat's gunwale, from the dock or the water.
 private beside(p:Player,v:Vehicle){
  if(v.air||v.wing)return dist(p,v)<service.reach+.8&&sameLevel(p,v)
  const level=sameLevel(p,v)||vehicles[v.name].water&&Math.abs(p.y-v.y)<3
  return level&&hullGap(v,p.x,p.z)<2.2
 }
 // Where a point lies along a vehicle: metres toward the nose, negative behind.
 private along(p:Pos,v:Vehicle){return (p.x-v.x)*Math.sin(v.yaw)-(p.z-v.z)*Math.cos(v.yaw)}
 // A vehicle's driving figures with its kits.
 spec(v:Vehicle){
  const k=vehicles[v.name]
  return fitted(v,'battery')?{...k,speed:gear.battery.speed,accel:gear.battery.accel}:k
 }
 // Flight figures: a second pack trades speed and climb for endurance; a
 // sling load costs more again.
 flight(v:Vehicle){
  const a=v.air,cell=fitted(v,'cell')
  const load=a?.sling?(a.sling.crate?gear.winch.crate:gear.winch.car):undefined
  return {
   endurance:flightSpec.endurance*(cell?gear.cell.endurance:1)/(load?.draw??1),
   speed:vehicles[v.name].speed*(cell?gear.cell.speed:1)*(load?.speed??1),
   climb:flightSpec.climb*(cell?gear.cell.climb:1)*(load?.climb??1),
   ceiling:cell?gear.cell.ceiling:flightSpec.ceiling,
  }
 }
 // Fill what a newly fitted kit carries.
 private stockKit(v:Vehicle,k:Kit){
  if(k==='flame'&&v.air)v.air.fuel=payload.flame.fuel
  if(k==='hose')v.water=gear.hose.tank
  if(k==='foam')v.foam=gear.foam.tank
  if(k==='flares')v.flares=gear.flares.count
  if(k==='spikes')v.flares=gear.spikes.count
  if(k==='can')v.can=true
  if(k==='duster')v.dust=gear.duster.tank
  if(k==='bowgun'||k==='rimgun')v.gun={ammo:gear[k].mag,reserve:gear[k].reserve,reload:0,cooldown:0}
  if(k==='bombs')v.bombs=gear.bombs.count
  if(k==='fireworks')v.shells=gear.fireworks.count
 }
 // Flares and the spare can restock at a street ammo cache.
 private wants(v:Vehicle){
  if(v.bag)return v.bag.fuel<60||fitted(v,'bombs')&&(v.bombs??0)<gear.bombs.count||fitted(v,'fireworks')&&(v.shells??0)<gear.fireworks.count||!!v.gun&&v.gun.reserve<=gear.rimgun.reserve-gear.rimgun.mag
  return fitted(v,'duster')&&(v.dust??0)<gear.duster.tank||fitted(v,'flares')&&(v.flares??0)<gear.flares.count||fitted(v,'spikes')&&(v.flares??0)<gear.spikes.count||fitted(v,'can')&&!v.can
 }
 private cacheRestock(p:Player,v:Vehicle){
  const s=this.state
  if(s.tick%15||!this.wants(v))return
  const c=s.caches.find(a=>!a.inside&&a.ready<=s.hours&&sameLevel(a,v)&&(v.wing||v.bag?dist(a,v)<4:hullGap(v,a.x,a.z)<2.5))
  if(!c)return
  if(v.bag){v.bag.fuel=balloonSpec.tank;this.rearm(v)}
  if(fitted(v,'flares'))v.flares=gear.flares.count
  if(fitted(v,'spikes'))v.flares=gear.spikes.count
  if(fitted(v,'can'))v.can=true
  if(fitted(v,'duster'))v.dust=gear.duster.tank
  c.ready=this.after(restock)
  this.fx('pickup',p,'Note:Restocked from the ammo cache')
 }
 // Prompts beside a vehicle that a kit adds: fitting it, loading belts or a
 // crate, the bike rack and the fire truck's ladder. Racks, trailers and
 // ladders work from behind the vehicle, so its flanks still board it.
 private kitInteraction(p:Player):{label:string,run:()=>void,info?:boolean}|undefined{
  const s=this.state
  const carried=p.carry?kitByName.get(p.carry):undefined
  if(carried){
   const k=kits[carried]
   const host=s.vehicles.find(a=>kitBody(a.name)===k.vehicle&&a.hp>0&&!a.driver&&!a.slung&&this.beside(p,a))
   if(host){
    const h=holder(host)
    if(h.kits?.[carried])return {label:(host.bag?'The balloon':'The '+host.name)+' already has '+(/s$/.test(k.name)?'':/^[aeiou]/i.test(k.name)?'an ':'a ')+k.name.toLowerCase(),run:()=>{},info:true}
    if(h.fitting?.by===p.id)return {label:'Fitting '+Math.floor(h.fitting.t/k.fit*100)+'%',run:()=>{},info:true}
    return {label:'Fit '+k.name.toLowerCase(),run:()=>{h.fitting={kit:carried,by:p.id,t:0}}}
   }
  }
  const near=s.vehicles.filter(a=>a.hp>0&&!a.driver&&!a.slung&&Math.abs(a.x-p.x)<9&&Math.abs(a.z-p.z)<9&&this.beside(p,a))
  for(const v of near){
   const back=this.along(p,v)<-hulls[v.name][2]*.5
   if(p.carry===batteryPack&&v.gun)return {label:'Load belts into the '+(v.bag?'rim':'bow')+' gun',run:()=>{
    v.gun!.reserve+=config.grackle.refill;delete p.carry
    this.fx('reload',p,mountedGun)
   }}
   if(fitted(v,'trailer')&&back){
    if(p.carry===batteryPack&&!v.cargo)return {label:'Load the battery pack onto the trailer',run:()=>{v.cargo=true;delete p.carry;this.fx('pickup',p,'Trailer loaded')}}
    if(v.cargo&&!p.carry)return {label:'Take the battery pack from the trailer',run:()=>{v.cargo=false;p.carry=batteryPack;this.fx('pickup',p,'Trailer')}}
   }
   if(fitted(v,'rack')&&back){
    if(p.carry&&!v.rack)return {label:'Strap the '+p.carry.toLowerCase()+' to the bike rack',run:()=>{v.rack=p.carry;delete p.carry;this.fx('pickup',p,'Rack')}}
    if(v.rack&&!p.carry)return {label:'Take the '+v.rack.toLowerCase()+' from the bike rack',run:()=>{p.carry=v.rack;delete v.rack;this.fx('pickup',p,'Rack')}}
   }
   if(fitted(v,'ladder')&&back&&Math.abs(v.speed)<.2&&sameLevel(p,v)){
    const top=this.ladderTop(v)
    if(top)return {label:'Climb the ladder · '+Math.round(top.y-v.y)+' m roof',run:()=>{
     v.ladder=top
     Object.assign(p,top,{roof:sky,inside:'',vy:0})
     delete p.jumpFloor
     this.fx('enter',p,'Ladder')
    }}
   }
  }
 }
 // The nearest roof the turntable ladder reaches from beside the truck: up
 // to 30 m above it and within 9 m of either flank, a step in from the edge.
 ladderTop(v:Vehicle):Pos|undefined{
  const k=gear.ladder,g=this.ground(v.x,v.z,v.y),[w]=hulls[v.name]
  let best:Pos|undefined,near=Infinity
  for(const side of [-1,1])for(const fore of [-3,-1.5,0,1.5,3])for(let d=w+.6;d<=k.reach;d+=.6){
   const q=offset(v,v.yaw,fore,side*d),t=this.support(q.x,q.z,v.y+k.height+.5)
   if(t.inside)break
   if(!t.id||t.y<g+2.5||t.y-v.y>k.height)continue
   const r=offset(v,v.yaw,fore,side*(d+1.2)),u=this.support(r.x,r.z,t.y+.5)
   if(u.inside||Math.abs(u.y-t.y)>.5||!within(r.x,r.z,this.boundary))break
   if(d<near){near=d;best={x:r.x,y:u.y,z:r.z}}
   break
  }
  return best
 }
 private alightSeat(p:Player,v:Vehicle){
  // Out of the door on their own side.
  const right=(berthOf(v,p)?.at[2]??0)>0
  if(v.riders)v.riders=v.riders.filter(id=>id!==p.id)
  delete p.seat;delete p.berth
  Object.assign(p,{speed:0,vy:0,roof:'',inside:''},v.bag?this.alight(v):this.dismount(v,right))
  delete p.jumpFloor
  this.fx('exit',p,v.name)
 }
 // A passenger rides in their seat, or stands in the balloon's basket.
 private perch(p:Player,v:Vehicle){
  Object.assign(p,v.bag?stood(v,p.id):seated(v,p),{speed:v.bag?0:Math.abs(v.speed),vy:0,roof:'',inside:''})
 }
 /** The places a vehicle has for passengers. */
 berths(v:Vehicle){return berths(v)}
 /** Puts a passenger back in their seat after their vehicle has been moved. */
 settle(id:string){
  const p=this.state.players[id],v=p?.seat?this.state.vehicles.find(a=>a.id===p.seat):undefined
  if(p&&v)this.perch(p,v)
 }
 // ---- The winch ----
 // Hook the car or crate hanging below the aircraft, or let the load go.
 private winch(p:Player,v:Vehicle,a:Airframe){
  if(a.sling){this.letGo(v,a,p);return}
  if(a.landed)return
  const k=gear.winch,s=this.state
  const below=(o:Pos)=>Math.hypot(o.x-v.x,o.z-v.z)<k.reach&&v.y-o.y>=k.below[0]&&v.y-o.y<=k.below[1]
  let car:Vehicle|undefined
  for(const o of s.vehicles)if(o!==v&&!o.air&&!o.wing&&o.hp>0&&!o.driver&&!o.riders?.length&&!o.slung&&o.fall===undefined&&below(o)&&(!car||dist(o,v)<dist(car,v)))car=o
  if(car){
   a.sling={id:car.id};car.slung=v.id;car.speed=0;delete car.ladder
   this.fx('reload',p,'Winch')
   return
  }
  const crate=s.pickups.find(o=>o.name===ammoCrate&&!o.inside&&below(o))
  if(crate){a.sling={id:crate.id,crate:true};this.fx('reload',p,'Winch')}
 }
 // A crate settles where it is let go; a car falls.
 private letGo(v:Vehicle,a:Airframe,p?:Player){
  const sl=a.sling
  if(!sl)return
  delete a.sling
  if(p)this.fx('reload',p,'Winch')
  if(sl.crate){
   const c=this.state.pickups.find(o=>o.id===sl.id)
   if(c){const t=this.support(c.x,c.z,c.y+.5);if(!t.inside)c.y=t.y}
   return
  }
  const car=this.state.vehicles.find(o=>o.id===sl.id)
  if(!car)return
  delete car.slung
  car.fall=0;car.dropper=p?.id||v.driver||undefined
 }
 // The load hangs on its line under the aircraft. Dragged over a roof or
 // the street it rests there; set down with the aircraft landed, it is let go.
 private hang(v:Vehicle,a:Airframe){
  const sl=a.sling!,s=this.state
  const load:Pos|undefined=sl.crate?s.pickups.find(o=>o.id===sl.id):s.vehicles.find(o=>o.id===sl.id)
  if(!load||v.hp<=0){this.letGo(v,a);return}
  const t=this.support(v.x,v.z,v.y-.5),y=v.y-gear.winch.line
  const rests=t.inside?false:y<=t.y
  Object.assign(load,{x:v.x,z:v.z,y:rests?t.y:y})
  if(!sl.crate){const car=load as Vehicle;car.yaw=v.yaw;car.speed=0}
  if(rests&&a.landed)this.letGo(v,a)
 }
 // A dropped car falls freely and lands on whatever is below: the infected
 // under it are crushed; a roof or the lake finishes the car.
 private plunge(v:Vehicle){
  const s=this.state
  v.fall=(v.fall??0)-gravity*dt
  const t=this.support(v.x,v.z,v.y+.3),ny=v.y+v.fall*dt
  if(ny>t.y){v.y=ny;return}
  const impact=-v.fall
  if(!t.inside)v.y=t.y
  delete v.fall
  const owner=s.players[v.dropper??'']??Object.values(s.players)[0]
  delete v.dropper
  this.fx('crash',v,'Drop',struck(impact*2))
  if(!owner)return
  for(const m of s.zombies)if(m.hp>0&&!m.inside&&Math.abs(m.x-v.x)<7&&Math.abs(m.z-v.z)<7&&Math.abs(m.y-v.y)<2.5&&hullGap(v,m.x,m.z)<.25)this.damage(m,owner,impact*gear.winch.crush,'ram')
  const water=vehicles[v.name].water
  const roof=!!t.id&&t.y>this.ground(v.x,v.z)+.3
  const wet=!water&&this.wet(v.x,v.z)
  if(water&&this.water(v.x,v.z))v.y=0
  if(roof||wet||water&&!this.water(v.x,v.z))this.wreck(v,owner,999)
  else if(impact>8)this.wreck(v,owner,(impact-8)*gear.winch.hurt)
 }
 // The loudspeaker calls the crowd to the street under the gun sight.
 private broadcast(p:Player,v:Vehicle,a:Airframe){
  const aim=gunAim(v),c=Math.cos(aim.pitch)
  const dx=Math.sin(aim.yaw)*c,dy=Math.sin(aim.pitch),dz=-Math.cos(aim.yaw)*c
  let spot:Pos|undefined
  for(let t=2;t<=gear.speaker.reach;t+=2){
   const x=aim.x+dx*t,y=aim.y+dy*t,z=aim.z+dz*t,floor=this.support(x,z,y+.5)
   if(y<=floor.y){spot={x,y:floor.y,z};break}
  }
  if(!spot)return
  const id='speaker:'+v.id
  this.state.lures=(this.state.lures??[]).filter(l=>l.id!==id)
  this.sound(id,'speaker',spot,{...spot,y:spot.y+1})
  a.battery=Math.max(0,a.battery-.01)
  this.fx('reload',p,'Speaker')
 }
 // ---- The balloon ----
 // Its flame is heard for a couple of blocks and lights it like a lantern.
 private burner(v:Vehicle,b:Bag,c?:Command){
  const s=this.state,crew=[v.driver,...v.riders??[]].map(id=>s.players[id]).filter(q=>q?.hp>0)
  const {hit,cloth,down}=float(this,v,c)
  if(hit){
   this.fx('crash',v,cloth?'Cloth':v.name)
   if(cloth)this.tear(v,b,Math.max(0,hit-1.5)*7*(fitted(v,'tough')?gear.tough.tear/gear.tough.leak:1))
  }
  if(down>2)this.fx('crash',v,v.name)
  if(down>balloonSpec.soft)for(const q of crew)this.injure(q,(down-balloonSpec.soft)*9,'Fall')
  if(b.flame>.1)this.engineNoise(v,balloonSpec.noise)
  // A propane tank anyone aboard carries goes on the line as the last runs dry.
  if(b.fuel<=0)for(const q of crew)if(this.bottle(q,b)){this.fx('pickup',q,'Note:A propane tank is on the line');break}
  const line=reel(b,v,(x,z,y)=>this.support(x,z,y))
  if(line&&crew[0])this.fx('pickup',crew[0],line==='held'?'Note:Anchored. Fire again lets go':'Note:The anchor found no hold')
  if(b.fans&&b.fans.spin>.1)this.engineNoise(v,gear.fans.noise)
  if(b.landed&&crew[0])this.cacheRestock(crew[0],v)
 }
 private bottle(p:Player,b:Bag){
  const i=p.gear.findIndex(a=>a.name==='Propane tank'&&a.ammo+a.reserve>0),a=p.gear[i]
  if(!a)return false
  if(a.ammo)a.ammo--;else a.reserve--
  this.discard(p,i)
  b.fuel=Math.min(balloonSpec.tank,b.fuel+balloonSpec.bottle)
  return true
 }
 // Every hole leaks: enough of them and no burner keeps it up, though it
 // never falls. The basket and those in it come down whole.
 private tear(v:Vehicle,b:Bag,amount:number){
  if(amount<=0)return
  b.leak=Math.min(1,b.leak+amount*balloonSpec.leak*(fitted(v,'tough')?gear.tough.leak:1))
  v.hp=Math.max(1,Math.round(100*(1-b.leak)))
 }
 // Its own time: it drifts and sinks with nobody at the burner, is patched
 // and filled on the ground, and is fetched home when left behind.
 private tether(v:Vehicle,b:Bag){
  const s=this.state
  if(!(s.players[v.driver]?.hp>0)){this.burner(v,b);manned(v,b);delete v.salvo;delete v.mode}
  if(v.driver||v.riders?.length)delete b.left
  else b.left??=s.hours
  if(b.mender){
   const m=s.players[b.mender]
   if(!m||m.hp<=0||m.vehicle||m.seat||!b.landed||!b.leak){delete b.mender;delete b.patch}
   else if(dist(m,v)<service.reach+.8&&sameLevel(m,v)&&m.hurt<=3.5&&(b.patch=(b.patch??0)+dt*(m.role==='mechanic'?trades.mechanic.speed:1))>=balloonSpec.patch){
    delete b.mender;delete b.patch
    b.leak=0;v.hp=100
    this.fx('pickup',m,'Note:The envelope is sound again')
   }
  }
  if(!b.landed)return
  if(b.fuel<balloonSpec.tank&&Math.hypot(v.x-mooring.x,v.z-mooring.z)<12)b.fuel=Math.min(balloonSpec.tank,b.fuel+4*dt)
  if(s.tick%60===0&&Math.hypot(v.x-mooring.x,v.z-mooring.z)<12)this.rearm(v,1)
  if(b.left!==undefined&&s.hours-b.left>balloonSpec.adrift*stretch(s.secondsPerHour)&&Math.hypot(v.x-mooring.x,v.z-mooring.z)>12&&Object.values(s.players).every(q=>dist(q,v)>150))this.moor(v)
 }
 // On foot beside it: mend it, fill it, then climb in.
 private groundCrew(p:Player,v:Vehicle,b:Bag){
  if(!b.landed)return
  if(b.leak>.02&&b.mender!==p.id)return {label:'Patch the envelope',run:()=>{b.mender=p.id}}
  if(b.fuel<=balloonSpec.tank-balloonSpec.bottle*.6&&p.gear.some(a=>a.name==='Propane tank'&&a.ammo+a.reserve>0))
   return {label:'Connect a propane tank',run:()=>{if(this.bottle(p,b))this.fx('pickup',p,'Note:A propane tank is on the line')}}
 }
 // Aloft there is one way out: over the rim, on a packed rig, high enough.
 private overboard(p:Player,v:Vehicle){
  const drop=v.y-this.support(v.x,v.z,v.y+.3).y,b=v.bag!
  // Not over the sights of a gun, or the mark of a bomb.
  if(drop<60||p.rig||p.hp<=0)return v.driver===p.id&&wingMode(v)!==hands?undefined:{label:'Land to get out',run:()=>{},info:true}
  return {label:'Bail out · '+Math.round(drop)+' m',run:()=>{
   if(v.driver===p.id)v.driver=''
   if(v.riders)v.riders=v.riders.filter(id=>id!==p.id)
   p.vehicle='';delete p.seat
   const x=Math.sin(p.yaw),z=-Math.cos(p.yaw)
   this.leap(p,{x:v.x+x*1.6,y:v.y+.9,z:v.z+z*1.6},p.yaw,b.vx+x*chute.exit,b.vy+.8,b.vz+z*chute.exit)
  }}
 }
 // Belts, bottles and rockets: all of them, or a few at a time at the mooring.
 private rearm(v:Vehicle,few=Infinity){
  if(fitted(v,'bombs'))v.bombs=Math.min(gear.bombs.count,(v.bombs??0)+few)
  if(fitted(v,'fireworks'))v.shells=Math.min(gear.fireworks.count,(v.shells??0)+few)
  if(v.gun)v.gun.reserve=Math.max(v.gun.reserve,Math.min(gear.rimgun.reserve,v.gun.reserve+few*100))
 }
 // The pilot's Fire goes round their own weapon and the kits, as the
 // paramotor's does. Gives the command that is left for the hands.
 private bagKits(p:Player,v:Vehicle,b:Bag,c:Command):Command{
  const list=wingModes(v),was=wingMode(v)
  if(list.length<2&&!v.salvo)return c
  v.drop=decay(v.drop??0)
  let mode=was
  if(c.cycle||c.slot!==undefined)mode=hands
  else if(c.arm)mode=list[(list.indexOf(was)+c.arm+list.length*4)%list.length]
  if(mode!==was){v.mode=mode;this.fx('reload',p,'Payload')}
  const pressed=!!c.fire&&!v.trigger
  v.trigger=!!c.fire
  // Nothing in the hands to look along.
  if(mode!==hands&&mode!=='rimgun')p.aim=false
  // The gun keeps changing belts whatever Fire is set to.
  if(v.gun)this.bowGun(p,v,mode==='rimgun'&&(b.gunner??0)>.9?c:{},p.yaw,p.pitch)
  if(mode==='bombs'&&pressed&&!v.drop)this.dropBomb(p,v,b)
  if(mode==='fireworks'&&pressed&&!v.drop&&!v.salvo&&(v.shells??0)>0){
   v.shells=(v.shells??0)-1;v.drop=gear.fireworks.gap
   // The rack on the side toward the sight.
   v.salvo={left:gear.fireworks.shells,wait:0,side:Math.cos(p.yaw-v.yaw)<0?-1:1}
  }
  if(v.salvo)this.battery(p,v,v.salvo)
  if(mode==='anchor'&&pressed)this.moorHere(p,v,b)
  if(was!==hands&&c.cycle)c={...c,cycle:undefined}
  return mode===hands&&!(was!==hands&&c.fire)?c:{...c,fire:false,reload:mode!=='rimgun'&&c.reload}
 }
 // One bottle off the rack. It keeps the balloon's drift all the way down.
 private dropBomb(p:Player,v:Vehicle,b:Bag){
  if((v.bombs??0)<=0)return
  if(b.landed){this.fx('pickup',p,'Note:Take off before dropping a bomb');return}
  v.bombs=(v.bombs??0)-1;v.drop=gear.bombs.gap
  this.state.shots.push({id:this.next(),owner:p.id,name:bomb,...this.falling(v,v.bombs),vx:b.vx,vy:b.vy,vz:b.vz,travel:0,age:0,inside:'',roof:'',hits:[],cone:0})
  this.fx('reload',p,bomb)
 }
 private falling(v:Vehicle,n:number):Pos{return placed(v,hung(n))}
 /** Where a bomb let go now would land, along its fall, while Fire is on the rack. */
 predictDrop(id:string):{path:Pos[],low:boolean}|undefined{
  const p=this.state.players[id],v=p&&this.state.vehicles.find(a=>a.id===p.vehicle),b=v?.bag
  if(!v||!b||b.landed||wingMode(v)!=='bombs'||!v.bombs)return
  const flight:Flight={inside:'',roof:'',hits:[],cone:0,travel:0,owner:id},path=[this.falling(v,v.bombs-1)],step=dt*3
  let a=path[0],w={x:b.vx,y:b.vy,z:b.vz}
  for(let t=0;t<20;t+=step){
   const next=advance(a,w,mounted[bomb].drag,step),hit=this.collide(a,next.end,flight)
   if(hit){path.push(lerp(a,next.end,hit.t));break}
   path.push(a=next.end);w=next.v
  }
  return {path,low:tooLow(v.y-path[path.length-1].y)}
 }
 // A bottle going up under the balloon throws it upward and tears its cloth.
 private shoveBag(v:Vehicle,b:Bag,d:number){
  const k=gear.bombs
  if(d>=k.safe)return
  const near=1-d/k.safe
  if(!b.landed){b.vy+=k.shove*near;b.lift=Math.max(b.lift,-.05)}
  this.tear(v,b,k.tear*near)
  for(const id of [v.driver,...v.riders??[]]){
   const q=this.state.players[id]
   if(!(q?.hp>0))continue
   if(d<k.radius)this.injure(q,45*(1-d/k.radius),'Blast')
   this.fx('pickup',q,'Note:Too low: the blast tore the envelope')
  }
 }
 // The rockets of a salvo go up one after another, each a little to one side
 // of the sight, so that they open round it.
 private battery(p:Player,v:Vehicle,o:Salvo){
  if((o.wait-=dt)>0)return
  const k=gear.fireworks,n=k.shells-o.left,from=placed(v,tube(n,o.side)),to=this.aimPoint(p,mounted[rocket],k.reach-10)
  const a=n*2.51+(v.shells??0),r=n?1.4+n*.9:0
  to.x+=Math.cos(a)*r;to.z+=Math.sin(a)*r
  // Held over the sight for its fall on the way, but never up into the cloth.
  const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z,h=Math.hypot(dx,dz)||1,t=Math.hypot(h,dy)/k.speed
  const up=Math.min(.75,Math.atan2(dy+gravity*t*t/2,h)),flat=Math.cos(up)*k.speed/h
  this.state.shots.push({id:this.next(),owner:p.id,name:rocket,...from,vx:dx*flat,vy:Math.sin(up)*k.speed,vz:dz*flat,travel:0,age:0,inside:'',roof:'',hits:[],cone:0})
  this.fx('shot',{...from,id:p.id},rocket)
  o.wait=k.every/60
  if(--o.left<=0)delete v.salvo
 }
 // The infected for blocks come to look at the lights.
 private gather(p:Player,a:Pos){
  const id='show:'+p.id,list=this.state.lures??=[],was=list.find(l=>l.id===id)
  const y=this.support(a.x,a.z,a.y+.5).y
  if(was&&was.left>gear.fireworks.time-2)return
  if(was)list.splice(list.indexOf(was),1)
  this.sound(id,'show',{x:a.x,y,z:a.z},{x:a.x,y:y+2,z:a.z})
 }
 // The hook goes down, or comes up again.
 private moorHere(p:Player,v:Vehicle,b:Bag){
  if(b.anchor){b.anchor.up=!b.anchor.up;delete b.anchor.on;this.fx('reload',p,'Winch');return}
  const high=v.y-this.support(v.x,v.z,v.y+.4).y
  if(b.landed)this.fx('pickup',p,'Note:On the ground already')
  else if(high>gear.anchor.height)this.fx('pickup',p,'Note:Too high to anchor: come down to '+Math.round(gear.anchor.height*3.281)+' ft')
  else{b.anchor={x:v.x,y:v.y,z:v.z,line:0};this.fx('reload',p,'Winch')}
 }
 // ---- The paramotor's kits ----
 // Arm goes round what Fire works: the pilot's own weapon, the flares, the
 // spray boom. Choosing a weapon goes back to it. Gives the command that is
 // left for the hands.
 private wingKits(p:Player,v:Vehicle,c:Command):Command{
  const w=v.wing!,list=wingModes(v),was=wingMode(v)
  v.drop=decay(v.drop??0)
  let mode=was
  if(c.cycle||c.slot!==undefined)mode=hands
  else if(c.arm)mode=list[(list.indexOf(was)+c.arm+list.length*4)%list.length]
  if(mode!==was){v.mode=mode;this.fx('reload',p,'Payload')}
  const pressed=!!c.fire&&!v.trigger
  if(list.length>1||v.trigger)v.trigger=!!c.fire
  // Fire switches the spray on or off; it runs on while the hands are busy.
  if(mode==='duster'&&pressed){v.dusting=!v.dusting&&(v.dust??0)>0;this.fx('reload',p,'Duster')}
  if(v.dusting)this.dustLine(p,v)
  // Each press drops a lit flare onto whatever is below.
  if(mode==='flares'&&pressed&&(v.flares??0)>0&&!v.drop&&v.hp>0){
   v.flares=(v.flares??0)-1;v.drop=1
   const t=this.support(v.x,v.z,v.y+.3),spot={x:v.x,y:t.inside?v.y:t.y,z:v.z}
   this.sound('flare:'+this.next(),'flare',spot,{...spot,y:spot.y+.2})
   this.fx('ignite',{...spot,id:p.id},'flare')
  }
  // The spare can goes into the tank the moment it runs dry.
  if(w.fuel<=0&&v.can){w.fuel=gear.can.fuel;v.can=false;this.fx('pickup',p,'Note:Spare can emptied into the tank')}
  if(w.landed&&v.speed<1)this.cacheRestock(p,v)
  // Coming back from the equipment leaves the weapon as it was, and a press
  // that worked the equipment never reaches it.
  if(was!==hands&&c.cycle)c={...c,cycle:undefined}
  return mode===hands&&!(was!==hands&&c.fire)?c:{...c,fire:false}
 }
 // ---- Ground vehicle equipment ----
 private equipment(p:Player,v:Vehicle,c:Command){
  if(c.horn)this.honk(v)
  if(Math.abs(v.speed)>.1)delete v.ladder
  if(Math.abs(v.speed)<1)this.cacheRestock(p,v)
  if(fitted(v,'trailer')&&!v.cargo)this.loadTrailer(p,v)
  if(fitted(v,'tackle'))this.fishing(p,v)
  const list=vehicleModes(v)
  if(!list.length)return
  let mode=v.mode&&list.includes(v.mode)?v.mode:list[0]
  if(c.arm)mode=list[(list.indexOf(mode)+c.arm+list.length*4)%list.length]
  if(mode!==v.mode){v.mode=mode;this.fx('reload',p,'Payload')}
  const pressed=!!c.fire&&!v.trigger
  v.trigger=!!c.fire
  const yaw=v.yaw+(c.yaw??0),pitch=clamp(c.pitch??0,-1.4,1.4)
  if(v.gun)this.bowGun(p,v,mode==='bowgun'?c:{...c,fire:false},yaw,pitch)
  if(mode==='hose'&&c.fire)this.hose(p,v,yaw,pitch,false)
  if(mode==='foam'&&c.fire)this.hose(p,v,yaw,pitch,true)
  if(mode==='lights'&&pressed)v.lights=!v.lights
  if(mode==='lamp'&&pressed)v.lamp=!v.lamp
  if(mode==='grill'&&pressed)v.grill=!v.grill
  if(mode==='jingle'&&pressed)v.jingle=!v.jingle
  if(mode==='spikes'&&pressed&&(v.flares??0)>0)this.flareLine(p,v)
 }
 // Fed from a fire station's hydrants or drafting from the lake: the hose
 // runs without its tank and the tanks fill.
 hydrant(v:Vehicle){
  if(Math.abs(v.speed)>1)return false
  const k=gear.hose
  if(this.lureSites.some(a=>a.kind==='alarm'&&dist(a.at,v)<k.station))return true
  for(let i=0;i<8;i++){const a=i*Math.PI/4;if(this.water(v.x+Math.sin(a)*k.lake,v.z-Math.cos(a)*k.lake))return true}
  return false
 }
 // The turret nozzle on the cab roof follows the driver's view. Water knocks
 // the infected down and back and douses fires; foam lays a slick.
 private hose(p:Player,v:Vehicle,yaw:number,pitch:number,foam:boolean){
  const k=gear.hose,s=this.state
  const fed=!foam&&this.hydrant(v)
  if(foam?(v.foam??0)<=0:!fed&&(v.water??0)<=0)return
  if(foam)v.foam=Math.max(0,(v.foam??0)-dt)
  else if(!fed)v.water=Math.max(0,(v.water??0)-dt)
  const from=this.nozzle(v),reach=foam?14:k.reach
  const dir={x:Math.sin(yaw)*Math.cos(pitch),y:Math.sin(pitch),z:-Math.cos(yaw)*Math.cos(pitch)}
  if(!foam)for(const m of this.awake){
   if(m.hp<=0||m.inside||m.wall||m.pile||Math.abs(m.x-from.x)>reach+1||Math.abs(m.z-from.z)>reach+1)continue
   const dx=m.x-from.x,dy=m.y+1-from.y,dz=m.z-from.z,d=Math.hypot(dx,dy,dz)
   const along=dx*dir.x+dy*dir.y+dz*dir.z
   // The stream arcs down; a body counts across its width and the fall.
   if(d>reach+.4||along<=0||Math.acos(clamp(along/d,-1,1))>k.cone+1.2/Math.max(1,d)+.012*d)continue
   if(!this.visible(from,{...at(m),y:m.y+1}))continue
   if(!m.alert)this.stale=true
   m.climb=Math.max(m.climb,k.stun);m.burn=0;m.speed=0;delete m.meal
   const h=Math.hypot(dir.x,dir.z)||1
   m.y=this.move(m,dir.x/h*k.push*dt,dir.z/h*k.push*dt)
   this.scorch(m,p,k.dps*dt)
  }
  if(s.tick%(foam?12:6)===0){
   for(let t=1;t<=reach;t+=1){
    const x=from.x+dir.x*t,y=from.y+dir.y*t-.012*t*t,z=from.z+dir.z*t,floor=this.support(x,z,y+.3)
    if(floor.inside)break
    if(y<=floor.y+.2||t>=reach){
     const spot={x,y:floor.y,z}
     if(foam)this.lather(spot);else this.douse(spot,2)
     break
    }
   }
  }
  if(s.tick%4===0)this.fx(foam?'foam':'water',{...from,id:p.id},v.id)
 }
 // The monitor sits on the cab roof, a metre ahead of the truck's centre.
 nozzle(v:Vehicle):Pos{return {...offset(v,v.yaw,1.2),y:v.y+3.3}}
 private douse(spot:Pos,r:number){
  const fires=this.state.fires
  if(fires)this.state.fires=fires.filter(f=>Math.hypot(f.x-spot.x,f.z-spot.z)>r+f.r*.5||Math.abs(f.y-spot.y)>2)
  for(const m of this.awake)if(m.burn&&Math.hypot(m.x-spot.x,m.z-spot.z)<r)m.burn=0
 }
 private lather(spot:Pos){
  const k=gear.foam,list=this.state.foam??=[]
  const near=list.find(f=>Math.hypot(f.x-spot.x,f.z-spot.z)<1.2&&Math.abs(f.y-spot.y)<1)
  if(near)near.left=k.time
  else{
   list.push({id:this.next(),...spot,r:k.radius,left:k.time})
   if(list.length>k.cap)list.shift()
  }
  this.douse(spot,k.radius)
 }
 private inFoam(m:Pos){
  for(const f of this.state.foam!)if(Math.abs(m.x-f.x)<f.r&&Math.abs(m.z-f.z)<f.r&&Math.hypot(m.x-f.x,m.z-f.z)<f.r&&Math.abs(m.y-f.y)<1.5)return true
  return false
 }
 // Six flares in a line across the road behind the car.
 private flareLine(p:Player,v:Vehicle){
  const k=gear.spikes,rear=hulls[v.name][2]
  const c=offset(v,v.yaw,-(rear+k.back)),rx=Math.cos(v.yaw)*k.width/2,rz=Math.sin(v.yaw)*k.width/2
  v.flares=(v.flares??0)-1
  ;(this.state.lines??=[]).push({id:this.next(),ax:c.x-rx,az:c.z-rz,bx:c.x+rx,bz:c.z+rz,y:v.y,left:k.time})
  this.fx('ignite',{...c,id:p.id},'flare')
 }
 // Whether a step from x,z to where m now stands crosses a burning flare line.
 private fenced(m:Pos,x:number,z:number){
  const ex=m.x-x,ez=m.z-z
  if(!ex&&!ez)return false
  for(const l of this.state.lines!){
   if(Math.abs(m.y-l.y)>2.5)continue
   const fx=l.bx-l.ax,fz=l.bz-l.az,den=ex*fz-ez*fx
   if(!den)continue
   const t=((l.ax-x)*fz-(l.az-z)*fx)/den,u=((l.ax-x)*ez-(l.az-z)*ex)/den
   if(t>=0&&t<=1&&u>=-.05&&u<=1.05)return true
  }
  return false
 }
 private bowGun(p:Player,v:Vehicle,c:Command,yaw:number,pitch:number){
  const g=v.gun!,w=mounted[mountedGun]
  g.cooldown=decay(g.cooldown)
  if(g.reload>0){
   g.reload=decay(g.reload)
   if(!g.reload){const n=Math.min(w.mag-g.ammo,g.reserve);g.reserve-=n;g.ammo+=n}
  }else if((c.reload||!g.ammo)&&g.reserve&&g.ammo<w.mag){
   g.reload=w.reload;this.fx('reload',p,mountedGun)
  }else if(c.fire&&!g.cooldown&&g.ammo>0&&v.hp>0){
   g.cooldown=w.delay;g.ammo--
   this.shoot(p,w,mountedGun,!!v.bag&&!!c.assist,{...(v.bag?gunAt(v,yaw,pitch):this.bow(v)),yaw:yaw+(this.random()-.5)*.004,pitch:pitch+(this.random()-.5)*.004})
  }
 }
 // The bow gun's muzzle, on its pintle at the front rail.
 bow(v:Vehicle):Pos{return {...offset(v,v.yaw,2.9),y:v.y+1.55}}
 private fishing(p:Player,v:Vehicle){
  const k=gear.tackle
  if(Math.abs(v.speed)>.3||p.hurt>0||!this.water(v.x,v.z)){p.fish=0;return}
  p.fish=(p.fish??0)+dt
  if(p.fish>=k.time){
   p.fish=0;p.hp=Math.min(100,p.hp+k.heal)
   this.fx('pickup',p,'Note:A bass on the line. +'+k.heal+' health')
  }
 }
 // Driving over a supply crate puts it on the trailer.
 private loadTrailer(p:Player,v:Vehicle){
  const s=this.state
  const crate=s.pickups.find(a=>a.name===ammoCrate&&!a.inside&&sameLevel(a,v)&&hullGap(v,a.x,a.z)<1.2)
  if(!crate)return
  v.cargo=true
  s.pickups.splice(s.pickups.indexOf(crate),1)
  ;(s.resupply??=[]).push({...at(crate),name:crate.name,at:this.after(config.grackle.respawnHours)})
  this.fx('pickup',p,'Trailer loaded')
 }
 // What a capsize costs without a dry bag: the carried item sinks. A kit
 // waits at its site again.
 private sink(p:Player){
  const kit=kitByName.get(p.carry!)
  if(kit)this.returnKit(kit)
  this.fx('pickup',p,'Note:'+p.carry+' lost in the lake')
  delete p.carry
 }
 private kitUpkeep(){
  const s=this.state
  for(const v of s.vehicles){
   // Fitting: the fitter stays beside the vehicle, holding the kit.
   const h=holder(v),f=h.fitting
   if(f){
    const m=s.players[f.by]
    if(!m||m.hp<=0||m.vehicle||m.seat||m.carry!==kitName[f.kit]||v.driver||v.hp<=0||v.slung)delete h.fitting
    else if(this.beside(m,v)&&m.hurt<=3.5){
     f.t+=dt
     if(s.tick%45===0)this.fx('reload',m,'Repair')
     if(f.t>=kits[f.kit].fit){
      (h.kits??={})[f.kit]=true
      this.stockKit(v,f.kit)
      delete m.carry;delete h.fitting
      this.fx('pickup',m,'Fitted '+kitName[f.kit])
     }
    }
   }
   if(v.air?.sling)this.hang(v,v.air)
   if(v.runaway!==undefined)this.runaway(v)
   if(v.fall!==undefined&&!v.slung)this.plunge(v)
   if(v.riders?.length){
    v.riders=v.riders.filter(id=>s.players[id]?.seat===v.id&&s.players[id].hp>0)
    for(const id of v.riders)this.perch(s.players[id],v)
   }
   if(v.hp<=0)continue
   // Tanks fill from a hydrant or the lake.
   if((fitted(v,'hose')||fitted(v,'foam'))&&s.tick%30===0&&this.hydrant(v)){
    const fill=gear.hose.refill*.5
    if(fitted(v,'hose'))v.water=Math.min(gear.hose.tank,(v.water??0)+fill)
    if(fitted(v,'foam'))v.foam=Math.min(gear.foam.tank,(v.foam??0)+fill)
   }
   if(v.lights&&fitted(v,'lights'))this.pulse(v)
   if(v.lamp&&fitted(v,'lamp')&&s.tick%30===0)this.illuminate(v)
   if(v.grill&&fitted(v,'grill')&&s.tick%60===0)this.smell(v)
   if(v.jingle&&fitted(v,'jingle'))this.chime(v)
   // A landed Grackle beside a loaded trailer takes its crate.
   if(v.air?.landed&&(v.air.battery<.99||v.air.reserve<config.grackle.reserve)){
    const cart=s.vehicles.find(o=>o.cargo&&o.hp>0&&fitted(o,'trailer')&&sameLevel(o,v)&&dist(o,v)<8)
    if(cart){
     const a=v.air
     a.reserve+=config.grackle.refill;a.battery=1;v.hp=Math.min(100,v.hp+25)
     this.restockPayloads(a)
     cart.cargo=false
     this.fx('pickup',{...at(v),id:v.driver||cart.driver||Object.values(s.players)[0]?.id||''},'Note:Grackle restocked from the trailer')
    }
   }
  }
  // Foam patches and flare lines burn out.
  if(s.foam?.length)s.foam=s.foam.filter(f=>(f.left-=dt)>0)
  if(s.lines?.length)s.lines=s.lines.filter(l=>(l.left-=dt)>0)
  if(s.fuel?.length)this.fuelLine()
  if(s.speakers?.length)this.dance()
 }
 // The light bar and PA: the crowd within reach turns toward the car.
 private pulse(v:Vehicle){
  const s=this.state,r=gear.lights.radius
  if(s.tick%15===0)this.fx('siren',v,'police')
  if(s.tick%30)return
  for(const m of s.zombies){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>r||Math.abs(m.z-v.z)>r||dist(m,v)>r||this.spared(m))continue
   if(!m.alert)this.stale=true
   m.alert=Math.max(m.alert,20);m.tx=v.x+(this.random()-.5)*6;m.tz=v.z+(this.random()-.5)*6
  }
 }
 // The pickup's roof lamp shines along the driver's view, or ahead when
 // parked; rare infected caught in it are marked on the map.
 lampAim(v:Vehicle){
  const d=this.state.players[v.driver]
  return {from:{x:v.x,y:v.y+2.1,z:v.z},yaw:d?d.yaw:v.yaw,pitch:d?Math.min(0,d.pitch):-.08}
 }
 private illuminate(v:Vehicle){
  const k=gear.lamp,{from,yaw}=this.lampAim(v)
  for(const m of this.awake){
   if(m.hp<=0||m.inside||!special.has(m.kind)||Math.abs(m.x-v.x)>k.range||Math.abs(m.z-v.z)>k.range)continue
   const d=dist(m,v)
   if(d>k.range||Math.abs(wrap(Math.atan2(m.x-v.x,v.z-m.z)-yaw))>k.cone+1/Math.max(1,d))continue
   if(this.visible(from,{...at(m),y:m.y+1}))this.sighted(m)
  }
 }
 // Smoke off the grill: every Gorger for blocks comes to the shore for it,
 // and the infected close by smell it too.
 private smell(v:Vehicle){
  const k=gear.grill
  for(const m of this.state.zombies){
   if(m.hp<=0||m.inside)continue
   const d=dist(m,v)
   if(d>(m.kind==='gorger'?k.gorger:k.smell)||this.spared(m))continue
   if(!m.alert)this.stale=true
   m.alert=Math.max(m.alert,20);m.tx=v.x+(this.random()-.5)*8;m.tz=v.z+(this.random()-.5)*8
   delete m.meal
  }
 }

 // ---- Wild kits ----
 // Punch out of a moving car under the seat's own canopy. The car runs on.
 private eject(p:Player,v:Vehicle){
  const k=gear.ejector,was=p.rig?.phase==='spent'
  v.driver='';p.vehicle=''
  v.runaway=k.run;v.dropper=p.id
  const s=Math.sin(v.yaw)*v.speed*.5,c=-Math.cos(v.yaw)*v.speed*.5
  this.leap(p,{x:v.x,y:v.y+1.6,z:v.z},v.yaw,s,k.up,c)
  Object.assign(p.rig!,{phase:'deploy',t:0,seat:true,was})
  this.fx('exit',p,'Eject')
 }
 // Flat out until it hits something or ten seconds pass, then it goes up.
 private runaway(v:Vehicle){
  const s=this.state,owner=s.players[v.dropper??'']??Object.values(s.players)[0]
  if(v.hp<=0||!owner){delete v.runaway;return}
  if(v.driver){delete v.runaway;delete v.dropper;return}
  const was=v.speed
  this.drive(owner,v,{forward:1})
  v.runaway=(v.runaway??0)-dt
  if(v.hp>0&&(v.speed<0||v.speed<was*.5||v.runaway<=0)){
   this.fx('crash',v,v.name,1)
   this.wreck(v,owner,999)
  }
  if(v.hp<=0){delete v.runaway;delete v.dropper}
 }
 // The ice cream jingle: everything within earshot chases the car itself,
 // past any player in sight farther than a few metres.
 private chime(v:Vehicle){
  const s=this.state,r=gear.jingle.radius
  if(s.tick%15===0)this.fx('music',v,'jingle')
  if(s.tick%30===0)this.summon(v,r)
 }
 // The horn, for as long as it is held (src/horns.ts). A new press is heard
 // and answered at once.
 private honk(v:Vehicle){
  const own=horns[v.name]
  if(!own||v.hp<=0)return
  const t=this.state.tick,fresh=t-(v.honk??-9)>1||t<(v.honk??0)
  v.honk=t
  if(fresh||t%horn.pulse===0)this.fx('horn',v,v.name)
  if(!this.puppet&&(fresh||t%horn.call===0))this.summon(v,own.reach)
 }
 // Everything within earshot comes for the vehicle itself.
 private summon(v:Vehicle,r:number){
  for(const m of this.state.zombies){
   if(m.hp<=0||m.inside||Math.abs(m.x-v.x)>r||Math.abs(m.z-v.z)>r||dist(m,v)>r||this.spared(m))continue
   if(!m.alert)this.stale=true
   m.alert=Math.max(m.alert,20);m.drawn=1;m.tx=v.x;m.tz=v.z;delete m.meal
  }
 }
 // The crop duster lays fuel on whatever is below, a patch at a time.
 private dustLine(p:Player,v:Vehicle){
  const k=gear.duster,s=this.state
  if(v.wing?.landed||v.hp<=0)return
  v.dust=Math.max(0,(v.dust??0)-dt)
  if(!v.dust){v.dusting=false;return}
  if(s.tick%4===0)this.fx('dust',{...at(v),id:p.id},'Duster')
  if(s.tick%k.every)return
  const t=this.support(v.x,v.z,v.y+.3)
  if(t.inside)return
  const list=s.fuel??=[]
  list.push({id:this.next(),x:v.x,y:t.y,z:v.z,r:k.radius,left:k.last})
  if(list.length>k.cap)list.shift()
 }
 // Fuel left on the street: it dries off in time, and a fire or a flare
 // touching a patch lights it; each lit patch lights the next within reach.
 private fuelLine(){
  const s=this.state,k=gear.duster
  s.fuel=s.fuel!.filter(f=>(f.left-=dt)>0)
  if(s.tick%6)return
  const flames:Pos[]=[...(s.fires??[]),...(s.lures??[]).filter(l=>l.kind==='flare')]
  for(const f of flames)this.kindleFuel(f,'r' in f?(f as Fire).r+k.reach*.5:k.reach)
 }
 private kindleFuel(a:Pos,r:number){
  const s=this.state,k=gear.duster,owner=Object.keys(s.players)[0]
  for(const f of [...s.fuel??[]]){
   if(Math.abs(f.x-a.x)>r+f.r||Math.abs(f.z-a.z)>r+f.r||Math.hypot(f.x-a.x,f.z-a.z)>r+f.r*.5||Math.abs(f.y-a.y)>2.5)continue
   s.fuel!.splice(s.fuel!.indexOf(f),1)
   ;(s.fires??=[]).push({id:this.next(),x:f.x,y:f.y,z:f.z,r:f.r,left:k.burn,owner:(a as Partial<Fire>).owner||owner,kind:'fuel'})
   if(s.tick%3===0)this.fx('ignite',{...at(f),id:f.id},'fuel')
  }
 }
 private toss(p:Player){
  const w=mounted[mariachi],from=eye(p),v=lob(from,this.aimPoint(p,w),throwSpeed(w.range),p.yaw,p.pitch)
  this.state.shots.push({id:this.next(),owner:p.id,name:mariachi,...from,vx:v.x,vy:v.y,vz:v.z,travel:0,age:0,inside:p.inside,roof:p.roof,hits:[],cone:0})
  delete p.carry
  this.fx('reload',p,'Throw')
 }
 // A thrown mariachi speaker lands and plays.
 private play(p:Player,at:Pos){
  const k=gear.mariachi,s=this.state
  ;(s.speakers??=[]).push({id:this.next(),...at,hp:k.hp,left:k.time,owner:p.id})
  this.fx('ignite',{...at,id:p.id},'speaker')
  // Another waits at the museum in an hour.
  this.placeMariachi(k.restock)
 }
 private smash(sp:Speaker){
  const list=this.state.speakers
  if(!list?.includes(sp))return
  list.splice(list.indexOf(sp),1)
  this.fx('break',{...at(sp),id:sp.id},'speaker')
 }
 // While it plays, the infected within earshot come and, close enough,
 // stop and dance where they stand.
 private dance(){
  const s=this.state,k=gear.mariachi
  for(const sp of [...s.speakers!]){
   if((sp.left-=dt)<=0){this.smash(sp);continue}
   if(s.tick%15===0)this.fx('music',sp,'mariachi')
   for(const m of this.awake){
    if(m.hp<=0||m.inside||m.wall||m.pile||Math.abs(m.x-sp.x)>k.dance||Math.abs(m.z-sp.z)>k.dance||Math.abs(m.y-sp.y)>2)continue
    if(dist(m,sp)>k.dance)continue
    m.climb=Math.max(m.climb,.1);m.speed=0;m.attack=Math.max(m.attack,.5)
    m.yaw+=Math.sin((s.tick+m.phase*40)*.12)*.06
   }
   if(s.tick%30)continue
   for(const m of s.zombies){
    if(m.hp<=0||m.inside||Math.abs(m.x-sp.x)>k.hear||Math.abs(m.z-sp.z)>k.hear||dist(m,sp)>k.hear||this.spared(m))continue
    if(!m.alert)this.stale=true
    m.alert=Math.max(m.alert,20);m.drawn=1;this.beckon(m,sp,4);delete m.meal
   }
  }
 }
 // The speaker waits outside the Mexic-Arte Museum unless one is about.
 placeMariachi(after=0){
  const s=this.state
  const about=s.pickups.some(a=>a.name===mariachi)||(s.resupply??[]).some(r=>r.name===mariachi)||Object.values(s.players).some(q=>q.carry===mariachi)||s.vehicles.some(v=>v.rack===mariachi)
  if(about)return
  const [x,z]=mariachiSite,spot=this.free(x,z,.6)
  if(after)(s.resupply??=[]).push({...spot,name:mariachi,at:this.after(after)})
  else s.pickups.push({id:this.next(),...spot,name:mariachi,inside:''})
 }
 /** One tick. A player may have several commands to catch up on, or none yet (an empty list): then they wait. */
 step(commands:Record<string,Command|Command[]>={}):Sfx[]{
  this.events=[]
  const s=this.state
  if(s.won)return this.events
  const delta=dt/Math.max(.001,s.secondsPerHour)
  s.tick++;s.hours+=delta
  const players=Object.values(s.players)
  for(const b of [...s.shots])this.fly(b)
  // Refresh the sleepers before anything acts, so a shot or a contact never
  // meets a body that has left the roster.
  if(this.stale||s.zombies!==this.roster||s.zombies.length!==this.rosterSize||s.tick%30===0)this.wake(players)
  if(!this.puppet){this.fallen(players);this.unseat(players);this.muster(players)}
  for(const p of players){
   const c=commands[p.id]
   if(Array.isArray(c)){
    for(const one of c){this.don(p,one);this.input(p,one)}
    if(!c.length)this.settle(p.id)
   }else if(!this.puppet||c){this.don(p,c??{});this.input(p,c??{})}
  }
  // A puppet follows a run kept elsewhere: the infected, the clock and the
  // waves come from there.
  if(this.puppet){if(s.hurled)drift(s.hurled,dt);return this.events}
  // By day nobody misses a lamp they put out, and the next night they would think it broken.
  if((s.hours-delta)%24<7.5&&s.hours%24>=7.5)for(const p of players)delete p.unlit
  this.wave()
  this.restock()
  this.upkeep()
  this.ply(players)
  this.kitUpkeep()
  if(this.stale)this.wake(players)
  this.hushed.clear()
  for(const v of s.vehicles)if(v.driver){
   if(fitted(v,'silencer'))this.hushed.set(v.driver,gear.silencer.hearing)
   else if(electric.has(v.name))this.hushed.set(v.driver,gear.electric.hearing)
   // Between burns a balloon makes no more noise than those in it.
   else if(v.bag&&v.bag.flame<.1&&!(v.bag.fans&&v.bag.fans.spin>.1))this.hushed.set(v.driver,31)
  }
  if(!this.court.ready&&players.some(p=>byJusticeCourt(p.x,p.z,90)))this.court.warm()
  const awake=this.awake
  this.corpses.length=0;this.corpseIds.clear()
  for(const m of awake)if(m.hp<=0&&(m.flesh??1)>0){this.corpses.push(m);this.corpseIds.set(m.id,m)}
  this.spread(players)
  this.lampsSeen(players)
  for(let i=0;i<awake.length;i++)this.think(awake[i],players,i)
  if(s.slicks||s.hurled)fallout(this)
  this.herd()
  this.burn()
  this.lure()
  this.pave()
  if(s.tick%30===0)this.spot(players)
  this.climbing()
  this.migrate()
  if(s.pace)this.director().step(players)
  // Bodies stay until eaten, burned away or old; past the cap the oldest go.
  // Only awake bodies fall, so check those first.
  const c=horde.corpse
  const oldest=this.corpses.length>c.cap?this.corpses.map(m=>m.dead).sort((a,b)=>b-a)[c.cap]:Infinity
  const gone=(m:Zombie)=>m.hp<=0&&m.kind!=='brood'&&(m.dead>=c.life||(m.flesh??1)<=0||m.dead>=oldest)
  if(this.awake.some(gone)||s.zombies!==this.roster){
   let kept=0
   for(const m of s.zombies)if(!gone(m))s.zombies[kept++]=m
   if(kept<s.zombies.length)this.stale=true
   s.zombies.length=kept
  }
  this.recount()
  s.streak=s.remaining?0:s.streak+delta
  if(s.streak>=24-1e-9){
   s.streak=24;s.won=true
   for(const p of players)this.fx('win',p)
  }
  return this.events
 }
}

