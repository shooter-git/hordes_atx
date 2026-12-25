# Sports grounds

House Park, Myers Stadium and Clark Field were pale slabs, and the courts, greens and diamonds were blank grass or paving. They are laid out now as they stand: turf with its lines, tracks, courts with nets and hoops, greens with their pins, fences, light masts and stands.

| Place | What is there |
|---|---|
| House Park | Football field with yard lines, numbers and goals, both stands on their open concrete bents, the press box over North Lamar's side, scoreboard, four masts |
| Myers Stadium | Pitch, nine lines of track round it, west stand before its garage, lower east stand on the slope, upper east stand, four masts |
| Clark Field | Turf, the red running track round it, low benches, nets at both ends, six masts |
| Caswell | Eight tennis courts in their pens, the practice court and its wall, 17 lamps |
| Caven-Clark courts | Four basketball courts, lamps, fence |
| Skate park at House Park | The plaza, its upper deck and the bowl, up to 3 m deep, and six ledges |
| Butler Pitch and Putt | Nine greens with pins, tees, fairways, the pond |
| Butler Shores | Two baseball infields and one softball infield, their fences and masts |
| Beside the football hall | The outdoor practice turf |
| Smaller ones | Three sand volleyball courts by Shoal Creek, two on South First, the half court in Pease Park, two house courts in West Campus, the cinder track of the school on South First |

## Files

- `src/data/sports.json`, 21 KB, made by `pipeline/sports.py`. `pipeline/sports-traced.json` holds the outlines traced by eye.
- `src/sportsPlan.ts` reads it for both the simulation and the picture: posts, stands, the places where nothing may grow.
- `src/sports.ts` draws the grounds and `src/stands.ts` the stands.
- `bench/sports-ground.ts` writes down the ground that lay there before, for the generator.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| © OpenStreetMap contributors, ODbL | December 2026 | Size and heading of every pitch and court, greens, pins, fences, most masts |
| [City of Austin aerial](https://data.austintexas.gov/stories/s/ranj-cccq) | early 2025 | Outlines of turf, tracks and paving, colours, benches, the diamonds |
| USGS lidar, public domain | January 2017 | Rake of the stands, height of masts, fences and nets, the skate bowl |
| Mapillary, CC BY-SA 4.0, by storckmanc: [one](https://www.mapillary.com/app/?pKey=177693560901885), [two](https://www.mapillary.com/app/?pKey=837277460205209) | 11 December 2019 | Columns, colours and press box of House Park's west stand |

No photograph, aerial or logo is in the repository.

## How it fits the rest

- **Stands are solid.** You can land or climb on them, and you stand on the row you see. The lower east stand of Myers Stadium lies on its slope and can be walked from the track up to the concourse.
- **The ground is shaped** in two places, the same way as the [creek beds](creek-beds.md): the skate bowl, and the track, which ran downhill at its south end.
- **Fences are only drawn.** Nobody is penned in, neither players nor the infected. Masts, goals, hoops, benches and ledges stop walkers and cars.
- **Lamps do not shine.** The city has no power.
- **Older saves** load. Whoever stood where a stand is now, or in the bowl, is set on the new level once.

`tests/sports.test.ts` checks sizes, weight, solid rows, the walk up the slope, the level track and that no pitch has a tree on it.

## Not exact

- **House Park's press box** is the one of 2019. The school district registered a [replacement](https://www.tdlr.texas.gov/TABS/Search/Project/TABS2024019008) for 2025. No open picture shows it yet.
- **The practice turf** beside the football hall opened with the hall in September 2026, after every aerial. Its edge is fitted between the hall and San Jacinto Boulevard, and it has no lines.
- **No open street photograph** shows Myers Stadium, Clark Field, Caswell or the courts up close. Their colours come from the aerial.
- **The bowl** has a point every 2.5 m, so its edges are softer than the real ones.
