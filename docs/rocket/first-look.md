# ROCKET LEAGUE: the first look (1 January 2027, on 2.31.543)

Played as a stranger on an upright phone (390x844) in headless Chromium: the menu, matches against bots, full time and the podium, the three arenas, HEAT SEEKER, POWER-UPS and SILLY RULES. The worst fifteen, worst first, and what's been done. How to film or measure it again: `tools/salad/film.mjs`, `tools/salad/playstats.mjs`.

| # | What was wrong | Now |
| --- | --- | --- |
| 1 | **Nobody kept goal.** In four test matches 18 of the 23 "saves" were two cars meeting at a kick-off | Only real saves count. The last one back sits deeper and throws itself at the ball. 160 staged shots a level, kept out: 33/38/48/56% before, 34/43/56/61% now (LEARNER to NO LICENCE). Better, not brilliant |
| 2 | **Bots chased the ball together** (3 a side, LEARNER: two of a side on it 45% of the time) and ran about with an empty tank (61 to 77% of the time one against one) | One goes, one waits for the pass, one stays back: 22%. They fill up on the way: empty 37 to 40% of the time one against one, 8% at 3 a side (was 16 to 21%) |
| 3 | **They couldn't hit it where they meant to**: 17% of SUNDAY DRIVER's free hits went within 15 degrees of the goal (3 a side), 35% of NO LICENCE's | 45% and 48%. They allow for the ball's own roll, line it up, flip into it on time, and put it across for a mate from out wide. TAP IT IN, the best bot: 4 or 5 of 5 in 36 tries of 40, was 15 |
| 4 | **Black nothing filled the bottom third of the screen** at every wall and goal in the Oysterfleet and Waterside | The car park and the quay carry on outside |
| 5 | **Front wheels and drivers' heads turned the wrong way**: left when you steered right | The right way |
| 6 | Boost was a hard, thin yellow spike with white blobs behind it | A hot core fading to orange that flickers, and softer smoke |
| 7 | The goal shown again was filmed from one spot by the net: the ball small, hidden, and then empty grass | The camera rides in behind the ball with the goal in the picture, and stays on the goal |
| 8 | Good bots hardly ever went up for a high ball (2 to 3.5 times a minute) | BOY RACER and NO LICENCE fly at it on the boost: 4 to 5 times a minute |
| 9 | The podium hopped every 1.9 seconds for ever, parked cars swayed, and the golden bowl was lost behind YOU WON | A couple of jumps, then still, with one now and then. Cars stay put, drivers look about, the bowl's over the winner |
| 10 | The crowd bobbed without ever stopping | Short hops with real sits between; everybody up for a goal |
| 11 | Drivers stared straight ahead whatever happened | They glance at the ball, hold it, and look again |
| 12 | A notice covered the menu's back button | It goes beside it, and the heading makes way (5-A-SIDE and the trolleys too) |
| 13 | The engine was one note that only followed your speed | Four gears you can hear, louder and brighter with your foot down, duller when you lift off |
| 14 | White cars look small | They aren't: from behind they're among the biggest. They were bleached flat, so you couldn't see their shape. White paint now shades, so the panels and edges show |
| 15 | With the ball high overhead your own car drops behind the buttons | Left alone: the camera's numbers are the owner's. Listed for them |

**A stop over 250 ms:** there's one while loading, 355 to 382 ms here, of which the game's own code is 14 ms; the rest is this machine drawing without a graphics card. In 150 seconds of play no frame's own work took over 12 ms. Nothing was changed for it: it needs a look on a real phone.

**"The keeper's big kick"** is KICK ABOUT's (`js/fives/`). There's no such kick in this game.

**A real room** was looked at on both phones (`tools/salad/room.mjs`): same score, clock and ball, both drawn properly.

**Films, before and now:** `before-and-now-1.mp4` (the wall, steering, the goal again, the podium), `before-and-now-2.mp4` (a bot and a high ball, the boost, drivers watching the ball, white cars).

**High balls:** one lobbed up in front of an open goal, a BOY RACER's car: in 77 times of 80, was 6. NO LICENCE 60, was 0. A ball flying ACROSS goal up high is met every time but hardly ever turned in: the next thing to do.

## The light (the owner's rules, `docs/graphics.md`)

Each arena had one light, painted on: dusk, a purple evening, a sunny morning. Now a sky's rolled as each match starts, by the host, the same for the whole room, and nothing in any menu picks it. All nine, in all three arenas: a real sun (floodlights after dark) with real shadows off the stands, trees, cars and ball, wet ground that holds the lamps, rain with rings where it lands, lightning with the storm's thunder, haze, dust on a golden evening. How it's made: `docs/salad.md`, "The light".

- Pictures, four spots each, top row before, then golden, night and rain: `light-salad.jpg`, `light-oyster.jpg`, `light-waterside.jpg`. The first one side by side: `light-before-and-after.jpg`. Film: `three-skies.mp4` (15 s).
- What it costs: two to five more draws (39 at most in the test, was 34 to 37), a few thousand triangles, about 21 MB more on the graphics chip. A new sky goes on in under 180 ms here, and no shader's made for it. How smooth it is on a real phone isn't known from here.
- AGAIN! is off the scoreboard (it's at the bottom now, over TAP TO SKIP). YOU WON had the same trouble: the board goes dark while the podium's up.
- **For CARS:** the white cars aren't small (0.77 to 1.07 square metres from behind, among the biggest). They were bleached flat.
- **For whoever merges CARS:** `claude/cars` and this branch both change `js/salad/cars.js`, `trail.js`, `view.js` and `index.js`, in 8 places. RACE A MATE merges clean.
- **For GRAPHICS 1:** `js/sunlight.js`'s two shadow pictures (`wxSun`, `wxDyn`) are never drawn in a place that isn't one of `weather.js`'s REAL ones, and the browser refuses to draw anything that reads one with nothing in it (WebGL 1282: the crumbs). `js/levels/bowl.js` gets round it for the arenas. 5-A-SIDE's cage probably needs the same.
- **For GRAPHICS 1, broken on `claude/graphics` (not in the live game):** in Search and Destroy and Gun Game the weapons don't draw. `js/sunlight.js` and `js/weapons/mat.js` both call something `wWear`, so the weapon's shader won't compile. Still there at 4802798. It's the only thing the `places` test fails on here (pub, shop and garden, `snd` and `gungame`), so this branch has it too, from the merge.
- **Tests:** saladsky (new), saladarena, saladui (390x844, 320x568, 844x390, 1280x720), saladmenu, saladroom, saladlocker, saladcam, saladspin, saladsim, saladpractice, matchsound (`MS=salad`), uistate (input, game), loadstops (bowl), quickmem (repeat, bowl), lint: all pass. places: only the weapons, above. There's no test called `modes`: `places` plays every place and mode. Two limits moved: the podium with ten of the heaviest cars may have 253,000 triangles, was 250,000, as 2,200 of them are rain. With RACE A MATE merged in, its own test passes.
