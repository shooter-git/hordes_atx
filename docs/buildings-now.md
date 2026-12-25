# Buildings as they stand now

The game's buildings came from City outlines of 2013 to 2017. Since then whole blocks have come down and gone up. This piece brings the map to December 2026: 76 buildings that are gone are taken out, 30 that were missing stand in their place, and 445 have new roof levels and fronts, most of them instead of a plain box.

- **Gone:** the hospital and garage on Red River, the shops at 21st and Guadalupe, Avenue Lofts on East Fifth, the offices at 812 West 11th, the old School of Social Work on San Jacinto, and smaller ones.
- **New or rebuilt:** the State offices at 1501 Lavaca and 1500 Congress, Villas on 24th, Icon, Horizon Bank, RiverSouth, Zilker Point, Infinity Views, the engineering building on East 24th and the football hall on San Jacinto, with 19 small buildings, a mural wall and three cooling towers.
- **Far too low:** Union on San Antonio (101 m, drawn at 44) and Waterloo Tower (97 m, drawn at 32) had been measured while they were being built.
- **Roofs put right:** Jester Hall was one vast red roof with its towers hidden under it. Most State offices, campus halls and West Campus flats were plain boxes, some with the wrong height.

At 21st and Guadalupe one short wall was kept when the shops came down in 2023, for the mural on it. It stands in the game too, but with a painting of our own.

## Files

- `src/data/buildingsNow.json`, 104 KB: what is gone, what is new, the levels of every changed roof, and a better height for 38 boxes beyond the edge of play that stood 4 m or more off the scan.
- `src/nowPlan.ts` reads it. `src/nowLooks.ts` holds the materials.
- `pipeline/buildings_now.py` makes the data. `pipeline/buildings-now.json` holds what was read by hand.
- `bench/roof-tops.ts` writes down the roofs as the game has them, for comparison.
- [buildings-now.csv](buildings-now.csv): the photograph behind each front that was set by hand and could be seen.

`world.json` keeps every old building with its id, because saves count on them. The gone ones are left out when the city is built, so the [register](buildings.csv) still lists them.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| [City of Austin outlines and aerial](https://data.austintexas.gov/stories/s/ranj-cccq) | early 2025 | What stands and what does not, small new buildings |
| [City permits](https://data.austintexas.gov/resource/3syk-w9eu.json) | read December 2026 | What came down or was built after that, and whether an older photograph can be trusted |
| Copernicus Sentinel-2 | 16 December 2026 | A last look at the largest sites, at 10 m a dot |
| USGS lidar, public domain | January 2017 | Roof levels of buildings that have not changed since |
| © OpenStreetMap contributors, ODbL | December 2026 | Use and number of floors, the cooling towers |
| Mapillary, CC BY-SA 4.0 | 2017 to December 2026 | The fronts of 33 buildings, listed with authors in the table |
| Owners, builders and news: [State offices](https://www.tfc-ccp.org/project-overview/), [Icon](https://www.multihousingnews.com/austin-student-housing-tower-wraps-construction/), [Villas on 24th](https://www.skyscrapercenter.com/building/villas-on-24th/51015), [football hall](https://cbsaustin.com/sports/ut-unveils-new-football-training-complex-ahead-of-season-opener-vs-texas-state), [the mural wall](https://www.kut.org/austin/2023-04-17/hi-how-are-you-mural-lives-on-despite-buildings-demolition) | 2023 to 2026 | Floors, heights and materials |

No photograph, aerial or logo is in the repository. For 333 plain boxes that have not changed since the flight, the typical roof was 2.5 m off the scan. Now it is 0.3 m, and nine in ten are within 0.7 m.

## How it fits the rest

- **One city for all.** Walls, roofs, rooms, trees, spawn points and the paths of the infected all read the same list. Where a building is gone you can walk.
- **Two rooms moved.** The ones in the hospital and in the block at Red River and Martin Luther King went with their buildings. Two nearby buildings have one instead.
- **Older saves** load. Anyone who stood in or on a building that has changed is set down on its new roof or on the ground, once. So are vehicles, crates and the infected.
- **Garages** at five addresses had decks above their real roofs, or roofs below their decks. Both now agree.
- **Walls nobody can see**, where one roof level meets a higher one, are no longer drawn.
- **They hide what stands behind them**, so that is not drawn either. Plain boxes always did. Buildings with their own model did so only near Congress, because the hidden walls that count for this began at its height. They begin under the lake now (`src/congressWalls.ts`).

`tests/buildings-now.test.ts` checks this, building by building.

## Not exact

- **Heights read from floors, not measured:** the two State offices, the garden side of Zilker Point, the engineering building (33 m) and the mural wall (3.6 m). The football hall is said to be 60 ft high and partly sunk in the ground, so 15 m of it show. Of Union on San Antonio and Waterloo Tower the full height is published, the height of the garage below is read off the aerial.
- **No open street photograph** shows the State offices, Villas on 24th, Icon, Union on San Antonio, Waterloo Tower, the engineering building or the football hall as they are now. Their fronts follow the published descriptions.
- **Older photographs:** 27 of the 33 fronts were last seen between 2017 and 2019. They were used only where the City has no permit for outside work since. That makes a change unlikely, not impossible.
- Other changed buildings have a front chosen by use: flats, offices, shops, halls. The real one may look different.
- Where trees hid a wall from the scan, inner courtyards have soft corners.

## Still open

- One Lady Bird Lake and the convention site are building sites. They come with the railways and the station.
- The football practice field beside the new hall comes with the other sports grounds.
- 676975, 506704, 568833 and 486339 may still be some metres off.
- Scholz Garten on San Jacinto stands at its real height, but looks like the garage it shares an outline with. It gets its own front and name with the other places.
