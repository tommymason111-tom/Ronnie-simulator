# IMPOSTER (`imposter`)

A room game at the Oysterfleet: jobs, a kill, a bell, a vote.

**Files.** `js/imposter.js` (the game, 170 KB: grep first), `js/impgames.js` (the jobs: `makeGame(kind, o)`), `js/impscreens.js` (its panel), `js/impeject.js` (the film of somebody being thrown out), `js/impreplay.js` (the film of the kill: the pattern for any replay), `js/impseal.js` (roles sealed so nobody can read them off the wire).

**The owner's calls**
- TWO imposters at most.
- No name tags over anyone during a game.
- The people being voted on, the vote and the replay fit a phone with twenty in the room.

**Traps**
- Everything secret goes through `js/impseal.js`. Every message reaches everybody.
- A message sent once can be missed: a phone that was down as the bell rang must ask, and be told, when it's back (`tests/mpcatchup`).
- Time by the clock, never by adding up frames (the role card once took far too long on a slow phone).
- Known: cooldowns still count capped frames; the banner sits over the jobs box with twenty in.

**Quickest tests.** Drive a job with `makeGame(kind, o)` on a fake clock. `ghosts`, `imp4`, `impeject`; more: `python3 tools/where.py imposter`.
