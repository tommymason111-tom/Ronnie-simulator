# The guns, joined with everything else: where it is

**DON'T PUT THIS LIVE YET (2 January 2027, 16:00).** It's joined, but on the new bodies other people's arms move wrongly with the new holds: `tphold` fails on every run, and `claude/daily-550` mostly passes it. Seen from outside: the left arm is thrown 9-20 cm in a frame getting up from a plant (6 at most), the gun points up to 65 degrees off the chest in a quick turn (55 at most), and it shakes 4-5 mm a frame at a walk (3 at most). Being mended now.

**A mistake of mine in the earlier reports:** I said `weapons`, `fparms`, `sndgunhold`, `joints`, `camoaddons`, `locomotion`, `tphold` and `snd` passed with the new bodies on (`NEWBODY=1`). Only `armpath` and `newbody` read that setting. The others ran on the OLD bodies, as those were still the default then, so those passes say nothing about the new ones. In the joined code the new bodies are the default. To be sure which you have: `RS_SS=rs_newbody=1` (or `0`).

**Joined** on `claude/guns` itself (this chat pushes only there; make `claude/guns-live` from it if you want that name). Not live, no version changed (2.31.549 from `claude/daily-550`).

In it: `claude/daily-550` 49e923bc, `claude/guns-2` e145690d, `claude/yourarms` be6c6a8b, and the guns and holds the owner looked at.

- **Chloe's body is the live one, not `claude/yourarms`'s:** the live one has her forearm lines off already (e75438a7) and a later mend to the cloth under her raised arm (dec53431), which the other would have undone. So nothing made from her needed making again.
- **Holds:** measured on the joined bodies, fifteen people's hands are the same to the hundredth of a millimetre, so their holds stand. Joe's hands went up 26 mm with his shoulders: his are worked out again.
- **Aiming down the sights isn't in it.**
- **Lint passes.** Also on the joined code, new bodies: `sndgunhold` passes; `joints` and `jointslegs` fail with the same words as `claude/daily-550`.
