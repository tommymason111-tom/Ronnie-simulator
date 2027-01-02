# For the morning

Choices made overnight, each one line to change.

- **Where you sit.** Where the DJ booth is, as you said, in place of it: bar on your left, toilets on your right, the rest ahead. His decks and sign are shoved to one side. Only this mode: the pub itself isn't touched. `SEAT` in `js/nights/plan.js`.
- **Two cameras changed rooms** so the ones you named are all there: the garden door is THE RESTAURANT, the staff room is THE GAMBLING ROOM. The rest keep their numbers. `VIEWS` in `js/nights/plan.js`.
- **Every jump's a scream.** `FACE` in `js/nights/scare.js`; the eyes go straight up, `UPWARD`, the line under it.
- **The smirk** takes about five seconds to spread at a gap, three over the table. `smirk` in `js/nights/near.js`.
- **The gold one's eyes** are his real ones, not black: gold round a live eye was the worse of the two to look at, and black ones can't roll up.
- **Ben's kitchen** is the pub's own kitchen, his curtain across the doorway at the far end. He still has his hook. `KITCHEN` in `js/nights/plan.js`.
- **Nearer at the gaps.** Whoever's at your left or right fills it now. `ATDOOR` in `js/nights/plan.js`.
- **The custom night** has ten set lists, as the second game has. Their names are mine (LAST YEAR'S LOT, NEW STARTERS, RONNIE TWICE ...). `SETS` in `js/nights/sim.js`. Win one and something turns up on your table: a cup, a duck, a battery, a gold pint for all twenty.

- **The static after a jump** is 1.9 seconds, down from 3.6. `this.st > 1.9` in `js/nights/index.js`.
- **The kitchen camera** is lighter than the other eleven, because it's the one you have to keep looking at. `low ?` in `js/nights/index.js`.

Look at, with the sound on: `near.mp4` (them coming up to you: left, right, straight ahead, through the mask), `gold.mp4`, then `scares_all.mp4` (all ten jumps). Pictures: `plan.jpg` (who comes which way), `cams.jpg` (the twelve cameras), `kitchen.jpg`, `gold.jpg`, `aidan_pint.jpg`. `night4.mp4` is from before the seat moved.

**Measured (2 January):** loading peak 448 MB, and about 535 MB while you play (plain free roam in the same pub: 743 and 780, measured the same way). A careful player gets through nights 1 to 5 about 93 to 100 times in a hundred, night 6 58, all twenty just possible.

**Not done:** nobody has listened to it or tried it on a real phone, and the whole game's test suite hasn't been run on this branch (this mode's own tests, lint and the game picker pass). It isn't live.
