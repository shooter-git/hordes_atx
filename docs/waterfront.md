# From West Fifth to Waller Creek

## What the survey changes

The [City’s 2023 impervious cover layer](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/1) separates parking, other pavement and driveways. The offline queries in [sources.json](../pipeline/sources.json) returned 1,718 parking polygons, 4,130 other hardscape records including 119 unpaved lots, and 6,112 driveways including 1,069 unpaved drives. The pipeline checks the object IDs before baking. Grades continue to come from the USGS terrain grid. Surface types can be obsolete at construction sites. The three strips use 1.05 m pixels with 16 pixels of overlap per side. The 2,079,313 occupied pixels include that overlap.

Lot 616477 wraps the former newspaper plant. Its eight holes include the splitter at the west entrance and a long island within the parking rows. Lot 308819 fronts the lower retail at Fifth. Stall centers and 12 trees are estimates constrained by those polygons and their holes. The placement script checks that each 5 m bay fits the pavement and that island tree centers fall in the holes. There are 129 bays in the model. The ten additional vehicles are fictional placements in fresh games. They follow all existing entity creation so earlier saved IDs retain their meaning.

## Surveyed heights

All roof levels are metres relative to the game lake. The [flight worksheet](flight.csv) counts the highest non-withheld building observations in half-metre cells. The fit uses the displayed triangles. The 2017 measurements constrain historical geometry only.

| Location | Roof cells | Previous median absolute error | Revised median | Revised P90 | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| Spring and adjacent retail, 190232 | 28,923 | 118.667 m | 0.370 m | 2.100 m | 125.34 m |
| Former Statesman plant, 504145 | 67,508 | 17.575 m | 0.080 m | 0.420 m | 22.93 m |

The boathouse has 1,822 paired cells with a median error of 0.05 m, a 90th percentile of 0.19 m and a maximum of 6.32 m. For the hotel, 13,521 cells have a median error of 0.10 m, a 90th percentile of 2.54 m and a maximum of 30.88 m.

The tower is approximately 130 m above the local median ground, consistent with the contractor’s 428 ft. The 8,527 m² perimeter encloses low retail, the garage and an 821 m² upper tower. Individual half-metre cells near a high wall can still be on opposite sides of the roof edge. The [building notes](setbacks.md) list references and limitations.

The plant steps from 14.66 to 19.77, 21.73 and 29.81 m. The existing return point lies on the middle roof. Access is restricted to this level with a 36 cm edge margin. Previous version-one saves preserve the height and velocity of a jump, and return unsupported positions to the middle roof entrance. The west portal follows the long wall. The indoor workshop is fictional.

## Two levels at Congress

City bridge 731781 and sidewalk polygons 564901 and 690160 support a combined width of about 24.55 m. Street centerlines retain their existing alignment so the curved approaches remain approximate. The eastern rails, post spacing and cycle separators follow [Yunakov’s 2024 licensed view](https://commons.wikimedia.org/wiki/File%3AHigh-rise_buildings_of_the_Rainey_Street_District_in_Austin%2C_Texas.jpg). The western rail, arch spacing, lane transitions and bridge grade need independent contemporary measurements.

Where the Butler trail runs beneath the south end of Congress, walkers now follow the local bank near 1.45 m. Road users stay on the 13.1 m deck. The path rendering bypasses the street exclusion only in this dry crossing area. A regression test samples 301 steps in each direction.

## The Confluence and rowing docks

[Waterloo Greenway](https://waterloogreenway.org/events/waterloo-greenway-phase-ii-the-confluence-grand-opening/) describes the June 2026 opening. OSM way 1355259849 and its two approaches locate the Corgan footbridge. Its grade interpolates between deck levels estimated from the banks. The historic elevation grid predates the crossing. The additional footpaths, five wood polygons and versions appear in the pinned OSM extract. The woodland positions and heights are deterministic estimates within the wooded areas.

The [City activity report](https://services.austintexas.gov/edims/document.cfm?id=476414) describes two public rowing docks. The City’s six dock **polygons** include connected pieces and ancillary structures. Public access to each real structure has not been established. The game permits walking on all six. Surfaces are estimated at 0.5 m above the lake except for the gently inclined main gangway. A local apron clips to the land side of the water polygon where 10 m terrain cells include lakebed. Boats stay off the decks and saved watercraft caught by a new dock move to open water. Shore transitions, the adjacent boathouse and current pier positions remain open visual checks.

## What remains visible

The [boathouse photographs](https://services.austintexas.gov/edims/document.cfm?id=401159) show a long sloping timber and steel canopy. The model follows a gently curved profile from about 11.2 to 13.75 m above the lake. The [deck photo](https://services.austintexas.gov/edims/document.cfm?id=423849) informed the upper glass wall and balcony. The 2017 flight puts the two sides of the site at different levels. The hotel beyond the docks has three hipped roofs over the high west wing. Its low ballroom faces the trees. Both buildings still need close checks of the materials, terrace, room divisions, door counts and landscaping.

The parking edges come from a survey picture of 1.05 m texels that holds how much of each is paved, and the ground's shader draws the line where half of it is. A phone reads it at half that size, so its edges are softer. Distant stall markings fade, and the pavement, shore apron and bridge concrete need surface wear. The woodland canopies are inferred. The bridge joint regression checks the vertices of both sides of the walks, curbs and barriers. Views near the Confluence still show repetitive neighboring walls.
