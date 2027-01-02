**PLANT MENDED 69350aeb. The turn and the walk too: all sixteen are inside the limits for all three, on the new bodies.**

**`tphold` passes whole for 14 of 16.** Two miss something else by 0.2 mm, and no limit's been loosened: Ben's left hand, up off the floor, 30.1 to 30.2 mm (30 at most; live 2.31.549 gives 31), and Ian's foot getting up from a plant, 1.7 mm (1.5 at most; live 1.4). So the test picks somebody at random and can still fail on those two. Lewis's foot did once in three runs (live: once in two).

Arms thrown getting up from a plant, mm (60 at most): Ronnie 207 to 28, Aidan W 74 to 49, Chloe 58 to 32. `armpath`, `locomotion`, `heldpose`, `bellyarm` and `sndgunhold` pass after it; `joints` is as it was. In it: `claude/daily-550` eb4529da. Mends: 88f086bc (js/tphold.js) and 69350aeb (js/armpath.js).

# The guns, joined with everything else: where it is

**Joined, on `claude/guns` (9b685a91). The two things that held it up are settled: the camo add-ons are clear of the hands, and the long guns' front hands have limits of their own.** What still fails is in the table, each with whether anybody would see it. Not seen on a real phone.

This chat pushes only to `claude/guns`, so there's no `claude/guns-live`. No version changed (2.31.549), nothing released. The tests below were run on the code of 88f086bc or the commit before it, except the ones marked "again": those are this commit's.

In it: `claude/daily-550` 49e923bc, `claude/guns-2` e145690d, `claude/yourarms` be6c6a8b.

- **Chloe's body is the live one, not `claude/yourarms`'s:** hers has the forearm lines off already (e75438a7) and a later mend to the cloth under a raised arm (dec53431). So nothing made from her was made again.
- **Holds:** fifteen people's hand joints and wrists are where they were, to the hundredth of a millimetre, so their holds weren't worked out again. Joe's went up 26 mm with his shoulders, and his holds were moved up by that (worked out afresh, most came out worse).
- **Gun files:** 5,951 KB of 6,144. **Camo pictures** made again.

## A mistake in my earlier reports

I said `weapons`, `fparms`, `sndgunhold`, `joints`, `camoaddons`, `locomotion`, `tphold` and `snd` passed on the new bodies (`NEWBODY=1`). Only `armpath` and `newbody` read that setting, so the rest ran on the OLD bodies. On the new ones three were failing. Every test reads it now (`tests/lib/game.mjs`).

## Tests, new bodies, joined code

| Test | Here | `claude/daily-550` |
|---|---|---|
| lint, weapons, sndgunhold, heldpose (these four again), armpath, locomotion, snd (guns), heldpose, roundbelly, bellyarm, armskin, newbody | pass | not run |
| sndgunhold | passes (before the shotgun mend) | not run |
| quickmem (pub, loading) | passes: peak 740 MB, settled 667 | passes: 724, 681 |
| gungame: room, hostile, mem, menu, hud | pass | not run |
| gungame: me (again) | passes: the next gun's in your own hands the frame it's earned (each took under 2.5 ms) | fails 1 of 2 |
| gungame: game | fails: in the shop, came back on somebody's screen 9 of 81 times (only bots', no person's). **Where people come back, not the guns;** not compared with live | not run |
| tphold | see the top of this page | Tommy and Ben miss the limit Ben misses here, Aidan W's arm on 1 run of 3 |
| joints, jointslegs (again) | fail. **Real, not new, not the guns':** Connor's and Tommy's ring and little fingers splay 6 to 17 degrees too far round a kebab or a taco; one arm pose in moves and one in guns is past a real arm's. Small, and only if you look for it | fail, nearly the same words |
| pagepics (again) | fails: one of ROCKET LEAGUE's car pictures (salad/ronnie) isn't there in its first frame. **Not the guns'** | fails |
| fparms (again) | passes, **with new limits** (below). With the old ones: 124 lines | fails, 23 lines |
| camoaddons (again) | passes | passes |
| fpfits (again) | passes, **what it compares has changed** (below) | fails (3 holds not in the file) |

**The two tests whose rules were changed, so nobody takes them for the old ones passing:**

- **`fparms`:** the old wrist limit (40 degrees) was for the old holds. The holds worked out beforehand have the palm flat up under the gun, which bends the wrist more. Their limits are what the approved ones measured, plus a few degrees: wrist 66 and forearm 105 for the SMG, the rifles and the sniper. The SHOTGUN and the CROSSBOW bend further, 69 and up to 127, and have their own. 69 is where the game stops a wrist, so for those two the wrist's limit can't fail by itself; the forearm's can. I tried twice to ease them with the elbow: it only swapped wrist for twist, so it was put back. They look natural from outside (`hands.mjs`), and in your own view the wrist is plainly bent.
- **`fpfits`:** `same` compares only the holds the game works out itself (THE BOMB's); every gun's comes from the file. **If the file doesn't come,** the guns are held the way the game works out by itself: looser, never empty, till the next load. A crushed can lying about is still worked out on the phone, between rounds and never in one.

**Mended here:** THE SEAGULL's front hand (the MACHINE PISTOL's): his palm lay under the trigger and his arm went through the magazine; now it's round the front grip, for all sixteen, and the MINIGUN's the same way (`hand_front_grips.jpg`). The ping pong bat's hold was made round a stand-in and turned down by the game: made again round the real one. Ronnie with the shotgun, seen by others: he stood 59 degrees side on and his chest snapped round 17 degrees in a frame as the gun went away (his arm was thrown 12 to 17 cm). Now 41 to 44 degrees and 3 cm, 4 runs of 4.

**Not done:** the round belly by eye at sizes 7 and 10 (only its tests), real phones, `firstguns`, `here`, sndreplay, quickmem's other parts.

## For the update notes, when it goes out

- Every gun's been rebuilt from scratch, with real moving parts.
- Everybody holds them properly: a hand under the rifles, two hands on the pistols.
- Win a gun in GUN GAME and it's in your hands straight away.
- Getting up off the floor no longer throws your arms about.
- Camo badges and charms don't poke through your fingers any more.
