# Maps, loading, memory and what's drawn

**Maps.** One file each in `js/levels/`: `pub.js` (the Oysterfleet), `garden.js` (Lewis's house), `supermarket.js` (Lidl), `restaurant.js` (La Grande Portion), `cage.js`, `bowl.js` and `arenas.js`, `grid.js` (developer mode). Shared: `kit.js`, `surface.js`, `ground.js`, `bakecore.js` (baked light), `sightlines.js` (what can be seen from where), `dormant.js` (things built in till you reach for one). The bedroom isn't on the map picker: leave it out.

**The Oysterfleet's garden and lake** (`js/levels/oysterGarden.js`, the owner's photos, 2 January 2027): dark red-brown stained timber everywhere; yellow BULMERS parasols in the garden, nearly all folded, magenta ones up on the decks, one plain white; the bar under weathered shingles; the restaurant's deck is shut (a gate and its sign) and stays shut; the lake's calm and olive-brown, no lily pads. Anything on the ground laid with `groundPatch` is not turned over with the garden (`mirrorGarden`): put it down after, in real metres.

**Loading.** `js/main.js` `makePlace` and `runGame`; `js/breath.js` (one thing at a time, so nothing freezes), `js/latecomers.js` (people who come in later), `js/madeplace.js` (what a place is made of, so a second game finds it as it was), `js/shaderwarm.js`, `js/drawturns.js`. What was measured and tried: `docs/perf/`.

**Loading pictures.** `js/loadink.js` (turn order `PL`), `js/loadscene/` (the drawings), `tools/loadcast/bake_load.mjs` (bakes them). Three for each map. No animals but Lewis's two dogs; no bomb; food only where it belongs; everybody the same size; nobody twice; still camera, but everything alive moves; no planes; Lidl's people in full uniform.

**Memory.** `js/letgo.js`, `js/memory.js`, `js/lifetime.js`. An iPhone closes the page at about 1.4 GB, sooner when it's low.

**The owner's calls.** Everything there at once: 2.5 seconds at the most, and the aim now is 1. Nothing pops in where you can see it. No visible loss of quality for speed, ever: not resolution, detail or distance. Matching before and after pictures for anything that changes what's drawn. Fix 4 (garden shadows) needs its own OK. Real brands and public places on signs are fine; no street names, house numbers or real number plates.

**Traps**
- A map's signs can't be made ahead and downloaded: nine tenths have words on them in the phone's own letters. The phone keeps its own (`js/keptsheets.js`), so nothing on a sign may be up to chance (`Math.random()` in its drawing).
- Never judge speed by FPS here: count draws, triangles, MB and what's fetched.
- On 4G it's the ORDER things are asked for that's slow. Everything asked for at once shares the line.
- A list at the top of a file outlives the game, and so does everything in it. So does the `Director`.
- A new model never shows its old one first, and is never bigger than it was.

**Quickest tests.** `quickmem` (`QM=load|players|repeat|frame`, `PLACES=`, `MODES=`), `firstgame` (`PARTS=`), `stopwatch` (`LOAD=1`), `putback`, `loadink` (`PART=`), `loadinstant` (`PART=`), `places`.

**Lidl's and La Grande Portion's light.** `js/levels/roomlight.js` (the owner, 2027-01-01: every map lit as well as RACE A MATE). Move or add something big: remake the room's picture (`tools/graphics/volume.mjs`), then its ready-made shapes.
