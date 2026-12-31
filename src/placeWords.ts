// What the interface calls places and crowds: plain words in place of numbers.
import config from './data/districts.json'
import zilker from './data/zilker.json'
import type { Pos } from './sim'

const articles = new Set(['Capitol', 'Warehouse', 'Courthouse', 'Convention Center', 'Museum District', 'Medical District', 'Market District', 'Old West'])
/** A district as it stands in a sentence. */
export const inWords = (name: string) => (articles.has(name) ? 'the ' : '') + name + (name === 'Warehouse' ? ' District' : '')
export const opening = (text: string) => text[0].toUpperCase() + text.slice(1)

/** This few and the interface counts them out: you are hunting the last ones. */
export const few = 50
/** This few and the map shows where each of them is. */
export const last = 20
export type Crowd = 'Clear' | 'Few' | 'Scattered' | 'Crowded' | 'Packed'
export const crowded = (count: number): Crowd =>
  !count ? 'Clear' : count <= few ? 'Few' : count <= 120 ? 'Scattered' : count <= 280 ? 'Crowded' : 'Packed'
/** The crowd in a district as the interface tells of it. */
export const crowdWords = (count: number) => (count && count <= few ? count + ' left' : crowded(count))

const points = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west']
type Spot = Pick<Pos, 'x' | 'z'>
export const compass = (from: Spot, to: Spot) => points[(Math.round(Math.atan2(to.x - from.x, from.z - to.z) / (Math.PI / 4)) + 8) % 8]
/** Which way to turn for it. */
export function side(p: Spot & { yaw: number }, to: Spot) {
  const a = Math.atan2(to.x - p.x, p.z - to.z) - p.yaw,
    turn = Math.atan2(Math.sin(a), Math.cos(a))
  return Math.abs(turn) < 0.7 ? 'ahead' : Math.abs(turn) > 2.3 ? 'behind you' : turn < 0 ? 'to your left' : 'to your right'
}
/** Metres as people say them. */
export const metres = (d: number) => (d < 100 ? Math.max(5, Math.round(d / 5) * 5) : Math.round(d / 10) * 10) + ' m'

// Every place new infected come in, in the order of the data.
const ways: Record<string, string[]> = {
  edge: [
    'They are coming down Red River Street from the north',
    'They are coming down Rio Grande Street from the north',
    'They are coming down Lamar from the north',
    'They are coming along West 5th Street from Lamar',
    'They are coming up South Congress',
  ],
  underpass: [
    'They are coming in under I-35, by Waterloo Park',
    'They are coming in under I-35, at East 10th Street',
    'They are coming in under I-35, at Cesar Chavez',
  ],
  shore: [
    'Something is climbing out of the lake at Auditorium Shores',
    'They are coming up South 1st Street from the lake',
    'Something is climbing out of the lake by the Congress bridge',
  ],
  outfall: [
    'Something is coming out of the drains by West 4th Street',
    'Something is coming out of the drains by East 4th Street',
  ],
  creek: [
    'Something is coming up Shoal Creek, by West 8th Street',
    'Something is coming up Waller Creek, by East 11th Street',
  ],
}
const park = [
  'They are coming down Barton Springs Road',
  'They are coming into the park from the west',
  'Something is coming up Barton Creek',
  'They are coming into the park from the north-west',
  'Something is climbing out of the lake',
]
export const breaches = [
  ...Object.entries(config.waves).flatMap(([group, list]) => list.map(([x, z], i) => ({ x, z, says: ways[group]?.[i] }))),
  ...zilker.waves.map(([x, z], i) => ({ x, z, says: park[i] })),
]
// Beyond this it is somebody else's trouble.
const matters = 600
/** What to say of infected breaking in there, or nothing if they are too far off to matter. */
export function breachWords(at: Spot, p: Spot & { yaw: number }) {
  const far = Math.hypot(at.x - p.x, at.z - p.z)
  if (far > matters) return ''
  const near = breaches.find((b) => Math.hypot(b.x - at.x, b.z - at.z) < 60)
  return (near?.says ?? 'More of them are coming in from the ' + compass(p, at)) + '. ' + opening(metres(far)) + ' ' + side(p, at) + '.'
}
/** Where a crowd on the move sets out and where it is bound, from the event that tells of it. A host on yesterday's page puts an arrow between them, which the relay lets nobody else have. */
export const herdOf = (event: string) => event.slice(5).split(/ [/>] /)
/** A crowd on the move, said only to those it is leaving or coming to. */
export function herdWords(from: string, to: string, here: string) {
  if (here === to) return 'A crowd is on its way here from ' + inWords(from) + '.'
  if (here === from) return 'A crowd here is moving off toward ' + inWords(to) + '.'
  return ''
}
/** Nothing left for the gun in hand: what else they carry that shoots, or the way to more. */
export const noRounds = (gun: string, other?: string, way?: string) =>
  `The ${gun.toLowerCase()} is empty. ` + (other ? `You still have the ${other.toLowerCase()}.` : way ? `The nearest cache is ${way}.` : 'Every cache is empty for now.')
/** The same for what no cache has rounds for. */
export const noMore = (gun: string) => `The ${gun.toLowerCase()} is empty, and there are no more rockets for it.`
/** Nothing left for anything they carry: the search of last resort (src/scavenge.ts), or the way to more. */
export const nothingLeft = (way?: string) => 'Nothing left. Get clear and stand still to search your pockets.' + (way ? ` The nearest cache is ${way}.` : '')
/** The end of the last magazine. */
export const lastRounds = (left: number) => `Only ${left} round${left === 1 ? '' : 's'} left.`
