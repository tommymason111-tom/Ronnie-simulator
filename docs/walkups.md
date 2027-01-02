# The squad page's walk-ups

Pick somebody on the SQUAD page and they're stood with their back to you; they turn round, come up, look at you, do one thing that's theirs and settle into how they stand. About 4.4 s, silent.

## The sixteen

| who | how they turn | what they do |
|---|---|---|
| Ronnie | slow and cool, over his left shoulder | wipes the last of it off his mouth, the other thumb at himself, a nod |
| Tommy | unhurried, the other way round from the rest | a hand to his chin, weighs you up, a slow nod: you'll do |
| Chloe | hips first, one foot across the other | a hand on her hip, a finger under her eye, then at you: she's watching what you eat |
| Lewis | jumps round and lands it | both fists pulled in: come on! |
| Harry | swivels on one foot, then strolls in | sees to his cuff, chin up, one eyebrow |
| Aidan O | goes round a bit too far and comes back | a hand up: he's fine. He's fine |
| Noah | shoulders first, like a prop | folds his arms and lifts his chin. That's it |
| Oliver | a double take at the camera over his shoulder | claps the clapperboard shut, points down the lens |
| Dylan | the big one, arms thrown round with him | arms out low, chin up: have a look |
| Connor | two quick steps | kisses his fingers and sends it up to the sky |
| Ethan | slouches round, no rush | looks at his own shoulder, flicks the crumbs off it |
| Ian | backs up into it, looking over his shoulder, then round | a hand out: come on, then |
| Alfie | quick and light | a breath on his knuckles, polishes them on his chest |
| Aidan W | careful, round the good knee | two thumbs up, more hope than anything |
| Ben | slow, his head last of all | hands on his hips, a big breath in, everything held in... and it all goes |
| Joe | turns, then smart paces up | a bow: how can he help? |

## How it works

- **When:** `js/lobbyui.js` `whirl()`: a pick (arrow, swipe, face), the page opening, a tap on whoever's up. Not back from CAMOS or CARS, not for an emote, gun or car. Till their model's up, `assets/home/w_<who>.webp` (the back of them) stands in. Less movement asked for on the phone: none of it, they face you.
- **The stage:** `js/lobby3d.js` `walkup(id)`, `turning(id)`, `stood(id)`. It waits at its first picture till they're drawn.
- **The turn:** `js/walkups/moves.js` is sixteen real people turning round (CMU's free recordings), as numbers: 20 KB over the wire for all of them. `js/walkups.js` `Plan` puts one on a body: first and last steps are where this person stands, the ones between moved to suit, never off the podium. The walk's own leg sums (`js/gait.js` `solve`) do the legs on a copy of the feet. The eyes go first, then stay on you.
- **Their thing:** `js/walkups/acts.js`, made with the idles' kit (`js/idles/kit.js`), on top of how they stand.
- **Cut short:** `easeOut`: from wherever they'd got to into what's next, in 0.2 to 0.3 s.

## Changing one

- In `js/walkups/acts.js`: `move` (whose turn), `speed`, `flip`, `z` (how far back, 0.36 m at most or they're off the podium), `at` (when their thing starts), `dur`, `f` (the thing), `face`.
- Measure it: `node tools/studio/walkups/measure.mjs ronnie` (`NEW=1`: the new bodies). See it: `film.mjs <folder> ronnie` (rows of moments; `MODE=film`: an mp4). Test: `WHO=ronnie ONLY=numbers node tests/run.mjs walkups`.
- A new turn: a line in `tools/studio/walkups/make.py` (it says which recordings), then `python3 make.py <folder of .bvh>`.
- A start moved, or the new bodies go live: `node tools/studio/walkups/backs.mjs all` (`NEW=1`).

## What's left

- The day the new bodies are everybody's: make the back-view pictures again (last line above).
- Films: `docs/walkups/<who>.mp4`, all of them in a row in `all.mp4` (today's bodies).
