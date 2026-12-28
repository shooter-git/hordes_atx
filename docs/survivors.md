# The other players

In a game with others, each of them is a living person with the weapon they carry in both hands. Six people, each with a face, a build, a skeleton and clothes of their own, come in several sets of colours. A player's id always gives the same one on every screen (`src/people.ts`). The turquoise band on the left arm and the patch on the pack are the teammates' colour on the map.

## Making them

The bodies, skins, eyes, hair and most of the clothes come from [MakeHuman](https://github.com/makehumancommunity/makehuman) and its [system assets](https://static.makehumancommunity.org/), all given to the public domain (CC0 1.0). `pipeline/survivors/people.py` says who the six are: which of MakeHuman's targets shape each face and body, what they wear, and what they carry. Caps, the beanie, the pack, the plate carrier, the straps, the armband and one head of curls are made here.

```bash
export HUMAN=.../makehuman/data     # from the MakeHuman sources, commit a8bc2d54
export ASSETS=.../assets            # makehuman_system_assets_cc0.zip, unpacked
blender -b --factory-startup -P pipeline/survivors/build.py -- made   # fits and dresses them, half a minute
python3 pipeline/survivors/sheets.py made                             # paints them and sorts their parts, a minute
node pipeline/survivors/pack.mjs made public/models/survivors         # needs npm ci in pipeline/
```

- `human.py` reads MakeHuman's own files (body, targets, weights and clothes) without the program, and puts its many bones together into the game's 24. The first thirteen are the crowd's; jaw, belly, neck, collarbones, toes, eyes and lids come after.
- `build.py` fits the clothes to each body, takes away the skin they cover, lays straps over the cloth, and works out how much light reaches each corner.
- `sheets.py` lays everybody's pieces out on shared sheets: one pale sheet of cloth and hair (2048 pixels) that the game dyes, one of skin and eyes (2048 by 1536) and one of relief (1024). Brows, stubble, beards and hairlines are painted on. It also cuts each person down twice, to about 10,000 triangles near by and 3,000 for the distance.

The gloves are the first person's with a quarter of the faces, and the weapons are the arsenal's lighter level. The lighter bodies' hats have no lining: with so few faces it came through the crown as black shards.

## In the game

`src/horde.ts` fetches `src/survivors.ts` and the four files in `public/models/survivors/` the first time somebody else is there, never when playing alone. Until they arrive, or if they can't be had, the others stand in the distant crowd in their own colours, without blood. Each person is unpacked when they are first met. Phones skip the largest level of the sheets and draw the lighter copy, as everyone does beyond 26 m.

- **Legs** (`src/gait.ts`). Only a place and a heading arrive, ten times a second. The gait smooths them, works out which way the legs must go, and sets each foot down at a place in the street, where it stays until it is lifted. Stride, cadence, hip height and heel and toe follow the speed. Someone turning on the spot steps round.
- **Weapons** (`src/survivors.ts`). The first person's own handling (`src/handling.ts`, `src/hands.ts`) runs for each player, and its small moves are kept: recoil, reloads, breath. But nobody carries a gun in front of their eyes, so where it is held is worked out from the body. A long gun has its butt in the pocket of the shoulder and its muzzle down; to aim it comes level and the head comes down to the stock. A handgun hangs low in both hands and is pushed out to the eye. To reload, the muzzle comes up and the eyes go to it. Running, a rifle goes across the chest and a handgun into one hand. Axes, sledgehammers, shovels and signs are carried across the body, a hand near the head and one near the end, which slide together for the swing; bats, golf clubs and guitars rest on the shoulder in one hand. How far the chest and what is worn on it come forward is measured once for each body, and no stock or handle goes into it.
- **Swings and throws** (`src/strikes.ts`). Others see wider blows than the one who strikes. The hips and shoulders wind up first and unwind ahead of the hands, and the knees give as the blow lands. A throw goes back behind the ear while the free arm points ahead.
- **Arms** are bent to reach the gloves. What is out of reach comes nearer, so no hand leaves its grip. Elbows hang beside the ribs and go round them.
- **The rest of them.** Hips and shoulders turn against each other with each step, and the body leans into a start, a stop and a bend. Standing about, they shift their weight, breathe, blink and look around; the eyes move first, then the head, then the chest. A blow shows. Someone who dies lets go, falls to the knees and then on their face.
- **Hurt, and helped up.** In a shared run someone who goes down drops to one knee, sits back against their pack with a hand flat on the ground behind them and the other pressed to their side, and still looks about. They get up the same way. If nobody comes, they sink back. A friend helping is drawn stepping up to their side, however far off within reach (2 m) the simulation has them, kneels on one knee, looks down and works with both hands on the chest that is drawn there. A medic seeing to someone still on their feet does it standing. The weapon is put away meanwhile.
- **Trades** show on the pack (`trades` in `src/people.ts`): a medic's is white with a green cross, a mechanic's yellow, a demolitionist's orange. The cross is sewn onto the same body as it is unpacked, so it costs no draw. A trade this version doesn't know wears its usual pack.
- **The headlamp** is made the same way (`headlamp` in `src/survivors.ts`): a strap pulled tight round the hair or the hat it is measured on, a case on the brow with the lens the light comes from, and a small one behind with the red.
- **Shots** leave the barrel, and throws the hand, that others see. The simulation has them start at the eye, so `src/flight.ts` and `src/effects.ts` bring what is drawn onto its true path within a fifth of a second.
- **Aboard.** Drivers and passengers sit or stand in their places, a paramotor's pilot holds the toggles or the weapon, and riders in the balloon stand at the rim. Whoever shoots out of a car leans to where the barrel goes out between the pillars of their window, and what goes out is lifted over the sill: neither arms nor weapons pass through a door. Shooting back past the pillar, the weapon is drawn turned only as far as the window lets it. In a car that has been hit they go by the metal as it is now: arms and weapons over the bent sill, and whoever sits by a door that was pushed in moves toward the middle.
- **In the air.** Somebody in free fall lies on the wind, back hollow, arms out and knees bent. The weapon comes out only when they use it.

Three of them near by add 12 draws on Low, Medium and phones and 15 on High, and 0.5 to 0.8 ms to a frame on a GTX 1080 (`ally-cost` and `ally-cost-phone` in `bench/aloft.mjs` measure it, and `--mates=3` puts them into `bench/phone-memory.mjs`).

`tests/survivors.test.ts` measures feet that slip, knees and elbows that bend the wrong way, the distance from each wrist to its glove through every weapon's poses, and jumps between poses. For each weapon in each state it also checks that the whole of it is drawn, that the gloves touch it, and that the flash stands at the end of the barrel. `tests/doors.test.ts` sits somebody in every closed seat of every vehicle and measures what goes through the door. `node bench/company.mjs` photographs them in a plain studio, and the `ally` scenes of `bench/aloft.mjs` in the built game (`film:ally` and `film:ally-arms` film them; `ally-help` and `ally-trades` show help and trades).
