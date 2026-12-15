# South First Street across Lady Bird Lake

The [Shoal Creek Conservancy history](https://shoalcreekconservancy.org/shedding-light-on-the-drake-bridge/) describes a six-lane bridge with two lowered ten-foot paths. The [Trail Conservancy project](https://thetrailconservancy.org/projects/drake-bridge-commons/) describes proposed changes along the north bank. Proposed finishes are excluded pending evidence of completion.

## Alignment and heights

[Survey inputs](../pipeline/sources.json) include City street 51598, sidewalk records 180320105 and 180334493, City Butler Trail lines and USGS 3DEP Texas Central B1 tile 3097433c3. The 2017 non-withheld returns use class 13 for the elevated road and class 2 for ground. Subtract 130.42039489746094 m NAVD88 to obtain heights above the model lake. The grid uses (longitude + 97.74) × 96200 for x and (30.2747 − latitude) × 110980 for z.

The [station table](../src/firstPlan.ts) starts at the perpendicular through the north City junction. Paired markings and edges place the deck center 1.76 m east of that node. The fitted axis diverges another 0.0125 m per metre south. Stations run from −19 m under the fork to +274 m on the south approach. The street graph retains the original junctions. These intermediate measurements show why a single height could not represent the crossing.

| Station (m) | Road crown (m) | West walk (m) | East walk (m) |
| ---: | ---: | ---: | ---: |
| −19 | 9.93 | 8.69 | 8.70 |
| 0 | 9.85 | 7.73 | 7.74 |
| 120 | 9.54 | 7.40 | 7.42 |
| 220 | 9.27 | 7.14 | 7.12 |
| 254 | 8.93 | 7.45 | 7.43 |
| 274 | 8.32 | 7.87 | 7.83 |

The north trail crosses at station −12.6. Returns on either side place the path around 2.16–2.23 m. The south path crosses around +197.6, at about 1.7 m. The hidden terrain between those points is interpolated. A moving character selects the deck using the previous foot level. Boats retain the lake surface. Only old saves overlapping a new pier need a waterborne position correction.

## Stairs and lamps

The [south profiles](../src/firstStairs.ts) use elevations on the landings and both ramp toes. The four flights on each side have eight steps each. Flight count and ramp connections also use © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL. The source file lists the individual ways. Street lanes and sidewalks use ways 15396293, 206109260 and 206109246. Both ramp lengths, stair pitches and widths are estimates. Movement uses continuous inclines through each series of treads.

The [light stations](../src/firstSites.ts) come from clusters of high returns over the road and walks. The 48 twin fixtures repeat at approximately 9.15 m. The 12 overhead fixtures are spaced independently. Both feed the same night illumination texture as the neighboring streets.

## Photo comparison and limits

[Upstream photograph](https://commons.wikimedia.org/wiki/File:1st_Street_Bridge_Austin.JPG) by Fredlyfish4, 7 March 2016, [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The local comparison uses an attributed 1500-pixel copy with metadata removed. The camera approximates the view from the lake. The photo predates several towers. Pier positions, the formwork, cantilever details, rails, barrier finish, vegetation and stencil placement are interpretations. The underpass lighting and current skyline still require field comparison. No photograph is used as a game texture.

Run `node --import tsx --test tests/first-bridge.test.ts tests/first-surface.test.ts tests/road-detail.test.ts tests/bank-terrain.test.ts` for the crossing, geometry, traffic, save recovery, lighting and bank checks.
