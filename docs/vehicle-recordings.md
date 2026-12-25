# Vehicle recordings

Every vehicle has its own voice. All but the kayak, the paramotor and the balloon are set out in `src/motors.ts`; the [paramotor](paramotor-audio.md) has its own takes, and the balloon burns the fire loop.

## How they play

- An engine has two loops, one idling and one running, and speed fades one into the other. A gearbox in `src/motors.ts` raises the engine through each gear in turn, so the pitch falls back at every change and never climbs past about 1.5 times the recording. It changes down later than up, so a steady speed does not hunt.
- Pulling makes the running loop louder. Lifting off makes it quieter.
- A driver who is standing still hears the engine idle. The sound follows the vehicle itself, not an event, so friends hear the same on their screens and nothing is added to the co-op messages.
- Taking the wheel of anything with an engine plays its starter. Hard braking in a car makes the tyres howl. The bus and the fire truck let go of their air brakes as they come to a stand.
- An electric car hums at a crawl, then its motor's note climbs with speed. The two Teslas share recordings three to four semitones apart.
- The quiet motor kit still silences whatever it is fitted to.

Each of these 34 engine recordings loads on its own when a vehicle that needs it comes within 70 m, so a walk past a parked bus costs that bus and nothing else. With the skids and air brakes, the clips take 1.29 MB in both formats together, 0.46 MB more than the three groups they replaced.

A loop with one loud moment in it gives itself away each time round. The cuts are the steadiest stretches of their recordings, and those of the pickup's and the tram's idle are levelled as well.

## Recordings

Each source page showed [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) when checked on 24 December 2026. The Freesound inputs are the public high-quality MP3 previews, and the BigSoundBank inputs are the Ogg Vorbis downloads. Times are seconds in those files.

| Clip | Heard as | Recording | Credit | What it is | Cut |
| --- | --- | --- | --- | --- | --- |
| `motor-idle-1` | Sedan | [car idle 1 blyth 21 6 12](https://freesound.org/people/TRP/sounds/577503/) | TRP | A car idling outdoors, Ontario | 6.00–11.00 |
| `motor-idle-2` | Pickup | [Silverado 1500 5.3 startup and idle](https://freesound.org/people/Therancher01/sounds/610776/) | Therancher01 | Chevrolet Silverado, 5.3 V8 | 27.00–32.50 |
| `motor-idle-3` | Police cruiser | [Crown Victoria Startup and idle](https://freesound.org/people/Therancher01/sounds/610774/) | Therancher01 | Ford Crown Victoria, 4.6 V8 | 17.00–22.50 |
| `motor-idle-4` | State trooper SUV | [Ford Explorer/Police Interceptor Utility Startup](https://freesound.org/people/areniporgen/sounds/867093/) | areniporgen | 2019 Ford Police Interceptor Utility | 3.00–8.00 |
| `motor-idle-5` | City bus | [bus coach ext pull up brake air release idle](https://freesound.org/people/kyles/sounds/454420/) | kyles | A coach at the kerb | 16.00–21.50 |
| `motor-idle-6` | Fire truck | [Fire Truck - Idle](https://freesound.org/people/Filmscore/sounds/268526/) | Filmscore | A parked fire truck | 8.00–13.00 |
| `motor-idle-7` | Pontoon boat | [speed boat outboard motors low gear bubbling gurgling bassy2](https://freesound.org/people/kyles/sounds/454201/) | kyles | Outboards bubbling in low gear | 5.00–11.00 |
| `motor-idle-8` | Golf cart | [Small gasoline engine](https://bigsoundbank.com/small-gasoline-engine-s0966.html) | Joseph Sardin | A small gasoline engine | 14.00–19.00 |
| `motor-idle-9` | Teslas, at a crawl | [Trackless Trolley](https://freesound.org/people/nomerodin1/sounds/652360/) | nomerodin1 | Inside a trolleybus, standing and under way | 14.00–19.00 |
| `motor-idle-10` | Cybertruck and Zoox, at a crawl | [BR Class 319 GEC G315BZ (GTO Thyristor) Traction Motor](https://freesound.org/people/tijaylfs/sounds/676747/) | tijaylfs | An electric train above its motors | 3.30–8.20 |
| `motor-idle-11` | Waymo and Cybercab, at a crawl | [Tram, Interior #1](https://bigsoundbank.com/tram-interior-1-s3525.html) | Joseph Sardin and Axeline T. | Inside a tram, standing and under way | 75.00–80.00 |
| `motor-run-1` | Sedan | [Renault 19 underhood acceleration](https://freesound.org/people/lovretta/sounds/141240/) | lovretta | Under the hood of a four-cylinder Renault 19 | 61.00–66.50 |
| `motor-run-2` | Pickup | [F150-Startup-idle](https://freesound.org/people/Therancher01/sounds/610773/) | Therancher01 | Ford F-150, 4.6 V8, cold start and fast idle | 8.00–13.00 |
| `motor-run-3` | Police cruiser | [mustang 10](https://freesound.org/people/VacekH/sounds/205503/) | VacekH | Ford Mustang GT500, V8 | 33.20–38.40 |
| `motor-run-4` | State trooper SUV | [Car Engine Contact Recording-Mini Cooper S 2019](https://freesound.org/people/TheLittleCrow/sounds/669622/) | TheLittleCrow | Contact microphones on a turbocharged Mini | 17.60–22.60 |
| `motor-run-5` | City bus | [G14-13-Old Bus Complete Sequence](https://freesound.org/people/craigsmith/sounds/438082/) | craigsmith | An old bus under way | 45.00–51.00 |
| `motor-run-6` | Fire truck | [FORD LTL 9000 back up and engine shutdown](https://freesound.org/people/YellowJacketStudios/sounds/435667/) | YellowJacketStudios | A 1980s Ford diesel tractor unit, engine raised | 21.00–25.00 |
| `motor-run-7` | Pontoon boat | [River boat with outboard engine (at a constant speed)](https://freesound.org/people/nomadas/sounds/690161/) | nomadas | A flat-bottomed boat on the Loire | 30.00–35.50 |
| `motor-run-8` | Grackle | [Drone #2](https://bigsoundbank.com/drone-2-s3546.html) | Joseph Sardin | A hovering drone | 12.00–17.00 |
| `motor-run-9` | Teslas | [Trackless Trolley](https://freesound.org/people/nomerodin1/sounds/652360/) | nomerodin1 | Inside a trolleybus, standing and under way | 56.75–61.75 |
| `motor-run-10` | Cybertruck | [BR Class 319 GEC G315BZ (GTO Thyristor) Traction Motor](https://freesound.org/people/tijaylfs/sounds/676747/) | tijaylfs | An electric train above its motors | 45.00–50.50 |
| `motor-run-11` | Waymo | [Tram, Interior #1](https://bigsoundbank.com/tram-interior-1-s3525.html) | Joseph Sardin and Axeline T. | Inside a tram, standing and under way | 129.00–134.50 |
| `motor-run-12` | Zoox | [electric bus](https://freesound.org/people/Rahmmovie/sounds/857713/) | Rahmmovie | Inside an electric bus | 96.00–101.50 |
| `motor-run-13` | Cybercab | [Walking to electric car in underground parking lot and driving away](https://freesound.org/people/evsecrets/sounds/380301/) | evsecrets | An electric car leaving a garage | 34.50–40.00 |
| `motor-run-14` | Bike, pedalled | [Bicycle Pedalling Rolling Braking_01](https://freesound.org/people/Rudmer_Rotteveel/sounds/719482/) | Rudmer Rotteveel | A bicycle pedalled, then rolling | 2.00–7.50 |
| `motor-run-15` | Bike, freewheeling | [Bicycle Pedalling Rolling Braking_01](https://freesound.org/people/Rudmer_Rotteveel/sounds/719482/) | Rudmer Rotteveel | A bicycle pedalled, then rolling | 9.30–12.40 |
| `motor-run-16` | Pedicab | [ChainBike](https://freesound.org/people/melliug/sounds/390139/) | melliug | A bicycle chain | 8.00–13.50 |
| `motor-run-17` | E-scooter | [Electric Scooter](https://freesound.org/people/IENBA/sounds/697379/) | IENBA | The powered wheel of an electric scooter | 3.00–7.20 |
| `motor-start-1` | Sedan | [Van Engine Start then Idle](https://freesound.org/people/joeffl/sounds/842194/) | joeffl | 2018 Ford Transit starting | 1.85–4.25 |
| `motor-start-2` | Pickup | [Engine Crank and Start](https://freesound.org/people/chazznf/sounds/203162/) | chazznf | 1992 Chevrolet S-10 pickup starting | 13.40–15.60 |
| `motor-start-3` | Police cruiser | [F150-Startup-idle](https://freesound.org/people/Therancher01/sounds/610773/) | Therancher01 | Ford F-150, 4.6 V8, cold start and fast idle | 0.35–2.85 |
| `motor-start-4` | State trooper SUV | [Ford Explorer/Police Interceptor Utility Startup](https://freesound.org/people/areniporgen/sounds/867093/) | areniporgen | 2019 Ford Police Interceptor Utility | 0.00–1.90 |
| `motor-start-5` | City bus and fire truck | [FORD LTL 9000 engine start and idle](https://freesound.org/people/YellowJacketStudios/sounds/435656/) | YellowJacketStudios | The same truck starting | 0.90–3.60 |
| `motor-start-6` | Golf cart and pontoon boat | [Small gasoline engine](https://bigsoundbank.com/small-gasoline-engine-s0966.html) | Joseph Sardin | A small gasoline engine | 2.45–4.05 |
| `skid-1` | Any car | [Screeching Tires #2](https://bigsoundbank.com/screeching-tires-2-s2369.html) | Dorian Clair | A tyre skid | 0.00–1.60 |
| `skid-2` | Any car | [Screeching Tires #3](https://bigsoundbank.com/screeching-tires-3-s2370.html) | Dorian Clair | A tyre skid | 0.30–1.80 |
| `skid-3` | Any car | [Nissan Maxima handbrake turn](https://freesound.org/people/audible-edge/sounds/71741/) | audible-edge | A handbrake turn | 5.95–7.05 |
| `air-brake-1` | City bus and fire truck | [Pneumatic Brake, Released](https://bigsoundbank.com/pneumatic-brake-released-s1490.html) | Joseph Sardin | Air let out of a brake | 0.00–0.88 |
| `air-brake-2` | City bus and fire truck | [air_brakes_loud_fade_out](https://freesound.org/people/rabbydaw/sounds/504865/) | rabbydaw | Truck air brakes released | 0.00–1.30 |
| `air-brake-3` | City bus and fire truck | [Truck Brakes](https://freesound.org/people/KnapfordMaster98/sounds/192170/) | KnapfordMaster98 | A garbage truck releasing its brakes | 10.97–11.72 |

## Stand-ins

No CC0 recording of these was found, so another machine stands in:

- **Electric cars.** Clear recordings of a Tesla, a Jaguar, a Cybercab or a Zoox were not available. The Teslas use a trolleybus, the Cybertruck an electric train, the Waymo a tram, and the Zoox an electric bus. Only the Cybercab uses an electric car.
- **Running engines.** The cruiser idles as a Crown Victoria and runs as a Mustang, which is another Ford V8. The trooper's SUV idles as a Police Interceptor and runs as a turbocharged Mini. The sedan, pickup and fire truck also join two different vehicles.
- **The Grackle.** A small drone played at under half speed stands in for eight large propellers.

Two bus recordings and one electric car were left out because their makers say they are synthesized.

## Rebuilding

Download the files in the [source list](../pipeline/sfx-downloads.tsv) into `raw/sfx/x/`, then run `node pipeline/sfx.mjs motor-idle motor-run motor-start skid air-brake`. The builder checks each file against its pinned SHA-256 first.

`node bench/vehicles.mjs` renders every vehicle through the game's mixer: someone gets in, it idles, pulls away, cruises and brakes. Name an older checkout to compare against it.
