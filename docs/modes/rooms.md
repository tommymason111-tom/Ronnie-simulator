# Rooms, the server, usernames, stats

**Files.** `js/net.js` (messages, who's in, host handover), `js/mpsync.js` (things picked up and moved), `js/readycheck.js`, `js/roomopts.js`, `js/pcolors.js`, `js/fakeplayers.js` (pretend mates for testing), `js/voicechat.js`, `js/friends.js` (usernames, no PIN), `js/stats.js` (what's counted for a username), `js/leaderboard.js`, `js/progress.js` and `js/trophies.js` (kept on the phone). The server: `server/worker.js`, how to put it up: `server/README.md`.

**The owner's calls**
- **Ask before every server update**, saying exactly what changes. The last OK (24 December) covered that one only.
- Twenty in a room. Any number can pick the same person; everybody has their own username and colour. Team games keep team colours.
- No PIN. Stats are for each username, for good.
- Typed chat is never spoken.

**How to stay safe**
- The game must work with the server that's live AND the next one: the server's welcome says what it takes (`net.statsOk`, `net.statsFives`…).
- Anything from another player is hostile: check type, length, range and that it's who it says, and never put it in a page as HTML.
- A guest can join late, drop out for a minute, or be on an older version. The host can leave: whoever's next takes over from what everybody already knows.
- A message sent once can be missed. Ask again on coming back.
- What a room says while a place is being made is kept till it's made (`net.hold`): minutes on a slow phone. Anything a mate is waiting on (what's on?) has to be let through (`net.asked`).
- Never give up on a room by the clock: a page that's held up hears nothing, and the answer's behind it in the queue. Count quiet (`net.js` `spare`).

**Traps.** WebSockets don't go through this cloud session's proxy: test against `server/dohost.mjs` with `tests/lib/realserver.mjs`. Never load-test the live server or POST to its `/crash`. Two real pages on GitHub's machines fail for being slow: check the same test on the old version first.

**Quickest tests.** `server`, `stats`, `leaderboard`, `netstats`, `friends`, `fakeplayers` (`FAKES=`), `mpcatchup`, `getbackin` (`GB=`: a page closed in a game and loaded again).
