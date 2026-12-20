# West Sixth and the middle alley

On block 0283, descending south on West Avenue from Seventh to Sixth loses about 1.3 m of elevation. The service alley drops about 3.5 m going west from Rio Grande. To reach the two rear parking areas, turn north off the alley. The smaller paved area to its south opens immediately east of West Avenue.

## Sources and geometry

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) returned 116 intersecting features. The query, date and SHA-256 are pinned as `west-sixth-hill.json` in [the register](../pipeline/sources.json). The [2017 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2017/ImageServer/exportImage?bbox=-97.75094,30.26967,-97.74889,30.27144&bboxSR=4326&imageSR=4326&size=1536,1536&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) and [2025 flight](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer/exportImage?bbox=-97.75094,30.26967,-97.74889,30.27144&bboxSR=4326&imageSR=4326&size=1536,1536&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) show the parking rows, pedestrian crossings, planting areas and recessed curb on the east side of West Avenue. The game uses original geometry only.

| City features | In the game |
| --- | --- |
| 1329701, 1329703, 693539 | Two-way [West Avenue](https://www.openstreetmap.org/way/327172677) and [Rio Grande](https://www.openstreetmap.org/way/15399682), with a [concrete alley](https://www.openstreetmap.org/way/37782970) connecting them. The [four westbound lanes](https://www.openstreetmap.org/way/315904415) on Sixth continue to [the intersection](https://www.openstreetmap.org/way/328649891) and drop to [three beyond West Avenue](https://www.openstreetmap.org/way/328649892). |
| 481591, 574688, 1329110 | Three paved areas on the alley with clearance between the parking rows. |
| 480186, 690315 | Seventh Street frontage and paired entrances on Rio Grande separated by the short walk. |
| 513674, 635232, 483369, 671925, 1329068 | Perimeter walks fitted up to the City structure outlines. The short stair and planted beds at 711 W Seventh sit between the sidewalk and raised entrance. |
| 413708, 607208, 640741 | Shared driveway apron across West and two lowered entrances facing Sixth. |

Street direction, lane counts and alley material reference © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. The [surface generator](../pipeline/west_sixth_hill_paving.py) removes triangles already covered by [the Seventh Street block](west-seventh-hill-street.md) and [the previous Rio Grande survey](rio-roads.md). The [grade generator](../pipeline/rio_grade.py) uses the [western](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097424d2_LAS_2019.laz) and [central](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) USGS 2017 ground returns on a 2 m grid. It interpolates between supported positions and extends the previous survey under the adjoining road corners.

## Fixtures and limits

The [City sign register](https://data.austintexas.gov/d/ggnk-3ykn) guides 25 more posts including the one-way blade at Sixth, the 25 mph sign on Rio Grande, a motorcycle restriction and curb payment panels. Several messages are abbreviated. Some posts move to the nearest clear verge or sidewalk. Asset 761844 projects into a traffic lane near the west wall and is omitted pending better mounting evidence.

Six [tree sites](https://datahub.austintexas.gov/resource/wrik-xasw.json) move clear of parking entrances, a building, the curb and the office stairs. Two old positions in a south sidewalk and a parking stall are omitted where the 2025 view does not support a distinct standing tree. The lamp spacing, shrubs, bay pitch, weathered stall paint and joint spacing are estimates.

## Checks

Run `python3 pipeline/rio_grade.py --twelfth --check` and `python3 pipeline/west_sixth_hill_paving.py --check` against the pinned inputs. The [street tests](../tests/west-sixth-hill-street.test.ts) check grade changes in each lane, curb cuts, the alley route, the garage ramp, the sidewalk joins and clearance around the beds. The [fixture tests](../tests/west-sixth-hill-signs.test.ts) compare sign and lamp locations with existing street furniture, travel lanes, buildings and trees.
