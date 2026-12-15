# Colorado to Lavaca, Tenth to Eleventh

Two [City of Austin 2023 outlines](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/0) represent the [Texas Governor’s Mansion](https://www.openstreetmap.org/way/363500532) (465443) and [carriage house](https://www.openstreetmap.org/way/379166084) (466471). The names are cross-checked against OpenStreetMap (© OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright)). The [state history](https://gov.texas.gov/first-lady/history) describes Abner Cook’s Greek Revival design. The [State Preservation Board’s restoration summary](https://tspb.texas.gov/prop/projects/tgm-posts/environmental-certification/LEED_Case_Study.pdf) records work on both buildings.

## Public exterior references

- The [State Preservation Board photograph](https://tspb.texas.gov/prop/projects/tgm-posts/environmental-certification/1.jpg) shows the pale exterior, six tall columns with scroll capitals, dark shutters, projecting cornice, twin flags and narrow diamond railings. A level lawn, brick paving and low planting frame the building.
- [Carol M. Highsmith’s 2014 photograph](https://commons.wikimedia.org/wiki/File:Texas_Governors_Mansion_Highsmith.jpg) (public domain, Lyda Hill Texas Collection, Library of Congress) shows the pale stepped wings, chimney, broad tree canopies and smaller upright ornamental tree.
- The [frontal photograph by Larry D. Moore](https://commons.wikimedia.org/wiki/File:Texas_governors_mansion.jpg) (© 2006 Larry D. Moore, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)) predates restoration. The fluted shafts, fine trim, lanterns and planters inform decorative detail where consistent with the later views.

The meshes use original geometry and the existing game materials. No photographs, state seals or signs are embedded. Trees and public paving are separate from these two building meshes.

## Survey and interpretation

The [2017 USGS 3097433c1 flight](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) in the [source catalog](../pipeline/sources.json) gives the following broad roof bands in metres above the project lake datum. The mesh keeps the full registered area of each footprint. The porch base and its stylized steps remain within that area.

| Outline | Observed roof bands                                                                              | Modeling choice                                                        |
| ------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------- |
| 465443  | Main edge around 48.2, rising to about 49.8. Lower sections near 48, 46.8 and 42.                | Four broad plates with a shallow hipped crown and chimney silhouettes. |
| 466471  | A lower section around 40–41 and a higher section near 43.5 with a small area reaching about 47. | Two plates with simplified sloped caps.                                |

The photographs support the principal elevation. Side-window repetition, molding sizes, flag drape, lamp placement, shrub spacing and porch proportions are estimates. A clear current photograph of the carriage house could not be verified. Its warm brick finish, pale trim, openings and shape above the eaves are artistic estimates. This study addresses exterior appearance only.

[Local geometry checks](../tests/lavaca-row.test.ts) compare plate areas with the original outlines and sample roof silhouettes and window probe encoding at both distances. The main building uses 3,990 triangles close and 894 at distance. The carriage house uses 628 and 130 respectively.
