# Performance: how it's measured

- `baseline.md`: round 1's numbers, the bottlenecks ranked with their evidence, the likely crash causes, round 2's plan.
- `results/*.json`: what `tests/bench.mjs` measured (each says its build, date, runs and settings).

## The benchmark (`tests/bench.mjs`)

`cd tests && npm ci`, then with nothing else running on the machine:

| Command | What it does |
|---|---|
| `N=3 PLACES=pub node bench.mjs load` | each game of the pub: cold and warm loads, N times; memory; the fixed walk |
| `node bench.mjs menu` | the title, then through the menus into each place in turn on one page (map switches) |
| `node bench.mjs room` | 10 players: Free Roam, S&D, Imposter, Prop Hunt, on a local room server |
| `node bench.mjs scale` | the pub with 2, 4, 6, 8, 10, 15 and 20 players |
| `NET=4g node bench.mjs net` | a cold load on a pretend 4G (12 Mbit/s, 70 ms) |
| `node bench.mjs views` | the same seeded looks round each place (12 spots, 4 ways): draws and triangles, comparable between runs |
| `node bench.mjs profile` | where the main thread's time goes: a load, then the walk |
| `node bench.mjs assets` | what's in `assets/` and `js/`, by kind |
| `node bench.mjs report a.json` / `compare a.json b.json` | the tables, or what moved between two runs |

Settings are at the top of the file (`OUT=`, `ITEMS=1` for the new item models, `RESUME=1` and `MAXMIN=9` to do it in
slices). When other agents share the machine, wrap each command: `flock /tmp/rs-browser.lock node bench.mjs ...`.

It's headless Chromium with software graphics (SwiftShader): **emulation, not a phone**. Which numbers mean something on a
phone and which don't is set out in `baseline.md`. The other players in the room parts are the game's fake players,
simulated inside the host's page, not other phones. The room server is a local copy of `server/worker.js`; the bench
can't reach the live one (its address is blocked in the browser it starts).

## In the game (`js/perfmon.js`)

- **Diagnostics, for a real phone:** the title's cog, GAME, DIAGNOSTICS: switch **Diagnostics** on and play. Or open the game with
  `?diag=1` on the end of its address (`?diag=0` switches it off). A thin line of numbers sits along the bottom edge; tap it
  for the report (or Settings, **Diagnostic report**): COPY REPORT, SHARE, SAVE JSON. If the phone closes the page, open the
  game again: the report's EARLIER SESSIONS has that session's last numbers and last operations, marked KILLED.
- **The dev dashboard:** developer mode, the PERF tab, Perf dashboard. The same line and report, nothing kept between pages.
- Off (as it is for everyone), the file isn't even downloaded. What stays in the game is the load timeline's
  `performance.mark` calls (`window.__pm`, crash.js) and four counters in `js/net.js`.
- Nothing is sent anywhere by it, and names, room codes and addresses are taken out of what it keeps.
