# BOSS FIGHT (`boss`)

A giant version of one of the lads turns up and everybody else brings them down.

**Files.** `js/boss.js`: `BOSSES` (Noah, Lewis, Chloe, Tommy: their look, moves and lines), the fight, its messages, the arena's edges, `peekBoss()` (who's next). The bar across the top is option 2 of `docs/mockups/topleft.html`, full width.

**How a room works.** The host runs the boss and says what it does; guests show it and send their hits. A boss's name in a message is only taken if it's in `BOSSES`.

**Traps**
- The camera starts near you in the intro, so your own body can fill the picture (`bosscine`).
- A giant's hands, clothes and shadow come from the same body as everybody's: nothing made only for the boss.
- Everybody still waits for everybody at the start on 4G (not streamed yet).

**Quickest tests.** `boss` (fake clock), `bosspunch`, `bosscine`; the start in a room: `fakeplayers`.
