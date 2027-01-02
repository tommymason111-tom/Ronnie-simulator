# Development status

Where things are NOW, kept short by the chief-of-staff session (agents report to it, they don't edit this). What came before: `docs/wiki/status-to-2026-12-27.md`. The owner's calls: `docs/wiki/decisions.md`. Finding code: `docs/modes/README.md`.

**Last updated:** 2027-01-02. **Live:** 2.31.549 (ROCKET LEAGUE and the garage: all the cars made again, the mod shop, everybody at the wheel from their new body: `docs/salad.md`), 2 January 2027, on the owner's word; before it 2.31.548 (everybody's new body, sloping shoulders, the new walk, a held drink doesn't twitch, round bellies), 2 January 2027, on the owner's word; the new bodies go off again with one line, `ON` in `js/bodies.js`, or all of it with `tools/release/undo.sh <new version> dc298d6a`; only the cars come off with `undo.sh <new version> 48f3437` (before it: 2.31.547, RACE A MATE gets in far quicker (docs/modes/trolley.md, "Getting in"); 2.31.546, Dylan's Dingers always opens; a dropped download never breaks anything, `window.getJs`, and before that 2.31.545, `f4f76db7`), on `claude/ronnie-webxr-quest-x7q4x5` (always check with `git ls-remote`: the local copy of that branch's name is stale).

## Being built (picked by the owner on 28 December, word for word in `docs/wiki/requests-2026-12-28-ideas.md`)
Everything they picked from the 50 ideas is live (2.31.537 and 2.31.538) but the outfits. What's left (the list they asked to see, 28 December):

| What | Where it is |
| --- | --- |
| Narrator: 6 new lines voiced, GUN GAME's said on phones too | **live in 2.31.539** |
| Outfits | waiting for "outfits done" |
| **DYLAN'S DINGERS** (the mod shop) | **live in 2.31.541**: `docs/wiki/requests-2026-12-30-dingers.md`. The customisations come later, when the owner says what they are |
| The lobby's memory going into a game | fixed in `claude/salad`, goes out with the next update |
| **Tommy's body and how he moves** | being made in `claude/tommy-body`, pictures first: `docs/wiki/requests-2026-12-30-tommy-body.md`, `tools/studio/`. Not in the game until the owner says so |
| **The new menus** (owner picked all 56, then 16 attack cards and S&D's score, 29 Dec: one release with all of it) | what was picked, in the owner's words, ticked as it's built: `docs/wiki/requests-2026-12-29-menus.md`. In `claude/salad`: 1 (lobby and games), 3 (mates, scores, trophies, profile, settings), 4 (words, paused, receipt), 5 (S&D, with score D), 6 (5-A-SIDE), 7 (ROCKET LEAGUE, trolleys), 8 (the attack cards, each moving), 2 (locker, guns, cars), and HEAT SEEKER's rows: all of it. Being checked as one release, 2.31.540 |
| Cars in a real 3D garage, pinch to zoom on cars and guns (owner, 28 Dec) | **live in 2.31.539** (`js/garage3d.js`, `js/garageroom.js`, `js/turner.js`; `tests/garage3d.test.mjs`) |
| Maps' sign sheets kept on the phone for next time | **live in 2.31.539**: a map played before draws its signs in 3.7 s instead of 9 (simulated); a first visit is the same, because saved sheets would change the lettering |
| Splitting `js/main.js` (346 KB) | not started; nothing holds it up now |
| Small faults | not started: a few pub item pictures lose sharpness (`AS=level node run.mjs astc`); the NEXT ATTACK pill overlaps for a moment before the layout runs; THROW sits on a banner in Ian's Barbecue; 5-A-SIDE's team page in a room (a note over the top of a card, the mic on the edge of BACK at 320 wide); a big hit bends an arm too far for a moment; shoulders sit high; Ronnie's lettering shows faintly through plain shirts; Lewis's Griddy on his in-game body: his right hand 5 cm high at the goggles, two frames late on beat 15, a knee at 4.84 m/s (the same before 31 December: look again on his new body) |

## Waiting on the owner
- Outfits: which ones from https://claude.ai/artifact/L99dM3RdnL1hnjqoqW9omV (they say "outfits done"). Make none before that.
- The number after LOADED on their iPhone for a first pub game. Is the grey box round the countdown gone?
- 5-a-side: are tackles right or too easy? ROCKET LEAGUE and 5-a-side: is about 4.5 s at kick-off right, and is the keeper's big kick too easy?
- Lewis's still shadows kept between frames: looks very slightly different, so it needs their OK with a picture.
- The light plan's text was cut off at "...plus": the rest was never sent.

## Known faults, live
- Ronnie as others see him: his lower foot is 7 to 10 cm off the floor for a moment in THE GRIDDY, BACKFLIP and SIX SEVEN (`node run.mjs emotekit_shared`): put right in the four emotes made again (`claude/emotes`, not live yet).
- 5-a-side's scene is still held in memory after going on to another map (`SK=pub node run.mjs fivessoak`; still on 2.31.539).
- ROCKET LEAGUE's menu page: a notice can cover its top for a moment. Run the Pub on a small phone: TO DO growing can touch the opening words for a moment.
- Opening the locker for the first time can stand still on a slow chip, now and then for seconds (GitHub, five runs each: 0.1 to 5.3 s on 2.31.540, 0.2 to 4.8 s on 2.31.541; 0.13 s here), before anything of the garage's. `PART=lobby node run.mjs garage3d` fails there on it (the first stop it lists).
- The pub has 115 to 125 bits of food 4 s into a game after others have been played, not about 150 (`session`; the same numbers on 2.31.540 and 2.31.541).
- The lobby's crowd of 10 or 20: a speech bubble far from whoever said it, or one missing (`NL=crowd node run.mjs newlobby` on GitHub; both versions). `lobbyroute` times out there on both.
- Going into a second game from the lobby (looked into 2026-12-30): one of the lobby's people was still held each time; fixed (`js/lobby3d.js` `dispose`). The 170 to 199 MB on the graphics chip is the pub itself, kept for the next game there on purpose, and what that game uses; a second game somewhere else starts at 38 to 40 MB (`LR=else node run.mjs lobbyroute`). The earlier counts weren't tidied first: the browser's `--expose-gc` was never on.
- A second game in the same place on a slow machine: the chip's highest while it loads is 320 to 436 MB against about 255 in the first (live the same, 335 to 426; `lobbyroute LR=mem`). Worth doing: it's what an iPhone would close the page for.
- SEARCH & DESTROY on GitHub, both versions: 2 to 4 of 16 end-of-match films have a wall between the camera and somebody (`REP_ONLY=seen`), and `sndshop`'s showcase isn't drawn every frame there (it is here).
- The first explosion in SEARCH & DESTROY builds a shader; about 80 MB is held there after a free roam (fix begun, `claude/snd-held`).
- iPhones closing the page on "loading: squad" now and then (4 reports).
- Date Night, Boss Fight and Prop Hunt still wait for everybody on 4G.
- Imposter: cooldowns run slow on a slow phone; its banner covers the jobs box with twenty in.
- `quickmem` `QM=frame` is over its limits at the pub.
- Checks that fail on 2.31.543 as well (none of them the update's), to be gone through one by one, because seven missing football shirts were hiding in such a list (2027-01-01): `cans` (the size of one of them), `fivesview` (Chloe's hand 3 cm under the grass in one fall), `fivescorner` (phone on its side: a football button over the chat), `gamefree GF=next` (the last world still held when the next one's built), Prop Hunt's buttons on a phone on its side, `friends` (never ready), `newlobby` on GitHub (bubbles, the sign, the town).
- 5-A-SIDE's line-up: one stop of 0.3 to 0.5 s as ten players are first drawn (2.31.543: 0.3). Over 90% of it's the test machine drawing in software; not seen on a real chip yet.
- Football and ROCKET LEAGUE put the new light's two shadow pictures on the chip (12 MB) though they never draw them (`nothingIn` in `js/levels/cage.js`, `js/levels/bowl.js`).
- Small: Tommy's fingers through some guns, Ian's cuffs, Oliver's armband, one Lidl label squeezed, Ben's plane in his second emote, white cars in ROCKET LEAGUE look small.
- Tests that fail now and then on older versions too: `docs/wiki/problems.md`, and `git log --grep "older versions"`.

## Later
**First visits still draw and squeeze their sheets of signs. Saving them ready made needs one font of our own for every sign (the owner's call: it changes the lettering). People's and items' pictures are squeezed every load too, about 10 s here: the kept-sheets store (`js/keptsheets.js`) could hold them.** The NEXT ATTACK pill can sit on the eat meter or a button for a moment as it first comes up on a slow phone.

The light plan's last part (450 MB, 500k triangles) once the owner approves the first milestone; wide-screen street; clearing old worktrees (look before deleting).
