# West Eighth from West Avenue to Rio Grande

Block 0251 has two private driveways facing each other across different properties. Neither runs through the block. The West Avenue drive stops roughly 32 m west of the other drive's inner end. A player following Ninth Street westward from Rio Grande loses about 4.7 m of elevation over the block. West Avenue drops another 2.4 m southward to Eighth.

## Evidence and fit

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) returned 173 records intersecting the search area. The query, response hash and timestamp are in [the source register](../pipeline/sources.json) under `west-eighth.json`. The [2017 City aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2017/ImageServer/exportImage?bbox=-97.75014,30.27158,-97.74831,30.27322&bboxSR=4326&imageSR=4326&size=1450,1490&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) and [2025 flight](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer/exportImage?bbox=-97.75014,30.27158,-97.74831,30.27322&bboxSR=4326&imageSR=4326&size=1450,1490&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) show the parking layout, pedestrian crossings and central planting bed. The game includes original geometry only.

| Survey records | In-game treatment |
| --- | --- |
| 1329703 | Two-way cross sections on West Avenue and Eighth. The roundabout uses the actual roadway cutouts and joins four trimmed approaches. |
| 713140 | Concrete paver apron around the grass center. The five adjacent splitter polygons remain on [the earlier Rio sheets](rio-roads.md). The 2025 bed has an open center. |
| 631960, 641190, 599562 | The Ninth entrance panels already present on [block 0234](west-ninth-street.md) continue into the lots. A separate curb cut reaches 641190 from Rio Grande. |
| 703443, 728954 | Separate approaches to the private garage courts. A retaining wall separates the lower entrance from the high parking lot. |
| 497884, 533506, 702519 | Southwest lot and facing drives on Eighth with flush entrance ramps. |
| 578874, 585456, 598985, 511527, 573601 | Patio and deck footprints following the local ground. |

The [ground model](../pipeline/rio_grade.py) samples [2017 USGS class 2 returns](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) at 2 m intervals. Height between returns and under buildings is interpolated. The [bank profile](../src/data/westEighthBank.json) follows the break in those returns along 641190, reaching a difference of about 3.2 m beside the rear building. Its cap, stonework and exact wall thickness are estimates. The [paving generator](../pipeline/west_eighth_paving.py) subdivides the sloping panels and subtracts existing triangles at both shared edges.

[City signs](https://data.austintexas.gov/d/ggnk-3ykn) guide 27 additional posts, including four yield signs and four three-chevron boards. Multiple faces share poles. Some payment messages are abbreviated. Projected points that landed on traffic lanes or overlapped trees were adjusted to the nearest clear part of their frontage. Seven [tree sites](https://datahub.austintexas.gov/resource/wrik-xasw.json) shift clear of roads, a wall and driveways. Twelve lamp sites, the private path beneath the west entry, painted bar spacing, surface finishes and paver joints are estimates.

## Checks

Run `python3 pipeline/rio_grade.py --twelfth --check` and `python3 pipeline/west_eighth_paving.py --check` to reproduce the two data layers. The opposite infill follows the earlier Rio triangle edges. It sits 8 mm lower to prevent flicker from shared edges rounded to centimetres. The [street tests](../tests/west-eighth-street.test.ts) trace both directions at the four joins, three full turn radii, curb cuts and the private entries. The [fixture tests](../tests/west-eighth-signs.test.ts) check contact points against the earlier street signs, mapped trees, lamps and traffic lanes.
