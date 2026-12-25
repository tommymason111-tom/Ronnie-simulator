# 5-a-side's camera (the owner, 2026-12-25)

> "Also the camera angle does not follow the game well enough, if it goes to the bottom you can't see anything it catches up too slow.
> The camera angle also should be from slightly lower down, if it gets closer to the bottom then the cage at the bottom should be see through so you can see the game."

- Measured on whole matches (tests/lib/fivescam.mjs): with play at your own end the ball was off the picture or under your thumbs 65% of the time on an upright phone, 85% on a wide one. Two smoothings one after the other (half a second behind), and it couldn't leave the cage, so it looked straight down.
- Now `js/fives/chase.js`: one spring that knows the ball's speed and pulls harder the further it's got; 7.5 m up, not 9.3; out behind the goal as far as 6.6 m.
- `cage.eye(z)` (js/levels/cage.js): out there, that end's boards, fence and net are faint, and what's stood behind them (hut, benches, crowd) isn't drawn.
