# 50 ideas, to be picked from (2026-12-28)

The owner: "Name 50 ways to improve the game, group them and send them in a way I can select them and comment on each one".

- The page: https://claude.ai/artifact/7uqLb2Q4nCtBupThikX32X (private to the owner). Ticks and comments are kept in its database: `db_list`, slug `37f74c13-15d0-4a1f-9f99-a64438f325a0`, collection `picks` (one document an idea: n, name, on, note; `own` = their own ideas).
- They say "picks done" when they've finished: read them then. **Nothing on it is approved until it's ticked.** Server updates (monthly league, Monday awards, ROCKET LEAGUE leaderboard) and voice credits (everybody's own voice) still need asking about on their own.
- Left out because they're in the game already: day, night and weather on every map, Eat-Off rankings, going back into a room after a crash, winners stay on, invite links. The old tutorial was taken out on purpose: tips only.

## What they picked (2026-12-28, 00:45 UTC, their words)

(A tick here means built and joined in on `claude/salad`, not that it's live: DEVELOPMENT_STATUS.md says what is.)

"I want:" then the list; the words after a colon are theirs.

- [ ] 1. Faster first game on 4G: "Aim for 1 second or less" (much faster after a minute in the lobby, joined in; 1 second not reached: docs/perf has the figures)
- [x] 2. Ready-made maps
- [x] 3. Fewer iPhone crashes
- [x] 4. Cooler phone, longer battery
- [x] 5. Signal bars next to names
- [x] 20. Rivalries
- [ ] 22. Change their clothes: "But give a list of outfits first before making them" (**nothing made until they've picked from the list**)
  - The list: https://claude.ai/artifact/L99dM3RdnL1hnjqoqW9omV (two tabs: 8 each, 128 in all, and the first 40; the owner, 28 Dec: "For outfits I want 8 ideas per person I mean not the same for everyone, but add these 40 after in a separate tab on the document"; slug `9b00e6ab-e094-485a-a169-8c4bad72841c`, collection `picks`). They say "outfits done" when they've picked.
- [x] 24. Floppy falls
- [ ] 26. Trolley racing
- [x] 36. ROCKET LEAGUE practice
- [x] 38. ROCKET LEAGUE leaderboard: "Yes and save to the specific persons username/account too, do the same for 5 a side too" (built and tested here; the server update itself is asked about when it's ready)
- [x] 40. Design your kit
- [ ] 42. SEARCH & DESTROY: gun game
- [ ] 43. SEARCH & DESTROY: winning kill replay
- [x] 44. BOSS FIGHT: be the boss

Not ticked: 23. Walk-ins: "Which game are the walk ins for?" (answered; not to be built).

Order: three at once. First: 1 to 4 (one job, `claude/smooth2`), 36 and 38 (`claude/rl-practice`), 5 and 20 (`claude/signal-rivals`). Then 42 and 43 (Search & Destroy), 44 (Boss Fight), 24 (falls), 40 (kit), 26 (trolleys, the biggest).

## Where usage goes (measured 2026-12-28, from this session's own records since 26 December; weighted by list prices, so rough)

About two thirds is agents, one third the main chat. Re-reading what's already in a conversation is about 40% of it. The main chat carries about 264k tokens a step; an agent starts with 72k before doing anything (tools of connectors the game doesn't use are part of that) and picture jobs looked at 72 to 122 pictures each. The dearest agent cost three times the middle one.

Measured later the same day: a `builder` helper's first step carries 13k tokens, where the general kind carries 72k (59k less on every step after, too).
