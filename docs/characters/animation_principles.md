# The 12 principles of animation, for Ronnie Simulator's characters

The owner (2026-12-04): "Research the 12 principles of 3d animation and make sure to include immense detail. I want you to
follow all of these principles ... with the animation of characters in the game with movement and the 3d model themselves."

This file is the research (what each principle is, how it carries into real-time 3D games and rigs), an audit of what the
game does today against each one, and the list of changes. What was built is in `docs/characters/plan.md`.

## Sources

- F. Thomas & O. Johnston, *The Illusion of Life: Disney Animation* (Abbeville, 1981), chapter 3, "The Principles of
  Animation": where the twelve were first written down, as the Disney studio worked them out from the late 1920s to the
  late 1930s.
- J. Lasseter, "Principles of Traditional Animation Applied to 3D Computer Animation", *SIGGRAPH '87, Computer Graphics*
  21(4), 35–44, doi:10.1145/37401.37407 ([PDF](https://www.evl.uic.edu/aej/527/papers/lasseter.pdf),
  [SIGGRAPH history](https://history.siggraph.org/?p=116057),
  [HyperGraph summary](https://education.siggraph.org/static/HyperGraph/animation/character_animation/principles/prin_trad_anim.htm)).
  Lasseter's point: timing, anticipation, staging, follow-through, overlap, exaggeration and secondary action carry over to
  3D unchanged; squash and stretch, slow in and out, arcs, appeal, straight-ahead and pose-to-pose keep their meaning but
  are done differently with a computer.
- L. Kavan, S. Collins, J. Žára, C. O'Sullivan, "Skinning with Dual Quaternions", *I3D 2007*
  ([PDF](https://www.cs.utah.edu/~ladislav/kavan07skinning/kavan07skinning.pdf),
  [page](https://users.cs.utah.edu/~ladislav/kavan07skinning/kavan07skinning.html)), and "Geometric Skinning with
  Approximate Dual Quaternion Blending", *ACM TOG* 27(4), 2008
  ([PDF](https://dcgi.fel.cvut.cz/home/zara/papers/KavanEtAll-TOG08.pdf)): linear blend skinning loses volume and
  collapses into a "candy wrapper" in big twists; dual quaternions blend rigid moves instead of matrices (no collapse, at
  about the same cost), with a slight bulge in big bends as the trade.
- L. Kavan & O. Sorkine, "Elasticity-Inspired Deformers for Character Articulation", *SIGGRAPH Asia 2012*
  ([PDF](https://www-old.cs.utah.edu/~ladislav/kavan12elasticity/kavan12elasticity.pdf)): joint-based deformers that avoid
  both the candy wrapper and the bulge.
- I. Baran & J. Popović, "Automatic Rigging and Animation of 3D Characters" (Pinocchio), *SIGGRAPH 2007*: "bone heat"
  weights, the ones Blender's automatic weights use (`tools/rig/rig_character.py`).
- O. Dionne & M. de Lasa, "Geodesic Voxel Binding for Production Character Meshes", *SCA 2013*: weights from distances
  measured along (or through) the body, so nothing bleeds across a gap between two parts that touch.
- Valve Developer Community, "$jigglebone" ([page](https://developer.valvesoftware.com/wiki/$jigglebone)): spring bones in a
  shipped engine (a stick with a mass at its tip, or a "base spring" that moves the bone's base).
- Epic Games, "Animation Blueprint Spring Controller"
  ([page](https://dev.epicgames.com/documentation/unreal-engine/animation-blueprint-spring-controller-in-unreal-engine)):
  a bone pushed the opposite way to the body's acceleration and damped.
- B. Akyürek et al., "Spring Decomposed Skinning" (preprint,
  [PDF](https://bartuakyurek.github.io/publications/SDS/Spring_Decomposed_Skinning_Preprint.pdf)): helper bones on
  springs added to a skeleton for jiggle.
- Gait numbers already in `js/gait.js` (Winter 1991; Perry & Burnfield 2010; Novacheck 1998; Mann & Hagy 1980; Pontzer et
  al.).

---

## The principles

### 1. Squash and stretch

**What it is.** The most important principle (Thomas & Johnston). A body changes shape as it moves and is hit, but its
**volume stays the same**: a ball squashes flat as it lands and gets wider; it stretches long and thin as it falls fast.
On a face: a cheek squashes up into a smile, the jaw stretches the face long as the mouth drops open. It shows what
something is made of: rigid things barely change, soft things change a lot. The rule that matters is the constant volume:
a squash that doesn't widen reads as the thing shrinking.

**In real-time 3D.** A character is a skin carried by a skeleton. Squash and stretch happens in two places:
- **Deliberately**, in the animation: a scale on a bone (a stretch on a jump), or soft parts (belly, chins, cheeks,
  chest) moving on their own bones. Bones that scale along their length must scale the other way across it
  (`sx = sz = 1/sqrt(sy)`) to keep volume.
- **By accident**, in the skinning, which is where most game characters go wrong. *Linear blend skinning* (LBS: each
  point is the weighted average of where each of its bones would put it, the GPU default and three.js's only mode)
  averages *matrices*. Averaging two rotations does not give a rotation: a point half on the upper arm and half on the
  forearm is pulled in towards the joint as the elbow bends (the joint loses volume and collapses), and twisted 180
  degrees it collapses to a line (the **candy-wrapper** wrist or shoulder). The fixes, cheapest first:
  - **Twist bones**: split a limb's twist over several bones along it (forearm twist bones at 25%, 50%, 75%), so no two
    neighbouring bones are ever far apart in twist.
  - **Helper / half-angle bones**: a bone at the joint that takes half the joint's turn. Points around the joint are
    weighted to it, so they average between rotations at most half the joint's angle apart.
  - **Corrective bones (or corrective shapes)**: a bone (or a blend shape) whose move is *driven* by a joint's angle,
    pushing the skin back out where LBS sucks it in: the back of the elbow, the knee cap, the back of the knee, the
    buttock as the hip bends, the top of the shoulder as the arm lifts, the armpit. In film, pose-space deformation
    shapes do this; in games, corrective bones driven by the joint angle are the usual choice (no extra GPU cost).
  - **Dual-quaternion skinning** (Kavan et al. 2007): blend the bones' rigid moves as unit dual quaternions instead of
    matrices; the blend of rigid moves is a rigid move, so the joint keeps its thickness and twists never collapse. Its
    known flaw is a small bulge on the outside of a big bend. Cost: about the same as LBS.
- **Volume preservation** in the game's terms: a part must never get thinner as it turns (the elbow, the wrist, the
  crotch) and a stretched triangle (a tear) is a squash and stretch the animator never asked for.

### 2. Anticipation

**What it is.** A small move the opposite way before the main one, so the audience sees it coming: a crouch before a
jump, an arm drawn back before a throw, a breath in before a shout, the eyes moving before the head turns. The bigger or
quicker the action, the bigger the anticipation. Without it, actions look sudden and weightless.

**In real-time 3D.** Games pull against it: a player wants their button to act *now*. The answers: put the anticipation
into the first few frames of the action (a throw clip whose first 100–150 ms is the wind-up, with the release on the
frame that feels responsive), keep it on things the player doesn't directly trigger (other players, NPCs, a get-up), and
use quick, small anticipation (a dip of the hips, a lean, the eyes or head leading) where speed matters. Facial
anticipation is cheap and powerful: the mouth starts to open before the food arrives.

### 3. Staging

**What it is.** Presenting an idea so it is completely clear: one idea at a time, seen from the best angle, with a clear
silhouette. Thomas & Johnston: work in silhouette; if the pose reads as a black shape, it reads.

**In real-time 3D.** The camera isn't the animator's, so staging is about *silhouette from any angle* and *readability at
distance*: poses that read from the side and the back as well as the front; arms clear of the body during an emote;
characters that stay readable on a phone screen at 20 metres (the size-on-screen levels of detail must keep the shape;
the near model shows through a scope). The HUD rule (the middle of the screen kept clear) is staging too.

### 4. Straight-ahead action and pose-to-pose

**What it is.** Two ways of working. Straight-ahead: draw frame after frame from the start (wild, spontaneous, good for
fire, water, chaos). Pose-to-pose: plan the key poses, then fill in between them (clear, controlled timing). Most
animation mixes them: the key poses planned, the hair and cloth done straight ahead over the top.

**In real-time 3D.** The game's own versions: **pose-to-pose** is keyframed clips and authored poses (emotes, attacks, a
seat), with the in-betweens done by interpolation (curves, slerp, blending). **Straight-ahead** is *simulation*: physics
ragdolls, spring bones, procedural motion computed frame by frame from the last one. The right mix for characters is the
film one: authored key poses (clips, emotes, gait curves) for the big body, simulated secondary parts (belly, chins,
clothing) straight ahead on top.

### 5. Follow-through and overlapping action

**What it is.** Nothing stops all at once. When a character stops, the loose parts (hair, clothes, belly, ears, arms)
carry on and settle after (*follow-through*). Parts move at different rates: the hips lead, the chest follows, the head
after it, the arms drag behind (*overlapping action*), and the "drag" of a soft part behind the part it hangs from. A
body whose every part starts and stops on the same frame looks like a robot.

**In real-time 3D.** **Spring (jiggle) bones** (Valve's `$jigglebone`, Unreal's Spring Controller, Godot jigglebones):
each soft part's bone is a damped spring following the bone it hangs from, pushed the opposite way to that bone's
acceleration, so it lags, overshoots and settles. Tuned by stiffness (how fast it settles: a frequency), damping (how many
wobbles) and a limit (how far it can go). Overlap on the big body is done by delaying parts of a chain behind each other
(the head's turn lagging the chest's by a few frames, then catching up), or by layering a lagged copy of the motion.

### 6. Slow in and slow out (ease in, ease out)

**What it is.** Most of the drawings sit near the key poses, few in between: a move starts slowly, speeds up, and slows
down into the next pose. It's what makes motion look like it has mass.

**In real-time 3D.** Every curve and every blend: keys with ease (cubic/Bezier) tangents rather than linear ones;
cross-fades between clips eased (smoothstep or better) rather than linear; procedural poses approached with critically
damped springs or eased interpolation, never a constant-rate lerp or a step. Linear (constant-speed) ramps and
triangle-shaped envelopes look mechanical: they start and stop with a jolt.

### 7. Arcs

**What it is.** Living things move along curved paths. A head turning dips in an arc; a hand reaching goes round, not in
a straight line; a thrown arm whips round the shoulder. Straight-line in-betweens look mechanical.

**In real-time 3D.** Rotations about joints naturally give arcs (an FK chain makes curves); **position** interpolation
does not (a hand lerped from A to B, a body lerped from lying to standing, IK targets moved in straight lines). Rules:
interpolate rotations not positions, curve IK target paths, distribute a bend across several joints of a chain (a
finger curling at three knuckles draws a spiral; curling at one draws a stiff board swinging on a hinge).

### 8. Secondary action

**What it is.** A smaller action that supports the main one without stealing it: a whistle while walking, a hand wiping
a brow while talking, breathing, blinking, a belly wobbling as he walks. It must be subordinate: if it competes with the
main action, it's wrong.

**In real-time 3D.** The "life" layer: breathing (the chest and belly rising and falling, faster after running), blinks,
small weight shifts in the idle, the jaw chewing after eating, cheeks and chins wobbling, clothing swinging. Usually
procedural, additive and cheap, layered over whatever the body is doing.

### 9. Timing

**What it is.** The number of frames an action takes: it gives weight (a heavy body moves slower and settles longer),
mood, and character. The same pose sequence with different timing reads as a different action.

**In real-time 3D.** Clip speeds, blend durations, spring frequencies, and the gait's cadence. Ronnie and the squad are
heavy: their soft parts should be slow springs (around 1–2 Hz for the belly, faster for the chins and cheeks), their
recoveries slower, their landings longer. Timing must also hold at any frame rate (a Quest at 72/90 Hz, a phone at 30):
simulation steps by time, never by frame.

### 10. Exaggeration

**What it is.** Pushing an action past realism so it reads more clearly, *not* distorting it at random: a convincing
version of reality, bigger. It must be applied with purpose and evenly, so nothing looks out of place.

**In real-time 3D.** The game is a comedy: belly bounce on landings, a big wind-up on a throw, a cartoon wobble on a
hit. Exaggerate the motion, the timing and the secondary parts; never exaggerate a *mistake* (a stretched or torn skin is
not exaggeration).

### 11. Solid drawing (in 3D: solid posing, volume, weight, balance, silhouette, no twinning)

**What it is.** Drawing in three dimensions, with weight, depth and balance. Thomas & Johnston warn against **twins**:
both arms or both legs doing the same thing at the same time, which looks stiff and flat.

**In real-time 3D.** The model is 3D already, so this becomes: **volume** (no part thinning, collapsing or passing
through another as it moves: the skinning problems in principle 1, and parts with real detail so they deform as the
body really would); **weight and balance** (the centre of mass over the feet; the hips shifting over the planted leg;
heavy bodies sinking into a landing); **silhouette** (poses read as shapes); **no twinning** (one arm a little ahead of
the other in an idle, a weight shift to one hip, a head tilt). And the model itself: **no seams, no see-through, no
poke-through** at the joins between parts.

### 12. Appeal

**What it is.** The quality that makes a character one you want to watch: not prettiness, but charisma, clear design,
personality. A villain needs appeal too.

**In real-time 3D.** Clean shapes, readable faces, personality in how each one moves, and above all no ugliness that
isn't on purpose: tears, jitter and see-through skin kill appeal faster than anything. For the squad (real friends of the
owner): their own scans kept exactly (likeness), the jokes in the style already in the game.

---

## Audit: what the game does today

The animations, where they live:
- **Walk, jog, run, stand** (`js/gait.js`): a data-driven gait for every body (real gait tables, planted feet with
  two-bone IK, foot roll, pelvis bob and drop, chest counter-twist, arm swing). Rigged characters (Ronnie) add the
  Quaternius idle/walk/jog/run clips on the chest, head and arms (`js/rig.js` `ClipLayer`).
- **Eat** (CMU 13_09 clip + an IK reach to the mouth), **throw** (CMU 34_01) on rigged characters; others use procedural
  arm poses.
- **Attacks and emotes** (`js/emotes.js`, `js/modes.js`, `js/punteranims.js`): authored poses as functions of time,
  blended in over 0.22 s and out over 0.35 s (`ramp`, a smoothstep); gesture hands swapped for a jointed hand.
- **Sit / get out of a seat** (`js/character.js` `afterPose`, eased).
- **Get-up** (`ragdoll.js` `getUp`): every physics part interpolated from where it lies to the standing pose, positions
  lerped and turns slerped with one smoothstep, 0.9 s.
- **Ragdoll falls** (`ragdoll.js`): physics parts with joint friction.
- **Search & Destroy** (`js/snd.js`): guns held up, a flinch on a hit (`character.js` `flinch`).
- **The body itself**: the scans skinned at load into 11 rigid parts plus hand, finger and foot bones (everyone but
  Ronnie: 11–16 bones), or the Ronnie trial (32 bones, Blender heat weights, linear skinning).

| Principle | What's right today | What's wrong today |
| --- | --- | --- |
| 1 Squash & stretch | The belly swells with stage (`fat` morph) and wobbles on each heavy footfall (`jiggle`). | Linear skinning on 11–32 bones: tears at the crotch, sleeves, shoulders (3–9% of the old body as seen, 0.3–1.2% on the trial, 2.7% in a fall); joints lose volume; the forearm twists in one go on the old body; no corrective bones anywhere; the belly wobble is one global morph (the whole belly in one piece), the chins, cheeks and chest never move. |
| 2 Anticipation | The throw clip has its real wind-up; the backflip emote crouches first. | The mouth never opens for food; get-up has no gather (no hands to the floor, no knee under); a flinch starts at full speed. |
| 3 Staging | Size-on-screen levels keep the near model through a scope; emotes hold the arms clear. | Arms through the belly in some poses on broad bodies; a few emotes read only from the front. |
| 4 Straight-ahead / pose-to-pose | Clips and authored poses for the body; the ragdoll is simulated. | No straight-ahead layer on the soft parts (nothing simulated on the belly, chins, cheeks or clothes). |
| 5 Follow-through / overlap | Gait: the chest counter-twists the hips. | The head turns with the chest on the same frame; when he stops, nothing carries on (no belly, chin or shirt settle); the fingers curl as one board. |
| 6 Slow in / slow out | Emotes and seats ease (smoothstep); get-up's blend eases. | Clip one-shots fade in and out linearly (`ClipLayer`: `min(1, t/0.18, (D-t)/0.3)`); the flinch envelope is a triangle (linear up, linear down). |
| 7 Arcs | Clips and FK chains rotate about joints. | The fingers curl at the knuckle only (the tips swing in a big flat arc, not a spiral); get-up moves every part in a straight line from the floor to standing; the eat reach eases the hand straight at the mouth. |
| 8 Secondary action | The belly thud on heavy steps. | No breathing, no blinking, no chewing, no wobble of chins, cheeks or chest, no clothing motion. |
| 9 Timing | Gait cadence from real data, scaled by leg length; heavier bodies step shorter and quicker. | Secondary timing doesn't exist yet; every blend is in fixed seconds whatever the body's weight. |
| 10 Exaggeration | Comedy emotes, the backflip, the belly growth. | The tears and fins read as mistakes, not exaggeration. |
| 11 Solid drawing | Feet planted (no sliding), heavy bodies plant wider; no twinning in the gait (arms against legs). | Tears, see-through patches and poke-through at the joins (crotch, armpits, elbows, knees); the old bodies' chest is one rigid block (a crease at the waist); idles twin (both arms the same). |
| 12 Appeal | Real scans of real people, kept as scanned. | Jitter and tears; a face that never moves. |

## Changes, principle by principle

Each item says when it gets built; `docs/characters/plan.md` tracks what has been.

1. **Squash & stretch / volume**
   - A detailed skeleton (about 500 bones, `tools/rig/detail.py`): every patch of skin has its own bone, and each bone's
     move is a **dual-quaternion blend** of the body's driving bones at that spot (no collapse at the elbow, knee, hip
     or shoulder, no candy-wrapper twist). The skin interpolates between neighbouring patch bones (four at most),
     weighted by distance along the surface (geodesic), so nothing bleeds across a gap. *(to build: phase 3)*
   - Twist rings along every limb (upper arm, forearm, thigh, shin): the twist spread continuously along it. *(to build: phase 3)*
   - Corrective bones at every joint (shoulder, elbow, wrist, hip, knee) pushed out along the skin's normal by the joint's
     bend angle: the elbow and knee keep their shape, the buttock rounds as the hip bends, the top of the shoulder rounds
     as the arm lifts. *(to build: phase 3)*
   - Soft bones (belly, chest, chins, cheeks, buttocks, shirt hem, shorts hems) on springs: they squash and stretch with
     the body's moves, within limits, and the volume holds because each moves as a patch, not a pulled point. *(to build: phase 3)*
2. **Anticipation**
   - The jaw starts to open as the hand comes up to the mouth (before the food arrives), and chews after. *(to build: phase 3)*
   - Get-up: a gather (hips and hands first) before rising (planned).
   - A flinch eased in (it starts slow for one frame, then snaps: the anticipation is the hit itself). *(to build: phase 3)*
3. **Staging**
   - Full detail kept near and through a scope (size-on-screen levels unchanged); far bodies skip the soft-part springs
     only when they're off-screen. *(to build: phase 3)*
   - Arms held out round the belly in clips (already there), checked in the exploded sheets.
4. **Straight-ahead + pose-to-pose**
   - Clips and authored poses for the body (pose-to-pose); spring bones on the soft parts (straight ahead, frame by
     frame from the last, by time not frames). *(to build: phase 3)*
5. **Follow-through / overlap**
   - Belly, chins, cheeks, chest, buttocks and clothes on springs: they lag, overshoot and settle after a stop, a landing
     or a turn. *(to build: phase 3)*
   - The fingers curl over three joints each, the tips last. *(to build: phase 3)*
   - The head's turn lagging the chest's (planned: it changes where the head is for aiming, so it waits for a check of
     S&D's aim).
6. **Slow in / slow out**
   - The clip one-shots (eat, throw) fade in and out with smoothstep, not linearly. *(to build: phase 3)*
   - The flinch envelope eased (smoothstep up, smoothstep down). *(to build: phase 3)*
7. **Arcs**
   - Finger curls spread over three joints (a spiral, not a hinge). *(to build: phase 3)*
   - The jaw opens on a hinge (a rotation, so the chin swings down and back in an arc). *(to build: phase 3)*
   - Get-up through key poses (planned).
8. **Secondary action**
   - Breathing: the chest and belly patches rise and fall about 14 times a minute, deeper and quicker after running.
     *(to build: phase 3)*
   - Blinks every few seconds (small: the scan's eyes are painted on, so the lids only drop a little). *(to build: phase 3)*
   - Chewing after eating. *(to build: phase 3)*
9. **Timing**
   - Each soft part's spring has its own frequency: belly about 1.6 Hz, chest 2 Hz, buttocks 1.8 Hz, chins 2.5 Hz, cheeks
     3 Hz, shirt hem 1.4 Hz; stepped by real time (any frame rate). *(to build: phase 3)*
10. **Exaggeration**
   - The springs are allowed big moves (belly up to 3 cm) for comedy, clamped so they never tear. *(to build: phase 3)*
11. **Solid drawing**
   - No tears, see-through or poke-through at the joins (measured by `tests/rig.test.mjs` and `tests/rigdetail.test.mjs`);
     the body split into parts and rebuilt with smooth joins (`docs/mockups/bodyparts.html`). *(to build: phase 3, Ronnie first)*
   - Breathing out of step with any other motion; idle asymmetry (planned for the clips layer).
12. **Appeal**
   - The scan kept exactly as scanned (same points, same texture): only the skeleton and weights are new. *(to build: phase 3)*
   - Jitter measured and kept below the trial's. *(to build: phase 3)*
