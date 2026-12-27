# Fronts drawn by hand

Most buildings in the game get their walls from a set of patterns: brick with windows, glass, shops. A few places that everyone in Austin knows had such a pattern too, and looked nothing like themselves. Eleven of them now have walls of their own, and five offices have a pattern fitted to photographs.

- **Topfer Theatre** (219152): the blue ribbed tower with its concrete panel and thin roof edge, instead of a brick block.
- **Old Land Office** (484171): pale walls with stone lines, round-headed windows in pairs, stepped gables and four corner turrets.
- **Susanna Dickinson Museum** (549104) and **O. Henry Museum** (568924): a white stone house with a green porch, and a wooden cottage with shutters.
- **Fire Station 1** (571581): buff brick with the engine doors, the stair tower and the lettering on both streets.
- **The Tavern** (355062): half-timbered gables over brick piers, with a green roof.
- **Saint Elias Church** (487353): limestone, a domed tower and a pointed door at the top of a stair.
- **Buford Tower** (525163): brick on a pale foot, five arched windows a side and a tile roof.
- **State Library and Archives** (502006): the tall piers, three brass doors and planters.
- **First Baptist Church** (486246 and its belfry 463029): folded metal roofs, and two brick shafts that carry the bell.
- **Sam Houston Building** (505989): a slab with eight rows of small windows, black fins at the door and its name on the wall.
- **Fitted patterns:** the Loren (432169), the Price Daniel, Reagan and Association of Counties buildings (486339, 732950, 714806), and the annex beside the Old Land Office (683563).

Five doors stand at the top of steps that can be climbed: the Old Land Office, both museums, Saint Elias and the State Library.

## Files

- `src/cityFronts.ts`: the models. `src/handFronts.ts`: the parts they share, such as arches, gables and timbers.
- `src/frontSteps.ts`: the steps and the walls beside them, as they are walked on, and the piece of path at the Dickinson porch.
- `src/stationLetters.ts`: the letters of Fire Station 1.
- `src/nowLooks.ts`: the fitted patterns. `src/data/buildingsNow.json`: corrected outlines of the Tavern and both museums.

## Where it comes from

Shapes come from the City of Austin's public-domain aerial of January 2025, heights from the USGS laser flight of January 2017. The walls follow these photographs. None is in the repository.

| Place | Photographs, newest first |
|---|---|
| Topfer Theatre | [16 December 2026, aHS](https://www.mapillary.com/app/?pKey=1858228038798670), [3 April 2025, pmc_](https://www.mapillary.com/app/?pKey=1713550266226786), [1 November 2017, mly_aus04](https://www.mapillary.com/app/?pKey=384947642696596) |
| Dickinson Museum | [12 December 2025, ajay_suresh](https://commons.wikimedia.org/wiki/File:Joseph_And_Susanna_Dickinson_Hannig_Museum_(54987518205).jpg) |
| O. Henry Museum | 19 November 2015, two photographs on Wikimedia Commons (DSC09197 and DSC09301, CC0), for the shape of the porch |
| Fire Station 1 | [12 December 2025, ajay_suresh](https://commons.wikimedia.org/wiki/File:Austin_Central_Fire_Station_1_-_Austin_Fire_Museum_(54987238446).jpg) for Fifth Street, [9 October 2017, mly_aus04](https://www.mapillary.com/app/?pKey=1400671656963312) for Trinity Street |
| Sam Houston Building | [12 December 2025, ajay_suresh](https://commons.wikimedia.org/wiki/File:Sam_Houston_State_Office_Building_-_Austin,_TX_(54987239746).jpg), [10 October 2017, mly_aus04](https://www.mapillary.com/app/?pKey=188733816426473) |
| The Loren | [3 April 2025, pmc_](https://www.mapillary.com/app/?pKey=534627839682579) |
| Buford Tower | [22 July 2023, jacklehoullier](https://www.mapillary.com/app/?pKey=963800798178997), [August 2019, Michael Barera](https://commons.wikimedia.org/wiki/File:Austin_August_2019_29_(Buford_Tower).jpg) |
| Reagan Building | [29 April 2023, Larry D. Moore](https://commons.wikimedia.org/wiki/File:State_of_Texas_Buildings_Austin_Texas_2023.jpg), [10 October 2017, mly_aus04](https://www.mapillary.com/app/?pKey=804732530452807) |
| First Baptist Church | [13 December 2019, karatema](https://www.mapillary.com/app/?pKey=1448364828838095), [9 October 2017, mly_aus04](https://www.mapillary.com/app/?pKey=317429789765391) |
| Saint Elias Church | [13 December 2019, oscartx512](https://www.mapillary.com/app/?pKey=216427806953313), [10 October 2017, mly_aus04](https://www.mapillary.com/app/?pKey=4226450904040506) |
| The Tavern | [11 December 2019, storckmanc](https://www.mapillary.com/app/?pKey=915450505965074), [1 November 2017, mly_aus04](https://www.mapillary.com/app/?pKey=490519635333330) |
| Price Daniel Building | [11 December 2019, storckmanc](https://www.mapillary.com/app/?pKey=487826132361038) |
| Association of Counties | [11 December 2019, storckmanc](https://www.mapillary.com/app/?pKey=295667708783441) |
| Old Land Office and annex | [10 October 2017, mly_aus04](https://www.mapillary.com/app/?pKey=156150049797156) |
| State Library | [10 October 2017](https://www.mapillary.com/app/?pKey=531503048016425) and [9 October 2017](https://www.mapillary.com/app/?pKey=141886121237650), mly_aus04 |

Photographs on Mapillary are CC BY-SA 4.0. On Wikimedia Commons, those by ajay_suresh and Larry D. Moore are CC BY 4.0, and the one by Michael Barera is CC BY-SA 4.0.

[City permits](https://data.austintexas.gov/resource/3syk-w9eu.json), read in December 2026, show no demolition at any of these places.

## How it fits the rest

- **What is drawn holds.** Feet rest on the drawn steps. The walls and planters beside them are solid, and the infected can follow to the door.
- **Older saves** load. Anyone who stood where a step or a corrected roof is today is set down on it, once.
- **Cost:** the twelve models have about 32,000 triangles together close by and 6,600 from afar, where bars, courses and lettering are left out.
- **No picture and no lamp** was added. Emblems on the State Library are plain discs, and all lettering is our own.
- **Fire Station 1's letters** are drawn stroke by stroke after the photograph of December 2025, which was straightened to measure their breadth, height and place: heavy uprights, small spurs, a raised small "o" in "Nº" and a round 6.

`tests/fronts.test.ts` and `tests/clean-roofs.test.ts` check this.

## Not exact

- **Last seen before 2020:** First Baptist, Saint Elias, the Tavern, the Price Daniel Building, the Association of Counties, the Old Land Office with its annex, and the State Library. No newer open photograph shows their walls clearly. They may have changed in ways that need no permit.
- **O. Henry Museum:** last seen clearly in 2015. Its boards were repaired and painted in 2020 to 2022. The colour is an estimate, and so are the shutters.
- **Fire Station 1:** the lettering on Trinity Street is from 2017, in a photograph too coarse to show its shapes, so it has those of Fifth Street. The sign there says "HOOK & LADDER", the game "HOOK AND LADDER". The windows on the two back sides are guessed.
- **Dickinson Museum:** the City's outline of the path stops 0.75 m short of one side of the steps. The game brings it to their full width, as in the photograph. The porch has the three risers of the photograph, and their height is an estimate.
- **Backs and sides** that no photograph shows continue the front: the south side of the Sam Houston Building, the yards behind both museums and the rear of the Tavern.
- **Topfer Theatre:** the row of posters is plain coloured panels.
- **First Baptist** has had a permit for a new roof since October 2026, so its colour may change.
- Street trees stand where the City's survey has them. In front of the Dickinson Museum the game has one more than the photograph shows.
- None of these buildings has rooms to enter.

## Still open

- The Paggi House (322488) was altered in 2023 and 2024, and no open photograph shows it since. It keeps its old walls.
- The block with Whole Foods Market and Target at Fifth and the freeway (505597) comes with the real shop names.
