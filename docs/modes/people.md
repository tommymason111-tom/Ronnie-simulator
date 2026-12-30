# People: bodies, hands, clothes, emotes, falls

**First:** `CHARACTER_ANIMATION_STANDARDS.md` (repo root), then `docs/characters/` (`hands.md`, `grips.md`, `animation_principles.md`, `plan.md`).

**Sixteen:** Ronnie, Tommy, Chloe, Lewis, Harry, Aidan (O), Noah, Oliver, Dylan, Connor, Ethan, Ian, Alfie, Aidan W, Joe, Ben. Who they are, their colours, lines and attacks: `js/squad.js` (Tommy: `js/tommy.js`). Models `assets/squad/*.glb`, `assets/tommy.glb`: one mesh each with its clothes painted on, so a new colour or print is a repaint and a new shape is a new garment (`js/emotekit/` has fitted ones).

**Files.** `js/ragdoll.js` (bodies, limp, getting up), `js/falls.js` (how they go down: every game's hits), `js/rig.js`, `js/gait.js` (walking), `js/emotes.js` and `js/emotekit/` (emotes), `js/idles.js` (standing about), `js/hands2.js`, `js/handrig.js`, `js/anatomy.js` (their hands), `js/grips.js`, `js/hold.js`, `js/tphold.js` (holding things). Made beforehand by `tools/rig/` and `tools/hands/`.

**The owner's calls**
- Everybody uses their OWN hands, skin, arms and proportions, always. One skin tone from head to toe.
- They're real friends: the joke's never cruel, nothing private, clothes stay on.
- No bobbing up and down while standing. Feet on the ground.
- Nothing from another game: no animation files, no copied dances' data. No Mixamo.
- People go down differently depending on where they're hit, and how fast (the owner's pick, floppy falls). How long they're down, and your own view as you fall, stay as they were.
- Outfits: nothing's made until the owner's picked from the list (`docs/wiki/requests-2026-12-28-ideas.md`).

**Dylan in his workshop** (DYLAN'S DINGERS): `js/dingers/dylan.js`, 26 acts and his talking, on the game's own body; a new act is one entry in its `MOVES` and one name in `js/dingers/acts.js`, then `PART=acts,cuts` of `tests/dingersdylan.test.mjs`.

**Traps**
- A SPIKY ELBOW IS A FOREARM SHORT OF BONES, not a pose. `tools/rig/detail.py` hangs a limb's skin bones on the skin's own points, so a forearm thinned to long triangles got hardly any: Dylan 4 and 7 where a full arm has 24, triangles up to 84 mm where Lewis's are 20, one bone carrying everything from 24 to 76 mm past the elbow. Cured in his file by `tools/rig/armfill.mjs` (bones level along the forearm, long triangles cut where they lie) and `tools/rig/armhands.mjs` (his finished hands carried over point for point: `tools/hands/build.mjs` makes them a few mm different today, and every ready-made hold goes stale). `tests/dingersdylan.test.mjs` `PART=arms`.
- OPEN: the same fault, measured at 100 degrees but not fixed: CHLOE (9 and 12 forearm bones: a spike as big as Dylan's was), Alfie (11 and 8) and Ronnie's right arm (6): hard corners. `armfill.mjs` has only been tried on Dylan.
- OPEN: Dylan's sleeves balloon at the shoulder with his arms folded or up: his shoulder's the rig tool's guess and he has no `girdle` (`js/squad.js` `rig.bind`; only Chloe and Joe have). Tried with one, they go; but it moves his arms in every mode, so it wants `tools/rig/shoulder.py`'s measure and all his emotes looked at.
- `legTo` (`js/emotekit/kitb.js`) can be up to 7 mm out with a nearly straight leg: `leg()` in `js/dingers/dylan.js` is exact.
- A skin let go of while its model's still arriving turns somebody solid black (`blackbody`).
- A pose baked beforehand must be baked again if the rig changes, or a hand's off by a finger.
- A body's speed set in the physics' `preStep` bypasses its joints (elbows came off their hinges): `postStep`, as `js/falls.js` does.
- Measure an arm by its bones, not by eye in one picture; look from the front and the side.

**Quickest tests.** `floppy` (`FL_ONLY=lab`: 480 falls in plain Node, 16 s), `anatomy`, `arms`, `getup`, `emotesb`, `emotesc`, `blackbody`, `idles`; more: `python3 tools/where.py <the emote or person>`.
