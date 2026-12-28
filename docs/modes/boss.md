# BOSS FIGHT (`boss`)

A giant version of one of the lads turns up and everybody else brings them down.

**Files.** `js/beboss.js`: a player as the giant. `js/boss.js`: `BOSSES` (Noah, Lewis, Chloe, Tommy: their look, moves and lines), the fight, its messages, the arena's edges, `peekBoss()` (who's next). The bar across the top is option 2 of `docs/mockups/topleft.html`, full width.

**How a room works.** The host runs the boss and says what it does; guests show it and send their hits. A boss's name in a message is only taken if it's in `BOSSES`.

**BE THE BOSS** (`js/beboss.js`; the owner: "One of you is the giant and everyone else has to bring them down").
- Who: the room option WHO'S THE BOSS (`bbwho`: the squad, one of us, the host picks; `bbid` who). One of us: whoever's never been it, then whoever was longest ago (`turnOrder`; everybody's phone keeps the list, so a new host carries on). A headset, an older game and developer mode's pretend players never are; missed, it's still their turn. On your own: BOSS FIGHT, YOU ARE (`bossme`).
- They get eight seconds to pick from the four giants (not one somebody else is playing as), else it's the next one.
- Their game says where it walks (`bbD`) and which move (`bbM`); the host checks both and does it. The host still has the health and the end, and each player's own game still says when they're hit. Everybody else gets the same `bossS`/`bossA` as ever, with `bp` on the end, so an older game sees an ordinary fight.
- Gone, or quiet for 2.5 s: the squad's brain has it from that spot with that health. The host gone: the next one up has it all, the squad helping too.
- Rests (`CD`): SLAM 6 s, THROW 4, CHARGE 7, WAVE 9 and SUMMON 24 from phase two, 0.9 between any two. Three moves and it's out of puff, as ever. Knocked off its stride at most every nine seconds, and more hits needed the more of you there are.
- Nobody's hit on the floor, getting up, or for 1.2 s after.
- Three minutes (on the bar), then it's the boss's. Fewer than three fighting: the squad make it three, five hearts each, and they count for everybody being out.
- Health `hpFor(n)` = 1110 a fighter up to twelve, 660 for each one after, less 200: where a middling boss beat middling fighters about half the time, simulated (`node tests/lib/bosslab.mjs balance 0,1,2,3,5,8 20`). Mostly on the clock: change the time or how fast they throw and it has to be worked out again.
- The camera's height is planned over the whole arena during the entrance (`planView`), so it lifts over a wall in good time: never through one, never a jolt.

**Traps**
- The camera starts near you in the intro, so your own body can fill the picture (`bosscine`).
- A giant's hands, clothes and shadow come from the same body as everybody's: nothing made only for the boss.
- Everybody still waits for everybody at the start on 4G (not streamed yet).

**Quickest tests.** `beboss` (`BB_ONLY=lab`: no browser, many players on a fake clock, 10 s; its other parts are in its first lines), `boss` (fake clock), `bosspunch`, `bosscine`; the start in a room: `fakeplayers`.
