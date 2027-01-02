# Ronnie Simulator: notes for Claude

A comedy eating game in plain HTML and JavaScript (three.js r170 and cannon-es from a CDN, no build step). It runs on the Meta Quest browser (WebXR), phones and computers. Read `README.md` for what's in the game.

## Branch

- **Work on `claude/ronnie-webxr-quest-x7q4x5`** (the live game). It's the 20-player version (2.31.293; 12 until then): the old 6-player game and the separate `claude/mp-12-players` branch were merged into it at 2.23.0. Don't mirror changes anywhere any more.
- Commit and push everything. Don't open pull requests unless asked.

## Versions

Every update bumps the version (`2.23.x` from the merge on).

- **To bump:**
  1. `python3 tools/release/bump.py . <version> "note" ["note"...]` (`GAME_VERSION` in `js/menu.js`, the notes in `js/updates.js`).
  2. Run `python3 tools/stamp.py`. This writes `version.json` and the `?v=` cache-busters in `index.html`.
- Every page load checks `version.json` and reloads itself into a newer version, so players are moved onto it as soon as they open the game.

- **One bigger update a day** (owner, 2026-12-28), with one set of checks for everything in it, not one for each change. Straight away only for: a crash or something broken in the live game, or when the owner asks for it now. How to put one out: `tools/release/README.md`.

## Rules from the owner

- Don't lower visual quality to fix performance. Find a smarter fix.
- **Keep the middle of the screen clear:** on a phone held upright, nothing on the HUD may cover the middle 30–40% of the screen (roughly x 30–70%, y 30–70%). Check this whenever you make or test a screen. Exception (owner, 2026-12-03): attack cards/notifications may sit in the middle. **Nothing on the HUD may overlap anything else** (cards, panels, banners, timers, buttons): no UI covers a button and no button covers UI. If things would collide on a screen size, the layout adjusts itself to fit (shrink, wrap, move down the edges), never into the clear middle of the screen (owner, 2026-12-06). Check this whenever you make or test a screen.
- Never commit copyrighted songs or audio. Music is added by players on their own devices (`js/music.js`). Sound effects are synthesised in `js/audio.js`, or CC0 / public-domain recordings credited in `assets/sfx/CREDITS.md`.
- The squad characters are real friends of the owner. Keep the jokes in the style already in the game.
- **Developer mode:** settings cog → DEVELOPER MODE.
  - The code is `FATTY` (not case-sensitive). A wrong code just says so (never a lock-out).
  - It's free roam with no random attacks. The dev panel (`js/devmode.js`) triggers emotes, attacks, Imposter jobs, cameras and power-ups.
  - It has a map picker, including a blank test grid (`js/levels/grid.js`).
  - Its 👥 MULTIPLAYER page opens a test room (`?devmp=N` or `sessionStorage rs_devmp_req`, allowed by `sessionStorage rs_devmp_ok`): you host a real room and N fake players (1 to 19, `js/fakeplayers.js`) join it. They ready up, walk the map on real paths and play along (Prop Hunt, Imposter, Boss Fight, the ready card). They come back after each game (`sessionStorage rs_fakes`); the lobby's green bar adds or removes them. `tests/fakeplayers.test.mjs` (`FAKES=`).
- **Server (Cloudflare Worker):** `ronnie-mp12.ronnie-sim.workers.dev` (20 players a room, rooms in Western Europe, a 60 s silence limit, saved player IDs, host handover, grab ownership, `/locks` for the dev menu's mode locks; deployed 2026-12-07). `server/worker.js` is its code (deploy steps in `server/README.md`). The old 6-player `ronnie-mp` server isn't used by the game any more. Ask the owner before deploying a server. Test a relay from a browser (Playwright): Node's own WebSocket skips the session's proxy.
- **Real voices (ElevenLabs):** made beforehand, never live; typed chat is never spoken. Who, which voice, how: `docs/modes/voices.md`. More than a few clips needs the owner's OK.

## Where things are

**Characters or animation** (emotes, hands, grips, rig, skin, clothing): load `CHARACTER_ANIMATION_STANDARDS.md` first.

**Start with the short page for the mode or area: `docs/modes/README.md`.** For anything it doesn't answer, `python3 tools/where.py <word>` lists the map entries, scripts and tests about it, one short line each, and `-n <number>` prints an entry. `docs/WHERE.md` is the full map (one entry per system): never print it or grep it bare. When you add a system, add its entry there, not here.

## Working cheaply (the owner's rule: use as few tokens as possible)

- **Work as chief of staff** (`.claude/skills/chief-of-staff`, the owner's choice): this session talks to the owner and delegates the work to fresh agents briefed with pointers (files, commits, wiki pages), not retyped context. Its memory is `docs/wiki/` (index.md first; dated claims; update it when a decision, correction or recurring problem turns up).
- **Scripts first** (owner, 2027-01-02: "scripts you can make to save on usage"): `tools/quick/README.md` lists them. `news.py` to catch up, `t.py` / `versus.py` / `fails.py` for tests, `look.py` / `diffs.py` for code, `join.py` / `prep.py` / `golive.py` for an update, `handover.py` before a new chat. Don't do by hand what one of them does.
- **At most 3 agents at once**, one per area of the game. Queue the rest. More than that starves the test machine (crashed tests, reruns) and burns the usage limit.
- **Group requests by area** into one agent's brief; send a follow-up to the agent already in that area instead of starting a new one.
- **Agents:** read only the lines you need (grep first); run browser tests one at a time, in the foreground, piped through `tail -15`; report once, at the end, in under 12 lines. Don't stop to wait on background work.
- **Which helper:** `builder` (design-heavy or risky) and `quick` (small, clear jobs, a cheaper model) are in `.claude/agents/`: they load only the file and shell tools, not every connector. Use them, not the general one. Their rules are `docs/modes/RULES.md`, so a brief is only the goal, the worktree, the page to read and what's been ruled out.
- **A new chat for each big job:** everything it needs is in the repo (`docs/modes/`, `docs/wiki/`, `DEVELOPMENT_STATUS.md`, `tools/release/`), never only in a chat's own folder.
- **Models:** routine work (small fixes, test runs, renames, mechanical edits) goes to an agent on a cheaper model (`sonnet`, or `haiku` for lookups). Keep the strongest model for design-heavy or risky work.
- **Screenshots:** look at one or two key shots per change, not every one.
- **Merging:** merge and test agents' work in a scratch worktree, and move the live branch only when it's ready to push (the stop hook nags about anything unpushed or uncommitted in the main checkout). Don't `cd` into an agent's worktree.
- **Printing:** never print whole long lines: use `cut -c1-200`. Never open `js/updates.js` (276 KB of old notes).
- **Sound effects:** CC0 / public-domain recordings are allowed (the owner's call, 2.31.69 on), listed with their source in `assets/sfx/CREDITS.md`.

## Testing rules (the owner's, 2026-12-23: they come before anything below)

- First write one line: what you think is wrong, and the smallest test that proves it.
- One test, one map, one mode, on your own machine, under 90 seconds. Example: `MEM=solo1 PLACES=pub MODES=snd PLAY_S=6 node tests/run.mjs memsweep`
- Stop at the first failure, fix it, rerun only that test. Compare old and new code before claiming a cause or a fix.
- After two failed fixes, stop guessing and measure what holds the memory.
- Don't judge FPS on cloud machines. Count draw calls, triangles and MB.
- Don't use GitHub Actions to investigate. Put `[skip ci]` on work in progress. Run the full suite once per release and let it finish before pushing again.
- **The quick check** (`tests/quickmem.test.mjs`, the pub's free roam unless `PLACES=` / `MODES=` say): `QM=load` (each loading step's peak, 2 players), `QM=players FAKES=2,20` (MB per player; up to 50 in the test's own room only), `QM=repeat` (the same game three times), `QM=frame` (draws and triangles at WebGL itself; `TOP=1` lists the biggest), `QM=meter` (the meter itself, 6 s). Its limits are the numbers reached: they only ever go down.

## Testing

**Test order (the owner's rule):** do most testing on a phone held upright, then the Quest, then PC, then anything else:
1. **Mobile vertical first:** 390×844 with touch (`newPage(b, { width: 390, height: 844, mobile: true })`). New tests default to this, and screenshots for checking a change are taken at this size.
2. **Meta Quest VR: PAUSED (owner, 2026-12-07).** Focus on phones only; skip VR tests and VR work unless the owner restarts it. Don't break the existing VR code. (When resumed: the IWER headset, `newPage(b, { xr: true })`, see `tests/vr.test.mjs`.)
3. **PC:** a desktop window (e.g. 1280×720).
4. **Anything else:** a phone on its side, tablets, other browsers (`BROWSER=webkit`).

**The test suite is in `tests/`** (see `tests/README.md`), and GitHub Actions runs it on every push (`.github/workflows/tests.yml`). Run it before pushing: `cd tests && npm ci && node run.mjs` (or one file: `node run.mjs places`). It covers static checks, the room server under attack, VR regressions, hostile multiplayer messages, two real games playing together, every place and mode, and a seeded chaos bot. A crash you fix gets a test that fails without the fix.

**Crash reports** from players' devices: `js/crash.js` (loaded first) sends them to the server's `/crash`; read them at `https://ronnie-mp12.ronnie-sim.workers.dev/crashes?k=<CRASH_KEY>` (a Worker secret the owner sets). Check them before guessing at a crash.

For anything else, test in headless Chromium with Playwright, which is pre-installed: `require('playwright')`.

- **Launch** with `--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader`.
- **Serve the files locally.** Route `three@0.170.0` and `cannon-es@0.20.0` CDN requests to local copies; `npm pack three@0.170.0 cannon-es@0.20.0` gets them. Serve the repo itself, too.
- **Load straight into a place and mode** with `index.html?go=1&place=pub&mode=roam`, then wait for `document.body.classList.contains('ready')`. Click `#play-flat`.
- **Skip the dev code** by setting `sessionStorage.rs_dev = '1'` before load.
- **Step time** by calling `RS.renderer.setAnimationLoop(null)` and then `RS.sim(1/30)` yourself. Screenshot with your own cameras.
- **Imposter jobs:** drive each game from `makeGame(kind, o)` with a small bot on a fake clock, and check every job can be finished. Also check every dev-panel job opens.
- **Phones:** use a 390×844 viewport with touch. Check that text isn't cut off and the layout fits.
- Before pushing, run `node --check` on the files you changed. Look for page errors in the console.
