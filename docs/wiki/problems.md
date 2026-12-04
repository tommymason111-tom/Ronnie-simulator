# Recurring problems (dated)

- 2026-12-01 to 12-03: too many agents at once (up to 11) ran the test machine out of memory: tests crashed/timed out and were rerun; the usage limit hit mid-work three times. Fix: max 3 agents (CLAUDE.md "Working cheaply").
- 2026-12-03: test timeouts under load look like failures (eatsounds page.goto 30s, impeject Quest film 20s): rerun alone before believing them.
- 2026-12-03: merging an agent's branch conflicts on index.html's ?v= stamps: keep the live side, then run tools/stamp.py.
- 2026-12-03: the sandbox's proxy blocks most websites (CC0 sound sites, openskills.app until allowed): ask for a host only when a task needs it.
- 2026-12-03: agent worktrees (isolation: worktree) can start on `main`, which has unrelated history and no game code. Fix: tell agents to branch from origin/claude/ronnie-webxr-quest-x7q4x5 (fetch --depth=50).
- 2026-12-03: the stop hook flags `.claude/worktrees/` as untracked; it's agents' working copies. Fix: add it to .git/info/exclude (local only).
- 2026-12-03: an agent's first commit, made on a stale base, silently reverted live files (Aidan's portrait, its test, wiki lines); caught before pushing. Fix: before pushing, check `git diff --stat FETCH_HEAD` lists only your own files.
- 2026-12-03: the Gemini key the proxy injects is free tier: every image model returns 429 with limit 0. Image generation needs billing on that Google project.
- 2026-12-03: an agent working in the main checkout ran a commit that swept in another agent's in-progress file deletions (49ab514 removed bite_home_*.mp3). Briefs must say: work in your own worktree, and 'git add' only your own files (never 'commit -a').

- 2026-12-03: From 2.31.105 the menu saved Aidan O as `aidano`, but squad.js only knows `aidan`, so other players saw a stand-in body (Ronnie head on a capsule). Fixed in 2.31.125: the id is mapped, the stand-in is removed, and joining from outside the menus always goes through WHO ARE YOU?. Rule: a character id the menu saves must exist in squad.js (tests/friends.test.mjs FR_ONLY=pick).
- 2026-12-04: 2.31.145 shipped with a broken update note, and the game wouldn't start. The cause was running lint before the version bump. Always bump the version first, then run lint, then push. Fixed in 2.31.146.
- 2026-12-04: Lobby: the friends bell sits on top of the CHAT sheet's title (docs/mockups/social/now_chat.png). Fix it with the lobby build once the owner picks from social.html.
- 2026-12-04: Version clashes are frequent with 3 agents pushing; 2.31.171 and .172 were both taken while my tests ran. Always re-read origin's GAME_VERSION right before pushing.
- 2026-12-04: Already failing on origin, not caused by the background-sound fix: `soundstart` ("sound started before any tap") and `sounds` (`bite_home` in menu.js:469 isn't a sound in audio.js; `chomp` is also used in menu.js). Both come from the home-screen sounds. Not yet fixed.
- 2026-12-04: S&D lagged on phones mostly from CSS `body:has(#sd-pick.on)`-style rules: any class/text change anywhere then restyled the whole page (~425 elements, ~20ms a frame at 4x slowdown, 3-4 times a frame via innerWidth/getBoundingClientRect/canvas font reads). Fixed 2.31.179 (body classes, `viewW()`/`viewH()`); never put a `:has()` on body/html. `tests/perfsnd.test.mjs` guards it.
- 2026-12-04: players and S&D bots (main.js Avatar) never ran `applyFlinch`, so hit flinches were invisible; fixed 2.31.179.
- 2026-12-04: Failing on origin at 2.31.180, with no owner yet: `prophunt` ("garden: HOSTY: the reel didn't spin to deal a prop"); `snd` (the mp section is flaky; a pub pillar-shot check in maps+fill; the pub page times out in the fill step of a full run). A test-health agent has them.
