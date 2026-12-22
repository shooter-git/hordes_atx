# Parking structures in the play area

[Parking audit](parking-audit.csv) lists 127 playable parking records across 126 building outlines. Some sites span several footprints and two garages share one outline. The records identify modeling targets. They do not establish stall counts, exact interior plans, public access or the state of construction today.

| Form | IDs | Evidence and limits |
| --- | ---: | --- |
| standalone | 19 | Parking occupies most of the outline. |
| mixed | 83 | Parking is part of a site or shares a footprint with other uses. This includes covered ground floors and cases where the vertical arrangement is uncertain. |
| underground | 19 | There is evidence of below-grade parking. |
| both | 6 | The sources indicate both upper and lower parking levels. |

## Reading a record

Join `building_id` to the playable rows of the [building register](buildings.csv). The game ID `465780w` refers to the Granger Garage in the west portion of outline `465780`. The unsuffixed record represents the garage on Lavaca. The site label uses the nearest street and ID when no name was established. A street in a label need not face the actual drive.

- **way** identifies an OpenStreetMap garage polygon. The selected game footprint covers the largest share of that polygon. Every selected polygon has at least 88% coverage. Small polygons inside a larger block identify only that portion.
- **deck** and **underground** identify mapped multi-storey and underground nodes. Most are inside or within 1.6 m of the associated footprint. The Quincy and Texas Law Center have offsets of 2.2 and 6.9 m respectively and additional published support.
- **entry** marks a parking entrance. A generic entrance can serve an open lot. The [excluded West Avenue record](parking-candidates.csv) illustrates this distinction.
- **register**, **survey** and **model** point to existing game building notes, linked exterior studies and modeled garage features respectively. **publication** gives additional project, agency, trade or parking references. **driveway** links to a City drive, including 619092 beside the covered parking under the Posada del Rey court.

The Seaholm entrances at 125542 and 216451 serve a shared underground system. The LINE hotel and annex, 462758 and 507616, share a parking wing. Keep the P6 terrace above the remaining parking. Surface lots, carports, open parking shelters, former garages such as 507138, the cleared 415 Lavaca site and the Mulva Hall worksite are excluded.

## Address and driveway checks

The following matches use the [City address points](https://maps.austintexas.gov/arcgis/rest/services/Shared/Property/MapServer/0) (OBJECTID), [Travis County appraisal parcels](https://maps.austintexas.gov/arcgis/rest/services/Shared/AppraisalDistricts/MapServer/0) (PID_10) and [City paving survey](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/1) (OBJECTID). The last column gives a mapped approach to each footprint. A paved driveway alone cannot establish a garage or which direction it serves. See the publications in the audit CSV for the evidence of parking.

| Game ID | Address | Address ID | Parcel | Approach |
| --- | --- | --- | --- | --- |
| 465780 | 1108 Lavaca | 2401899 | 0208011417 | Lavaca drive 727444 |
| 465780w | 323 W 12th | 3195481 | 0208011402 | W 12th drive 602093 on 0208011416 |
| 504311 | 89 Rainey | 2595193 | 0203031014 | Rainey drive 468623 |
| 633533 | 605 W 4th | 2565380 | 0107001702 | OSM entrance 8999638869 by paved parking 671774 |
| 654319 | 1303 San Antonio | 2686326 | 0210021310 | W 13th drive 606146 |
| 677643 | 1204 San Antonio | 2856559 | 0208010508 | San Antonio drive 508442 |
| 700362 | 416 W 11th | 2622330 | 0208010908 | San Antonio drive 546456 |
| 714806 | 1210 San Antonio | 2563907 | 0208010506 | W 13th drive 491643 |
| 719933 | 411 W 13th | 3112925 | 0208011012 | San Antonio drive 496667, inferred |

- The east and west portions of 465780 have separate approaches. The [Granger operator](https://platinumparking.com/news/2024/11/optimizing-parking-in-austin-platinum-parkings-partnership-with-travis-county/) uses 307 W 12th. The [historical County record](https://www2.traviscountytx.gov/commissioners_court/agendas/2012/01/backup/item_backup_20120117/vs20120117_item_01.pdf#page=26) uses 323 W 12th. The neighboring outline 611501 shares parcel 0208011401 with 547879 at 1111 Guadalupe. Neither is the Lavaca garage.
- [Camden Rainey Street](https://www.camdenliving.com/blog/welcome-camden-rainey-street) spans both 504311 and 548152 on one parcel. The [operator](https://www.camdenliving.com/apartments/austin-tx/camden-rainey-street) uses 91 Rainey for the complex. The south wing uses the City point at 89 Rainey. The [OSM outline](https://www.openstreetmap.org/way/516291558) and [project history](https://services.austintexas.gov/edims/document.cfm?id=380313#page=90) link these two wings to the earlier Millennium name. The recorded entries identify distinct approaches to a shared development.
- At 633533 the [City application](https://services.austintexas.gov/edims/document.cfm?id=198146#page=12) proposed parking beneath two research floors. A mapped private entry supports this location. The floor layout remains unverified. The neighboring 360 Condominiums are on parcel 0107002501.
- The [Capitol West parking photograph](https://static1.squarespace.com/static/664e76ef935a474532998a9e/t/67b6a441fc2d0c7adaa9cc60/1740022853681/1204%2BSan%2BAntonio%2BBrochure.pdf#page=13) places paired openings on San Antonio. Its [builder](https://www.cpmtx.com/projects/capitol-west-office-austin) and the [Ronald Earle project description](https://ulidigitalmarketing.blob.core.windows.net/ulidcnc/sites/6/2021/04/2021-Marketplace-Program-digital.pdf#page=7) each report four below-grade levels.
- The [County facilities list](https://www.traviscountytx.gov/images/facilities/Docs/Countywide_FMD_Management_Apr2025.pdf#page=1) identifies the Granger, Ronald Earle and Executive Office Building garages. The [renovation scope](https://www2.traviscountytx.gov/commissioners_court/agendas/2014/07/backup/item_backup_20140708/vs20140708_13.pdf#page=31) mentions an east entrance at 719933. The [ULI program](https://ulidigitalmarketing.blob.core.windows.net/ulidcnc/sites/6/2021/04/2021-Marketplace-Program-digital.pdf) documents four basement levels at Ronald Earle. At the Executive Office Building the game uses the west driveway on San Antonio, whose function is uncertain.
- Lantana Apartments at 1802 West Ave (464117, address 3111699, parcel 0211010269) lists a [surface lot](https://www.lantanaaustin.com/property-details). City parking polygons 475269 and 650901 and two generic entrance nodes give no evidence of a deck.

## Sources and attribution

The [City of Austin survey](https://maps.austintexas.gov/arcgis/rest/services/Shared/PlanimetricsSurvey_1/MapServer/0) provides the base building outlines. Supplementary IDs prefixed with `osm-` reference OpenStreetMap ways. The map evidence comes from the north, towers, east-sixth, west-sixth, train and Long Center extracts used in the [pipeline](../pipeline/sources.json) and [Long Center survey](../pipeline/long_center.py).

Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). The four map reference columns contain space-separated numeric IDs. Open a `parking_ways` ID as a [way](https://www.openstreetmap.org/way/153385795) and a node ID as a [node](https://www.openstreetmap.org/node/7524724630) by substituting the ID in the link.

## Playable coverage

Zoom in on the district map and select a blue P for a route to a driveway. Each site uses a continuous walk from street to deck. The [county garage](garage.md) keeps all four openings and its roof walk. Two [apartment garages](nueces-tenth.md) have two playable approaches each. The remaining 124 records each have one playable entrance, including [908 Nueces](nueces-ninth.md). Vehicles remain outside. The deployed layouts represent playable sections of the buildings. They cannot establish that two adjacent garage records connect, that every level was modeled or that a particular entrance is publicly accessible.

[Layout data](../src/data/parkingSites.json) covers 123 fits. A reference beginning with d identifies a City driveway, n an OpenStreetMap node and w an OpenStreetMap way. There are 64 single driveway fits, one fit to the OpenStreetMap gate w987871075, two pairs of City drives, 22 node fits and 34 inferred approaches marked fit. The remaining three [hand fits](../src/parkingSites.ts) use [West Sixth](guadalupe-sixth.md), [Seven](rio.md) and [Posada](nueces.md) geometry. The podium at Sixth and Guadalupe uses [14 parking levels](https://jedunn.com/projects/sixth-and-guadalupe/). Other floor counts and interior arrangements are generally inferred. Capitol West and Ronald Earle each have a street landing and four connected basement decks. Other cellar layouts use a single playable lower deck. The Rainey wing is recessed by 0.54 m at the front wall return.

The fit uses straight outline edges with space for an interior rectangle at least 14 m wide and 20 m deep. Candidate entrances use nearby parking nodes and City driveway intersections before testing regular offsets along the available frontage. The fit penalizes obstructions, wet ground, excessive slope and proximity to another door. Manual inspection adjusted five approaches and moved the Austin Proper entry away from a steep crossfall. Structural piers, colored bands, striping, lamps, and ramp arrangements are original game details.

Run `node bench/parking-gates.mjs` to walk all 132 thresholds and compare them with the streamed geometry. Optional game IDs restrict the sweep. Set `ATX_WIDE_GATES=1` to include paths near the jambs. The 301–327 Congress opening stays inside the measured wall recess. At 626371 the clear strip runs between two mapped trees. All of the fitted entrances transition from the street slope to the level sill over 2.8 m. Run `node bench/parking-views.mjs` after the production build for fixed exterior and interior cameras. These views isolate architecture, so they hide all actors. The unit tests check occupancy, traversal, weapon fire, pursuit, steps and reloading.

## Levels under the western roofs

The modelled roofs of eight sites sit lower than the first estimated deck stacks. Playable levels are now 3 at 125426, 5 at 334134, 3 at 392971, 1 at 504334, 4 at 505683, 4 at 652898, 2 at 699103 and 3 at osm-1120921408. These are game layouts that fit the visible massing. They are not counts of the real parking levels.
