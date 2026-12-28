# Development status

Where things are NOW, kept short by the chief-of-staff session (agents report to it, they don't edit this). What came before: `docs/wiki/status-to-2026-12-27.md`. The owner's calls: `docs/wiki/decisions.md`. Finding code: `docs/modes/README.md`.

**Last updated:** 2026-12-28. **Live:** 2.31.538, `33e5c6d71`, 28 December 18:40 UTC (before it: 2.31.537, `1ced070ef`), on `claude/ronnie-webxr-quest-x7q4x5` (always check with `git ls-remote`: the local copy of that branch's name is stale). The game: https://tommymason111-tom.github.io/Ronnie-simulator/ . Release branch: `claude/salad`. Game server: last updated 2026-12-28, 15:31 UTC (GUN GAME's boards).

## Being built (picked by the owner on 28 December, word for word in `docs/wiki/requests-2026-12-28-ideas.md`)
| What | Branch | State |
|---|---|---|
| Faster first game, ready-made maps, fewer iPhone crashes, cooler phone | `claude/salad` | built and joined in; simulated: pub after 95 s in the lobby 46 s to 6–8 s, PLAY at once 60 s to 52–55 s. **1 second not reached** (about 25 MB has to arrive first) |
| ROCKET LEAGUE practice; its leaderboard and trophies, and both football games saved to usernames | `claude/salad` | built and joined in; the server's half is up (2026-12-28, 05:16 UTC) |
| Signal bars by names; rivalries | `claude/salad` | built; their counting still to be checked in real games of Prop Hunt, Imposter, 5-a-side, ROCKET LEAGUE and the eat-off |
| BOSS FIGHT: be the boss | `claude/salad` | built and joined in |
| Floppy falls | `claude/salad` | built and joined in; the shop and restaurant not run, nor two real phones |
| Design your kit | `claude/salad` | built and joined in; Kept with the username: the server's half is up (2026-12-28, 10:55 UTC) |
| SEARCH & DESTROY: winning kill replay, gun game | `claude/salad` | built and joined in. GUN GAME's boards: the server's half is up (2026-12-28, 15:31 UTC) |
| Update notes in a file of their own (98 KB less before the menu), these short pages, the release scripts | `claude/salad` | done, goes out with the next update |

Everything in the table went out in 2.31.537. Trolley racing went out in 2.31.538 (the last of the picks but the outfits). Small faults seen on the way, not fixed: 5-A-SIDE's team page in a room, a note covers the top of a player's card for its few seconds, and on a phone 320 wide the mic sits on the edge of BACK. Splitting `js/main.js` (346 KB) waits till the running branches are in.

## Waiting on the owner
- Outfits: which ones from https://claude.ai/artifact/L99dM3RdnL1hnjqoqW9omV (they say "outfits done"). Make none before that.
- The number after LOADED on their iPhone for a first pub game. Is the grey box round the countdown gone?
- 5-a-side: are tackles right or too easy? ROCKET LEAGUE and 5-a-side: is about 4.5 s at kick-off right, and is the keeper's big kick too easy?
- Lewis's still shadows kept between frames: looks very slightly different, so it needs their OK with a picture.
- The light plan's text was cut off at "...plus": the rest was never sent.

## Known faults, live
- 5-a-side's scene is still held in memory after going on to another map (`fivessoak`).
- The first explosion in SEARCH & DESTROY builds a shader; about 80 MB is held there after a free roam (fix begun, `claude/snd-held`).
- iPhones closing the page on "loading: squad" now and then (4 reports).
- Date Night, Boss Fight and Prop Hunt still wait for everybody on 4G.
- Imposter: cooldowns run slow on a slow phone; its banner covers the jobs box with twenty in.
- `quickmem` `QM=frame` is over its limits at the pub.
- Small: Tommy's fingers through some guns, Ian's cuffs, Oliver's armband, one Lidl label squeezed, Ben's plane in his second emote, white cars in ROCKET LEAGUE look small.
- Tests that fail now and then on older versions too: `docs/wiki/problems.md`, and `git log --grep "older versions"`.

## Later
**The biggest single wait left in loading a map: its sheets of signs, drawn and squeezed on the phone every time (12 of 26 s here on two cores). Saved ready made with the map's shapes they'd only have to arrive.** The NEXT ATTACK pill can sit on the eat meter or a button for a moment as it first comes up on a slow phone.

The light plan's last part (450 MB, 500k triangles) once the owner approves the first milestone; wide-screen street; clearing old worktrees (look before deleting).
