# The moonlight towers

Austin put up 31 tall lamp towers in 1895 and is the only city that still has some. Zilker Park's, which carries the holiday tree, was in the game already. Four more now stand on their corners downtown:

| Tower | Game x, z | Newest open sight of it |
|---|---|---|
| West Ninth and Guadalupe, south-east corner | -496, 330.8 | January 2025, City aerial |
| West Twelfth and Rio Grande, north-west corner | -713.3, -136.2 | January 2025, City aerial |
| West Fifteenth and San Antonio, south-west corner | -405.4, -379 | January 2025, City aerial |
| East Eleventh and Trinity, south-east corner | 237.4, 341.7 | [15 December 2026, aHS](https://www.mapillary.com/app/?pKey=4558256354413504), lit |

`src/moonTowers.ts` has the places and draws all five from one pattern: a three-sided lattice that stands on a point, held by wires, with six lamps in a ring 45.4 m up.

## Where it comes from

- **Places:** OpenStreetMap (ODbL), corrected on the City of Austin's January 2025 aerial, where each lamp ring and its shadow can be seen. The map had the Ninth Street tower 20 m away, across the junction. Returns of the 2017 USGS laser flight show each shaft within about two metres.
- **Size and make:** the [nomination to the National Register](https://atlas.thc.texas.gov/NR/pdfs/76002071/76002071.pdf).
- **Shape:** photographs of December 2019 on Mapillary, CC BY-SA 4.0: [Ninth and Guadalupe](https://www.mapillary.com/app/?pKey=461509978279737) by jiajordann and [Twelfth and Rio Grande](https://www.mapillary.com/app/?pKey=798222400805143) by storckmanc.
- **Light:** the photograph of December 2026 shows a tight cluster of cool white lamps far above the orange street lamps.

## In the game

- The footing and the posts that hold the wires are solid. Wires are not.
- **No real light was added.** The lamps glow, and from afar they are drawn larger, as glare makes them look.
- Close by a tower has about 1,600 triangles, and from afar about 620. Nothing was added to the download but the code.
- Older saves load. Anyone who stood where a footing is now can walk off it.

`tests/moon-towers.test.ts` checks that every footing and wire post stands clear of streets and walls.

## Not exact

- **Wire posts:** the aerial does not show where the wires come down. They stand where the pavement is free, 27 to 33 m out.
- The Twelfth Street tower stands about 2 m further from the street than measured, because the game's kerb runs there.
- How often the lattice is braced, and the grey of the paint, are estimates.
- Three more towers stand just outside the streets one can reach: Twelfth and Blanco, Eleventh and Lydia, and Monroe and South First. They are not drawn.
