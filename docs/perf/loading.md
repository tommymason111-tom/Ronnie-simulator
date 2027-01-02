# The signs of a map: kept on the phone, not downloaded (2026-12-28, branch claude/signs)

The pub: 211 signs on 8 sheets, 6 of them solid and squeezed (19.1 million pixels, 30 MB of blocks). Simulated: headless Chromium, two cores, the REAL squeeze
(the tests' pages have a rough, quick one on: `__squeezeQuick = 0`, and `__squeezeMs = 0` for a phone's own limits), and **the graphics chip is a program here, so the squeezing
costs far more than a phone's chip would take. How much a real phone saves isn't known.**

| Pub's sign step | not slowed | 4x slower |
|---|---|---|
| drawing and packing | 0.3 s | 1.1 s |
| sent up plain, waited for | 0.5 s | 1.1 to 1.4 s |
| squeezing, and the pauses in it | 4.8 s | 8.0 to 9.3 s |
| **a later visit, kept: all of it** | 1.5 s (was 6.4) | 3.8 s (was 13.1) |

- **Saved with the game: ruled out.** Small enough (3.0 MB packed, 2.6 s at 9 Mbit/s; as pictures: PNG 4.7, WebP 4.5), but 94% of the solid sheets' area is signs with words on, in the phone's own letters (`textures.js` FONT).
  Drawn with another font the letters change, lines break in other places, and some signs come out another size, so even the packing's different. It would take a font of our own for every sign: the owner's call.
- **Kept on the phone instead** (`js/keptsheets.js`): nothing to download, 3.2 MB of its storage for the pub (Lidl 1.1, restaurant 1.3, Lewis's 0.3), the very same blocks. A first visit is no quicker (naming the sheets is 0.5 s of it here, lost in the run-to-run difference: 10.9 s with, 10.7 without, three each).
  From PLAY pressed at once, 9 Mbit/s, 4x slower, two runs each: a later visit 66.8 and 66.9 s (was 71.3 and 77.9), a first one 76.3 and 83.1 (was 77.3 and 84.4). Put up behind the lobby on a later visit: 73 s (was 81).
  Memory's the same: the tab's peak on a first visit 715 to 736 MB (was 727 to 741), a second 645 and 650 (was 643 and 645).
- **Making the squeezer's shader sooner** saved nothing: on a phone it's made for people's pictures, before the signs.
- **Still done again every load, and bigger here than the signs:** people's pictures (6 s, stopped by their limit) and the things' (4 to 5 s). They're the same every time, so the same store would do for them.
- `tests/firsttime.test.mjs` leaves out ALL the squeezing: its page isn't a phone's, and its drawing's off, which the squeezer needs.

# From PLAY to playing on a first visit (2026-12-28, branch claude/smooth2)

The owner's aim: 1 second or less. All simulated: headless Chromium, 390x844, software graphics with the drawing itself left out, a 9 Mbit/s
line, the processor 4x slower unless it says not (the page only: workers aren't slowed), one run each on a shared machine.
`tests/firsttime.test.mjs` (`PLACE=`, `LOBBY=` seconds in the lobby before PLAY, `CPU=`, `ROOT_DIR=` another copy of the game).

| | before | after |
|---|---|---|
| Pub, PLAY as soon as the lobby's there | 60.4 s | 52.0 to 54.6 s |
| Pub, PLAY after 95 s in the lobby | 46.4 s | 6.1 to 8.4 s |
| the longest stop in that | 3.8 s | 1.3 to 1.4 s |
| Pub, 45 s in the lobby, processor not slowed | not measured | 3.1 to 3.6 s |
| Garden, 60 to 90 s in the lobby | not measured | 7.0 to 8.5 s |
| Supermarket, 80 s | not measured | 8.9 to 12.5 s |
| Restaurant, 70 s | not measured | 7.2 s |

- One visit in the middle of the work got to 6.1 s with a stop of 3.2 s in it (everybody's body made in one go); the stops of 1.3 to 1.4 s are from after that was mended.
- **PLAY at once can't be 1 s on a line like this:** some 25 MB has to come first (who's in the picture, food, code, the place).
- **With time in the lobby it's the processor, not the line:** what's left after PLAY is the player's own body and belly, the food's hand-fitting
  surfaces, and the shaders for people (built with somebody in the scene). Those are next, if it's to get to 1 s on a slower phone.
- **Memory** (`QM=load`, pub, Free Roam, a simulated iPhone, everybody in): the tab's peak 868 MB before, 719 to 731 after; held at the peak 677, then 647 to 660;
  settled 695, then 634 to 659.
- **What's drawn** (`QM=frame`, from the start / the heaviest view): pub 475 draws and 3.43M triangles / 631 and 4.45M, now 115 and 0.44M / 394 and 2.03M; supermarket 327 and
  2.20M / 446 and 2.79M, now 288 and 1.58M / 371 and 2.15M; garden 317 and 6.19M / 362 and 6.65M, now 299 and 5.21M both; restaurant 83 and 2.09M / 139 and 2.61M, now 73 and 0.93M / 137 and 2.01M.

What did it: the places saved ready made (`js/readymade.js`: 1.4 to 6 MB for the one that's picked, in place of 4 to 16 s of building not slowed), the picked one put up in the
lobby (`js/main.js` `upAhead`), Free Roam's squad put together a few ms a frame out of sight (`js/latecomers.js`), and walls hiding the rooms behind them
(`js/levels/walls.js`). `docs/WHERE.md` has an entry for each.

# Loading into a place without freezing (branch claude/x-load, for 2.31.477)

Everything here is simulated: headless Chromium, 390x844 touch page, graphics drawn in software. Not measured on a phone.
Runs differ by 10-20% from one to the next, the garden most.

## Before and after

One run each, old (2.31.476) and new, on an otherwise quiet machine. "Longest stop" = longest time the page was held in one go.

CPU slowed 4x (the nearest to a phone here):

| Place | Longest stop before | after | Playable before | after |
|---|---|---|---|---|
| Pub | 100 s | 1.9 s | 120 s | 85 s |
| Garden | 53 s | 2.7 s | 77 to 82 s | 73 s |
| Supermarket | 42 s | 1.7 s | 60 s | 45 s |

The slowdown holds back the page but perhaps not its workers, so this may flatter the new code.

Not slowed:

| Place | Longest stop before | after | Playable before | after |
|---|---|---|---|---|
| Pub | 23.0 s | 0.8 to 1.8 s | 32.0 s | 24.5 to 34.5 s |
| Garden | 12.4 s | 1.4 to 2.4 s | 26.9 to 30.2 s | 32.7 to 38.0 s |
| Supermarket | 8.5 s | 1.1 to 1.4 s | 16.4 to 20.6 s | 17.2 to 21.2 s |
| Restaurant | 8.0 s | 0.9 to 1.4 s | 16.4 s | 16.7 to 17.7 s |

- The garden takes longer in all when the machine isn't slowed: its shaders are built a few at a time, with waits between.
- While a place is being made, no stop is over about 0.5 s. The aim was 50 ms: most are, tens of them are not.
- The longest ones left are in its first drawing, and are mostly the software graphics.
- Memory in the pub (three runs each): the page's process peaks at 1,187 MB against 1,173 before, 1,103 against 1,088 once settled.

## Where the pub's time went (before, 26.3 s for the place step)

Building it 13.6 s (baked light 3.4, corner shading 2.0 of that), food shapes 3.1, packing 1.75, players' map 1.2, sign sheets 1.0, weather map 0.7, first frame about 5.

## What changed

- **Turns:** the build pauses between steps so the screen can move (`js/breath.js`). The room's messages wait meanwhile (`js/net.js` `hold`/`release`).
- **Workers:** baked light, corner shading and packing (`js/crew.js`, `js/levels/bakecore.js`). No workers: the page does it itself.
- **Quicker sums, same answers:** walking grid, boxes and spheres round shapes (`js/fastbounds.js`), surface tags, food pieces.
- **First frame:** shapes and pictures sent, and shaders built, in turns behind the loading screen (`js/drawturns.js`, `js/shaderwarm.js` `warmFirst`), one drawn for each program. Built ahead they came out for
  two clipping planes left over from the wall photos, and were built again in the first frame: `unclip`.

## Same picture

Old and new built from the same dice: all 1,357 level shapes in the four places bit for bit the same, and 21 of 22 pictures the same to
the last value. The other (restaurant) differs in a small patch where loose food lay. The players' map of the garden differs by 0.001 of 255 on average.

## Things to know when changing this

- A file whose waits must outlast a game goes on `js/lifetime.js`'s PERSIST list: its timers are cleared with the game's otherwise, and
  whatever was waiting never moves again (it kept every later game in memory).
- Nothing's let go of till every picture's sent (`G.sending`, `G.firstHeld` in main.js).
- `if (late()) await breath();` goes on the line it comes before: the map audit takes parts built a few lines apart as one thing.

## Not done

- Baked light saved with the game's files: judged a poor deal here (up to about 7 MB for the pub). Done since, with the finished shapes themselves in the same file (6 MB for the pub), so there's nothing left to build: see the top.
- Longest steps left: a character's skeleton (`bindRig`), the shop's packaging pictures, the pub's paintings, single foods.
- Not tried on a real phone, or in Safari's engine.

# RACE A MATE: from PLAY to RACE there to press (2027-01-02, branch claude/raceamate)

All simulated, as above: `PLACE=shop MODE=trolley node run.mjs firsttime`, and `tests/racenow.test.mjs`. Nobody's timed it on a real phone. How it works: `docs/modes/trolley.md`, "Getting in".

| | before | after |
|---|---|---|
| First visit, processor 4x slower, 9 Mbit/s, PLAY half a second after the lobby | 68.8 s | 36.8 s |
| its first page, RACE on it, in that | 68.8 s | 3.3 s |
| Processor not slowed, no limit on the line, PLAY as it's picked | 33.6 s | 10 to 11 s, its first page in 0.1 to 0.6 s |
| PLAY once it's been got ready behind the lobby (10 to 13 s after it's picked, processor not slowed) | 33.6 s | 0.9 to 1.4 s, its first page in 0.1 to 0.6 s |
| Left, and PLAY again | as above | 0.9 to 1.0 s |
| held once it's going (`quickmem QM=load`) | 603 to 608 MB, 779 at most | 581 MB, 725 at most |

Where the time went, and what was done about it:
- People's bodies and voices (60 MB) shared the line with the race, which uses neither: they wait.
- The sky was rolled, and every shader made again for rain: the race only has its own.
- `thin.js` made something for each of four million corners: plain lists now, a third of the time and the same numbers to the last one.
- `weather.js` asked the chip what kind each shader was, which waits for everything the chip's been given: noted as it's made instead. That's every place's, not only this one's.
- Words on packets were shrunk half a pixel at a time till they fitted: they start from about the right size. The same picture to the last pixel.

Not done: the two big sums (Lidl's shelves, the country) in a worker of their own, about a fifth of what's left when PLAY's pressed at once, going by what they take now. Saving what `thin.js` makes to download instead: 19 MB, slower than making it.
