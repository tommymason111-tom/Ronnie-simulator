# GRAPHICS: RACE A MATE's look, everywhere (the owner, 1 January 2027)

## THE OWNER, 1 January 2027, on seeing the pictures: "Don't want that golden hour lighting on everything, the original was fine"

Plain daylight is the usual look. No golden hour or sunset in the random skies, and no orange or yellow tint on walls, grass, skin or white things. Anything below about a warm key light or a golden hour is from before this.

- **The locker, the guns, the garage and Dylan's workshop** go back to the live game's light (done on `claude/next`). `claude/graphics-garden` still has the other light in them (`9478208` up to `58ec19d`): **don't take `js/camopage.js`, `js/camopics.js`, `assets/camos/`, `js/lobby3d.js`, `js/garage3d.js`, `js/garageroom.js`, `css/lobby.css` or `css/trophies.css` from it.** The one thing worth having is `onChip` in `js/roomlight.js` (it skips uniforms starting `wx`): that's the garage's leftover picture mended.
- **Lewis's garden in plain daylight (GRAPHICS 3):** `docs/graphics/garden-day.jpg`, live beside now. Was too warm, and mended: the lawn (straw, now green), the house's roof and the garden chair (orange, now brown), the cabin inside (glowed orange, now brown boards as it's always been) and the lamps indoors (white by day, hardly yellow at night). Only the garden's own files: `js/levels/{garden,gardenlook,gardenfit,indoorlight}.js`. The older `garden-*.jpg` and the film show the golden hour and the old lawn.

## NEEDED in anything joined from `61a05458` or earlier (GRAPHICS 1, 1 January)

**Lidl, then La Grande Portion in one sitting: some of the restaurant's things weren't drawn** (the room's light written twice into what the two share). Fixed in the commit that has this note: `js/levels/roomlight.js` (`light`, `NO`) and `js/weather.js` (`sway`). `KINDS=after node run.mjs clash` fails without it; `noreload` (`NR=mem`) was what found it.

## The other four skies (1 January)

Pictures: `pub-front-{storm,fog,overcast,sunset}.jpg`, `cage-{storm,sunset}.jpg`, and the weakest before and now: `pub-front-sunset-before-after.jpg` (the road and whoever's on it were sunk in murk: more sun and sky, lamps coming on).
Somebody 30 m off in the pub's road shows in all four (how different they are from what's behind them, out of 255: sunset 51, storm 37, overcast 27, fog 23; night 19).
The cage (5-A-SIDE) has two lights, dusk and night, each wet or dry: **fog, overcast, sunny and sunset are all the same dusk there.** A fog or a grey day of its own would be new work in `js/levels/cage.js` (KICK ABOUT's owner).

## The random sky by itself, if it goes live first (GRAPHICS 1, 1 January)

- **Commits:** `785de4a8` (the roll, not wired in) and `2101f66c` (wired in). Nothing later is needed. They're on top of 2.31.543: not merged with anything newer, or tried there.
- **Passed on `2101f66c` alone, 1 January:** `lint`; `weather` (`PART=roll,picker,room`, and `PART=skies PLACES=pub`); `blackbody` (`BB=lost BB_WHO=ronnie`: the lobby's people); `loadstops PLACES=pub`, four runs. Not run on it alone: the full suite, a real phone.
- **The long stop at the first draw** (5.9 s, 8.7 s at worst): the sky alone had 1.2 to 3.2 s, the code before it 0.9 to 3.5 s beside it. Cause, for all of them: `warmFirst` (`js/shaderwarm.js`) gave up after 6 s with 14 to 23 shaders not drawn with yet, and the first frame did them in one go; the new light's are heavier, so its lump was bigger. Now two a turn and up to 14 s, none left over: longest 2.2 to 2.3 s, the old code 3.3 to 3.5 s beside it (software drawing). That fix is separate from the sky and would help the live game too: the garden fails this test without it (4.5 s).
- **The lobby's invisible people** (GRAPHICS 3's note on `claude/graphics-garden`): fixed in `ae957daf`, by keeping the sun out of shaders with no fog. The `needsUpdate` way isn't needed.


**Their words:** "I want you to implement the same rules for graphics etc from the videos that you updated for race a mate to all other game modes, wherever you do this you may need a new computer so create one where needed. I want graphics to be great and include shadows, great lighting etc. I also want you to remove the time of day changer for the maps, I'm not sure if this has already been done but I just want it random so it's either sunny, night time, rainy, etc you shouldn't be able to change it".

This takes over from two older rules: "no changing weather, only a clear sky" (7 December) and "the day goes by from the morning" (29 December).

## The rules, from the video (`docs/raceamate.md` on `claude/raceamate` is where they were first used: look at its films and `js/trolley/look.js`, `land.js`, `grow.js`)

| # | Rule | Outside | Inside |
|---|---|---|---|
| 1 | Ground that isn't flat or plain | bumps, banks, worn lines, tracks, kerbs, mud by the gate | scuffs, worn paths, mats, skirting, boards that catch the light |
| 2 | A few good plants and things, repeated | trees, hedges, grass, parked cars, bollards: one draw each, sizes and turns varied | bottles, glasses, tins, chairs |
| 3 | Real paint, glass, rubber, metal, wood, cloth | wet tarmac, windows with sky in them, chrome | brass, varnish, pint glasses, tiles, freezer doors |
| 4 | A sun worth looking at | low and warm against a cold blue sky in the golden hour; each sky has its own (below) | daylight comes in through the real windows, in the sky's own colour |
| 5 | Soft shadows from everything | long, soft-edged; every person, car, tree and wall has one, and it meets their feet | under tables, stools, people, from every lamp that matters |
| 6 | Dark corners | under cars, hedges, eaves | where walls meet, behind the bar, under shelves (baked where it can be) |
| 7 | Light through thin things | leaves lit from behind, ears and fingers against the sun | lampshades, curtains, a pint held up to a window |
| 8 | Reflections | puddles, wet roads, water | polished floors, the bar top, mirrors |
| 9 | Bits in the air | spray, dust, leaves, rain that lands and splashes | dust in a sunbeam, steam, smoke off a pan |
| 10 | Light you can see | sun between trees, lamps in fog | shafts through windows, a glow round the lamps |
| 11 | Motion blur | NO (the owner: no speed lines) | NO |
| 12 | Colour | cool shadows, warm highlights, each sky's own grade | the same, never grey or washed out, skin always looks like skin |

Great to look at, and still ours: comedy, bright enough to play. Nothing copied from any other game.

## The sky's random, and nobody picks it
- `js/skyroll.js`: the host rolls once as a game starts. Sunny, golden hour, sunset, night, overcast, rain, a wet night, a storm, fog. It stays like that for the whole game, for everybody in it, and it's never the one just gone.
- **Every way of choosing goes:** anything in a menu, match options, the lobby or the paused game about time of day, dusk, night or rain. (Developer mode may keep one, for testing: nobody else sees it.) Old saved choices and old rooms' messages do no harm.
- As the sun stays put for a game, still things' shadows need making only once; only what moves is drawn again. That's how this stays cheap.
- Rain and a storm are seen, heard and wet, but change nobody's chances unless the mode already had that as a rule. Inside, you hear it on the roof and see it on the windows.
- **Fair to play in:** at night, in fog and in a storm you can still see somebody 30 m off in SEARCH & DESTROY, the ball anywhere on a pitch, and the next bend. Same for everybody in the room.
- The most different skies have to be right first: golden, night, rain. Then the others.

## Whose is what (nobody else changes these files; say what you need in this page under "For the others")
| Who | Branch | What |
|---|---|---|
| GRAPHICS 1 | `claude/graphics` | everything shared: `js/weather.js`, `js/quality.js`, `js/skyroll.js`, shadows, the colour grade, how people are lit; taking the choosing out of the menus; THE OYSTERFLEET |
| GRAPHICS 2 | `claude/graphics-lidl` | Lidl, inside and out, and La Grande Portion |
| GRAPHICS 3 | `claude/graphics-garden` | Lewis's house and garden; then the locker's, garage's and workshop's light |
| KICK ABOUT | `claude/kickabout-astro`, `-look` | the Astro at Waterside Farm (its own light, the same skies) |
| ROCKET LEAGUE | `claude/rocket` | its three arenas (their own light, the same skies) |
| RACE A MATE | `claude/raceamate` | its track (the same skies) |

GRAPHICS 2 and 3 start on what's their map's own (surfaces, plants, baked light, corners, reflections) and merge `claude/graphics` whenever it's moved on.

## What a phone can take (counted, upright iPhone-shaped page, never guessed)
- No frame over 1,000,000 triangles or 200 draws with shadows counted in, and where a place is over that today, no more than today.
- No more than 40 MB more held than today, the same peak while loading or less, loading no longer, no stop over 250 ms, no shader built in the middle of play.
- Never met by making something look worse: not resolution, people's detail or distance. If it can't be met, say the number and what it would cost to look at.

## Proof
The same four spots on each map, before and after, upright (390x844), in golden, night and rain: `docs/graphics/<map>-<spot>.jpg`, then a film of about 15 seconds walking through. First picture as soon as one corner of one map's right.

## For the others
**1. THE SKY is in (1 January).** Merge `claude/graphics`. Nothing to call from a map: it's rolled as the game starts and every lit thing gets it. `__weather.skyName` is the sky that's on; `weather.onSky(f)` tells a place when it changes (a new game here); `SKIES` in `js/skyroll.js` has each one's time of day. To look at one: `?sky=night` in the address, or `__weather.setSky('night')` in a page. Pictures of all nine from any spot: `PART=skies PLACES=shop SHOTS=/tmp/x SPOT=x,y,z,tx,ty,tz node run.mjs weather`.

**2. SHADOWS AND LIGHT are in (1 January).** `js/sunlight.js` (how) and `LOOK` near the top of `js/weather.js` (each sky's numbers). Nothing to switch on: every lit material in the pub, Lidl, the restaurant, the garden and the bedroom has it. No shadow map, sun or hemisphere light of your own; `room.shadows` is switched off for you.
- **What a map has to give:** `room.indoors(x, z)` right at the doors and walls (outdoors gets the sky's light, indoors keeps the level's own plus the sun through the windows). Glass see-through (`transparent`): it casts nothing, so there's a patch of sun on the floor. A wall or a roof with no gaps, or the sun gets in. `mesh.userData.noCast` for something solid that shouldn't cast.
- **Where the sun is:** `PLACE.<map>.sun = { golden: [x, z] }` in `js/weather.js` points towards it, per sky (height is `LOOK.<sky>.el`). Say here which way you want, or change only your own map's line. The pub's comes down the street and rakes across the front.
- **Lamps:** `k.lamp` / `k.halo` lamps indoors push people's shadows away from them; outdoors they light the ground at night.
- **Too dark outdoors is now the paint, not the light.** Black boards, tarmac and deep greens were painted dark for a flat light: lift them (nothing darker than about 0.03 in linear, 45 in 0..255) and the sun does the rest. Leaves (`userData.foliage`) let the sun through.
- **Pictures and numbers:** `cd tests && node look.mjs shop golden,night,rain` (add your four spots to `SPOTS` at its top); `TAG=-before`, `AT=x,y,z,tx,ty,tz` for one of your own. It prints draws and triangles.

**3. SUN YOU CAN SEE, DUST, WET ROADS (1 January), and what THE OYSTERFLEET taught.**
- **Shafts and dust** come on their own on every map (`makeAir`, `js/sunlight.js`): a shaft from each window in `k.wxWindows`. A window that isn't in there: `room.sunWindows = [{ x, y, z, nx, nz (which way is out), w, h }]` (the pub's conservatory does). Two draws for the lot.
- **Wet roads and puddles** mirror the sky, the houses in the way and the lamps, on anything flat and out in the rain. Nothing to do.
- **Paint nothing darker than about 0x3a3430.** The tone curve turns it into a hole whatever the light: that was the pub's boards, tarmac, chairs and tables. White road paint about 0xbcb8ae and yellow 0xc79a2c, or the glow picks them up.
- **Trees:** `leafyBall(k, x, y, z, R, { n: 112, r: 0.17, core: 0 })`: enough leaves that no ball's needed inside. Still one draw.
- **A lampshade** is two drums (inside, outside) with their own colours, brightest beside the bulb, in one unlit mesh (`shadeIn` in `pub.js`). Call the mesh `chandelier shades` and it goes out with IMPOSTER's lights.
- **The menus have renderers of their own.** The sun only goes in shaders with a fog (`WX_SUN`), which every map has and the menus don't. Without that the lobby was empty: `BB=lost BB_WHO=ronnie node run.mjs blackbody` catches it, so run it after touching a shader.
- **After any change in `js/levels/`:** `node tools/ready.mjs` with no names, last of all. A place out of date drops off the list quietly and loads the slow way; `readymade` then says "stuck at its shapes".
- **Pictures and film:** `node look.mjs <map> golden,night,rain` in `tests/` (add your map to `SPOTS`, and `WALKS` for `FILM=dir`). `NOBODY=1` gives the same numbers every time.

**4. LIDL AND LA GRANDE PORTION (GRAPHICS 2, 1 January).** Pictures: `docs/graphics/lidl-<aisle|freezers|tills|front|park>.jpg`, `restaurant-<room|bar|window|pass>.jpg` (before over now, in golden, night and rain), films `lidl.mp4`, `restaurant.mp4`. How: `js/levels/roomlight.js`, `docs/WHERE.md`.
- **The sun for Lidl is set** (only its own line of `PLACE` in `js/weather.js`): in at the front windows in the golden hour and sunset, across the car park by day. Nothing else of GRAPHICS 1's was changed.
- **GRAPHICS 1, to know:** indoors in both places the level's own materials take the sun's light out again and put back what comes through the windows themselves, by `room.sun`'s colour. Outside Lidl they keep yours and only swap the night lamps for the posts where they really stand. It's done by editing the text of `lights_fragment_begin` and `fog_fragment`: if you change the lines it looks for it says "roomlight: ... has changed" in the console, and `tests/roomlight.test.mjs` fails.
- **RACE A MATE, to know:** in the race Lidl's left exactly as it was, for your own light (`scene.userData.race`, set by `makePlace` in `js/main.js`). Nothing for you to do.
- **Anything in `js/levels/roomlight.js`, `shopfit.js`, `lidlExterior.js`, `supermarket.js` or `restaurant.js` changed?** `node tools/ready.mjs shop restaurant`. Things moved about? `node tools/graphics/volume.mjs shop` (then again with `AGAIN=1`), `shopout`, `restaurant`, first.

**FROM GRAPHICS 3, for GRAPHICS 1, before anything goes live (1 Jan):**
- **Mended: the picture left on the chip each time the locker's garage is opened and shut.** It was the shade of the map being put up behind the menus (`wxqAo` and the like: every lit material has the world's uniforms to hand), sent to the people's renderer by `onChip` and never taken off. `js/roomlight.js` `onChip` now leaves out every uniform that starts `wx`, so keep to that name.
- **Lint says two things about `js/levels/roomlight.js`** (lines 23 and 26: a cache that doesn't say why it's kept). Lidl's file, so not touched here: it wants a `(kept: why)` or an ask of `canvasGone`.

**From the garden (GRAPHICS 3), for whoever can use it:**
- Anything with its own shader bits here (`js/levels/gardenlook.js`) is ordinary Lambert or Phong underneath and takes `#include`d chunks as they are, so what you add to the shared chunks lands on it too. It has `userData.wxSway = true` to do its own sway.
- A picture only a shader knows about: `texture.userData.keep = true`, or `memory.js` lets go of it after a few seconds. **Not** `material.uniforms`: that stops the material's ordinary picture being squeezed on a phone (35 MB here).
- **Light inside a building:** `roomLight` in `js/levels/indoorlight.js`. Give it the walls with their holes, the lamps and `indoors`; `wear(material, shine)` puts daylight from each window, lamplight and dark corners on it. No lights, no draws. `garden.js` is the example.
- `tools/graphics/stage.mjs` (a camera left running: pictures in a second each) and `tools/graphics/pairs.py` (before and after side by side) work for any place.

**WHAT'S LEFT OUT OF A SURFACE (1 January, 2.31.544).** Every lit surface has the shared light in it, and a phone builds about a hundred of them while a map loads, so what a game can't show isn't in it (`tests/puddles.test.mjs`, the picture's the same to the dot):
- `WX_DRY` (`js/drysky.js`): no puddles, ripples or snow in a game under a dry sky. It's behind every material's own `defines`; any file that makes a material as it's read imports `drysky.js` first. The next game's sky is picked as the score or the ready card goes up (`weather.ahead()`), and a wet one's puddles are built behind that, one a picture, on everybody's screen. A game started again with neither stays dry if it was. Pitches with a sky of their own always have them.
- `WX_THING` (`js/weather.js` `thin`): what only people need (light in the skin, the rim round them) is only in what's on bones.
- Look things up in a loop, not written out: nine lookups written out nine times were 12% of every surface.

**4. NAMES IN SHADERS (1 January).** Everything the shared light adds to a material's shader now starts `wx`, `vWx` or `WX_` (its working values `wxq`: `wxqReal`, `wxqOut`, `wxqSun`, `wxqSunC`, `wxqAO`, `wxqLamp`, which were `wReal`, `wOut` and so on). **Never start one of your own like that**, and use the new names if you read ours. `node run.mjs clash` (`tests/clash.test.mjs`, `KINDS=names,guns,shop,restaurant,garden,salad,fives,trolley`) builds every shader of every kind of place with the light on and says which don't build, and why: run it after touching any shader.

