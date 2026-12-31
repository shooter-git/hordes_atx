# The weapons and gear

Everything held in the hands, the upgrade kits, the two aircraft and a few things in the street are modelled by code in `pipeline/arsenal/`, original and fictional: no maker's model,
name or mark, and only the outside. Nothing is downloaded, copied or traced.

## Making them

```
blender -b --factory-startup -P pipeline/arsenal/build.py -- <raw> ["Item name" | module]...
node pipeline/arsenal/pack.mjs <raw>          # needs meshoptimizer; writes public/models/arsenal/arsenal.bin
node pipeline/arsenal/pack.mjs <raw>/gear public/models/arsenal/gear.bin   # the second file: kits, aircraft, street
node pipeline/arsenal/add.mjs <new.bin>       # puts the items of a small pack into arsenal.bin
node bench/armoury.mjs out.png views.json     # studio pictures in the game's own finish, in seconds
```

`kit.py` holds the tools (lofts, plates, lathes, sweeps, cuts, bevels, lettering) and the bake. A module of models ends
with `items = {'Pistol': pistol, ...}`; each function runs twice, for the hands and, with `low()` true, for the copy in
the street. The packer thins both until they fit: 50,000 triangles in the hands, 6,000 in the street. Big plain things (the propane tank, road sign and guitar) get 18,000 and 3,500, the two shoulder tubes 21,000 and 3,800.

To add or remake a few items, bake only those, pack them to a file of their own and run `add.mjs` on it. The other
items keep their bytes: packing everything again would redo each one whose bake or limits have changed since. The
second argument names another file than `arsenal.bin`.

Millimetres; x right, y up, muzzle toward -z, the grip at the origin.

## Parts and pivots

`with layer('mag'):` puts what follows in that part. `shell` is fixed, `motion` the slide, bolt or hammers, `load` the
magazine or what is loaded, `accent` lamps; then `mag`, `bolt`, `lever`, `cylinder`, `barrels`, `pump`, `hammer`,
`trigger`, `chain`, `string`, `limbs`, `cap`, `wick` where an item has them. Each is one mesh, named after its part.
What it has of glass or light hangs under it as `<part>/clear` and `<part>/glow` and moves with it.

`mark(name, x, y, z, direction)` sets a pivot, in `group.userData.pivots` as `{ at, axis }` in metres:

| pivot | meaning |
| --- | --- |
| `muzzle` | where the flash and the shot leave |
| `eject` | where a case leaves |
| `chamber` | where a round goes in |
| `sight` | on the line of sight at the rear sight (or the eyepiece); put the eye on this line, behind it, looking along `axis` |
| `bead` | the tip of the front sight, on that same line: `looking()` in `sidearms.py` marks both |
| `support` | the left palm |
| `breech` | the open back of a shoulder tube, `axis` the way the back blast goes |
| `rest` | where a shoulder tube lies on the shoulder |
| `hinge` | a break-action's pin, `axis` along the pin |
| `crane` | the swing of a revolver's cylinder, `axis` along the hinge |
| `mag` | the magazine; `axis` is its way out |
| `bolt`, `pump`, `cylinder` | what slides or turns, along or about `axis` |
| `handle` | a charging handle or a bolt's knob, where a hand takes hold |
| `latch` | the opening lever on a double-barrel |
| `lever`, `hammer`, `trigger` | the pin each turns on, with its `axis` |
| `button` | the thermal imager's button; `axis` is its way out |
| `hinge` | the night vision goggles turn up about it; `axis` lies along its pins |

## What a corner carries

Position, normal, colour, one of the finishes listed in `kit.py`, which way its grain runs, how open to light it is, how
near a worn edge, dried blood (`with bloody(f):`), dirt (corners by themselves, more with `dusty(f)`), and a number of
its solid's own. A colour may be a function of the place, for fades, prints and paint rubbed through.

`src/arsenalShade.ts` turns that into metal, polymer, wood, rubber or glass, with grain, scratches, finger marks and
wear worked out in the item's own space. It mirrors the street round the player by day and night (the same probe as the
vehicles) and a lit room indoors.

## In the game

`src/arsenal.ts`: `loadArsenal(): Promise<boolean>`; `arsenal(name, level): { parts, pivots } | undefined`;
`assemble(name, level)` for a ready group. The file is fetched once a run is drawn; until then, in Node, or if it
fails, `src/gear.ts` builds plain stand-ins. `tests/arsenal.test.ts` lists the parts and pivots of every firearm.

The firing glove closes on one grip that every gun shares (`grip()` in `kit.py`): 37 mm across, clear of anything else
below y -36 in front and y -18 behind. The left glove closes on a fore-end about 45 mm across, centred near (0, 12) at
z -300, or round a pump near (0, 1) at z -383. `tests/fit.test.ts` allows no crossing and at most 2 mm of air. A part
named `loader` starts hidden.

## The two shoulder tubes

`launchers.py` holds the Rocket launcher and the Bazooka. The tube's axis lies 75 mm above the grip and the sights stand
about 100 mm to the left, so the eye passes beside the tube: `sight` and `bead` are not at x 0. Both tubes are open from
end to end, and with `load` hidden an empty one shows daylight. `load` is the rocket in the tube. The Bazooka's has its
two wires on the contacts, and only what shows of it is finished. `loader` is the next rocket, whole, for the left hand:
its middle is at `chamber`, which is where it lies once it is in. It is an item of its own, `Bazooka+loader`, when it is
baked, or the tube would shade it; `add.mjs` makes it a part of the Bazooka.

A tube is one long round surface and the packer spends its triangles on that. Keep the sides few (36 to 44), leave out
what a band covers (`between()`), and lay print on in narrow flat strips (`lay()`), which stay sharp. What must stay
round to the eye, such as the ring of a sight, has a flat face of its own (`peep()`).

## Salvage weapons

`tools.py`, `throwables.py` and `rigs.py` hold everything that isn't a firearm; `craft.py` holds the shapes they share.
`tidy()` in `craft.py` keeps their corners where they show. Three switches on a solid help with that, for any model:
`rub` wears paint through away from an edge, `flat` marks print and labels so that they cast no shade on what they lie
on, and `fine` is how far apart (mm) the corners that carry light and dirt may lie. `tests/salvage.test.ts` holds the
packed file to its allowance and the gloves to the grips. `src/carry.ts` gives the girth of each thrown item: after
changing it, run `pipeline/propShade.ts` again.

## Kits, aircraft and street items

A module with `pack = 'gear'` bakes into `<raw>/gear` and goes to a file of its own, `gear.bin`, so that a change there
leaves the weapons as they are. `src/arsenal.ts` opens both.

| module | items |
| --- | --- |
| `cases.py` | `Kit <id>`: one transit case for each upgrade in `src/upgrades.ts`, in its vehicle's colour, its name on both sides and the thing itself on the lid |
| `aircraft.py` | the Grackle, the paramotor, their propellers, the M249 and everything fitted to either |
| `places.py` | the ammunition crate, the mariachi speaker, the charging pad and the building entrance, which hangs on a wall |
| `imager.py` | the thermal imager, the only one of these that is held |
| `goggles.py` | the night vision goggles as they are worn, and the open case they are found in |
| `shapes.py` | parts that several of them share |

The origins are where the game hangs them: `src/grackle.ts`, `src/wingModel.ts` and the table `aboard` in
`src/kitArt.ts`. Give large models a large `step` in `tidy()`: light and dirt are sampled as coarsely, and the bake is
that much faster.

`src/filling.ts` swaps models in: `fill(group, make)` builds a group now and once more when the files arrive, and
`twofold(name, far)` gives the whole item near by and its light copy beyond. A kit, battery pack or speaker that a
player carries hangs from the left shoulder (`src/burden.ts`), so both hands stay free to shoot.

Seventy-one buildings are entered by the plain orange-topped doors. The outline of a building and its walls as drawn
differ by up to a metre or more, and awnings, porches, railings and trees stand before many of them, so each pair of
doors has a measured spot in `src/data/entrances.json`: x, z and the heading in degrees. When a building's front is
redrawn, move its spot with it. `bench/entrances.mjs` measures and pictures every one in the built
game, and `tests/entrances.test.ts` checks that each hangs within reach of its building's outline
and that a player can stand before it. The one station whose shop lies beyond the edge of the map has a pay booth
under its canopy.

`tests/gear-models.test.ts` holds all of it to its allowance and its place.

## The thermal imager

The glass of its screen is a part of its own, `screen`, made of light alone. In the hands `src/imagerScreen.ts` paints it
by the corner a dozen times a second: a cold street that turns with the player, the charge in five marks, dark when the
battery is flat. It never shows anybody, so nobody can watch it from the hip. On somebody else's it keeps the picture it
was baked with. Raised, the screen fills the middle 56 per cent of the view's height, and the thermal picture takes over
from there. The strap before the knuckles leaves room for both gloves. `tests/imager.test.ts` holds it to that.
[The thermal cameras](thermal.md) has the picture itself, the battery and the places.

## The night vision goggles

The part `tubes` is the pair on somebody's head: its origin lies midway between the eyes, and it turns up about the
pivot `hinge`. `Visor` in `src/survivors.ts` hangs it on the head bone, 120 degrees up or 0 down, as one mesh: the full
one within 7 m, the light one from there to 45 m. The two pins sit on either side of the headlamp's case, so the lamp
shines out between the arms whichever way the goggles are turned. The faces of the six stand up to 26 mm ahead of their
eyes, and the cups begin at 28. Whoever has them down aims without bending the neck to the stock, or the rear sight of
a rifle aimed up would go through a lens. On the two who wear caps the hinge goes through the peak.

The part `case` stands on the floor of the hospital's lobby (`gogglesCase()` in `src/kitArt.ts`), its front to +z, with a
second pair in the foam because it never runs out. The pale foam and the tape are there to be found by: the case is
black, and so is the skirting behind it. The two parts would shade each other, so the pair is baked by itself as
`Night vision goggles+tubes`, and `add.mjs` makes it a part of the other.

    blender -b --factory-startup -P pipeline/arsenal/build.py -- <raw> goggles
    node pipeline/arsenal/pack.mjs <raw>/gear new.bin
    node pipeline/arsenal/add.mjs new.bin public/models/arsenal/gear.bin

Name the file in the last line, or it goes to the weapons. The wearer sees no tubes of their own, only the left hand that
goes up to turn them (`src/brow.ts`). `tests/goggles.test.ts` holds the cups to every face and the hand to its half second.

## The ammunition cache

`street.py` holds the crate that stands in the street: `shell` is the open crate, `load` its lid with two cans on it,
`open` the lid thrown back. `ammoCache(full)` in `src/gear.ts` shows one or the other. It is never held, so the packer
keeps it to 12,000 triangles.
