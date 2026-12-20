# Seventh Street hill from West Avenue to Rio Grande

On block 0266, the road drops about 3.65 m when travelling west from Rio Grande to West Avenue. West Avenue drops about 1.68 m going south from Eighth. The west parking lot has two aisles connected at the Seventh Street end. The eastern drive enters from Rio Grande.

## Survey evidence

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) returned 150 features intersecting the search area. The [source register](../pipeline/sources.json) records the query, date and response hash for `west-seventh-hill.json`. The [2017 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2017/ImageServer/exportImage?bbox=-97.75052,30.27063,-97.74860,30.27231&bboxSR=4326&imageSR=4326&size=1490,1490&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) and [2025 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer/exportImage?bbox=-97.75052,30.27063,-97.74860,30.27231&bboxSR=4326&imageSR=4326&size=1490,1490&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) show the change at the southwest lot. The game includes original geometry only.

| City features | Treatment |
| --- | --- |
| 1329703, 1329701 | The [paving generator](../pipeline/west_seventh_hill_paving.py) measures 33 cross sections on each of West Avenue and Seventh. The approaches join the [Eighth Street roundabout](west-eighth-street.md) and [Rio Grande frontage](rio-roads.md) along the previous triangle edges. The return panels sit 8 mm lower to prevent flicker. |
| 618127, 631694 | Asphalt under the parking rows, paired entrance aprons and a lane joining the two aisles. |
| 584633, 543164, 610680, 685167 | Four blue covers, each about 28 m long. Individual [collision plates](../src/westSeventhHillPlan.ts) sit above the pavement, with space to walk between 24 separate posts. |
| 681946, 609212, 574554 | Eastern parking and connections to the Rio Grande and West Avenue curbs. |
| 702518, 702519 | Unpaved access off Eighth beside the existing pedestrian walk. |
| 468313, 659884, 488679 | Sidewalks and private approaches to the Rio Grande buildings. |

The [grade model](../pipeline/rio_grade.py) samples 2017 USGS ground returns in the [western](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097424d2_LAS_2019.laz) and [central](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) tiles on a 2 m grid. Two former pads in that survey leave a step of roughly a metre through one of today's parking rows. The game interpolates a continuous slope between surviving edges, blending back into the measured streets. The resulting parking grade, canopy heights, ten bays per row and steel support details are estimates.

The [City sign inventory](https://data.austintexas.gov/d/ggnk-3ykn) guides 14 additional posts and the shifted West and Seventh assembly. The north-facing right arrow on Eighth uses 846045 at location 707983. The paired crossing placards correspond to 840948 and 840956. The separate in-lane warning 840952 is omitted to keep the driving path open. Payment messages are abbreviated. Selected posts move along the curb to avoid driveways, trees and traffic. Nine [tree positions](https://datahub.austintexas.gov/resource/wrik-xasw.json) shift clear of buildings, walks and drives. Twelve lamp positions and the spacing of crosswalk bars are approximations.

## Verification

Run `python3 pipeline/rio_grade.py --twelfth --check` and `python3 pipeline/west_seventh_hill_paving.py --check` against the pinned local inputs. The [street tests](../tests/west-seventh-hill-street.test.ts) check grade changes in both lanes, driveway support, trees, poles and overhead contacts. At each detail level, 90 sample points per shelter verify open space above the drawn asphalt and a roof above the player. The 2.57 m lower bound in the test applies to the game only. The [sign tests](../tests/west-seventh-hill-signs.test.ts) compare lamps and signposts against the traffic lanes, buildings, mapped vegetation and other fixtures.
