# The infected

Up close, the infected are thirteen bodies sculpted, dressed and painted by the scripts in `pipeline/infected/`, and loaded from `public/models/infected/`. Each of the 24 looks in `src/horde.ts` is one of those bodies in its own dyes (`src/infected.ts`): passers-by in hooded tops, T-shirts, polo shirts and office clothes, a runner, a starved man in rags, hospital staff, road crew, an Austin police officer, an Austin firefighter, a guardsman, a Travis County deputy and a state trooper.

- **Sculpt** (`sdf.py`, `anatomy.py`): bodies and heads are signed distance fields on the game's own bind skeleton: ribs, collarbones, tendons, half-curled fingers, eye sockets with lids, a mouth with gums and separate teeth. The six heads follow the landmarks of the six generated, fictional faces on `public/surfaces/cast.ktx2`. Wounds are cut into the same field.
- **Clothes** (`dress.py`): each garment is cut from the body's field with its own ease, then draped over the body with Blender's cloth simulation, torn over the wounds and turned in at every hem. Collars, armour, vests, helmets, belts, shoes and hair are built around the result. The arms are swung out while the cloth falls and back down before export.
- **Reduce, unwrap, bake** (`build.py`): each part is reduced for the game (14,000 to 21,000 triangles a body), unwrapped onto one sheet, and the full sculpt's relief, occlusion and position are baked onto it.
- **Paint** (`paint.py`): colour comes from where each texel sits on the body. Skin projects the face sheet's photographs onto the sculpted head, then drains, bruises and veins it. Cloth has seams, plackets, pockets, stitching, wear, dust and blood that runs down from the wounds and the mouth. The colour sheet's alpha is how much a look's dye tints a texel; the normal sheet's alpha is roughness.
- **Pack** (`export.py`, `pack.mjs`): one meshopt-compressed file holds every body at two levels, and each sheet becomes KTX2. Phones and the two lower qualities use the lighter bodies and skip each sheet's largest level.

Three of them have a post (`src/posts.ts`): county deputies at the Blackwell-Thurman Criminal Justice Center, the Sweatt courthouse and the Civil and Family Courts Facility, state troopers at the Capitol, and Austin police anywhere else, thickest at their headquarters on East Eighth. Their uniforms follow news and public-domain photographs of the real ones; badges and patches are plain shapes, not copies.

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

## In the game

`Horde.dress` fetches the files behind the menu. Until they arrive, if they fail, and in Node, `src/horde.ts` builds the simpler bodies it always had. Other players have bodies of their own ([survivors.md](survivors.md)). The first thirteen bones are the ones the poses, foot contacts and falls already drive. The new bodies add a jaw, hands and fingers (`gesture`), and a bearing of each one's own: a dead arm, a hunch, a lolling head, arms held out. Beyond 15 to 46 m, by quality, the crowd is still one instanced mesh (`src/crowd.ts`), slimmed to match.

`node bench/showroom.mjs` photographs every look, close-ups and a crowd in the built game. `tests/infected.test.ts` checks the packed file.
