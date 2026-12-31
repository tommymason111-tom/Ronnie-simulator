# How far a real body bends (everybody's joint limits)

The owner, 30 December 2026: "The hands mainly but body parts and joints should only be able to move certain ways, for example they shouldn't be able to bend backwards in unnatural ways. But this should be calculated for body parts as a normal thing across all of the people in the game".

- **The table:** `tools/rig/limits.json`, one for everybody (a joint's limits don't depend on how long the arm is). `max` is never passed; `easy` is where ordinary moves stay. Hinges (elbow, knee, the middle and end joints of a finger, the thumb's end) turn one way only.
- **Where it stands:** `js/bodyrules.js` has rules for the elbow, the forearm's roll, the wrist and the head, but only for Tommy in layers (`rag.layers`), so nobody in the live game has them. **Arms: `js/joints.js`, everybody (below).** Hands: `jointLimits` (docs/characters/hands.md). Falls: `js/ragdoll.js` `partDefs` has its own swing limits. To do: all of them from the one table, for all sixteen people, then a check of every animation and emote for each of them.
- **Not the rules' job:** a pose that breaks them is a wrong pose. Mend the animation where it's made; the limit is the safety net, so nothing pops when it's reached (ease into it over the last 10 degrees).
- **Where the numbers are from** (sources differ by 5 to 20 degrees, so these are rounded, for a person who isn't a gymnast): American Academy of Orthopaedic Surgeons values as given in the Sports Health table (PMC8167346) and the Plastic and Reconstructive Surgery Global Open 2020 supplement; the Australian DVA table 3.5.1; hands from PMC9218764, PMC4372184 and PMC6558380.

**Checked against today's game (31 Dec, 2.31.541).** `tools/studio/capture.mjs` records anybody doing anything in the game, `tools/studio/joints.py` holds it against the table. Sixteen people, 2,149 moves: about 8,200 faults, from 30 causes. The list, the cause of each and the line of code: `docs/characters/joint-faults.md`. The biggest: an arm is pointed (`rag.aim`) without its elbow or palm being turned to match, in 198 moves, on everybody.

## Arms: `js/joints.js`

One pass over both arms of every body, last thing before the hands go on (`js/ragdoll.js` `sync` calls `armsWithin`). Only what's drawn moves: the bones and the hand. The physics and the pose stay as they were. First-person arms (`rag.fp`) are skipped. `ARMS.on = false` turns it off (the tests' "before").

- **What it does, in order:** the elbow swings about the line from shoulder to wrist to wherever's least wrong (`cost`: shoulder, forearm, wrist, and out of their own body); the upper arm rolls till the elbow is a hinge; the forearm takes the hand's turn, then the wrist; only then does the hand give way.
- **A hand told where to be** (`askHand`: guns, js/tphold.js `turnTo`) or holding something (`freeTurn` in js/grips.js: food and drink may turn about their own up and down, and the bitten end or the rim goes to the mouth) keeps its place.
- **Traps:** the forearm bone must roll with the hand from how each person was MADE (`A.made`: Ronnie's palms are 66 degrees round from everyone else's; left out, his wrists were wrung round and no fault count showed it). An elbow must never go further into the body than it was posed (`clear`: Chloe's went through her chest on a pistol). `LINES` is each person's own arm line and trunk: a new or changed model needs `python3 tools/studio/armlines.py`. Look at close-ups as well as the count.
- **Cost, 20 people at once, millionths of a second each a picture:** about 7 walking, 19 running with a gun, 15 aiming, 21 eating (a quiet machine's best; it swings a lot with load).
- **Tests:** `joints` (four people: past a limit, in their own body, wrung wrists, what's held where it should be), then `tphold`, `sndgunhold`, `forearm`, `grips`, `bites`. For all sixteen: `tools/studio/everybody.mjs`, `causes.py`, `inside.py`.
