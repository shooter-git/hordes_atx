# Vehicles and driver's views

Every street and lake vehicle, its driver's view and its fitted upgrade kits are modelled by script and loaded from `public/models/fleet/`. Most designs, names and liveries are fictional. Austin Fire's Engine 1, the Teslas, the Waymo and the Zoox are drawn after the real ones ([references](#references)). The two patrol cars belong to [invented forces](#the-patrol-cars-markings). The Grackle and the paramotor come from the [weapons and gear](arsenal.md) pipeline ([paramotor](paramotor.md)).

## Making them

```bash
pipeline/fleet/build.sh
```

- **Surfaces** (`solid.py`): a body is a function of the curves of its side, front and top views, blended at the edges. It is meshed at about 12 mm and settled onto the true surface, so highlights run smoothly over it. The mesh is then split along further curves: glass, lamps, grilles, wheel arches and panel gaps have exact edges at any level of detail.
- **Vehicles:** `sedan.py`, `police.py` (what a patrol car adds to the sedan), `pickup.py`, `bus.py`, `fire.py` and `small.py`. `carbody.py` is one recipe for a car shell; `tesla.py` (Model 3, Model Y, Cybercab), `waymo.py` and `trooper.py` give it their curves. `cybertruck.py` and `zoox.py` have shapes of their own. `cockpit.py` makes the driver's views, `kits.py` the upgrade kits.
- **Finishes:** each vertex names a finish from `src/data/finish.json`.
- **Packing** (`pack.mjs`): three levels of detail share one set of vertices. Ambient light is worked out per vertex, and the result is quantized and compressed with meshoptimizer. All 39 files come to 4.4 MB. No textures are downloaded.

Hubs, tyre radii and overall size match `hulls` and the seats in the simulation; `tests/fleet.test.ts` holds them there.

## In the game

- `src/fleetModel.ts` loads the files once a run is being drawn. Until then, or if one fails, the simpler body built in `src/fleet.ts` is used.
- `src/fleetShade.ts` is the one shader. Reflections come from the skyline probes the windows already used. Panel gaps are drawn from a distance kept in the vertices, so they stay a clean line at any range. Road dirt, dust, scratches, blood and cracked glass come from a small tile made at start, placed by the vehicle's id. The id also picks the paint, inside and out.
- `src/fleetSheet.ts` draws number plates, lettering, dials and screens with the page's fonts.
- Head and tail lamps light with a driver aboard, brake lamps on slowing, and the light bars flash. A wreck is dented, burnt and missing its glass.
- **Crash damage** (`src/softBody.ts`): bodywork bends where it was struck, and the shadow, lamp glow, fitted bumper or plow, wheels and the driver's view of the bonnet go with it. [What breaks a vehicle](vehicle-damage.md) has the numbers and how it works.
- **Windows** (`src/windows.ts`): a passenger under a roof winds down the window beside them, in 1.3 seconds, and it stays down. The bus and the Zoox have none that open. A shot takes out whatever whole pane is still in its way: side and rear glass goes at once, a windscreen cracks at the first round and goes at the second. `findPanes` in `src/fleetModel.ts` tells the panes apart as a model loads and numbers their corners in a spare byte, so this adds no draws and no download. The bodies are modelled as a skin, so `reveals` also runs a 5 cm band of trim inward round every pane as the model loads: without it a pillar beside an empty window is a sheet of metal, and a wire seen edge-on. That is at most about 700 triangles a car, close up only. A passenger aiming out leans to the middle of their window, clear of the pillars. Each player's own game works it out from who is aboard and who fires; it is not saved or sent, so somebody who joins later sees a shot-out window whole. Past the middle distance a vehicle is one opaque piece and its windows look shut.
- **Bullet holes and blasts** (also `src/windows.ts`): the simulation says where a round met a vehicle's hull, which is only a box, so each hole is kept as a point and the way the round was going, and the shader follows that line to the skin. A vehicle keeps its last 20; one nobody has shot pays for a single comparison. A round from outside also cracks or takes the pane it passes through. A blast takes every window within six tenths of its reach, and out to its full reach those that face it; petrol and signal flares take none. Like the windows, this is each player's own drawing and starts afresh in a new run.
- Drivers sit on the left. `seats` in `src/fleet.ts` moves only the camera to that seat: the simulation still aims from the vehicle's centre, and collides from there and from the middle of its nose or tail. The dash is laid out from the wheel, and the cabin extends to the right.
- A robotaxi nobody has taken blinks its hazards. The Cybercab and the Zoox have no wheel, so a yoke and a tablet reading MANUAL OVERRIDE are clamped in.
- Mirrors show a painted-in road, roofline and sky, not a second view of the scene: other vehicles and the infected are not in them.
- The speedometer and hull gauge read the vehicle, and the wheel follows the steering. Sun falls into the cabin through the windows.

A vehicle is two draws near by (body and glass) and one beyond about 44 m. Under way, its wheels are drawn separately.

| Triangles | Before | Near | Middle | Far |
| --- | --- | --- | --- | --- |
| Sedan | 3,598 | 27,016 | 10,260 | 5,302 |
| Police cruiser | 3,790 | 41,553 | 13,903 | 6,424 |
| Pickup | 3,954 | 28,998 | 10,718 | 5,044 |
| City bus | 3,598 | 36,133 | 13,157 | 4,287 |
| Fire truck | 5,750 | 41,451 | 18,804 | 7,186 |
| Golf cart | 3,314 | 13,724 | 5,078 | 1,626 |
| Pedicab | 4,308 | 13,602 | 4,443 | 1,464 |
| Bike | 2,888 | 6,854 | 2,420 | 811 |
| E-scooter | 1,932 | 4,676 | 1,374 | 312 |
| Kayak | 420 | 4,794 | 973 | 384 |
| Pontoon boat | 1,972 | 15,988 | 4,267 | 1,202 |
| State trooper SUV | – | 29,340 | 10,956 | 4,026 |
| Tesla Model 3 | – | 24,770 | 9,910 | 6,020 |
| Tesla Model Y | – | 24,590 | 9,446 | 5,052 |
| Cybertruck | – | 18,556 | 6,910 | 3,392 |
| Cybercab | – | 18,638 | 7,636 | 3,634 |
| Waymo | – | 29,630 | 12,049 | 5,348 |
| Zoox | – | 25,738 | 9,042 | 4,422 |

## The patrol cars' markings

All of it is drawn in `src/fleetSheet.ts`. The two forces are the ones on foot ([the infected](infected.md)): invented for the game, in the style common in Texas. The cars' shape, their colours and where the words stand were drawn after photographs of real patrol cars; no real agency's name, initials, motto, badge, number or seal is on them, or on the screens inside. `tests/fleet.test.ts` keeps it so.

- **City police:** black with four white doors and a white roof. On the front door only: the city officers' badge as a line drawing in black, grey and white nearest the front wheel, 31 cm high, POLICE stretched 62 cm wide beside it, and in small slanted letters beneath a line of our own, *Looking out for every street and every neighbor.* A unit number stands on each rear quarter, upright, twice on the roof, and beside POLICE on the boot, leaning. The eight are 1-08, 2-15, 3-26, 4-17, 5-31, 6-04, 7-22 and 8-13. The screen inside says POLICE DISPATCH. The badge's greys (`drawn`) are its own and not the cloth badge's: nearly white ones could not be told from the door at six metres.
- **The city car's white roof:** it fills the skin between the two roof grooves, from about 12 cm behind the windscreen to just short of the back glass. The edge ahead of it stays black and carries the number small and white, upright for somebody in front of the car. The number stands again behind the light bar, black and 30 cm high, upright for somebody behind it.
- **Why the roof is in the shader:** the cruiser wears the ordinary sedan's body (`sedan.bin`), so a panel cut into it would put a seam in every civilian sedan. `whiteRoof` in `src/fleetShade.ts` works the panel out from the place on the undented car instead, and only `roofs` in `src/fleetModel.ts` turns it on. The edge is the same curve at every level of detail, bends with the metal, and lies under the dirt, blood and burning. It adds no triangles, draws or download. `tests/fleet.test.ts` fails if another vehicle gets it, or if the grooves move away from it.
- **State troopers:** black with a white bonnet. STATE TROOPER in heavy slab capitals on the front wings and the tailgate; on the front doors the troopers' scalloped badge in orange with a white star, and under it TEXAS between two stars and two bars. No number. The screen inside says TROOPER DISPATCH.
- **Moved in the shader:** the modelled panel for POLICE crosses both doors. `src/fleetShade.ts` draws the word 1.7 times smaller from the panel's front end, so it stays on the front door on either side; it also puts the car's number on the boot and leaves it off the SUV. `tests/fleet.test.ts` checks that the models still suit this.
- **Evenly spaced:** the corners of a panel are kept in bytes, up to four pixels out. `settle` moves the drawing by as much where a panel has many corners, so that no letter swells.

## The city car's own parts

`police.py` gives the city's patrol car what the sedan and the trooper's SUV do not have, after photographs of marked sedans. No part carries its maker's name or badge.

- **Door handles:** black, 24 cm long, clear of a round white cup pressed in the door, with a key lock in the driver's one only. The sedan's own handles are left out as the file is read (`sedan!wheel+handles+plate` in `src/fleetModel.ts`). The door behind a cup is cut away in the shader (`cityCar` in `src/fleetShade.ts`), because `sedan.bin` belongs to every sedan.
- **Push guard:** two upright plates in a thick rubber edge, a round bar and a flat shelf, 61 cm high in all, on every cruiser. The Push bumper kit bolts a ram beam and a rail round each head lamp to it (`wrap` in `kits.py`). The driver sees its top over the bonnet. The front plate hangs from the shelf's lower edge, where all of it can be read; the sedan's own would be half behind the shelf.
- **Light bar:** a thin silver slab 1.16 m long and 5.9 cm high with clear pale lenses, ribbed along the top. Each end stands on a black bracket with a strap to the top of the door gap; the brackets are left out beyond 44 m, where a pixel of black on the white roof would blink.
- **Its lamps:** red on the car's left and blue on its right, both at once: the outermost block with its corner on one side with the two further in on the other, then the reverse, and amber in the middle of the rear. `siren` in `src/fleetModel.ts` times the lenses and `barGlow` the soft glow before them, by the same clock. The white roof beside a lit block takes its colour. No light is added to the scene. The Light bar and PA kit stands on it (`horns` in `kits.py`); its two lamps in the grille go back with a crushed nose.
- **Wheels:** black pressed steel with five large holes, a deep channel inside the rim and a polished domed cap with five bolts. Under way they are drawn no finer than the body.
- **Spotlight:** a black ball 15 cm across at the foot of the driver's pillar, its glass turned down and in.
- **Seen from inside:** the shader leaves out the backs of the car's lettering and darkens the backs of its tail lamps, which used to show through the windscreen.
- **Marks for the shader:** parts without lettering have no use for their place on the sheet, so `mark` in `police.py` says there which are cups, silver, clear or polished.
- **Number on the rear quarter:** the sheet draws the figures leaning, so their panel leans back by as much and they stand upright.

## Looking at them

```bash
node bench/turntable.mjs out.png views.json              # seconds, without the city
node bench/showroom.mjs dist out High vehicles fleet kits cockpits pace
```

## Who drives what, and where

- Seven of the eighteen sedans a new game used to park are now a Model 3, Model Y, Waymo or Cybercab, at the same place with the same ID (`fleetSwaps` and the sector rows in `src/data/districts.json`, and two rows of `parking.json`).
- Eight more stand downtown, on East Sixth, Rainey, Congress and South Congress (`robotaxis`), and three state trooper SUVs on the streets beside the Capitol grounds (`patrol`). They have fixed IDs, so nothing else is renumbered and the random stream is untouched.
- Seventeen ordinary cars wait in the angled bays of [Congress Avenue](congress-lanes.md) from Third to Eleventh (`src/data/bayCars.json`), also with fixed IDs and also only in new games.
- A vehicle this build has never heard of, sent by another player's newer one or found in a save, becomes a sedan, a Grackle, a paramotor or a balloon (`known` in `src/sim.ts`).
- A save from before keeps its cars as they were and gains only the three SUVs.
- Electric cars hum and whine instead of rumbling ([every vehicle has its own sound](vehicle-recordings.md)). The infected hear one from 52 m, an engine from 89 m, and a cart with the quiet motor kit from 31 m.
- The SUV takes the police kits. The Model 3 and Model Y take the sedan's. The others take none.

## References

Photographs under an open licence that were looked at for proportion, colour and lettering; others were looked at only and are not listed. Nothing was traced, sampled or copied into the game, and no official seal is drawn. The patrol cars' badges, motto and numbers are our own and follow none of these.

| Subject | Wikimedia Commons file | Author, licence |
| --- | --- | --- |
| Black and white police sedan | Austin Police Car | Josephawesome34, CC BY-SA 4.0 |
| Austin Fire Engine 1 | Austin Fire Department - Station 1 - Engine 1 - 01, 02, 03 | Oleg Yunakov, CC BY-SA 4.0 |
| Black and white police SUV | Texas Highway Patrol trooper in front of B-1B Lancer at Dyess Air Force Base | Staff Sgt. Leon Redfern, US Air Force, public domain |
| Full-size police SUV, from behind | Dallas Area Rapid Transit Police Chevy Tahoe (Rear) | Jason Lawrence, CC BY 2.0 |
| Full-size police SUV, from the side | Contra Costa County Sheriff Chevrolet Tahoe Sonoma 2026 | TaurusEmerald, CC BY-SA 4.0 |
| Its tail and pillars | 2022 Chevrolet Tahoe RST, rear 3.7.22 | Kevauto, CC BY-SA 4.0 |
| Its roof line | 2021 Chevy Tahoe | DestinationFearFan, CC BY-SA 4.0 |
| Waymo | Waymo One Jaguar I-Pace - 02, 03 | Oleg Yunakov, CC BY-SA 4.0 |
| Waymo's roof | Waymo Jaguar I-Pace - Roof Sensor Closeup | 9yz, CC BY 4.0 |
| Zoox | Zoox Autonomous Robotaxi - San Francisco May 2025 (1) to (6) | 9yz, CC BY 4.0 |
| Cybercab | Tesla Cybercab at Santana Row, side, oblique and interior views | Dllu, CC BY-SA 4.0 |
| Cybercab | Tesla Cybercab 001, 004, 005 | JustAnotherCarDesigner, CC0 |
| Cybertruck | 2024 Tesla Cybertruck Foundation Series IMG 0622, 0642 | Alexander-93, CC BY-SA 4.0 |
| Model 3 | Tesla Model 3 "Highland" photographs | Chanokchon, Mliu92 and Damian B Oh, CC BY-SA 4.0 |
| Model 3's tail | 2023 Tesla Model 3 Highland Long Range AWD (Rear) | Chanokchon, CC BY-SA 4.0 |
| Model 3's dash | Tesla Model 3 RWD Facelift - interior view | Ethan Llamas, CC BY-SA 4.0 |
| Model Y | Tesla Model Y Standard front view dllu | Dllu, CC BY-SA 4.0 |
| Model Y | Rear driver side view | Daniel.Cardenas, CC BY-SA 4.0 |
- The [hot air balloon](balloon.md) is built by `src/balloonModel.ts` as the game starts and loads nothing.
