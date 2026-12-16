# Building js/game.js

    npm install three@0.187.0 esbuild
    npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=../js/game.js

# Skeletons and motion clips (Blender)

`blender/rex_build.py`, `blender/trike_build.py` and `blender/species_build.py` rig a static model and key all
its clips, then export a glTF file. They run headless with the Blender Python module (bpy), from the `source`
folder, with the static models in `raw/` (`rex.glb`, `trike.glb`, `edmonto.glb`, `ankylo.glb`, `pachy.glb`):

    pip install bpy numpy scipy pillow
    python3 blender/rex_build.py                 # writes raw/rex_anim.glb
    python3 blender/trike_build.py               # writes raw/trike_anim.glb
    python3 blender/species_build.py edmonto     # also ankylo, pachy

`species_build.py` holds the skeleton measurements of Edmontosaurus, Ankylosaurus and Pachycephalosaurus and
their own clips (Edmontosaurus rises onto its hind legs to run, Ankylosaurus swings its tail club,
Pachycephalosaurus rams with its dome).

- `rig_lib.py`: straightens a model posed in a curve, finds the legs, builds the bones (joint heights and bone
  lengths given per species after published skeletons), skins the mesh; for the Tyrannosaurus it also opens
  the mouth along the lip line and builds palate, mouth floor, throat, tongue and teeth with a jaw bone.
- `anim_lib.py`: the foot solver (ball of the foot, metatarsus angle, toe pitch, two-bone knee) and the step curves.
- `gaits.py`: walking and running cycles for two and four legs; the body height comes from the leg length.
- `theropod_clips.py`, `quad_clips.py`: clips that do not travel (idle, roar, graze, alert, attack, death).

The exported files are resampled and their textures converted to WebP before they go to `assets/models/`.
