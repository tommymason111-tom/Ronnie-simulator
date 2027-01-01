# TROLLEY RACING (`trolley`, Lidl only)

Three laps of Lidl and its car park, sat in a trolley. `js/trolley/`: `sim.js` (the race; no three.js, runs in Node), `track.js` (the loop, the short cuts, what's solid), `bots.js` (`LEVELS`: STEADY, PROPER, BLACK FRIDAY), `net.js` (rooms), `view.js` (trolleys and camera), `riders.js`, `shape.js`, `props.js` (barriers, cones, food), `open.js` (what's cut out of the shop), `hud.js`, `sound.js`, `index.js` (the mode); `css/trolley.css`. It's held as `director.fives`, like the football modes: `isMatch(mode)` in main.js says so.

**The owner's calls**
- NOTHING jolts the camera. No speed lines, no horn. Goes on GO, stops when you let go.
- The middle of an upright phone stays clear in play. The countdown is calm and orange, like ROCKET LEAGUE's.
- Nothing taken from another racing game: no item box, no names, looks or sounds.
- Beatable by a beginner in a go or two; food is kinder to whoever's last.

- The screens are the owner's picks (2026-12-29): one strip at the top (place, lap, time), the map under PAUSE on the right, buttons that are only words. Hit by food is a gold band across under the strip, and the map fades out for it (`.aw`). At the end it says YOU WON or YOU LOST, the first three stand on a podium (the same pictures as the picking page, nothing drawn in 3D) and the rest are listed under it, you in gold wherever you came.

**How it's put together**
- Lidl's own code and `assets/ready/shop.bin` aren't touched. `open.js` cuts the shop open after it's built, for this mode only, so a trolley's Lidl is never kept for the next game.
- Riders are baked: `assets/trolley/*.rdr`, made by `tools/trolley/`. After changing one, run `node tools/trolley/made.mjs`.
- Rooms: the host's race is the real one. `trHi` (late, or lost), `trS` (who's in which trolley), `trN` (the race as it goes), `trI` (your thumbs), `trR` (ready). Guests run their own and are eased onto it. `trS` and `trN` are from the host only (`js/net.js` `HOST_ONLY`). Everything's checked by `tidy`, `tidyInfo`, `unpack`.
- Times are rounded to a hundredth in `sim.js` so every phone shows the same.

**Traps**
- `think()` gives back one shared object: copy it. Its third argument is a `LEVELS` entry, not a number.
- The camera's limits are on its speed's change. Anything new its height or distance hangs off has to be eased as well: raw speed made it drop 4 cm on every hard bump.
- The shop's shelves have near and far shapes: `build()` sends both before the off, or 150 go up during the race.
- In a room on an upright phone CHAT and VOICE are beside PAUSE: the top strip, map and words sit a row lower (`body.mpon`).
- `zoom` scales `top` too (the small map at 320 wide).

**Not in it:** boards and trophies (they'd need the server). Best lap and race are on the phone (`rs_trolley`); wins count for rivalries (`trw`, `trl`).

**Quickest tests.** `node run.mjs trolley` is plain Node (`PART=sim,net`: races by bots, a room down a slow line, rubbish), no browser. `PART=race` a whole race by thumb, `PART=page` every screen at four sizes, `PART=room` two phones. One at a time.
