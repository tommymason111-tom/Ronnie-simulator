# People: bodies, hands, clothes, emotes, falls

**First:** `CHARACTER_ANIMATION_STANDARDS.md` (repo root), then `docs/characters/` (`hands.md`, `grips.md`, `animation_principles.md`, `plan.md`).

**Sixteen:** Ronnie, Tommy, Chloe, Lewis, Harry, Aidan (O), Noah, Oliver, Dylan, Connor, Ethan, Ian, Alfie, Aidan W, Joe, Ben. Who they are, their colours, lines and attacks: `js/squad.js` (Tommy: `js/tommy.js`). Models `assets/squad/*.glb`, `assets/tommy.glb`: one mesh each with its clothes painted on, so a new colour or print is a repaint and a new shape is a new garment (`js/emotekit/` has fitted ones).

**Files.** `js/ragdoll.js` (bodies, limp, getting up), `js/falls.js` (how they go down: every game's hits), `js/rig.js`, `js/gait.js` (walking), `js/emotes.js` and `js/emotekit/` (emotes), `js/idles.js` (standing about), `js/hands2.js`, `js/handrig.js`, `js/anatomy.js` (their hands), `js/grips.js`, `js/hold.js`, `js/tphold.js` (holding things). Made beforehand by `tools/rig/` and `tools/hands/`.

**The owner's calls**
- Everybody uses their OWN hands, skin, arms and proportions, always. One skin tone from head to toe.
- They're real friends: the joke's never cruel, nothing private, clothes stay on.
- No bobbing up and down while standing. Feet on the ground.
- Nothing from another game: no animation files, no copied dances' data. No Mixamo.
- Walking is a recorded person's, for everybody, and clothes stay still on the body as they move (1 January 2027: "stop the clothes/body shaking when they move", "weird side to side still when walking"). A big lad may stand a touch wider, never waddle. A pint's carried still and upright, the elbow hanging. `js/gait.js`; `locomotion`, `walkmoves` (stopping, sideways, steps, over a connection, carrying) and `rigdetail` check it.
- People go down differently depending on where they're hit, and how fast (the owner's pick, floppy falls). How long they're down, and your own view as you fall, stay as they were.
- Outfits: nothing's made until the owner's picked from the list (`docs/wiki/requests-2026-12-28-ideas.md`).

- Big bellies are ROUND (2 January 2027, "Yes round off"): full, fullest a bit under half way, resting on the legs, never a point. As wide (within 3%) and as far out (within 6%) as before; sizes 1 to 3 hardly change.

**Dylan in his workshop** (DYLAN'S DINGERS): `js/dingers/dylan.js`, 26 acts and his talking, on the game's own body; a new act is one entry in its `MOVES` and one name in `js/dingers/acts.js`, then `PART=acts,cuts` of `tests/dingersdylan.test.mjs`.

**New bodies** (the owner, 2027-01-01: everybody gets their natural body, in their own clothes; no heavier on a phone than today's): behind `sessionStorage rs_newbody` = `'1'`, off for players. All sixteen have theirs (`docs/newbodies/all.jpg`; what's still wrong: `docs/newbodies/LEFT.md`). Who has one: `js/bodies.js`; how to make the next: `tools/rig/newbody/README.md`; `tests/newbody.test.mjs`. Any test runs on them with `RS_SS=rs_newbody=1` in front.

**Traps**
- A SPIKY ELBOW IS A FOREARM SHORT OF BONES, not a pose. `tools/rig/detail.py` hangs a limb's skin bones on the skin's own points, so a forearm thinned to long triangles got hardly any: Dylan 4 and 7 where a full arm has 24, triangles up to 84 mm where Lewis's are 20, one bone carrying everything from 24 to 76 mm past the elbow. Cured in his file, and Chloe's, Alfie's and Ronnie's, by `tools/rig/armfill.mjs` (bones level along the forearm, long triangles cut where they lie) and `tools/rig/armhands.mjs` (his finished hands carried over point for point: `tools/hands/build.mjs` makes them a few mm different today, and every ready-made hold goes stale). `tests/elbows.test.mjs`. Dylan's was done with the first version of the tool: clean at 100 degrees, not at 130 as the other three are; doing his again would change him in every mode.
- A forearm point that counted as the hand's (0.35 of its weight or more) has to go on counting, or that person's ready-made holds all go stale (`handLooks`); weight left on a bone over 5 cm away tears the wrist. `armfill.mjs` keeps both.
- Dylan's sleeves ballooned at the shoulder: he'd no `girdle` (`js/squad.js` `rig.bind`; Chloe and Joe have). In his workshop his body has one of its own, 18 degrees (`SHOULDERS` in `js/dingers/dylan.js`); everywhere else he's as he was. The finished skin's lists are shared by every body of a model, so a girdle for one body only must have its own copy (`ownShoulders`, `js/rig.js`; `dingersdylan` `PART=own`). Without the copy the lobby's Dylan changed too.
- Chosen (the owner, 2027-01-02): everybody's NEW body has shoulders that slope, `girdle: 10` in `js/bodies.js` (Chloe as she was). Today's bodies are as they were: the other fourteen (not Chloe, Joe) stand with the same flat, puffed shoulders. The line from neck to sleeve falls 15 degrees or less (Chloe's falls 25): Aidan, Oliver, Aidan W, Alfie and Noah 3 or less, Connor, Ronnie, Lewis, Ethan, Ian, Tommy and Dylan 7 to 10, Harry 12, Ben 15. A girdle each is two or three numbers in `rig.bind`, but it moves that person's arms in every mode: their idles, emotes, guns, first person and hanging hands all want looking at, and long shoulder triangles may want halving first (`tools/rig/shouldersplit.py`, then their finished hands carried over).
- `legTo` (`js/emotekit/kitb.js`) can be up to 7 mm out with a nearly straight leg: `leg()` in `js/dingers/dylan.js` is exact.
- A big belly is one sum, `swellAt` in `js/armpath.js`, over what `bellyLine` measures off each skin once (how far out the front is, how wide the sides are, by height). Its knobs are `BELLY`. Only the points move, not the way the skin faces the light (that would be a second list on the chip), so a belly's shading is its thin shirt's. A width measured too small at one height flings the hips out (Lewis, Oliver): `H` has a floor.
- A skin let go of while its model's still arriving turns somebody solid black (`blackbody`).
- A pose baked beforehand must be baked again if the rig changes, or a hand's off by a finger.
- A body's speed set in the physics' `preStep` bypasses its joints (elbows came off their hinges): `postStep`, as `js/falls.js` does.
- Measure an arm by its bones, not by eye in one picture; look from the front and the side.

**Emotes, the standard (31 December 2026):** every emote moves as much as the four everybody has: the numbers, the rules and how to film one on a new body are in `tools/studio/emotes/README.md`; its tools aren't in yet.

**Quickest tests.** `floppy` (`FL_ONLY=lab`: 480 falls in plain Node, 16 s), `anatomy`, `arms`, `getup`, `emotesb`, `emotesc`, `blackbody`, `idles`; more: `python3 tools/where.py <the emote or person>`.
