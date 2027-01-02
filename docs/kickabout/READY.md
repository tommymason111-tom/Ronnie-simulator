NOT YET: last GitHub run still going (1f993be0a)

KICK ABOUT: six a side at The Astro, Waterside Farm. Not live: it waits for the owner's yes.

**Look at**
- `opening-new-people.mp4`: the whole opening (45 s), everybody in their new body.
- `kits.jpg`: all sixteen in both kits. `kits_hoods.jpg`: just Joe and Ian, close up, standing, running and arms up.

**The numbers** (limit in brackets)
- Most drawn: 437k triangles (500k), 59 draws (90).
- Memory: about 240 MB, level over six matches (500).
- A step of the match: 0.08 ms (1).
- Longest stop: 312 ms here (250), once, on the first picture of the line-up. This machine draws without a graphics chip, and about 16 ms of it was ours when it was measured. **It has to be looked at on a real phone.**

**Pass on the last code, here**: fiveskit, fiveslook, fivesopening, fivesgoal, fivesreplay, fivesui, fivescorner, fivesmoves, lint.

**Fail, and aren't KICK ABOUT's**
- fivesview: in a falling tackle the hands go 6 to 12 cm under the grass. The same on claude/next (`js/armpath.js`, the arms' own work).
- fiveskit and fivesui on iPhone: the cup's two-line names measure 1.8 px over the bottom of their box. The letters are 13 px in a line the iPhone counts as 16, so it's the blank under them. The same on claude/next.
- The rest of the suite: nothing found that only KICK ABOUT broke, but it isn't all of it. About 77 tests never finished and 13 were cut off by time.

**On GitHub, the last game code (1f993be0a), ten jobs, Android and iPhone**: 32 ok, 6 failed. Four of the six are the ones above. The other two: the line-up took 14.7 s on that slow machine (limit 12; it passed when run again), and "GOAL!" was looked for after a stall had outlasted it (claude/next fails it the same way; the check now measures again if its own wait overran, and passes). "The scran was never ready" on iPhone was the check reading 0 seconds as never: mended, not run again on iPhone.

**Not perfect**
- Ian's shirt has a small crease on top of each shoulder when his arms lift.

**The owner's to decide**
- Ethan's goal celebration (already in the live game) shouts a real club's words and holds up a scarf, and Chloe's says "UCL EARS". Keep them in the football or not?

**To put it live, after the yes**: merge this branch, then
`python3 tools/release/bump.py . <version> "KICK ABOUT: six a side at The Astro, Waterside Farm, rebuilt to look like the real place"` and `python3 tools/stamp.py`.
