# Barton Springs Pool

December 2026. The spring-fed pool in Zilker Park, its walks, lawns, dams and cliff, the Joan Means Khabele Bathhouse, Barton Creek up to the lower dam, and the playground and train beside it. Map data © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). No photograph is in the repository, and none was traced.

## What is known, newest first

- **23 June 2026:** the pool opened again after a flood on 15 June. The diving board and the lifeguard stands had to be put back. Nothing was found that says the walks, dams or stairs changed.
- **21 March 2026:** it opened after its yearly cleaning, longer than usual because a skimmer of the 1940s was taken out ([City of Austin](https://www.austintexas.gov/parks/news/barton-springs-pool-reopening-delayed-so-workers-can-safely-complete-maintenance-project), [CultureMap](https://austin.culturemap.com/news/city-life/barton-springs-pool-reopening-2026/)).
- **29 October 2025:** the bathhouse of 1947 opened again under its new name after nearly two years of work. It "looks almost exactly like it did before" ([KUT](https://www.kut.org/austin/2025-10-29/austin-tx-barton-springs-joan-means-khabele-bathhouse-opens)). The round hall and the exhibition were to follow; the City gives both autumn 2026 and winter 2027 for it ([project page](https://www.austintexas.gov/parks/projects/joan-means-khabele-bathhouse-rehabilitation-barton-springs-pool)). Whether the hall is open in December 2026 is not confirmed. In the game it is.

So photographs older than 2024 are used only for what the later sources show unchanged: the walks, dams, lawns and the outside of the bathhouse.

## Sources

| Source | Date | Used for |
|---|---|---|
| [USGS Texas Central lidar](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/), public domain, tile 3097424d3 | January 2017 | Every height, the lines of walks, dams, cliff and walls. The pool was drawn down by a metre, so the bed of the shallow end is measured too |
| City of Austin aerial | early 2025 | Stairs, ladders, stands, masts, paving, the building site of the bathhouse |
| [City of Austin two-foot contours](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/ELEVATION_contours_2021/FeatureServer/0), public domain | March 2021 | A check of the lidar |
| © OpenStreetMap contributors: [pool](https://www.openstreetmap.org/way/27442711), [bathhouse](https://www.openstreetmap.org/relation/13599348), [stairs](https://www.openstreetmap.org/way/313446762), [playground](https://www.openstreetmap.org/way/313446793), [railway](https://www.openstreetmap.org/way/37749113) | December 2026 | Names, lines of walks and rails |
| Commons, Nv8200pa, CC BY 4.0: [train](https://commons.wikimedia.org/wiki/File:Zilker_Eagle_Austin_Texas_2026.jpg), [depot](https://commons.wikimedia.org/wiki/File:Zilker_Eagle_Depot_Austin_Texas_2026.jpg), [theatre](https://commons.wikimedia.org/wiki/File:Zilker_Hillside_Theater_Austin_Texas_2026.jpg) | 22 May 2026 | The train, its depot |
| Commons, Ligocsicnarf89, CC BY 4.0: [pool](https://commons.wikimedia.org/wiki/File:Barton_Springs_1.jpg); Hensbread, CC BY 4.0: [creek](https://commons.wikimedia.org/wiki/File:Neighborhood_ATX-35.jpg) | December 2024 | Colour of the water, walks, stands |
| Commons, Microbesandmuck27, CC BY-SA 4.0: [from the air](https://commons.wikimedia.org/wiki/File:Aerial_image_of_Barton_springs_pool_in_Austin,_TX.jpg) | 17 July 2024 | The whole, in summer |
| Mapillary contributors, CC BY-SA 4.0, 93 views | February 2016, November 2017, May 2022 | The front of the bathhouse, the kiosk, fences, the creek's south bank |
| Commons, Spawnzilla, CC BY-SA 4.0: [five views](https://commons.wikimedia.org/wiki/File:Barton_Springs_Pool_20160905155819.jpg); Fredlyfish4, CC BY-SA 4.0: [two panoramas](https://commons.wikimedia.org/wiki/File:Barton_Springs_Pool_March_2016_1.JPG) | 2016 | Ladders, stairs into the water, masts, signs, the cliff |

`pipeline/springs_scan.py` bins the lidar, `pipeline/springs-ground.mjs` turns it into `src/data/springs.json`. Heights below are metres above the game's lake.

## Measured

| Part | Level |
|---|---|
| North walk | 1.9 at the lower dam, 2.1 below the east stairs, 2.3 below the west stairs, 3.3 at the upper dam |
| South walk | 2.1 to 2.2, from 3 to 4 m wide |
| Lower dam | crest 2.1, 1.6 m wide, with a gap where the pool spills over an apron at 1.0 into the creek |
| Upper dam | crest 3.5, dry white creek bed at 2.0 above it |
| Shallow end | bed at 1.1 to 1.4, rising to 2.1 on the gravel by the cliff |
| Cliff | foot 1.2 to 2, top 8 to 10, with a shelf between 3.4 and 5.2 |
| South lawn | from 2.5 at the walk to 11.9 at the fence, 60 m back |
| North lawn | from 2.5 to 7.4 at the bathhouse |
| Bathhouse | floors about 7.7, roofs of the courts 10.0, west block 12.95, south wing 12.9, porch 11.3, drum 13.9 |

## Guessed

- **The water stands at 1.6**, a foot below the lowest walk. No level was found for the day; photographs show the south walk about half a metre above it.
- **The deep end** is 5.5 m deep, after the 18 feet that the City gives. Its bed is a plain trench: nothing measured was found.
- **Inside the bathhouse.** The outline, the roofed ring round each open court, the sheds in them and the drum are measured. Which door leads where, which court was whose, the benches, lockers, showers and the exhibition's panels are ours. The back of the drum is walled here, because the photographs show stone up to its lid beside the last pane. No picture of the inside was found.
- **The shelf of the cliff** is real but rougher and narrower in places. It is evened out here so that one can walk round the pool. In life a fence and the brink stop you. The single beds of the rock are ours, after the way it lies in the photographs.
- **Lettering and signs** are drawn by us, with the real names. The hanging sign and the bronze group before the building stand in their places in plain shapes, and are no copies. The depths written on the walks are guesses that go by where the pool gets deeper. Where a sign hangs is ours too, but for the hanging one, the banner and the parking signs: the name on the wall, the names over the doors, the boards at the gate. The boat rental's is on the west half of its hut, because a surveyed tree stands before the middle. Every sign is meant to be read at 1280 x 720 from where one meets it: 15 m for the name, 6 to 8 m for the rest, about 4 m for the paint on the walks (`legend` in `src/springsKit.ts`).
- **What people left** (towels, floats, chairs, boats on the bank) and where the train stands today.

## Taken from photographs older than 2024

What a later source shows unchanged, and what none does.

| Thing | From | Later source |
|---|---|---|
| Light masts | 2016 | City aerial, early 2025: all seven stand, with their two rows of lamps in the shadow |
| Lifeguard stands | 2016 | City aerial, early 2025: seven, and those seven are drawn. The flood of June 2026 moved them; the City says they were put back, not where |
| Ladders at (-2876, 1178) and (-2869, 1214) | 2016 | City aerial, early 2025: rails, and the edge painted yellow |
| Three more ladders | 2016 | Left out. The aerial shows none at (-2935, 1195) and (-3030, 1222), and a tree's shadow over (-2908, 1220) |
| Wheelchair ramp and its rail | 2016 | City aerial, early 2025 |
| Four stairs into the water | 2016 | City aerial, early 2025, for the landings that they go down from. The steps under water and their rails are **not confirmed since** |
| Diving board | 2016 | City aerial, early 2025, for its place, frame and yellow mat. The City names it among what was put back in June 2026 |
| Paint on the walks | 2016 | Drawn anew after the City aerial of early 2025: white bars and squares, red at the shallow end, white fields. What the fields say cannot be read in it |
| The hanging sign and the bronze group before the bathhouse | 2016, 2017 | **Not confirmed since.** They stood within the building site early in 2025 |
| Boards on the wall of the round bed | 2016 | City aerial, early 2025: four, and where |
| Iron fence round Eliza Spring, at both gates and beside the lower dam | 2016, 2017 | City aerial, early 2025: its line and shadow. The form of its bars is **not confirmed since** |
| Kiosk and low building west of the bathhouse | 2017 | City aerial, early 2025: both roofs. Their walls are **not confirmed since** |
| Walls, windows, porch and drum of the bathhouse | 2016, 2017 | KUT, October 2025: "looks almost exactly like it did before" |
| The banner beside the door | 2017 | **Not confirmed since** |
| Signs for reserved parking and at the pool's gate | 2016, 2017 | **Not confirmed since** |
| Beds of the cliff | 2016 | Rock. City aerial, early 2025, shows its line and the woods over it |
| Trail and trees on the creek's south bank | 2022 | City aerial, early 2025 |

The rock with the diving board, the ledge below it and their levels are the lidar's, and the aerial shows the same outline.

The gravel that the lidar of 2017 has under the north walk's edge is gone from the aerial of 2025, and left out. The bank at the shallow end, by the upper dam, is in both.

## The edge of play

It used to run north of the pool. Now it follows what stops a person there: the south bank of the creek, the fence at the top of the south lawn, the gully west of it, the rock face behind the cliff's shelf, whose wooded brink one looks up at, and the creek bed above the upper dam.

## How it plays

- **Water.** It is the lake's kind of water at a level of its own: one swims at 0.9 and climbs out wherever the edge is less than 0.85 m above the surface, so nearly all round. The north walk at the shallow end, the wall below the west stairs and the cliff are too high; there one uses the stairs, the ramp or the beach. The infected swim after you.
- **Walls.** The bathhouse, its doors and roofs are volumes of the city, so shots and sight stop there. Glass, fences and rails stop a body only. No car gets past a door or a gate.
- **The infected** go by a net of 1,180 places (`pipeline/springs-routes.mjs`), as at the stadium. Anyone on a way round now turns three times as quickly, faces the way at once when held up at a corner, and otherwise steps to one side and then the other: at five metres a second they used to circle a corner of the net for good, or stand against one. Eight hundred chases between eleven places here, and none got stuck.
- **The last swimmers.** 17 of the park's own infected stand on the walks and lawns, in the water, in the bathhouse and by the train. So the city holds as many as before. A fire axe, a compound bow, a pipe bomb, a crate and a golf cart have IDs of their own.
- **Sound.** Steps are hard on the walks, floors and rock, soft on the lawns and the trodden earth, loose on the gravel, and wade or paddle in the water. The pool stands still and makes no sound. The gap in the lower dam is heard from about 14 m, with the brook that the creeks use (`src/waterside.ts`, `pipeline/footing.ts`).
- **Saves.** `poolRevision: 1` marks a save that knows the pool. An older one gains the finds, and whoever stood where something is now is set beside it. `bedRevision` 7 and `roofRevision` 6 are those of Waterloo Park; a save without `poolRevision` is set down in the beds of today whatever they say.

## What it costs

Against `main` as it was before (bd677d66), 26 December 2026.

| | Before | With the pool |
|---|---|---|
| Whole build | 125,092,760 bytes | 125.2 MB, 0.12 MB more |
| Before the menu | 8,182,969 bytes | 8.22 MB, 0.04 MB more |
| Phone test, memory held after a walk | 666 MB | 675 MB |
| Phone test, script memory during the walk | about 135 MB | about 140 MB |

The graphics card's own time for a frame, in milliseconds, on a GTX 1080 at 1280 by 720, each build in turns. Before, the edge of play kept everyone out of these places, and they were bare.

| From | High before | High now | Low before | Low now | Draws and triangles on High now |
|---|---|---|---|---|---|
| South lawn | 1.3 | 1.8 | 0.4 | 0.5 | 133, 0.52 million |
| North walk by the lower dam | 1.4 | 2.6 | 0.5 | 0.5 | 186, 1.10 million |
| Before the bathhouse | 1.0 | 1.5 | 0.3 | 0.5 | 92, 0.47 million |
| In the water before the cliff | 1.0 | 1.2 | 0.3 | 0.4 | 82, 0.43 million |
| On the shelf of the cliff | 2.0 | 2.2 | 1.3 | 1.3 | 299, 1.49 million |
| Congress Avenue, for comparison | 2.7 | 2.6 | 0.8 | 0.8 | 361, 2.13 million |

The pool's shapes are made in short steps while one plays. Their lists are packed between two shapes (`stow` in `src/springsKit.ts`): long ones left thirty megabytes of copies lying in a phone's memory until the browser next cleared up. `tests/springs.test.ts` fails when a list grows long again. Not tried on a phone.

## Files

| File | Holds |
|---|---|
| `src/springsPlan.ts` | Every outline, level, wall, fence and the edge of play |
| `src/springsGround.ts`, `src/data/springs.json` | Heights underfoot, the bed, who can climb where |
| `src/springsWalls.ts` | What blocks a body, a shot or a view |
| `src/springsWay.ts`, `src/data/springsRoutes.json` | The net for the infected |
| `src/springsSheet.ts` | The ground, walks and water cut along the plan's lines |
| `pipeline/springs-cliff.ts` | Lays the beds of the cliff against the ground as it is drawn, triangle by triangle, and writes `src/data/springsCliff.json`: blunt ends, no corner under 60 degrees, no face with the ground before more than a fifth of it. It takes a quarter of a second, far more on a phone, so the game only reads the outcome (`src/springsCliff.ts`). `tests/springs.test.ts` fails when the file no longer fits the ground |
| `src/springsHouse.ts`, `src/springsYard.ts`, `src/springsKit.ts`, `src/springs.ts` | What is drawn: the bathhouse, everything round it, their shapes, near and far |
| `src/springsCrowd.ts` | Who stands there and what lies there |

After a change to the plan run `node --import tsx pipeline/springs-ground.mjs`, then `node --import tsx pipeline/springs-routes.mjs` and `npx tsx pipeline/springs-cliff.ts`, and write the map of the ground again as the head of `pipeline/footing.ts` says. The heights of `zilker.bin` are untouched: the pool's are laid over them when the park is unpacked.
