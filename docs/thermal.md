# The thermal cameras

There are two: the kit on the Grackle's nose, and the imager in the hands. How they are used is in the [player's guide](players-guide.md#the-thermal-imager).

## How warm everything is

`src/thermal.ts` works it out from what every page and every save already has, so nothing is sent or kept for it.

| What | Warmth, 0 (its surroundings) to 1 |
| --- | --- |
| Runner, Brood, Gorger | 0.85 to 1, 0.95, 0.9 |
| Howler, Spire | 0.48, 0.12 |
| Walkers | a third fresh, 0.75 to 1; a third middling, 0.35 to 0.6; a third old, 0.04 to 0.15 |
| Crawlers | mostly old |
| Heavies | three in ten fresh, the rest middling |
| Drowned | as cold as the lake, on the shore as well |
| Anybody on fire | 1 |
| The dead | cool to nothing in 240 s |

Which of the three a walker is goes by its id, so it is the same for every friend and after loading a save. `surroundings(hour, wet)` has the streets, walls, roofs and the lake by the hour: paving and walls hold the day after sundown and are coldest before dawn, and bodies stand out a little less in the evening and in rain.

## How the picture is made

1. **One more branch in every shader.** `patchHeat` in `src/heatShade.ts` adds a temperature to the shader chunks that all materials share, behind a switch that is one number for all of them. No material is swapped and no light changes, so nothing has to be compiled when a camera comes on.
2. **The scene is drawn once**, small, in place of the normal picture (`ThermalView` in `src/thermalView.ts`): 480 rows for the Grackle and 288 for the imager, whose screen shows the middle 225 or so. An upright phone gets more rows, because the screen is a smaller part of its height. There is no shadow pass, no mirror pass and no bloom.
3. **One pass over the screen** makes a sensor's picture of that: smooth enlargement, the palette, noise, a little gain and faint rows. It is a new picture 30 times a second.
4. **It wakes.** For the first quarter of a second it is black, then noise, then the street. The imager's glass is dark on its way up and down.

**Nothing but bodies, fires and engines may be bone coloured or amber.** Two things keep the city slate. The temperatures in `src/heatShade.ts` stay close to the street's, tree trunks, window panes, lamps and the feet of walls too. And the gain takes no less than 1.12 times the paving's temperature for the middle of the picture, or a black sky would draw a warm road at dusk up into the colours of a body.

Walls and roofs hide bodies because they are drawn in front of them. Glass is opaque and mirrors the cold sky. The Drowned lie under the water. Smoke, rain, lamps, signs and the beams of searchlights are left out. Fires, muzzle flashes, running engines, warm tyres and burnt-out wrecks are warm.

From the Grackle bodies show to 300 m on every quality setting: `sees` in `src/sim.ts` keeps that many of them awake and `Company.reach` draws them. A friend who joined somebody else's run is sent the infected within 220 m, and within 300 m while they fly with the camera on (`snapshot` in `src/ats/together.ts`), but never more than the nearest 220.

When it goes off, the small picture's memory is given back.

## The imager

- **Battery.** `item.ammo` is the charge in per cent, in steps of 5, and `Player.lens.spent` the seconds since the last step. Two pages of a shared run would otherwise differ in every frame. 120 s of looking empties it, and 90 s in a seat with a motor or beside a powered pad fills it. It never fills at the eye, or a flat one would come on and go out again for as long as it is held up.
- **Up to the eye.** `CameraFocus` raises it in 0.35 s. The screen on the model never shows anybody (`src/imagerScreen.ts`). The real picture takes over when the hood is at the eye, and `sensor` in `src/ui.ts` writes on it.
- **Not a weapon.** Caches, loose rounds and the search of the pockets take no notice of it.

## Where they lie

| What | Game x, z | Place |
| --- | --- | --- |
| Imager `find:imager-trinity` | 34, 985 | before the Engine 1 door of Fire Station 1, on Trinity Street |
| Imager `find:imager-mlk` | -361.4, -871.6 | inside Fire Station 2, 506 West Martin Luther King Jr. Boulevard |
| Grackle's camera | 572, -95 | Dell Seton Medical Center, East 15th Street, below the helicopter pads |

**What is known.**

- The stations and their doors are OpenStreetMap's (ODbL), and so are the two pads on the hospital's roof, ways [809868433](https://www.openstreetmap.org/way/809868433) and [809868434](https://www.openstreetmap.org/way/809868434).
- Austin Fire has tried an [infrared device worn on the helmet](https://www.kxan.com/technology/firefighters-may-no-longer-have-to-feel-around-in-the-dark-during-rescues-with-new-tech/amp/) because the older ones take up a hand.
- A [STAR Flight helicopter](https://en.wikipedia.org/wiki/Travis_County_STAR_Flight) has been based at the hospital since 2017.
- For the police helicopter a thermal camera was [among the equipment proposed in 2013](https://www.kut.org/austin/2013-03-21/apd-new-chopper-gear-could-help-fight-wildfires-update). The council approved the contract, but the report does not list what was in it at the end.

**What is not.** No source was found that says these two stations keep an imager, or that STAR Flight's helicopter carries a thermal camera. Both are likely, and both are the game's own guess. The hospital was kept because the searchlight kit already waits by the police.

In an older save the Grackle's kit stays where it was, and the two imagers are put down once.

## Checks

- `tests/thermal.test.ts`: warmth, battery, places, saves and shared runs.
- `tests/thermal-view.test.ts` and `tests/imager.test.ts`: the picture's target and the model in the hands. `tests/focus.test.ts` has the raising and the steps.
- `node bench/thermal.mjs <dist> <out> <Low|Medium|High|Ultra> <scenes>` draws any scene by eye and through a camera, lists every shader made by switching, and compares the picture by eye before and after. `glow` in place of a scene measures how much of the picture is bone coloured or amber in 240 places with nobody there.
