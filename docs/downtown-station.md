# Downtown Station and the Red Line

December 2026. CapMetro's station on Fourth Street between Trinity and Red River, its plaza, and the tracks from there to the edge of the city at Interstate 35. The dig beside it is in [convention-site.md](convention-site.md). Map data © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). No photograph is in the repository, and none was traced.

## Sources, newest first

| Source | Date | Used for |
|---|---|---|
| © OpenStreetMap contributors | read 26 December 2026 | Tracks, platforms, canopies, crossings, names |
| [CapMetro service notices](https://www.capmetro.org/alerts/) | October 2026 | That the station is in use beside the building site |
| City of Austin traffic plan for the convention center | 26 August 2026 | Which lanes of Fourth and Red River are open |
| City of Austin aerial | January 2025 | The lines of rails, platforms, canopies, stones, the red path, the one lane of Fourth Street and the bridge over Waller Creek |
| Commons, Oleg Yunakov, CC0 | 17 September 2024 | The train, the canopies, the yellow posts, the ramp's wall |
| Commons, CarmenEsparzaAmoux, CC BY-SA 4.0 | 7 October 2022 | The plaza: its bench of limestone and the sign over it |
| Commons, OTravels2004, CC BY-SA 4.0, and Lars Plougmann, CC BY-SA 2.0 | 18 and 11 October 2020 | Platforms, stones, the underside of the canopies, the red path, days before the station opened |

The photographs of 2020 are used for what the aerial of 2025 shows unchanged: canopies, platforms, plaza, path. The hall and the bridge in them are gone. What stands on the platform (machines, screens, lamps) is **not confirmed since 2024**, the bench and its sign not since 2022.

OpenStreetMap has the rails east of Red River Street 0.8 m farther south than the aerial. The game follows the aerial.

## Measured

- Three tracks west of Red River Street, an island platform 91 m long between the south track and the two north of it, and a short walk on the hotel's side.
- Five folded canopies of grey metal, each on a pair of round columns: outlines from the aerial.
- East of Red River Street two tracks in stones, with a crossover before Sabine and another past the creek. Between the rails and the garage Fourth Street is one narrow lane. The red path runs on the south side to its own bridge over the creek.
- Four streets cross on the level: Red River, Sabine, and the freeway's frontage road on either side.
- The bridge over Waller Creek is 1.3 m wider to the south than it was in the game, so that it carries both tracks, and only the north side has a footway.

## Guessed

- **Heights.** The rails follow the game's street, a hand above it. A platform is 0.6 m over the rails, as it must be for the train's low doors. The canopies' edges are at 4.7 m and their peaks at 5.7 m.
- **The train.** One car of the kind that runs here stands at the southern track with its doors open. That a train stood there on the last day is ours.
- **Lettering** is drawn by us with the real names. The bands of colour on the train are plain and are no copy.
- **Signals and gates** at the crossings: that there are some is known; their exact places are ours.

## How it plays

- One walks up either ramp to the platform, through the open doors into the train, past its engine and out again. Its roof and the canopies are out of reach.
- Rails and stones do not hold up a car. Posts, buffers, the bench and the train do.
- No train moves. A flare gun lies on a seat in the one that stands there.
- The infected share the net of the dig, so they follow you through the train.
- Steps crunch between the rails and are hard on the platforms and where a street crosses.

`pipeline/red_line.mjs` set the map's streets, path and trees to this once. Run again it changes nothing. The signals of Fourth Street stand where the streets now meet (`src/data/signals.json`).

## Files

| File | Holds |
|---|---|
| `src/railPlan.ts` | Tracks, platforms, ramps, canopies, the train, crossings, paths |
| `src/railArt.ts` | What is drawn |

Collisions, the net, finds and saves are shared with the dig: see its [files](convention-site.md#files).
