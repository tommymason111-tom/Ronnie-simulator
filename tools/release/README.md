# Putting an update out

One bigger update a day, everything finished in it, checked once. In a spare worktree on the release branch (`claude/salad` at the moment), never in the live checkout:

1. Merge the finished branches (`tools/release/wordmerge.py` for clashes inside one long line). After each merge: `python3 tools/release/lost.py` (`--now` before it's committed, `--since <where the branches started>`): every file and line either side added that isn't there any more. Each one is knowingly replaced, or put back: merges have dropped things with no clash.
2. `python3 tools/release/bump.py . <version> "note" "note"`, `python3 tools/stamp.py`, the "Live:" line in `DEVELOPMENT_STATUS.md`. Syntax, lint, commit with `[skip ci]`. **Write that commit's full hash down: it's the release.**
3. The tests it needs, on GitHub, a job each: `python3 tools/release/mkci.py jobs.yml "name:test:K=V;K=V" ...`, `tools/release/pushci.sh <hash> <branch> jobs.yml "what"`, `tools/release/ci.sh <branch>`. Webkit is what iPhones use, and only runs there: `B=webkit`.
4. A failure: read it, run the same test on the live version, fix or explain it, run that one again.
5. Look at the crash reports, before and after: `curl -s 'https://ronnie-mp12.ronnie-sim.workers.dev/crashes?json=1'`, and compare the newest groups with the last look.
6. From the live checkout: `tools/release/pushlive.sh <the release's hash> <what's live now>`. It won't push a test commit, over somebody else's update, or by force.
7. Tick the requests in `docs/wiki/`, and tell the owner in plain words what's new, what's simulated and what isn't done.

To go back: `tools/release/undo.sh <new version> <good commit>` in a spare worktree makes the commit; then step 6.

**Before stamping a release:** `node tools/ready.mjs --check`. If a level changed since its ready-made file was saved, run `node tools/ready.mjs` (about 40 s a place) and commit `assets/ready` and `js/readylist.js`, or `stamp.py` drops the file and that map is built the slow way.
