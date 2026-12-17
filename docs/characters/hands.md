# Hands made again: the standard (Tommy first, 2026-12-17)

The owner's hand overhaul brief: fix the cause (geometry, bone places, rotation axes, weights), never pose around it;
always the character's own hand; no other character until Tommy's is approved. This is the method Tommy's hands were
made by, written so each of the others can be done the same way. `CHARACTER_ANIMATION_STANDARDS.md` rule 19 points here.

**State:** Tommy only, **off for players** behind `sessionStorage rs_tommyhands = '1'` (developer mode, 👥 MULTIPLAYER
page, TOMMY'S NEW HANDS). It works on the live Tommy (`tommy_rig.glb`) and the layered one (`rs_tommylayers`). To make
it live for everyone once approved: have `hands2On` in `js/hands2.js` return true for his two models.

## What was wrong (measured; the same things to look for on the others)

| Problem seen | Cause |
|---|---|
| Fingers bend from the web; a fist's knuckles are flat; fingers look like sausages hinged at their roots | `js/handrig.js` puts each finger's base joint AT the web (Tommy: 0.54 hand lengths along). A real knuckle is about 0.11 hand lengths back inside the palm |
| Finger bones the wrong lengths (35/21/17 mm) | The middle and end joints are set as fractions from the web, not from the knuckle |
| The thumb swings from the middle of the palm | Its base joint was found at (0.25, 0.02, 0.11) hand lengths. A real one is by the wrist on the thumb's edge: (0.045, 0.195, 0.065) |
| The right hand smaller, its fingers a quarter shorter | The scan's right hand sits about 0.13 hand lengths further up the arm than its bones, with a shelf under the ball of the thumb |
| Holes and tears across the palm and knuckles in a fist | `js/handmesh.js` keeps the scan's palm (2,000 coarse points, the fingers fused) and joins new finger tubes to it; the join opens when the fingers bend (169 and 213 open edges; seams 26-29 mm apart in a fist) |
| Creases fold inside out at a joint | Two bones a joint; the half-turn bones (`<digit>_j1-3_<l/r>`) were in the skeleton but never driven or weighted |
| Fingers bend back, or three times round | No joint limits |

## The method

1. **Measure the scan** in the hand's own frame (`js/handrig.js` `analyseHands`: wrist, along, across towards the thumb,
   out of the palm; unit = the hand's length). `tools/hands/gen2.js` works only in that frame, so a right hand is a left
   hand in a mirror and one spec does both.
2. **Write the character's spec** (`tools/hands/spec/<who>.json`): per finger the web point, direction (yaw, pitch,
   roll), free length, how far back the knuckle is, where its joints are along it, half widths and thicknesses at the
   three bones; the thumb's base, knuckle, direction and lengths; the palm's rows; the wrist's cut; joint limits. Read
   the numbers off the scan (the web points, the directions and the free lengths are measured; the knuckle's setback
   and the joint fractions are anatomy: 0.09-0.12 back, joints near 0.49 and 0.77 of the way).
3. **Make the glove** (`gen2.js` `makeHands2`): everything past the wrist is made again as one skin of quads:
   - the palm: 52 lines from the wrist to the fingers' roots, dropped onto the scan's own skin by rays (round the arm
     below the heel, where it's round, set out by angle);
   - four finger tubes, 16 round, rings packed at each joint, a pad and a tip, running out of the palm's own lines;
   - the thumb lofted from a hole in the palm's edge, its ball part of the palm;
   - the wrist: the scan's skin cut on a plane and zipped to the palm's first row point for point, with the scan's own
     weights and normals there, so the wrist can't open.
4. **Weights from the joints**, not from the scan: each joint blends three bones (the bone before, the joint's half-turn
   bone, the bone after) over a band as wide as the finger is thick there; a finger's points carry no other finger's
   bone; the ball of the thumb by its distance from the thumb's first bone, fading out at the wrist's crease
   (`thumb.thenar`, `thumb.wristFade`); by the wrist the scan's own weights for the share that isn't the thumb's (the
   palm's edge and the thumb's first ring beside it must agree: one given up to the scan and the other all the thumb's,
   the skin between them tore as a hold's thumb came round).
5. **The picture**: each point reads the scan's own skin under its own place (so the skin tone and likeness are the
   person's); the fingers read the clean skin behind their knuckles folded forward, because a scan's fingers are fused
   and shadowed. Each triangle reads one piece of the picture; scraps are skipped.
6. **A bad hand takes the good one's shape** (`shapeFrom`): past its own wrist the right hand is made on the left's scan
   (in a mirror) and wears its picture, its own arm's up to there. Use this when one scan hand is clearly worse.
7. **Pack it** (`node tools/hands/build2.mjs <who>`): the game makes the hands in headless Chromium from the model as
   it loads it and writes `assets/squad/<model>.hands2` (+ `hands2.json`). Run it again after changing `gen2.js`, a
   spec, `js/handrig.js`, `js/handdata.js` or the model.
8. **In the game** (`js/hands2.js`, `js/rig.js` `rebindDigits`): the file is put on in place of the old hands, the digits
   are bound to the file's joints, the half-turn bones are driven (half the joint's turn), every joint gets limits
   (`digitPose` → `jointLimits`), the fist is fitted on the new skin, and the thumb gets its own places on a closing
   fist (it waits out past the fingers, then lies on them over the last tenth; on the middle finger when pointing).
9. **Holds** (`js/grips.js`): the hold is fitted to the new skin with each half-turn bone a part of its own
   (`h.model.xi/xw`, `partMaps`), exactly as the skin is drawn; read as half each of the two parts beside it, a bent
   knuckle's skin was 3 mm out and a glass sat that far inside the palm. A digit a hold has keeps the hold's own turns
   (the hold solver has its own limits, the squad's): `jointLimits` on top cut the thumb back into the glass or off it.

## Limits (degrees; `spec.limits`)

Finger knuckle -25..95 with 25 sideways; middle joint -3..112; end joint -8..85. Thumb: base inside a 55 cone, knuckle
-12..62, end joint -15..88. The middle and end joints are hinges: only their turn about their own axis is kept.
They hold what a curl, a hand shape or an emote asks for; a fitted hold is inside the hold solver's own limits.

## Checking it (`tests/tommyhands.test.mjs`; `HANDS=old` runs the same ruler on the old hands, which fail it)

Through every pose's whole motion, on the skin itself: no open edge past the wrist and no seam apart; all 30 bones a
hand carry skin; knuckles 7-16% of a hand back from the web; the thumb's base by the wrist; both hands the same
lengths; one finger bent moves no other; no finger more than 3 mm into another or 4.5 mm under the palm; each finger
keeps 80-115% of its volume bent; skin over the knuckles in a fist; three fists asked for stops at the limits; a held
pint reaches the hand as fitted.
Then `tests/anatomy`, `grips`, `tphold`, `fparms`, `tommylayers`, `bodyrules` (run with `RS_SS=rs_tommyhands=1` to
put the switch on): the character's numbers the same or better, everyone else's unchanged.

Look at it too: close-ups of both hands (palm, back, thumb side, fingertip-on) at rest, open, fist, each finger bent
alone, pointing, thumbs up, the middle finger, holding things, punching; a before|after video through the motion.

## Doing the next character

1. Copy `tools/hands/spec/tommy.json`, measure their scan (web points, directions, free lengths, thumb, wrist cut) and
   set the numbers. Their hands stay their own: nothing is copied from Tommy but the method.
2. Add them to `WHO` in `tools/hands/build2.mjs` and `HANDS2` in `js/hands2.js` with a switch of their own.
3. Build, run the test with their name, look at the pictures, fix the spec (not the poses), repeat.
4. Ship off by default; the owner approves each one.

## Tommy's numbers (2.31.439, new hands against old)

`tommyhands`: passes (the old hands fail 60 of its checks). `anatomy`: 3 of his lines left (the old hands 11; the three
are the scan's hand length and right forearm, not the hands' skin). `grips`: 132 holds right, deepest 1.5 mm in
(old 0.9 mm, the limit 3); carrying things the wrist's skin stretches 1.5-2.2x at worst (old 1.8-3.2x, six triangles
torn with two pints). `tphold`, `fparms`, `tommylayers`, `bodyrules` pass with the switch on. Ronnie's, Chloe's and
Ian's hands (and Tommy's with the switch off) pose and hold to the same numbers as before the change.

## Still imperfect (Tommy, 2.31.439)

No fingernails (the scan has none to read). The skin's picture is the scan's low-detail one, in pieces whose edges can
show as faint blocks close up. One finger bent right over alone stretches the web to its neighbour (edges to 20 mm).
A closing fist's thumb crosses the fingers quickly at the end, and from the thumb's side a fist shows a small gap
between the thumb and the curled first finger. The thumb is long and a little flat (the scan's own). Thumbs up holds
the thumb where it rests (about 45 degrees out), not straight up. The palm's creases don't deepen in a fist. A faint
line can show where the new skin meets the forearm.
