# Main Building and South Mall

The working map uses metres east and south of 30.2747° N, 97.74° W. The building origin is the center of the bounding box of City of Austin 2023 feature 720180. The shaft center is 1.46 m east and 29.07 m north of that origin. The former model placed both at the same point. The [local plan](../src/data/university.json) rotates with the Mall at 0.086 radians. Run [the export](../pipeline/university.py) after the primary map build. It reads the local City features and the 13 December 2026 north extract listed in [the source manifest](../pipeline/sources.json).

| Element | Source | Use |
|---|---|---|
| Main Building | City 720180 | Exterior, two open courts and grade datum |
| Tower base | [OSM 516187631 v8](https://www.openstreetmap.org/way/516187631/history/8) | 23 m |
| South hall | [OSM 516187635 v3](https://www.openstreetmap.org/way/516187635/history/3) | Setback, clipped at the west court |
| Shaft | [OSM 1547914109 v1](https://www.openstreetmap.org/way/1547914109/history/1) | 72 m |
| Ledge | [OSM 1547914111 v1](https://www.openstreetmap.org/way/1547914111/history/1) | 78 m |
| Clock stage | [OSM 1547914110 v1](https://www.openstreetmap.org/way/1547914110/history/1) | 81 m, four dial centers from wall midpoints |
| Belfry | [OSM 1547914112 v1](https://www.openstreetmap.org/way/1547914112/history/1) | Notched plan, rounded 94 m tag |
| Terrace | [OSM 129733864 v5](https://www.openstreetmap.org/way/129733864/history/5) | Irregular paved area |
| Stairs | [OSM 129733836 v5](https://www.openstreetmap.org/way/129733836/history/5) | 7.22 m centerline, estimated width and divisions |

© OpenStreetMap contributors, [ODbL 1.0](https://www.openstreetmap.org/copyright). The [university's 307 ft figure](https://news.utexas.edu/2025/12/19/tower-by-the-numbers/) sets the 93.57 m peak. The [Austin History Center](https://library.austintexas.gov/ahc/favorite-25) describes clock faces wider than 12 ft. The dial glass diameter of 3.86 m, bronze markings, clock elevation and hand profiles are estimates.

## Date and appearance

The [September restoration report](https://news.utexas.edu/2026/09/22/the-tower-restoration-facts-and-figures/), [October terminology article](https://news.utexas.edu/2026/10/27/tower-terminology/) and [construction updates](https://construction.utexas.edu/ut-main-building-project-updates) inform the temporary works. The game shows an original design for the south covering and a simplified metal frame up to the belfry. The lighting is an artistic interpretation. The 2012 South Mall [reference photograph by Guðsþegn](https://commons.wikimedia.org/wiki/File:UT_Tower_-_Main_Building.JPG) predates the work. The offline comparison also shows the underlying stone without temporary works. The game uses no photographic textures from these sources.

The centerline rises about 1.74 m over 64 m toward the stairs, then falls about 0.59 m toward the facade. The raw elevation samples suggest 1.90 m and 0.50 m respectively. The local 10 m terrain and five shallow courses approximate that transition. The east entry remains usable. The east roof deck is clear of both courtyards. Loading a save above the old opening moves the affected player onto the new landing.

## Verification

Run `node --import tsx --test tests/university.test.ts tests/geometry.test.ts tests/tower-time.test.ts`. After `npm run build`, use `node tests/check-university-clock.mjs` with local Chromium. Set CHROMIUM_PATH if necessary. The inspection samples the hands and a control sector on all four rendered faces at twelve times. Captures stay in the ignored preview directory. The original daylight check uses its archived camera.

The 2012 framing cannot establish current construction detail. Neighboring facades, landscaping, roof runs, light court interiors, shadow depth, flags, staging and the two wings still require independent visual comparison with dated views.
