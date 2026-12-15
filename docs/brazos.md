# East Ninth at Brazos

[City of Austin 2023 footprint](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/0) 622577 contains the Millett Opera House at 110 East Ninth and the garage next door. The [Austin Club](https://austinclub.com/our-history/) dates the limestone building to 1878 and the portico to 1911. The [club’s visitor information](https://austinclub.com/austin-club-faqs/) confirms the adjoining public garage. The registered perimeter remains in the source data. The modeled street wall sits behind the portico.

## Evidence for the exterior

The club’s [street photograph](https://austinclub.com/wp-content/uploads/2025/08/HomePage.BannerPhoto-crop_result.webp), used as visual reference only, shows the south elevation and a small part of the garage. Six slender pale columns support the two-level gallery. A light railing spans the balcony. Recessed lower openings, an off-center doorway, pale limestone, dark accents on the canopy, terracotta-colored brackets and the central triangular pediment distinguish the opera house. The portion of garage visible at right has close-set pale vertical fins over dark horizontal openings. The model uses original geometry, without reproduction of carved insignia, signs or imagery.

[Daderot’s 2015 exterior photograph](https://commons.wikimedia.org/wiki/File:823_Congress_Garage_-_Austin,_Texas_-_DSC07588.jpg) ([CC0](https://creativecommons.org/publicdomain/zero/1.0/)) identifies the garage at **910 Brazos Street** in its caption. The title uses the name “823 Congress Garage.” The club’s gallery immediately to the west in that view and the matching garage edge in the club’s own photograph place the structure north of Ninth. Four rows of pale projecting blades with thicker ends wrap the southeast corner. Two rounded openings sit next to the gallery. The white base narrows as the pavement rises toward Brazos. A taller white wall appears farther north.

The [USGS 2017 lidar tile 3097433c1](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) is pinned in the [source catalog](../pipeline/sources.json). All measurements below are in metres. The Congress grid uses u east and v south from the project origin. Elevations y are relative to the lake datum. The roof samples are representative bands of class 6 returns. The small rear area also uses all valid returns because building-class coverage there is sparse.

| Area        | Approximate location | Observed levels and treatment                                                                                                                                   |
| ----------- | -------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Portico     | u 39.4–59, v 448–451 | Returns cluster around y 32.8. The model puts the top at 32.81 and the outer edge at v 450.95.                                                                  |
| Front block | v 437–448            | The parapet sits around 36.7. The triangular peak near u 49 rises to about 38.6.                                                                                |
| Long hall   | v 407–437            | Side bands near y 35.1 rise toward 37.2 at the shallow central ridge.                                                                                           |
| Rear strip  | v 399–406            | Low surface around 28.6–29.0. Its use and construction are uncertain.                                                                                           |
| Garage      | u 59–89              | Broad southern deck around y 40.5, central deck near 42.0 and northern deck around 38.4. Divisions fall near v 426 and 406. A smaller raised area reaches 44.7. |

## Estimates and limits

The wall station v 447.83, shaft spacing and radius, balcony level, molding sizes and paint shades are estimates fitted to the photo and measured envelope. The exact perimeter of each roof surface is simplified. Exact blade count and profile, slab spacing, depths of the arched openings, location of the transition to plain wall on Brazos and rear materials are estimates. The visible deck bands are decorative and carry no new gameplay access. The old scan alone cannot establish subsequent changes.

The two custom detail levels contribute 3,986 and 758 triangles to existing batches. They share the game’s masonry and window materials without adding textures. [Geometry tests](../tests/brazos.test.ts) check the occupied area, crown, gallery roof, deck levels, window probe encoding the sight lines between all six columns, both garage recesses and the change of wall type along Brazos.
