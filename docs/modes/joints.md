# How far a real body bends (everybody's joint limits)

The owner, 30 December 2026: "The hands mainly but body parts and joints should only be able to move certain ways, for example they shouldn't be able to bend backwards in unnatural ways. But this should be calculated for body parts as a normal thing across all of the people in the game".

- **The table:** `tools/rig/limits.json`, one for everybody (a joint's limits don't depend on how long the arm is). `max` is never passed; `easy` is where ordinary moves stay. Hinges (elbow, knee, the middle and end joints of a finger, the thumb's end) turn one way only.
- **Where it stands:** `js/bodyrules.js` has rules for the elbow, the forearm's roll, the wrist and the head, but only for Tommy in layers (`rag.layers`), so nobody in the live game has them. Hands: `jointLimits` (docs/characters/hands.md). Falls: `js/ragdoll.js` `partDefs` has its own swing limits. To do: all of them from the one table, for all sixteen people, then a check of every animation and emote for each of them.
- **Not the rules' job:** a pose that breaks them is a wrong pose. Mend the animation where it's made; the limit is the safety net, so nothing pops when it's reached (ease into it over the last 10 degrees).
- **Where the numbers are from** (sources differ by 5 to 20 degrees, so these are rounded, for a person who isn't a gymnast): American Academy of Orthopaedic Surgeons values as given in the Sports Health table (PMC8167346) and the Plastic and Reconstructive Surgery Global Open 2020 supplement; the Australian DVA table 3.5.1; hands from PMC9218764, PMC4372184 and PMC6558380.

**Checked against today's game (31 Dec, 2.31.541).** `tools/studio/capture.mjs` records anybody doing anything in the game, `tools/studio/joints.py` holds it against the table. Sixteen people, 2,149 moves: about 8,200 faults, from 30 causes. The list, the cause of each and the line of code: `docs/characters/joint-faults.md`. The biggest: an arm is pointed (`rag.aim`) without its elbow or palm being turned to match, in 198 moves, on everybody.

