READY: 5b6625186

KICK ABOUT: six a side at The Astro, Waterside Farm. Not live: it waits for the owner's yes.

**Look at**
- `opening-new-people.mp4`: the whole opening (45 s), everybody in their new body.
- `kits.jpg`: all sixteen in both kits. `kits_hoods.jpg`: just Joe and Ian, close up, standing, running, arms up and diving. They've a whole smooth shirt of their own now, not one painted on the hoodie.

**The numbers** (limit in brackets)
- Most drawn: 437k triangles (500k), 59 draws (90); the last runs 432k and 57.
- Memory: about 240 MB, level over six matches (500).
- A step of the match: 0.08 ms (1).
- Longest stop: 246 ms in the last run here, 312 ms in the one before (250), on the first picture of the line-up. This machine draws without a graphics chip. **It has to be looked at on a real phone.**

**Pass on the last code, here**: fiveskit, fiveslook, fivesopening, fivesgoal, fivesreplay, fivesui, fivescorner, fivesmoves, lint, and fives.

**Fail, and aren't KICK ABOUT's**
- fivesview: in a falling tackle the hands go 6 to 12 cm under the grass. The same on claude/next (`js/armpath.js`, the arms' own work).
- fiveskit and fivesui on iPhone: the cup's two-line names measure 1.8 px over the bottom of their box. The letters are 13 px in a line the iPhone counts as 16, so it's the blank under them. The same on claude/next.
- The rest of the suite: nothing found that only KICK ABOUT broke, but it isn't all of it. About 77 tests never finished and 13 were cut off by time.

**On GitHub, the last game code (1d285fcaa), Android and iPhone**: everything passes but the ones above and one more.
- fivesmoves: Tommy's hands turn 5.8 times a second at a run (limit 5.6). It comes and goes there (2 of the last 4 runs) and has never failed here. The arms are another job's, so it's left.
- Mended, all three in the check and not the game: "GOAL!" (looked for before a slow machine had drawn it), "the scran was never ready" (0 seconds was read as never), "2 sent off, 1 crates" (he was still walking to the bench from the far corner).

**The owner's to decide**
- Ethan's goal celebration (already in the live game) shouts a real club's words and holds up a scarf, and Chloe's says "UCL EARS". Keep them in the football or not?

**To put it live, after the yes**: merge this branch, then
`python3 tools/release/bump.py . <version> "KICK ABOUT: six a side at The Astro, Waterside Farm, rebuilt to look like the real place"` and `python3 tools/stamp.py`.
