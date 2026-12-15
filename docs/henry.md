# West Sixth to Seventh along Colorado

Block 0319 has two additional exterior studies. The [City footprints](../ACCURACY.md), the game’s 2017 USGS elevation grid and the linked photographs informed original geometry. All elevations below refer to the lake datum. Images are references only.

## 528638 · O. Henry Hall

[Texas State University System](https://www.tsus.edu/about-tsus/contact.html) gives the address as 601 Colorado. Its [board report, p. 397](https://docs.gato.txst.edu/321857/Board%20Book%20021320.pdf#page=397) dates substantial completion of the restoration to September 2018. [O’Connell Architecture](https://ocpreservation.com/portfolio-item/o-henry-hall/) shows the southwest corner. [The west elevation](https://docs.gato.txst.edu/734460/w/2000/7YYYEKuEb8x4/O%20Henry%20Hall.jpg) shows three architectural tiers, two projecting wings and two rows of three arches in front of the recessed wall. The lower wall sits on a raised stone foundation. [OpenStreetMap way 99256745](https://www.openstreetmap.org/way/99256745/history) also gives three levels.

| Element                | Model elevation, m | Basis                                            |
| ---------------------- | -----------------: | ------------------------------------------------ |
| West and south loggias |       32.91, 32.87 | 89 and 104 valid half-metre roof samples         |
| North and south wings  |       37.36, 37.32 | 525 and 352 samples                              |
| Central eave and peak  |       39.80, 44.43 | Fitted to edge and peak returns                  |
| Chimney                |              43.28 | Short localized projection, position approximate |

The 23.84 m City height describes the high point. The ground falls from about 22 m at the north wing to about 21 m at Sixth. The roof survey precedes restoration and its center lies about 1.7 m east of the modeled peak. The model fits the slope to the City walls. Six horizontal slices approximate it for lighting and sight lines. The visible roof has four inclined faces.

The west loggia base adds 34.264 m² across the original recess between the wings. Its front stops at the line between the City corners. The visible wall behind the arches follows the original recessed line. Secondary windows, moldings and the south approach are approximations. No visitor route through this raised base is implied.

## 594752 · 617 Colorado

The [design architect](https://concreteamsterdam.nl/projects/citizenm-austin/) and [enclosure consultant](https://www.actonpc.com/617-colorado-project-profile-hotel-1) record completion in 2023. The hotel [opened in 2024](https://austin.culturemap.com/news/city-life/citizenm-hotel-downtown-austin-opening/). The older lidar flight has no usable guest tower roof observations.

The [City height comparison, p. 12](https://services.austintexas.gov/edims/document.cfm?id=461371#page=12) shows the northwest corner and reports 204 ft, or 62.18 m. The local City height is 62.28 m. With grade close to 23.2 m the upper parapet is estimated at 85.41 m. [OpenStreetMap way 1025013853](https://www.openstreetmap.org/way/1025013853/history) gives 16 levels. The project team calls the building 17 stories and locates terraces at levels 2 and 16. The visible model follows the photo with a sheltered entrance, a glazed lobby, thirteen guest-room bands and an upper deck beside the taller screened volume.

[The architect’s southwest photo](https://img.imageboss.me/concrete-assets/width/1024/format:auto/production/images/cm-auscm-c8031cbc80e9441491ba8902d9913a07_Classic-Hor.jpeg) guides the lower roof along Colorado, the silver panel joints, narrow red reveal and paired windows over the stepped service roofs. The west deck elevation of 78.70 m, lower rear roofs of 37.10 and 34.20 m, equipment and interior divisions are estimates. The base preserves the six original City corners. Colored panels stand in for artwork. Neither hotel lettering nor source artwork is reproduced.

## Checks

Run `node --import tsx tests/henry.test.ts`. The checks cover footprint area, the west foundation, both detail levels, roof rays, arcade depth, probe tags and the thirteen glazed bands. Near and far counts are 7,764 and 2,406 triangles at the hall and 2,471 and 601 at the hotel. Current on-site finishes, exact entrances and the rear elevations remain open.
