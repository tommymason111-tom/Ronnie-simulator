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

**The look** (the brief is `docs/raceamate.md`; the film of it is in `docs/raceamate/`)
- The sun never moves (`SUN`, `DAY` in `look.js`), so its relief is baked into the pictures (`tools/trolley/look.py`), and one shadow map of the whole country is drawn once while it loads. Each car's shadow is its own shape thrown sixteen ways round, one draw for everybody.
- Lidl's and our own materials are told about the sun by `sunlit()` and put back by `unlit()`. Anything new and lit in this mode: call `view.sun()`.
- `grow.js` makes everything from one seed. Its order matters: put new things at the end, or everything after them moves.
- **What's seen from where:** `assets/trolley/look/seen.json` says which still things show from each 5 m of the lap; the rest aren't drawn. After changing Lidl, the track or `grow.js`: `rm` it, then `node tools/trolley/seen.mjs` (about 15 minutes). A thing it doesn't know is always drawn.
- **Lidl and the country are pools** (`thin.js`): everything that shares a material is one shape in thousands of small squares, and only the squares that show from the camera's two metres of floor (or that 5 m of the lap) are sent, in one draw. `thin.bin`: triangles of Lidl nobody can ever see. `shows.bin` and `zones` in `seen.json`: which squares show from where. A square that isn't listed is always drawn, so a stale list costs triangles, never a hole.
- **After changing Lidl, the track, `grow.js`, `props.js`'s barriers or a square's size in `thin.js`:** if Lidl changed, `node tools/trolley/thin.mjs`; then four at once of `SIZE=1280 node tools/trolley/zones.mjs <folder> 0..3 4`, then `... <folder> join` (about 20 minutes). `node tools/trolley/same.mjs <folder>` compares it dot by dot with nothing left out.
- A shape made out of another needs its OWN copy of the corners (`clone()`): the old one is swept up by `js/memory.js`, and what they shared goes with it.
- **Who's watching** (`mates.js`): five of the squad who aren't racing, from `assets/fives/*.fan` (KICK ABOUT's crowd: about 7,000 triangles each, one draw each). `SPOTS_` is where they can stand: every few metres of the lap was tried with the scenery in, and those are where you can see somebody as you come up. One who's well behind you goes on to the next. They look, clap, hop or sulk, with seconds between, and ease from one to the next (`PART=alive` fails on a jump).
- The others glance across at whoever's alongside (`glance()` in `cars.js`). Nothing nearer the camera than about a metre is drawn whole (signs, boards, boost puffs).
- The camera keeps out of `HIGH` (`track.js`): `TALL` and the long shelves. `TALL` alone is what the squares were worked out with, so leave it.
- **What you hear:** your own car, the nearest three of the others from where they are, the sea by how near it is, claps, and the game's own background recordings by where you're driving (`ambZone`, put back after). `round()` in `index.js`.
- `life.js`: bunting, sheep, gulls and rooks, one draw, moved by the graphics chip.
- From across the car park Lidl's inside is a picture of itself, taken as it loads, which fades as you come up to the glass.
- `js/memory.js` sweeps up any picture that isn't in the scene yet: ours have `userData.keep`. Without it the country came out black now and then.

**Traps**
- A wall's help (`sim.js`, `way`) has to turn the nose AWAY from the wall: the sign was wrong till 2027-01-01 and everybody crawled through Lidl.
- `think()` gives back one shared object: copy it. Its third argument is a `LEVELS` entry, not a number.
- The camera's limits are on its speed's change. Anything new its height or distance hangs off has to be eased as well: raw speed made it drop 4 cm on every hard bump.
- The shop's shelves have near and far shapes: `build()` sends both before the off, or 150 go up during the race.
- In a room on an upright phone CHAT and VOICE are beside PAUSE: the top strip, map and words sit a row lower (`body.mpon`).
- `zoom` scales `top` too (the small map at 320 wide).

**Not in it:** boards and trophies (they'd need the server). Best lap and race are on the phone (`rs_trolley`); wins count for rivalries (`trw`, `trl`).

**Quickest tests.** `node run.mjs trolley` is plain Node (`PART=sim,net`: races by bots, a room down a slow line, rubbish), no browser. `PART=race` a whole race by thumb, `PART=page` every screen at four sizes, `PART=look` draws, triangles and light all the way round, `PART=room` two phones, `PART=alive` who's watching, what's heard and the camera in the aisles. One at a time.
