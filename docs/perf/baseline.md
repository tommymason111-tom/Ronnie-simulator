# Performance baseline, round 1

Build 2.31.449, measured 2026-12-21 23:22 to 2026-12-22 01:14. Raw numbers: `results/r1-items-off.json` (everything),
`r1-items-off-b.json` (the pub again, to see the noise), `r1-items-on.json` (new item models on). How to run it: `README.md`.

## Read this first: what these numbers are

**This is emulation, not a phone:** headless Chromium with software graphics (SwiftShader) on a 4-core machine, 390x844,
touch, pixel ratio 1. No real iPhone was measured.

- **Carry over to a phone:** bytes and file counts, draw calls, triangles, textures and shapes held, network rates, what is
  loaded in what order, and which piece of code costs more than which.
- **Carry over as a ratio only:** seconds of page work (load, page ms a frame). A phone's processor is a different speed.
- **Don't carry over:** fps, drawn frame times, 1% lows (software graphics draws about 0.5 s a frame), and total load seconds.
- **GPU MB is an estimate** from what was uploaded. The browser doesn't give the real figure, and iPhone doesn't give the heap.

Runs: Free Roam at each place N=3 cold and N=3 warm, medians. Every other game N=1, so read those as rough. Two sets of
the same pub load differed by up to about 15%; differences smaller than that mean nothing. The draw calls are left out
*while loading* (`DRAWLOAD=1` puts them back; one such pub run was 36 to 39 s to playable instead of about 30).

"Playable" is honest: from the tap until the level, its collisions and its food are there and PLAY can be pressed.

## Loading

| Place, Free Roam | cold: playable | everyone there | last shader built | warm: playable | of it, building the place | cold download |
|---|---|---|---|---|---|---|
| Pub | **29.7 s** (worst 33.7) | 36.3 | 41.0 | **31.1 s** | 19.3 | 68 MB, 533 files |
| Garden | 14.4 | 20.4 | 25.6 | 12.0 | 5.6 | 74 MB, 499 files |
| Restaurant | 14.6 | 21.5 | 25.5 | 12.2 | 6.2 | 69 MB, 605 files |
| Lidl | 11.7 | 17.9 | 22.1 | 11.2 | 3.6 | 69 MB, 563 files |

Other games are within about 15% of their place's Free Roam. The slowest single result was RUN PUB, 34.6 s (N=1).
**Warm is no faster than cold here:** the files came from the same machine, so nearly all of it is the page's own work, and none
of that is kept between visits.

On a simulated 4G line (12 Mbit/s, 70 ms, N=1), cold to playable: **pub 52.9 s**, garden 41.4, restaurant 40.3, Lidl 39.4. In
every one the wait for squad models hit its 25 s limit and the game went on without all of them.

### The order things happen

1. The page: 253 KB of HTML (58 KB sent), 200 of our own scripts (9.2 MB, 3.0 MB sent, one request each), three.js and cannon
   (0.38 MB). The title's PLAY button is there at 0.3 s, 3D Ronnie at 1.9 s.
2. While the title is up, the squad models download in the background (54 MB before anything is chosen).
3. The tap: loading screen, then the game's code starts.
4. **Blocks:** every squad model must be in (25 s limit), whatever the place or game, then each is rigged.
5. **Blocks:** the level is built in one go, with the page unable to do anything else (one 24 s task at the pub).
6. **Blocks:** food (140+ things), the map's paths, the first frame.
7. The loading screen goes and PLAY shows. After PLAY: the squad's bodies are made (about 6 s), then shaders finish.

### What is downloaded (pub, cold)

Squad models 57.1 MB (30 files; the garden's two extras make it 63.8), voices about 4 MB, our code 3.0 MB, sounds 1.4 MB, other
pictures 4 MB, libraries 0.4 MB. The biggest files are `tommy_layers` 4.5 MB, `tommy_rig` 4.2, `aidan_rig` 4.0, `lewis_rig` 3.4,
`oliver_rig` 3.3, `ben_rig` 3.2, `harry_rig` 3.1. The full list by folder is `assets` in the results file.

## Playing

Fixed 20 s walk in Free Roam with 14 characters. "Page work" is the game's own processor time a frame with drawing left out.

| Place | draw calls (median) | triangles (median) | of them sun shadows | page work, median / 1 in 100 | GPU estimate | drawn frame here (not a phone's) |
|---|---|---|---|---|---|---|
| Pub | 373 | 3.11 M | 0 | 24 / 188 ms | 377 MB | 517 ms, 1% low 1.2 fps |
| Garden | 302 | **5.67 M** | **3.11 M, 132 draws** | 21.6 / 172 ms | 352 MB | **1,317 ms**, 1% low 0.5 fps |
| Lidl | 78 | 0.63 M | 0 | 18.9 / 184 ms | 358 MB | 233 ms, 1% low 1.7 fps |
| Restaurant | 75 | 1.56 M | 0 | 14.9 / 194 ms | 168 MB | 383 ms, 1% low 1.2 fps |

Highest GPU estimate on a first game: 413 MB (pub, EVERYONE). Highest seen at all: 537 MB, after changing maps (below).

### Ten players

You plus 9 **simulated players running inside the same page**, not nine phones, on a **local** copy of the room server. The live
server was never touched. Part of the extra page work is the pretending itself.

| Room | playable | page work, median | GPU | each player sends / gets |
|---|---|---|---|---|
| Pub, Free Roam | 23.4 s | 43.5 ms (24 alone) | 495 MB | 2.6 / 24.1 KB/s, 9 / 78 messages a second |
| Pub, S&D | 24.0 s | 32.5 | 436 | 1.4 / 13.5 KB/s, 9 / 79 |
| Pub, Imposter | 26.7 s | 27.2 | 404 | 2.0 / 19.3 KB/s, 12 / 105 |
| Lidl, S&D | 9.0 s | 33.9 | 367 | 1.1 / 10.7 KB/s, 7 / 58 |
| Garden, Prop Hunt | 9.7 s | 18.5 | 333 | 1.7 / 16.4 KB/s, 10 / 90 |

The server's output grows with the square of the room: 28 KB/s at 2 players, 259 at 10, 589 at 20 (2,853 messages a second).
Bytes per player are small. It took 11 to 30 microseconds a message, so the server isn't the limit.

## The new item models: off against on

| | Pub off | Pub on | Garden off | Garden on |
|---|---|---|---|---|
| Cold playable | 29.7 s (28.3 to 33.7 over both sets) | 32.5 s: within the noise | 14.4 s | 15.0 s: within the noise |
| Download | | +3.4 to 3.7 MB (5%) | | +2.4 MB (3%) |
| **GPU estimate** | 377 and 390 MB | **466 MB (+76 to 89)** | 352 MB | **404 MB (+52)** |
| Triangles, same looks round, median / most | 0.50 / 3.25 M | 0.66 / 3.61 M | 4.56 / 5.69 M | 4.80 / 6.09 M |
| Draw calls, same looks round, most | 395 | 472 | 286 | 309 |
| Page work a frame | 24 ms | 29.6 ms | 21.6 ms | 24.8 ms |

The pub also puts out 24 more drinks when they're on, so part of its frame cost is more things, not dearer things.

**The cost is pictures, and mostly the labels.** Unpacked on the graphics chip, by their sizes: the 17 models' own pictures come to about
31 MB (the burger, pizza slice and sausage roll are 1024x1024, 5.6 MB each; bottles, cans and pints 512x512, 1.4 MB each) and the
24 label pictures in `assets/items/labels` (768 to 1024 across) to about 67 MB. That's about 98 MB if everything is loaded, or 5.8 MB an item.
At that average **52 more would add about 300 MB**, if one place loaded them all. That's a sum, not a measurement. What the item
pipeline should do (`tools/items/build.mjs`):

1. **Ship graphics-chip compressed pictures (KTX2)**, about a quarter of the memory. Labels first. Check each by eye against the
   original, lettering above all. Where one shows a difference, keep that one as it is.
2. **Load only what the place uses**, labels too, and let go of it with the place.
3. **Share:** one glass material for all glasses, one shape and one sheet of labels for cans and pints that differ only by label.
4. **Match the picture to the size on screen**, without anything looking softer in the hand.
5. **Budget, checked by the build so it fails out loud:** triangles near and far, KB, and GPU MB per item and per place.
6. Draw repeats of an item together, and swap to the far shape early.

## The bottlenecks, ranked by measured cost

"Seconds" are main-thread time in a profile of one load (the profiler slows things a little), or as stated.

### Slow loads

| # | Cause | Measured cost | Evidence |
|---|---|---|---|
| 1 | **All 14 squad models are downloaded and waited for**, whatever the place or game | 53.5 of 59 MB; **25 s of a 39 to 53 s load on 4G**; about 2 s with no network to wait for | `net`, `assets` |
| 2 | **The pub is built from scratch on every load**, in one block | **17 to 25 s** of about 30. Lamp light baked into the walls (`bakeLight`, kit.js) 10.6 s, corner shading (`bakeAO`) 2.4 s, merging and letting go 1.5 s | `profile` pub |
| 3 | **Rigging the squad on every load**, every place | **5.8 to 6.5 s**, of it measuring each hand (`analyseHands`) 3.2 to 3.6 s. The answer is the same every time | `profile`, all four |
| 4 | **First shapes for the food** (`spawn`) | 2.2 to 2.6 s at every place | `profile` |
| 5 | The restaurant's lamp light, the same code as 2 | 2.7 s of 6 (Lidl 0.65, garden none) | `profile` |

**`bakeLight`, fixed in round 2 (below):** round 1 said not to count on it, from a made-up room with few points a square metre. That
was wrong for the real pub, whose furniture has a hundred times as many.

### Slow frames

| # | Cause | Measured cost | Evidence |
|---|---|---|---|
| 1 | **The garden draws the scene again for sun shadows** | **3.11 of 5.67 M triangles, 132 of 302 draws**, every frame | walk, `views` |
| 2 | **Working out how hands grip things, in the background of early play** | **3.7 to 5.0 s of the first 15 s walked**, 30 to 41% of all page work. Kept on the device afterwards, so a first-visit cost | `profile` walk |
| 3 | **Too many triangles in view at the pub** | 3.1 M in the walk (0.5 M in a median look, 3.25 M in the worst) | walk, `views` |
| 4 | **Page work each frame** | 15 to 30 ms median; 16.7 is the whole budget at 60 fps. At the pub 74% of frames were over it. Rendering's share is 4 to 7 ms | walk |
| 5 | **Hitches** | 1 frame in 100 takes 170 to 200 ms, up to 466 in S&D. Food shapes (`pumpCuts`) 0.8 to 1.3 s of the 15 s; memory clean-up 0.4 to 0.6 s | `profile` walk |

Two unnamed small meshes in the garden also cast shadows nobody sees, an extra draw each (`perf.test.mjs` fails on GitHub for it). A
small part of number 1; to be named and stopped in round 2.

## Crashes

| Cause | Standing |
|---|---|
| **The last place stayed in memory after you left it.** Five things still held it: the first-person hands, the listeners on the screen state, the shader queue, half-made clothes, and S&D's gun cards | **The leak is confirmed** (heap snapshots) **and fixed** in `c036e908`. Before: garden, Lidl, garden on one page ran at 537 MB of GPU against 352 alone, and the heap grew 236 to 501 MB. The repo's own memory test (`NR=mem`) couldn't finish on the old code because the page restarted itself; now it passes: 3 to 6 shapes left after each of 6 games (42 to 500 with only part of the fix), heap flat at about 358 MB. **That it's what closed players' phones is suspected, not confirmed** |
| Memory at the pub: 377 to 413 MB of GPU, up to 495 with ten players, plus 340 to 510 MB of heap and arrays | Suspected. An iPhone closes a page for using too much, but its limit wasn't measured |
| One 24 s block while the pub builds | Suspected. A phone may treat the page as hung |
| iPhone can't see its own heap, so the game's memory safety net only steps in after 8 games, a 4th place or high graphics counts | Confirmed by reading the code; its part in any crash is suspected |
| Squad pictures and models all held at once | Suspected |
| **Old crash reports blaming "loading: go", "loading: food" or "new game"** may really be crashes in play: that note was never cleared | Confirmed, fixed in `f328dfe9` and `e8105643` |

**Not finished measuring:** the change of maps hasn't been timed again since the fix, and a room's memory test (`NR=memroom`) hasn't
been run. In the results file, `menu` says the page restarted going to Lidl; it didn't (the bench's flag was wrong then, and is
fixed). It did restart for the garden, the restaurant and the pub.

**`netfuzz.test.mjs` on GitHub** (a try to get back in "dropped, or never was"; made 1, closed 0) was a slow machine's false alarm: once

**S&D's half-time test failing now and then** was the test, not the game, and from before round 1. It let the bots loose just before a 6.8 s defuse, and the ones guarding the bomb shot the player off it: 21 of 48 goes on the commit before the leak fix, 17 of 48 with it, 0 of 52 with the bots held still. They're held still now (`snd.test.mjs`); two whole solo runs passed.

**Ronnie's feet in three old emotes** (`emotekit_shared.test.mjs`: griddy, backflip, six seven) fail on the commit before the leak fix too, by more in the one run of each (up to 11.6 cm off the floor, against 5.8 cm). An existing fault; its cause hasn't been looked for.
timers come 1.6 s late the game gives a hanging try all three more goes, 20 s in all, the test's limit. The check doesn't draw now.

## Changed already in round 1

Small and safe, no change to the picture: the crash step's two wrong notes, and the five leaks above. The leaks go a little past
"trivial"; they're one commit of their own (`c036e908`), so they can be taken out alone. Nothing else was optimised.

## Round 2, in three areas

1. **Loading.** Bake the pub's and restaurant's light and corner shading ahead of time (up to 13 of the pub's roughly 18 s build, and 3.5 of the
   restaurant's 6). Ship each hand's measurements as data (about 3.3 s everywhere). Wait only for your own character and those about to be
   on screen, and bring in the rest while you play (up to 25 s on 4G); shrink the model files.
2. **Crashes and memory.** Prove the map-change fix in a room and over a long tour. Compressed pictures for the new items, then the squad
   (about 75% off each picture's memory). Split the pub's build so it never blocks for long.
3. **Rendering and multiplayer.** Garden shadows redrawn only when something moves, from simpler shapes (up to 3.1 of 5.7 M triangles). Ship
   the grip answers as data (up to 5 s of early play). Far shapes sooner at the pub. Then the page work a frame, and
   room messages bundled (the square law at 20 players).

The gains are ceilings: the whole measured cost of each thing. None of it may change the picture.

## Not measured

A real iPhone or any phone, Safari, graphics chip time, other real players' devices, sessions longer than a few minutes, the bedroom (off
the picker), VR (paused), the live server and its crash log.

## Round 2: changed since

Same machine and emulation as above, old and new code in turn, one run each unless it says.

| Fix | Before | After | The picture |
|---|---|---|---|
| Lamp light and corner shading try only the lamps and boxes that can reach each point (`kit.js` `bakeLight`, `bakeAO`; 495fa9e5) | the pub's load: 9.96 s + 1.98 s | **2.06 s + 1.22 s** (8.7 s less) | the same to the bit: 7.05 M points' colours, one hash each way |

**Why the light isn't shipped as a file instead:** 7.05 M points at a byte each is 7 MB before squeezing, against about 3 s of sums left. On 4G
the download would cost about what it saves (an estimate, not measured).
