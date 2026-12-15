# Congress between Third and Fourth

15 December 2026. [West block 0377](third-west.md) splits the historic shops, the warehouse and Colorado Tower. [East block 0384](third-east.md) separates four older fronts, the parking structure and 301 Congress. The model uses original geometry and artwork. The linked photographs are visual references only.

## Construction and curb lines

The [City construction bulletin](https://storymaps.arcgis.com/stories/6fe940043db14dd2b9fc1e44f82dafe0) puts work on the 300 block between mid-October 2026 and January 2027. Work began on the west side. One vehicle lane closes while businesses and sidewalks remain accessible. The game shows the later phase, patching over the western bays, unfinished surfaces to the east and drums in the northbound curb lane. Exact work limits, barrier positions and dates are uncertain. The schedule supersedes earlier estimates for this block. The City lists both sides of the 100 and 200 blocks as substantially complete.

The [City pavement polygons](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) provide the earlier alignment. [Curb stations](../src/pavedEdges.ts) describe feature 1329703, including both flanks of [Congress](https://www.openstreetmap.org/way/204964687), and Third, Colorado and Brazos. Four angled cuts on the west side of Congress double back along the street. The [separate pavement patches](../src/data/thirdPaving.json) preserve their outlines and features 648078, 561460 and 451446 opposite. Their surface finishes are estimates.

[West Third](https://www.openstreetmap.org/way/30511389) and [East Third](https://www.openstreetmap.org/way/275398021) carry two-way traffic. The motor lanes pass north of the southern cycle refuges. The City routing line passes over these islands. The game retains those routing keys and projects the paint onto the observed road. [Both](https://www.openstreetmap.org/way/745013755) [cycle tracks](https://www.openstreetmap.org/way/764593073) run outside the motor lanes. The [depot photograph](https://www.kut.org/transportation/2026-09-24/austin-tx-light-rail-atp-downtown-office-expansion) informs the colour by the west curb. The two islands on each block are split at their pedestrian channels 578780, 643706, 459852 and 516250. Markings, kerb heights and lane widths are approximate.

The [west alley](https://www.openstreetmap.org/way/818437865) continues through the [parking lot](https://www.openstreetmap.org/way/231123164) past its [west pocket](https://www.openstreetmap.org/way/1317862963) and [side aisle](https://www.openstreetmap.org/way/1195535136). A separate [east alley](https://www.openstreetmap.org/way/240456362) stops at 301 Congress. Neither a road nor a pedestrian tunnel continues through the office lobby. Both Colorado parking openings face the lowered curb. Thirteen crossing and driveway bands include the opposite sides of the bounding streets. Lot stall counts and wheel stops are illustrative.

## Walking the block

- The [City tree inventory](https://datahub.austintexas.gov/resource/wrik-xasw.json) supplied 58 candidates between the four street centerlines. The older road layout suppressed 16. Sidewalk openings in features 552981, 557244, 584073, 712768, 735986 and 735987 refine the placement. Some 2017 crowns and earlier tree records may no longer exist. Unoccupied sidewalk openings do not automatically receive a new tree.
- The [City roadway signs](https://catalog.data.gov/dataset/roadway-sign-assets) supply 24 retained locations in the same bounds, including the Third blade and three parking signs on Colorado previously clipped by the road. Backs, panels and supports are procedural. The 30 lamp placements include a candidate 28 m cadence inferred from elevated western returns. Other pole offsets, fixture types and light pools are estimates. Eight signal poles serve the two blocks. At Third and Congress the north crosswalk starts 10.95 m north of the routing point to clear the actual pavement edge.
- The [bench](https://www.openstreetmap.org/node/13464842260) and [bicycle rack](https://www.openstreetmap.org/node/13464842268) share the walk at 301. The [Koppel site photographs](https://services.austintexas.gov/edims/document.cfm?id=393995#page=4) show a low corner planter and racks. The [architect’s photographs](https://www.dudapaine.com/featured-projects/workplace/colorado-tower/) show seating, rails, a projecting wood soffit and the curved entrance. The secondary bench and five additional hoops are photo estimates. No transit stop or bike dock was duplicated from the previous block.
- At [102 West Third](https://mudhousecafe.com/) the [operator photograph](https://mudhousecafe.com/images/mudhouse-patio.jpg) and [mapped site](https://www.openstreetmap.org/node/14336414305) inform an orange twin-axle trailer, blue umbrella, folding furniture, dark planters, mat and low fence. Artwork is original. Current placement, hours, canopy spread and movable furnishings are uncertain. Older saves inside the new trailer recover on the open aisle north of the fence.

## Measurements and limits

The [USGS comparison](flight.csv) uses half-metre cells with 2017 class 6 observations. All 47,132 observed interior cells on the three records hit the revised mesh. Thirty-two hits at the projecting Koppel cornice are above sidewalk, so the wall stays recessed at street level. The table reports absolute differences in metres. Some returns capture far lower surfaces beside a tower, and the largest errors still require investigation.

| City record | Paired cells | Extrusion median | Revised median | Revised p90 | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 548286 | 15,510 | 11.421 | 0.110 | 4.310 | 120.72 |
| 570352 | 24,834 | 75.913 | 0.110 | 1.760 | 94.08 |
| 624367 | 6,788 | 5.721 | 0.190 | 0.623 | 7.61 |

Of 129 [grade probes](grades.csv) on segments 411, 751, 919, 1005 and 1006, 128 had nearby 2017 class 2 returns. One Colorado probe lacked coverage. The largest gap dropped from 0.155 to 0.140 m. From Third to Fourth the model climbs 2.04 m on Congress, 2.15 m on Colorado and 1.65 m on Brazos. These samples check fit against the original flight. They cannot establish present-day sidewalk or construction grades.

The [36 viewpoints](../bench/third.mjs) compare versions of the game. Independent matching against recent street-level photographs remains open.
