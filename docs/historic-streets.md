# Sixth to Seventh, Colorado to Brazos

The two blocks meet at Congress. The [City building records](buildings.csv) group multiple structures on one outline. For marks in the game we use original, generic artwork. Proper names in these notes identify sources.

| Block | City record | Exterior and source | Comparison with 2017 |
|---|---|---|---|
| 0319 | 528638 | [O. Henry Hall](henry.md), two arcades, three architectural tiers, pitched central roof | 1,823 cells, median absolute difference 0.47 m |
| 0319 | 594752 | [Hotel at 617 Colorado](henry.md), 17 storeys and a planted deck | Built later. The City maximum is 62.28 m. Individual levels are estimates. |
| 0319 | 633923 | [Sampson Building](https://atlas.thc.texas.gov/Details/5507014087), 620 Congress. The existing model has four bays and two upper rows of arched windows. The marker is recorded missing, so there is no new plaque. | 1,936 cells, median 0.04 m |
| 0319 | 466764 | [One American Center](sixth.md), stepped office tower | Existing comparison. The covered service route needs a separate review. |
| 0326 | 548940 | [Driskill Hotel and its Seventh Street annex](driskill.md), separate wings and arcades | 13,728 cells, median 0.24 m. The 45 cells outside the model retain their full error down to the ground. |
| 0326 | 569077 | [Littlefield Building, retail row and hotel](sixth.md) | Existing comparison. The fitted wall differs by up to 3.8 m. |

The [ground and roof table](flight.csv) uses historical data for fitting and scoring. At the Driskill the 90th percentile is 1.63 m and the largest difference is 49.01 m. At O. Henry Hall the corresponding values are 2.50 and 15.27 m. Large errors remain possible where the survey and the City outline disagree. Window finish, transoms and the brass pulls are estimates. The new doors are exterior scenery.

## Paving and grades

The [City 2023 impervious cover layer](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) identifies Paved Road 1329703. The [cross sections](../src/pavedEdges.ts) use the local Congress coordinates. The survey points are sampled from the asphalt edges. Position along the street is independent for each side. The mesh retains the City node at each end, so short tapers and lane spacing are estimates. A sharp jog on the south side of East Sixth near u85 is spread over 23 cm to avoid inverted triangles. The measured width includes loading and parking space.

- [West Sixth](https://www.openstreetmap.org/way/144469638) and [East Sixth](https://www.openstreetmap.org/way/973936238) run west. The [eastern section](https://www.openstreetmap.org/way/1505491834) runs past the hotel. We use four lanes here. The [planning memo](https://services.austintexas.gov/edims/document.cfm?id=452780) does not establish completion of a redesign.
- [East Seventh](https://www.openstreetmap.org/way/15404286) runs east. The [West Seventh boarding area](eighth-furniture.md) retains its double shelter.
- [Brazos](https://www.openstreetmap.org/way/328078178) has two northbound lanes. [Colorado](https://www.openstreetmap.org/way/1352941068) has two southbound and one northbound. The display uses a double yellow divider on Colorado. Stripe spacing, turn arrows and wear are approximations.
- The existing [Congress](https://www.openstreetmap.org/way/655501844) grade and curb treatment has a nominal width of 20 m. The 2023 survey differs at the wider portions. Curb positions on that segment remain open.
- The [east alley](https://www.openstreetmap.org/way/818449052) now continues to Sixth. Its slab follows the City walls and drops below the street at each end. The [covered alignment west of Congress](https://www.openstreetmap.org/way/818437866) requires evidence of the present-day opening before the tower base can be cut.

The [2017 USGS survey](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7) provides classified ground samples. The [grade generator](../pipeline/avenue_grade.py) adds five street segments to the smoothed local correction. Across all seven surrounding segments, the [street comparison](grades.csv) has 183 paired stations. The largest absolute difference is 0.226 m on East Seventh. Brazos rises 5.26 m from Sixth to Seventh. Sixth rises 2.65 m from Brazos to Colorado. Those are differences in the game, estimated from the registered grades.

### Canopy on the north walk

Near the Stephen F. Austin Hotel, the 2017 surface changes from the high roof to a low projection around v664, with returns near elevation 25 m and ground returns under the outer edge. The City footprint previously acted as a wall against the roadway. The revised wall sits 2.09 m back from that edge. The low projection extends 3.39 m from the new wall. Its depth, trim, lights and exact underside are estimates. The game checks walking clearance beneath it separately from the overhead obstruction.

## Trees, signs and street furniture

The [City signs and tree register](north-streets.md) and the public [OpenStreetMap extracts](../pipeline/sources.json) are independent. We check clearances after modeling the sidewalk and overhangs. The final inspection window is −168 < u < 100 and 675 < v < 784. It includes both sides of Congress and only the inside edges of some surrounding streets.

- Ten City trees previously excluded by the road mask fit again. Six retain their positions and four along West Sixth are set back on the adjacent sidewalk. In this window 39 of 42 City tree candidates and 24 of 33 sign locations are displayed. The other candidates have road, wall or clearance conflicts. Placement is distinct from evidence of the current canopy or a verified sign face.
- [West Sixth bicycle parking](https://www.openstreetmap.org/node/10609222745) is a four-space reference. We use two stands. The point is in the surveyed street, so the centers move to the furnishing strip at v775.78. The [Congress stand](https://www.openstreetmap.org/node/10609222724) moves 30 cm toward the curb. Each clears the walking line. Counts of physical loops, orientation and finish are estimates.
- A [December 2025 corner photo](https://commons.wikimedia.org/wiki/File:Driskill_Hotel_(54986346667).jpg) guides the short lanterns. Their positions are inferred. The taller lamp at u8 on East Seventh was omitted because the building projection meets the sidewalk. Both the light pools and meshes use [the same lamp sites](../src/lampSites.ts).
- The [older Sixth Street stop point](https://www.openstreetmap.org/node/12568539888) for 5158 is absent from the [August transit register](transit.csv). We left out the unconfirmed stop. No new standalone bench was confirmed here. An absence of mapping does not establish absence on the ground.

The [23 fixed cameras](../bench/historic.mjs) cover the approaches at day and night. These comparisons help find visual regressions. Current photos are still required to confirm the installed fixtures, fit of renovated façades and access changes.

Street and amenity data © OpenStreetMap contributors under the [Open Database License](https://www.openstreetmap.org/copyright). Other sources are credited in the linked studies and [credits](../CREDITS.md). The photographs are references only.
