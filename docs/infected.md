# The infected

Up close, the infected are thirteen bodies sculpted, dressed and painted by the scripts in `pipeline/infected/`, and loaded from `public/models/infected/`. Each of the 27 looks in `src/horde.ts` is one of those bodies in its own dyes (`src/infected.ts`): passers-by in hooded tops, T-shirts, polo shirts and office clothes, a runner, a starved man in rags, hospital staff, road crew, a city police officer, a firefighter, a guardsman, a county deputy, a state trooper and a campus police officer.

- **Sculpt** (`sdf.py`, `anatomy.py`): bodies and heads are signed distance fields on the game's own bind skeleton: ribs, collarbones, tendons, half-curled fingers, eye sockets with lids, a mouth with gums and separate teeth. The six heads follow the landmarks of the six generated, fictional faces on `public/surfaces/cast.ktx2`. Wounds are cut into the same field.
- **Clothes** (`dress.py`): each garment is cut from the body's field with its own ease, then draped over the body with Blender's cloth simulation, torn over the wounds and turned in at every hem. Collars, armour, vests, helmets, belts, shoes and hair are built around the result. The arms are swung out while the cloth falls and back down before export.
- **Reduce, unwrap, bake** (`build.py`): each part is reduced for the game (14,000 to 19,400 triangles a body, 22,500 to 23,900 for the four forces with their gear), unwrapped onto one sheet, and the full sculpt's relief, occlusion and position are baked onto it.
- **Paint** (`paint.py`): colour comes from where each texel sits on the body. Skin projects the face sheet's photographs onto the sculpted head, then drains, bruises and veins it. Cloth has seams, plackets, pockets, stitching, wear, dust and blood that runs down from the wounds and the mouth. The colour sheet's alpha is how much a look's dye tints a texel; the normal sheet's alpha is roughness.
- **Pack** (`export.py`, `pack.mjs`): one meshopt-compressed file holds every body at two levels, and each sheet becomes KTX2. Phones and the two lower qualities use the lighter bodies and skip each sheet's largest level.
- **Under the hems** (`under.mjs`): cloth shrinks by up to eight centimetres while it is draped, but the skin under it is cut away where the pattern was to end. Where a hem rode up past the cut, one looked into a hollow leg, and at a waist right through the body, because no face is drawn from behind. While the bodies are packed, a limb that stops short is carried on up under its cloth, in its own skin and on the cloth's bones so that both bend together, and shut with a black rim; an open waist gets a black lining. It is measured on each body at both levels, and one that has enough cloth over its skin comes out as it went in. It adds 48 to 568 triangles to eight of the thirteen bodies and 19 kB to the file, and no draw, sheet or shader.
- **Gear** (`gear.mjs`): the body cameras, radios and microphones of the four forces are built in code and laid on the finished bodies while they are packed. See [below](#cameras-radios-and-microphones).

Four of them have a post (`src/posts.ts`): county deputies at the Blackwell-Thurman Criminal Justice Center, the Sweatt courthouse and the Civil and Family Courts Facility, state troopers at the Capitol, campus police on the university's grounds, and city police spread evenly over the rest of the city, no thicker at their headquarters. **These four forces are invented and belong to no real agency.** The game shows violence towards the people who wear these uniforms, so nobody's own name, initials, motto, patch, badge or seal is on them. The cut and colours of the clothes are the kind common in Texas and were drawn after news and public-domain photographs; every patch and badge is our own design, and says only what any such force might: POLICE, CITY, SHERIFF, COUNTY, DEPUTY SHERIFF, STATE TROOPER, UNIVERSITY, OFFICER, TEXAS. `tests/drawn.ts` keeps real names off them.

Who they are, what they wear and where they were hurt is all in `cast.py`.

Run with Blender 4.5 on a machine with an OptiX or CUDA card (about six minutes a body), from the repository's root:

```bash
node_modules/.bin/basisu-linux-x64 -unpack public/surfaces/cast.ktx2 -no_ktx   # cast.png is the RGB image it writes
blender -b --factory-startup -P pipeline/infected/build.py -- raw hoodie
python3 pipeline/infected/paint.py raw hoodie cast.png sheets
blender -b --factory-startup -P pipeline/infected/look.py -- raw sheets looks hoodie
python3 pipeline/infected/export.py raw arrays hoodie tee polo office scrubs worker officer starved runner turnout guard deputy trooper
node pipeline/infected/pack.mjs arrays sheets
```

### The campus police

- **Where.** All the land between Guadalupe, Martin Luther King Jr. Boulevard, the I-35 frontage road and the north end of the map (`grounds`). About one in four there is theirs, and half at Royal-Memorial Stadium and by the University Police Building on Robert Dedman Drive. Nobody there is city police by patrol or by chance. A save from before (`postRevision` 1) gains them and keeps every other uniform.
- **What they wear.** Midnight navy shirt and trousers, collar open over a black undershirt, black belt, a silver name strip and a black western hat. The city's officers are in navy too, so the hat and the patch do the telling.
- **Patch.** A tall navy shield with a gold edge and a fine gold line inside it: a round arch between two square shoulders, and a foot like a bracket with a point. POLICE round the top, a white hall with columns on an orange disc between two orange laurel branches, UNIVERSITY, and a small star between two bars.
- **Badge.** A silver oval drawn to a point above and below, with rays: UNIVERSITY round the top, the same hall in blue in the middle of a gold star, POLICE on a gold bar, and a small star. It has no number.
- **How they are drawn.** `src/emblems.ts` draws both once, while the bodies load, on one sheet of 128 by 256 texels with two channels: 87 kB with its smaller levels, and nothing to download. The shader mixes four colours by those two channels, and cuts the shield, its edge and the badge's outline itself, so they stay sharp. The patch is wrapped round the arm and turned for each sleeve, so it reads the right way on both. Folds in the cloth swallowed letters, so the vertex shader lays the sleeve round and the chest flat under the two, for this uniform alone.
- **No files of their own.** They are the trooper's body and sheets. `forces` in `src/actorLight.ts` marks each part of the body, and the shader takes away what is his alone (tie and the shade it left on the shirt, patch, stripe, straw, buckle), leaves the blood, and draws the rest from where a point sits on the body. A second force like this costs a few lines of shader and one skeleton.
- **From afar** the crowd's plain body has their colours, long sleeves and the hat, made of the head's own top corners.

### The city's, the county's and the state's

The city officer, the county deputy and the state trooper keep their own bodies and sheets. What was painted there as plain shapes is covered by drawings that can be read from a metre or two. Name strips are blank and no badge has a number.

- **City patch** (both sleeves): navy with a silver edge and a fine line inside it, a low arch over two scooped shoulders and a shallow point below. POLICE round the top, a gold star with rays over green hills, a white stone bridge of arches over a blue river, and CITY between two stars.
- **City badge**: of cloth, on the vest, with a small POLICE under it and a name strip across from it. A silver oval with a small gold star at its head, POLICE on a gold panel, a gold star over the bridge, OFFICER on a gold ribbon whose tails run past the oval, and two leaves with a star at the foot. Shirt, trousers and vest are the same dark navy. Across the back stands POLICE, and nothing else.
- **County patch** (both sleeves): black with an old gold edge and a fine line inside it, a gable above and a point below. SHERIFF in gold, COUNTY in white, the deputy's star over a ribbon in blue, white and red with small stars, and TEXAS.
- **County badge**: a gold star with a ball on each of its five points and short rays between them; DEPUTY SHERIFF on a black ring round a plain star on blue. A black name tape across from it. Tan shirt, black trousers, black leather without brass.
- **State patch** (both sleeves): a red shield with three points above and one below, a black edge and a fine gold line. STATE TROOPER on a yellow scroll, a gold star with rays, a sprig of bluebonnets on each side, and TEXAS.
- **State badge**: round and silver, its rim scalloped like a concho on a saddle: STATE TROOPER and TEXAS round it, and a plain star with rays on blue enamel.
- **The rest of the trooper**: tan shirt, plain blue tie, taupe trousers with a blue stripe piped in red, shoulder straps the same, silver buckle and name bar, black boots, and an off-white felt hat.
- **No seal, and nothing near one.** A star with a branch on each side that closes into a ring is the state's seal. None of these has that.
- **How they are drawn.** `src/insignia.ts` draws them all once, on one sheet of 272 by 424 texels in five bits a colour: 308 kB with its smaller levels, 395 kB with the campus police's. The outline of a badge is in the sheet, that of a patch is cut by the shader. The shader also draws the edges, the straps, the stripe and the name strips, and reads the sheet once a pixel. Everyone out of uniform skips it at one test. The two short sleeves stopped where a patch begins, so the vertex shader lets them down to the elbow.
- **What would need new bodies or sheets**: the city's tasers and caps; a deputy's vest; pocket flaps and shoulder straps with any thickness; the crease of a real cattleman hat.
- **From afar** the trooper has a pale hat and long sleeves; patches are too small to see.

### Cameras, radios and microphones

Each of the four forces wears a body camera, a radio, its microphone and the cord between the two. The forces are the game's own, in the Texas style; what they carry and where they wear it is what is usual, worked out from photographs of officers at work, which were looked at only. `pipeline/infected/gear.mjs` models it all in centimetres, by eye. No maker's name or mark is on any of it. Left and right are the wearer's.

| | Camera | Microphone | Radio | Cord |
| --- | --- | --- | --- | --- |
| **City**, on the vest | the box, mid chest under the small POLICE | on the vest's edge at the left shoulder, tipped outward, cord end up | in a cloth pouch at the left ribs | out over the point of the shoulder, down the armhole, under the arm |
| **County**, on the shirt | the box, over the inner half of the right pocket | upright on the buttons, leaning to the right, cord end down | in a leather holder on the belt, at the left hip toward the back | smooth down the front, coiled from above the belt, along it to the hip |
| **State**, on the shirt | the slab, on the left pocket under the badge | flat on the right shoulder strap, orange button toward the arm | the same | over the shoulder and down the back |
| **Campus**, on the shirt | the box, on the belt between buckle and holster | upright on the left shoulder, cord end down | the same | past the badge's outer edge, down outside the left pocket, along the belt to the hip |

- **The box**: 9.7 by 6.6 by 3.1 cm with cut corners, a lens near the top, one big round button in a groove, three small lamps that are off, side buttons and a dark mount. After [the maker's front view](https://a.storyblok.com/f/133181/2576x1884/f33ec40d7f/axon_2023_axonbody4-product-2-2576x1884.png), [its manual](https://www.manualslib.com/manual/3342629/Axon-Body-4.html) and the [size of the model before](https://www.dhs.gov/sites/default/files/2024-02/24_02_29_st_bodyworncamerasmsr_1.pdf).
- **The slab**: 9.9 by 6.2 by 2.8 cm with rounded edges, a dark lamp along the top, a round lens below it, a big upright ribbed button, ribs down both sides, a small display on top and a flat mount that shows a centimetre at each side. Its sizes were judged from a photograph.
- **Radio and microphone**: a radio of 14 cm with two knobs, an orange button, a small display and a whip; and a microphone with a slotted grille, a display, an orange button and a bar to talk. After the makers' pages for [the microphone](https://www.motorolasolutions.com/en_xu/products/impres/hmn4104.html) and [the radio](https://www.motorolasolutions.com/content/dam/msi/docs/products/apx/apx_8000_na_data_sheet.pdf).
- **Cord**: smooth wire that goes over into an open spring 1.6 cm across, wound from 2.8 mm wire with 11 mm from turn to turn. Each stretch goes two turns into the next, so no gap can show where they meet. `lay` lets its path down onto what is under it until it touches, or hangs a little slack. At the city's and the trooper's shoulder it keeps low and well out: the head of a walker with a broken neck comes down there.
- **Not certain**: everyone wears these things a little differently, and each arrangement here is put together from several pictures. The trooper's tie together with a camera is a pairing of our own. The four share one radio and one microphone, and which models they are was judged by eye.
- **What is alike is built once.** The box (three wearers), the microphone and the radio (four) and the holder (three) are in the file once each, with where each body has them. `readBodies` in `src/infected.ts` moves a copy into place and joins it to the body. The four sets take 144 kB of the file; without sharing they would take 230 kB.
- **What it costs.** 4,300 to 4,800 triangles on a full body, more than half of them the cord's, and 1,120 to 1,230 on the phones', and not one draw, sheet or shader more. All four sets add 150 kB to the download and 186 kB of corners to a phone's memory. Each material is a part of the body like its shirt or its belt, so its colour and roughness are one row of the table every body already has (`gear` in `src/infected.ts`). Its texture coordinates, which it has no use for, carry how worn an edge is and how much sky a corner sees.
- **Two forces in one body.** The campus police are in the trooper's body, which has both sets of gear. The trooper's own things come first in its list of triangles, then what both share, then the campus officer's, so each is drawn as one run that leaves the other's out.
- **How it keeps still.** Everything hangs wholly from the one bone of what it lies on, the spine's on a chest and the hips' on a belt, so no pose can stretch it. Only a cord from a chest to a belt has both, shared as the shirt under it is, so the coil opens and closes at the waist as he bends. By an armpit it follows the cloth a little, or a raised arm would close the shirt over it. A microphone on a shoulder turns about its cord out of the way of a raised arm. The reducer never touches any of it, so every body keeps every byte it had.
- **No two alike.** The vertex shader turns each camera and microphone a few degrees about where it hangs, by the body's own number (`hookTexel` in `src/actorLight.ts`). Dust and dried blood fall elsewhere on each.
- **It holds nobody up.** Gear comes after the body's own corners (`bare`), and the contacts with stairs and floors stop there: a dead officer indoors lies on his back or his chest, not on his radio with his head in the air.
- **On phones** the lighter body has a lighter set: the same outlines, lenses, buttons, grille and displays, without screws, side buttons and ridges. There the cord is a plain tube whose turns the shader draws, and beyond a few metres it is one dull line. The distant crowd's plain bodies have none of it.
- **Anyone else** goes without. `tests/infected.test.ts` fails if a piece is lost, doubled or on the wrong force, if it hides a badge, a word or a name strip, if it hangs from another bone, or if a cord would tear, comes apart or lies where a hanging head comes down. `tests/horde-contact.test.ts` fails if a dead officer rests on his gear.

## In the game

`Horde.dress` fetches the files behind the menu. Until they arrive, if they fail, and in Node, `src/horde.ts` builds the simpler bodies it always had. Other players have bodies of their own ([survivors.md](survivors.md)). The first thirteen bones are the ones the poses, foot contacts and falls already drive. The new bodies add a jaw, hands and fingers (`gesture`). Beyond 15 to 46 m, by quality, the crowd is still one instanced mesh (`src/crowd.ts`), slimmed to match.

`node bench/showroom.mjs` photographs every look, close-ups and a crowd in the built game. `node bench/bodies.mjs <dist> <out> <quality> <scene-hour,...>` stands the same bodies in the same street for two builds, to compare them. `tests/infected.test.ts` checks the packed file, `tests/wreck.test.ts` what is below.

### No two alike

`src/wreck.ts` works out how one of them is broken from its kind and id alone. Every page of a shared run therefore draws the same body without being sent it, and nothing is saved.

- **Height.** Shamblers, runners and crawlers are 0.94 to 1.08 of their kind's size. `build` and `height` in `src/sim.ts` use it too, so a shot lands where the body is drawn.
- **Carriage** (`wear` in `src/infected.ts`): stooped, head hung to a side, thrown back or on the chest, one shoulder dropped, one foot ahead at rest. Which of these goes with the walk, so the distant crowd's clips (`stance`, `slump` in `src/crowd.ts`) lean the same way. An attack takes the whole body over, and so do kneeling and climbing. The dragging, lurching and heavy walks (`src/gaits.ts`) stoop by themselves, so less is added to those. The trunk leans against a hung head, so that the head stays over the feet, where a shot at it counts.
- **What is missing.** Everyone who crawls lacks at least a shin. With no toes to push on, they lie on their thighs. About a sixth of the shamblers lack a forearm or a hand, never on the arm that strikes. The bones of a lost part are drawn to nothing and the shader paints the stump.

### Colour

A look's dyes and one body's own numbers (seed, eyes, losses, wet blood, how thin its arms are) sit in the unused half of its bone texture. The shader (`deadColour` in `src/actorLight.ts`) goes by which part of the body a corner belongs to, not by the dye share in the sheet, whose smaller levels mix cloth into skin.

- Skin is drained of its hue, not of its light, so a face of any tone can be read. Only mouths, wounds and stumps are wet.
- On the sheet's smaller levels pale cloth used to show through the dye as specks. The share is raised there to cover it, one level sooner on phones.
- Faces, eyes and mouths get back a little of any lamp near them, so a hanging head is not black under the headlamp.

### Eyes in the dark

`src/eyeshine.ts` draws every pair that faces the headlamp in one call: dull amber, from about 3 m out to 30 m and fainter with distance, and only where your headlamp is on: at night, in dark lobbies and in parking decks. Milky eyes shine less than black ones, so a body with one of each shows one point brighter than the other. It covers bodies near and far, 24 pairs on Low and up to 64 on High. Low draws without the high-range picture the other levels have, so its eyes are given less light to look the same.

## Attacks

`src/attacks.ts` holds every attack: when it lands, how long the strike takes and three poses (wound up, at the blow, past it). The simulation, the bodies and the sound all read it, so what is seen, heard and felt agree.

| Attack | Who | Lands after |
| --- | --- | --- |
| Overhead claw, two-handed grab with a bite, wide swipe | shamblers | 0.54–0.62 s |
| Leap from up to 1.8 m away, claw at a run | runners | 0.38–0.42 s |
| Snatch along the ground at the ankles | crawlers | 0.56 s |
| Both fists overhead, slow swipe | heavies | 0.68–0.76 s |

- **Whose.** The attack, the leading hand and a few hundredths of a second either way come from the body's id. A group is out of step, and every page of a shared run shows the same thing without being sent it.
- **Landing.** `Zombie.attack` counts down as it always did. `Zombie.blow` is set while the blow is still to come. When it is due, whoever is in reach is hurt (`land` in `src/sim.ts`); if nobody is, it misses. The time from one blow to the next and the damage are as before, so standing still costs the same.
- **Avoiding it.** Stepping back in time is enough. A runner closes in as it leaps, so it takes a quicker step or a sprint. A shot or a knock during the wind-up breaks it off. A heavy stops only for what makes it stagger.
- **Vehicles.** A parked one is struck when the blow arrives. One going by faster than 3 m/s is struck at once.
- **Drawing.** `hurl` in `src/horde.ts` lays the attack over the walk: feet, trunk, head, jaw, hands and fingers. The distant crowd has a clip each for the claw, the leap and the snatch, timed to the individual's own blow.
- **A friend's page** shows attacks ahead by as much as it shows the infected themselves, so stepping out of the way on their own screen works.

`node bench/attacks.mjs <out.jpg|out.mp4> <acts.json>` draws any of them as a strip or a film without the game. `tests/attacks.test.ts` covers the timing, the reach, interruptions, damage and old saves.
