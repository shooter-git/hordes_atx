# Roofs from above

From a balloon, a Grackle or a tall roof the city shows its roofs more than its walls. Until now most of them had a colour that was guessed, blocks built round a courtyard were filled in, and open parking decks and pools were missing. This piece gives the roofs what an aerial photograph of January 2025 shows on them.

- **Colours:** 3,734 of 4,066 roofs have their measured colour, 1,117 of them level by level. Under the rest there are trees or deep shade, so they keep the old one. Forty-nine flat roofs also carry a second material where the photograph shows one.
- **Courtyards:** 51 blocks have their light courts and notches. In 25 places the floor of the court is modelled, and a person who jumps in lands on it.
- **Slopes round a flat middle:** the Blanton Museum, two campus halls north of Dean Keeton Street, a hall of red metal by Lamar and one small blue roof. Before, they were flat boxes or full hips.
- **Rebuilt by hand:** the flats by the railway (274061) are five-storey bars round a planted court, with a parking deck and a pool. The garage roof at West Sixth (253195) lies open between its houses, and both decks have their painted bays. The chilling plant by Speedway has rows of machines on a flat roof.
- **Clay tile:** the six halls round the South Mall have courses of tile in the colour of the photograph. The galleries between them have tile on the east side and grey metal on the west. The Main Building behind them has the same weathered clay, a pale flat roof round its skylights, and paved terraces with a garden where tile used to run on to the front.
- **Two walls:** the flats at Fifth and Sixth east of the freeway (528818 and 465277) were red brick by guess. Street photographs show the first in white, the second in blue-grey over dark brown.
- **On top:** pools, lawns, wooden decks and solar panels on 28 roofs, each measured in the photograph, and rows of machines on many more.

## Files

- `src/data/roofColours.json`, 25 KB: a letter for each roof and level, by `pipeline/roof_colours.py`.
- `src/data/courts.json`, 42 KB: the courts, by `pipeline/courts.py`. Those measured by hand stand at its top.
- `src/roofTones.ts` turns letters into paint, and gives pale roofs a finish that does not wear (`cleanTops`). `src/roofDecks.ts` and `src/roofExtras.ts` draw what lies on a roof. `src/skirts.ts` draws slopes, and `src/slopedRows.ts` lists the roofs that have them.

## Where it comes from

| Source | Date | Used for |
|---|---|---|
| City of Austin aerial, public domain | January 2025 | Colours, courts, pools and what stands on a roof |
| USGS lidar, public domain | January 2017 | Heights of roofs and of the floors of courts |
| Mapillary, karatema (CC BY-SA 4.0): [1](https://www.mapillary.com/app/?pKey=2957787524547203), [2](https://www.mapillary.com/app/?pKey=833904894199226) | 16 December 2019 | The walls of 528818 and 465277 |
| [City permits](https://data.austintexas.gov/resource/3syk-w9eu.json) | read December 2026 | Whether those two were changed since |

No photograph is in the repository. The aerial is darker and greyer than daylight, so each group of roofs has a paint of its own in the game.

## How it fits the rest

- **What is drawn holds.** The roof a person stands on, the floor of a court and the steps of a slope are the ones they see.
- **A way out.** Nobody walks into a closed court, but a parachute, an aircraft or a jump from the roof may end in one. Use then leads through the building to the street (`src/courtyards.ts`).
- **Garages stay whole.** Where a garage can be driven, a court ends above its top deck. The two light courts of 253195 and those of 257277, 486277 and 611055 are closed for that reason.
- **Older saves** load. Anyone who stood on a roof that is a court today is set down on its floor, once.
- **No lamps** were added. At night the courts are dark.
- **Pale roofs stay clean.** On High and Medium, pale level faces wear through in dark flakes. That is right for lane paint, and made white roofs look as if they peeled. Pale tops a storey or more over the street now look like membrane or sheet metal, a little uneven and no more. The canopies at the Blanton Museum and the bathhouse at Barton Springs are among them. The pale walks of the Capitol, the Texas Mall and the campus do not flake either.

`tests/roofs.test.ts` and `tests/clean-roofs.test.ts` check this.

## Not exact

- **Newer than the flight:** the heights of 465277, 656537, 726333 and the small blue roof come from their floors. So do the floors of the courts measured by hand. The annex of 464607 is an estimate too.
- **30 new buildings** have a colour by use, not by photograph.
- **Walls last seen in 2019:** no newer open photograph shows 528818 or 465277. The City has no permit for outside work on the first since. The second was still being finished then, so its walls may have changed.
- The colour is one for each level. Stains, seams and repairs are left out.
- The photograph is almost two years old. A roof covered anew since then has its old colour.
- The two front terraces of the Main Building really lie about 4 m lower. Its collision is still one block as high as the tower, so only the landing at the top of its stair can be stood on.
- The School of Public Affairs has a model of its own whose small court is still closed.

The fronts of the buildings that stand out most from the street have [a page of their own](fronts.md).
