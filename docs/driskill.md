# Driskill Hotel at Sixth and Brazos

[City building 548940](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/0) combines the [1886 hotel and 1930 annex](https://driskillhotel.com/about/timeline/). The [architectural survey](https://services.austintexas.gov/edims/document.cfm?id=443483#page=1) describes a five-story masonry hotel and a thirteen-story annex. The [original hotel](https://www.openstreetmap.org/way/313917989) and [northern wing](https://www.openstreetmap.org/way/99256722) meet near v720 in the game’s [Congress frame](../src/avenuePlan.ts). Coordinates are metres with u east and v south. Heights are metres above the game lake.

## Built evidence

[CoStar’s November 2026 interview](https://www.costar.com/article/571127673/recently-renovated-landmark-austin-hotel-shines-ahead-of-140th-anniversary) reports that the renovation of both buildings finished in May. [Hyatt](https://www.hyatt.com/unbound-collection/en-US/aushd-the-driskill/dining) lists the reopened dining spaces. The [Seventh Street entrance approval, item 7](https://services.austintexas.gov/edims/document.cfm?id=445346#page=3) and [window repair review](https://services.austintexas.gov/edims/document.cfm?id=450635#page=1) describe work under consideration in 2025. I could not verify the exact post-renovation north entrance or awning. The low northern wall uses simplified openings.

- [Ajay Suresh, December 2025](https://commons.wikimedia.org/wiki/File:Driskill_Hotel_(54986346667).jpg) (CC BY 4.0) shows both street fronts, angled corner, pale stone bands across warm brick, carved arch surrounds, three stacked corner balconies and gables with finials.
- [Kenneth C. Zirkel, October 2011](https://commons.wikimedia.org/wiki/File:Driskill_Hotel_Exterior.jpg) (CC BY-SA 3.0) shows a portico with four supports, two balcony levels, and groups of smaller arches above the large lower openings.
- [The annex, July 2010](https://commons.wikimedia.org/wiki/File:DriskillHotelAnnex.JPG) (CC BY-SA 3.0) shows three tall bays, stone arcade, framed spandrels, patterned crown and paired side windows. The narrow tower occupies the western part of the north frontage.

These photos informed original geometry. No imagery or marks are reproduced. Ornament, exact bay dimensions, window colors, the west elevation and rear walls remain estimates. Map reference © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).

## Roof and street registration

The [plan](../src/driskillPlan.ts) separates six ground volumes, eight ground supports, four raised decks and five rooftop sections. The [mesh](../src/driskill.ts) draws sloping roofs behind the three main gables. Two steps per major roof approximate these volumes in occlusion and collision. The smaller crests and balcony rails are decorative.

The [2017 USGS flight](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) supports the following cuts. Each observation is the median of the available highest class 6 returns per half-metre cell. The model value is the corresponding main roof, excluding raised features.

| Area | u range | v range | Samples | Observed | Model |
|---|---|---|---:|---:|---:|
| Tower | 38.5–54.5 | 701–712 | 584 | 64.14 | 64.15 |
| North cap | 42–50 | 690–697 | 178 | 69.81 | 69.80 |
| South cap | 39–50 | 713–719.5 | 276 | 68.61 | 68.62 |
| Low northeast | 63–86 | 688–705 | 1,267 | 28.65 | 28.73 |
| Raised eastern wing | 63–86 | 706–717 | 940 | 40.42 | 40.45 |
| Central recess | 56–72 | 722–732 | 592 | 32.70 | 32.61 |
| Historic southwest | 43–53 | 750–770 | 770 | 39.99 | 39.90 |
| Historic southeast | 74–84 | 750–770 | 778 | 39.96 | 39.90 |

I compared the highest triangle intersection of the close mesh against the [flight samples](flight.csv) inside the City outline inset one metre. Of 13,728 cells with a building return, 13,683 intersected the mesh. The median absolute difference on these intersections was 0.235 m, the 90th percentile 1.58 m, and the maximum 49.01 m. There were 342 differences over five metres, including narrow recesses, parapets and a low return under the north cap. The other 45 cells fell outside the modeled silhouette. This is a fit to the same flight, which predates the renovation.

The City outline stays in the source register. The fitted Seventh wall at v688.5 sits about two metres behind its northern edge, and the Sixth wall at v772.22 lies roughly 0.8 m south of it. The street descends about 3.6 metres from the northeast to the southeast corner. Supports meet the terrain individually.

On [City 2023 pavement 1329703](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1), the north curb of Sixth comes as close as v775.28. The historic upper projection reached about v776.5 in the flight. The two south balconies are shortened to v775.42 and their posts to v774.65 to leave a through route between posts and wall. The east balconies extend to u91.65 with columns at u90.58. The [tests](../tests/driskill.test.ts) probe both detail levels, including the clear space below the decks.
