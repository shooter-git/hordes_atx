# East Tenth and Brazos

The [station’s local page](https://www.fox7austin.com/about-us) locates the studio on East Tenth. [City of Austin 2023 building outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/0) 720433 and 526399 supply both perimeters. Corresponding [station](https://www.openstreetmap.org/way/379166122) and [small detached building](https://www.openstreetmap.org/way/379166139) outlines are also mapped by OpenStreetMap contributors under ODbL. The annex’s purpose is unconfirmed.

## Public exterior

[Farragutful’s July 2025 photograph](https://commons.wikimedia.org/wiki/File:Fox_7_-_Austin.jpg) ([CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)) shows the built corner. Pale ribs frame six brown masonry fields across the main Tenth Street elevation and five along Brazos. The model follows the contrasting horizontal trim, narrow dark glazing, reddish base, dark hipped canopy, wide pale panel on Brazos and the stepped silhouette above the roof. The image served as visual reference only. All geometry is original. No signage, photograph or architectural proposal is incorporated.

## Heights and uncertainty

The [USGS 2017 lidar tile 3097433c1](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) in the [project catalog](../pipeline/sources.json) provides the vertical profile. Coordinates are approximate metres in the Congress frame with u east, v south and y above the lake datum.

| Area              | Sample location        | Elevation and interpretation                                                                                                     |
| ----------------- | ---------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Western wing      | u 39.5–58.6, v 361–376 | The eaves sit near 38.0 and a shallow ridge rises to 38.9 around v 369.                                                          |
| Main studio       | u 58.6–88.6, v 362–388 | The broad surface around 41.5–42.1 is represented by one plate at 41.98.                                                         |
| Upper volumes     | u 55.6–75, v 373–384   | Smaller levels at 45.6 and 50.1 break up the roofline. The highest isolated return near 59.7 is represented by sparse metalwork. |
| Detached building | u 39.5–45.4, v 376–383 | Median height of 34.34 and upper returns around 36.0 support a low stepped roof.                                                 |

Rib spacing, canopy projection, cladding colors, rooftop silhouettes and the precise extent of each raised surface are estimated. The western and rear walls and the small building use simple neutral masonry because the photograph gives no reliable view of those elevations. The scan predates the photograph. [Tests](../tests/station.test.ts) compare the original perimeter area to the occupied plates and check the roof heights, canopy and window data at both distances.
