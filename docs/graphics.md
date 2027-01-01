# GRAPHICS: RACE A MATE's look, everywhere (the owner, 1 January 2027)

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

**From the garden (GRAPHICS 3), for GRAPHICS 1 (`js/weather.js`):**
- `PLACE.garden.south` is `[8, -5]`: the evening sun is behind the house, so the whole garden is in its shadow when it should look best. Please make it `[-0.9, -0.35]`: the low sun then comes up the lawn from beyond the cabin, leaves are lit from behind, and noon is over the left fence.
- The garden is fenced all round, so a sun lower than about 18 degrees never reaches the grass. Please give a place its own lowest light: `if (tmpV.y < (PL.low || 0.08)) tmpV.y = PL.low || 0.08;` with `low: 0.32` for the garden (the sun you see stays where it is). The garden's pictures are taken with both (`tools/graphics/stage.mjs` swaps them in); without them it still works, only the light's flatter.
- Anything with its own shader bits here (`js/levels/gardenlook.js`) is ordinary Lambert or Phong underneath and takes `#include`d chunks as they are, so what you add to the shared chunks lands on it too. It has `userData.wxSway = true` to do its own sway.
- A picture only a shader knows about is let go of by `memory.js` after a few seconds (it can't see it in the world): set `material.uniforms = { yours }` on one material that uses it.
- `tools/graphics/stage.mjs` (a camera left running: pictures in a second each) and `tools/graphics/pairs.py` (before and after side by side) work for any place.
