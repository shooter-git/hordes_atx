# The Capitol's monuments

The State Preservation Board lists [twenty-two monuments](https://tspb.texas.gov/prop/tcg/tcg-monuments/index.html) on the Capitol grounds. The game had four of them as rough blocks. Now all twenty-two stand at their places, with three field guns, the two cast-iron fountains on the south lawn, and the bronzes of Sam Houston and Anson Jones in front of the State Library.

[Source of the plan](../src/monumentPlan.ts), [stonework](../src/monuments.ts), [bronze figures in the game](../src/bronzeFigures.ts), [how the figures are cast](../pipeline/monuments/figures.py).

## What each one is

Names, years and makers are from the Board's own pages, read 27 December 2026. "Followed" means the figure has the pose, dress and proportions of the real one, sculpted by us from photographs. "Our own" means it does not: those works are recent and belong to their artists, so simple figures of ours stand where theirs do.

| | Monument | Year, sculptor or designer | Figures |
| --- | --- | --- | --- |
| 1 | Volunteer Firemen | 1896, changed 1905, Frank Teich | Followed |
| 2 | Confederate Soldiers | 1903, Pompeo Coppini, base Frank Teich | Followed |
| 3 | Heroes of the Alamo | 1891, Carl Rohl-Smith, J. S. Clark | Followed |
| 4 | Terry's Texas Rangers | 1907, Pompeo Coppini | Followed |
| 5 | Texas Cowboy | 1925, Constance Whitney Warren | Followed |
| 6 | The Hiker, Spanish American War | 1951, Theo Alice Ruggles Kitson | Followed |
| 7 | 36th Infantry, Texas National Guard | 1959, unknown | None |
| 8 | Ten Commandments | 1961, unknown | None. The text is shown as lines |
| 9 | Tribute to Texas Children | 1998, Lawrence Ludtke | Our own |
| 10 | Texas Pioneer Woman | 1998, Linda Sioux Henley | Our own |
| 11 | World War II | 2007 | None |
| 12 | Statue of Liberty replica | 1951, Friedley-Voshardt | Followed, after Bartholdi's statue |
| 13 | Pearl Harbor | 1989, Scott Field | None |
| 14 | World War I | 1961, unknown | None |
| 15 | Korean War Veterans | 1999, Edward L. Hanley | Our own eagle |
| 16 | Disabled American Veterans | 1980, unknown | None |
| 17 | Texas Peace Officers | 1999 | None. No names are written |
| 18 | Hood's Texas Brigade | 1910, Pompeo Coppini | Followed |
| 19 | Tejano | 2012, Armando Hinojosa | Our own |
| 20 | Vietnam Veterans | 2014, Duke Sundt | Our own |
| 21 | Texas African American History | 2016, Ed Dwight | Our own |
| 22 | Price of Liberty | 2018, Sandra Van Zandt | Our own |

Texts are cut short: a title or a first line, and rows of short strokes for the rest. Seals are plain discs.

## Places

* Positions come from the 2017 USGS laser flight where a monument stands clear of trees, otherwise from OpenStreetMap (© OpenStreetMap contributors, ODbL), and were checked on the City of Austin's aerial of early 2025. On this square the aerial lies about 2 m north of the laser and the map, and was moved by that much.
* The Peace Officers' Memorial is at the west end of the Sam Houston Building.
* The facings were read from the buildings behind each monument in dated photographs. The Disabled Veterans' monument is **assumed** to face north, and it was moved about 2 m so that a mapped tree clears it.
* Heights of the older four fit the highest laser returns, as before: 9.55, 9.40, 10.38 and 8.53 m. The others are measured on photographs against people, doors and stone courses, so expect errors of about a tenth.
* The fountains are ovals of 5.4 by 3.7 m of water inside a white rim, a ring of planting, a white kerb and brick, all measured on the aerial. The field guns stand under trees, where the aerial cannot confirm them.
* On the Tejano monument the outline of the rock is traced from the aerial, but which figure stands where on it is **not certain**.
* Sam Houston and Anson Jones stand against the wall in the bays beside the State Library's three doors, level with them, as in the photographs of 2015. The map has them one to two metres further out.
* Not placed, because no source says where they are or what they look like: the drinking fountain of 1928, the howitzers by the south steps and the war memorial near the State Archives.

## Photographs

They were looked at and measured from. None is in this repository or the game, and nothing was cut from them. Newest first where they differ; anything seen only in the older ones may have changed.

| Taken | By | License | Shows |
| --- | --- | --- | --- |
| 24 May 2026 | [Oleg Yunakov](https://commons.wikimedia.org/wiki/File:2026-05-26_-_Texas_State_Capitol_-_04.jpg) | CC BY-SA 4.0 | South grounds |
| 12 December 2025 | [ajay_suresh](https://commons.wikimedia.org/wiki/File:Confederate_Dead_Monument_(Austin,_Texas)_(54987491579).jpg) | CC BY 4.0 | Confederate Soldiers |
| 26 January 2023 | CupWithSoda19 | CC BY-SA 4.0 | Volunteer Firemen |
| February 2021 | Jno.skinner | CC BY-SA 4.0 | Alamo, Tejano, field gun |
| 20 January 2020 | Jennifer Rangubphai | CC BY-SA 4.0 | African American History |
| 6 April 2019 | Tony Webster | CC BY 2.0 | Peace Officers |
| 30 August 2018 | [Another Believer](https://commons.wikimedia.org/wiki/Category:Texas_State_Capitol_grounds) | CC BY-SA 4.0 | Most of the grounds |
| 15 and 17 November 2015 | Daderot | CC0 or public domain | Eleven of the monuments, the guns, a fountain and the two bronzes at the State Library |
| 22 March 2013 | Lauren Gerson, LBJ Library | Public domain | Small model of the Vietnam monument |
| November 2006 | Daniel Mayer | CC BY-SA 3.0 | Hood's Brigade, 36th Infantry, The Hiker and others |

Also by Farragutful, Kenneth C. Zirkel and Larry D. Moore, all on Wikimedia Commons.

## Bronze

Twenty-seven figures are sculpted in code. A posed body from [MakeHuman](https://github.com/makehumancommunity/makehuman) (CC0, the same source as [the other players](survivors.md)) is dressed in its CC0 clothes, then hats, coats, skirts, rifles, saddles, horses and longhorns are added as shapes of our own. Everything is melted into one solid, as in a cast, and its folds are darkened by what light can reach them.

```
export HUMAN=.../makehuman/data ASSETS=.../assets     # see docs/survivors.md
python pipeline/monuments/figures.py <names> out                                  # needs pipeline/requirements.txt
node pipeline/monuments/pack.mjs out/raw                                          # public/models/monuments/figures.bin
```

The file is fetched once a run is drawn, with the vehicles, and is not part of what loads before the menu. Figures that stand together are one mesh, nine in all. Beyond 14 m on Low and 45 m on Ultra a group is drawn with about a fifth of its triangles, and beyond 170 to 400 m not at all. The metal uses the shader of the city's plain painted things, so nothing new is compiled.

## In play

Every monument stops people and vehicles. The Alamo monument stays open to walk under, the way round the Peace Officers' pool is clear, and bronze children are thin enough to pass between. Someone whose saved game left them where a monument now stands is moved beside it.
