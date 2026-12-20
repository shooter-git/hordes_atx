# West Ninth from West Avenue to Rio Grande

A paved alley separates the twelve buildings on block 0234 into two groups of six. West Avenue drops about 6.5 m from West Tenth to West Ninth. Behind the corner house, the alley passes a low patio, the end of a retaining wall and a covered drive. It then continues across Rio Grande into [the next block](nueces-ninth-street.md).

The [City planimetric survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1) returned 125 intersecting features. The [source register](../pipeline/sources.json) pins the query and SHA-256 as `west-ninth.json`. Compare the [2017 City aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2017/ImageServer/exportImage?bbox=-97.74977,30.27260,-97.74797,30.27414&bboxSR=4326&imageSR=4326&size=1450,1400&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) with the [2025 flight](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer/exportImage?bbox=-97.74977,30.27260,-97.74797,30.27414&bboxSR=4326&imageSR=4326&size=1450,1400&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image). The parking area behind 707 West Tenth became a lawn with umbrellas and seating. The [venue listing](https://www.opentable.com/r/prelude-austin) describes that garden. [Eater](https://austin.eater.com/venue/104834/prelude-austin) reports the venue closed. The game uses the 2025 layout. No aerial imagery ships with the game.

| City features | Treatment |
| --- | --- |
| 1329703, 1329705 | Perimeter roads, both alley ends and swept corner returns |
| 574581, 650411 | Perpendicular parking north of the alley and angled parking to the south |
| 703602, 598684, 503625 | Rear lawn, low patio and the outbuilding between the levels |
| 683092, 501857 | The short apron continues under the carport |
| 508439, 674142, 702269 | Alley drive and separate approaches on West Avenue |
| 578763, 725452, 512193, 488655 | Approaches from Ninth and the curved walk north of the house |
| 574485, 461898, 450414 | The Rio Grande walk joins the existing crossing and splitter at [West Tenth](west-tenth-street.md) |

The [grade generator](../pipeline/rio_grade.py) fits a 2 m grid to [USGS 2017 ground returns](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz). Near the low patio the grade is about 21 m in game coordinates, rising to about 24 m on the lawn. The [paving generator](../pipeline/west_ninth_paving.py) splits triangles along those breaks and preserves the earlier sidewalk edges. The exact wall profiles, private porch links, stall paint and wheel stops are estimates.

The [City sign inventory](https://data.austintexas.gov/d/ggnk-3ykn) guides [twelve additional supports](../src/westNinthSigns.ts). The corner stop shares its existing post with both street blades. Some signs have shorter messages and small position adjustments. Seven [tree inventory](https://datahub.austintexas.gov/resource/wrik-xasw.json) positions shift off walls, drives and paths. Six lamp positions per newly fitted street are estimates.

[Street tests](../tests/west-ninth-street.test.ts) trace the alley and fifteen curb cuts, check both levels of the court and follow two paths beneath the carport. [Fixture tests](../tests/west-ninth-signs.test.ts) check the wall contacts and lamp and sign clearance. Reproduce the surface data with `python3 pipeline/rio_grade.py --twelfth --check` and `python3 pipeline/west_ninth_paving.py --check`.
