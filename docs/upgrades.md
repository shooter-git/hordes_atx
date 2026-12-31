# Vehicle upgrades

Every vehicle has upgrade kits. Each kit waits at a real Austin site, placed
from its OpenStreetMap point, and shows on the map as an orange triangle. Carry
it to a vehicle of the right kind and Use beside it to fit it. You must stay
beside the vehicle, unhurt, with nobody driving. The catalog is
`src/upgrades.ts`; the behaviour is in `src/sim.ts` under "Vehicle kits".

A kit is lost with its vehicle. A wrecked car or boat loses its kits, and a
rebuilt Grackle starts bare. Lost kits wait at their sites again.

Police cruiser kits also fit the State trooper SUV, and Sedan kits the Tesla
Model 3 and Model Y.

| Vehicle | Kit | Site | Fit | What it does |
| --- | --- | --- | --- | --- |
| Grackle | Flamethrower kit | Seaholm Substation | 20 s | about 7.6 m of flame on the gun mount |
| Grackle | Searchlight pod | Police headquarters, East 8th | 20 s | a searchlight and a siren |
| Grackle | Cargo winch | Valero, I-35 service road | 20 s | lift a car or a crate on a sling and drop it |
| Grackle | Spare flight battery | Rivian, South Congress | 20 s | half as much flight again, heavier and slower |
| Grackle | Thermal camera | Dell Seton Medical Center | 20 s | warm bodies glow to 300 m, in the dark and through smoke, but not through walls or roofs |
| Grackle | Loudspeaker | Austin City Hall | 20 s | call the crowd to the spot under the sight |
| Paramotor | Large paramotor wing | REI, North Lamar | 12 s | glides further and lands softer, turns slower |
| Paramotor | Hand flares | Lone Star Riverboat dock | 8 s | drop a burning flare that draws the infected near it |
| Paramotor | Spare fuel can | Chevron, South Congress | 8 s | one refill in the air when the tank runs dry |
| Fire truck | Charged hose | Austin Fire Station 2 | 20 s | knocks the infected flat and puts out fires |
| Fire truck | Aerial ladder | Austin Fire Station 1 | 20 s | park beside a building and climb to its roof |
| Fire truck | Foam tank | Chevron, North Lamar | 12 s | a slick that slows the infected walking through it |
| Police cruiser | Push bumper | Police garage, East 8th | 12 s | rams barely hurt the car and throw the infected aside |
| Police cruiser | Light bar and PA | Police station, East 8th near Sabine | 12 s | turns the infected within about 150 m toward the car |
| Police cruiser | Road flare kit | Constable's office, West 10th and Guadalupe | 8 s | a line of flares behind the car the infected will not walk through |
| City bus | Bus armor plating | Flixbus stop, East 9th | 20 s | takes a third of the damage, heavies cannot shove it |
| City bus | Plow blade | Megabus stop, San Jacinto | 20 s | pushes cars, crowds and street fixtures aside |
| Pickup | Truck searchlight | Yeti, South Congress | 12 s | a roof lamp that marks rare infected it lights |
| Pickup | Portable generator | Chevron by I-35 | 12 s | powers a charging pad after the grid fails |
| Sedan | Remote car alarm | Gulf, East 7th | 8 s | set the alarm off from a distance |
| Sedan | Run-flat tires | Firestone, South Congress | 12 s | crashes cannot finish it off |
| Golf cart | Quiet motor kit | ChargePoint, Electric Drive | 12 s | the infected only hear it as close as a walker |
| Golf cart | Ammo trailer | Campus police building, Robert Dedman Drive | 12 s | carries a crate to restock the Grackle where it lands |
| E-scooter | Scooter battery | CapMetro Transit Store | 8 s | faster, and quicker off the mark |
| Bike | Bike rack | Mellow Johnny's Bike Shop | 8 s | carries one item so your hands are free |
| Pedicab | Passenger seat | Austin Tri Cyclist | 12 s | room for a third passenger, who shoots too |
| Kayak | Fishing tackle | Austin Rowing Club | 8 s | sit still on the water to catch a meal and heal |
| Kayak | Dry bag | Capital Cruises dock | 8 s | a capsize keeps what you carry |
| Pontoon boat | Bow gun mount | Lamar boat ramp | 20 s | an M249 on the bow |
| Pontoon boat | Barbecue grill | Farmers' Market, Republic Square | 12 s | the smoke draws every Gorger for blocks |
| Police cruiser | Ice cream truck jingle | Amy's Ice Creams, North Lamar | 8 s | the crowd for blocks follows the car wherever it goes |
| City bus | Fortress deck | German Texans Heritage Society | 20 s | a railed roof deck for four shooters, boarded on the move by rope ladders |
| Sedan | Ejector seat | Museum of the Weird | 20 s | Use at speed to punch out under a canopy; the car drives on and explodes |
| Paramotor | Crop duster | Texas State History Museum | 12 s | Pick it with X and Fire opens the spray: a line of fuel from the air, which a flare lights into a wall of fire |
| Hot air balloon | Rim gun mount | Capitol Checkpoint North | 20 s | an M249 on a rail round the basket, all the way round and nearly straight down |
| Hot air balloon | Propane bomb rack | Chevron, Barton Springs Road | 12 s | eight bottles that drop where the ring shows, from well above |
| Hot air balloon | Fireworks battery | Symphony Square | 12 s | five rockets at a time to the sight; the show draws the infected |
| Hot air balloon | Steering fans | Austin Air Duct Cleaning, Sabine Street | 20 s | push sideways against most winds, loudly, on propane |
| Hot air balloon | Anchor line | Zilker Park Boat Rental | 8 s | holds the balloon over a spot up to 60 m below, and lets go again |
| Hot air balloon | Tough envelope | ZACH Theatre | 20 s | holes leak a third as fast, and corners tear it less |

The balloon stands in Zilker Park. Its bomb rack, anchor line and envelope wait
within 1.2 km of it, on the south shore; the gun, the fireworks and the fans are
downtown.

## Using them

- **Fire selections.** Kits that add equipment put it on Fire: the hose, foam,
  light bar, road flares, pickup lamp, bow gun and grill. Switch between them
  with X, D-pad right, or a tap on the weapon panel. The Grackle's winch,
  thermal camera and loudspeaker join its payload list after the gun and
  thermite. On the paramotor the same keys go round the pilot's own weapon,
  the flares and the crop duster; choosing a weapon goes back to it. On the
  balloon they go round the pilot's own weapon, the rim gun, the bombs, the
  fireworks and the anchor.
- **From behind.** The bike rack, the ammo trailer and the fire truck's ladder
  are used from behind the vehicle. Its flanks still board it.
- **Restocking.**
  - Road flares, paramotor flares and the spare fuel can refill at a ready
    street ammo cache. Stop beside it, or land the paramotor by it.
  - The fire truck's water and foam fill while it is parked within 40 m of a
    fire station, or beside the lake. The hose then runs without its tank.
  - The bow gun takes the belts from a supply crate's battery pack.
  - The balloon's belts, bombs and rockets fill at a ready ammo cache beside
    where it lands, and at its mooring. A battery pack brings belts too.
  - Drive the golf cart over a supply crate to load it onto the trailer. A
    Grackle that lands beside the cart takes the crate.
- **Passengers.** No kit needed: every vehicle has the seats it would really
  have, listed in `src/seating.ts`. Cars, the SUV and the fire truck take three
  passengers, the pickup one in the cab and two in the bed, the city bus four,
  the pontoon boat three, the pedicab two, the golf cart and the Cybercab one.
  Two-wheelers, the kayak and the single-seat aircraft take none. Riders shoot
  their own weapons and Use gets them out. With nobody at the wheel, a rider who
  pushes forward or back takes it.
- **Loudspeaker and flares.** The infected they call keep heading for them,
  even past a player driving by, until they are within a few metres.
- **Kayak.** A capsize without the dry bag sinks what you carry. A kit sinks
  back to its site.
- **Ice cream jingle.** Its own Fire selection on the cruiser. While it plays,
  everything within 250 m chases the car itself.
- **Fortress deck.** Four railed seats on the bus roof, on top of the four inside, filled first, out of
  reach of the street. Rope ladders let a player grab on from up to 2.6 m
  beside the moving bus.
- **Ejector seat.** Above about 15 km/h, Use reads Eject. The seat throws you
  up under its own canopy and leaves your BASE rig as it was. The car runs on
  at full throttle and explodes when it hits something, slows sharply or
  after 10 s.
- **Crop duster.** With the boom picked, Fire opens and shuts the spray, and it
  runs on while the pilot shoots: 30 s of fuel, a patch every fifth of a second, drying off after 3 minutes. A flare,
  a fire or a blast on any patch lights it, and the fire runs down the line.

- **The balloon's kits.** All six fit together, and passengers keep shooting
  their own weapons. [The balloon's page](balloon.md#kits) has their numbers.

## Mariachi speaker

A battery boombox waits outside the Mexic-Arte Museum, carried in the hands
like a kit. Use throws it where the sight rests. While it plays, for 45 s,
the infected within 120 m come to it and those within 7 m stop and dance. A
shot or a blast smashes it. Another waits at the museum an hour after each
throw.
