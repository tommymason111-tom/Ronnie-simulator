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

## Natural still and in motion (2.31.441; what the second pass added)

- **Rest is its own pose** (`spec.rest`, degrees a joint for the four fingers, more towards the little finger;
  `spec.thumbPose.rest`): a hand nobody's posing is curled, the thumb in beside the first finger. `js/rig.js`
  `digitPose` blends it in over a few frames when a pose lets go and drops it at once when one's asked for
  (`js/anatomy.js` `poseHand` leaves the pose's weight on `hp.pw`). OPEN stays the flat hand.
- **The thumb has places, not a swing** (`rebindDigits` `thumbSet`): open, rest, up, and a table for closing that goes
  *beside the first finger, then across* the first and middle fingers. The fingers are shut by 0.9 of the way
  (`spec.fistEnd`); the thumb comes over them last. Aimed at the fingers from the start, it went 18 mm through the
  first finger at 0.6-0.8 of a fist. Thumbs up is set at the thumb's base (`thumbPose.up`: 22 out, its two joints bent
  back 13 and 7 towards the forearm's line). A thumb straight from its base needs about 18 degrees out to clear the
  shut first finger, so 12-13 degrees off the forearm's line is where his ends up (it was 45).
- **Measure the scan's thumb before believing it's wrong** (`stats.LthumbScan`): length past the knuckle, half widths
  and half depths. Tommy's is as long as the scan's; what read as flat was the width over the depth, now nearly round
  (`thumb.hw` / `thumb.ht`), with a pad on the ball of the thumb (`thumb.pad`).
- **Fingers drag their neighbours** (`spec.couple`, `digitPose`): the ring finger goes about 40% of the way with the
  little finger, the middle a little with the ring, the first not at all. And a finger's side by the web takes a share
  of the next finger's bones (`spec.webShare`), so the web's pull is over three lines of points, not one.
- **Nails** (`spec.nails`): a raised plate on each end bone's back, a steep wall round it and a rounded root, coloured
  from that digit's own skin lightened. Ten, counted by the test (closed pieces of skin all on one end bone).
- **The skin's colour is a colour on each point**, not the scan's picture: every triangle of the new skin reads one
  flat texel of his own skin picture (`rig.col.uv`) times a `color` attribute sampled from his picture where the scan's
  skin was (evened along the arm near the cut). No picture seams, no blocks, no normal-map noise across the join. The
  cut is at -0.32 of a hand up the forearm on both hands (above the scan's own grey seam on the left). The build needs
  the picture's pixels: `tools/hands/build2.mjs` sets `__HANDS2_KEEPTEX` and `gen2.js` stops if there are none.
- **Four bones a point** (`gen2.js` `top4`): by the wrist there are more (the scan's forearm, wrist and hand bones and
  the thumb's). The thumb's two biggest are never the ones dropped: dropped, its share went all at once between two
  points and the skin tore as the thumb came round a glass. The skin's share of the thumb then falls off evenly with
  the distance (`thumb.thenarEase`), not as two S-curves one inside the other (twice as steep in the middle). The
  wrist's weights are evened along the arm (`spec.wristEven`).
- **A glass lies on the ball of the thumb** (`js/grips.js`, only for hands made again: `D.half`). `fit.bear` is the
  palm and the ball; the thumb's sweep round a glass (`sweepThumb`) moves the thing off the ball as the ball comes
  round with the thumb, a little at a time, brings it back when the thumb's placed and swings the thumb out until it's
  clear again (`thumbOn`; `BALL_OUT` are the limits, past them the hold is as it was). Before, the ball stopped the
  sweep at once and the thumb stood up behind the rim. `tests/grips.test.mjs` counts the ball as bearing for these hands.
- **A punch is a fist** (`js/main.js`, the avatar's `swing(side, 'punch')` from `mpsync.js` `on_punch`): hands made
  again shut as the arm's drawn back and let go after it. Everyone else's punch is as it was.
- **The thumb's web is a curve you draw, and it closes like a fan** (`gen2.js`, `spec.web`). The owner circled a flap
  with a notch beside the first finger's base, on the back. Cause: the scan's web was a V whose skin went with the
  thumb; it spans only 16 degrees round the thumb's base joint, so a thumb brought in 17 (open) to 28 (rest) degrees
  turned it into the hand's side, where it stood out as a fold. Smoothing its points and leaning its wall did nothing.
  What works: the old line down the V's bottom is mapped by length onto one curve from the first knuckle to the thumb
  (`dip`: how hollow), every point within `rad` of the old line moves with it and is thinned towards it (`thin`), and
  each point's share of the thumb is its angle round the base joint between the knuckle's line (`w`) and the thumb's
  (1), so the sheet shuts evenly like a fan. `fade`: the thumb's weight taken off the palm's edge above the web.
  Check: `tommyhands` rasters the posed hand from the back in eight poses (open, half, thumb in, fist, thumbs up, rest
  and between): the palm's edge may step back at most 3 cells (15 thousandths of the hand) going down from the knuckle
  and there may be no pocket under the gap. Without the web the open hand steps back 7 and rest has a 76-cell pocket.
- **A long gun lies in the left palm** (the owner, 2.31.441; only hands made again, `D.half`; everyone else's holds are
  as they were and wait for the owner). First person (`js/sndguns.js` `fpGrips(id, under)`, `js/fparms.js` `under`):
  the left grip on a handguard or pump is palm up (`m2: ['-y','-n']`), fingers across (`m1: ['-z','w']`), the thumb up
  the near side; the forearm rolls 80 degrees and the wrist bends 38-48. A pistol's left hand cups the right from
  below (`FP_CUP_U`). Third person (`js/tphold.js` `underOf`, `underHand`, `underAfter`): the palm's spot is found by a
  ray up at the gun's own mesh, the arm reaches for the WRIST (main.js `reachArm`'s `l2`), the forearm rolls and the
  wrist bends at most 65 degrees to turn the hand, and the fingers lie the way the forearm comes (not across it: that
  broke the wrist). A gun with a grip standing under its front is held in the fist as before.
- **Third person, three things that kept the hand off the gun** (measure in the gun's own frame before changing a
  pose; `hands2/tpdbg.mjs` in the scratchpad did): (1) Tommy's own pass that keeps his arms out of his torso
  (`js/tommyanim.js` `clearArms`) turned the whole arm out at the shoulder after the reach, the hand 10-19 cm off the
  gun (on the live game too, with the old hands: not changed for them yet). A hand that's holding on tells it so
  (`rag.armPin`, main.js `pinArm`): it swings the elbow round the line from the shoulder to the wrist instead. (2) His
  arm is short (0.193 + 0.212 m to the wrist): the fore-end is out of reach square on, so the left shoulder comes
  further forward while the hand's short of it (`holdAim` blade 24 to 41 degrees, `H.ub`). (3) Tommy in layers: the
  body's rules read a forearm roll of -137 degrees as +223 and 'held' it to +95 the long way (the hand turned right
  over: `js/bodyrules.js` `twistOf` now takes the short way), and turned two hands on one gun apart (not while both are
  pinned). There the forearm keeps its 95 degrees and the wrist takes what's left.
- **A gun's front is held, not rested on** (2.31.444; the owner: "under the gun holding it"). One fitted hold for
  both views, made by `js/grips.js` `fitGrip` on the gun's own mesh (`js/sndguns.js` `fpGrips(id, under, back)`): the
  hold's frame is rolled 20 degrees round the barrel (`UNDER_ROLL`: the gun's near bottom edge then lies in the palm's
  hollow with the ball of the thumb up the near side; square under it the gun stood on the ball of the thumb, the palm
  10 mm clear), the hand's slid a tenth of its length across (`slide`), and each finger's end bone closes until its PAD
  touches (`spec.pads`, `closeFinger`: the far 60% of the end bone's skin; before, the bone stopped when its near end
  touched and the tip stood 11-14 mm off). Third person uses the same fit (`js/fparms.js` `fitOther`: fitted between
  frames, kept per hand and grip; `js/tphold.js` `underFit`): the hand's put where the fit has it on the gun, the arm
  reaches for the wrist, the forearm rolls and the wrist bends to the hand's turn (`underHand`), the fingers take the
  fit's own joint turns (`hp.grip`). Tommy's arm is too short for a rifle's handguard square on, so the hold slides
  back along the gun 2 cm at a time (`back`, each its own fit) while the gun's the same shape under the hand and the
  hand's in front of the magazine (`backMax`), and if that's still short the left shoulder comes further forward
  (`H.ub2`, as far as 58 degrees of blade). The machine pistol's front grip is in his fist (the first-person hold,
  `near`); at arm's length it's 10 cm past his left hand, so the pistol's held closer in, both elbows bent (`H.ub2`
  again). Until a fit's made (a fraction of a second) the 2.31.441 hold stands in (`underOf`).
- **The wrist isn't on the forearm's line** (2.31.444). `reachArm` puts the END OF THE FOREARM'S LINE on its target;
  Tommy's wrist joint is 17 mm off that line, so the wrist sat 15-17 mm from where every hold asked. The offset as
  the forearm's turned (kept in the gun's frame from the last frame, `underHand` / `wristOff`) is taken off the
  target (`u.aim`): the wrist's now 0-4 mm from its spot. Measure the wrist's place itself, not the arm's.
- **One arm at the wrist** (2.31.444, `gen2.js`, `spec.tex.match`, `spec.tex.detail`). The new skin was pinker than
  the forearm (the scan's hand is: 13% more blue) and smooth where the forearm's picture is mottled, a step where the
  picture stops. Tone: the hand's own evened colours are brought to the forearm's at the cut, a channel each, the back
  and the palm side each to its own side of the forearm (so the palm stays paler). Grain: the hand is drawn over the
  biggest upright rectangle inside one piece of his own forearm's picture (`js/hands2.js` `texPatch`: 96x76 pixels,
  about 18x14 cm on the arm, since his picture has 1.9 mm to a pixel), laid over the hand at the picture's own size,
  skewed a little by the hand's depth so its sides aren't streaked, mirrored where it runs out; each point's colour is
  its tone over the piece's own tone there (`texR`, a 3 cm mean), so the piece gives the grain and the points the tone.
  No other picture is used. The file grew from 169 to 227 KB.
- **Thumbs up needs the thumb turned at its base** (2.31.444, `thumbPose.up.roll`, `js/rig.js` `aimed`). Aimed dead
  along the forearm the thumb's ball went 5.5 mm into the shut first finger; aimed 22 degrees out it cleared but leaned
  13 degrees. A real thumb's base also turns about its own line: turned 38 degrees there, its two joints bend in the
  hand's own plane, so the base stays out clear of the finger and the two bones you see stand up the line (3 degrees).
- **The web's bottom** (2.31.444, `web.smooth`, `web.dip` 0.045): where the web's sheet met the palm's thick edge there
  was a step, a nick seen from the back. The web's own points are eased six more times after it's drawn.
- **The tone comes from the forearm's picture, not from the scan's wrist** (2.31.445, `spec.tex.ref`). Between the cut
  and the wrist's crease the scan's skin is its blurred hand picture (on his right arm an orange band, on his left
  palm a pale one). 2.31.444 matched the hand to that stretch, so the band's tone went over the whole hand and the
  band itself stayed. Now the forearm's own picture is read just above the cut, all round the arm (`gap` clear of the
  picture's edge, `reach` up it), and the new skin is toned by where it is along the arm (`ref.to`): at the cut the
  forearm's colour at that place round the arm, facing the same way (the thumb side of his forearm is lit warmer than
  its faces: `sig`, `face`), by the first number the forearm's mean, and from there to the second the hand's own evened
  colours brought to that mean. Find the rows by measuring: the stretch from the cut to the crease is palm rows, not the
  one ring called `wrist`.
- **One hand's grain can come from the other's forearm** (2.31.445, `detail.from: { R: 'L' }`). His right forearm's
  picture is veined and blotched, and drawn over a piece of it the right hand read as a rash. It's drawn over the
  left's piece; its tone is still its own arm's.
- **A pistol's other hand is fitted round the firing hand's fingers** (2.31.445, `js/sndguns.js` `cupGrip`, `handCaps`).
  The firing hand's finger bones are read as they are on the grip, each a capsule in the grip's frame, and stand in the
  fitted surface with the gun. The hold's spot is on the gun (`CUP_AT`), not on the firing hand: as others see him that
  hand is posed, not fitted, and its fingers lie elsewhere.
- **A normal two-handed hold: the palm first, then the fingers one joint at a time** (2.31.446). 2.31.445's cup was
  loose because all three joints of a finger closed together: the fingertip met the firing hand first and stopped the
  rest, a wide C with the knuckles 11-40 degrees bent, and the thumb just rested, 43 mm off the frame. Now:
  - the palm is set against the grip's open left side and stays there (`fixed: true` in the hold's spec: the fitter
    doesn't slide the hand to find more to hold; sliding took it up under the trigger guard);
  - the hand's turned to lie along the firing hand's fingers (`CUP_YAW` -14, `CUP_ROLL` -10: rolled 15 degrees under,
    its first finger ran into the firing hand's middle finger under the guard);
  - the fingers close `over` (a new finger mode in `js/grips.js` `MODES`, `seq`: the knuckle first till it touches, then
    the middle joint, then the end one), so each lies flat across the front of the firing hand's fingers and its end
    turns round the far side;
  - the thumb's pad goes to a spot on the frame's left side over the trigger guard (`CUP_THUMB`, the `top` job with
    `tp`), under the firing thumb.
- **Read a finger's knuckle from the finger's own first bone, never from the hand's** (2.31.446, `handCaps`). As others
  see him (between frames, in `othersGuns`) the knuckle read from the hand's bone came out metres away: each finger's
  first capsule then ran from there to its middle joint, across the front of the gun, and the left hand's fingers
  stopped against it, straight. That was 2.31.445's long loose fingers in third person. The capsules are also refused
  unless each is a finger bone's length and all are within a hand of the grip, and as others see him the fit waits
  till two readings ten frames apart agree to 3 mm (the hand still on the grip, not on its way to it).
- **The firing hand: a real pistol grip** (2.31.447, `js/sndguns.js` `GRIP_R2_O`, the new hands in first person). An
  audit of all 13 guns (both hands, first person and as others see him; `scratchpad` numbers in the 2.31.447 list
  below) found the worst fault wasn't the left hand: the firing hand lay FLAT on the gun's right side, its fingers
  straight along it, the grip bare. Shut from straight, all joints together (`close`), a fingertip met the magazine
  or the trigger guard 6 cm in front of the grip and stopped the whole finger there (bent 27-60 degrees in all).
  - `grasp` (a new finger mode, `js/grips.js` `MODES`, `from`): the finger is hooked first (middle joint 55, end 40),
    so its tip is clear of what's in front, then swung in at the knuckle until its first bone is on the grip's corner,
    the other two going on round it. `pull` is the same for the trigger finger, into the guard.
  - The hold is a finger's width lower than it was (`abs` y -22 mm: the middle finger under the trigger guard, the first
    finger in it) and square to the grip (`tilt` 0: the grip's node is already raked; tilted 20 the fingers rose into
    the guard), and `fixed`.
  - The thumb lies forward along the gun's right side over the grip (`top` with `tp`). Asked to wrap, it went looking
    behind the gun and ended over the stock or the slide, pointing back.
  - What the palm's approach stops on, when a hold looks held off: the ball of the thumb (hands made again track it,
    `fit.bear`), on whatever's above and behind the grip (a receiver's rear, the minigun's body). Probe it before
    moving the hold (print the nearest of `Fr.sup`, `fit.byPart[0]`, `fit.byPart[1]` after `approach`).
- **Fingers together on a fore-end** (2.31.445, `UNDER_SPREAD`): as scanned they fan, a finger's width between the tips,
  and under a gun the hand read as a cradle. +10 on the first finger, -8 and -20 on the last two closes them.
- **From the plain hold to the fitted one in a quarter of a second** (2.31.445, `js/tphold.js` `H.easeK`), not in a frame.
- **Tuning without a build:** `H2TUNE='{"thumbPose":{"up":{"out":20}}}' node run.mjs tommyhands` overrides the thumb's
  places and `thumbOn`/`thumbOff`/`thumbLift`/`fistEnd` for a run (`globalThis.__HANDS2_TUNE`). Put what works in the spec.

## Limits (degrees; `spec.limits`)

Finger knuckle -25..95 with 25 sideways; middle joint -3..112; end joint -8..85. Thumb: base inside a 55 cone, knuckle
-12..62, end joint -15..88. The middle and end joints are hinges: only their turn about their own axis is kept.
They hold what a curl, a hand shape or an emote asks for; a fitted hold is inside the hold solver's own limits.

## Checking it (`tests/tommyhands.test.mjs`; `HANDS=old` runs the same ruler on the old hands, which fail it)

Through every pose's whole motion, on the skin itself: no open edge past the wrist and no seam apart; all 30 bones a
hand carry skin; knuckles 7-16% of a hand back from the web; the thumb's base by the wrist; both hands the same
lengths; one finger bent moves no other; no finger more than 3 mm into another or 4.5 mm under the palm; each finger
keeps 80-115% of its volume bent; skin over the knuckles in a fist; three fists asked for stops at the limits; a held
pint reaches the hand as fitted. And what's natural: rest's joints in their ranges and more towards the little finger,
the thumb in beside the first finger; thumbs up within 16 degrees of the forearm; the fist's thumb a smooth arc that
ends over the first and middle fingers; the ring finger dragged by the little one; ten nails; colours on the points.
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

## Tommy's numbers (2.31.447)

The audit, before (2.31.446), new hands, his own arms: the firing hand's fingers bent 27-60 degrees in all on every
long gun (81/57/135/152 on the pistol), its knuckles 24-40 mm off the gun; the minigun's two last fingers 64 and 83 mm
off it. As others see him: the firing hand a posed fist on every gun, its fingers through the gun 4-13 times; the
revolver one-handed; the minigun's and the rocket launcher's left hand posed, through the gun 8 times; the wrist bent
56-65 degrees on the machine pistol, the egg launcher and the flamethrower. His own left hand on the revolver: a posed
fist, through the gun 10 times.
Now, his own arms, 12 guns: the firing hand's fingers bent 107-159 degrees, every tip 1-7 mm from the gun, the thumb
1-15, no crossings. `tommyhands` asks for it on each of the 12 (bent 100 or more, the first finger 80; tips within
12 mm; nothing through). The minigun's is still a fist beside the grip (its body over the grip stops the palm 4 cm
out), and the third-person list above is still to do.

## Tommy's numbers (2.31.446)

`tommyhands` asks more of the pistol's left hand, in first person and as others see him: every knuckle bent 55 degrees
or more, every finger joint within 26 mm of the gun or of the firing hand's finger bones (lying on them), the thumb's
tip within 14 mm of the gun and 20 mm or more in front of its base, the hand 60 mm or less along the barrel. 2.31.445
fails it on every line: knuckles 9-40 degrees, joints 25-81 mm off, the thumb 43-44 mm off the frame, the hand 79 and
115 mm long. Now: knuckles 65-90, joints 17-22 mm (on the firing hand's fingers), the thumb's tip 9 mm (first person)
and 3 mm (others) from the frame, the hand 45 and 38 mm long, nothing through the gun or the other hand (9 mm and more
from its bones). As others see him the pistol's held 3 cm closer in than before (`H.ub2` 0.13, was 0.05) so the left
arm reaches round.

## Tommy's numbers (2.31.445, kept for the record)

`tommyhands` now holds the pistol too and asks for the fingers together (it fails on 2.31.444: fingers through the
pistol's grip 3-8 times, 1-2 mm from the other hand's bones; fore-end fingertips 21-24 mm apart). The pistol, first
person: nothing through the gun, each finger's bones 13-18 mm from the firing hand's (lying on them), bent 79-116
degrees; as others see him: fingertips 2-10 mm from the gun, 14-61 mm clear of the firing hand's bones, bent 116-160.
Fore-end fingertips 12-21 mm apart. The forearm's colour against the new wrist's at the cut: 0.015-0.019 apart.

## Tommy's numbers (2.31.444, kept for the record)

`tommyhands` passes, live and layered, and now holds guns too (it fails on 2.31.441: fingertips 11-14 mm off, fingers
through the gun in third person, the wrist 17 mm off). Thumbs up 3 degrees off the forearm's line. The web: every pose
0 cells back but thumbs up (0, a 4-cell pocket: the shut finger's own outline). First person, a long gun: fingertips
1-10 mm from the far side, each finger bent 75-143 degrees in all, the wrist 28-36, the forearm rolled 80; the
elbow's line on the screen bends 53-58 (it was 45-50; `fparms`' limit for this hold is 59). Third person: the wrist
0-3 mm from its spot (layered 4), bent 15-21 (layered 57), the machine pistol's 56.

## Tommy's numbers (2.31.441, new hands against old; kept for the record)

`tommyhands`: passes, live and layered (the old hands fail it). Rest: fingers 28/24/12 to 33/35/18 degrees, the thumb's
tip 26 mm from the first finger (open: 48). Thumbs up 13 degrees off the forearm's line (it was 45). Closing: no
sixteenth of the way moves the thumb more than 0.14 of its whole path, the last one 0.044; it ends 21 and 18 mm from
the first and middle fingers' middle bones (over them). `grips`: 132 holds right, deepest 1.9 mm in (the limit 3);
carrying two pints the skin by the thumb's base stretches 2.3x at worst (the old hands 3.2x, six triangles torn).
The web (back view, cells of 5 thousandths of the hand): open steps back 1, rest 0, fist 0, thumbs up 3 with a
3-cell pocket (the shut first finger's own outline); before, 7 in open and a 76-cell pocket in rest. First person the
left forearm rolls 80 degrees under a long gun, the wrist 38-48; third person the wrist bends 19-37.
With the switch off, all 15 characters' skin, poses and holds print the same as 2.31.438 (Dylan's phone print flips
between two values from run to run on either version: a rounding edge), and the full `grips` run fails the same 8
lines it did before.

## Still imperfect (Tommy, 2.31.446)

The forearm's own mottle stops at the cut (the hand's grain is gentler than his right forearm's picture). The pistol
hand's fingers bend at the knuckle and lie nearly straight across the firing hand's (the far joints bend 0-54
degrees): on a fist that wide there's little left to turn round the far side. As others see him the FIRING hand isn't
turned to the pistol's grip (nobody's is: a posed fist, squad-wide; on Tommy it sits low on the grip, thumb down in
the gun's frame), so the left hand wraps a fist that isn't quite where a fitted one would be. Waiting for the owner.
In first person the pistol's fitted hold comes in half a second after the first time that pistol's drawn (the posed
one till then); as others see him it eases in over a quarter of a second, and the machine pistol still changes in one
frame. Fore-end fingers still lie up the gun's side, they don't hook over it.

**`snd`'s guns part with the switch on (traced at 2.31.446: the test, not the hands).** It failed 7 runs in 27 with the
switch on and 2 in 13 with it off: no real difference (the earlier 5 of 9 against 0 of 6 was luck), and no Tommy in
any of the matches. Three causes, all in `tests/snd.test.mjs`, each seen with the switch off too:
1. *Hit reactions* (`d1` no further than `d0`): with nowhere clear in sight the target bot was put "straight ahead,
   seen or not", now and then inside the garden's house; it ran out through the doorway and, shot, fell back against
   the door's frame. The target now needs open ground behind it and before it (`T.open`, `T.target(n, dy, room)`).
2. *Shots through a wall* (`open.claim` 0): I stood on a health kit, and the 10 a hit took was eaten straight back.
   Made on purpose with a kit put under me. `guns()` now switches the map's pick-ups off, as `solo()` does.
3. *The bang built 4-6 shaders*: the level's own shader warm-up (`js/shaderwarm.js`, 17 s to 52-64 s into the run,
   the same with the switch on or off) was still going at the blast check (53-60 s), and its batch was counted as
   the bang's. The test now waits for `window.__shaderWarm` first, as `maps()` does.
What the switch does change in a match with no Tommy: `tommy_rig.hands2` is fetched and the main Tommy body (every
game builds one, `js/main.js`) gets the new hands; his body was ready at 14.2-17.1 s with it on and 15.0-17.1 s off.
Nothing runs each frame for anyone else, and no other character's gun code takes the fitted path.

Under a fore-end the first finger is the least curled (75 degrees in all, its tip 7-10 mm off the far side): the
fingers lie up the gun's flat side, they don't hook over its top. On a rifle his left arm is at full stretch and the
hold is 4-10 cm behind the gun's own spot for it; his chest blades as far as 58 degrees for the minigun and sniper.
The pistol's cupped left hand is the 2.31.441 one (its fingers sink into the grip under the right hand's). The
machine pistol's wrist bends 56 degrees. In first person the left elbow's line bends 53-58 degrees at the corner of
the screen. The hold's fitted a fraction of a second after a gun first shows (the plainer hold till then). The hand's
grain is the forearm's, so the back of the hand is as mottled as the arm and the knuckles and palm creases have no
detail of their own; the right wrist has a slightly warmer band at the cut. The nails are colour and shape, no gloss.
Round a pint the thumb's base turns over a right angle and the skin by it stretches 2.3x (the limit 2.5). The palm's
creases don't deepen in a fist. Layered Tommy, hands switch off: `twistOf` taking the short way (2.31.441) changes the
forearm's roll on some frames of six of his twenty animations (Griddy, 6-7, ball, older, help, ball throw); all still
pass `bodyrules`.

## Hands on the new bodies, hanging at rest (30 Dec 2026; pictures and models only, nothing in the game)

Ronnie's and Tommy's new bodies (`tools/rig/body2`) get their hands apart from the body: a real hand (MakeHuman's, CC0) stretched and thickened until it
lies on the person's own scan, their own skin's colour on it, then bent by joint angles. Remake: `build.py ronnie ... body`, then `hands_ronnie.py`; Tommy:
`hands_tommy.py <his body.glb>`; pictures: `handpics.py`; every joint against `tools/rig/limits.json`: `handcheck.py`.

- **The pose is `relaxed.json`**: joint angles, so it fits any finger lengths, left and right a little different. `handpose.py` `solve()` turns it into bones.
- **What was wrong with Ronnie's**: his scan's fingers are melted together with no nails, and its thumb is bent backwards (knuckle 11-14 degrees, end 18-19);
  all four fingers were then bent as one sheet, and the thumb turned in only past its base. The forearm wasn't turned too far: his palm was within 3 degrees of flat to the thigh.
- **Traps**: a joint's place must be in the middle of the flesh or the angle posed isn't the angle seen (the thumb's end looked bent back at +14); the template's own
  finger joints sit at the web, 15 mm too far out; only 55% of the scan's extra finger thickness is kept, because melted fingers measure too thick.
