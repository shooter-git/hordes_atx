import { apostrophe, minus } from './glyphs'
import type { Kit } from './upgrades'

// Everything there is to fly, ride and fit, opened by whoever wants it. A pad
// reads it a paragraph at a time (navigate in src/main.ts).
const text =
  '<p>Aim for the head. When they are close enough to touch, shove them back. It breaks off an attack and works during a reload, but it does no harm and your arms tire. Pipe bombs and fireworks draw the infected to where they land. Some of the dead drop rounds: walk over a box to take it.</p>' +
  '<details><summary>Turning, vehicles, flying and kits</summary>' +
  '<p tabindex="-1">To turn right around, press [turn], B on a pad, or double-tap the view on touch. It goes to the side you are moving or looking, or else to the right.</p>' +
  '<p tabindex="-1">Your headlamp comes on by itself in the dark, and the infected can see it. Put it out with [lamp], D-pad up or Lamp out, and your eyes get used to the dark in a few seconds. Night vision goggles show a dark street in green while you move and shoot. Street lamps, fire and your own shots blind them.</p>' +
  '<p tabindex="-1">Cars, buses, the fire truck and the pontoon boat have a horn: hold [horn], B on a pad, or Horn. The infected within earshot leave whatever they are at and come for the vehicle for as long as it sounds, so it can gather a herd, lead one away or draw them off a friend. A bus and a fire truck are heard furthest.</p>' +
  '<p tabindex="-1">Thermal imager · A firefighter' + apostrophe + 's camera, and a hard one to find: there is one at each of the two fire stations. Aim holds it to your eye, Fire swaps black and white, and the zoom goes to 2×. The freshly turned glow. Old ones are nearly as cold as the street, so look twice at a street that seems empty. It sees in the dark and through smoke, and not through walls, glass or water. The battery lasts two minutes of looking. The seat of anything with a motor charges it, and so does a charging pad with power. The Grackle has a thermal camera of its own as a kit.</p>' +
  '<p tabindex="-1">Upgrade kits wait at real sites across the city, marked as orange triangles on the map. Carry one to the vehicle it fits and Use beside it to fit it. Kits that add equipment put it on Fire: switch with [arm], D-pad right or a tap on the weapon panel. On the paramotor the same keys go round your own weapon, the flares and the crop duster; Fire then drops a flare or opens and shuts the spray, a flare lights the fuel, and choosing a weapon puts Fire back on it. With an ejector seat, Use at speed punches out of the car, which drives on and explodes. A mariachi speaker waits at the Mexic-Arte Museum: pick it up, Use to throw it, and the infected nearby stop to dance. Racks, trailers and the fire truck ladder work from behind the vehicle.</p>' +
  '<p tabindex="-1">Grackle · The roof of Sixth and Guadalupe. Enter the lobby on the south side of the tower, take the door marked Roof and follow the painted walk. Fly with [forward][left][back][right] or the left stick; [jump], A or Up climbs, [sprint], LB or Down sinks, and letting go hovers. Its M249 is on Fire, and aiming frees the gun from the nose. Its pad there always has power.</p>' +
  '<p tabindex="-1">Paramotor · County garage roof, San Antonio and 10th. Hold [forward], RB or the left stick forward to launch and climb. Release to glide. Steer with [left]/[right] or the left stick. Tap [jump], A or Flare to slow for landing. Holding the brakes too long stalls the wing.</p>' +
  '<p tabindex="-1">Shooting from the paramotor · You fly with both hands on the controls. Fire, Aim or Draw clips them away and brings out your weapon; Use or Stow puts it back, and so does a flare. The left stick or [forward] still climbs and steers with the weapon out. Then look, aim, fire, reload, switch and throw as you do on foot, all the way round to the cage behind you. While you aim or fire, the sight stays on its target as the wing turns. Rounds and throwables keep the speed of the wing: with a mouse, a ring shows where a round will land when that is off the crosshair; on touch and gamepads the shot is held on it for you. Guns kick, and the pilot swings, a shotgun most of all. There is no room to swing a bat.</p>' +
  '<p tabindex="-1">Hot air balloon · Moored on the open grass south of the lake; an orange balloon marks it on the map. Hold [forward], RB, the left stick forward or Burn to rise; [jump], A, the left stick back or Vent lets heat out to sink. The wind carries it and turns with height: the panel names where it blows here, higher and lower, so pick a height to pick a way. [left] and [right], the left stick or a thumb slid on Burn push it gently to your left or right. Up to three can ride, and all shoot all the way round. The burner is heard for a block. Shots and sharp corners tear the cloth, which sinks it gently; on the ground, Use patches it, and connects a propane tank you carry. High enough, Use bails out on a parachute.</p>' +
  '<p tabindex="-1">Balloon kits · [arm], D-pad right or a tap on the weapon panel goes round the pilot' + apostrophe + 's own weapon, the rim gun, the bombs, the fireworks and the anchor; choosing a weapon goes back to it. The rim gun turns with your view, all the way round and nearly straight down; Aim zooms it. The ring shows where a bomb would land, and turns red when you are too low: under about 80 ft the blast tears the balloon. Fireworks go to the crosshair and draw the infected for blocks. The anchor holds you over a spot from up to 200 ft: Burn climbs on the line, Vent comes down it, and Fire lets go. Steering fans push hard to the side, use propane and are heard. An ammo cache or the mooring fills the racks, and a battery pack brings belts.</p></details>'
// The player's own keys, in words that name some. Side by side they are WASD,
// or apart where one of them has more than a letter.
const keyed = (words: string, key: (action: string) => string | undefined) =>
  words
    .replace(/(\[\w+\]){2,}/g, (all) => (all.match(/\w+/g)!.every((action) => key(action)?.length === 1) ? all : all.replaceAll('][', '] [')))
    .replace(/\[(\w+)\]/g, (_, action: string) => key(action) ?? 'its key (not set)')
/** `key`: what the player has an action on, if anything. */
export const help = (key: (action: string) => string | undefined) => keyed(text, key)

// The controls of the device in hand, before all of that. Keys that can be
// changed are listed between the two, each on a button of its own. The third
// words are for an action that has no key.
const table = (rows: string[][]) => '<dl>' + rows.map(([what, how]) => '<dt>' + what + '</dt><dd>' + how + '</dd>').join('') + '</dl>'
const ways = {
  keys: [
    ['Look', 'Mouse'],
    ['Fire', 'Left click'],
    ['Aim', 'Right click, held'],
    ['Change gear', 'Wheel, or 1 to 9'],
    ['Zoom while aiming', 'Wheel, or + and ' + minus],
    ['Shove', '[shove], or right click with a melee weapon', 'Right click with a melee weapon. No key yet'],
    ['Turn around', '[turn], to the side you are moving', 'No key yet. Choose one below'],
    ['Horn', '[horn], held while driving', 'No key yet. Choose one below'],
    ['Headlamp', '[lamp], on or off', 'No key yet. Choose one below'],
    ['Night vision goggles', '[goggles], once you have found them', 'No key yet. Choose one below'],
    ['Talk to friends', '[talk], held, once voice chat is on', 'No key yet. Choose one below'],
  ],
  pad: [
    ['Move, look', 'Left and right stick'],
    ['Run', 'Press the left stick'],
    ['Fire, aim', 'RT, LT'],
    ['Reload', 'Y'],
    ['Shove', 'Press the right stick, or LT with a melee weapon'],
    ['Turn around', 'B'],
    ['Horn', 'B while driving, held'],
    ['Headlamp', 'D-pad up'],
    ['Night vision goggles', 'D-pad right, or up in a vehicle'],
    ['Use, get in or out', 'X'],
    ['Jump, brake', 'A'],
    ['Change gear', 'LB, RB'],
    ['Next kit', 'D-pad right'],
    ['Zoom while aiming', 'D-pad up, down'],
    ['Show everything', 'D-pad left, held'],
    ['Talk to friends', 'D-pad down, held, once voice chat is on'],
    ['Map, pause', 'View, Start'],
  ],
  touch: [
    ['Move', 'Left thumb on the stick'],
    ['Run', 'Push the stick all the way'],
    ['Look', 'Drag anywhere else'],
    ['Fire', 'Hold Fire, and slide it to turn'],
    ['Aim', 'Tap Aim, and again to stop'],
    ['Zoom while aiming', 'The Zoom button'],
    ['Shove', 'Its button when one is close, or Aim with a melee weapon'],
    ['Turn around', 'Tap the view twice'],
    ['Horn', 'Its button while driving, held'],
    ['Headlamp and goggles', 'Their button, after dark'],
    ['Change gear', 'Swap, or tap the weapon'],
    ['Use, get in or out', 'The button that comes up beside you'],
    ['Talk to friends', 'Its button, held, once voice chat is on'],
  ],
}
/** `key`: what the player has an action on, if anything. `voice`: there are friends to talk to. */
export const how = (device: keyof typeof ways, key: (action: string) => string | undefined, voice = false) =>
  table(
    ways[device].filter(([what]) => voice || what !== 'Talk to friends').map(([what, words, none]) => {
      const action = words.match(/\[(\w+)\]/)?.[1],
        has = action && key(action)
      return [what, !action ? words : has ? words.replace('[' + action + ']', has) : none]
    })
  )

// What each kit does, in the words shown as it is fitted.
const notes: Record<Kit, string> = {
  flame: 'about 7.6 m of flame on the gun mount',
  pod: 'a searchlight and a siren',
  winch: 'lift a car or a crate on a sling and drop it',
  cell: 'half as much flight again, heavier and slower',
  thermal: 'Pick it with [arm] and Fire turns it on: warm bodies glow to 300 m, in the dark and through smoke, but not through walls or roofs',
  speaker: 'call the crowd to the spot under the sight',
  wing: 'glides further and lands softer, turns slower',
  flares: 'drop a burning flare that draws the infected near it',
  can: 'one refill in the air when the tank runs dry',
  hose: 'knocks the infected flat and puts out fires',
  ladder: 'park beside a building and climb to its roof',
  foam: 'a slick that slows the infected walking through it',
  bumper: 'rams barely hurt the car and throw the infected aside',
  lights: 'turns the infected within about 150 m toward the car',
  spikes: 'a line of flares behind the car the infected will not walk through',
  armor: 'takes a third of the damage, heavies cannot shove it',
  plow: 'pushes cars, crowds and street fixtures aside',
  lamp: 'a roof lamp that marks rare infected it lights',
  generator: 'powers a charging pad after the grid fails',
  fob: 'set the alarm off from a distance',
  runflat: 'crashes cannot finish it off',
  silencer: 'the infected only hear it as close as a walker',
  trailer: 'carries a crate to restock the Grackle where it lands',
  battery: 'faster, and quicker off the mark',
  rack: 'carries one item so your hands are free',
  seat: 'room for a third passenger, who shoots as the others do',
  tackle: 'sit still on the water to catch a meal and heal',
  drybag: 'a capsize keeps what you carry',
  bowgun: 'an M249 on the bow',
  grill: 'the smoke draws every Gorger for blocks',
  jingle: 'the crowd for blocks follows the car wherever it goes',
  fortress: 'a railed roof deck for four shooters, boarded on the move by rope ladders',
  ejector: 'Use at speed to punch out under a canopy; the car drives on and explodes',
  duster: 'Pick it with [arm] and Fire opens the spray: a line of fuel from the air, which a flare lights into a wall of fire',
  rimgun: 'Pick it with [arm]: an M249 on a rail round the basket, all the way round and nearly straight down',
  bombs: 'Pick it with [arm], look down, and Fire drops one on the ring; stay well above it',
  fireworks: 'Pick it with [arm] and Fire sends five rockets to the sight; the show draws the infected',
  fans: 'push sideways against most winds, loudly, on propane',
  anchor: 'Pick it with [arm]: Fire drops the hook within 60 m and holds the balloon there, and again lets go',
  tough: 'holes leak a third as fast, and corners tear it less',
}
export const kitNote = (kit: Kit, key: (action: string) => string | undefined) => keyed(notes[kit], key)
