# The Gorger model

The Gorger is modelled, rigged and animated in Blender by two scripts, and
loaded by the game from `public/models/gorger/`.

- **Form:** `pipeline/gorger/gorger_form.py` builds the sculpt and its
  procedural surface, and renders front, side, back and low views to judge
  it. It saves `gorger_form.blend`.
  - Body: a skin-modifier skeleton of a hunched giant on gaunt arms and
    digitigrade legs, joined to a metaball hump of fused flesh and voxel
    remeshed into one surface. The surface is displaced for folds and sinew.
  - Bone: ribs breaking through the flanks, a crest of spines, long claws,
    and needle teeth on the skull and its splaying mandibles.
  - Surface: dead grey-olive skin with branching veins. A painted mask puts
    raw flesh at the gut wound and the hump's seams, and blood on the mouth,
    chest and claws.
- **Rig:** `pipeline/gorger/gorger_rig.py` builds the game asset and renders
  key poses to check them.
  - Mesh: the body decimated to about 30k triangles in all. Colour (2048),
    normals (1024) and roughness (512) are baked from the sculpt.
  - Skeleton: spine, neck, head, two jaw bones, arms with hands and fingers,
    and legs with feet. The body is skinned by bone heat. Teeth, claws and
    spines are tied rigidly to the head and jaws, the hands and feet, or the
    spine.
  - Clips: idle, walk (in place, a 1.3 m stride every 32 frames at 30 fps),
    attack, eat and die. The game stretches walk to the ground covered, and
    keeps attack in step with the simulation's swing.
  - Export: separate glTF with JPEG maps, so nothing needs Git LFS.

Run both with Blender 4.5:

```bash
blender -b -P pipeline/gorger/gorger_form.py -- out
blender -b -P pipeline/gorger/gorger_rig.py -- out/gorger_form.blend rig
```

Then copy `rig/gorger.gltf`, `rig/gorger.bin` and the three `rig/*.jpg` maps to
`public/models/gorger/`.
