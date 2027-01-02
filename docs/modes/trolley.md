# RACE A MATE (`trolley`, Lidl only)

Three 750 m laps in your own ROCKET LEAGUE car (no trolleys: owner, 2027-01-01, "Instead of trolleys I want to use the cars from rocket league"): the car park, a lane, a wood with a downhill, a ford (or the planks over it), the sea front, a boatyard, allotments, garden walls, then in through Lidl's window and out of its doors. `js/trolley/`: `sim.js` (the race; no three.js, runs in Node), `track.js` (the loop, the short cuts, what's solid), `bots.js` (`LEVELS`: STEADY, PROPER, BLACK FRIDAY), `net.js` (rooms), `view.js` (trolleys and camera), `riders.js`, `shape.js`, `props.js` (barriers, cones, food), `open.js` (what's cut out of the shop), `hud.js`, `sound.js`, `index.js` (the mode); `css/trolley.css`. It's held as `director.fives`, like the football modes: `isMatch(mode)` in main.js says so.

**The owner's calls**
- NOTHING jolts the camera. No speed lines, no horn. Goes on GO, stops when you let go.
- The middle of an upright phone stays clear in play. The countdown is calm and orange, like ROCKET LEAGUE's.
- Nothing taken from another racing game: no item box, no names, looks or sounds.
- Beatable by a beginner in a go or two; food is kinder to whoever's last.

- The screens are the owner's picks (2026-12-29): one strip at the top (place out of how many, lap, mph, a bar to the finish with everybody on it), the map under PAUSE on the right, buttons that are only words. Hit by food is a gold band across under the strip, and the map fades out for it (`.aw`). At the end it says YOU WON or YOU LOST, the first three stand on a podium (the same pictures as the picking page, nothing drawn in 3D) and the rest are listed under it, you in gold wherever you came.

**How it's put together**
- Lidl's own code and `assets/ready/shop.bin` aren't touched. `open.js` cuts the shop open after it's built, for this mode only, so a trolley's Lidl is never kept for the next game. CHANGE GAME out of a race, or into one from another game, makes the place again (`newGame` in main.js, `PART=swap`).
- **The cars are ROCKET LEAGUE's own** (`js/salad/cars.js`, its pictures, trails and engine sounds; who's picked what is `js/salad/garage.js`). `cars.js` here only sits them in this mode: the same shaders with this place's sun and shadow swapped in by text (`swap()` throws if ROCKET LEAGUE's text changes, and `PART=look` catches it). Two draws and 9 to 10k triangles each; there's no lighter far-away version. A car outside the picture isn't drawn (`cull`), and one right up against the camera goes to nothing (`uNd`), but not the one you're sat in.
- Driving (`sim.js`): gas, a handbrake slide that fills a little boost, a boost tank. Food's thrown as before. Two cars side by side need 1.74 m; the narrowest place is Lidl's last aisle, 2.0 m. The cars are 1.3 m long, about a third of a real one, so the dial reads 5 mph for each metre a second.
- `assets/trolley/*.rdr` and `riders.js` are the old people in trolleys: nobody's drawn from them now (`props.js` still uses `riders.js` to unpack).
- Everybody's loading picture in this mode is `js/loadscene/shoprace.js` (look `race`, never shown to another game in Lidl).
- Rooms: the host's race is the real one. `trHi` (late, or lost; `l`: which car and trail I've picked), `trS` (who's in which car, `look` with each; `w: 1`: the host asking everybody for theirs. One that answers after the grid's set goes into its car then, `says()`), `trN` (the race as it goes), `trI` (your thumbs), `trR` (ready). Guests run their own and are eased onto it. `trS` and `trN` are from the host only (`js/net.js` `HOST_ONLY`). Everything's checked by `tidy`, `tidyInfo`, `unpack`.
- Times are rounded to a hundredth in `sim.js` so every phone shows the same.

**How it looks, who's watching, what's heard, and what to run after changing the track or Lidl:** `trolley-look.md`.

**Traps**
- A wall's help (`sim.js`, `way`) has to turn the nose AWAY from the wall: the sign was wrong till 2027-01-01 and everybody crawled through Lidl.
- `think()` gives back one shared object: copy it. Its third argument is a `LEVELS` entry, not a number.
- The camera's limits are on its speed's change. Anything new its height or distance hangs off has to be eased as well: raw speed made it drop 4 cm on every hard bump.
- The shop's shelves have near and far shapes: `build()` sends both before the off, or 150 go up during the race.
- In a room on an upright phone CHAT and VOICE are beside PAUSE: the top strip, map and words sit a row lower (`body.mpon`).
- `zoom` scales `top` too (the small map at 320 wide).

**Not in it:** boards and trophies (they'd need the server). Best lap and race are on the phone (`rs_trolley`); wins count for rivalries (`trw`, `trl`).

**Quickest tests.** `node run.mjs trolley` is plain Node (`PART=sim,net`: races by bots, a room down a slow line, rubbish), no browser. `PART=race` a whole race by thumb, `PART=page` every screen at four sizes, `PART=look` draws, triangles and light all the way round, `PART=room` two phones, `PART=alive` who's watching, what's heard and the camera in the aisles. One at a time.

## Getting in
The owner, 2 January 2027: "Race a mate takes ages to load I need this to be instant." The race takes ten seconds to make on a computer and more on a phone, so it isn't made while anybody waits if that can be helped (`tests/racenow.test.mjs`, `PART=lobby` and `PART=now`):
- **Behind the lobby.** As it's picked, everything it needs is fetched side by side (`main.js gameAhead`, `index.js ready`), then Lidl, the country, everybody's cars and every shader are got ready in the gaps (`upAhead`, `index.js ahead`). What that gives back is the **kit** (`W.kit`). PLAY walks into it. For somebody who played this last it starts as the page opens, before they've picked anything (`RACED`).
- **Its first page at once.** PLAY on your own puts up who you are, how good the others are and RACE (`index.js front`, asked for in `menu.js go`) before anything else is done; whatever's half made waits for it (`breath.js holdFor`). RACE before the rest is in: the loading picture for what's left, then it's off by itself. There's no second PLAY in this mode (`main.js straightIn`), as the page has had a tap already. Not in a room, where the host lines everybody up, and not in a headset.
- **Kept afterwards.** Leaving puts the kit by with Lidl (`park`, `kitOf`), by the same rules as any kept place (`canKeep`, four minutes, memory). `userData.comesLate` on its root says it's nobody else's to put back. Anything new a race makes (somebody else's car) is noted as the race's (`ids`, `ours`, `W.also`), or it'd be let go of with the game that was on.
- What the game adds to Lidl after that (people's things, signs) gets our light and joins up with the rest in `look.js again`; `forget` lets go of it when the game ends.
- The sun's shadows have to be there before anything's drawn behind the lobby (`weather.begin(..., early)`), or every one of those draws fails and says so only in the browser's own log.
- Nobody's own body and no voices are fetched while it's going: the race has neither.
