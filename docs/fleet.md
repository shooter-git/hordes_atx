# Vehicles and driver's views

Every street and lake vehicle, its driver's view and its fitted upgrade kits are modelled by script and loaded from `public/models/fleet/`. Most designs, names and liveries are fictional. The Austin Police cruiser, Austin Fire's Engine 1, the Texas Highway Patrol SUV, the Teslas, the Waymo and the Zoox are drawn after the real ones ([references](#references)). The Grackle and the paramotor come from the [weapons and gear](arsenal.md) pipeline ([paramotor](paramotor.md)).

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
| Police cruiser | 3,790 | 30,104 | 10,661 | 5,590 |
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

## Looking at them

```bash
node bench/turntable.mjs out.png views.json              # seconds, without the city
node bench/showroom.mjs dist out High vehicles fleet kits cockpits pace
```

## Who drives what, and where

- Seven of the eighteen sedans a new game used to park are now a Model 3, Model Y, Waymo or Cybercab, at the same place with the same ID (`fleetSwaps` and the sector rows in `src/data/districts.json`, and two rows of `parking.json`).
- Eight more stand downtown, on East Sixth, Rainey, Congress and South Congress (`robotaxis`), and three Highway Patrol SUVs on the streets beside the Capitol grounds (`patrol`). They have fixed IDs, so nothing else is renumbered and the random stream is untouched.
- A vehicle this build has never heard of, sent by another player's newer one or found in a save, becomes a sedan, a Grackle, a paramotor or a balloon (`known` in `src/sim.ts`).
- A save from before keeps its cars as they were and gains only the three SUVs.
- Electric cars hum and whine instead of rumbling ([every vehicle has its own sound](vehicle-recordings.md)). The infected hear one from 52 m, an engine from 89 m, and a cart with the quiet motor kit from 31 m.
- The SUV takes the police kits. The Model 3 and Model Y take the sedan's. The others take none.

## References

Looked at for proportion, colour and lettering. Nothing was traced, sampled or copied into the game, and no official seal is drawn: the APD shield and the outline of Texas are our own.

| Subject | Wikimedia Commons file | Author, licence |
| --- | --- | --- |
| Austin Police | Austin Police Car | Josephawesome34, CC BY-SA 4.0 |
| Austin Fire Engine 1 | Austin Fire Department - Station 1 - Engine 1 - 01, 02, 03 | Oleg Yunakov, CC BY-SA 4.0 |
| Texas Highway Patrol | Texas Highway Patrol trooper in front of B-1B Lancer at Dyess Air Force Base | Staff Sgt. Leon Redfern, US Air Force, public domain |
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
