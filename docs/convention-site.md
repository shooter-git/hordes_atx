# The convention center's dig

December 2026. The building site of the new Austin Convention Center between Trinity, Red River, Fourth and Cesar Chavez streets: the wall round it, the ramps for trucks, the columns, the first deck with the ballroom's steel, the cranes, and the fence. The station beside it is in [downtown-station.md](downtown-station.md). Map data © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). No photograph is in the repository. The City's photographs were looked at and measured from.

A site like this looks different every month. This is how it stood in December 2026 as far as any source says, and what none says is under [Guessed](#guessed).

## What is known, newest first

- **24 December 2026:** the newest clear pass of the Sentinel-2 satellite, ten metres to a picture point, still shows open ground over nearly all of the block.
- **22 December 2026:** foundations are still being poured ([project site](https://unconventionalatx.com/site-progress/)). A search result of the day before says that steel of the ballroom is up. The page itself was not read.
- **16 December 2026:** a [street photograph](https://www.mapillary.com/app/?pKey=1912591559908941) (Mapillary, aHS, CC BY-SA 4.0) shows Red River Street ending at the pit: a mesh fence on a concrete bank, and cranes.
- **9 and 10 December 2026:** the seventeen timber trusses of the ballroom, 183 feet long and 30 feet deep, lie on the site and wait to be lifted.
- **30 November 2026:** the project's own table gives the excavation as 99.71 percent done. Three tower cranes stand; steel has gone up since September.
- **26 August 2026:** the City's traffic plan. Trinity is shut from Fourth to Second and has one lane from Second to Cesar Chavez. Red River has lost its southbound lane from Fourth to Second. The north side of Cesar Chavez is fenced off. Trucks come in from Cesar Chavez and leave towards Fourth.
- **22 May 2026:** the City's [presentation](https://services.austintexas.gov/edims/document.cfm?id=474411) has the two photographs that show the whole wall, one from the Hilton and one from Red River and Fourth. The wall is about 3,000 feet long, in some 150 panels of 22 feet, and the floor about 55 feet down.
- **24 March 2025:** the design as the [Design Commission](https://services.austintexas.gov/edims/document.cfm?id=450213) saw it, for the plan of the hall and its columns.

The old hall is gone, and so is its bridge to the Hilton.

## Measured

| Part | Value |
|---|---|
| Line of the wall | Fitted by eye to the City's photograph from the Hilton with the camera of the game at the same spot, then checked against the one from Red River and Fourth. A metre or two either way |
| Depth | 17 m under Trinity Street, after the 55 feet that the City gives |
| Streets round it | The game's own ground, from the City's survey |
| Trusses | 55.8 m by 9.1 m, seventeen, after the published size |
| Panels of the wall | 22 feet |

## Guessed

- **How far the building has come.** The deck over the south-west hall, its level (10.6 m over the lake, level with Trinity and Cesar Chavez), the two rows of steel on it, and which columns are cast, in their forms or only bars. The order, from the south up, is the one the pour in the City's photographs follows.
- **Where things are:** the three cranes, the trusses in two stacks, machines, forms, spoil, cabins, puddles.
- **The two ramps.** That there is one from each side is known. Their width and slope are ours: they are as steep as a truck can take.
- **Two stairs of scaffolding,** at Red River Street and from the deck. One temporary stair is known, not where.
- **The banners on the fence** are drawn by us with the project's real name; the crane carries the builder's, as in the City's photograph, in plain letters of ours.
- **Trask House** was to come back to the block. Nothing found says that it has, so it is left out.

## How it plays

- **It is open.** The old site was a fence round a hole that nobody could enter. Now there are ways in for a walker at Red River Street (a stair), Cesar Chavez (the ramp in), Fourth and Trinity (the ramp out) and Trinity below Second (over the deck). Every place that one can fall to has a way back up, and `tests/convention-site.test.ts` walks all of it to prove so.
- **Cars** go down either ramp and round the floor. The streets that are shut keep room for a car behind the drums.
- **Shots and sight** stop at the wall, the columns, the timber and the deck. Mesh and rails stop a body only.
- **The infected** go by a net of 1,761 places (`pipeline/site-routes.mjs`), as at the stadium. Fifteen of those that the streets round it had stand on the site and at the station, so the city holds as many as before.
- **Finds:** a nail gun on the deck, a sledgehammer by the timber, an ammo crate under the deck, and a pickup at the foot of the ramp. The district's own finds moved a few metres to stand clear of the new plaza.
- **Steps** crunch on the broken rock and are hard on the deck and stairs.
- **Saves.** `siteRevision: 1` marks a save that knows the site. An older one gains the finds, and whoever stood where something is now is set beside it.

## What it costs

The dig and the station together, against `main` as it was before (bf03560d), 26 December 2026.

| | Before | Now |
|---|---|---|
| Whole build | 125,214,919 bytes | 125.27 MB, 0.06 MB more |
| Before the menu | 8,220,309 bytes | 8.25 MB, 0.03 MB more |
| Phone test, memory held after a walk round the site | 645 MB | 643 MB |
| Phone test, peak of that walk | 789 MB | 770 MB |

The graphics card's own time for a frame, in milliseconds, on a GTX 1080 at 1280 by 720, each build twice and in turns.

| From | High before | High now | Low before | Low now | Draws and triangles on High now |
|---|---|---|---|---|---|
| Red River Street, over the edge of the pit | 3.9 | 4.3 | 1.8 | 2.0 | 499, 3.97 million |
| Over the station, down into the pit | 2.7 | 2.8 | 1.2 | 1.3 | 449, 2.25 million |
| The plaza | 2.2 | 2.3 | 1.0 | 1.0 | 334, 1.16 million |
| The platform | 3.1 | 3.1 | 1.3 | 1.3 | 548, 2.93 million |
| Fourth Street from Sabine | 3.0 | 3.0 | 1.2 | 1.2 | 521, 2.80 million |
| The middle of the pit | 2.4 | 2.3 | 1.0 | 1.0 | 427, 1.79 million |
| Congress Avenue, for comparison | 2.6 | 2.7 | 0.8 | 0.8 | 362, 2.13 million |

Not tried on a phone.

## Files

| File | Holds |
|---|---|
| `src/worksPlan.ts` | The wall, ramps, deck, columns, stairs, cranes, machines, fence |
| `src/siteYard.ts` | What blocks a body, a shot or a view, here and at the station |
| `src/worksGround.ts` | Cuts the hole out of the ground as it is drawn, and lowers the corner by the creek |
| `src/worksArt.ts`, `src/siteArt.ts` | What is drawn, near and far |
| `src/siteWay.ts`, `src/data/siteRoutes.json` | The net for the infected |
| `src/siteCrowd.ts` | Who stands there and what lies there |

After a change to either plan run `node --import tsx pipeline/site-routes.mjs`, and write the map of the ground again as the head of `pipeline/footing.ts` says.
