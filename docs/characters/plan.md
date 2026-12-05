# Characters: real skeletons and natural movement

The owner (2026-12-04): the characters still look "weird, jittery, bits stretch, have sharp edges or are see-through or
not natural". Use higher-detail models where possible, keep them on phones, and show people far away in full detail
when you scope in on them. This is the plan, and where the Ronnie trial (2.31.x) got to.

## What was wrong (the old path, still used by everyone but Ronnie)

`js/ragdoll.js` skins each scan itself when it loads: 11 rigid part bones (hips, chest, head, upper and lower arms and
legs) plus a few extra bones for hands, fingers and feet, each vertex given to the nearest part with a short blend.
With so few bones and no in-between ones:

- **Stretching and tears:** a vertex between two parts that turn a lot (crotch, armpit, elbow, knee) is pulled two
  ways: the shorts tear at the crotch, sleeves fan out into jagged fins, shoulders spike up when the arm lifts.
- **Sharp edges:** the chest is one rigid block, so a bending spine makes a crease at the waist, and the neck folds.
- **Candy-wrapper wrists and elbows:** the whole forearm twists at once.
- **See-through bits:** a torn or folded patch turns its back face to the camera (the material only draws front faces).
- **Jitter:** the bones follow the physics bodies directly, so every small physics correction shows.

## Sources (all free to use and ship; credited in `assets/models/CREDITS.md`)

| What | Where | Licence |
| --- | --- | --- |
| Idle, walk, jog, sprint | Quaternius' Universal Animation Library (standard), glTF mirror `J-Ponzo/gltf-universal-animation-library` | CC0 |
| Eat (hand to mouth) | CMU mocap 13_09 "drink soda", cgspeed BVH (`una-dinosauria/cmu-mocap`) | free for commercial use |
| Throw (overhand) | CMU mocap 34_01, mirrored to the right hand | free for commercial use |

Not used: Mixamo (left out on purpose: an Adobe account's download whose files may not be shared on their own), and
anything non-commercial.

**Higher-detail scans:** none exist. Every squad model in the git history is the same scan at the same detail (the
history holds re-textures and re-decimations of one source per person). More detail would need a new scan of the person.
The scans we have are drawn at full detail on phones already (the HIGH tier shows the model as it is at any distance).

## The pipeline (`tools/rig/`)

1. **Joints** (`tools/rig/chars.json`): each character's joint positions in the game's frame (metres, Y up, facing +Z),
   measured off the scan (`rig_character.py <who> --measure` prints the cross-sections to check them).
2. **Rig** (`python3 tools/rig/rig_character.py <who>`, Blender's `bpy`): the scan is welded (a copy, for weighting
   only), a 32-bone humanoid skeleton is built (the 11 game parts and the existing extras, plus spine_01/02, neck,
   clavicles, upper-arm, forearm and thigh twist bones and toes), and Blender's heat weighting gives smooth weights.
   Then joint fixes the heat weights get wrong on a broad body: the belly never goes to the thighs (above the crease),
   the chest's sides never to the arms (inside the armpit), the head is rigid above the jaw with a short blend to the
   neck, the middle finger is split from its neighbours (its joining triangles cut), and every vertex gets at most four
   bones, normalised. Written as a skinned glb (`<who>_rig.glb`, 8-bit weights, the skeleton in `extras.rig`).
3. **Motion** (`python3 -I tools/rig/retarget.py <UAL .gltf> <CMU data folder>`): every source starts from a T-pose and
   the game's bind is a T-pose, so each part's turn is the source bone's turn away from its own T-pose, after lining the
   game's limb up with the source's: `Q(t) = W_src(t) W_src(T)^-1 A`. The clip's heading is taken out, hands are
   relative to the forearm, the hips' offset is scaled by leg length. Out: `assets/anim/clips.json` (30 fps).

## The runtime (`js/rig.js`)

- **Same ragdoll, better skin:** a model with `extras.rig` keeps the ragdoll's 11 physics parts (so every pose, emote,
  attack, seat and ragdoll fall works unchanged), and the 21 extra bones are worked out from them each frame:
  in-between bones (spine, neck) are a share of the turn between their neighbours about the joint, twist bones keep part
  of the twist (swing-twist), clavicles ride the chest, toes stay flat when the heel lifts.
- **Clips with blending:** a `THREE.AnimationMixer` layer (`ClipLayer`) on the chest, head and arms: idle, walk, jog and
  run weighted by speed, the walk's time locked to the gait's footfalls (so it never drifts off the feet), one-shot
  eat and throw on top. Legs stay with `js/gait.js` (feet planted in the world with two-bone IK: no foot sliding).
  Eating blends the clip with an IK reach to the mouth, elbow out round the belly.
- **Throws are shared:** the `swing` message carries `k: 'throw'`, so other players see the thrown clip too.
- **Jitter:** bones come from the posed parts (animation plus damped physics), the in-between bones are smooth functions
  of them, and the IK is eased frame to frame; `tests/rig.test.mjs` measures it.
- **Detail by size on screen** (`js/quality.js` `updateLods`): the level of detail is picked from distance times the
  zoom (a narrower view: a scope or aimed sights), so a person seen through a scope gets the near model on the frame
  the scope comes up. Wide views (60 degrees or more, every headset) are as before.
- **Ragdoll:** unchanged physics; the new skeleton follows it, so falls bend smoothly at the waist and neck.

## The trial and rollout

- `sessionStorage rs_rig = '1'` turns the rigged model on for anyone with one, `'0'` off (the old path), whatever the
  default. A character's def in `js/squad.js` has `rig: { on, model, bind }`.
- Ronnie first (`assets/squad/ronnie_rig.glb`), on by default from 2.31.x. Measured by `tests/rig.test.mjs` on an upright
  phone (old body -> rigged): skin torn (pulled past 2.5x, as seen) 3-9% -> 0.3-1.2% standing to running, 13% -> 2.7%
  in a ragdoll fall; inside of the skin showing 0.4-0.7% -> 0.1-0.2%; bone jitter walking 2.6mm -> 2.3mm (the feet
  landing). The sheets show the crotch tear, sleeve fins and shoulder spikes gone. Left: a few small stretched patches
  at the side of the chest and the front of the shorts in big turns.
- Next, per character: add their joints to `chars.json`, run `rig_character.py`, add `rig` to their def, check the
  sheets and `tests/rig.test.mjs`. Not rolled out to anyone else yet (the owner's call).

## The detailed rig (2.31.197, Ronnie)

- `tools/rig/detail.py` builds `assets/squad/ronnie_rig.glb` from the 32-bone trial: 32 driving bones plus 877 skin bones
  laid over the surface (rings round every limb and the trunk, twist and corrective rings at each joint, armpit and
  deltoid helpers, a face rig: jaw, chins, lips, cheeks, lids, brows, ears; three joints a finger, thumbs, a tongue) =
  913 bones. Skin weights by distance along the surface (geodesic); each skin bone blends its drivers' moves with dual
  quaternions (no candy-wrapper twist, no lost volume), with corrective pushes at elbows, knees, hips and shoulders,
  springs on the soft parts (belly, chest, buttocks, chins, cheeks, shirt hem, shorts, sleeves) and breathing.
- `js/rig.js` `bindSkin`/`syncSkin`/`rigWorld`: about 0.25 ms a body a frame. `rs_rig`: '1' detailed (default),
  '32' the 32-bone trial (`ronnie_rig32.glb`), '0' the old body.
- Measured (`tests/rig.test.mjs`, old -> trial -> detailed): torn skin standing 3.3 -> 0.72 -> 0.21%, walking
  6.1 -> 0.81 -> 0.27%, turning 8.0 -> 1.15 -> 0.69%, eating 4.5 -> 0.88 -> 0.55%, a fall 12 -> 2.75 -> about 2%;
  inside showing 0.4-0.7 -> 0.12-0.21 -> 0.08-0.14%; worst stretch 12-54x (trial) -> 5-13x; skin shake walking
  (99% of points) 3.39 -> 3.02 -> 2.81 mm. `tests/rigdetail.test.mjs` checks the principles (breathing, follow-through,
  the jaw opening before the food, the fist, the elbow corrective, the cost) and fails on the trial (`RIGDETAIL=32`).
- Left to do: the rest of the squad (each needs `chars.json` joints, `rig_character.py`, then `detail.py`); the get-up
  through key poses; the head's turn lagging the chest's (waits on S&D's aim); an exploded sheet of the rebuilt body
  (`tools/rig/exploded.mjs --rig` groups the skin bones wrongly still); the elbow panel of `tools/rig/bend.mjs` (the
  'anim' mode's hand targets straighten the arm again).
