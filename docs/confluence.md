# The Confluence on lower Waller Creek

Waterloo Greenway's second park opened on 6 June 2026 along Waller Creek, from East Fourth Street to the lake. The game had the three lattice footbridges at its mouth, but the creek above them ran between bare banks of 2021 with a flat trail in its bed. The park is there now.

| Part | What is there |
|---|---|
| Melba's Boardwalk | 252 m of pale concrete planks on steel columns, between dark rails, under Red River Street and East Cesar Chavez Street |
| Footbridges | Trailhead Bridge above Fourth, the timber bridge at Third, the footbridge south of Cesar Chavez |
| Paths | The path under East Third, the one behind the wall down to the north lattice bridge, and the walk beside the creek under the Corgan lattice bridge |
| Banks | Stepped courses of limestone under the paths, terraces and tilted beds of it in the banks, boulders in heaps, shrubs and long grass |
| Creek | Its course below Third and south of Cesar Chavez moved a few metres west, as the new banks have it. Two old crossings no longer dam it |
| Hotel's drive | East Second Street no longer crosses the creek beside Red River: there is only a paved drive, 15 m further south |
| Canopy Walk | The Fairmont's winding walk above the creek, on three tall piers. Scenery only: nobody can get up there on foot |
| East Third Street | Its bridge with concrete balusters and T-shaped piers |

## Files

- `pipeline/confluence.mjs` holds the whole plan: lines, levels, walls, terraces, the moved creek. It writes `src/data/confluence.json`, 11 KB, which includes the ground dug and filled for it.
- `src/confluencePlan.ts` reads that for the simulation and the picture: where one stands, what stops one, where nothing may grow. `src/confluence.ts` draws it.
- `pipeline/confluence-routes.mjs` tries 3,851 short steps between 1,219 places on the walks, the banks and the bed, and writes `src/data/confluenceRoutes.json`, 30 KB. `src/confluenceRoute.ts` sends the infected along them. Run it again after any change to walls, streets or ground there.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| © OpenStreetMap contributors, ODbL | December 2026 | Lines of the walks, bridges, walls and terraces |
| Photographs by Nv8200pa, CC BY 4.0: [at 3rd Street](https://commons.wikimedia.org/wiki/File:Waller_Creek_at_3rd_Street_Austin_Texas_2026.jpg), [at Palm Park](https://commons.wikimedia.org/wiki/File:Waller_Creek_at_Palm_Park_Austin_Texas_2026.jpg) | 15 August 2026 | Courses and tilted beds of limestone, boulders, planting, the bridge at Third |
| Photographs by Fastmole, CC0: [from Cesar Chavez](https://commons.wikimedia.org/wiki/File:WaterlooGreenwayAtECC.jpg), [from Red River](https://commons.wikimedia.org/wiki/File:WaterlooGreenwayAtRedRiver.jpg) | 25 March 2025 | Planks and rails, the boardwalk's level, the Canopy Walk |
| [City of Austin aerial](https://data.austintexas.gov/stories/s/ranj-cccq) | early 2025 | The path behind the wall, the terraces, the brown footbridge, the streambed below Third, the hotel's drive. The park was still being built |
| [City project page](https://www.austintexas.gov/watershed-protection/projects/confluence), [opening](https://www.austintexas.gov/watershed-protection/news/waterloo-greenway-phase-ii-grand-opening-celebration), [Waterloo Greenway](https://waterloogreenway.org/confluence-update-may-2024/) | 2024 to 2026 | What the park has, the boardwalk's 800 feet, the day it opened |

No photograph or aerial is in the repository.

## How it plays

- **Everything can be walked**, and the creek waded beneath it. A walk is a floor for whoever is on it and a ceiling for whoever is under it. Rails stop walkers and cars.
- **The infected find their way** onto the walks, off them and under the streets. From anywhere in the park they go to the place within reach that leaves the shortest way.
- **Older saves load.** Whatever stood in the creek or in the bank is set on the ground there now.
- Cars can use the paths where they fit. The boardwalk's ends are open.

## Not exact

- **Heights are estimates.** The last flight with heights is from 2021 and the park is newer. Only the boardwalk's level is measured, from a photograph, to half a metre. The walk beside the creek and the Canopy Walk may be off by a metre or more.
- The number and size of the stones, and which bank has a heap of boulders, are ours. Plants are of the kinds the game has, not the park's own.
- The boardwalk's columns leave the stream free where it runs beneath, so some spans are longer than they would be.
- The rain garden, benches, signs and lamps of the park are missing. No open photograph shows them well enough.
