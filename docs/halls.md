# West Mall, Welch and the campus walks

The ten City of Austin building records below surround the [Main Building](university.md). The pipeline uses the City's 2023 exterior rings and the original inner ring at Welch, with roof divisions guided by the December 2026 [north map extract](../pipeline/sources.json). The [generator](../pipeline/halls.py) and [derived geometry](../src/data/halls.json) retain source IDs and versions. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL 1.0.

## Elevations

The register column gives the older whole-lot height in metres. The last column gives the visible peaks in metres above the ground at the center of the bounds, except at Battle Hall. The two columns can disagree substantially. The historical survey below checks the shape of each roof against the older airborne observations. Floor counts, current materials and later changes still need independent confirmation. None of these ten changes adds a playable indoor level.

| City ID | Building | OSM ways | Register | Visible heights and surfaces |
|---|---|---|---:|---|
| 464845 | Biological Laboratories | 38607779 | 25.83 | 23, five window rows and hipped tile |
| 466687 | Painter Hall | 1549503205–10 | 28.42 | 16, 21 and 22, metal observatory dome at 26 |
| 487501 | West Mall Office, stacks and Battle Hall | 38607780, 1549503204, 1549503203 | 22.38 | 21.25 and 18, then 17.5 above the library entrance datum |
| 504223 | Octagonal annex | 1549749283 | 11.49 | 8.75, two glazed levels. Name unconfirmed |
| 507353 | Welch Hall | 1549749270, 1549749272–74, 1549749276 | 36.21 | 6, 16, 19, 25 and 26. Largest discrepancy |
| 527965 | Hogg Memorial Auditorium | 1549749286, 1549749288–90, 1549749293 | 20.75 | 12.75 to 14 and 18, high stage and sloping side roofs |
| 528705 | Will C. Hogg Building | 38607983 | 24.45 | 22, ochre walls under a 5 m hip |
| 587403 | Garrison Hall | 42561353 | 23.31 | 21, two hipped sections, arched upper bays |
| 699570 | Flawn Academic Center | 1549749278–82 | 24.18 | 18.5, narrow vertical framing and enclosures at 21.5 and 22.5 |
| 734466 | Dorothy Gebauer Building | 38607992 | 24.42 | 21, four rows of rectangular windows |

Battle Hall stands about 3.17 m uphill from the center of the combined record. The model ties its lower doors to that higher ground. The [UT Libraries architectural history](https://exhibits.lib.utexas.edu/spotlight/our-landmark-library-battle-hall-at-100/feature/a-vision-for-the-library), [Texas Historical Commission review, pages 86–90](https://thc.texas.gov/sites/default/files/2025-07/THC_Quarterly_AAB_July2025.pdf#page=86) and [2026 reopening](https://soa.utexas.edu/news/battle-hall-reopens-public) informed the seven arched reading-room windows, railings, paired lower windows, medallions and exposed roof brackets. Stone patterns and woodwork remain approximations.

Other visual references include UT's [Painter observatory](https://outreach.as.utexas.edu/public/painter.html), [auditorium renovation](https://news.utexas.edu/2023/10/18/historic-hogg-memorial-auditorium-reopens-after-major-renovation/), [Flawn](https://utdirect.utexas.edu/apps/campus/buildings/information/nlogon/maps/utm/fac/), [Garrison centennial](https://news.utexas.edu/2026/09/17/video-garrison-halls-centennial/) and [Welch](https://utdirect.utexas.edu/apps/campus/buildings/information/nlogon/maps/UTM/WEL/). The game uses original geometry and materials. The render includes no imagery from those sources. Colors, window rhythms, access points and mechanical equipment are interpretations.

## Survey comparison

The [USGS 2017 point cloud](https://www.sciencebase.gov/catalog/item/5dcbcdc2e4b06957975eccdb) predates the OSM and City surveys. Tile 3097433a3 contains 20,154,601 returns. The [eleven comparisons](campus-survey.csv) use 94,389 paired roof cells and 18,791 adjacent ground cells across these lots and the Main Building. The class 6 building mask reduces canopy contamination. For example, Garrison's earlier 90th percentile gap falls from 15.84 m to 3.87 m when the comparison excludes nonbuilding returns.

| City lot | Median absolute roof gap before → after | 90th percentile before → after |
|---|---:|---:|
| Battle Hall, stacks and West Mall Office | 1.57 → 0.64 m | 2.86 → 1.45 m |
| Octagonal annex | 2.35 → 0.10 m | 2.37 → 0.13 m |
| Hogg Memorial Auditorium | 1.33 → 0.15 m | 1.98 → 1.68 m |
| Garrison | 2.07 → 0.98 m | 3.87 → 2.08 m |
| Flawn | 2.51 → 0.04 m | 2.56 → 2.35 m |

[Corrections in metres](../src/data/campusRoofOffsets.json) are keyed by OSM way. The adjustments use quarter-metre increments guided by typical signed differences and the overall ridge heights. Garrison's two roofs share a common ridge height. Flawn has independent corrections for its deck and four rooftop enclosures. The revised library retains the eastern threshold and seven arches. The [UT restoration account](https://news.utexas.edu/2026/11/04/battle-hall-reborn/) describes the restored tile roof. At the library alone the median gap fell from 2.63 to 0.54 m. The [Welch renovation record](https://www.utsystem.edu/sites/default/files/documents/2017/cip-updates/full-fy-2020-2025-cipmay-2020.pdf#page=25) cautions against treating its older surfaces as current. Its modeled levels remain unchanged.

The comparison uses the same source as the adjustments. It measures agreement with that flight. A current survey would be needed to confirm the 2026 elevations. The 2017 data leave gaps, especially around Garrison. The 0.5 m sample spacing describes the grid. It does not give the positional uncertainty of the combined datasets. The overall roof scores exclude temporary scaffolding and the interior courtyards. The 2017 ground near Welch spans 6.39 m from the 10th to 90th percentile. The median absolute difference from the game terrain there is 26 cm. The octagonal annex has the largest median ground gap of these lots at 56 cm.

## Walking through Welch

The previously solid block enclosed a 1,379.1 m² court. Walk north on [147365564](https://www.openstreetmap.org/way/147365564), turn under the cross wing on [865876282](https://www.openstreetmap.org/way/865876282), then follow 573368337 to the flight on 147365547. Ways 147365576 and 147365578 continue into the court. The covered turn follows the mapped line. Its clearance is estimated. A side path ends only 46 cm from the west wall. The standard player radius is 35 cm.

Welch relation 227077 lacks two member geometries in the extract. The 19 m return borrows the adjacent wing height. The 6 m porch uses a 3 m roof rise in place of the 5 m tag to preserve wall clearance. The five visible steps share a roughly 37 cm fall. Player movement follows the continuous underlying ground. Both terrain detail levels retain the 10 m samples across the campus hillside.

Eight Welch paths cover 146 m. A further 156 sections follow 148 mapped ways over 3.58 km. Merged paving retains 21 lawn openings and clips at the building walls. The West Mall uses [1562669937](https://www.openstreetmap.org/way/1562669937). The 123 added tree positions come from mapped nodes. The generator omits conflicts with walls, walks, roads and existing plantings. Tree height, species and branch structure remain inferred.

## Checks and limits

[Campus tests](../tests/halls.test.ts) exercise both mesh versions, roof coverage, six door thresholds, the observatory peak, visibility under and through the bridge, the open court, tree positions, both terrain levels and a round trip using movement commands. The path test samples 37,924 centerline points at intervals of at most 10 cm. Full path width narrows at several walls. The local comparison gallery pairs 16 game cameras before and after these changes. It measures a change in the game. Reference matching of the individual elevations remains open.
