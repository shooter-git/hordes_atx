# The game's Austin and the real one

A survey of the whole map against the city as it stood in December 2026, and the order in which the gaps are being closed. Read on 24 December 2026 at commit 9db4aa9.

- [real-austin.csv](real-austin.csv): 630 findings, square by square, with source, date, confidence and how much a player sees of each (5 is the most).
- [real-austin-changes.csv](real-austin-changes.csv): 197 things built, rebuilt or torn down since 2017, with heights where a source gives one.

## How it was done

`bench/survey.mjs` cuts the edge of play into 128 squares of 300 m, lettered A to O from x = -3150 and numbered from z = -1650. Each has a view straight down, one from the air and, where there is a street, one each way along the longest. The same places can be photographed after any change. Each square was then compared with these open sources:

| Source | Date | Terms |
|---|---|---|
| City of Austin impervious cover: buildings, paving, sidewalks, medians | aerials of 2023 and early 2025 | [City open data](https://data.austintexas.gov/stories/s/ranj-cccq) |
| City signs and markings: crosswalks, stop lines, arrows, symbols; parking; bicycle facilities; signals | kept daily, read 24 December 2026 | City open data |
| City construction and demolition permits | read 24 December 2026 | City open data |
| OpenStreetMap | extract of 24 December 2026 | ODbL |
| StratMap aerials 6 in, and lidar flown 5 to 7 March 2021 | January and March 2021 | CC0, Texas Geographic Information Office |
| NAIP aerials, 60 cm | August 2024 | public domain, USDA |
| City of Austin tree canopy outlines | June and September 2022 | [published by the City](https://www.arcgis.com/home/item.html?id=c1ddb89287b447a18fde94e350a7f458) |
| Owners', architects' and agencies' pages, news | dated in the tables | facts only |

No Google or Yelp imagery was used. No photograph is in the repository. The aerials were for looking, not tracing. Facades, signs and animals can hardly be judged from above, so most of those rows say "likely" or are missing: the survey is weakest there. Thirty-nine rows note what looked broken in the game itself, not only different from the city.

One thing is kept on purpose: Interstate 35 as it was before the rebuild ([notes](interstate-35.md)). Business names were invented when the survey was made. They are to become the real ones, set in the game's own lettering, never a logo.

## Seen from the street

Openly licensed street photographs are looked at for the fronts, signs, trees and lanes that the survey could not judge from above. `pipeline/street_photos.py` works out which photographs on [Mapillary](https://www.mapillary.com/) look at each block front, and `pipeline/street_pairs.py` sets the newest one beside the game, seen from the same spot. They are for looking: none goes into the repository or the game.

**An old picture is not a reference unless nothing has changed there since.** That goes for photographs, aerials and surveys alike. Every stretch of front is held against the City's building, demolition and driveway permits. Work that was still open, or ended, after the newest photograph makes it out of date there. [real-austin-streets.csv](real-austin-streets.csv) has both sides of 816 stretches of street. Of 198 km of front inside the edge of play, on 24 December 2026:

| The newest photograph | Share | What it is good for |
|---|---|---|
| under a year old, no work since | 8% | a reference |
| older, no work on record since | 61% | only with a second, current source that agrees |
| out of date: work on record since | 29% | nothing |
| none | 2% | |

![Each block front, coloured by what its newest photograph can prove](real-austin-streets.png)

Around Congress Avenue and Sixth Street seven in ten are out of date. No permit is not proof that nothing changed, so an older photograph never stands alone. The table says that a photograph looks that way, not that a tree or a van is not in it, and it leaves out Zilker Park.

For 162 fronts a photograph from the last month was found with no work since. About a third are night pictures and of no use. The rest were compared with the game one by one, and what differed is in [real-austin-seen.csv](real-austin-seen.csv) with each photograph's link, author, licence and date. A phone's position can be some metres out, so widths and distances are not taken from them. Seen everywhere: pale steel signal arms and street lights where the game's are black, overhead lines on wooden poles outside downtown, live oaks and pecans far larger than the game's trees, and fronts of glass or stucco drawn as brick.

## Where it started

| | At 9db4aa9 | Never more than |
|---|---|---|
| Build | 122,658,459 bytes | 125,800,000 |
| Before the menu | 9,001,182 bytes | 10,485,760 |
| Phone memory, peak of a short run | 636 MB | no worse |
| Start on a GTX 1080, Low, Medium, High | 10.2, 12.5, 15.0 s | no worse |
| Frame at 236 places, middle, Low, Medium, High | 2.8, 4.6, 8.3 ms | no worse |

That leaves 3.1 MB for everything below. A piece that needs more has to save it first.

## The work, in order

Ranked by how much of a run shows it, how sure the evidence is, and cost. Bytes are the most each may add to the build.

| | Piece | What is wrong | Budget | State |
|---|---|---|---|---|
| 1 | Street paint | A double yellow line on nearly 28 km of one-way street; no turn lanes, bicycle lanes, bus lanes or arrows; crossings only at signals | 0.16 MB | [done](street-paint.md) |
| 2 | Street widths and medians | Widths went by road class. Of 103 km compared, 51 km are off by more than 2 m and 24 km by more than 5 m. Riverside, Lamar, 12th and 15th are one slab where there are two roadways and a planted median. Dean Keeton is missing west of the stadium | 0.3 MB | [widths and medians done](street-widths.md), Dean Keeton open |
| 3 | Sidewalks, drives and lots | Missing or in shards in 92 squares | 0.6 MB | [done](ground-cover.md) |
| 4 | Faults of the game | Torn paving beside freeway ramps, black patches at four garages, trees in lanes, roofs that nearly touch the ground | none | [done](city-faults.md) |
| 5 | Trees | Bare lawn where creek woods, Travis Heights, the north bank and planted medians should be | 0.25 MB | [done](tree-canopy.md) |
| 6 | Creeks and shore | Waller and Shoal Creek are flat ribbons on the grass; the beds lie 1 to 4 m lower. West Bouldin Creek and two ponds are missing. The lake's north bank turns in square steps | 0.15 MB | [Beds and water of three creeks](creek-beds.md) done; two ponds and the lake's north bank open |
| 7 | Street levels | Lamar dips under Third and the railway; 15th crosses over Lamar; 24th and 12th cross Shoal Creek on bridges | 0.05 MB | [Lamar](lamar-underpass.md), [30 streets over the creeks](creek-streets.md), [15th over Lamar](fifteenth-viaduct.md) and [the garages at Fifth and West](west-sixth.md) done |
| 8 | Buildings, new and gone | The Capitol's north blocks, towers of West Campus, Horizon Bank, Zilker Point and One Lady Bird Lake are missing; about ten demolished buildings still stand; some heights are wrong | 0.4 MB | [done](buildings-now.md) |
| 9 | Places | Barton Springs Pool, House Park, Myers Stadium, Clark Field, Pitch and Putt, Butler Shores, the skate park, Kingsbury Commons, The Confluence on lower Waller Creek (opened June 2026), Caswell Courts, the LBJ fountain; the Blanton Museum's canopies, windows and patio stood wrong | 0.3 MB | [Sports grounds](sports.md), [substation, Children's Garden and Kingsbury Commons](parks.md), [The Confluence](confluence.md), [LBJ Library's terrace and fountain](lbj.md), [the stadium and its plazas](stadium.md), [Barton Springs Pool](barton-springs.md), [the Blanton Museum](blanton.md) done |
| 10 | Railways and the convention site | The Union Pacific line stops at both ends of its bridge; there is no Downtown Station; the convention pit is too small and shallow | 0.2 MB | [Convention site](convention-site.md), [Downtown Station](downtown-station.md) and the [Union Pacific line](union-pacific.md) done |
| 11 | Fronts and roofs | Jester under one red roof, the Topfer Theatre and Mexican American Cultural Center as brick blocks, garages dressed as shops, roofs in the wrong colour or material | 0.2 MB | [Roofs](roofs.md) and [fronts](fronts.md) done |
| 12 | Street furniture | Four moonlight towers, the City's bicycle racks and signs, posts and kerbs of bicycle lanes, cars standing in real bays, statues | 0.15 MB | [Moonlight towers](moonlight-towers.md), [bicycle racks](bike-racks.md) and [Congress Avenue](congress-lanes.md) from Third to Eleventh done, [the Capitol's monuments](monuments.md) too |
| 13 | Animals | Not judged by the survey. To be read up: grackles, squirrels, the bats' season, turtles and swans on the lake | 0.1 MB | |
| 14 | Business names | Shops, bars, hotels and offices carry invented names | 0.1 MB | |

Brought in along the way: the block at West Sixth and Rio Grande ([pull request 65](https://github.com/shooter-git/hordes_atx/pull/65)). The two garages at 501 West Avenue come from a later branch by the same author. Piece 14 can take names from the State's [register of alcohol licenses](https://data.texas.gov/d/7hf9-qc9f), which has addresses and dates.

Pieces 2, 3, 8 and 11 are too big for one change each and go district by district: downtown, Capitol and campus, West Campus, east side, south, Zilker.

## Not to be built

Planned or stalled, so not in the city of December 2026: Block 16, Wilson Tower, 62 East Avenue, the second phase of The Travis, 14th and Lavaca, Fourth and Colorado, 1201 Red River, the Statesman site towers and light rail. OpenStreetMap still draws the Erwin Center, HealthSouth and 901 South Congress, which are gone.

## Rules for each piece

Compare with the table above on every change and drop what makes it worse. Keep the order and ids of buildings in `world.json`: saves depend on them. Collisions, doors, roofs, ramps, vehicle routes and the paths of the infected are checked where a piece touches them, and both players of a shared run must have the same city. No real light is added, hidden or switched after the start.
