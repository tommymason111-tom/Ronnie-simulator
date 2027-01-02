# Title, lobby, locker, pickers, settings, scores

**Files.** `js/menu.js` (what screen you're on, the pickers `makePicker`, joining a room `mpConnect`, starting a game, going back `__menuBack`), `js/updates.js` (the update notes, nothing else), `js/lobbyui.js` (the title and lobby you see), `js/lobbydata.js`, `js/lobbyfit.js` (what goes where on each size), `js/lobby3d.js` (the people), `js/lobbyplate.js` (the plates under them), `js/lobbytown.js` (the map), `js/lobbylife.js` (the street), `css/lobby.css`, `js/howto.js` (HOW TO PLAY's pictures), `js/leaderboard.js` and `js/trophypage.js` (scores), `js/camopage.js`, `js/friends.js`. Settings, pause and most other markup: `index.html`.

**The owner's calls**
- Every page is there at once, pictures too.
- THE RONNIE SIMULATOR sign: tap anywhere on it and it's eaten; left alone 6 or 7 seconds it grows back. "10+ more" sits under the logo, never over it.
- Up to 4 in the lobby: you at the front, a mate either side and one over your left shoulder (`js/lobbyfit.js` `four`), everybody on a proper lit plate (yours has a step more), an empty one with INVITE over it for each mate who could come (2026-12-29). From 5 the camera's higher and further back. Feet on the ground, name tags touch nothing, an emote's big objects behind everybody.
- Pictures of games and places are shown whole, at their own shape (`m_*` 4:3, `tn_*` 360 by 244): never cropped, never squashed (2026-12-29). The picked looks: `docs/wiki/requests-2026-12-29-menus.md`.
- SCORES (2026-12-29): a picture for each game with who's top; a tap is that game's whole list by its main number (goals); a tap on anybody is everything kept about them (goals, assists, saves, demos). `js/lobbypages.js`, with MATES, TROPHIES and the profile.
- SETTINGS (2026-12-29): one list, each with its value or switch, no tabs and no time of day. The paused game's is the same rows.
- The cars' page is a mod shop: their four first, then four tabs, a line for each kind of part, its page. The car's the main thing: over the menu upright, to the right of it on a side or a computer, Dylan never covered. No prices, no wall of padlocks. `js/dingers/menu.js` (a part is one entry in its line's `parts`), `lines.js`, `talk.js`, `js/salad/locker.js` `desk`; map entry "DYLAN'S DINGERS, the menu". Tests: `dingersmenu`, `garage3d` (`PART=cars`), `saladlocker` (`PARTS=`).
- The lobby's own canvas is `z-index: 7` wherever it's lent: anything over a 3D picture needs that picture in its own stack (`isolation: isolate`), or it's behind it.
- What's said is a bubble over that person, never on the logo. Chat shows three lines.
- Changing map: the round MAP button, a van drives there, the street slides, for guests too.
- Long names shrink and wrap, never cut off, never under 9px.
- Our icons, never emojis. Navy, brass and cream. A locked game's grey, last, can't be picked.
- No "come back every day" features.
- Paused (2026-12-29): big words at the bottom left, RESUME gold, behind it the map's areas going round (on your own) or the live game (in a room), a little greyed, never blurred. One START AGAIN. Voice chat: our mic, green on, red with a line through it off. The receipt: the game's picture, one big number, a line to each figure (`css/ingame.css`; map entry "In every game, one look"). Test: `ingame`.
- The locker, YOUR CHARACTER, the guns and the cars (2026-12-29, `requests-2026-12-29-menus.md` section 2): the person, gun or car is the main thing and the choices are ONE line at the bottom. EMOTES swaps the squad's line for the emotes, the same height, and nothing else moves a pixel (`newlobby` `NL=locker`). The guns' kinds and a person's four cars never scroll. CAMOS, and TRAILS & BALLS, are a button bottom right that opens over the bottom part with the gun or car still up; BACK shuts that first.
- The garage is got ready behind the locker (`lobbyui.js` `garage()`, `garage3d.js` `ahead`), one thing's first draw at a time and never in the middle of a picture, or the people stop. Every wait for the chip (`settled`) can cost a slow one a second, so they're counted (`PART=early`). Leaving CARS keeps one car in it; a game starting lets go of all of it (`off3`). The gun locker's pictures are files (`js/camopics.js`).
- The garage is DYLAN'S DINGERS (why: `docs/wiki/requests-2026-12-30-dingers.md`; files and calls: map entry "The cars in their 3D garage"). It opens each time (`roomfront.js` has the timing), the car drives in, a tap skips it, nothing after that shuts it. **Dylan's in there before the shutter moves (the owner, 2027-01-02), and the first opening of a visit is the longer one, in through the door. It always opens: whatever's late, by 8 seconds (`tests/dingersopen.test.mjs`).** **Dylan's in sight in every view**: he stays put, `POSE` in `roomviews.js` moves the car and the camera, and `goal()` leaves room over his head for his bubble. Change one: run `PART=views` and look at it too. **It opens within 2.5 s of the tap:** the shutter waits for the room and the car, never for Dylan: late, he's up out of the bin (`PART=late`).
- Changed anything on the shut front? Take its picture again, `cd tests && node ../tools/dingers/front.mjs`, and put `FRONT`'s `?v=` in `js/garage3d.js` up by one: it's what's up in the page's first frame, and the 3D one takes its place dot for dot.

**Pieces to share.** `css/lobby.css`, the heading SHARED PIECES: a whole page over another (`.ov.full`, `sheet()` in `js/lobbyui.js`), a yellow line of words (`.hl`), tiles (`.tl`: `.gt` a game, `.wh` a place, `.set` a setting), faces in a grid (`.hg .hed`), a row (`.rr`), the big buttons along the bottom (`.foot`). The people in 3D aren't drawn while a whole page is over them (`rest`): name a new one in `FULL`.

**Traps**
- `js/menu.js` is one closure and a plain script: what other files need is put on `window`. It's loaded before the game.
- A second WebGL context, or any question asked of the graphics chip, can stop the page for seconds.
- On a slow page what the room says is heard a second or more late, and a tap can be done before it: never turn a tap away for good on what's been heard so far (`hearOut`, test `playheard`).
- A plain script added to `index.html` needs its `?v=` line in `tools/stamp.py`.
- In a test: `sized(p, w, h)` after a new size, `menuIn(p)` for Dylan's menu, never a fixed wait (`tests/README.md`).

**Quickest tests.** `lobbyfit`, `newlobby` (long: use its parts), `titlescreen`, `modepicker`, `pickers`, `settings`, `pagepics`, `stopwatch` (how long each change of screen takes), `buttons` (`ONLY=`), `garage3d` (`PART=lobby,touch,cars,open,late,views,sight,early,game,race,gun`, one a run), `matespages` (`PART=mates,scores,look`, one a run).
