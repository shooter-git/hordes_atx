# Rio Grande at West Seventh

Four buildings face east in block 0266. Their bearings, roof outlines and entry alignments follow the [City planimetrics survey](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/1). The [West Downtown Austin district inventory, page 31](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=31) supplies the addresses, dates, styles and four street views. The [City 2025 aerial](https://maps.austintexas.gov/gis/Image/AerialMosaics/Aerials2025/ImageServer) gives a more recent check on the roofs where trees permit. All geometry and colors are original.

* **700 Rio Grande, 486149.** The 1933 Prairie foursquare has a brown cross-hipped roof. [Photo 33 from 2023](https://atlas.thc.texas.gov/NR/pdfs/100010021/100010021.pdf#page=112) shows the pale finish, two square piers, recessed dark door and two lower windows, dark second-floor window bands and low wire fence. The model follows this later view. The side landing follows City deck 706388. Its stair, rail and opening toward the garden are inferred.
* **702 Rio Grande, 567170.** The [individual Robinson–Macken nomination](https://atlas.thc.texas.gov/NR/pdfs/85002300/85002300.pdf#page=2) describes the 1876 house, its move a short distance north in the early 1900s, and the restoration of the gallery. Its 1984 photographs show all four sides. The model includes the projecting east bay with four windows, upper balcony, four-light oculus, bracketed three-bay porch, south faceted bay, north triple window and balcony, and rear glazed stair tower. The district photo supports the red mansard skirt and warm gray siding. Rear stairs and finer trim reflect the archival views and might have changed.
* **704 Rio Grande, 611644.** The 1930 Craftsman bungalow has a gray cross-gable roof. The inventory view shows a pale chimney, two low roof lights, a large divided front window, wood door with sidelights, shallow curved soffit and brick-toned steps. Dense tree cover makes the side and rear roof edges and current finish less certain.
* **706 Rio Grande, 623281.** The 1872 McNeal Home has six pale square posts, a broad cornice, central glazed door with sidelights and transom, and tall hedges in the inventory photograph. The gallery opens onto walk 468313. The rear roof drops from about 23.6 to 20.3 m on the game datum. The lower annex openings and precise transitions are inferred.

The six stair runs use the local grade at their toes and share supports with the rendered treads. The other mapped approaches are walk 488679 at 700, curved walk 659884 at 702 and drive 609212 at 704. Wall setbacks under eaves, unphotographed openings, lighting, guard extents and individual riser dimensions are estimates.

## Roof check

Downward rays hit the distant meshes at all 2,868 non-withheld class 6 returns at least 20 cm inside the City outlines in [USGS 2017 tile 3097433c1](https://www.sciencebase.gov/catalog/item/5dcbcdc4e4b06957975ecce7). The absolute height difference has a median of 0.19 m and a 90th percentile of 1.38 m. Percentiles use linear interpolation.

| City ID | Returns | Median, m | 90th percentile, m |
| --- | ---: | ---: | ---: |
| 486149 | 799 | 0.42 | 0.69 |
| 567170 | 784 | 0.16 | 2.41 |
| 611644 | 241 | 0.47 | 5.49 |
| 623281 | 1,044 | 0.13 | 0.41 |

The biggest differences at 702 cluster around abrupt changes of roof level. At 704 all 41 outliers above 2 m are returns higher than 26.5 m, consistent with the overhanging canopy. They remain in the comparison. As a sensitivity check, moving the cloud 1.50 m toward decreasing avenue v and reselecting the sample gives 3,016 returns with a median of 0.12 m and a 90th percentile of 0.79 m. This does not establish the cause of the offset. The game uses unshifted map coordinates.

These four models and their lights total 5,858 triangles at distance and 28,632 close up.
