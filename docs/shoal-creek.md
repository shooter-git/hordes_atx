# Streets over lower Shoal Creek

The county elevation raster has no bridge decks. West Second Street used to drop about ten metres into the creek and climb out again, and Fifth, Sixth, West Avenue and César Chávez dipped by three to six metres. Each now crosses on its own deck. The trail and the creek pass below.

`src/shoalSpans.ts` holds the axes, open stations, crown heights and rails. `src/shoalBridges.ts` draws the structures. The street renderer lays its usual asphalt, kerbs and paint on top.

| Street | Open span | Deck, m above lake | Structure |
| --- | ---: | ---: | --- |
| West Second | 51 m | 10.5 to 10.8 | Two leaning cream arches, inclined hangers, curved footways with lit rails |
| César Chávez | 46 m | 7.0 | Girders on two bents |
| West Fifth | 37 m | 9.9 | Girders on two bents |
| West Sixth | 29 m | 11.8 | Three limestone arches of 1887 with a stone parapet |
| West Avenue | 31 m | 9.1 to 9.2 | Girders on one bent |

Deck heights are 2017 USGS returns on each street. Ends follow the "Bridge" outlines in the City's 2023 planimetrics. The rise and lean of the Second Street arches, the hanger spacing, the arch rings at Sixth, parapets, bents and member sizes are estimates from photographs.

## The filled excavation

The same raster recorded the hotel site at Second and Nueces as an open excavation at lake level, which pulled both streets down with it. `src/data/westGround.json` corrects 112 raster vertices. Outside the pit they use nearby ground returns. Inside it they are interpolated from the surrounding streets. The creek bed is unchanged, and `world.json` is not edited.

## Movement

- A walker or vehicle on the street stays on the deck. Someone more than 1.1 m below it stays on the bank.
- Rails stop bodies at the open edges. At Second Street the traffic guard and both rails of each footway are separate.
- Abutments stop anyone below from walking up through the deck.

## References

Looked at only: Creative Commons photographs of the Second Street bridge and the creek on Flickr, the December 2025 creek photograph 54987491839 on Wikimedia Commons (CC BY 4.0), and the published facts of the [National Register listing](https://npgallery.nps.gov/AssetDetail/NRIS/14000499) for the West Sixth Street Bridge at Shoal Creek: three closed-spandrel limestone arches, about 27 m long, opened in July 1887.
