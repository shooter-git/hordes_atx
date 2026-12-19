# BASE jumping

How the rooftop BASE jump is modelled, and where each number comes from. The constants live in `chute` in `src/sim.ts`; the canopy model is `src/parachute.ts`.

The model is a 270 sq ft seven-cell BASE canopy carrying 90 kg at exit, about 0.73 lb/sq ft. Manufacturers publish few flight figures for BASE canopies. Where no source gives a figure, it is marked **est.** and derived from the physics or from the nearest published figure.

## Freefall

| Quantity | Model | Source |
| --- | --- | --- |
| Terminal velocity, belly to earth | 54 m/s (drag g/v² per metre) | Speed skydiving and freefall dynamics references, 50–55 m/s |
| Fall after 1, 2, 3 s | 4.9, 19.2, 42 m | est., from the drag model |
| Tracking | 2.5 m/s² along the view | est. |

A standing exit leaves at 3.2 m/s with a 0.8 m/s hop.

## Opening

The model is a hand-deployed pilot chute, flown slider-off, as BASE jumpers do below about 500 ft (Apex BASE pilot-chute chart; BASE-book freefall chart). Every downtown roof is below that height.

| Quantity | Model | Source |
| --- | --- | --- |
| Pull to a flying canopy | 2 s: line stretch at 1 s, then inflation | est. from 1.5–2.5 s and 30–60 m |
| Opening deceleration | eases over about 0.45 s, peaking near 3.5 g after a 2 s delay | 3–4 g typical (aviation medicine studies) |
| Off-heading openings | 1 in 20 open 30–90° off; 1 in 100 turn 180° | est.; off-headings are a leading factor in fatalities |
| Lowest jump offered | 12 m drop | est. The lowest objects jumped are about 30 m, so anything lower than that is a gamble. |

## Canopy flight

| Brakes | Forward | Sink | Source |
| --- | --- | --- | --- |
| Full flight | 10 m/s | 4.5 m/s | MC-4 seven-cell manual: 14–16 fps sink |
| Half | 7 m/s | 2.8 m/s | MC-4: 6–10 fps |
| Deep (80%) | 5.5 m/s | 1.8 m/s | MC-4 and forum glide data |
| Full, held 2 s | about 0.5 m/s | 7 m/s (stall) | est. |

- **Turns:** a full single toggle gives about 33°/s at 30° of bank (ω = g·tan φ / V). Sink grows as 1/cos² of the bank. Only the brake both toggles share slows the wing.
- **Flare:** speed above the brake setting's own speed turns into lift, at 1.1 m/s of sink saved per m/s of excess. Speed bleeds off over about 0.7 s and returns over about 1.3 s.
  - Starting the flare at about 3 m lands at under 1 m/s.
  - Starting at 5 m or more runs into the stall.
  - USPA describes the flare as sink dropping toward zero for 1–2 s, with a stall if the brakes are held.

## Landing

| Touchdown | Effect |
| --- | --- |
| Up to 2 m/s down and 5 m/s across | Clean landing |
| Faster | Damage grows with the excess: 6 per m/s down and 4 per m/s across |
| Over 6 m/s down | Damage climbs steeply. Survivable landings under round military canopies are 5.8–7.3 m/s with a parachute landing fall; 72% of BASE injuries are to the legs. |
| Freefall with no canopy | Lethal |

A wall strike costs 4 hp per m/s of speed into the wall and turns the jumper away from it.

## The canopy model

- **Wing:** a rectangular planform with a 6.6 m span and 3.6 m chord (aspect ratio 1.8). It has seven cells over eight loaded ribs, a thick cambered section, pillowed cells, open mouths along the lower leading edge and closed end cells. The span arcs about 0.6 m down at the tips.
- **Lines and risers:** A to D line rows run from every rib to four risers about 0.45 m above the shoulders, with a brake cascade from the trailing edge to the toggles. The wing flies about 5 m above the harness.
- **Pilot chute:** a 42 in pilot chute on a 2.7 m bridle leads at the opening and trails above the top skin afterwards.
- **Colours:** charcoal cells, an orange centre cell and grey end cells, in the colourways BASE makers offer.

## Sources

- Apex BASE: wing loading (apexbase.com/all-about-wingloading), pilot-chute reference chart, Lobo canopy.
- Squirrel Hayduke HD specifications (squirrel.ws).
- US Army MC-4 ram-air parachute manual, TM 10-1670-287-23P (parachutemanuals.tpub.com).
- BASE-book: freefall chart and pilot-chute extraction (base-book.com).
- USPA Skydiver's Information Manual and canopy anatomy (uspa.org).
- Opening shock: Aerospace Medicine and Human Performance 88(2); PMC5117073.
- Landing rates: T-11 parachute (Wikipedia); PMC1478603. BASE injury patterns: PMC5395874.
