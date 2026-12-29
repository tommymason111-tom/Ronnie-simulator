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
- Long names shrink and wrap, never cut off, never under 9px. (On the MAP page too: LA GRANDE over PORTION on a small phone.)
- Our icons, never emojis. Navy, brass and cream. A locked game's grey, at the end, and can't be picked.
- No "come back every day" features.
- Paused (2026-12-29): big words at the bottom left, RESUME gold, behind it the map's areas going round (on your own) or the live game (in a room), a little greyed, never blurred. One START AGAIN. Voice chat: our mic, green on, red with a line through it off. No TIME OF DAY anywhere. The receipt: the game's picture, one big number, a line to each figure (`css/ingame.css`; map entry "In every game, one look"). Test: `ingame`.
- The locker, YOUR CHARACTER, the guns and the cars (2026-12-29, `requests-2026-12-29-menus.md` section 2): the person, gun or car is the main thing and the choices are ONE line at the bottom. EMOTES swaps the squad's line for the emotes, the same height, and nothing else moves a pixel (`newlobby` `NL=locker`). The guns' kinds and a person's four cars never scroll. CAMOS, and TRAILS & BALLS, are a button bottom right that opens over the bottom part with the gun or car still up; BACK shuts that first.
- The cars' garage is got ready behind the locker (`lobbyui.js` `garage()`, `locker.js` `stand`, `garage3d.js` `ahead`): one thing's first draw at a time, or the people stop for 0.6 s, and given to the chip once a picture's been handed over, never in the middle of one (the page stands and waits: 1.2 s on a slow chip), its shader, pictures and first dot together with nobody drawn meanwhile (a shader that's "done" is still being put together, and the people's next picture waited behind it). Every wait for the chip (`settled`) costs a slow one a whole second or more, so they're counted: `garage3d` `PART=early`. While somebody's waiting for their car, the plates and the next map aren't begun (`breath.js` `'their car'`). Leaving CARS keeps the garage with one car in it; a game starting lets go of all of it (`off3`). The gun locker's pictures are files (`js/camopics.js`): `plain.webp` is every gun in no camo.
- Cars are shown in an actual garage you can turn them round in, and cars and guns zoom with two fingers (2026-12-28): `js/garage3d.js`, `js/garageroom.js`, `js/turner.js`.

**Pieces to share.** `css/lobby.css`, the heading SHARED PIECES: a whole page over another (`.ov.full`, `sheet()` in `js/lobbyui.js`), a yellow line of words (`.hl`), tiles (`.tl`: `.gt` a game, `.wh` a place, `.set` a setting), faces in a grid (`.hg .hed`), a row (`.rr`), the big buttons along the bottom (`.foot`). The people in 3D aren't drawn while a whole page is over them (`rest`): name a new one in `FULL`.

**Traps**
- `js/menu.js` is one closure and a plain script: what other files need is put on `window`. It's loaded before the game.
- A second WebGL context, or any question asked of the graphics chip, can stop the page for seconds.
- A plain script added to `index.html` needs its `?v=` line in `tools/stamp.py`.
- After changing a page's size in a test, use `sized(p, w, h)` from `tests/lib/game.mjs`, not a fixed wait.

**Quickest tests.** `lobbyfit`, `newlobby` (long: use its parts), `titlescreen`, `modepicker`, `pickers`, `settings`, `pagepics`, `stopwatch` (how long each change of screen takes), `buttons` (`ONLY=`), `garage3d` (`PART=lobby,cars,early,game,race,gun`, one a run), `matespages` (`PART=mates,scores,look`, one a run).
