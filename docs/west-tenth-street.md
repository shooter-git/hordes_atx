# West Tenth and Rio Grande

Block 0218 is directly south of [Pease](pease-street.md). West Avenue runs along its western edge. The service lane cuts through to Rio Grande between the two groups of buildings. At the southeast corner, the roads curve around a planted island with a red brick apron.

## What the survey shows

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) returned 137 features in the window. The [source register](../pipeline/sources.json) pins the request and digest under `west-tenth.json`. The [2025 City aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer) shows the roundabout, crossing bars, alley and parking pattern. No aerial pixels ship with the game.

| Survey features | In the game |
| --- | --- |
| 1329703, 1329705, 481701 | Two block halves, service lane, measured curb profiles, the circle and turning approaches |
| 521201 | The outer and inner rings define a 45.4 m² brick apron around a 59.5 m² planted bed |
| 557103, 579819, 452825, 674382 | Four raised splitter islands in clockwise order from north |
| 489359, 581126, 576657, 661581, 664764, 453634, 492928, 479337 | Eight paved parking areas within the block |
| 478081, 522564, 511146 | Two paved drives and a gravel drive north of the service lane |
| 682002, 489228, 490042, 665204 | Main walk returns and the approaches to Rio Grande and Eleventh |

The [paving generator](../pipeline/west_tenth_paving.py) starts with 2 m grade cells. It adds vertices where a straight triangle would cut across the slope and splits shared edges where neighbouring cells use different spacing. This closes a narrow seam that a downward ray found at the western end of the alley. The [four display cuts](../src/westTenthRoad.ts) keep the straight road strips, centerlines and curbs outside the roundabout. Surveyed road geometry continues through each cut.

## Details and limits

The [City sign inventory](https://data.austintexas.gov/d/ggnk-3ykn) supplies bearings and locations for [22 supplemental posts](../src/westTenthSigns.ts), including the yield signs at locations represented by assets 844774 and 757955, pedestrian warnings 757750, 757937, 844771 and 844773, and stop signs 757835 and 757924. Existing blades stay in place. The center planting remains free of signs. Some posts shift back from a traffic lane, tree or light. The artwork uses shortened messages and original pictograms. Exact pole placement, curb heights, the 18 additional lamp locations, parking stripe spacing, brick joints and short links to the steps are estimates.

The [geometry tests](../tests/west-tenth-street.test.ts) cast rays along both sides of the four islands, around the central apron, along the alley and at nine formerly low samples on the south side of West Eleventh. [Sign tests](../tests/west-tenth-signs.test.ts) check pole clearance. An independent sweep of 187,296 survey positions found no missing paving or terrain breaking through. The largest vertical interpolation error in a separate 110,664-point road sweep was 0.0573 m. These results measure agreement between the model, the survey and the in-game ground surface at sampled positions.

Run `python3 pipeline/west_tenth_paving.py --check` and `python3 pipeline/pease_paving.py --check` to reproduce the checks on the generated data. The two blocks share the West Eleventh profile and opposite driveway cut.
