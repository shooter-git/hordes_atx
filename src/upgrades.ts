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
  | 'rimgun' | 'bombs' | 'fireworks' | 'fans' | 'anchor' | 'tough'
export type KitSpec = { name: string; vehicle: string; fit: number; site: [number, number] }
const grackle = Object.fromEntries((config.grackle.kits as [string, number, number, string][]).map(([k, x, z]) => [k, [x, z]])) as Record<string, [number, number]>
// Sites in map metres from OpenStreetMap points: x = (lon + 97.74) * 96200,
// z = (30.2747 - lat) * 110980. The place is named beside each.
export const kits: Record<Kit, KitSpec> = {
  flame: { name: 'Flamethrower kit', vehicle: 'Grackle', fit: 20, site: grackle.flame },
  pod: { name: 'Searchlight pod', vehicle: 'Grackle', fit: 20, site: grackle.pod },
  winch: { name: 'Cargo winch', vehicle: 'Grackle', fit: 20, site: [573, 634] }, // Valero, I-35 service road
  cell: { name: 'Spare flight battery', vehicle: 'Grackle', fit: 20, site: [-595, 1663] }, // Rivian, South Congress
  thermal: { name: 'Thermal camera', vehicle: 'Grackle', fit: 20, site: [572, -95] }, // Dell Seton Medical Center, East 15th Street
  speaker: { name: 'Loudspeaker', vehicle: 'Grackle', fit: 20, site: [-692, 1100] }, // Austin City Hall
  wing: { name: 'Large paramotor wing', vehicle: 'Paramotor', fit: 12, site: [-1277, 324] }, // REI, North Lamar
  flares: { name: 'Hand flares', vehicle: 'Paramotor', fit: 8, site: [-752, 1421] }, // Lone Star Riverboat dock
  can: { name: 'Spare fuel can', vehicle: 'Paramotor', fit: 8, site: [-698, 1967] }, // Chevron, South Congress
  hose: { name: 'Charged hose', vehicle: 'Fire truck', fit: 20, site: [-356, -861] }, // Austin Fire Station 2
  ladder: { name: 'Aerial ladder', vehicle: 'Fire truck', fit: 20, site: [65, 1004] }, // Austin Fire Station 1
  foam: { name: 'Foam tank', vehicle: 'Fire truck', fit: 12, site: [-1106, -273] }, // Chevron, North Lamar
  bumper: { name: 'Push bumper', vehicle: 'Police cruiser', fit: 12, site: [483, 717] }, // APD Garage, East 8th
  lights: { name: 'Light bar and PA', vehicle: 'Police cruiser', fit: 12, site: [412, 756] }, // APD Downtown Patrol
  spikes: { name: 'Road flare kit', vehicle: 'Police cruiser', fit: 8, site: [-428, 198] }, // Travis County Constable, Lavaca
  armor: { name: 'Bus armor plating', vehicle: 'City bus', fit: 20, site: [539, 677] }, // Flixbus stop, East 9th
  plow: { name: 'Plow blade', vehicle: 'City bus', fit: 20, site: [260, -211] }, // Megabus stop, San Jacinto
  lamp: { name: 'Truck searchlight', vehicle: 'Pickup', fit: 12, site: [-615, 1711] }, // Yeti, South Congress
  generator: { name: 'Portable generator', vehicle: 'Pickup', fit: 12, site: [589, 986] }, // Chevron by I-35
  fob: { name: 'Remote car alarm', vehicle: 'Sedan', fit: 8, site: [465, 899] }, // Gulf, East 7th
  runflat: { name: 'Run-flat tires', vehicle: 'Sedan', fit: 12, site: [-569, 1813] }, // Firestone, South Congress
  silencer: { name: 'Quiet motor kit', vehicle: 'Golf cart', fit: 12, site: [-1378, 860] }, // ChargePoint, Electric Drive
  trailer: { name: 'Ammo trailer', vehicle: 'Golf cart', fit: 12, site: [920, -1040] }, // University Police Building
  battery: { name: 'Scooter battery', vehicle: 'E-scooter', fit: 8, site: [-196, -586] }, // CapMetro Transit Store
  rack: { name: 'Bike rack', vehicle: 'Bike', fit: 8, site: [-1449, 785] }, // Mellow Johnny's Bike Shop
  seat: { name: 'Passenger seat', vehicle: 'Pedicab', fit: 12, site: [-1403, 1675] }, // Austin Tri Cyclist
  tackle: { name: 'Fishing tackle', vehicle: 'Kayak', fit: 8, site: [-181, 1563] }, // Austin Rowing Club
  drybag: { name: 'Dry bag', vehicle: 'Kayak', fit: 8, site: [-702, 1481] }, // Capital Cruises dock
  bowgun: { name: 'Bow gun mount', vehicle: 'Pontoon boat', fit: 20, site: [-1322, 1164] }, // Lamar boat ramp
  grill: { name: 'Barbecue grill', vehicle: 'Pontoon boat', fit: 12, site: [-684, 823] }, // Farmers' Market, Republic Square
  jingle: { name: 'Ice cream truck jingle', vehicle: 'Police cruiser', fit: 8, site: [-1084, -204] }, // Amy's Ice Creams, North Lamar
  fortress: { name: 'Fortress deck', vehicle: 'City bus', fit: 20, site: [345, 514] }, // German Texans Heritage Society
  ejector: { name: 'Ejector seat', vehicle: 'Sedan', fit: 20, site: [121, 849] }, // Museum of the Weird
  duster: { name: 'Crop duster', vehicle: 'Paramotor', fit: 12, site: [81, -621] }, // Texas State History Museum
  rimgun: { name: 'Rim gun mount', vehicle: 'Hot air balloon', fit: 20, site: [43, -198] }, // Capitol Checkpoint North, beside its drive
  bombs: { name: 'Propane bomb rack', vehicle: 'Hot air balloon', fit: 12, site: [-2045, 1446] }, // Chevron, Barton Springs Road
  fireworks: { name: 'Fireworks battery', vehicle: 'Hot air balloon', fit: 12, site: [479, 367] }, // Symphony Square
  fans: { name: 'Steering fans', vehicle: 'Hot air balloon', fit: 20, site: [373, 1024] }, // Austin Air Duct Cleaning, Sabine Street
  anchor: { name: 'Anchor line', vehicle: 'Hot air balloon', fit: 8, site: [-2643, 1150] }, // Zilker Park Boat Rental
  tough: { name: 'Tough envelope', vehicle: 'Hot air balloon', fit: 20, site: [-1761, 1147] }, // ZACH Theatre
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
export const kitSites = kitIds.map((k) => [k, ...kits[k].site]) as [Kit, number, number][]
export const kitByName = new Map(kitIds.map((k) => [kits[k].name, k]))

// What each kit's equipment does, after real equipment where there is one.
export const gear = {
  // A sling load hangs on a 6 m line. A car costs the aircraft much of its
  // speed and climb; a crate little.
  winch: { reach: 4.5, below: [2.5, 30], line: 6, car: { speed: 0.6, climb: 0.55, draw: 1.6 }, crate: { speed: 0.9, climb: 0.9, draw: 1.1 }, crush: 26, hurt: 6 },
  // A second pack: 1.5 times the endurance for about 11 kg more.
  cell: { endurance: 1.5, speed: 0.92, climb: 0.85, ceiling: 330 },
  // Uncooled thermal core: warm bodies show to 300 m, in the dark and through
  // smoke. Walls and roofs stop it.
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
  armor: { damage: 0.35 },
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
  // Bass and catfish bite in Lady Bird Lake: half a minute still on the water.
  tackle: { time: 30, heal: 30 },
  bowgun: { mag: 200, reserve: 800 },
  grill: { gorger: 600, smell: 90 },
  // A loud, looping chime: the crowd within 250 m chases the car itself.
  jingle: { radius: 250 },
  // Four railed seats on the roof, out of reach of the street; rope ladders
  // let a player grab on from beside the moving bus.
  fortress: { grab: 2.6 },
  // A rocket-catapult seat: up at 15 m/s under its own canopy. The car runs
  // on at full throttle for up to 10 s and explodes where it stops.
  ejector: { speed: 4, up: 15, run: 10 },
  // An ag spray boom: 30 s of fuel, a patch every 12 ticks, each burning 20 s
  // once lit and lighting the next within reach.
  duster: { tank: 30, every: 12, last: 180, burn: 20, radius: 1.6, reach: 3, cap: 160 },
  // The balloon's. Belts as on the pontoon's bow.
  rimgun: { mag: 200, reserve: 800 },
  // Barbecue bottles, 9 kg each. blow: how far up the blast shoves the
  // balloon and tears its cloth; safe: the least height that is clear of it.
  bombs: { count: 8, gap: 0.45, radius: 8.5, damage: 330, safe: 24, tear: 270, shove: 4.5 },
  // Five rockets to a salvo, a sixth of a second apart, and the crowd that
  // comes to watch.
  fireworks: { count: 6, shells: 5, every: 10, gap: 1.6, speed: 62, reach: 180, radius: 6, damage: 130, show: 160, time: 14 },
  // Against the wind up to about 240 m; heard further than the burner.
  fans: { push: 9, burn: 0.25, noise: 90 },
  // Metres of line, how fast it runs out, how far a gust may drag it, and the
  // litres a second that keep it level.
  anchor: { height: 60, pay: 30, slack: 25, burn: 0.06 },
  tough: { leak: 1 / 3, tear: 0.25 },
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
