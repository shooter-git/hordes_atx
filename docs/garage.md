# West 10th and San Antonio

The [county facilities register](https://www.traviscountytx.gov/images/facilities/Docs/Countywide_FMD_Management_Apr2025.pdf#page=1) locates the staff garage at 10th and San Antonio. Its [2025 report](https://www.traviscountytx.gov/images/facilities/Docs/Travis_County_Demand_Response_Report_FMD_2025.pdf#page=2) gives 910 San Antonio Street. An address alone cannot establish a sign or the position of a pedestrian door. No street photograph located so far verifies the proposed pedestrian entrance on West 10th.

## Pavement and entrances

The first game pass invented a pair of glass doors, a canopy, lamps, a keypad and a P 910 panel at the midpoint on West 10th. These features and their detached predecessor have been removed. The [City sidewalk inventory](https://maps.austintexas.gov/arcgis/rest/services/Shared/Transportation_1/MapServer/15) shows ordinary sidewalk there in record 180332458. Two other records mark driveways on this frontage. A separate [City impervious cover survey](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/1) gives pavement edges where they touch building 568150.

| Side | City driveway polygon | Sidewalk record | Width along the building |
| --- | --- | --- | --- |
| West 10th, west | 459645 | 180512549 | 7.22 m |
| West 10th, east | 580811 | 180511320 | 6.29 m |
| San Antonio, north | 525055 | 180342237 | 3.55 m |
| San Antonio, south | 607975 | 180341950 | 3.92 m |

The interior parking stripes, yellow uphill arrows, pale downhill arrows, column bands and lighting help players navigate. They are game details. The open route is for characters on foot, with no change to vehicle access.

The records are separate surveys and their outer edges differ. The apron geometry follows the 2023 pavement layer. The second apron retains its map pin. All four driveways now lead directly onto the ramps. Walk through the openings without using an interaction button. The road-facing openings, their clearance, colors and interior lighting remain artistic estimates. There is no claim that a public entrance exists here. The survey also cannot rule out later remodeling. The north walk rises 7.248 m over 62 m in the game terrain. Those 63 samples use the interpolated terrain grid at one-metre intervals.

## San Antonio Street from Wooldridge Square

The bottom panorama in the [May 2013 City presentation, page 6](https://services.austintexas.gov/edims/document.cfm?id=190065#page=6) shows the northeast stair flights through the upper openings. A [4 September 2016 photograph by Spawnzilla](https://commons.wikimedia.org/wiki/File:Wooldridge_Park_20160904164131.jpg) shows cream concrete, dark green paired verticals, one slim horizontal rail per opening and weathering below. The model uses original materials. Both photographs predate 2026 and trees obscure part of the lower wall. Neither establishes the current entry layout.

The earlier mesh closed the stair enclosure to grade and missed the lower horizontal band to the south. Four bays now continue across the San Antonio face. In the 2017 flight, four dense strips centered at approximately 33.6, 36.7, 39.8 and 42.8 m alternate with sparse returns. The simulated surface retains the registered wall line. Its offset from the median flight line is about 0.50 m across the wall. The ends of the upper bands differ along the wall by as much as 1.75 m. The photograph guided the first spacing of the paired uprights, since revised [below](#the-street-side). The inner depth and exact stair pitch remain estimates.

The City polygons flare to 5.50 and 5.97 m at the curb, about 6.18 m out from the garage. The street-facing pavement used to stop 2.16 m short. The revised thresholds use ground samples near 30.57 and 30.53 m at the building and 30.50 and 30.31 m toward the curb. The lower opening widths are inferred from pavement contact. They do not constitute measurements of installed doors.

## Upper levels

For local coordinates, subtract the center at (−625.655, 196.45) and rotate by −0.312 radians in the map plane. Heights use metres above the lake datum. USGS 2017 tile 3097433c1 class 6 returns along the two ramps follow y = 40.5905 − 0.04326u and y = 42.094 + 0.04092u. Short transitions connect the 41.29 m west return and the two eastern plateaus at 39.77 and 42.77 m. The central enclosure has two heights. The northeast stair rises to 45.46 m. Four light clusters reach up to 48.55 m. The [City register](../ACCURACY.md) records a total 27.30 m rise above a low base of 21.27 m. Using that rise above the middle of the lot had placed the entire roof at 53.83 m.

Survey returns support the spacing of roughly 3.05 m and the solid west wall. The original estimate of six levels used the [2019 energy report](https://www.traviscountytx.gov/images/facilities/Docs/EUI-Report-CY-2019.pdf#page=1). The later facilities register lists half that area. Wall thicknesses, the division of interior space and exterior finishes need separate evidence. To connect the lower West Tenth driveway, the game adds a partial bottom tier below those six levels. From either West Tenth bay walk to the west end, cross to the south aisle, then head east. Cross back at the east end to climb the next north aisle. The two San Antonio drives meet on this eastern turn. These interior routes are gameplay reconstructions. The northeast stair is described below. Older saves move from the former center landing to the western return, preserving their offsets and jump motion. Occupants of the former separate lobby move to the aisle by the second West Tenth opening.

## The northeast stair

The project owner supplied street-level views of San Antonio Street from March 2024. The arrangement below was corrected from them. They were looked at, not measured, traced or copied. The enclosure (3.03 by 6.76 m) and its roof come from the 2017 flight. The storey of 3.05 m is fitted to the same flight. Tread count, lane widths, rails, the door's width and position within its bay, and the way through at the pad are estimates.

- From the San Antonio level (30.58 m) a half flight climbs north on the west side of the well to a landing at the north end. A second climbs back south on the street side to the next floor landing. The first version had the two sides the other way round.
- Each flight is 1.22 m wide and meets its wall. A slot of 15 cm with a rail on each side divides them. A green metal screen closes the north end.
- Every floor landing opens south: onto levels 3, 2 and 1, onto the north roof under the raised pad, and onto the pad at 42.77 m. A gap of 2 m in the divider joins the pad to the south roof, where the paramotor waits.
- The street door is a break of 1.9 m in the low wall north of the vehicle entrances, beside a painted column. It leads from the sidewalk straight to the foot of the stair.

`src/garagePlan.ts` holds the surfaces, `src/garageStair.ts` draws them and `src/garageRoute.ts` guides the infected over the ramps, the stair and through all five openings. The slope underfoot runs through the middle of the drawn treads and differs from them by at most 76 mm. The far model shows each flight as one sloped surface.

Until this revision a jump on the way down could carry a player more than a metre above the falling treads. The simulation then lost the floor and dropped the player to the ground under the decks, where every direction was blocked. The landing at the north roof and the divider at the pad were closed as well. A save that left someone under the decks, in a wall or between the old flights moves them to the nearest floor.

The [flight comparison](flight.csv) finds 8,416 paired half-metre roof cells. Median absolute error fell from 12.40 m to 0.03 m. The 90th percentile is 1.25 m and the worst gap is 10.88 m. Adjacent county record 677681 has a narrower upper wing and stepped crown. Its [separate survey](county-survey.csv) now has a median absolute error of 0.06 m and a 90th percentile of 1.22 m after the [yard revision](county.md). These are fits to historic data.

Use the pinned inputs in [sources.json](../pipeline/sources.json) with the [survey pipeline](setbacks.md). Run `python3 pipeline/campus_scan.py --county --check`, `python3 pipeline/city_scan.py --check` and `node --import tsx --test tests/garage.test.ts tests/garage-walk.test.ts tests/san-antonio.test.ts tests/county.test.ts`. Browser verification is separate.

## The street side

The arrangement of the San Antonio front and the corner with West Tenth was corrected from the same street-level views the owner supplied (March 2024). They were looked at, not measured, traced or copied, and no texture comes from them.

| Kind | What it covers |
| --- | --- |
| Measured or surveyed | Band heights (2017 class 6 returns), driveway widths and flares (City 2023 pavement), the sidewalk record, both street centerlines, crossing centers from the mapped pedestrian links, sign points from the City inventory, tree height and crown |
| Fitted | Curb lines, storey height, the line of the west walk |
| Estimated | The planted bed's outline and wall height, tree trunk and roots, grass and paths, island, fins, rails, wire, clearance bar, notices, hydrant, street light, bars on the crossings, patches and cracks |

- **Front.** No pier stands between the north drive and the stair. Green tubes hang in pairs about 2.15 m apart, with a rail over green pickets. Black posts carry chain-link above the low walls at street level. The north drive has a yellow clearance bar on a thin post. Round the corner the stair's bay has green louvres and the next has single fins. The notices use wording written for the game.
- **Bed.** The big tree stands in a lawn 3.7 m deep that is flush with the sidewalk and rises 0.40 m to the front. A concrete wall about 0.5 m high holds it on three sides and steps with the street. The wall blocks walkers and vehicles. The way in is from the sidewalk. The infected walk round.
- **Corner.** Grass lies between the paths that lead from the crossing to both sidewalks. There are a hydrant, a tall street light with a curved arm, worn yellow curb, DO NOT ENTER plates on the two corner posts that face the one-way block, and a ONE WAY arrow. The three crossings at this junction now have worn bars in place of paired lines.

Three things moved to make room. The tree stands 3.2 m from its City point, still inside the 3.7 m spread of its vegetation returns. The parking plate at City point (−586.6, 194.5) stands just north of the bed. One of the two estimated lights beside the garage became the corner light, and the other, which fell on the bed wall, is gone. Players and vehicles saved where the wall and the tree now stand move to the nearest clear ground.

`src/sanAntonioPlan.ts` holds the outline, the rise of the lawn, the walls and the posts. `src/sanAntonioStreet.ts` draws them, `src/garageFace.ts` draws the front and `src/garageWire.ts` the chain-link and pickets, from one small picture painted at run time. `tests/san-antonio.test.ts` walks the bed, the paths and the stair door.

## The park sightline and San Antonio curbs

The previous 11 m road followed the City street centerline, which is offset toward the garage. Two mature trees fell inside the renderer's traffic clearance and disappeared. To reconstruct the curb lines, I compared nine sections of the 2017 USGS ground returns with the [City driveway pavement](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/1). These are estimates. The pavement records do not provide a continuous curb polygon.

| Station v | West break u | East break u | Width in metres |
| ---: | ---: | ---: | ---: |
| −15 | 38.03 | 50.27 | 12.24 |
| −12 | 38.07 | 50.25 | 12.18 |
| 15 | 38.13 | 50.33 | 12.20 |
| 18 | 38.21 | 50.33 | 12.12 |
| 35 | 38.17 | 50.39 | 12.22 |
| 41 | 38.23 | 50.39 | 12.16 |
| 47 | 38.25 | 50.41 | 12.16 |
| 63 | 38.13 | 50.29 | 12.16 |
| 66 | 38.25 | 50.39 | 12.14 |

The model takes the median width of 12.16 m and places the west edge at the City apron ends, u37.63. This shifts the lidar-derived cross section about half a metre, consistent with the wall residual. The modeled east curb is at u49.79. The asphalt tapers back to the source intersections. The sidewalk now clears the stair wall, and the soil and driveway sides meet the walking surface. The source road graph and junctions stay fixed.

At (36.82, −5.90) and (36.12, 18.91), City tree points coincide with clusters of 454 and 397 vegetation returns within 3.7 m. Their estimated heights are 12 and 8.5 m. The trunks clear the City pavement polygons by 1.72 and 9.16 m. The first now stands in its [raised bed](#the-street-side). The model omits four uniform crowns on the park side where the diameter field was zero and only two to six nearby vegetation returns were present. It also omits a third unsized point between the two driveways. This is a historical canopy reconstruction. The 2016 photo shows much denser cover, and the 2017 survey cannot establish what survived in 2026.
