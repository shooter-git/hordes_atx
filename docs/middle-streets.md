# Guadalupe and Trinity from César Chávez to Eleventh

The fitted street system adds 41 sections along Guadalupe and Trinity and their cross streets to Lavaca and San Jacinto. The inner avenues already have profiles. This pass follows the mapped junctions, including the break at East Ninth. Profile matching uses the street name and both endpoints. This keeps neighboring records with a common start distinct.

## Streets, walks and openings

The [2023 City of Austin impervious cover survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) supplies pavement edges, medians, walks, drives, parking, courts and visible openings. These measurements are in the game's avenue coordinates in metres, with u east and v south. Paired curb samples are stored as station in avenue coordinates, followed by the two transverse edges. The 724 paired sections preserve insets and curb returns. The 68 curb openings use distance along each road from the first junction. These measurements extend the [earlier fitted blocks](side-streets.md). Profiles 107 and 833 carry the wider Eleventh Street approach.

The geometry clips the new block surfaces against the roads, fitted walks and building ground plates, then joins adjacent material edges before triangulation. The model fills the remaining narrow strips with estimated paving. Light wells and upper-floor projections can leave room for ground-level passages. Hard surfaces and ground cover inside the block are estimates where a surface is obscured, redeveloped or absent in the survey.

| Area | Survey controls |
|---|---|
| West alleys | The two parallel openings around v399–402 and v506–512 follow the City pavement outlines and the passages recorded by [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ways 37782967 and 37782966. Ground-level connections around v834 and v945 remain open. |
| Blocks near West Fourth | The primary drive openings for 564483 and 633300 are at v1017.52–1028.58 and v1017.30–1029.21. The broad aprons behind the sidewalk extend farther than the curb cuts. |
| East, north of Sixth | Preserve the passage around v295. Keep the paired 470586 access and the separate entry at 598464. The two surveyed refuges 535388 and 496365 leave a route on the east. |
| East Fourth and Fifth | Preserve the alley at v945–951 and keep sign 2862 on the return by Trinity. Use both 584118 entrances. The parking aisle at v1040–1049 stays distinct from the alley around v1057. |
| East Second and Third | Preserve the passages around v1165 and v1274 and the drive at 682405. Five refuge outlines use 578164, 558871, 556436, 537628 and 594492. |

The [City transit program](https://www.austintexas.gov/transportation-public-works/programs/transit-enhancement-program) informs the red southbound Guadalupe lane from north of Third. The final approach to Fourth permits turns. The [City bicycle network](https://services.arcgis.com/0L95CJ0VTaxqcmED/arcgis/rest/services/TRANSPORTATION_bicycle_facilities/FeatureServer/0) and the openings between the paved islands inform the street layout. The [convention center construction alerts](https://unconventionalatx.com/construction-alerts/) for December 2026 describe northbound truck access on Trinity. The temporary markers depict a plausible work zone at the perimeter. Their individual positions and spacing are estimates. The east walk is interrupted by construction. The west side and the truck path are kept open. Public access can change during construction.

## Stops, lamps and trees

The [Capital Metro inventory](transit.md) constrains 12 pole sites, nine shelters, eleven separate benches, six bins and four bicycle stands in this group. Stop numbers are 2112, 2611, 2612, 2613, 5867, 5950, 1038, 5949, 6315, 6370, 6500 and 6503. Seven shelter outlines use OpenStreetMap ways 311605154, 311605156, 1337708573, 1356995764, 311605158, 1337708574 and 1339541052. Two shelters and small fixtures are fitted around the stop points. Several stop points are across the outer intersection from the main strip.

The [CapMetro Bikeshare operator feed](https://austin.publicbikesystem.net/customer/gbfs/v3.0/station_information.json) supplies 23 positions at City Hall, 11 at East Eleventh and San Jacinto, and 15 at Eighth and Trinity. The station points imply approximate locations. Individual bay alignment is fitted to the clear curbside strip and bicycle occupancy is illustrative.

The [City banner inventory](https://maps.austintexas.gov/arcgis/rest/services/AmandaROW/SignsBanners/MapServer/1) anchors 24 of the 242 new lamp positions. The remaining positions use estimated offsets on the fitted pavement. The [street inventory](north-streets.md) and historical USGS 3DEP canopy returns inform the trees. The fit adjusts or restores 95 mapped tree positions, omits 55 conflicting positions and seats 43 sign posts at corrected clearances. The City Hall site supplies its own plaza trees. Two independently mapped objects, one lamp and one tree, were omitted where they intersect the traffic openings at 603171 and 584742.

The attribution and source notes in [Credits](../CREDITS.md) apply to these local derivatives, including © OpenStreetMap contributors under ODbL 1.0. All street and fixture geometry is generated locally.

## Reproduction checks

Run `node --import tsx pipeline/furniture.mjs` with the pinned survey inputs to regenerate the general street furniture after updating display profiles or tree placements. The tracked files can be tested without raw survey downloads using `node --import tsx --test tests/middle-*.test.ts tests/furniture.test.ts`. The checks include the drive stations, fitted poles, docked bicycle extents, shelter interiors and roof projections, road marker placement, pavement heights and block openings.
