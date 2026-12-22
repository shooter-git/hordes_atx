import config from './data/districts.json'

// Upgrade kits for every vehicle. Each waits at a real Austin site, taken from
// OpenStreetMap, is carried there on foot and fitted beside its vehicle. A
// fitted kit is lost with the vehicle: an aircraft rebuilt, a car wrecked. It
// then waits at its site again.
// fit: seconds of work beside the vehicle. vehicle: the body it fits.
// mode: the selection it adds to Fire, cycled with the Arm key (X).
export type Kit =
  | 'flame' | 'pod' | 'winch' | 'cell' | 'thermal' | 'speaker'
  | 'wing' | 'flares' | 'can'
  | 'hose' | 'ladder' | 'foam'
  | 'bumper' | 'lights' | 'spikes'
  | 'armor' | 'plow'
  | 'lamp' | 'generator'
  | 'fob' | 'runflat'
  | 'silencer' | 'trailer'
  | 'battery' | 'rack' | 'seat'
  | 'tackle' | 'drybag'
  | 'bowgun' | 'grill'
  | 'jingle' | 'fortress' | 'ejector' | 'duster'
export type KitSpec = { name: string; vehicle: string; fit: number; site: [number, number, string]; note: string }
const grackle = Object.fromEntries((config.grackle.kits as [string, number, number, string][]).map(([k, x, z, n]) => [k, [x, z, n]])) as Record<string, [number, number, string]>
// Sites in map metres from OpenStreetMap points: x = (lon + 97.74) * 96200,
// z = (30.2747 - lat) * 110980.
export const kits: Record<Kit, KitSpec> = {
  flame: { name: 'Flamethrower kit', vehicle: 'Grackle', fit: 20, site: grackle.flame, note: 'about 7.6 m of flame on the gun mount' },
  pod: { name: 'Searchlight pod', vehicle: 'Grackle', fit: 20, site: grackle.pod, note: 'a searchlight and a siren' },
  winch: { name: 'Cargo winch', vehicle: 'Grackle', fit: 20, site: [573, 634, 'Valero, I-35 service road'], note: 'lift a car or a crate on a sling and drop it' },
  cell: { name: 'Spare flight battery', vehicle: 'Grackle', fit: 20, site: [-595, 1663, 'Rivian, South Congress'], note: 'half as much flight again, heavier and slower' },
  thermal: { name: 'Thermal camera', vehicle: 'Grackle', fit: 20, site: [549, -244, 'Dell Seton Medical Center'], note: 'see the infected through roofs and in the dark' },
  speaker: { name: 'Loudspeaker', vehicle: 'Grackle', fit: 20, site: [-692, 1100, 'Austin City Hall'], note: 'call the crowd to the spot under the sight' },
  wing: { name: 'Large paramotor wing', vehicle: 'Paramotor', fit: 12, site: [-1277, 324, 'REI, North Lamar'], note: 'glides further and lands softer, turns slower' },
  flares: { name: 'Hand flares', vehicle: 'Paramotor', fit: 8, site: [-752, 1421, 'Lone Star Riverboat dock'], note: 'drop a burning flare that draws the infected near it' },
  can: { name: 'Spare fuel can', vehicle: 'Paramotor', fit: 8, site: [-698, 1967, 'Chevron, South Congress'], note: 'one refill in the air when the tank runs dry' },
  hose: { name: 'Charged hose', vehicle: 'Fire truck', fit: 20, site: [-356, -861, 'Austin Fire Station 2'], note: 'knocks the infected flat and puts out fires' },
  ladder: { name: 'Aerial ladder', vehicle: 'Fire truck', fit: 20, site: [65, 1004, 'Austin Fire Station 1'], note: 'park beside a building and climb to its roof' },
  foam: { name: 'Foam tank', vehicle: 'Fire truck', fit: 12, site: [-1106, -273, 'Chevron, North Lamar'], note: 'a slick that slows the infected walking through it' },
  bumper: { name: 'Push bumper', vehicle: 'Police cruiser', fit: 12, site: [483, 717, 'APD Garage, East 8th'], note: 'rams barely hurt the car and throw the infected aside' },
  lights: { name: 'Light bar and PA', vehicle: 'Police cruiser', fit: 12, site: [412, 756, 'APD Downtown Patrol'], note: 'turns the infected within about 150 m toward the car' },
  spikes: { name: 'Road flare kit', vehicle: 'Police cruiser', fit: 8, site: [-428, 198, 'Travis County Constable, Lavaca'], note: 'a line of flares behind the car the infected will not walk through' },
  armor: { name: 'Bus armor plating', vehicle: 'City bus', fit: 20, site: [539, 677, 'Flixbus stop, East 9th'], note: 'takes a third of the damage, heavies cannot shove it, four riders' },
  plow: { name: 'Plow blade', vehicle: 'City bus', fit: 20, site: [260, -211, 'Megabus stop, San Jacinto'], note: 'pushes cars, crowds and street fixtures aside' },
  lamp: { name: 'Truck searchlight', vehicle: 'Pickup', fit: 12, site: [-615, 1711, 'Yeti, South Congress'], note: 'a roof lamp that marks rare infected it lights' },
  generator: { name: 'Portable generator', vehicle: 'Pickup', fit: 12, site: [589, 986, 'Chevron by I-35'], note: 'powers a charging pad after the grid fails' },
  fob: { name: 'Remote car alarm', vehicle: 'Sedan', fit: 8, site: [465, 899, 'Gulf, East 7th'], note: 'set the alarm off from a distance' },
  runflat: { name: 'Run-flat tires', vehicle: 'Sedan', fit: 12, site: [-569, 1813, 'Firestone, South Congress'], note: 'crashes cannot finish it off' },
  silencer: { name: 'Quiet motor kit', vehicle: 'Golf cart', fit: 12, site: [-1378, 860, 'ChargePoint, Electric Drive'], note: 'the infected only hear it as close as a walker' },
  trailer: { name: 'Ammo trailer', vehicle: 'Golf cart', fit: 12, site: [920, -1040, 'University Police Building'], note: 'carries a crate to restock the Grackle where it lands' },
  battery: { name: 'Scooter battery', vehicle: 'E-scooter', fit: 8, site: [-196, -586, 'CapMetro Transit Store'], note: 'faster, and quicker off the mark' },
  rack: { name: 'Bike rack', vehicle: 'Bike', fit: 8, site: [-1449, 785, "Mellow Johnny's Bike Shop"], note: 'carries one item so your hands are free' },
  seat: { name: 'Passenger seat', vehicle: 'Pedicab', fit: 12, site: [-1403, 1675, 'Austin Tri Cyclist'], note: 'a second player rides and shoots' },
  tackle: { name: 'Fishing tackle', vehicle: 'Kayak', fit: 8, site: [-181, 1563, 'Austin Rowing Club'], note: 'sit still on the water to catch a meal and heal' },
  drybag: { name: 'Dry bag', vehicle: 'Kayak', fit: 8, site: [-702, 1481, 'Capital Cruises dock'], note: 'a capsize keeps what you carry' },
  bowgun: { name: 'Bow gun mount', vehicle: 'Pontoon boat', fit: 20, site: [-1322, 1164, 'Lamar boat ramp'], note: 'an M249 on the bow' },
  grill: { name: 'Barbecue grill', vehicle: 'Pontoon boat', fit: 12, site: [-684, 823, "Farmers' Market, Republic Square"], note: 'the smoke draws every Gorger for blocks' },
  jingle: { name: 'Ice cream truck jingle', vehicle: 'Police cruiser', fit: 8, site: [-1084, -204, "Amy's Ice Creams, North Lamar"], note: 'the crowd for blocks follows the car wherever it goes' },
  fortress: { name: 'Fortress deck', vehicle: 'City bus', fit: 20, site: [345, 514, 'German Texans Heritage Society'], note: 'a railed roof deck for four shooters, boarded on the move by rope ladders' },
  ejector: { name: 'Ejector seat', vehicle: 'Sedan', fit: 20, site: [121, 849, 'Museum of the Weird'], note: 'Use at speed to punch out under a canopy; the car drives on and explodes' },
  duster: { name: 'Crop duster', vehicle: 'Paramotor', fit: 12, site: [81, -621, 'Texas State History Museum'], note: 'Pick it with X and Fire opens the spray: a line of fuel from the air, which a flare lights into a wall of fire' },
}
export const kitIds = Object.keys(kits) as Kit[]
// The mariachi speaker is a throwable found at the Mexic-Arte Museum.
export const mariachi = 'Mariachi speaker'
export const mariachiSite: [number, number, string] = [-271, 872, 'Mexic-Arte Museum']
// Bodies near enough to another's to take its kits: the troopers' SUV carries
// patrol gear, the two family Teslas what fits any sedan.
const cousins: Record<string, string> = { 'State trooper SUV': 'Police cruiser', 'Tesla Model 3': 'Sedan', 'Tesla Model Y': 'Sedan' }
export const kitBody = (name: string) => cousins[name] ?? name
export const kitName = Object.fromEntries(kitIds.map((k) => [k, kits[k].name])) as Record<Kit, string>
export const kitSites = kitIds.map((k) => [k, ...kits[k].site]) as [Kit, number, number, string][]
export const kitByName = new Map(kitIds.map((k) => [kits[k].name, k]))

// What each kit's equipment does, after real equipment where there is one.
export const gear = {
  // A sling load hangs on a 6 m line. A car costs the aircraft much of its
  // speed and climb; a crate little.
  winch: { reach: 4.5, below: [2.5, 30], line: 6, car: { speed: 0.6, climb: 0.55, draw: 1.6 }, crate: { speed: 0.9, climb: 0.9, draw: 1.1 }, crush: 26, hurt: 6 },
  // A second pack: 1.5 times the endurance for about 11 kg more.
  cell: { endurance: 1.5, speed: 0.92, climb: 0.85, ceiling: 330 },
  // Uncooled thermal core: bodies read through roofs and lobbies to 300 m.
  thermal: { range: 300, draw: 0.004 / 0.45, max: 80 },
  // A long-range voice and tone speaker: the crowd within 450 m goes to the
  // marked spot for a minute.
  speaker: { radius: 450, time: 60, reach: 600, draw: 0.006 / 0.45 },
  // A larger reflex wing: less sink, a softer flare, slower roll.
  wing: { sink: 0.37, roll: 0.72, landing: 1.2, trim: -0.6 },
  // Red road and marine flares: about 15 minutes of burn, here a minute's lure.
  flares: { count: 4, radius: 150, time: 60 },
  can: { fuel: 8 },
  // A 1.75 in attack line at about 150 gpm from the pump: roughly 22 m of
  // stream. The tank holds a minute and a half; a fire station or the lake
  // refills it.
  hose: { reach: 22, cone: 0.1, push: 2.4, stun: 0.8, dps: 4, tank: 90, refill: 3, station: 40, lake: 12 },
  // A 100 ft aerial: roofs up to about 30 m beside the parked truck.
  ladder: { reach: 9, height: 30, top: 3 },
  // Class A foam: the patch lasts a minute and a half and halves pace and more.
  foam: { tank: 60, radius: 2.2, time: 90, slow: 0.35, cap: 60 },
  bumper: { ram: 0.2, crash: 0.5, throw: 1.6 },
  lights: { radius: 150 },
  // Six flares across a 12 m carriageway behind the car, burning 30 s.
  spikes: { count: 3, width: 12, back: 3.5, time: 30 },
  armor: { damage: 0.35, riders: 4 },
  plow: { crash: 0.4 },
  lamp: { range: 120, cone: 0.16 },
  // Run a cable up to the pad from the street: about 40 m.
  generator: { reach: 40 },
  fob: { range: 600, near: 15 },
  runflat: { floor: 8, crash: 0.6 },
  silencer: { hearing: 31 },
  // An electric car's tyres still carry, but not half as far as an engine.
  electric: { hearing: 52 },
  battery: { speed: 14, accel: 8.5 },
  seat: { riders: 1 },
  // Bass and catfish bite in Lady Bird Lake: half a minute still on the water.
  tackle: { time: 30, heal: 30 },
  bowgun: { mag: 200, reserve: 800 },
  grill: { gorger: 600, smell: 90 },
  // A loud, looping chime: the crowd within 250 m chases the car itself.
  jingle: { radius: 250 },
  // Four railed seats on the roof, out of reach of the street; rope ladders
  // let a player grab on from beside the moving bus.
  fortress: { seats: 4, deck: 3.45, grab: 2.6 },
  // A rocket-catapult seat: up at 15 m/s under its own canopy. The car runs
  // on at full throttle for up to 10 s and explodes where it stops.
  ejector: { speed: 4, up: 15, run: 10 },
  // An ag spray boom: 30 s of fuel, a patch every 12 ticks, each burning 20 s
  // once lit and lighting the next within reach.
  duster: { tank: 30, every: 12, last: 180, burn: 20, radius: 1.6, reach: 3, cap: 160 },
  // A battery boombox playing a mariachi set: the infected within 120 m come;
  // within 7 m they stop and dance until it is shot or its battery dies.
  mariachi: { hear: 120, dance: 7, time: 45, hp: 60, restock: 1 },
}
// Equipment the Fire key works, in Arm order, for each fitted kit.
export const modes: Partial<Record<Kit, string[]>> = {
  hose: ['hose'], foam: ['foam'], lights: ['lights'], spikes: ['spikes'], jingle: ['jingle'], lamp: ['lamp'], bowgun: ['bowgun'], grill: ['grill'],
}
export const modeName: Record<string, string> = {
  hose: 'Hose', foam: 'Foam', lights: 'Lights', spikes: 'Flares', jingle: 'Jingle', lamp: 'Lamp', bowgun: 'M249', grill: 'Grill',
}
