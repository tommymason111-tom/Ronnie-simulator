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

**Traps**
- A skin let go of while its model's still arriving turns somebody solid black (`blackbody`).
- A pose baked beforehand must be baked again if the rig changes, or a hand's off by a finger.
- A body's speed set in the physics' `preStep` bypasses its joints (elbows came off their hinges): `postStep`, as `js/falls.js` does.
- Measure an arm by its bones, not by eye in one picture; look from the front and the side.

**Quickest tests.** `floppy` (`FL_ONLY=lab`: 480 falls in plain Node, 16 s), `anatomy`, `arms`, `getup`, `emotesb`, `emotesc`, `blackbody`, `idles`; more: `python3 tools/where.py <the emote or person>`.
