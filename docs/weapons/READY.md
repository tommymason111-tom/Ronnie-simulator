**PLANT MENDED 69350aeb. The turn and the walk too: all sixteen are inside the limits for all three, on the new bodies.**

**`tphold` passes whole for 14 of 16.** Two miss something else by 0.2 mm, and no limit's been loosened: Ben's left hand, up off the floor, 30.1 to 30.2 mm (30 at most; live 2.31.549 gives 31), and Ian's foot getting up from a plant, 1.7 mm (1.5 at most; live 1.4). So the test picks somebody at random and can still fail on those two. Lewis's foot did once in three runs (live: once in two).

Arms thrown getting up from a plant, mm (60 at most): Ronnie 207 to 28, Aidan W 74 to 49, Chloe 58 to 32. `armpath`, `locomotion`, `heldpose`, `bellyarm` and `sndgunhold` pass after it; `joints` is as it was. In it: `claude/daily-550` eb4529da. Mends: 88f086bc (js/tphold.js) and 69350aeb (js/armpath.js).

# The guns, joined with everything else: where it is

**Joined, on `claude/guns`. NOT READY TO GO LIVE (2 January 2027): on your own screen the left wrist bends too far on the long guns, and some camo add-ons cut into a hand.** Both are mine and come next.

This chat pushes only to `claude/guns`, so there's no `claude/guns-live`. No version changed (2.31.549), nothing released. The tests below were run on the code of 88f086bc, or the commit before it with the same game code; the camo pictures came after.

In it: `claude/daily-550` 49e923bc, `claude/guns-2` e145690d, `claude/yourarms` be6c6a8b.

- **Chloe's body is the live one, not `claude/yourarms`'s:** hers has the forearm lines off already (e75438a7) and a later mend to the cloth under a raised arm (dec53431). So nothing made from her was made again.
- **Holds:** fifteen people's hand joints and wrists are where they were, to the hundredth of a millimetre, so their holds weren't worked out again. Joe's went up 26 mm with his shoulders, and his holds were moved up by that (worked out afresh, most came out worse).
- **Gun files:** 5,951 KB of 6,144. **Camo pictures** made again.

## A mistake in my earlier reports

I said `weapons`, `fparms`, `sndgunhold`, `joints`, `camoaddons`, `locomotion`, `tphold` and `snd` passed on the new bodies (`NEWBODY=1`). Only `armpath` and `newbody` read that setting, so the rest ran on the OLD bodies. On the new ones three were failing. Every test reads it now (`tests/lib/game.mjs`).

## Tests, new bodies, joined code

| Test | Here | `claude/daily-550` |
|---|---|---|
| lint, weapons, armpath, locomotion, snd (guns), heldpose, roundbelly, bellyarm, armskin, newbody | pass | not run |
| sndgunhold | passes (before the shotgun mend) | not run |
| quickmem (pub, loading) | passes: peak 740 MB, settled 667 | passes: 724, 681 |
| gungame: room, hostile, mem, menu, hud | pass | not run |
| gungame: me | fails 3 of 3 (no hold for 3 frames as a gun's earned) | fails 1 of 2, the same words |
| gungame: game | fails: in the shop, came back on somebody's screen 9 of 81 times (no person's) | not run |
| tphold | see the top of this page | Tommy and Ben miss the limit Ben misses here, Aidan W's arm on 1 run of 3 |
| joints, jointslegs | fail | fail, nearly the same words |
| pagepics | fails | fails, the same words |
| **fparms** | **fails, 124 lines: the left wrist 46 to 69 degrees on the long guns (40 allowed)** | fails, 23 lines: about 41 to 43 |
| **camoaddons** | **fails: add-ons through a hand on the MACHINE PISTOL, ASSAULT RIFLE and BATTLE RIFLE** | passes |
| fpfits | fails: 26 of Ronnie's holds aren't what the game would work out (they're from the solver, tools/hands) | fails on something else (3 holds not in the file) |

**Mended here:** Ronnie with the shotgun, seen by others: he stood 59 degrees side on and his chest snapped round 17 degrees in a frame as the gun went away (his arm was thrown 12 to 17 cm). Now 41 to 44 degrees and 3 cm, 4 runs of 4.

**Not done:** the round belly by eye at sizes 7 and 10 (only its tests), real phones, `firstguns`, `here`, sndreplay, quickmem's other parts.

## For the update notes, when it goes out

- Every gun's been rebuilt from scratch, with real moving parts.
- Everybody holds them properly: a hand under the rifles, two hands on the pistols.
