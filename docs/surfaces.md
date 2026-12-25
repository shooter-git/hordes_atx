# Streets, walls and sky

The materials every block shares. All of the maps are drawn by code in this repository; nothing is scanned, traced or downloaded.

## Maps

`bash pipeline/surfaces/build.sh` runs `pipeline/surfaces/make.py` and packs six KTX2 files into `public/surfaces/`, about 4.1 MB. They replaced 3.05 MB of scanned asphalt and grass. Phones and the lower settings drop the largest level.

| File | Size | What it holds |
| --- | --- | --- |
| `asphalt_diff`, `asphalt_nor` | 1024² | Aggregate in worn binder, a 3 m tile |
| `turf_diff`, `turf_nor` | 1024², 512² | Winter turf, part green and part straw |
| `weather` | 1024² | Grain, mottling, rain streaks and distance to a crack, one per channel |
| `leaves` | 1024² | Live oak, cedar elm, crape myrtle and leaf litter |

## Where they go

- `src/skyLight.ts` holds one palette by sun height. The dome, the haze on every material, the sun, the fill light and anything that mirrors the sky read it. The haze is worked out at the vertices, because a street is painted several times over; only the final fade is per pixel.
- `src/facadeSkin.ts` draws the generic buildings: brick courses, ashlar, stucco, concrete and curtain wall, with set-back windows, blinds, rooms with depth, lit rooms at night and a few broken or boarded panes. Glass reflects the sky and the roofline baked in the skyline probes.
- `src/weathering.ts` ages painted walls, level faces and paving in world space. It also draws the fallen leaves on walks and the turf on lawns.
- `src/roadSurface.ts` adds wheel wear, oil drips, tarred and open cracks, utility cuts, iron covers and rare puddles.
- `src/shopGlass.ts` puts a room behind shopfronts and mirrors the street in them. About one retail pane in twelve is boarded and one in fifteen smashed.
- `src/rooftops.ts` gives ordinary roofs a parapet, patched membrane, cooling units, vents and a hatch. `src/strewn.ts` leaves paper, cartons and cans in the gutters. Both join the painted batch of their block, so neither adds a draw call.
- `src/trees.ts` tells live oak, cedar elm and crape myrtle apart. Leaves let the sun through. Street trees cast shadows on High and Ultra, where the sun's pass draws one flat strip a limb and stops after the trees near its view. Limbs and leaves share one shadow program, and with the fine detail on, one drawing program. Each spray takes its own shade as a whole, because a card turned to the eye would cut through the same card turned to the sun.

## Low and phones

Low, and Medium on phones, compile the same materials without `FINE_DETAIL` (`finish` and `setFineDetail` in `src/weathering.ts`): generic walls, windows and shopfronts keep the plain shaders they had before this work under the new sky colours, painted walls don't age, and there is no fine grain, covers, utility cuts, fallen leaves, or boarded and smashed panes. It is a define because a software renderer runs both sides of a branch. A session compiles one version of each material; only a change of preset across that line compiles the other.

A new material that uses `weatherGlsl`, `skyGlsl` or `townGlass` should be passed through `finish`, or it always draws the Low version. End a shared shader piece with a newline if its last line is a directive.

## Changing skies

A run turns through six kinds of day: clear, broken cloud, overcast, smoke, fog and storm. `src/skyMood.ts` holds a table of them and deals an order from a number kept with the run (`skies` in the state), so a saved game and everyone in a shared run have the same sky. Each lasts six and a half minutes and takes 70 seconds to turn into the next. Clear and broken cloud come up twice as often as the rest.

- The palette by sun height still decides the light of the hour. A sky bends those colours and scales the sun, the fill light, the haze and the exposure.
- Fog lies on the street and thins with height, so it can be seen from a rooftop or the air. It halves toward midday. Smoke and storms thicken the ordinary haze.
- A storm brings rain (`src/rain.ts`, drawn on the graphics card around the camera, none under a roof or in a cabin) and wet streets, which dry over the next five and a half minutes.
- A page opened with `debug` keeps the clear sky, so pictures and measurements can be compared. `atx.game.only = 'fog'` holds one sky, and `node bench/skies.mjs <dist> <out> High` pictures the same places under all six.

## What is estimated

Colours and wear were judged by eye against photographs of downtown Austin on Wikimedia Commons, among them [Austin downtown](https://commons.wikimedia.org/wiki/File:Austin_downtown.jpg) and [Downtown Austin from Pfluger Pedestrian Bridge, October 2022](https://commons.wikimedia.org/wiki/File:Downtown_Austin_from_Pfluger_Pedestrian_Bridge,_October_2022.jpg). None was measured or copied. The place of each crack, patch, cover, leaf, rooftop unit and boarded window is invented, as is the species of a tree where the survey doesn't give one.
