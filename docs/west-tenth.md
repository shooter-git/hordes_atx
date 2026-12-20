# West Tenth from West Avenue to Rio Grande

Block 0218 climbs east toward the traffic circle. An east–west service lane separates the [eight northern buildings](west-tenth-north.md) from the four below. The [street survey](west-tenth-street.md) identifies the lanes, sidewalks, islands, recorded signs and estimated lamp locations. The school across West Eleventh has [its own sheet](pease.md).

## Southern group

The [West Downtown Austin Historic District inventory](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf) provides dates, styles and street photographs. The [2025 City aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer/exportImage?bbox=-97.74958,30.27333,-97.74753,30.27522&bboxSR=4326&imageSR=4326&size=1640,1512&format=jpg&bandIds=0,1,2&adjustAspectRatio=false&f=image) helps distinguish the houses from the smaller structures behind them.

| City ID | Address and inventory page | Modeled features |
| --- | --- | --- |
| 569734 | 708 West Tenth, p. 17 and [photo 4](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=83) | 1905 two-storey brick house. The west gable frames shuttered windows. The open east gallery sits above an arched entry with sidelights. Two offset stair flights climb through a break in the planted wall. |
| 676753 | 702 West Tenth, p. 16 | 1912 Classical Revival house. The east-facing balcony and four tall columns face Rio Grande. Pale clapboard, two floors and intersecting roof slopes. |
| 588672 | 702 West Tenth B, p. 16 | 1912 single-storey Craftsman shotgun behind the larger house. Blue siding, awning, red door, three windows and a lean-to. |
| 718140 | 1002 Rio Grande, p. 33 | 1912 one-storey house. Five white columns, grey siding, high hip, lower rear roof and a small west deck. |

[AIA Austin](https://aiaaustin.org/architects/russ-design-studio/) uses 1000 Rio Grande for the corner property. A [1974 photograph](https://texashistory.unt.edu/ark:/67531/metapth677117/) shows an enclosed upper balcony. The model follows the later district photograph. The [City permit register](https://data.austintexas.gov/Building-and-Development/Issued-Construction-Permits/3syk-w9eu/about_data) records a completed commercial remodel, 2024-006944 BP, at this site. The record alone cannot establish the current appearance of that balcony.

The City outlines include the upper galleries. The model sets the lower walls back, leaves room to stand under the galleries and keeps collision on the posts and rails. City features 602157 and 473107 locate the decks. The short excavation behind 708 follows a drop in the ground returns. Its use as service stairs, the railing pattern, tread counts, minor doors, concealed sash spacing, chimneys, planting and paint remain estimates. No tenant signs or interiors were inferred from the permit.

## Roof and grade checks

The [flight report](flight.csv) compares the modeled roof surface with 2017 USGS returns inside a one-metre inset. The southern pitches and ridge stations were fitted to that same flight. These residuals measure fit to the historical survey. Current conditions require separate photographs or field measurements.

| City ID | Paired cells | Flat median error | Modeled median | Modeled p90 | Maximum |
| --- | ---: | ---: | ---: | ---: | ---: |
| 569734 | 760 | 4.929 m | 0.10 m | 0.732 m | 8.27 m |
| 676753 | 506 | 2.500 m | 0.11 m | 0.565 m | 4.28 m |
| 588672 | 143 | 1.277 m | 0.08 m | 0.238 m | 1.18 m |
| 718140 | 581 | 2.440 m | 0.12 m | 0.390 m | 1.98 m |

Eleven buildings have 5,512 paired cells in all. The remaining small outbuilding, 661156, had only three unclassified interior samples. Its height and finish are estimates. The largest individual discrepancies remain open for review.

The two-metre [terrain grid](../pipeline/rio_grade.py) extends south across West Eleventh. The [road check](grades.csv) covers both axes. Maximum differences from the flight were 0.031 m along Rio Grande (23 pairs), 0.025 m along West Avenue (24), 0.038 m along West Tenth (23) and 0.023 m along West Eleventh (23). These figures apply to the sampled street profiles only.

Use `node bench/westTenth.mjs` after building to inspect 17 building and junction views and eight street directions by day and night. These are game cameras. All historical photographs remain with their publishers.
