# The squad page's walk-ups

Pick somebody on the SQUAD page and they're stood with their back to you; they turn round, come up, look at you, do one thing that's theirs and settle into how they stand. 2.5 s, silent: facing you by 0.6 s, their hand already on its way, one thing, and down into their stance. (Second draft: the first ran 4.4 s and was shown on the old bodies. The owner: "should be quicker", "sausage like fingers".)

## The sixteen

| who | how they turn | what they do |
|---|---|---|
| Ronnie | cool, over his left shoulder | wipes the last of it off his mouth, and a grin |
| Tommy | smart, no fuss | a hand to his chin, and a nod: you'll do |
| Chloe | hips first, one foot across the other | a finger under her eye, then at you: she's watching what you eat |
| Lewis | jumps round and lands it | both fists pulled in: come on! |
| Harry | swivels on one foot | sees to his cuff, eyes on you, one eyebrow |
| Aidan O | a bit too far, and back | a hand up: he's fine. He's fine |
| Noah | shoulders first, like a prop | folds his arms. That's it |
| Oliver | quick, the other way round from most | his hands are the clapperboard, and it claps |
| Dylan | the big one, arms thrown round with him | chin up, a thumb at himself: that's who you want |
| Connor | two quick steps | kisses his fingers, and it's for you |
| Ethan | slouches round | flicks the crumbs off his shoulder |
| Ian | over his shoulder, then round | a hand out: come on, then |
| Alfie | quick and light | polishes his knuckles on his chest |
| Aidan W | careful, round the good knee | two thumbs up, more hope than anything |
| Ben | slow, his head last | hands on his hips, everything held in... and it all goes |
| Joe | steady, heels together | a bow: how can he help? |

## How it works

- **When:** `js/lobbyui.js` `whirl()`: a pick (arrow, swipe, face), the page opening, a tap on whoever's up. Not back from CAMOS or CARS, not for an emote, gun or car. Till their model's up, `assets/home/w_<who>.webp` (the back of them) stands in. Less movement asked for on the phone: none of it, they face you.
- **The stage:** `js/lobby3d.js` `walkup(id)`, `turning(id)`, `stood(id)`. It waits at its first picture till they're drawn.
- **The turn:** only the turn itself is used, sped up to have them facing you in 0.6 s (`trim`). `js/walkups/moves.js` is sixteen real people turning round (CMU's free recordings), as numbers: 20 KB over the wire for all of them. `js/walkups.js` `Plan` puts one on a body: first and last steps are where this person stands, the ones between moved to suit, never off the podium. The walk's own leg sums (`js/gait.js` `solve`) do the legs on a copy of the feet. The eyes go first, then stay on you.
- **Their thing:** `js/walkups/acts.js`, made with the idles' kit (`js/idles/kit.js`), on top of how they stand.
- **Nothing gets in its way:** a place or garage being got ready behind it waits till it's done (`js/breath.js` `aside`); PLAY, another pick or leaving ends that.
- **A slow phone:** they wait with their back to you till their model's here (20 s at most), then walk up. No 3D to be had: facing you after 6 s.
- **Cut short:** `easeOut`: from wherever they'd got to into what's next, in 0.2 to 0.3 s.

## Changing one

- In `js/walkups/acts.js`: `move` (whose turn), `flip`, `turn` (how long till they're facing you), `cut` (which seconds of the recording), `z` (how far back, 0.36 m at most or they're off the podium), `at` (when their thing starts), `dur`, `f` (the thing), `face`.
- Measure it: `node tools/studio/walkups/measure.mjs ronnie` (`OLD=1`: the bodies before the new ones). See it: `film.mjs <folder> ronnie` (rows of moments; `MODE=film`: an mp4). Test: `WHO=ronnie ONLY=numbers node tests/run.mjs walkups`.
- A new turn: a line in `tools/studio/walkups/make.py` (it says which recordings), then `python3 make.py <folder of .bvh>`.
- A start moved (`z`), or a body changed: `node tools/studio/walkups/backs.mjs <who,who>` makes the back views (`w_`) and the front ones (`s_`, the faded neighbours) again.

## What's left

- Going live: `docs/walkups/READY.md`.
- A look on a real phone.
- The film of all of them, on the new bodies: `docs/walkups/all.mp4`.
- A body thing, not fixed here: an arm lifted above the shoulder shows torn cloth under a short sleeve (Dylan, Connor). No walk-up lifts one that high.
