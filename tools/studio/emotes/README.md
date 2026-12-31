# Emotes on the new bodies
The game's own emotes, holds and joint limits, played in the game's page by a stand-in made from a new body, with the new body drawn in its place. Nothing in the game changes: files are swapped in that page only (`room.mjs`).

- `body.py <body.glb, or the dressed one> <folder>`: the stand-in and what the game's told about it (7 s). The hands' joints are the body's own, the wrists straightened, and `fist.py` adds the hands' shapes: open, at rest (the approved relaxed hand), a fist.
- `fist.py`: a fist with every fingertip in the palm, the fingers side by side, the thumb across, nothing inside anything by more than skin gives. The angles are for the hand everybody's new body has, so they're only worked out once (`--solve`, 45 s). `--pic` draws all the shapes from six sides without a browser.
- `hand.mjs`: close-ups of a hand in the middle of an emote, six ways round. `look.mjs`: moments of an emote on one sheet.
- `film.mjs`: a film of an emote (`SET=four`: MIDDLE FINGER, THE GRIDDY, SIX SEVEN, BACKFLIP in one shot each, for putting several people side by side). `make.sh`: Tommy's eight.
- The game's side of the hand shapes is `J.keys` in `js/rig.js` (`rebindDigits`, `digitPose`): a hand that brings its own shapes goes between them; every hand in the game today has none, so nothing about them changed.
- Everybody is played in Tommy's place (`tommy_rig.glb`), so one body at a time.
