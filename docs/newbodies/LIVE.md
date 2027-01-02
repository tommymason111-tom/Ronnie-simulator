# The new bodies are live: 2.31.548, 2 January 2027, 13:38 UTC, commit 48f34373

- In it: everybody's new body, sloping shoulders, the new walk, the steady can, and the round bellies (claude/round-bellies). On the owner's word.
- Undo: `tools/release/undo.sh <new version> dc298d6a`; only the bodies off: `ON` in `js/bodies.js`.
- Next: 2.31.549, the cars. Then 2.31.550, the guns.
- Mended on claude/newbodies-2, for the next update: Joe's worm (his thumb went 7 cm into the floor; now under 1); the new 3D portraits are fetched ahead like the old ones were (the locker, CAMOS and your numbers opened without them for a blink): `window.FACE_D` is said in index.html, written by tools/stamp.py from `ON` in js/bodies.js.
- The full checks (run 53283243575, 9d0e9739, before the last mends): every iPhone place, VR, both chaos bots, places, the 20-player game, Imposter and the lobby play through (the ones that failed there, run here on live's code and ours: both the same). Nothing crashes or freezes anybody.
- Failed on 2.31.546 too, run side by side: gpumem (251 MB, ours 239), crashstress's menus one, retch, fivescorner, newlobby's bubbles and plane, emotesc's pints, propsmp, sweepmp, lobby's ready card, bubbles, rig.
- Ours, small, left: the edge of Chloe's short sleeve crumples and there's a gap under Dylan's with an arm right up; Ian's shoulder 6 degrees past for 0.1 s reloading the brown sauce; connor's and tommy's little fingers splay 6 to 17 degrees too far round a kebab or a taco (`jointslegs`); aidan's crisps 2 cm into his palm as he eats (`grips`); the Griddy's goggles a hair high; Ronnie's and Noah's shorts stretch falling over.
- Tests that still name the old body files: bodyprep, onecopy, tommyhands, tommylayers, bodyrules, griddy's "layers", armtone.
- Looked at: everybody's own arms in first person, all sixteen with the SMG. The colours match and the hands are better than the old ones'. Ronnie's sleeve ended in a ragged edge on a short screen: mended here (one number in js/fparms.js, `half`; claude/yourarms doesn't touch that line). Chloe, Lewis and Aidan W still show skin through the top of the sleeve there, less than the old bodies did: for FIRST-PERSON ARMS.
- Not run on 2.31.546: gamefree's garden (47 MB left on the chip after a game, 30 allowed).
