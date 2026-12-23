# Loading into a place without freezing (branch claude/x-load, for 2.31.477)

Everything here is simulated: headless Chromium, 390x844 touch page, graphics drawn in software. Not measured on a phone.
Runs differ by 10-20% from one to the next, the garden most.

## Before and after

Single runs, old (2.31.476) and new one after the other on a quiet machine. "Longest stop" = longest time the page was held in one go.

| Place | Longest stops before | Longest stops after | Playable before | Playable after |
|---|---|---|---|---|
| Pub | 23.0 s, 3.3 s | 1.4 s, 0.5 s | 32.0 s | 27.5 to 30.1 s |
| Garden | 12.4 s, 5.4 s | 1.1 to 2.5 s | 26.9 to 30.2 s | 28.6 to 32.5 s |
| Supermarket | 8.5 s, 2.9 s | 1.3 s, 0.5 s | 16.4 to 20.6 s | 20.1 to 20.8 s |
| Restaurant | 8.0 s, 2.7 s | 0.8 s, 0.4 s | 16.4 s | 16.5 to 18.5 s |
| Pub, CPU slowed 4x | 86.5 s, 4.5 s | 1.3 s, 1.3 s | 105 s | 90 s |

- While a place is being made, no stop is over about 0.45 s. The aim was 50 ms: most are, tens of them are not.
- The rest are in its first drawing, and are mostly the software graphics.
- The 4x run is from before the later speed-ups. The slowdown holds back the page but not its workers, so it flatters the new code.

## Where the pub's time went (before, 26.3 s for the place step)

Building it 13.6 s (baked light 3.4, corner shading 2.0 of that), food shapes 3.1, packing 1.75, players' map 1.2, sign sheets 1.0, weather map 0.7, first frame about 5.

## What changed

- **Turns:** the build pauses between steps so the screen can move (`js/breath.js`). The room's messages wait meanwhile (`js/net.js` `hold`/`release`).
- **Workers:** baked light, corner shading and packing (`js/crew.js`, `js/levels/bakecore.js`). No workers: the page does it itself.
- **Quicker sums, same answers:** walking grid, boxes and spheres round shapes (`js/fastbounds.js`), surface tags, food pieces.
- **First frame:** shapes and pictures sent, and shaders built, in turns behind the loading screen (`js/drawturns.js`, `js/shaderwarm.js` `warmFirst`).

## Same picture

Old and new built from the same dice: all 1,357 level shapes in the four places bit for bit the same, and 21 of 22 pictures the same to
the last value. The other (restaurant) differs in a small patch where loose food lay. The players' map of the garden differs by 0.001 of 255 on average.

## Not done

- Baked light saved with the game's files: up to about 7 MB for the pub, a poor deal on 4G. Nothing added to download but code.
- Longest steps left: a character's skeleton (`bindRig`), the shop's packaging pictures, the pub's paintings, single foods.
- Not tried on a real phone, or in Safari's engine.
