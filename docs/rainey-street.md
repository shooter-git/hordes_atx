# Rainey Street's bungalow bars

December 2026. Forty records become the bars of the historic district, their sheds, a food trailer court and one restaurant terrace. Plans are in `src/raineyRowPlan.ts` and drawing in `src/raineyRow.ts`. The [street profile](rainey.md) is a separate study. Horizontal positions come from the City of Austin 2023 building register and © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)). Roofs of buildings that stood in 2017 are medians from the [USGS Central Texas lidar flight](https://rockyweb.usgs.gov/vdelivery/Datasets/Staged/Elevation/LPC/Projects/USGS_LPC_TX_Central_B1_2017_LAS_2019/). Photographs were used to look at, never traced, copied or sampled for texture. No Google imagery was used.

- **Houses.** Each footprint is squared to the street. Floors sit on the surveyed ground. Eaves, roof pitch, porch depth and window positions are inferred from Commons photographs: Bungalow bar, Rainey Street 2013; Rainey House, Austin, Texas 2022; Austin Rainey Street Historic District Construction; Rainey Street Historic District.
- **676016** is the large beer hall with an open timber bay, brick yard and picket fence, after the photograph Bangers Sausage House, Austin, Texas 2026.
- **Trailers** stand on six small records in the lot between the bars. Their trades are invented.
- **Signs** say what a place sells, such as COLD BEER or TACOS. No business name or logo is copied.
- **Yards.** Gravel and brick follow the ground, and three timber decks are flat. Tables, porch posts and service poles block movement.
- **Trees.** Survey points inside a drawn house or shed are left out. Trees in the yards stay.

Paint colours, furniture and the number of tables are artistic choices. Businesses on this street change often, so a given house may look different today.

## Cost

Siding, shingles, porch boards and metal ribs are drawn by the city shader on one quad per wall, which also filters them with distance. Bulbs are two crossed diamonds. Balconies above 55 m drop rail caps and slab ends thinner than a pixel. Together the bars and towers went from about 190,000 close triangles to 121,000. The same views before and after look alike.

Frame times at 1920 by 1080 on one desktop graphics card, one run, median of 120 frames in milliseconds. "Before" is the generic street, "first" the new street and "now" the trimmed one. Differences of a millisecond are within the noise of a single run.

| View | High before | High first | High now | Low before | Low first | Low now |
| --- | --- | --- | --- | --- | --- | --- |
| North end | 5.5 | 7.2 | 7.4 | 2.5 | 2.8 | 2.6 |
| Middle | 7.4 | 7.4 | 8.7 | 2.2 | 2.3 | 2.3 |
| South end | 12.5 | 12.8 | 12.9 | 3.1 | 3.3 | 3.4 |
| Bungalows | 6.7 | 7.3 | 7.1 | 2.5 | 2.5 | 2.6 |
| Middle at night | 9.2 | 13.0 | 12.1 | 5.3 | 3.9 | 3.8 |
