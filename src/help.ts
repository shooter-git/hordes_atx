import { apostrophe, minus } from './glyphs'
import type { Kit } from './upgrades'

// The text above the key bindings, for everything there is to fly, ride and fit.
export const help =
  '<p>Move with WASD. Look with your mouse, fire with left click and aim with right click. Use the wheel or number keys to switch gear. Space brakes while driving.</p>' +
  '<p>Hold Aim to zoom the game camera. While zoomed, use the wheel, + and ' + minus + ', D-pad up or down, or the Zoom button. On touch, tap Aim again to leave zoom.</p>' +
  '<p>Aim for the head. When they are close enough to touch, shove them back with V, a press of the right stick or the Shove button; with a melee weapon in hand, Aim shoves too. It breaks off an attack and works during a reload, but it does no harm and your arms tire. Pipe bombs and fireworks draw the infected to where they land. Some of the dead drop rounds: walk over a box to take it.</p>' +
  '<p>On touch, drag to look and push the stick fully to sprint. On a pad, use both sticks, RT to fire, LT to aim, X to interact, Y to reload, A to jump or brake, LB / RB for gear, L3 to sprint, R3 to shove, View for the map and Start to pause.</p>' +
  '<p>To turn right around, press T, B on a pad, or double-tap the view on touch. It goes to the side you are moving or looking, or else to the right.</p>' +
  '<p>Cars, buses, the fire truck and the pontoon boat have a horn: hold H, B on a pad, or Horn. The infected within earshot leave whatever they are at and come for the vehicle for as long as it sounds, so it can gather a herd, lead one away or draw them off a friend. A bus and a fire truck are heard furthest.</p>' +
  '<p>Upgrade kits wait at real sites across the city, marked as orange triangles on the map. Carry one to the vehicle it fits and Use beside it to fit it. Kits that add equipment put it on Fire: switch with X, D-pad right or a tap on the weapon panel. On the paramotor the same keys go round your own weapon, the flares and the crop duster; Fire then drops a flare or opens and shuts the spray, a flare lights the fuel, and choosing a weapon puts Fire back on it. With an ejector seat, Use at speed punches out of the car, which drives on and explodes. A mariachi speaker waits at the Mexic-Arte Museum: pick it up, Use to throw it, and the infected nearby stop to dance. Racks, trailers and the fire truck ladder work from behind the vehicle.</p>' +
  '<p>Grackle · The roof of Sixth and Guadalupe. Enter the lobby on the south side of the tower, take the door marked Roof and follow the painted walk. Fly with WASD or the left stick; Space, A or Up climbs, Shift, LB or Down sinks, and letting go hovers. Its M249 is on Fire, and aiming frees the gun from the nose. Its pad there always has power.</p>' +
  '<p>Paramotor · County garage roof, San Antonio and 10th. Hold W, RB or the left stick forward to launch and climb. Release to glide. Steer with A/D or the left stick. Tap Space, A or Flare to slow for landing. Holding the brakes too long stalls the wing.</p>' +
  '<p>Shooting from the paramotor · You fly with both hands on the controls. Fire, Aim or Draw clips them away and brings out your weapon; Use or Stow puts it back, and so does a flare. The left stick or W still climbs and steers with the weapon out. Then look, aim, fire, reload, switch and throw as you do on foot, all the way round to the cage behind you. While you aim or fire, the sight stays on its target as the wing turns. Rounds and throwables keep the speed of the wing: with a mouse, a ring shows where a round will land when that is off the crosshair; on touch and gamepads the shot is held on it for you. Guns kick, and the pilot swings, a shotgun most of all. There is no room to swing a bat.</p>' +
  '<p>Hot air balloon · Moored on the open grass south of the lake; an orange balloon marks it on the map. Hold W, RB, the left stick forward or Burn to rise; Space, A, the left stick back or Vent lets heat out to sink. The wind carries it and turns with height: the panel names where it blows here, higher and lower, so pick a height to pick a way. A and D, the left stick or a thumb slid on Burn push it gently to your left or right. Up to three can ride, and all shoot all the way round. The burner is heard for a block. Shots and sharp corners tear the cloth, which sinks it gently; on the ground, Use patches it, and connects a propane tank you carry. High enough, Use bails out on a parachute.</p>' +
  '<p>Balloon kits · X, D-pad right or a tap on the weapon panel goes round the pilot' + apostrophe + 's own weapon, the rim gun, the bombs, the fireworks and the anchor; choosing a weapon goes back to it. The rim gun turns with your view, all the way round and nearly straight down; Aim zooms it. The ring shows where a bomb would land, and turns red when you are too low: under about 80 ft the blast tears the balloon. Fireworks go to the crosshair and draw the infected for blocks. The anchor holds you over a spot from up to 200 ft: Burn climbs on the line, Vent comes down it, and Fire lets go. Steering fans push hard to the side, use propane and are heard. An ammo cache or the mooring fills the racks, and a battery pack brings belts.</p>'

// What each kit does, in the words shown as it is fitted.
export const kitNotes: Record<Kit, string> = {
  flame: 'about 7.6 m of flame on the gun mount',
  pod: 'a searchlight and a siren',
  winch: 'lift a car or a crate on a sling and drop it',
  cell: 'half as much flight again, heavier and slower',
  thermal: 'see the infected through roofs and in the dark',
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
  duster: 'Pick it with X and Fire opens the spray: a line of fuel from the air, which a flare lights into a wall of fire',
  rimgun: 'Pick it with X: an M249 on a rail round the basket, all the way round and nearly straight down',
  bombs: 'Pick it with X, look down, and Fire drops one on the ring; stay well above it',
  fireworks: 'Pick it with X and Fire sends five rockets to the sight; the show draws the infected',
  fans: 'push sideways against most winds, loudly, on propane',
  anchor: 'Pick it with X: Fire drops the hook within 60 m and holds the balloon there, and again lets go',
  tough: 'holes leak a third as fast, and corners tear it less',
}
