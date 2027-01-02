# For the morning

Choices made overnight, each one line to change.

- **The jump faces.** Your mix: it stands there staring, the grin spreads in jerks as it comes, then the head drops over, the jaw hangs and the eyes drift off. `FACES` in `js/nights/scare.js`.
- **How close.** The grin now stops about 30 cm from you (it was 52). `GO` in `js/nights/scare.js`.
- **The gold one** keeps grinning instead of going empty, and has real teeth in a gold face. Same `FACES` line, `gold`.
- **Nearer at the gaps.** Whoever's at your left or right fills it now. `ATDOOR` in `js/nights/plan.js`.
- **The custom night** has ten set lists, as the second game has. Their names are mine (LAST YEAR'S LOT, NEW STARTERS, RONNIE TWICE ...). `SETS` in `js/nights/sim.js`. Win one and something turns up on your table: a cup, a duck, a battery, a gold pint for all twenty.

- **The static after a jump** is 1.9 seconds, down from 3.6. `this.st > 1.9` in `js/nights/index.js`.
- **The cellar camera** is lighter than the other eleven, because it's the one you have to keep looking at. `low ?` in `js/nights/index.js`.

Look at, with the sound on: `scares_all.mp4` (all ten jumps, one after another), then `night4.mp4` (two minutes of night 4, twelve to six, with everything you can win on the table). `ronnie_close.jpg` and `others_close.jpg` are your models beside ours.

**Measured (2 January):** loading peak about 440 MB (it was 624), twenty goes in a row leave nothing behind, a careful player gets through nights 1 to 5 about 93 to 100 times in a hundred, night 6 58, all twenty just possible.

**Not done:** nobody has listened to it or tried it on a real phone, and the whole game's test suite hasn't been run on this branch (this mode's own tests, lint and the game picker pass). It isn't live.
