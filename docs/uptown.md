# Uptown: 15th Street to Dean Keeton

This covers the state blocks and Texas Mall, the museums at Martin Luther King Jr. Boulevard, the University of Texas campus, the Drag, West Campus, Judges Hill and the medical district: 1,097 City outlines. The Civil and Family Courts block at 17th and Guadalupe is a separate study.

## How it is made

1. `pipeline/uptown.py` lays each City outline over the class 6 returns of the 2017 USGS flight. It removes the offset between the two by the best overlap within 3.5 m, then writes either nested flat levels or pitched wings with eave, ridge and gable ends. Heights are metres above the game lake (NAVD88 minus 130.42). 969 outlines have a usable roof. The other 128 were built or replaced since, or do not separate from trees, and keep the City height.
2. `src/uptownPlan.ts` turns the rows into solids for collision, sight lines and roof landings. Twenty-three buildings have a public stair; each lands on the surveyed roof, on a small flat terrace where the roof is pitched. Older saves move to the new roof on loading (street revision 4).
3. `src/uptownLooks.ts` gives every building a kind and a facade: campus hall, laboratory, office, tower, walk-up, house, garage, shop or church. `src/uptownKit.ts` draws them, with real reveals below 15 m and a light version for the distance.
4. Landmarks have their own models: `uptownMall.ts`, `uptownArena.ts` and `uptownDrag.ts`, with shared plan geometry in `uptownSites.ts`.
5. `pipeline/uptown.py` also finds crowns in the class 5 returns where the City tree inventory has none: 4,847 trees, mostly campus live oaks. Trees within the areas rebuilt since the flight are left out. `src/uptownTrees.ts` keeps a light version of the canopy in the distance.
6. `pipeline/uptown_walks.py` adds the footways of OpenStreetMap that the City sidewalk layer omits. `pipeline/trim-campus-walks.mjs` then takes out what the City's paving draws already, which leaves 756 stretches, 19 km. Speedway from 21st Street to Dean Keeton is a brick walking street, not a road.

Fifteen of the game's walkable garages stand under these roofs. Their deck counts came from the City heights, and eight rose up to 14 m above the surveyed roof. Those eight now have fewer decks: 463006 (2), 465421 (5), 503847 (5), 505680 (4), 525515 (3), 549828 (5), 550724 (6) and 626512 (4). The number of sentries is unchanged. Anyone saved on a removed deck comes down by whole storeys.

## Measured, seen and inferred

|Place|Measured|From photographs|Inferred|
|---|---|---|---|
|Stephen F. Austin 502010|roof 82.06, plant to 88.4|fins, blank corners and top band|11 storeys share the height equally|
|William B. Travis 567901|roof 81.26, plant 85.7|ribbon and grid faces, dark base|which face carries which on the far side|
|Barbara Jordan 463088|outline only|two offset slabs, stepped fins, piers|64 m and 58 m from storey count; register says 81.3|
|George H.W. Bush 570925|outline only|glass office of similar kind|the split between tower and lower wing|
|Blanton 592266 and 568540|eaves 44.4, ridges 52|arcades, stone panels, deep timber eaves, yellow windows, twelve petals|wall 2.8 m inside the roof line, arcade 3.4 m deep, petal places|
|"Austin" 570651|outline, register height 8.78|double vault, nine squares, ring of squares, sunburst|vault springing, glass colours in each position|
|[Stadium](stadium.md) 655373|terraces 32 to 49.6, decks 62 to 81, lights to 98|open to walk in: ribs, brick piers, round towers, halls, light bank|halls and undersides|
|[South end](stadium.md) 504014|outline only|bowl of 2021, board, brick and stone|heights, corner structures|
|Moody Center 726134|outline only|tilted oval roof, timber soffit, dark fins, glass hall|roof heights 62.5 to 52.5 and the 9 m overhang|
|[LBJ Library](lbj.md) 590259|roof 77.03|swelling travertine walls set back under one overhanging storey|inner walls and overhang, to half a metre|
|University Baptist Church 699548|nave and wing ridges at 61.3|none found|stone, arched windows|
|Guadalupe shops|roof tiers|two-storey brick and stone fronts, a gabled bookstore|front widths, colours and order of trades|

The words over the shops name real kinds of business found on those blocks. No business name, logo or product appears. The wall painting at 21st Street is our own design and does not reproduce any mural. Boarded fronts are fiction.

## Sources

- City of Austin planimetric outlines, paving and tree inventory, as used elsewhere in the game.
- USGS LPC TX Central B1 2017, the tiles pinned in `pipeline/sources.json`.
- © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright): footways, Speedway, building names and kinds of shop.
- Photographs on Wikimedia Commons, for looking only. None is copied, traced or included:
  - the [2023 museum grounds](https://commons.wikimedia.org/wiki/File:Exterior_grounds_and_plaza_by_Sn%C3%B8hetta_at_the_Blanton_Museum_of_Art_in_Austin--photo_by_Steven_Saylor.jpg) and [petals](https://commons.wikimedia.org/wiki/File:Sn%C3%B8hetta_petals_and_picture_window--Blanton--Austin--photo_by_Steven_Saylor.jpg)
  - [Moody Center, December 2025](https://commons.wikimedia.org/wiki/File:Moody_Center_-_UT_Austin_%2854984998424%29.jpg)
  - [the stadium's round towers, December 2025](https://commons.wikimedia.org/wiki/File:Darrell_K_Royal%E2%80%93Texas_Memorial_Stadium_-_Texas_Longhorns_%2854983869867%29.jpg), [west deck](https://commons.wikimedia.org/wiki/File:Darrell_k_royal_stadium_west_deck.jpg) and [bowl](https://commons.wikimedia.org/wiki/File:Darrell_K_Royal-Texas_Memorial_Stadium_in_2010.jpg)
  - [Jester Center, 2019](https://commons.wikimedia.org/wiki/File:University_of_Texas_at_Austin_August_2019_27_%28Beauford_H._Jester_Center%29.jpg), [Texas Union, 2012](https://commons.wikimedia.org/wiki/File:Texas_Union.JPG) and the [library, 2023](https://commons.wikimedia.org/wiki/File:Lyndon_Baines_Johnson_Library_and_Museum_-_6.jpg)

No Google imagery or map data was used or consulted.

## Open

- West Campus towers opened since 2017 have the right outline and roughly the right height, but their fronts are typical rather than individual.
- The Texas Union, Gregory Gymnasium, Jester Center, Ransom Center, University Baptist Church and the medical school have surveyed roofs and fitting materials without their particular entrances.
- Street-level photographs of the Drag from after 2023 are still wanted for the order and widths of the fronts.
