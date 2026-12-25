# 5-a-side's camera (the owner, 2026-12-25)

> "Also the camera angle does not follow the game well enough, if it goes to the bottom you can't see anything it catches up too slow.
> The camera angle also should be from slightly lower down, if it gets closer to the bottom then the cage at the bottom should be see through so you can see the game."

- Measured on whole matches (tests/lib/fivescam.mjs): with play at your own end the ball was off the picture or under your thumbs 65% of the time on an upright phone, 85% on a wide one. Two smoothings one after the other (half a second behind), and it couldn't leave the cage, so it looked straight down.
- Now `js/fives/chase.js`: one spring that knows the ball's speed and pulls harder the further it's got; 7.5 m up, not 9.3; out behind the goal as far as 6.6 m.
- `cage.eye(z)` (js/levels/cage.js): out there, that end's boards, fence and net are faint, and what's stood behind them (hut, benches, crowd) isn't drawn.

# Goals, keepers and interruptions (the owner, 2026-12-25)

> "In the football game anything over the line is a goal. It should be a bit easier to score a goal currently it seems it is always saved. I also want things removed that impact the game like the dogs coming on and the lights going out"

- A ball at somebody's feet was held at the goal line, so walking it in never counted, and a loose one had to be wholly over. Now the middle of it over the line counts, and a keeper can't save it once it's there.
- A person's clear shot from 4 to 9 m on DECENT went in 7 times in 100 (87 saved). Now about 40 (`FV=goalline` on the fivesim test).
- Gone for good: Lewis's dogs, the lights going out, BIG HEADS, a player going off for the ball. SCRAN is an option that starts off.

# Pictures on every page there at once (the owner, 2026-12-25)

> "In a few different pages like camos, etc the pictures still take a few seconds to load in. I want this to be instant for any page and should already be there when clicking on the page"
