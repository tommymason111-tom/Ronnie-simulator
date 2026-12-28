# Development status

Where things are NOW, kept short by the chief-of-staff session (agents report to it, they don't edit this). What came before: `docs/wiki/status-to-2026-12-27.md`. The owner's calls: `docs/wiki/decisions.md`. Finding code: `docs/modes/README.md`.

**Last updated:** 2026-12-28. **Live:** 2.31.536, commit `b9eb221c1`, on `claude/ronnie-webxr-quest-x7q4x5` (always check with `git ls-remote`: the local copy of that branch's name is stale). The game: https://tommymason111-tom.github.io/Ronnie-simulator/ . Release branch: `claude/salad`. Game server: last updated 2026-12-24.

## Being built (picked by the owner on 28 December, word for word in `docs/wiki/requests-2026-12-28-ideas.md`)
| What | Branch | State |
|---|---|---|
| First game in 1 second or less on 4G, ready-made maps, fewer iPhone crashes, cooler phone | `claude/smooth2` | being built |
| ROCKET LEAGUE practice; its leaderboard and trophies, and both football games saved to usernames | `claude/salad` | built and joined in; the server's half needs the owner's yes (what changes: `server/README.md`) |
| Signal bars by names; rivalries | `claude/salad` | built; their counting still to be checked in real games of Prop Hunt, Imposter, 5-a-side, ROCKET LEAGUE and the eat-off |
| BOSS FIGHT: be the boss | `claude/salad` | built and joined in |
| Floppy falls | `claude/floppy` | being built |
| SEARCH & DESTROY: winning kill replay, gun game | `claude/snd-gungame` | being built |
| Update notes in a file of their own (98 KB less before the menu), these short pages, the release scripts | `claude/salad` | done, goes out with the next update |

**Next, in this order:** design your kit; trolley racing (the biggest). Splitting `js/main.js` (346 KB) waits till the first three branches are in, as two of them change it.

## Waiting on the owner
- **The server update for ROCKET LEAGUE's boards and matches on your own** (asked 2026-12-28).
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
The light plan's last part (450 MB, 500k triangles) once the owner approves the first milestone; wide-screen street; clearing old worktrees (look before deleting).
