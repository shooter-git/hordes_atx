# Rainey Street towers

December 2026. Eighteen City records between César Chávez and the lake are drawn by `src/raineyTowers.ts` from the plates in `src/raineyTowersPlan.ts`. Coordinates use the street-aligned frame of `src/avenuePlan.ts`, and levels are metres above the lake datum. Horizontal positions come from the City of Austin 2023 building register and © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). Roofs of buildings that stood in 2017 are medians from the [USGS Central Texas lidar flight](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/). Photographs were used to look at, never traced, copied or sampled for texture. No Google imagery was used.

| Record | Building | Register m | Drawn m | Height source |
| --- | --- | ---: | ---: | --- |
| 654779 | The Quincy | 111.76 | 113.00 | register, rounded up for the parapet, estimate |
| osm-1124723253 | The Modern | 200.56 | 200.56 | already in the register |
| 702890 | Paseo, beside a surviving shed | 6.34 | 172.80 | [OpenStreetMap](https://www.openstreetmap.org/way/1125246153) height tag |
| 596939 | Vesper | 138.25 | 138.68 | [CTBUH](https://www.skyscrapercenter.com/building/vesper/41310) |
| 554750 | Homewood hotel | 56.71 | 56.71 | register |
| 468166 | Fairfield hotel | 59.64 | 58.50 | lidar |
| 573890 | Cambria hotel | 55.22 | 53.30 | lidar |
| 465553 | 70 Rainey | 128.00 | 128.00 | register, stepped crown inferred |
| 531641 | 700 River | 52.81 | 152.40 | [CTBUH](https://www.skyscrapercenter.com/building/700-river/45158) |
| 490581 | SkyHouse | 81.54 | 81.54 | lidar |
| 485242 | Parking deck | 30.38 | 30.38 | lidar |
| 735118 | Windsor on the Lake | 104.13 | 104.13 | lidar |
| 733708 | Milago | 46.45 | 46.45 | lidar |
| 652429 | Natiivo | 103.74 | 109.10 | [OpenStreetMap](https://www.openstreetmap.org/way/971496029) height tag |
| 716378 | 44 East Avenue | 66.78 | 174.65 | [CTBUH](https://www.skyscrapercenter.com/building/44-east-avenue/41027) |
| 611277 | Hotel and The Shore | 78.65 | 78.65 | lidar |
| 548152 | Camden Rainey Street | 30.67 | 27.00 | lidar |
| 504311 | Shops and garage | 25.80 | 25.80 | lidar |

Three records described the building that stood before its tower. The register's index and footprint stay as they were, so spawn order and saves are unchanged. Only the height and solid volumes are new.

Facade rhythm and colours follow the builders' and architects' project pages for The Modern, Paseo, 700 River and Vesper, and these Commons photographs: The Rainey Street District skyline in Austin, Texas; High-rise buildings of the Rainey Street District; Austin TX skyline 2026; Skyline of Austin, Texas.

Balcony spacing, garage screens, shop divisions and rooftop plant are inferred. Rear elevations are plainer than the real ones because few published views show them.

Two towers have lobbies with roof landings, 465553 and 735118. A save made on either old roof returns to the landing on the new one, with its jump height kept (`streetRevision` 4).
