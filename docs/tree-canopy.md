# Trees where Austin has them

The tree lists that the game was planted from stop at the streets and the parks. Creek woods, the railway, the back yards of West Campus and the whole country beyond the map's edge had none: inside the edge of play about 59 of 161 hectares of real canopy were missing, and outside it some 750 hectares were bare lawn. Other listed trees have been cut down since they were listed.

`bench/crowns.mjs` writes down every tree that the game draws. `pipeline/woods.py` holds them against three surveys:

| Source | Date | Used for |
|---|---|---|
| USGS lidar, public domain | January 2017 | the height of each crown |
| [City of Austin tree canopy](https://www.arcgis.com/home/item.html?id=c1ddb89287b447a18fde94e350a7f458), published by the City | June and September 2022 | whether leaves were mapped there |
| USDA NAIP aerial with its infrared band, public domain | 21 and 22 August 2024 | whether it is still green |

A crown counts when it was tall in 2017 or mapped in 2022, **and** was still green in August 2024. What has grown since 2017 has no surveyed height and gets one from its width. A listed tree counts as gone when nothing was mapped there in 2022, nothing was green there in 2024, and the spot is not in the shade of a tower, where the infrared says little.

| | Trees | In the game |
|---|---|---|
| Found inside the edge of play | 3,559 | 3,096. The rest had no room beside a wall, lane, door, sign or another trunk |
| Found outside it | 15,789 | All, as light crowns. The farther out, the more trees one crown stands for |
| Gone | 1,006 | Left out |

Neither the pictures nor the outlines are in the repository or the build. The list takes 93 KB of the download.

## How they are drawn

Trees inside the edge are full trees like the others, with trunks that stop people and cars. Past the range of fine detail they are drawn as light trees of 12 triangles, and so is the country outside, where nobody can walk. All light trees of a 960 m square go into one draw, out to 1,500 m on Medium and 3,400 m on Ultra, and a second one draws their trunks within 600 m. Low draws the crowns alone, of the squares within 300 m (`src/farTrees.ts`).

## Checked against the 2025 aerial

The City's aerial of early 2025 took no part in the sorting, so it can judge the result. Forty places of each kind were picked at random and looked at one by one. Of the trees found, 35 could be judged and 32 showed a tree. Of the trees gone, 33 could be judged and none showed one; one spot has two shrubs. The others lay in the shadow of a tower.

## Not exact

- A crown's top is not its trunk. Positions are good to about two metres, and a trunk that fell on a walk or a building was moved up to 3 m to free ground.
- One large oak can come out as two trees, and a thicket as a few.
- The species are not known. The game's leaf colours vary by position only.
