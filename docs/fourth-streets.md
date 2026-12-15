# Congress from Fourth to Fifth

December 15, 2026. The [western study](fourth-west.md) covers block 0359, the five historic façades at 408–422 Congress and the two Colorado towers. The [eastern study](fourth-east.md) separates Frost, the museum, the visitor center, Heierman and the corner shops within one City record on block 0366. Geometry and graphics are original. The views in `bench/fourth.mjs` compare game builds. Current photograph matching remains open.

## What the measurements support

The [flight comparison](flight.csv) samples the actual render batches against the 2017 USGS class 6 surface. The values below are absolute gaps in metres. A large 2017 return can belong to a rooftop fixture, an adjacent wall or an earlier tenant's construction.

| City record | Paired cells | Flat median | Revised median | Revised p90 | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 593735 | 29,720 | 125.621 | 0.190 | 4.650 | 140.09 |
| 610792 | 9,509 | 29.188 | 0.270 | 1.862 | 12.39 |

The largest Frost difference occurs at avenue coordinates (29.31, 950.05). The return is 17.35 m above lake level and the model reaches 157.44 m. Within three metres the two medians are 154.77 and 153.05 m respectively. All 124 differences above 100 m remain in the score. The largest western difference is by a loading wall. The two Colorado towers postdate the flight and are excluded from this comparison. The registered height at 405 is 107.49 m and the developer lists 108.51 m. The model uses the latter. The tower at 415 uses 195.072 m. Individual balconies, screens and crowns still need independent checks.

The old Frost center was almost 21 m from the surveyed shaft. The playable access now connects the Congress arcade to a supported east terrace 96.29 m above the lake. The elevator and lobby route are fictional. Walkers, drivers and saved jumps near the former walls have separate regression tests. The alley beneath the garage is open through the entire block. The estimated ceiling, lamps and drain positions convey the space without asserting current interior conditions.

## Streets and grade

The [City pavement polygons](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) include road feature 1329703. The curb fits use both sides of that polygon while preserving the original routing nodes. The [City schedule](https://services.austintexas.gov/edims/document.cfm?id=474063#page=4) places some 400 block work between November 2026 and January 2027. The stage actually reached in the field is uncertain. The scene uses the measured street and does not claim the proposed improvements are complete.

- [Congress](https://www.openstreetmap.org/way/204999701) has two lanes and a cycle lane each way. The center rises about 1.51 m toward Fifth. [Colorado](https://www.openstreetmap.org/way/204974723) rises about 3.29 m and [Brazos](https://www.openstreetmap.org/way/1021936033) about 1.56 m. The Brazos lane count is estimated.
- [West Fourth](https://www.openstreetmap.org/way/1583020213) and [East Fourth](https://www.openstreetmap.org/way/1583020212) both gain a second inbound lane approaching Congress. Each has its own turning arrows. The parking bay and the two service insets stay outside the running lanes. Taper lengths and markings are approximate.
- The [west lane](https://www.openstreetmap.org/way/818437865) bends past the rear of 416. The eastern route joins [the Fourth approach](https://www.openstreetmap.org/way/240456366), [covered segment](https://www.openstreetmap.org/way/818449053) and [north continuation](https://www.openstreetmap.org/way/1505491832). The lot remains open at 400. Stall counts and wheel stop locations are estimates.
- On these five segments all 126 [grade samples](grades.csv) paired with historical class 2 observations. The largest absolute gap fell from 0.240 to 0.085 m. Including both Fifth Street edges the sample totals 182 and the maximum is 0.113 m. These are street samples from the flight used for fitting. They cannot establish current sidewalk levels.

## Street furniture

The review window uses −171 to 98 m east and 894 to 1,000 m south in the rotated avenue coordinates. The block field map counts sites inside road centerlines, so boundary totals can differ.

- 32 of 34 [City tree points](https://datahub.austintexas.gov/resource/wrik-xasw.json) are retained, up from 22. Two conflict with active garage approaches. Some restored trees follow wells visible in the City sidewalks including 670687 and 490144. Metal grates, crown sizes and foliage are estimates.
- All 43 selected [sign posts](https://data.austintexas.gov/d/ggnk-3ykn) now clear the fitted lanes, up from 25. The game nudges several posts onto the adjacent walk and preserves the source bearings. The field inventory gives selected messages only. The separate pedestrian directory uses original text and an illustrative diagram.
- The [422 filing, pages 3 and 5](https://services.austintexas.gov/edims/document.cfm?id=465006#page=3) informs the dark metal bench, ribbed basket, corner lamps and cycle hoops. The [408 photo packet](https://services.austintexas.gov/edims/document.cfm?id=486157) informs the accessible parking post, red bollard and wayfinding panel. The images predate the review. The 30 road lamps use a mix of repeated spacing, 2017 return clusters and offsets for clear passage. Their precise bases, heights and appearance are unverified.
- [CapMetro lists West Fourth and Congress as open](https://www.capmetro.org/bikeshare/bikeshare-stations). The [operator feed](https://austin.publicbikesystem.net/customer/gbfs/v3.0/station_information.json) reported capacity 15 on December 15. The [older mapped node](https://www.openstreetmap.org/node/7094228997) lists 14. The model uses 15. [Local news photography](https://www.kvue.com/article/news/local/austin-capmetro-new-bike-fleet-100-percent-electric/269-95e58f38-65b9-4a81-8a10-54e833d7efd4) informs the metal docks, turquoise frames and dark racks. Occupancy, exact alignment and spacing are illustrative. Station bicycles are scenery.

Map data © OpenStreetMap contributors under [ODbL](https://www.openstreetmap.org/copyright). Station facts from CapMetro Bikeshare under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), adapted for a local scene. No provider imagery, labels, hardware identifiers or user data are included.
