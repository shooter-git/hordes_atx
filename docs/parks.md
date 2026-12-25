# Substation, Children's Garden and Kingsbury Commons

The electric substation beside the Seaholm plant was a paved slab with a dozen small houses on it. The Alliance Children's Garden and Kingsbury Commons were blank grass. They stand now as they do today.

| Place | What is there |
|---|---|
| Seaholm substation | The yard on gravel behind its wall of coloured pickets, eight transformers, eight steel bays with their busbars, breakers, portals, five poles with their lines, twelve metal sheds, three white and blue sculptures outside |
| Alliance Children's Garden | Limestone walls and seat steps, nine shade sails, the climbing towers, swings under pergolas, table tennis, a chess board, painted rings, the labyrinth, balance posts, the row of rust-red ants, lamps |
| Kingsbury Commons | The winding limestone wall, the mulch playground, the granite circle with its four long tables, the splash pad, the treehouse globe and its bridge, three buildings |

## Files

- `src/substationPlan.ts` holds the yard for both the simulation and the picture: wall, gates, equipment, posts and the way round. `src/substation.ts` draws it.
- `src/data/parks.json`, 10 KB, holds the parks, traced by eye. `src/parksPlan.ts` reads it for posts and for where nothing may grow. `src/parks.ts` draws it.
- `src/sports.ts` lays the surfaces and files everything by cell, as for the [sports grounds](sports.md).

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| [City of Austin aerial](https://data.austintexas.gov/stories/s/ranj-cccq) | early 2025 | Outlines, places and colours of nearly everything |
| © OpenStreetMap contributors, ODbL | December 2026 | The yard's outline, poles, playgrounds, paths |
| USGS lidar, public domain | January 2017 | Heights in the substation |
| Mapillary, CC BY-SA 4.0: [substation wall](https://www.mapillary.com/app/?pKey=611364913137453) by oscartx512 | 11 December 2019 | Height, rhythm and colours of the pickets |
| Mapillary, CC BY-SA 4.0, by pmc_: [one](https://www.mapillary.com/app/?pKey=1297258834676144), [two](https://www.mapillary.com/app/?pKey=1330808071540220), [three](https://www.mapillary.com/app/?pKey=3907524006245125) | 3 April 2025 | Sails, towers and walls of the Children's Garden |
| [NADAAA](https://www.nadaaa.com/?p=147), [Daily Texan](https://thedailytexan.com/2012/02/15/austin-energy-finances-wall-art-for-seaholm-power-plant) | 2012 | What the wall is made of |
| [Pease Park Conservancy](https://www.peasepark.org/kingsbury-commons), [urbanNext](https://urbannext.net/kingsbury-commons-at-pease-park/), [Metropolis](https://metropolismag.com/projects/austin-texas-pease-park/), [state registration](https://www.tdlr.texas.gov/TABS/Search/Print/TABS2019008264) | 2019 to 2022 | What Kingsbury Commons has, and the size of its treehouse |
| [City parks page](https://www.austintexas.gov/parks/alliance-childrens-garden), [Austin Parks Foundation](https://austinparks.org/?p=34005), [TOWERS](https://austin.towers.net/dig-into-plans-for-butler-parks-long-awaited-alliance-childrens-garden/) | 2021 to 2025 | What the Children's Garden has |

No photograph, aerial or logo is in the repository. The play equipment is our own, in the places and colours the aerial shows.

## How it fits the rest

- **The substation's wall is solid**, with three gates that stand open. The gates are ours: the real yard is locked. The infected know the way round through them.
- **The Children's Garden can be walked through.** Tall walls, towers, tables, masts and swings stop walkers and cars. Seat steps and low walls are stepped over. The sails are drawn only, so an aircraft can come down through them.
- **Kingsbury Commons is scenery.** It lies beyond the edge of the map and is seen from Lamar and from the air, so it has only its large shapes.
- **Older saves load.** Anyone who stood where a transformer, a wall or a tower is now can step out of it.

## Not exact

- Heights in the Children's Garden and at Kingsbury Commons are estimates: the last flight with heights is from 2017, before either was built.
- The treehouse stands where the aerial shows its round shadow. No source gives its place in so many words.
- The game's ground there is a plain slope between points 10 m apart, so the mounds of the garden are missing.
- The yard's equipment is right in kind, place and height, not in every insulator.
