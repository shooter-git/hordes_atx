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

The [City banner inventory](https://maps.austintexas.gov/arcgis/rest/services/AmandaROW/SignsBanners/MapServer/1) anchors 24 of the 242 new lamp positions. The remaining positions use estimated offsets on the fitted pavement. The [street inventory](north-streets.md) and historical USGS 3DEP canopy returns inform the trees. The fit adjusts or restores 98 mapped tree positions, omits 56 conflicting positions and seats 43 sign posts at corrected clearances. The City Hall site supplies its own plaza trees. Two independently mapped objects, one lamp and one tree, were omitted where they intersect the traffic openings at 603171 and 584742.

At the northeast corner of the former library (City structure 502652), the 2017 USGS 3DEP flight recorded 17 building returns and no vegetation within 0.9 m of the mapped point at u−412.73, v480.14. That point is 2.19 m inside the roof outline, so the game omits its tree. The two points at u−410.58, v476.00 and u−411.68, v475.51 have both ground and high vegetation returns. Their trunks sit outside the east and north walls respectively, at inferred locations under the measured crowns. Farther west at u−454.34, v475.56, eight ground and nine high vegetation returns in the same radius support another tree. Its trunk is fitted at v473.94, about a metre north of the wall. These adjustments preserve the original canopy sizes.

The attribution and source notes in [Credits](../CREDITS.md) apply to these local derivatives, including © OpenStreetMap contributors under ODbL 1.0. All street and fixture geometry is generated locally.

## Directional record by block

The [Guadalupe worksheet](guadalupe-inventory.md) and [San Jacinto worksheet](jacinto-inventory.md) cover the named buildings and the evidence for their shapes. Each pair below counts faces that pass at ground level / with upper floors projected down. The third column gives the denominator for each direction pair. The 0.5 m cross sections must intersect both outlines wherever either is present, with less than 1 m difference at every sampled station. Compass directions use geographic north. The street grid is rotated 0.306 radians. See [frontages](frontages.csv) for individual failures and the [block register](blocks.csv) for other buildings sharing the same enclosure. Open groups have no closed ring of mapped roads.

| Area | Records | Faces per pair | Compass N–S | Compass W–E | Grid N–S | Grid W–E |
|---|---|---:|---:|---:|---:|---:|
| block-0237 | 633540 652663 | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| block-0254 | 507138 526673 714865 733659 | 8 | 8 / 8 | 8 / 8 | 8 / 8 | 8 / 8 |
| block-0267 | 506699 527558 566828 625176 | 8 | 8 / 7 | 8 / 7 | 8 / 8 | 7 / 6 |
| block-0269 | 487267 502598 549738 551321 698282 | 10 | 10 / 10 | 10 / 10 | 10 / 10 | 10 / 10 |
| block-0286 | 504304 | 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |
| block-0291 | 570103 590584 697107 | 6 | 6 / 6 | 5 / 5 | 4 / 4 | 5 / 5 |
| block-0307 | 633858 734506 | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| block-0321 | 656414 | 2 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| block-0324 | 675486 osm-55932534 | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| block-0338 | 549629 | 2 | 0 / 0 | 0 / 0 | 0 / 0 | 0 / 0 |
| block-0342 | 463503 529498 | 4 | 4 / 4 | 4 / 4 | 4 / 4 | 4 / 4 |
| block-0362 | 466030 617611 677163 | 6 | 2 / 4 | 2 / 5 | 3 / 5 | 2 / 3 |
| block-0364 | 590100 | 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |
| block-0379 | 502206 503420 | 4 | 1 / 1 | 1 / 1 | 0 / 0 | 1 / 1 |
| block-0382 | 698592 | 2 | 1 / 2 | 0 / 2 | 1 / 2 | 1 / 1 |
| block-0395 | 622435 633631 651813 699715 732908 | 10 | 5 / 8 | 5 / 8 | 5 / 7 | 4 / 4 |
| block-0398 | 697347 | 2 | 1 / 1 | 0 / 1 | 1 / 0 | 0 / 0 |
| block-0410 | 504868 548918 551482 | 6 | 2 / 2 | 4 / 4 | 1 / 2 | 0 / 1 |
| block-0420 | 596899 611992 612352 | 4 | 2 / 3 | 2 / 3 | 2 / 3 | 0 / 1 |
| open-0279 | 624402 | 2 | 2 / 1 | 2 / 0 | 2 / 1 | 2 / 0 |
| open-0570 | 568078 | 2 | 2 / 2 | 2 / 2 | 2 / 2 | 2 / 2 |
| open-1069 | 587277 655236 697971 715185 | 8 | 4 / 4 | 4 / 5 | 6 / 4 | 4 / 5 |

307 East Second (596899) is retained in the historical register. It contributes no present-day faces, ambient shadow, collision or entry point. Of 408 tests per layer, 286 ground and 303 projected faces pass. The remaining comparisons stay open. In particular, courts and elevated connectors at the church and the west returns on Sixth need current ground views before any wall is extended across an opening.

## Survey checks

The [2017 flight](flight.csv) has 286,200 paired roof cells on 41 of the 52 sites. The largest site median error is 0.93 m at 622435. Individual differences reach 137.76 m at Block 21. Sharp changes of roof level, mixed dates and scan outliers make a single median insufficient. We excluded the removed restaurant, small or sparse structures and newer or mixed-date developments from the mesh totals. Their raw flight records remain in the table.

The [road grade survey](grades.csv) compares the simulation to the median classified ground within 1.25 m, requiring four observations. Of 953 stations along the 41 roads, 952 qualify. Near Republic Square the dip in the 10 m terrain exaggerated the drop at West Fourth. Fitting the full width to the classified ground at West Fourth and on both adjacent Guadalupe blocks reduced the largest centerline difference on Fourth from 1.007 to 0.141 m. The largest remaining difference in the study is 0.157 m on Guadalupe. The road to the east of Wooldridge now meets the separately surveyed park through a blended margin. Raised refuges, stairs, the pool bed and traffic hardware have separate elevations.

Eighteen small paving patches join the sidewalks to the corner returns. Signal positions use the existing mapped junctions. The fitted approaches restore five masts and three one-way stop markings after the curb changes. Pole offsets and stripe setbacks remain estimates. The outage clock still controls the flashing red heads. The surface mesh uses shorter cross sections along 420, 473 and 762 where the broad asphalt triangles missed the slope. The West Fourth bike stand at x−645.8 z837.1 is omitted because the fitted grade varies by 0.167 m across its base.

Use `ATX_BUILD_DIR=dist node bench/middle.mjs .cache/middle-review Low Medium` after building to capture 82 opposing street views and 50 close views by day and night. This is a render check. Current photographic and device reviews remain open.

## Reproduction checks

Run `node --import tsx pipeline/furniture.mjs` with the pinned survey inputs to regenerate the general street furniture after updating display profiles or tree placements. The tracked files can be tested without raw survey downloads using `node --import tsx --test tests/middle-*.test.ts tests/furniture.test.ts`. The checks include the drive stations, fitted poles, docked bicycle extents, shelter interiors and roof projections, road marker placement, pavement heights and block openings.
