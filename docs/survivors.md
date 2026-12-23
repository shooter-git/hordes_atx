# The other players

In a game with others, each of them is a living person with the weapon they carry in both hands. Six people, each with a face, a build and clothes of their own, come in several sets of colours. A player's id always gives the same one on every screen (`src/people.ts`). The turquoise band on the left arm and the patch on the pack are the teammates' colour on the map.

## Making them

`pipeline/survivors/` sculpts, dresses and bakes them with the infected's own scripts (`living` in `pipeline/infected/anatomy.py` closes the mouth and fills the eyes). Clothes come apart: three tops, trousers and boots for one leg (the other is its mirror image), a cap, a beanie, a pack, webbing, a plate carrier and one head with the shapes of six. They share one pale sheet of colour (2048 pixels, for the weave, the checks and the seams) and one of relief (512), and the game dyes each part.

```bash
blender -b --factory-startup -P pipeline/survivors/build.py -- raw   # about ten minutes, OptiX or CUDA
python3 pipeline/survivors/paint.py raw painted
node pipeline/survivors/pack.mjs painted/arrays painted              # needs npm ci in pipeline/
```

Everything else is reused: the faces are the photographs on `public/surfaces/cast.ktx2` (from the front only; toward the ears the head's own even skin takes over), the gloves are the first person's with a quarter of the faces, and the weapons are the arsenal's lighter level.

## In the game

`src/horde.ts` fetches `src/survivors.ts` and the three files in `public/models/survivors/` the first time somebody else is there, never when playing alone. Until they arrive, or if they can't be had, the others stand in the distant crowd in their own colours, without blood. Phones skip the largest level of both sheets and draw the lighter copy, as everyone does beyond 26 m.

- **Legs** (`src/gait.ts`). Only a place and a heading arrive, ten times a second. The gait smooths them, works out which way the legs must go, and sets each foot down at a place in the street, where it stays until it is lifted. Stride, cadence, hip height and heel and toe follow the speed. Someone turning on the spot steps round.
- **Arms** (`src/survivors.ts`). The first person's own handling (`src/handling.ts`, `src/hands.ts`) runs for each player: aim, recoil, reloads, swings and throws. Its poses are brought down from the eye to where others see people carry things, and the arms are bent to reach the gloves. What is out of reach comes nearer, so no hand leaves its grip. Elbows hang beside the ribs and go round them. A weapon with nothing moving on it is drawn as one mesh, otherwise in its parts.
- **Shots** leave the barrel, and throws the hand, that others see. The simulation has them start at the eye, so `src/flight.ts` and `src/effects.ts` bring what is drawn onto its true path within a fifth of a second.
- **Aboard.** Drivers and passengers sit or stand in their places, a paramotor's pilot holds the toggles or the weapon, and riders in the balloon stand at the rim.

`tests/survivors.test.ts` measures feet that slip, knees and elbows that bend the wrong way, the distance from each wrist to its glove through every weapon's poses, and jumps between poses. For each weapon in each state it also checks that the whole of it is drawn, that the gloves touch it, and that the flash stands at the end of the barrel. `node bench/company.mjs` photographs them in a plain studio, and the `ally` scenes of `bench/aloft.mjs` in the built game (`film:ally` films them).
