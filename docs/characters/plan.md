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
- Left to do: the get-up through key poses; the head's turn lagging the chest's (waits on S&D's aim).

## The rest of the squad (from 2.31.199)

- Per character: `python3 tools/rig/autojoints.py <who> '<modelBody.bind json>' --write` (joints from the scan's
  cross-sections: arm centre line, hand by length, legs between both sides, the ball of the foot 72% heel to toe as
  gait.js has it), `python3 tools/rig/detail.py <who>`, `node tools/rig/squadbind.mjs <who>` (def.rig in squad.js; the
  bind gets `kneeX`/`ankX` so the ragdoll's legs run along a scan stood feet apart), then
  `RIG_WHO=<who> node run.mjs rig.test` (against the old body: less torn and less inside showing in every pose, driving
  bones under 3 mm of shake, the skin's average shake lower) and `node tools/rig/exploded.mjs <dir> <who> --rig`.
- detail.py carries Ronnie's trunk and face heights over by each character's joints (crotch to neck; the face by the
  head's size).
- 2.31.199: Connor (802 bones) and Ethan (829). Old -> detailed, torn skin: Connor walking 6.4 -> 1.2%, running
  9.5 -> 0.8%, a fall 15.5 -> 2.3%; Ethan walking 4.4 -> 0.6%, running 8.1 -> 0.35%, a fall 11.9 -> 2.8%. Inside showing
  0.14-0.40% -> 0.04-0.15%. Worst stretch 45-310x -> 6-12x.
- A 12-player room (`?devmp=11`) on the shop (the busiest map), phone, 2.31.199 (Connor and Ethan among the 11 bots):
  graphics memory peak 316-428 MB with the rig on, 305-395 MB with it off (`rs_rig=0`): the same textures per body
  (1024 packed skin, 1024 normal map), the peak swings with how many bots have been drawn yet. Sim + draw per frame
  p50 5.7-6.9 ms on vs 4.8-5.9 ms off (about 0.2-0.3 ms a rigged body). With all 12 rigged that is ~3 ms more on this
  machine: before the arms-down batch, skip the skin bones' springs and face for bodies out of view (frustum from the
  last frame with a margin, and the shadow camera), never their detail when seen.
- 2.31.203, bodies out of view (`js/rig.js` `hookSkin`/`workSkin`): the skin bones are worked out lazily, by whatever
  is about to draw the body (three.js's skeleton update, the mesh's onBeforeRender/onBeforeShadow), so a body nothing
  draws costs only its 32 driving bones; one only the shadow pass draws (out of view, three.js draws the view first)
  skips the face and springs; any view, the scope or the other eye works it out in full from that frame's pose. Springs
  restart where the skin is when it comes back (0 mm jump). Also faster per body: the blend packed by driver count
  (no empty slots), the face/breath state once a frame, and the skin bones' GPU matrices written straight from their
  matrix (their bind is a plain move) instead of three.js's 4x4 product (skeleton update 0.029 -> 0.015 ms).
  Per rigged body, phone page, quiet: ~0.075 ms skin + 0.015 ms skeleton = ~0.09 ms, so 11 rigged others in view
  ~1.0 ms, out of view 0. `?devmp=11` turning on the spot in the shop: 1.3 bodies worked out a frame, 0.32 ms; the
  garden (sun shadows, all in its shadow camera): 4.4 full + 5.7 shadow-only a frame. (This test machine runs those
  rooms at 1-3 fps under swiftshader with other agents' tests, so the in-room ms are 2-3x the quiet ones, and the
  springs do 8 substeps a frame at dt 1/15 instead of 2.) `tests/rigview.test.mjs`; `rs_rigall=1` works every body
  out every frame (rig and rigdetail tests); `rs_fakechars=connor,ethan` makes the `?devmp` bots play those.
- The 1% knee allowance (`tests/rig.test.mjs` `SHAKE_1PC`: the shakiest 1% of skin points may be 1.1x the old body's): Connor, and Ronnie from 2.31.209 (below).
- Ben (2.31.208, 810 bones): his toe shake was the lifting-foot jump above; his skin's shake round the right knee
  (99% of points 3.86 vs 3.21 mm) was another: a stretched trailing leg's lift point was pulled into reach of the hips
  as if they weren't lowered for it, so the foot jumped ~50 mm the frame it lifted. gait.js now measures that reach from
  the hips as low as they'll still be that frame (`dropMin`). Skin shake walking 3.02 -> 2.10 mm (old -> detailed; the
  old body's feet shake less too), torn walking 5.7 -> 0.55%, running 8.3 -> 0.22%, a fall 18.5 -> 3.5%, inside showing
  0.22-0.83% -> 0.08-0.28%, worst stretch 100-150x -> 6-14x.
- 2.31.206: the toes' shake was gait.js, not the rig: a foot lifting off took its swing's start from the hips as they
  were before the frame moved them, so the ankle jumped up to 75 mm in one frame (and the toes, furthest out, the
  most). The start is now taken from the hips as this frame's swing has them (still within the leg's reach). The right
  toe walking: Chloe 3.9 -> 1.9 mm, Alfie 3.7 -> 1.9, Aidan W 3.5 -> 1.8 (limit 3); the old bodies' feet shake less
  too. Chloe (841 bones) and Alfie (840) rebuilt. Old -> detailed, torn skin: Chloe walking 2.2 -> 0.05%, running
  4.8 -> 0.10%, a fall 10.6 -> 0.4%; Alfie walking 2.7 -> 0.05%, running 6.0 -> 0.15%, a fall 10.6 -> 0.6%. Inside
  showing 0.16-0.51% -> 0.02-0.15%. Worst stretch 40-300x -> 3-9x. Skin shake walking (99% of points) Chloe 4.95 ->
  4.43 mm, Alfie 3.73 -> 3.21. Neither needs the 1% allowance.
- 2.31.209, Ian (813 bones) and Aidan W (829):
  - Ian's 17x stretch standing was his hands: his scan holds them thumb up, palm forwards, and detail.py laid the finger
    and palm bones across the hand by z (palm down), so the little finger's tip took the middle finger's first joint.
    The hands are now laid out on their own axes (`rig_character.hand_axes`: along = wrist to tip, across = the palm's
    widest spread square to that, its sign towards the thumb, the palm by the cross product), as are the middle finger's
    split and cut (`middle_cut`). His tear eating (1.70%) was his shoulder joint 4 cm in front of his arm's centre line
    (z 0.004 against the arm's -0.04, 2 cm high): moved to [0.22, 1.40, -0.035]. Old -> detailed, torn skin: standing
    1.8 -> 0.06%, eating 3.7 -> 0.34%, running 8.4 -> 0.45%, a fall 17 -> 2.7%; worst stretch 39-84x -> 3-23x.
  - Aidan W's inside showing throwing (0.08-0.10% against 0.05-0.06%) was his chest spring (2 cm of give, made for
    Ronnie's) swinging into a fold at the front of his left shoulder in the throw (`RIG_WHERE=1` now names the skin
    bones whose inside shows). chars.json can now carry a character's own springs (`soft`); his chest has 5 mm.
    Throwing 0.05 = 0.05%; torn walking 3.9 -> 0.08%, a fall 10 -> 0.8%.
  - Walking shake (everyone's, gait.js): a foot that lifted off stretched had the hips rise at full speed at once (the
    leg went straight, then snapped bent a few frames in: the knee jumped 45 mm in a frame), the hips stopped rising
    dead (a corner in every bone's path), and the lifting foot was taken from hips 2 cm higher than they were (a 2 cm
    jump). Now a just-lifted foot counts in the hips' lowering early in its swing, the hips' rise speeds up at most
    8 m/s/s and eases into where it settles, and the lift is taken from where the hips are. Skin shake walking (99% of
    points) fell from 2.1-4.4 mm to 1.1-1.5 mm, the average from ~1.3 to ~0.35 mm, old bodies and rebuilt ones alike.
    `tests/rig.test.mjs` now also checks the shakiest 1% under 2 mm (it failed for every body before).
  - At that floor what's left is each body's hips' path, which differs by its legs (old 0.24, rebuilt 0.25 mm): the
    average gets 2% of room against the old body. The 1% allowance (`SHAKE_1PC`): Ronnie (1.50 vs his trial's
    1.48 mm) and Connor (1.50 vs 1.49); everyone else's shakiest 1% is no more than their old body's.
- `locomotion` (2.31.209, docs/wiki/problems.md): the upper-thigh count was a test bug (skin bones read as parts); the
  fat sprint's arms swinging with the legs was real: the clips' arms are now timed to gait.js's arm phase.
- Arms down (Harry, Aidan, Noah, Oliver, Dylan) and arms forward (Lewis), 2026-12-05: the tools take them, none
  released yet. Joints for all six are in chars.json (`autojoints.py` `arm_any_pose`). Hands are laid out on their own
  axes (`hand_axes`); the arm rings, correctives and armpit on the arm's own "up" (`detail.py` `arm_up`).
  - The arm and the side it lies against (`rig_character.arms_apart`): by facing within the arm's thickness of its
    centre line (skin facing away is the arm's, facing it the body's); further out, below the armpit, the arm's bones
    only where heat gave the arm most (heat leaked the hand's bones 14 cm down the thigh); skin past the finger tips
    never counts towards the arm's thickness (Harry's tip read as 14 cm thick). Nothing smoothed across where they
    touch (`arm_seam`, in the 32-bone smoothing and detail.py's surface).
  - The join (`arm_caps`, `fill_patches`): the triangles joining arm and side are cut from 5 cm below the shoulder
    joint down (the armpit's stretched 2.5x in the stand at 12 cm), and each side is rebuilt where it was open (a
    scanned arm pressed against the side has no skin facing the body: none over 60 degrees round Harry's arm). Each
    part's skin is laid out round its centre line (arm: shoulder-elbow-wrist; thigh: hip-knee, where the hand lay;
    the sides: round the body's middle, hips to above the armpits), 1.5 cm x 15 (7.5) degree cells; a cell is open if
    no outward-facing skin is in it, or the skin's edge runs through it (a slit thinner than a cell). Each row's shape
    is a smooth curve through its skin's radius all round (3 harmonics: an ellipse and a bit), the patch follows it
    over the opening and a cell past it, 1.5% under, carried as the skin it's joined to (detail.py joins each patch
    point to the nearest point of that part's own skin, so the skin weights carry on smoothly).
  - Tried and dropped: the cut triangles put back carried by each side (stood off like fins, their inside showing),
    walls in to the centre line (stretched, inside out), a liner under the whole side, dropping skin that faces in.
  - Harry before 2.31.211 (845 bones): beat his old body everywhere, but the inside showed on 0.52-0.81% (strict limit
    0.40%). Looked at with `RIG_TRIS=<file prefix>` (with `RIG_WHERE=1`: each pose's triangles whose inside shows, the torn
    ones and the posed points, as JSON, for cross-sections of the scan in its own space), it was five things:
    1. strips of the side's skin left standing outside the patch where the arm had lain (open at their edge, the patch
       under them, their back open to view from behind): the edges the cuts opened are now turned under like a hem,
       2.5 cm towards the part's own centre line (`rig_character.hems`, never an edge from arm to side, each hem point
       moving exactly as the edge point it hangs from: detail.py copies its weights);
    2. flaps (skin over a patch not facing out of its part, nor along it) dropped, and the opening patched again (`FLAPS`,
       never at the crotch); each patch cell's depth from the skin round it (a smooth fill from the skin's cells,
       `PATCH_DEPTH`), and an edge that stands out has the side's patch come up to meet it (`PATCH_EDGE`), only from
       12 cm below the shoulder down (`LIP_BELOW`: above that, the armpit tore eating);
    3. the back behind the armpit, which heat gave the upper arm, folding as the arm came forwards: the trunk's now
       (`TRUNK_OWN`), as is skin on the body's side of the arm further from its line than the arm's own skin
       (`SIDE_FAR`: the back of his waist behind the forearm was the forearm's);
    4. detail.py let a point next to the cut take a skin bone from across it (and a point out of every bone's reach took
       the nearest by straight distance): below the armpit, arm points take only the arm's skin bones and the side's
       only the side's (`ARM_SPLIT`);
    5. the fingers' sides that the middle finger's cut opens, seen end on as his hands hang: turned under 4 mm
       (`FINGER_HEM`).
    All of it applies to arms-down scans only (`is_tpose`): the T-posed bodies are built as before. Each setting is at
    the top of rig_character.py and can be set from the environment to try another value. Also his elbow joint 1.5 cm
    further back (z -0.035, the arm's middle): the back of the elbow tore less eating.
  - 2.31.211, Harry released (841 bones). Old body -> rebuilt, torn: standing 0.1-0.4 -> 0.08%, walking 0.85 -> 0.11%,
    running 7.3 -> 1.07%, turning 3.9 -> 0.9%, eating 2.7-3.2 -> 1.46% (the limit is 1.5%), throwing 3.3 -> 0.33%, a fall
    6.6-14 -> 1.0-1.7%; inside showing 0.70 -> 0.10%, 1.14 -> 0.11%, 1.77 -> 0.39% (running: the limit is 0.40%),
    0.73 -> 0.10%, 1.06 -> 0.11%, 1.5 -> 0.16%, 1.4 -> 0.2%; worst stretch 21-520x -> 3-7x. Close to the limits: running's
    inside (his ring finger's tip and the front of his left armpit) and eating's tear (the back of his right shoulder).
  - 2026-12-06, the arms-down tools' second pass (Dylan and Oliver released 2.31.222):
    1. Joints: Dylan's, Noah's, Oliver's and Aidan's arm joints were off the arm's middle (chars.json: the bind's
       shoulder x kept, z from the arm's centre line; the elbow and wrist on it).
    2. Where arm and side touched (`contact_zone`): arm and body points closer than `CONTACT` (4 cm) and not joined by
       skin within `GEO_MIN` (8 cm), or joined only round a crease (`GEO_RATIO` 1.6 times further along the skin than
       across, and over `GEO_ABS` 2.5 cm), and `ZONE_R` (5 cm) round them. The arm is cut from the side, patched and its
       flaps dropped only there: an open jacket's front or a collar is the clothes' own shape, not an opening.
    3. A core (`CORE` 0.8 of the skin's radius, up to `CORE_TOP` 6 cm above the shoulder joint): a closed skin inside the
       body's middle, facing out, on the body's own drivers (never an arm's). An opening round the armpit as an arm swings
       shows the body's colour behind it, not the inside of the far side.
    4. Each patch backed (`BACK`: 2 mm under it, facing in, going exactly as its patch): a patch left standing in the
       air once the arm comes away shows skin from behind, not its inside.
    5. The side's patch kept out of the arm (`CLAMP_ARM`: a capsule 0.9 of the arm's radius) and under any skin facing
       out over it (`UNDER`: 4 mm; `UNDER_TAGS` sides). The chest's curve into the armpit ran out past the skin and
       showed on top of it (patches seen at rest from round about: 3.6% -> 2.0% of Oliver).
    6. Pictures: a patch point takes the texture where its part's own skin (before any cut) is nearest it (`UV_PROJ`),
       and a new triangle across a texture seam keeps the island two of its corners are in, its third corner's picture
       found in that island (one flat colour only when all three differ). Oliver's chest lost its smear.
    7. Weights: no arm owns the chest's back or front in from half the shoulder's x (blended out to 0.7: `MED_X0`,
       `MED_X`). Dylan's back 8 cm from his spine went with his upper arm and folded at the spine in a fall (0.44%
       inside, run to run); after it 0.21-0.22%, and his eating tear 1.3 -> 0.8%.
    Tried and dropped: leaving out patch cells over 3 cm from any skin (the deep ones were hiding the inside behind an
    opening: everything got worse), a winding-number test for them (the body's skin is open at the arms: no help),
    easing the correctives' bend in js/rig.js (35 ms: Noah's shake didn't change at all).
    Looking: `PATCH_DEBUG=1`, `PATCH_ONLY=sides|arm|thigh` (one grid's patches alone), `RIG_DUMP=<file.npz>` (every
    point as made with its kind (-1 scan, 0 crotch cap, 4 patch, 5 hem, 6 cut, 7 core, 8 back), weights, texture).
  - 2.31.222, Dylan (860 bones) and Oliver (861) released. Old body -> rebuilt, torn: Dylan standing 1.2 -> 0.11%,
    walking 4.9 -> 0.38%, running 8.0 -> 0.23%, turning 4.8 -> 0.6%, eating 5.0-5.5 -> 0.8%, throwing 6.0 -> 0.4-0.6%,
    a fall 11-12 -> 0.8-1.4%; inside 0.4-0.8 -> 0.08-0.22%. Oliver standing 0.5-0.6 -> 0.15%, walking 3.4 -> 0.26%,
    running 6.6 -> 0.33%, turning 3.5 -> 0.2-0.4%, eating 1.5-1.8 -> 0.65%, throwing 3.5-3.7 -> 0.46%, a fall 10 ->
    0.95%; inside 0.7-1.7 -> 0.10-0.25%. Skin shake walking (99% of points) Dylan 1.26 -> 1.12 mm, Oliver 1.25 -> 1.14.
  - 2.31.223, Noah (828 bones) released. His walking shake was the last check: a mid-shin ring bone carried 4.5% of
    the thigh (from the drivers' averaging, `SMOOTH_C`), so it swung with the thigh's every wobble 13 cm under the knee
    (found with a list of the worst-shaking skin points, their bones and weights). `drv_min` in chars.json (detail.py:
    a ring bone drops a driver under it; default 1%, Noah's 5%) took his 99% shake 1.39 -> 1.36 mm (old body 1.37).
    Old body -> rebuilt, torn: standing 1.8 -> 0.44%, walking 4.3 -> 0.47%, running 8.3 -> 1.37%, turning 4.0-4.5 ->
    1.0%, eating 4.4 -> 0.65%, throwing 4.3-4.6 -> 0.8-0.9%, a fall 7.6-9.9 -> 1.4-1.7%; inside 0.3-0.9 -> 0.06-0.28%.
  - 2.31.226, Lewis (852 bones), Aidan (851) and Tommy (764) released.
    - Eating aims the hand at each body's own mouth (main.js `mouth()`: the head's place, 12 cm forward, 10 cm down: the palm just under the lips,
      scaled by height), not a fixed 1.62 m; the tests hold the hand at 1.62 m x height / 1.68. A tall body (Lewis,
      1.91 m) reaches his mouth: eat reach 0.21 against the 0.27 limit.
    - Lewis: old body -> rebuilt, torn: running 5.8 -> 0.4%, eating 2.1 -> 1.33-1.43%, a fall 10 -> 2.7-3.5% (one run in
      seven 4.2%, over the 4% limit: the free ragdoll's flake; Harry's eat with the new aim
      1.41-1.46%, 1.54% in two runs of nine, limit 1.5; his old aim 1.31-1.40: he's due a rebuild, his fall fails at
      2.31.224 too); inside
      0.15-0.30 -> 0.07-0.16%; walking shake 1.31 -> 1.21 mm. `SUB_LEN` 0.05, `MED_X` 1, `HEMS` 0.015.
    - Aidan: big scan triangles split before the weights (`SUB_LEN` 0.05, `SUB_DW` 0.25: only where a long edge spans
      a bend, 24.0k -> 26.3k scan triangles, 35.1k in all; 0.1 gave 40.5k), the shoulder top kept joined in the skin
      bones' weights (`SEAM_TOP` 1), the forearm's share cleared 10 cm up the upper arm (`FA_ABOVE`), and the sides'
      patches and core kept under the shoulder (`SIDES_TOP` 0, `CORE_TOP` 0.04): at the default 7 cm above it his open
      collar read as an opening and its patch showed as white spikes up his neck. Torn: running 5.8 -> 0.3%, turning
      4.7 -> 0.15%, eating 2.8 -> 0.5%, a fall 7.5-9.3 -> 0.1%; inside 1.3-3.6 -> 0.15-0.27%.
    - Tommy (T-posed, an open flannel shirt over a T-shirt): a chars.json entry, his rig in js/tommy.js (`TOMMY_DEF`;
      `rs_rig='0'` still gives the old body). `TPOSE_LOW` 0.08 (the arms' weight off the chest below the armpit),
      `armpit_arm` 0.25, `armpit_reach` 0.1, `ring_share` 0.5 (a ring bone on an arm only where the arm has half the
      point), `blink` 0 (his eyes are separate pieces: they ride rigid face bones, detail.py "pieces"). The shirt's
      cloth that the scan made facing in (collar, hem, sleeves) is lined (`LINING` 0.2: a turned copy 0.7 mm behind it,
      kind 5 like a hem): without it a fall showed the collar's inside 0.45% (limit 0.40). Torn: walking 5.3 -> 0.05%,
      running 7.3 -> 0.15%, eating 6.7 -> 0.12%, a fall 9-11 -> 0.6-1.7%; inside 0.3-0.55 -> 0.12-0.36%.
    - smooth_cuts fixes (all three rebuilt with them; the earlier rigs still carry both, a rebuild clears them): a point
      on a texture seam moved onto a join only if each copy of it has the edge to follow (a copy without one kept its
      picture, smearing up to 3.5 cm of texture); merged cut points never span more than `MERGE_SPAN` 1.2 cm (on
      Tommy's coarse back a chain of them along one big triangle's edges was drawn into one point: a star of smeared
      shirt). Harry's shipped rig has a strip of smeared texture across his chest under the hood (2026-12-06; cause not
      checked): rebuild him with these.
  - 2.31.229, the twelve other rigged bodies rebuilt with those fixes (Ronnie, Connor, Ethan, Chloe, Alfie, Ben, Ian,
    Aidan W, Harry, Dylan, Oliver, Noah) and Lewis's shoulders redone. Old body -> rebuilt, per body, in
    `docs/mockups/bodyparts.html` (the Rebuilt lines; every number now from one seeded run, see below).
    - Texture: points smooth_cuts moved whose picture stayed behind, shipped -> rebuilt: 42-98 a body -> 0-9 (Lewis 2,
      already rebuilt). Harry's chest strip was these (94 of them, moved up to 27 mm: a strip of hood-string and letters
      across his chest and down his back); checked by eye front, back and sides against each scan.
    - Arms-down scans (Harry, Dylan, Oliver, Noah, Lewis): `SEAM_TOP` 2, the weights smoothed across the top of the
      shoulder too (the arm and body skin still kept apart below the armpit). A step left in the arm's weight there tore
      as the arm crossed the chest: Lewis's fall 3.6 -> 0.7%, eating 1.35 -> 0.15%; Harry's eat 1.36 -> 0.17% (he had
      1.41-1.54% with the new aim). Lewis also `scap` 0.3 (bones over the shoulder blade, 30% the arm's).
    - `smooth_c` in chars.json (detail.py `SMOOTH_C`, how far round a skin bone its drivers are averaged; default 6 cm):
      wider above the hips only (the legs keep 6 cm: wider there shook Ben's shins past his old body's). 15 cm for the
      T-posed Connor, Ethan, Chloe, Alfie, Ben and Ian, 12 cm for Aidan W, Harry, Dylan, Oliver, Noah and Lewis: falls
      Connor 2.9 -> 1.7%, Ethan 2.8 -> 1.9%, Ben 3.6 -> 1.6% (against their shipped rigs). Ronnie left at 6 cm (12 cm
      cost him standing and turning).
    - Harry: `GEO` 0 (the whole contact zone cut, as before `GEO`: with it the back of his armpits stayed joined and
      standing tore 0.33%, over his old body's 0.14%) and `UNDER_TAGS` sides,arm (the arm's patches kept under the skin
      too: the light-blue sleeve no longer pokes out over his hoodie's side; Dylan, Oliver and Noah the same).
    - The `rig` test is seeded (the page's `Math.random` from the first script, again once all three bodies are loaded,
      with their blink and breath set): every run gives the same numbers, the fall included.
  - The exploded sheet takes `--light` (dark clothes) and `--worn` (clothes left on their parts: Harry is dressed
    head to foot). A scan whose arms already hang has them swung out a little instead of lowered from a T-pose
    (`docs/mockups/bodyparts/harry_rig.png`).

## Smooth cuts (2.31.x, the owner 2026-12-05: the parts' edges were "jagged, sharp")

Each body part used to be whichever triangles' points mostly followed its bones, so the edge between two parts zigzagged
along the scan's triangles (a sawtooth with spikes, plain on the exploded sheets). Now every rigged body's parts are cut
along smooth lines, after the weights are made, in `tools/rig/rig_character.py` `smooth_cuts` (called from `detail.py`;
`recut_glb(<glb>)` cuts a finished rig in place):

- The trunk is cut level: pelvis / belly halfway between the hips and the waist (+3 cm), belly / chest halfway between
  spine 1 and 2. Every other join (neck, shoulders, elbows, wrists, fingers, hips, knees, ankles) is a plane fitted to
  its loop (a robust fit; the shoulder's plane leans 0.35 along the arm). Points near the plane are relabelled to its side.
- Edges that cross the plane are cut: a point already near it is moved onto it (if no triangle gets thin or flips),
  otherwise the edge is split. Cut points close together (4 mm or 30% of an edge) are one point, and one within 3 mm of a
  triangle's other corner is that corner, so no hair-thin triangle is left to be pulled apart.
- A new or moved point takes the blend of its edge's two ends' skin weights, so the body bends exactly as before; the
  joins are seamless (the same points either side). Triangle count +1-3%; bones unchanged.
- The labels ship in the glb: `rig.parts` and `rig.tpart` (one a triangle, base64), on `rag.rig` at runtime; the
  exploded sheets (`tools/rig/exploded.mjs`) use them.
- Checked by `tools/rig/cutcheck.mjs` (sharp turns a metre of join, spikes, slivers) in `tests/rig.test.mjs`: uncut,
  21-46 turns a metre and 440-1000 spikes; cut, 3.5-8.6 and 6-77. The rig test's tearing, inside showing and stretch
  stay as they were (sums over the poses within a few %; Connor, Chloe and Ian a little better, Ben a little worse).
- The fall pose is a free ragdoll and lands differently run to run: Harry's old and new bodies both sometimes show
  0.39-0.46% inside there (limit 0.40%), so a lone fall failure is that, not the cuts.
