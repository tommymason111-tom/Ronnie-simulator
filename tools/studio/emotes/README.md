# Emotes on the new bodies
The game's own emotes, holds and joint limits, played in the game's page by a stand-in made from a new body, with the new body drawn in its place. Nothing in the game changes: files are swapped in that page only (`room.mjs`).

- `body.py <body.glb, or the dressed one> <folder>`: the stand-in and what the game's told about it (7 s). The hands' joints are the body's own, the wrists straightened, and `fist.py` adds the hands' shapes: open, at rest (the approved relaxed hand), a fist.
- `fist.py`: a fist with every fingertip in the palm, the fingers side by side, the thumb across, nothing inside anything by more than skin gives. The angles are for the hand everybody's new body has, so they're only worked out once (`--solve`, 45 s). `--pic` draws all the shapes from six sides without a browser.
- `hand.mjs`: close-ups of a hand in the middle of an emote, six ways round. `look.mjs`: moments of an emote on one sheet.
- `film.mjs`: a film of an emote (`SET=four`: MIDDLE FINGER, THE GRIDDY, SIX SEVEN, BACKFLIP in one shot each, for putting several people side by side). `make.sh`: Tommy's eight.
- The game's side of the hand shapes is `J.keys` in `js/rig.js` (`rebindDigits`, `digitPose`): a hand that brings its own shapes goes between them; every hand in the game today has none, so nothing about them changed.
- Everybody is played in Tommy's place (`tommy_rig.glb`), so one body at a time.

## From a finished model to a stand-in
`tools/rig/body/inside.py` (a dark wall across each leg of his shorts: sat down you'd see through to his T-shirt), then `under.py` (skin under cloth not drawn), then `body.py`. Known, sat right down with the knees up: the back hem of Ronnie's and Alfie's shorts stays on the shin (it's weighted half to the shin), and the sides of Noah's T-shirt show through the legs of his.

## Every person's own emotes, made again (the owner, 31 December 2026: "re animate all emote to be the same amount of animation as the current emotes")
The 64 (four each, `CHAR_EMOTES` in `js/emotes.js`) brought up to the four everybody has. `person.sh <who> <stand-in folder> <out folder>`: all four of someone's filmed and joined, about a minute and a half. `moved.mjs <stand-in folder> <emote,...>`: how much each moves.

**The amount** (`moved.mjs`, on the new bodies). The four: 760 to 3,300 degrees a second in all, the body on its own (hips, chest, head, legs) 260 to 1,340, as good as still 0 to 2% of the time, weight travels 79 cm or more. The old own ones: often 30 to 150 for the body, still for 10 to 50% of it, weight travels nothing. Every own emote is to reach:
- body 260 or more, all 760 or more, still 5% or less and never longer than 0.25 s (unless being still IS the joke for a moment: then a breath, a look, a weight change goes on underneath), weight travels 60 cm or more, a step or a foot lifted at least once unless he's sat, lying or kneeling.
- The number's a floor, not the aim: movement that means something, never a wobble or a bounce to fill it. No up-and-down bobbing at rest (the owner).

**What makes it look like a person**
1. Beats: get ready (the opposite way first), do it, go a little past, settle, react. Something happens at least every 0.6 to 0.8 s.
2. It starts at the feet and hips: weight goes over before an arm lifts; hips, chest, shoulder, elbow, wrist, fingers, each 0.03 to 0.12 s after the last (`spring(t, t0 + d)`).
3. Feet are planted (`stood`, `plant`, `step`): no sliding, no floating, heels up as a knee gives. He leans from the ankles and hips, not the waist alone.
4. Two arms never do the same thing at the same time unless they're holding the same thing. No straight, hanging or stuck-out arm: elbows bend, hands do something.
5. Head and eyes lead (look first, then turn), the face acts with it (`K.face`: brow, jaw, smile, blink).
6. Hands are hands: relaxed curl at rest, wrapped round what they hold, fingertips together; nothing through a prop, a leg or his clothes.
7. In and out: it grows out of how he was stood, and goes back the way he came (arms down in front, not through the chest), no pop at either end.
8. Something that's quick is quick (0.08 to 0.15 s) and something heavy is slow: weight in props too (a bucket sags the arm, a rod whips).
9. Joints stay inside `js/joints.js`: no elbow or knee backwards, no arm through the body.
A real person's recording where it helps (jumps, slides, falls, a jig): `tools/anim/flip.py` shows how the backflip's was made ready (Carnegie Mellon's free ones only; never Mixamo, never another game's).

**What doesn't change:** the joke, the words, the sounds, the props and who else is in it; `cam`; its place on the wheel. It may run up to 1 s longer or shorter (`dur`). Everything a function of `t` and his own sizes, so every screen shows the same.
