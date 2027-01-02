# RACE A MATE's quick start: live in 2.31.547

- **Release:** `dc298d6a68a30e89ec4ffdf723848b843ab477b0`, pushed to `claude/ronnie-webxr-quest-x7q4x5` at 11:59 UTC on 2 January 2027, on the owner's word ("Yes go live now"). GitHub says the page was published at 12:00. The page itself hasn't been opened from here (this chat can't reach it), and nobody's timed it on a real phone.
- **To go back:** `tools/release/undo.sh <new version> 78c2eea8` (2.31.546).
- **Crash reports:** 186 kinds before and 186 after, looked at 90 seconds after it went up. Nobody had played 2.31.547 by then, so look again later in the day.

## Passed on the release
- iPhone's engine (GitHub): racenow `PART=lobby` (first page 0.2 s, ready 1.7 s, 1.1 s going back in) and `PART=now`, trolley `PART=page`, places, mp, loadinstant, letgo.
- Chromium: racenow `PART=lobby`, trolley `PART=race`, upahead, putback and readymade for Lidl, quickmem, bodyshare, weather, clash, places (here and on GitHub), mp, menus, modepicker, menusalive, modemenus, crashstress, crashquiet, netfuzz, talk, cutscene, sounds, loadinstant, loadwho, titlehide, titleshine, letgo, blackbody, lobbyroute, gamefree (`chance`, `left`), lint, docpages, notes, server.
- Stopped part-way: gamefree `tour` (two games in, nothing wrong; my watch on it ran out). GitHub's letgo job (letgo, gamefree, blackbody, lobbyroute) ran out of time, so those were run here.
- Not run: chaos, memsweep, firstgame, perf, and Firefox. VR is off.

## Failed, and why it didn't hold it
| Test | What it says | On 2.31.546 |
|---|---|---|
| noreload (GitHub) | shaders 83 to 163 over six games, limit 150 | The same six skies in the same order: 194 there, 185 here. It's the surprise weather (2.31.544): each kind builds its own |
| gamefree `GF=next` | game 3: the last world still held as its build starts | The same, in games 2 and 3. Known since 2.31.512 |
| leaveload | half-way through the build: the game left is still held; the next one's shaders never built ahead | The same two |
| session | the pub has 116 to 126 food after Run the Pub, and the test wants 128 | The same numbers |
| loadink | 820x1180, Lidl: Ethan's cut off or under the words | The same, on and off (who's drawn is random) |
| trolley `PART=race`, iPhone's engine | needs Chrome's own tools for real thumbs | Can't run there |

leaveload, session and loadink aren't on the list in DEVELOPMENT_STATUS.md yet.
