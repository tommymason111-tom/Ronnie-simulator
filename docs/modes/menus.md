# Title, lobby, locker, pickers, settings, scores

**Files.** `js/menu.js` (what screen you're on, the pickers `makePicker`, joining a room `mpConnect`, starting a game, going back `__menuBack`), `js/updates.js` (the update notes, nothing else), `js/lobbyui.js` (the title and lobby you see), `js/lobbydata.js`, `js/lobbyfit.js` (what goes where on each size), `js/lobby3d.js` (the people), `js/lobbytown.js` (the map), `js/lobbylife.js` (the street), `css/lobby.css`, `js/howto.js` (HOW TO PLAY's pictures), `js/leaderboard.js` and `js/trophypage.js` (scores), `js/camopage.js`, `js/friends.js`. Settings, pause and most other markup: `index.html`.

**The owner's calls**
- Every page is there at once, pictures included.
- THE RONNIE SIMULATOR sign: tap anywhere on it and it's eaten; left alone 6 or 7 seconds it grows back. "10+ more" sits under the logo, never over it.
- Up to 4 people in the lobby as it was; from 5 the camera's higher and further back. Everybody's their 3D model, feet on the ground, name tags touch nothing. An emote's big objects are behind everybody.
- What's said is a bubble over that person, never on the logo. Chat shows three lines.
- Changing map: the round MAP button, a van drives there, the street slides, for guests too.
- Long names shrink and wrap, never cut off, never under 9px.
- Our icons, never emojis. Navy, brass and cream. A locked game's grey, at the end, and can't be picked.
- No "come back every day" features.
- Paused (2026-12-29): big words at the bottom left, RESUME gold, behind it the map's areas going round (on your own) or the live game (in a room), a little greyed, never blurred. One START AGAIN. Voice chat: our mic, green on, red with a line through it off. No TIME OF DAY anywhere. The receipt: the game's picture, one big number, a line to each figure (`css/ingame.css`; map entry "In every game, one look"). Test: `ingame`.
- Cars are shown in an actual garage you can turn them round in, and cars and guns zoom with two fingers (2026-12-28): `js/garage3d.js`, `js/garageroom.js`, `js/turner.js`.

**Traps**
- `js/menu.js` is one closure and a plain script: what other files need is put on `window`. It's loaded before the game.
- A second WebGL context, or any question asked of the graphics chip, can stop the page for seconds.
- A plain script added to `index.html` needs its `?v=` line in `tools/stamp.py`.
- After changing a page's size in a test, use `sized(p, w, h)` from `tests/lib/game.mjs`, not a fixed wait.

**Quickest tests.** `lobbyfit`, `newlobby` (long: use its parts), `titlescreen`, `modepicker`, `pickers`, `settings`, `pagepics`, `stopwatch` (how long each change of screen takes), `buttons` (`ONLY=`), `garage3d` (`PART=lobby,cars,game,gun`, one a run).
