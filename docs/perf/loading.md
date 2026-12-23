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

- Baked light saved with the game's files: up to about 7 MB for the pub, a poor deal on 4G. Nothing added to download but code.
- Longest steps left: a character's skeleton (`bindRig`), the shop's packaging pictures, the pub's paintings, single foods.
- Not tried on a real phone, or in Safari's engine.
