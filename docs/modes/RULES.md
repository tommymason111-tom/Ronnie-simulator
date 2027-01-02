# Rules for every helper (Ronnie Simulator)

- `CLAUDE.md` has the owner's rules and the testing rules: they come first. Then the page for your part of the game (`docs/modes/README.md`).
- Work ONLY in the worktree and on the branch your brief names; absolute paths or `git -C`. Commit locally and often, `[skip ci]` in the subject, with the two trailer lines your brief gives.
- Never: push, open a pull request, deploy the server, install packages, delete files you didn't make, `git stash`, spend voice or picture credits, load-test or POST to the live server, name an AI model in a commit's text. Don't change the version or `version.json`: suggest the update note in your report.
- **Read little.** `python3 tools/where.py <word>` before any grep. Only the lines you need (`sed -n`, always `| cut -c1-200`: lines here are long). Never print a whole file over 20 KB.
- **Only the newest models, everywhere (the owner, 2027-01-02: "make sure all pcs are using the most up to date models"):** before taking a picture or a film, or making anything out of a person, have the live branch merged in. Everybody's body is `assets/squad/<who>_body.glb` (natural hands); `<who>_rig.glb` and `<who>.glb` are the OLD ones (sausage fingers). Never set `rs_newbody` to 0 except for a before-and-after, labelled so.
- **Look at few pictures**: one or two key shots a change, side by side in one image, at the size of a phone. Measure in code what can be measured.
- The disk and the four cores are shared: delete your own big temporary files; browser tests one at a time, behind the lock, never waiting for a keyboard, from your worktree's `tests/`:
  `flock -w 300 /tmp/rs-browser.lock timeout -k 3 88 env X=Y node run.mjs <test> < /dev/null 2>&1 | tail -15`
  Under 90 seconds each: split longer ones with the test's own settings (its first lines). Try things in plain Node first.
- Syntax: `node --input-type=module --check < file.js`. Lint, from `tests/`: `node_modules/.bin/eslint ..`.
- Phone held upright first (390x844), then 320x568, 844x390, 1280x720. Nothing overlaps; the middle of an upright phone (30 to 70% both ways) stays clear in play.
- Our own icons, no emojis. No visible quality cuts. Real friends: warm, daft, nothing private, clothes on.
- Nothing may stall play: shaders and pictures are got ready beforehand (`js/shaderwarm.js`, `js/drawturns.js`, `js/breath.js`).
- In a room: guests, late joiners, a host leaving and an older version must all be safe. Everything from another player is hostile.
- A new system gets its entry in `docs/WHERE.md`, a line on its page here if the owner decided something, and a test that fails without your change.
- If it fails on your branch, run the same test on the old code before saying who broke it. After two failed fixes, measure.
- Results are simulated: say so, with numbers and how they were measured. Say plainly what isn't done.
- Don't wait on background work or hand work on. Report ONCE, at the end, in under 12 lines: what's done, commits, tests and results, what's left, screenshots' full paths, the update note.
- **Use the scripts in `tools/quick/`** (its `README.md`): `look.py` for code, `t.py` for tests, `versus.py` before saying who broke it, `sheet.py` for pictures. Each prints only what matters.
