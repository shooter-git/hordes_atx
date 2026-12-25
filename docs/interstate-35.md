# Interstate 35, Dean Keeton to Riverside

The roadway, ramps, frontage roads and crossings for 4.8 km. Every height comes from the 2017 USGS survey. The surroundings beyond the frontage roads belong to other studies.

![Long profile, game against lidar](interstate-35-profile.png)

## Which I-35

The game gives no date for its world, so this is the freeway **before the I-35 Capital Express Central rebuild**, which broke ground in [October 2024](https://www.txdot.gov/mymobility35/projects/capex-central/martin-luther-king-jr.html). It is also the freeway that the lidar measured. What has changed since, as checked on 21 December 2026:

| Place | Change since the survey | Source |
| --- | --- | --- |
| Martin Luther King Jr. Boulevard | North half of the bridge demolished from the summer of 2025 and rebuilt wider; the south half follows. The game has the old bridge. | [TxDOT segment page](https://www.txdot.gov/mymobility35/projects/capex-central/martin-luther-king-jr.html), [Fox 7, 7 August 2025](https://www.fox7austin.com/news/i-35-expansion-mlk-jr-boulevard-bridge-closing-continued-demolition) |
| Lady Bird Lake, northbound frontage road bridge | Closed, with its demolition announced for December. The page gives no year and does not say that it is finished. The game has all three bridges. | [TxDOT segment page](https://www.txdot.gov/mymobility35/projects/capex-central/ladybird-lake.html) |
| Woodland Avenue under I-35 | Closed for good. South of this study. | Same page |
| Eleventh to Twelfth, Cesar Chavez | Lane and ramp closures for the drainage tunnels and pump station | [Community Impact, 23 July 2025](https://communityimpact.com/north-central-austin/transportation/check-out-these-6-construction-updates-for-i-35-in-austin/) |
| Upper decks, Dean Keeton, Fourth, Cesar Chavez, Holly | Still standing. Their replacement is scheduled for 2027–2033. | [TxDOT project page](https://www.txdot.gov/mymobility35/projects/capex-central.html) |

## What was there before

The freeway was a set of street ribbons laid on the city's 10 m terrain grid. Of 161 I-35 centrelines, ten had a bridge height, all at the lake. Lanes, ramps, frontage roads and cross streets shared one surface, so nothing passed over or under anything north of the water.

## Heights

[freeway.py](../pipeline/freeway.py) reads six tiles of [USGS TX Central B1 2017](https://www.sciencebase.gov/catalog/item/5dcbcdc2e4b06957975eccdb): 3097433a4, 3097433c1 to c4 and 3097511a1. Class 2 returns are the ground and class 13 the bridge decks. A hand-drawn plan, [freeway_plan.py](../pipeline/freeway_plan.py), says which strip is a lane, a ramp, a wall or a deck. Heights are metres above the game's 130.4204 m NAVD88 datum.

[freeway_check.py](../pipeline/freeway_check.py) asks the finished game for the height under each of three million returns. Results by stretch are in [freeway-errors.csv](freeway-errors.csv). Over the whole corridor:

| Surface | Median error (m) | 90th percentile (m) |
| --- | ---: | ---: |
| Lanes, ramps, frontage roads, streets | 0.018 | 0.053 |
| Bridge decks | 0.014 | 0.036 |
| All ground, banks and walls included | 0.025 | 0.096 |
| Before: the 10 m terrain | 0.350 | 8.039 |

The last row is the old terrain under the same pavement and bridge returns.

North to south: the upper decks run 9–10 m above the lower lanes, past Dean Keeton and Manor, and land near station 760. Martin Luther King crosses over. The main lanes cross over Fifteenth. Two ramps cross over the lanes' shoulders between Fifteenth and Twelfth. Twelfth and Eleventh cross over the cut. A viaduct carries the lanes over Eighth, Seventh and Sixth, and another over Fourth. At Cesar Chavez the southbound lanes dive below the street while the northbound ones pass above it. The lanes cross over Holly and the lake. Riverside crosses over them.

Headroom below every bridge is in [freeway-clearances.csv](freeway-clearances.csv). The road surface and the ground are measured. The depth of each superstructure is inferred from its type (1.1–2.1 m), so the clearance carries that error.

## Inferred

- Ground hidden below a deck is joined across it from the nearest returns on both sides.
- Column sections, spacing, bent caps, girders (I-beams about 2.35 m apart), joints between spans, drains, rails and lamp poles.
- Where a kerb of the plan lies up to 3 m inside a bank, the lanes level out to it and the bank begins there.
- Lane widths of 3.6 m, tapers and gore markings, fitted between the measured edges.
- Paved slopes below the bridge ends, 17 m long with straight edges.
- The bank where the lake boardwalk rounds the northbound abutment. The trail is mapped through it, so a strip about 4 m wide is cut down to the boardwalk's 2 m.
- Signal poles and arms at the frontage roads. The City's table gives the junctions; each pole steps back to the surveyed verge.
- The wording of the overhead signs. Gantry positions were read from the lidar. Lettering is plain, without shields.
- Gaps in the median barrier, the parking stalls below the viaduct and the bedding under the decks belong to the story.
- A triangle of ground east of x 541 and south of z 2742 lies outside the local tiles and stays on the old elevation grid. The tile is `USGS_LPC_TX_Central_B1_2017_stratmap17_50cm_3097511a2_LAS_2019.laz` in the same USGS collection, 71.7 MB. It has not been used.

## Play

[freeway.ts](../src/freeway.ts) gives the ground and the decks at any point, [freewayWalk.ts](../src/freewayWalk.ts) the walls, barriers and columns, and [freewayRoute.ts](../src/freewayRoute.ts) the way that the infected take between levels. [freeway-routes.mjs](../pipeline/freeway-routes.mjs) walks every five-metre step once with the game's own rules and stores the links. Run it again after any change to a surface, barrier or column. The play boundary has not moved.

## Rebuild

```
python pipeline/freeway_plan.py
python pipeline/freeway.py --raw raw --cache .cache/freeway.npy
node --import tsx pipeline/freeway-routes.mjs
python pipeline/freeway_check.py --survey .cache/freeway.npy --plot docs/interstate-35-profile.png
node --import tsx pipeline/freeway-clearance.mjs > docs/freeway-clearances.csv
```
