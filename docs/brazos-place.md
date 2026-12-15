# Eighth and Brazos

[City of Austin 2023 building outline](https://maps.austintexas.gov/gis/rest/Shared/PlanimetricsSurvey_1/MapServer/0) 508060 joins several buildings or wings. The [City’s historic resources survey](https://services.austintexas.gov/edims/document.cfm?id=269319#page=112) identifies the former Commodore Perry Hotel at 800 Brazos. [TOWERS reported in February 2021](https://austin.towers.net/at-brazos-place-downtown-austin-condos-preserve-a-hotel-of-distinction/) on the hotel’s conversion into offices and later Brazos Place condominiums. A conflicting three-level station label in the source map is unsupported here.

## Visible elevations

[WhisperToMe’s photograph of 800 Brazos](https://commons.wikimedia.org/wiki/File:MexicoConsulateAustin.JPG), released into the public domain and uploaded in October 2008, shows the view from Ninth. The diagonal wing has reflective amber glass in a dark frame over pale supports and shallow arches. Its side walls are nearly solid. The taller structure beyond it has cool blue-gray panels, thin light-colored stripes and pale vertical ribs. Projecting metal balconies repeat above horizontal glazing and a series of small arched openings along Brazos. A broad tree canopy and low planter appear in the corner view. Street planting is outside this mesh.

The model uses original shapes, colors and shader data. The photograph served as visual reference only. No tenant names, flags, signs or logos appear in the mesh.

## Survey

The [USGS 2017 flight for 3097433c1](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/laz/USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097433c1_LAS_2019.laz) in the [source catalog](../pipeline/sources.json) gives the following estimated extents and levels. Coordinates use the Congress grid, with u east, v south and y above lake level, all in metres. The game uses seven ground plates and eight smaller raised volumes. Together the ground plates preserve the full City perimeter, including the open northwest notch.

| Area            | Approximate position | Typical y and modeling choice                                                     |
| --------------- | -------------------- | --------------------------------------------------------------------------------- |
| Bronze wing     | u 70–87, v 469–496   | 38.6 over most of the angled footprint.                                           |
| Northern arm    | u 70–88, v 496–519   | 56.5 with partial roof volumes at about 59.1.                                     |
| Southeast tower | u 62–90, v 519–555   | 59.6, rising to 62.9 farther in. Smaller crowns reach about 65.6 and 67.3.        |
| Rear deck       | u 38–69, v 498–521   | A gradual rise from 40.6 to 42.0 is represented by three narrow height intervals. |
| Low Eighth wing | u 38–61, v 521–555   | About 34.8 with a low 36.2 return and a small raised volume near 42.9.            |

## Limits and checks

The photograph predates the scan. Later paint, individual balcony widths, exact bay counts and the present glazing tint remain unverified. The Eighth Street and alley-facing façades are interpretations that continue visible materials over the surveyed massing. The survey establishes differing heights and provides no evidence of legal parcel boundaries or new access.

[Geometry tests](../tests/brazos-place.test.ts) check the City area, raised volumes, setbacks, balcony depth, roof elevations and glass data at both distances. The close version adds 3,881 triangles and the distant version adds 1,631 to the existing opaque batch.
