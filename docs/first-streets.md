# From Second to César Chávez

15 December 2026 · [Block register](blocks.csv) · [Street samples](grades.csv) · [2017 roof samples](flight.csv)

Congress rises roughly 30 cm between César Chávez and Second. On the west side, Colorado rises over a metre in the same distance. Two very different routes pass below street level. A vehicle ramp beside The Ashton descends next to a through alley. Across Congress a winding path and two stairways lead down into the sunken garden.

## Buildings

| City outline | Street view and sources | Main remaining uncertainty |
| --- | --- | --- |
| 622486 | [100 Congress](first-west.md) and its [raised forecourt](first-ramp.md) | The stepped pink tower has measured setbacks. Glass color, lobby doors and planter detail are approximate. |
| 653992 | [The Ashton](first-west.md) and the [Colorado garage approach](first-ramp.md) | The apartment slab, garage lip and canopy use separate edges. The grade under the header is inferred between samples. |
| 527480 | [One Eleven Congress](first-east.md) and the [garden routes](first-surface.md) | The flight resolves the six main roof heights. The shade, seats, mist poles and flights are interpretations of later work. |
| 589044 | [Garden pavilion](first-east.md) | None of the 670 interior cells have a historical roof return. The height uses the City register and the exterior uses architectural photographs. |
| 462758 | [The LINE](first-east.md) | The room slab, lower wing and round garage use different heights. The covered drive and repeated window bays are estimates. |
| 507616 | [Lake terrace](first-east.md) | The current upper cover follows later photographs. The 2017 flight mainly records the lower slab. |

0407 and 0415 have individual exterior models for all four records. The last two rows above sit across César Chávez on the lake side. Open group 0732 has one record. Open group 0570 also extends across Brazos to building 568078, which still uses the general facade system.

## Streets and grades

The [2023 City pavement survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) provides road 1329703, lot 497908, hotel court 710224, the separate apron 735754 and service drive outlines. The Ashton ramp and its through alley have separate ground surfaces. The west slip road joins surfaces 552969 and 630853 around island 706973. The stone landing at the angled crossing joins trail 1398 at walk 662958. The shoulder on Colorado follows 724925. Ground cover at the curb returns, stalls and individual paint widths are estimated.

[City project drawings, page 9](https://services.austintexas.gov/edims/document.cfm?id=474063#page=9) show the change from four through lanes to two through lanes in each direction plus two southbound turn lanes, and 7½-foot bicycle tracks. Concrete separators protect the approach from Second. The tracks climb above the gutter and run behind the curb toward the lake. The [project update](https://storymaps.arcgis.com/stories/6fe940043db14dd2b9fc1e44f82dafe0) distinguishes substantial completion of these street improvements from ongoing landscaping and tree lighting. The drawing guides placement. It cannot verify each installation.

Crosswalk centers use the [east](https://www.openstreetmap.org/way/868358801), [west](https://www.openstreetmap.org/way/868358808), [north](https://www.openstreetmap.org/way/868358811) and [bridge](https://www.openstreetmap.org/way/868358803) walks. The last crossing follows the crown of the bridge. The lane count changes on [West César Chávez](https://www.openstreetmap.org/way/1008898690) before the [turn approach](https://www.openstreetmap.org/way/968033523). Paint transitions and signal mast lengths are approximations.

| Street and direction | Change in game | Paired stations | Largest gap |
| --- | ---: | ---: | ---: |
| 157 · Congress west to Colorado on Second | −0.071 m | 28/28 | 0.035 m |
| 431 · Colorado north to Second | +1.211 m | 23/23 | 0.045 m |
| 707 · Congress north to Second | +0.302 m | 24/24 | 0.071 m |
| 708 · Congress west to Colorado on César Chávez | −0.980 m | 28/28 | 0.105 m |
| 731 · Brazos north to Second | +0.847 m | 23/23 | 0.069 m |
| 732 · Congress east to Brazos on César Chávez | −0.603 m | 29/29 | 0.071 m |
| 818 · Congress east to Brazos on Second | −0.058 m | 28/28 | 0.037 m |

All 183 samples compare gameplay ground to the historical class 2 surface used for the fit. These are checks on the centerlines. The adjacent lakeshore stretch of Brazos (570) still has a 1.997 m difference at its south end. Trail 1398 has a maximum difference of 0.245 m.

## Street furniture and trees

Counts use the polygons enclosed by the road centerlines. The register counts posts once even when they carry several blades. The E Second station was included in the previous build and appears only once here.

| Item | West 0407 | East 0415 | Placement evidence |
| --- | ---: | ---: | --- |
| Trees | 43 | 34 | 71 [City positions](https://datahub.austintexas.gov/resource/wrik-xasw.json) fitted to wells and proposed beds plus six estimates inside the raised forecourt |
| Signposts | 8 | 10 | [City signs](https://catalog.data.gov/dataset/roadway-sign-assets) with small moves to avoid lamps and drives |
| Signal poles | 4 | 4 | Signal inventory and mapped walks |
| Lamps | 15 | 15 | Eight Congress positions from the City plan. Other spacing is estimated with offsets for loading and alley access. |
| Benches | 4 | 4 | The two facing pairs on each side of Congress follow the plan. |
| Bicycle stands | 10 | 5 | Plan symbols, mapped stands and four loops along the residential frontage |
| Bins | 7 | 4 | Paired and individual positions from plans, photos and mapped sites |
| Bicycle docks | 0 | 15 | [CapMetro](https://www.capmetro.org/bikeshare/bikeshare-stations) station along East Second |

Across César Chávez the [operator inventory](https://austin.publicbikesystem.net/customer/gbfs/v3.0/station_information.json) gives 23 docks near Congress. The row follows the southern edge of the trail. Its exact orientation and the parked bicycles are illustrative. The [bus stop](https://www.openstreetmap.org/node/1481364374) at the corner near Brazos uses a single pole and a bin on the curb side, leaving the walking strip open.

The [tree height fit](../pipeline/tree_heights.py) covers 7,482 of 10,832 City sites across the source map, before display exclusions. It checks for class 5 returns close to each original trunk and measures their height above nearby ground. Lateral spread is estimated from high returns within a limited radius. Crowns can overlap and some trees have changed since the flight. Use this for relative scale only. Unmatched sites retain estimated sizes. The light bake and rendered crowns use the same fit after the street offsets.

The [trail bridge and east overlook](river-bridges.md#north-bank-trail-bridge-and-overlook) use the post-construction outlines. The upper switchback connects to the west sidewalk beside the road. The lower route continues beneath the arch.

## What the checks establish

Independent checks cleared 4,200 cycle track samples, 9,047 crossing samples, 54 save recoveries and the path over the southwest landing. Fixed seats, mist poles, planter edges and ramp walls have collision. A saved actor stranded inside the enclosed hotel terrace returns to accessible ground. The model makes no assumption of a public gate through that railing.

Across 43,088 historical roof cells the median absolute difference falls from 26.143 m for the original extrusions to 0.135 m for these meshes. The 90th percentile is 7.09 m. Five records have sufficient returns. Sampling both parts of the hotel together preserves the shared edge. The upper terrace has a 3.45 m median difference. The maximum gap at The Ashton is 123.01 m, where a cell at 12.99 m compares with the upper slab at 136 m. One Eleven reaches 116.86 m and 100 Congress reaches 99.91 m. These discrepancies remain in the report. A low median alone cannot establish a present-day photo match.
