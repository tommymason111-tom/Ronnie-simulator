# RACE A MATE (was TROLLEY RACING): the owner's brief of 31 December 2026

**For the next update (1 January 2027):**
- Final commit: the newest on `claude/raceamate`, "Plain daylight" (after `c2d26513`). Only the light changed: `docs/raceamate/daylight.jpg` is the same six places before and now.
- Fails here that passes on today's live game (`44e7126f`): nothing known. Lobby, signfit, gpumem, session, fives, fivesview and prophunt fail on both. Never finished here (out of time): hudlayout, hudoverlap, modemenus, newlobby, garage3d. All but trolley, quickmem, lint, readymade and docpages were last run before the daylight change.
- Update note: "RACE A MATE: three laps in your own ROCKET LEAGUE car, through the woods, along the sea and in through Lidl's window."

**The owner's words (31 Dec, about 18:20 UTC):** "Also I want you to make an update to the trolley racing game and just name it 'Race a mate' I want you to also make the map longer. You should also use this video above to understand how this should be updated. Only take the relevant bits."

The video (a TikTok; never commit it or frames of it) takes a blocky rally game and makes it look real in twelve named steps, with a race going on: your place out of 8 at the top left, speed at the top right, a bar right across the top that fills as you get nearer the finish, a car to catch in front of you the whole way.

| # | Its name | What it says | For us |
|---|---|---|---|
| 1 | Procedural noise | "add bumps, banks and tire ruts" | YES: outdoors the ground rolls, kerbs and verges bank, wheel tracks and worn lines |
| 2 | Instanced conifers | "one pine, repeated 3,000 times" | YES: trees, hedges, reeds, parked cars, bollards: a few good ones, repeated in one draw each, sizes and turns varied |
| 3 | PBR materials | "real paint, glass, rubber and metal" | YES: chrome trolleys, wet tarmac, glass, painted lines |
| 4 | Golden hour sun | "low warm sun, cold blue sky" | NO MORE (the owner, 1 January 2027): plain bright daylight, a white sun well up |
| 5 | Soft shadows | "long tree shadows with soft edges" | YES: real ones, shorter now the sun's higher |
| 6 | Ambient occlusion | "darken every corner light misses" | YES: under trolleys, shelves, cars, hedges (baked where it can be) |
| 7 | Subsurface scattering | "let sunlight glow inside the snow" | NO snow; leaves lit from behind by the sun, cheaply |
| 8 | Planar reflections | "mirror the cars and sky in the ice" | YES: Lidl's polished floor and the puddles outside (a cheap fake is fine if it holds up) |
| 9 | GPU particles | "spray from every tire" | YES: puddle spray, dust, leaves off the wheels |
| 10 | Volumetric light | "sun rays through the cold air" | YES: shafts between the trees and through the shop's front windows |
| 11 | Motion blur | "blur what rushes past the camera" | NOT in play (the owner: no speed lines, and it costs a phone a whole extra picture). |
| 12 | Color grade | "cool shadows, warm highlights" | YES |

It's still ours: trolleys, Lidl, the squad. Not snow, not rally cars, none of its words or art.

## Settled
- On screen it's **RACE A MATE** everywhere TROLLEY RACING was (menus, lobby, options, how-to, loading picture, scores, tests' words). Files, saved settings, the mode's id (`trolley`) and the messages' names stay.
- **A longer map.** The lap is 232 m now, three times round. Make it about 700 to 800 m, twice round: out of the car park, on to a lane, down through trees, along the estuary's edge, back up past the houses' garden walls or allotments, and in through Lidl as it is now. It wants places you'd remember, a fast downhill, a tight bit, a jump or two, two or three short cuts with a catch, and room for eight or more side by side at the start. Not one street name, house number or real plate; real shop names are fine (draw them ourselves).
- The top of the screen: your place out of how many, the lap, how fast, and a thin bar that fills to the finish with you and your mates on it. It takes the old strip's place, clear of the middle of an upright phone and of everything else (`docs/modes/trolley.md`: the owner's picks for the screens still hold for the rest).
- A race that stays close: somebody to catch and somebody behind you nearly all the way, without it being obvious.
- Everything in `docs/modes/trolley.md` "The owner's calls" still holds: nothing ever jolts the camera, no speed lines, no horn, goes on GO, stops when you let go, a beginner can win in a go or two, nothing taken from another racing game.

## Whose it is, and how
One computer, `claude/raceamate` (off `claude/joints`), pushing every step that works (small commits, `[skip ci]`). The chief of staff's session merges it, talks to the owner and puts it live: nobody else does. In this order:
1. The name, everywhere it's seen, and the top strip. Push.
2. The longer track in `track.js` (it runs in plain Node: bots, short cuts, nobody stuck, close finishes, a beginner's chances measured over lots of races), drawn plainly. Push, and tell the chief of staff.
3. The look: the twelve things above, place by place. The new outdoor part is its own file(s), made beforehand where it can be, only for this mode; Lidl's own code and `assets/ready/shop.bin` aren't touched.
4. Rooms (two phones), the tests, the pages (`docs/modes/trolley.md`, `docs/WHERE.md`) brought up to date.

## The limits
On an emulated upright iPhone, counted, not guessed: no more memory than the mode holds now plus 60 MB, under 500k triangles and 120 draws at the worst spot, no stop over 250 ms on the way in, nothing made each frame, everything there before it's looked at, nothing popping up ahead. Never by lowering resolution or anybody's detail. If one can't be met, say the number and what it'd cost.

## Rules
All of `docs/modes/RULES.md` and `CLAUDE.md`. No server changes, no pull requests, no releases, never the live branch, no GitHub Actions to investigate, no spending (no generated voices, pictures or models). No emojis in the game. No VR work. One browser test at a time, upright phone first. The players are the owner's real friends: jokes in the game's own style, nothing private about them.

## What the owner gets
A short film of the first plain drive round the new track, then before and now next to each other (upright phone, 30 frames a second, 10 to 20 s, under 3 MB, in `docs/raceamate/`), then a link to play. Nothing goes live until they say so.

**Changed in `js/salad/` for this** (ROCKET LEAGUE's own, looked after on `claude/rocket`): `cars.js`: `make(id, side, land)` takes another place's light and ground, gives back its `info`, `top`, `geo` and `colour()`, and takes a lean (`roll`) if it's told one; `SRC` is exported. `trail.js`: `uLit` (how bright boost smoke is) and `uNear` (how near the camera it goes to nothing). In ROCKET LEAGUE nothing's different: no `land`, and 1 and 0. If its shaders' text changes, `js/trolley/cars.js`'s `swap()` throws: run `PART=look`. Shared with every mode: `js/roomlight.js`'s off-page target says what its picture's made of (the graphics chip complained), and `warmFirst` and `drawInTurns` can draw into it; only this mode does.

**Update note for the getting-in work (2 January 2027):** "RACE A MATE gets in far quicker: pick it and it's getting ready while you're still in the lobby, its first page is there the moment you press PLAY, and going back in after a race takes about a second."

**Putting the getting-in work out (2 January 2027):** it's all on `claude/raceamate`, with 2.31.546 merged in. Not released, no version given to it, and the owner hasn't said when it goes out. `tools/stamp.py` as usual at release.
- Files other modes use too: `js/main.js`, `js/menu.js`, `js/breath.js` (`holdFor`), `js/weather.js` (`begin` can be told the sky; which kind a shader is gets noted as it's made, in every place), `js/levels/packaging.js`.
- Passing with 2.31.546 in: racenow (both parts), trolley `PART=race`, `look` and `room`, upahead `PLACE=pub`, lint. Passing just before it was merged in, and not run since: trolley `sim,net`, `alive`, `page,names`, `swap`; putback and upahead `PLACE=shop`; quickmem `QM=load` and `QM=repeat` for the race. The full suite hasn't been run.
- Seen and not looked into: `bodyshare` and `loadstops` find a file with `performance.getEntriesByType('resource')`, which stopped working in `trolley.test.mjs` once `getJs` came in (it's `window.getJs('memory.js')` there now).
