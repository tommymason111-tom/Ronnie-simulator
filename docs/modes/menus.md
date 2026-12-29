# Title, lobby, locker, pickers, settings, scores

**Files.** `js/menu.js` (what screen you're on, the pickers `makePicker`, joining a room `mpConnect`, starting a game, going back `__menuBack`), `js/updates.js` (the update notes, nothing else), `js/lobbyui.js` (the title and lobby you see), `js/lobbydata.js`, `js/lobbyfit.js` (what goes where on each size), `js/lobby3d.js` (the people), `js/lobbyplate.js` (the plates under them), `js/lobbytown.js` (the map), `js/lobbylife.js` (the street), `css/lobby.css`, `js/howto.js` (HOW TO PLAY's pictures), `js/leaderboard.js` and `js/trophypage.js` (scores), `js/camopage.js`, `js/friends.js`. Settings, pause and most other markup: `index.html`.

**The owner's calls**
- Every page is there at once, pictures included.
- THE RONNIE SIMULATOR sign: tap anywhere on it and it's eaten; left alone 6 or 7 seconds it grows back. "10+ more" sits under the logo, never over it.
- Up to 4 in the lobby: you at the front, a mate either side and one over your left shoulder (`js/lobbyfit.js` `four`), everybody on a proper lit plate (yours has a step more), an empty one with INVITE over it for each mate who could come (2026-12-29). From 5 the camera's higher and further back. Everybody's their 3D model, feet on the ground, name tags touch nothing. An emote's big objects are behind everybody.
- Pictures of games and places are shown whole, at their own shape (`m_*` 4:3, `tn_*` 360 by 244): never cropped, never squashed (2026-12-29). The picked looks for every menu: `docs/wiki/requests-2026-12-29-menus.md`.
- SCORES (2026-12-29): a picture for each game with who's top; a tap is that game's whole list by its main number (goals); a tap on anybody is everything kept about them (goals, assists, saves, demos). `js/lobbypages.js`, with MATES, TROPHIES and the profile.
- SETTINGS (2026-12-29): one list, each with its value or switch, no tabs and no time of day. The paused game's is the same rows.
- What's said is a bubble over that person, never on the logo. Chat shows three lines.
- Changing map: the round MAP button, a van drives there, the street slides, for guests too.
- Long names shrink and wrap, never cut off, never under 9px.
- Our icons, never emojis. Navy, brass and cream. A locked game's grey, at the end, and can't be picked.
- No "come back every day" features.
- Paused (2026-12-29): big words at the bottom left, RESUME gold, behind it the map's areas going round (on your own) or the live game (in a room), a little greyed, never blurred. One START AGAIN. Voice chat: our mic, green on, red with a line through it off. No TIME OF DAY anywhere. The receipt: the game's picture, one big number, a line to each figure (`css/ingame.css`; map entry "In every game, one look"). Test: `ingame`.
- Cars are shown in an actual garage you can turn them round in, and cars and guns zoom with two fingers (2026-12-28): `js/garage3d.js`, `js/garageroom.js`, `js/turner.js`.

**Pieces to share.** `css/lobby.css`, the heading SHARED PIECES: a whole page over another (`.ov.full`, `sheet()` in `js/lobbyui.js`), a yellow line of words (`.hl`), tiles (`.tl`: `.gt` a game, `.wh` a place, `.set` a setting), faces in a grid (`.hg .hed`), a row (`.rr`), the big buttons along the bottom (`.foot`). The people in 3D aren't drawn while a whole page is over them (`rest`): name a new one in `FULL`.

**Traps**
- `js/menu.js` is one closure and a plain script: what other files need is put on `window`. It's loaded before the game.
- A second WebGL context, or any question asked of the graphics chip, can stop the page for seconds.
- A plain script added to `index.html` needs its `?v=` line in `tools/stamp.py`.
- After changing a page's size in a test, use `sized(p, w, h)` from `tests/lib/game.mjs`, not a fixed wait.

**Quickest tests.** `lobbyfit`, `newlobby` (long: use its parts), `titlescreen`, `modepicker`, `pickers`, `settings`, `pagepics`, `stopwatch` (how long each change of screen takes), `buttons` (`ONLY=`), `garage3d` (`PART=lobby,cars,game,gun`, one a run), `matespages` (`PART=mates,scores,look`, one a run).
