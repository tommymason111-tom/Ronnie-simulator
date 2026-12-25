# 25 December, the big two (word for word)

- [ ] "Do all of the smoother ones, I want everything to happen instantly within 2.5 seconds at most and making sure everything spawns in before you even look at it like pictures in the main menu for example"
  ("The smoother ones" are 1 to 3 of the twenty ideas I sent: a faster first game on 4G; lower memory so iPhones don't close the game; lag-free menus and restarts, RESTART ROUND included.)
- [ ] "I also want a [car football] game to be recreated and re written in this gsme, again understand how it works and how it can be best written in this game. I want everyone to have their own car here too."
  The design: `docs/salad.md`. No other game's name, art, sounds or code: the way it plays is worked out from measured speeds and sizes, and written by us.
- [x] (live 2.31.513, pictures 2.31.514) "I need you to look at the position of the camera of [car football] and copy this exactly for the game including the size of the car and the goals and map. I want the size a 1:1 replica so analyse and research this online too. I want physics and gameplay exactly the same here"
  Done to other people's published measurements (docs/salad.md THE NUMBERS, held by `tests/saladsim.test.mjs` SB=real): arena, goals, ball, car, driving, jumps, flips, hits, pads, kick-offs, the default camera. Still our own look, name and sounds.

## After playing it (25 December): all live in 2.31.515
- [x] "The loading screens for [car football] and five a side never work until the last seconds they should be there from the start"
- [x] "When you go on the wall ball cam goes strange, doesn't follow the ball."
- [x] "I need it to be a ball and not a tomato"
- [x] "I think the camera is slightly too low that might be why" (1 m to 1.25 m up)
- [x] "Demolitions should be more impressive, it currently jolts and you don't really see anything"
- [x] "You should be able to click the score at the top to see the scoreboard" (5-A-SIDE has it too)

## Where it stands (25 December, 08:55 UTC)
- Live: 2.31.516 (the place kept between games), over 2.31.512 (4G first game, S&D memory), 2.31.513 (ROCKET SALAD 1:1), 2.31.514 (its pictures).
- 2.31.516: the made place kept between games (an iPhone: 4 games on one page in the same place, then the page starts fresh; it was 1). The menus hold about 200 MB more until the place goes (4 minutes, another place, 30 s away, short of memory).
- Being made: the ~80MB S&D still holds after free roam, and sealSolid in small turns (claude/snd-held).
- Seen, not done: 3 to 5 of GUN CAMOS's pictures (cheese on xbow, rpg, flamer, scotch; darkmatter on ketchup, brown) differ from what GitHub's machines draw, on 2.31.512 too: remake with tools/weapons/camopics.mjs, or find why it varies. tests/howto.test.mjs now and then looks before the place pictures are drawn.
- Failing on live too, not the game: `sizes` (the dev line-up's size 1 measures 6 m wide), `castgone`/`onecopy` on WebKit (they need Chromium's own tools), `tommyhands` ketchup.
- Next for memory: `js/howto.js`'s pictures hold about 20 MB of canvases through every game.
- Also on live before 2.31.515: `farshape` says the crisps' far shape isn't made from their close-up; `loadink` PART=scenes (clouds drifting) and its WebKit PART=real pass or fail by how slow the machine is.
- Seen while checking 2.31.516, all on live too: `quickmem` QM=frame is over its own limits (from the start 482 to 491 draws, limit 420; 3.5M to 3.7M triangles, limit 3.2M; the worst spot 629 to 641, limit 530): crept up since 24 December, to be found (food 44 draws, map 520, people 9 in the pub garden). `uistate` (the hint and the stacked notes) and the tests of two real pages (`noreload` NR=netroom, `prophunt`, `impmeeting`, `keptroom` in Chromium) run out of time on GitHub's machines; they pass here. `noreload` NR=flow on WebKit: the phone's BACK doesn't open the pause menu in the test (the first touch it needs isn't counted there?): look at it on a real iPhone.
- Fixed for 2.31.517: a page loaded again in the first seconds of a room's next game came back into the game before it (`comeback` CB=room). `js/main.js` `noteGame` now says so the moment the game changes, not once its opening's over. And a page loaded again while a second game was loading went out to the title: `rs_back` was left set when you'd gone out to the lobby (`js/menu.js` `__menuBack` clears it now). And a slow phone coming back into a game was put out of it with "the game ended" when one loading step took over a minute, though it was still being made (menu.js `__backWatch`: now only when nothing's moved for a minute, or after six on one step; test: crashback `CR=slow`).
- To fix, on live too: `seats`: 36 of the pub's 362 sits sink over 9 cm, the garden's lounger up to 27 cm (both versions).
- The picked place made ahead behind the lobby (step 2): measured, and NO (e0c46f2f on claude/trophies, not merged): 140 to 153 MB more at the highest moment (the limit was 60) and PLAY still took 5.2 s, not 2.5. A first pub game here is about 10 s of building the pub in code out of 17: only a pub that's already built (a baked file, or kept on the device) would get it under 2.5 s. The owner's own number comes first: FPS & ping on, LOADED shows for 30 s.
- On WebKit (iPhones) a kept pub was thrown away before the third game in a room (6 of 6): `revive` (js/memory.js) counted far things nobody had looked at yet as pictures lost, though the chip had each picture under another texture of the same source and settings (three.js shares them). It asks for that too now (`chipKey`). It could also have swapped such a picture for its 64-pixel stand-in as a game started.
- `leaveload` ("the game left is still held in memory") comes and goes on 2.31.515, 516 and 517 alike: not from any one of them, cause not found.
- `gamefree` ("the last world's still held as its build starts") fails the same on 2.31.512, 516 and 517, so it isn't new. Not a leak: asked to clean up (three pub games in a row, 2.31.517), the browser let go of the whole world, its people and its director within 3 s every time. In the test, whose browser is set to put cleaning up off, the 1.5 s sweep before the next build no longer finishes in time.
