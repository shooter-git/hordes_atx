# The weapons

Everything held in the hands is modelled by code in `pipeline/arsenal/`, original and fictional: no maker's model,
name or mark, and only the outside. Nothing is downloaded, copied or traced.

## Making them

```
blender -b --factory-startup -P pipeline/arsenal/build.py -- <raw> ["Item name" | module]...
node pipeline/arsenal/pack.mjs <raw>          # needs meshoptimizer; writes public/models/arsenal/arsenal.bin
node bench/armoury.mjs out.png views.json     # studio pictures in the game's own finish, in seconds
```

`kit.py` holds the tools (lofts, plates, lathes, sweeps, cuts, bevels, lettering) and the bake. A module of models ends
with `items = {'Pistol': pistol, ...}`; each function runs twice, for the hands and, with `low()` true, for the copy in
the street. The packer thins both until they fit: 50,000 triangles in the hands, 6,000 in the street. Big plain things (the propane tank, road sign and guitar) get 18,000 and 3,500.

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
| `hinge` | a break-action's pin, `axis` along the pin |
| `crane` | the swing of a revolver's cylinder, `axis` along the hinge |
| `mag` | the magazine; `axis` is its way out |
| `bolt`, `pump`, `cylinder` | what slides or turns, along or about `axis` |
| `handle` | a charging handle or a bolt's knob, where a hand takes hold |
| `latch` | the opening lever on a double-barrel |
| `lever`, `hammer`, `trigger` | the pin each turns on, with its `axis` |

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

## Salvage weapons

`tools.py`, `throwables.py` and `rigs.py` hold everything that isn't a firearm; `craft.py` holds the shapes they share.
`tidy()` in `craft.py` keeps their corners where they show. Three switches on a solid help with that, for any model:
`rub` wears paint through away from an edge, `flat` marks print and labels so that they cast no shade on what they lie
on, and `fine` is how far apart (mm) the corners that carry light and dirt may lie. `tests/salvage.test.ts` holds the
packed file to its allowance and the gloves to the grips. `src/carry.ts` gives the girth of each thrown item: after
changing it, run `pipeline/propShade.ts` again.

## The ammunition cache

`street.py` holds the crate that stands in the street: `shell` is the open crate, `load` its lid with two cans on it,
`open` the lid thrown back. `ammoCache(full)` in `src/gear.ts` shows one or the other. It is never held, so the packer
keeps it to 12,000 triangles.
